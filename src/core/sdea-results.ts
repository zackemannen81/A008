import type { ChatToolDefinition, ChatToolCall } from "./types.js";
import { checkFailure, inspectionOnly } from "./sdea-checks.js";
import { posix } from "node:path";
import { z } from "zod";
import type { RunToolInteraction } from "./chat-continuation.js";
import {
  EXECUTE_OPERATIONS,
  READ_EVIDENCE,
  receiptStatus,
  reportedStatus,
  UPDATE_STATE,
} from "./operational-state.js";
import { SELECT_TOOLS } from "./runtime-tool-context.js";
import { digest } from "./sdea-store.js";

export const alias = (id: string) =>
  "round-" + id.slice(id.lastIndexOf(":") + 1);
export const roundOf = (id: string) => id.replace(/\.\d+$/, "");

function object(text: unknown): Record<string, unknown> {
  try {
    const value = typeof text === "string" ? JSON.parse(text) : text;
    if (value && typeof value === "object" && !Array.isArray(value))
      return value;
  } catch {
    /* Plain output. */
  }
  return {};
}
const string = (value: unknown) => (typeof value === "string" ? value : "");
const preview = (value: string, limit: number) =>
  value.length <= limit ? value : value.slice(0, limit) + "... [excerpt]";

// Extend only ordinary object schemas with a free slot. Keep provider
// arguments intact in the native continuation. Strip our metadata before
// tool validation, approval, dispatch and execution.
const metaKey = "a008_purpose";
export function acceptsPurpose(def: ChatToolDefinition) {
  const schema = def.parameters;
  return (
    ![UPDATE_STATE, SELECT_TOOLS, EXECUTE_OPERATIONS, READ_EVIDENCE].includes(
      def.name,
    ) &&
    schema.type === "object" &&
    schema.additionalProperties === false &&
    schema.properties &&
    typeof schema.properties === "object" &&
    !(metaKey in schema.properties)
  );
}
export function withPurpose(def: ChatToolDefinition): ChatToolDefinition {
  if (!acceptsPurpose(def)) return def;
  return {
    ...def,
    parameters: {
      ...def.parameters,
      properties: {
        ...object(def.parameters.properties),
        [metaKey]: {
          type: "object",
          additionalProperties: false,
          properties: {
            intent: {
              type: "string",
              description: "What question does this individual call answer?",
            },
            expectedOutcome: {
              type: "string",
              description:
                "Specific observable result sought, not a claim of success.",
            },
          },
          required: ["intent", "expectedOutcome"],
        },
      },
      required: [
        ...(Array.isArray(def.parameters.required)
          ? def.parameters.required
          : []),
        metaKey,
      ],
    },
  };
}
export function executionCall(call: ChatToolCall, def: ChatToolDefinition) {
  if (!acceptsPurpose(def)) return call;
  const args = object(call.arguments);
  if (!(metaKey in args)) return call;
  delete args.a008_purpose;
  return { ...call, arguments: JSON.stringify(args) };
}

export function results(round: RunToolInteraction) {
  const first = round.messages[0];
  if (!first || !("toolCalls" in first)) throw Error("Missing SDEA source");
  const calls = first.toolCalls.flatMap((call, i) => {
    const result = round.messages[i + 1];
    if (result?.role !== "tool" || result.toolCallId !== call.id)
      throw Error("Invalid SDEA result");
    if ([UPDATE_STATE, SELECT_TOOLS].includes(call.name)) return [];
    return [{ call, result: result.content }];
  });
  return [...calls, ...(round.executedTools ?? [])].map(({ call, result }) => ({
    tool: call.name,
    arguments: call.arguments,
    status: reportedStatus(result),
    result,
  }));
}

const labels = z.array(z.string().trim().min(1).max(64)).max(8);
const interpretation = z.strictObject({
  position: z.number().int().positive(),
  finding: z.string().trim().min(1).max(600),
  quote: z.string().trim().min(8).max(400),
  scope: z.enum(["task", "project"]),
  kind: z.enum(["fact", "experience", "constraint", "decision"]).optional(),
  domains: labels.optional(),
  tags: labels.optional(),
  severity: z.enum(["minor", "important", "critical"]).optional(),
});
export type Interpretation = z.infer<typeof interpretation>;
export interface Extraction {
  status: "accepted" | "partial" | "invalid" | "unavailable" | "timeout";
  rejected?: string[];
  findings: Interpretation[];
}
// Interpretation is optional. Bound the wait even for a transport that
// acknowledges cancellation late. Never retry the underlying operation.
export async function withinObservationBudget<T>(
  parent: AbortSignal | undefined,
  generate: (signal: AbortSignal) => Promise<T>,
  ms = 15000,
) {
  const controller = new AbortController();
  const signal = parent
    ? AbortSignal.any([parent, controller.signal])
    : controller.signal;
  signal.throwIfAborted();
  const timer = setTimeout(
    () =>
      controller.abort(
        new DOMException("Observation timed out", "TimeoutError"),
      ),
    ms,
  );
  let onAbort: (() => void) | undefined;
  const cancelled = new Promise<never>((_, reject) => {
    onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    return await Promise.race([cancelled, generate(signal)]);
  } finally {
    clearTimeout(timer);
    if (onAbort) signal.removeEventListener("abort", onAbort);
  }
}

export type ExtractRound = (input: string) => Promise<unknown>;

function describe(result: ReturnType<typeof results>[number], purpose: string) {
  const args = object(result.arguments);
  const meta = object(args[metaKey]);
  delete args.a008_purpose;
  const wrapper = object(result.result);
  const envelope = object(wrapper.text);
  const tool = result.tool;
  const isMcp = tool.startsWith("mcp_");
  const name = (isMcp && string(wrapper.mcpOperation)) || tool;
  const parts =
    isMcp && Array.isArray(envelope.content) ? envelope.content : [];
  const plain = parts.map((part) => string(object(part).text)).filter(Boolean);
  // A single gateway job can be returned as an MCP text block or as
  // structured content. Only a terminal receipt for the same server and
  // job can settle an outstanding dispatch. Do not infer this from prose.
  const payload = isMcp
    ? object(
        envelope.structuredContent ??
          (plain.length === 1 ? plain[0] : envelope),
      )
    : envelope;
  const job = object(payload.job ?? payload);
  const jobId = isMcp && string(job.jobId);
  const jobKey = jobId
    ? tool.split("_").slice(0, 2).join("_") + ":" + jobId
    : undefined;
  const terminal =
    !!jobKey &&
    [
      "succeeded",
      "completed",
      "failed",
      "cancelled",
      "canceled",
      "rejected",
    ].includes(string(job.status));
  const data = jobKey ? object(job.result) : payload;
  const path =
    string(args.path) ||
    string(args.file_path) ||
    string(args.uri) ||
    string(args.url);
  const target =
    path ||
    (tool === "git" && Array.isArray(args.args) && args.args.join(" ")) ||
    string(args.query) ||
    string(args.command) ||
    string(args.cmd) ||
    string(args.executable) ||
    string(args.sourceRef);
  const offset =
    typeof args.offset === "number" && args.offset > 0
      ? " at offset " + args.offset
      : "";
  const action = name + (target ? " " + preview(target, 200) : "") + offset;
  const resource = path
    ? (isMcp ? tool.split("_").slice(0, 2).join("_") + ":" : "local:") +
      posix.normalize(path.replaceAll("\\", "/"))
    : undefined;
  const read =
    inspectionOnly(tool, args) ||
    [
      "read_file",
      "list_files",
      "list_directory",
      "search_files",
      READ_EVIDENCE,
    ].includes(tool) ||
    (isMcp &&
      (wrapper.readOnlyHint === true ||
        ((jobKey || name === "gateway_list") &&
          [
            "read_file",
            "list_directory",
            "search_files",
            "gateway_status",
            "gateway_list",
            "read_process_output",
          ].includes(name))));
  // A hint affects freshness only. It never authorizes or retries an effect.
  const mutation =
    read || tool === EXECUTE_OPERATIONS || wrapper.outcome === "denied"
      ? undefined
      : resource && ["edit_file", "create_file", "write_file"].includes(name)
        ? resource
        : "*";
  const body =
    string(object(job.failure).message) ||
    string(data.content) ||
    [string(data.stdout), string(data.stderr)].filter(Boolean).join("\n") ||
    (jobKey && job.result != null ? JSON.stringify(job.result) : "") ||
    (jobKey ? "Job " + string(job.status) : plain.join("\n")) ||
    string(wrapper.text) ||
    string(wrapper.error) ||
    result.result;
  const diagnostic = checkFailure(tool, body);
  const status =
    diagnostic && result.status === "completed"
      ? ("failed" as const)
      : result.status;
  const reusable = read && status !== "unknown" && (!jobKey || terminal);
  // Page limits and the worker's question do not change the returned page.
  // Keep the path, actual offset, version, coverage and exact returned data.
  const identity = { ...args };
  if (reusable && !isMcp) {
    delete identity.max_output_bytes;
    if (tool === "read_file") {
      delete identity.limit;
      identity.offset ??= 0;
      identity.path = resource;
    }
  }
  const fingerprint = digest({
    tool,
    arguments: Object.entries(identity).sort(([a], [b]) => a.localeCompare(b)),
    status,
    result:
      reusable && terminal && status === "completed" && job.result != null
        ? job.result
        : result.result,
  });
  const expectedOutcome = read
    ? "Read requested material"
    : tool === "edit_file" || tool === "create_file"
      ? "Apply the requested change to " + path
      : "Return operation result";
  return {
    tool,
    action,
    resource,
    mutation,
    body,
    fingerprint,
    reusable,
    diagnostic,
    receipt: result.status,
    jobKey,
    terminal,
    pending: receiptStatus(result.result) === "pending",
    expectedOutcome: preview(
      string(meta.expectedOutcome) || expectedOutcome,
      240,
    ),
    intent: preview(string(meta.intent) || purpose, 240),
    status,
    sha256: string(data.sha256) || string(data.sha256After),
    version:
      string(data.sha256) ||
      string(data.sha256After) ||
      (name === "read_file" &&
      result.status === "completed" &&
      typeof data.content === "string" &&
      data.truncated === false &&
      data.startLine === 1 &&
      typeof data.totalLines === "number" &&
      data.returnedLines === data.totalLines
        ? digest(data.content)
        : ""),
    truncated:
      wrapper.truncated === true ||
      data.complete === false ||
      data.truncated === true ||
      data.stdoutTruncated === true ||
      data.stderrTruncated === true,
  };
}
export type Observation = ReturnType<typeof describe> & {
  id: string;
  interpretation?: Interpretation;
};

export function observations(
  round: RunToolInteraction,
  intent: string,
): Observation[] {
  const entries = results(round);
  return entries.map((r, i) => {
    const item = round.extraction?.findings.find((f) => f.position === i + 1);
    return {
      id: entries.length === 1 ? round.id : round.id + "." + (i + 1),
      ...describe(r, round.purpose?.trim() || intent),
      ...(item ? { interpretation: item } : {}),
    };
  });
}

// One tool-free request for new large observations or corrections. An exact
// supporting passage is checked against the supplied source, never model IDs.
export async function interpretRound(
  round: RunToolInteraction,
  intent: string,
  known: ReadonlySet<string>,
  failures: ReadonlyMap<string, Observation>,
  extract: ExtractRound,
): Promise<Extraction | undefined> {
  const candidates = observations(round, intent).flatMap((o, i) =>
    o.status === "completed" &&
    o.tool !== READ_EVIDENCE &&
    o.tool !== EXECUTE_OPERATIONS &&
    (!o.reusable || !known.has(o.fingerprint)) &&
    (o.body.length > 4096 || failures.has(o.action))
      ? [
          {
            position: i + 1,
            action: o.action,
            intent: o.intent,
            expectedOutcome: o.expectedOutcome,
            ...(failures.has(o.action)
              ? {
                  previousFailure: preview(
                    failures.get(o.action)?.body ?? "",
                    400,
                  ),
                }
              : {}),
            content: o.body,
            partial: o.truncated,
          },
        ]
      : [],
  );
  if (!candidates.length) return;
  try {
    const output = await extract(
      JSON.stringify({ informationNeed: intent, observations: candidates }),
    );
    const checked = z
      .strictObject({
        findings: z.array(z.unknown()).max(candidates.length),
      })
      .safeParse(output);
    if (!checked.success)
      return { status: "invalid", rejected: ["batch format"], findings: [] };
    const findings: Interpretation[] = [];
    const rejected: string[] = [];
    for (const raw of checked.data.findings) {
      const parsed = interpretation.safeParse(raw);
      if (!parsed.success) {
        rejected.push("finding format");
        continue;
      }
      const f = parsed.data;
      const source = candidates.find((c) => c.position === f.position);
      if (!source) rejected.push("unknown position");
      else if (findings.some((item) => item.position === f.position))
        rejected.push("duplicate position");
      else if (!source.content.includes(f.quote))
        rejected.push("quote mismatch");
      else if (source.partial && f.scope === "project")
        rejected.push("partial source");
      else findings.push(f);
    }
    return rejected.length
      ? { status: findings.length ? "partial" : "invalid", findings, rejected }
      : { status: "accepted", findings };
  } catch (error) {
    // Always retain the native result even when optional interpretation fails.
    return {
      status:
        error instanceof Error && error.name === "TimeoutError"
          ? "timeout"
          : "unavailable",
      findings: [],
    };
  }
}

export function projectOutcome(
  o: Observation,
  covered: boolean,
  older = false,
) {
  // Retain every outcome and consequence. Shorten only the fallback preview
  // of older resolved results. Originals and accepted claims are unchanged.
  const compact = older && o.status === "completed";
  return {
    source: alias(o.id),
    intent: o.intent,
    action: o.action,
    expectedOutcome: o.expectedOutcome,
    status: o.status,
    ...(o.diagnostic
      ? { receiptStatus: o.receipt, checkFailure: o.diagnostic }
      : {}),
    actualOutcome:
      (o.diagnostic && !/^exit[:=]/i.test(o.diagnostic)
        ? o.diagnostic
        : undefined) ??
      (covered
        ? "Integrated into the linked task finding"
        : (o.interpretation?.finding ??
          preview(o.body.trim() || o.status, compact ? 96 : 360))),
    ...(o.interpretation && !covered
      ? {
          scope: o.interpretation.scope,
          supportingExcerpt: o.interpretation.quote,
        }
      : {}),
    ...(o.truncated ? { partial: true } : {}),
    ...(o.sha256 && !compact ? { sha256: o.sha256 } : {}),
  };
}
