import { checkFailure } from "./sdea-checks.js";
import { createHash } from "node:crypto";
import {
  createStateEngine,
  type StateSnapshot,
  type DomainModule,
  type Schema,
} from "@acme-engine/core";
import { z } from "zod";
import type { ChatToolCall, ChatToolDefinition } from "./types.js";
import type { RunToolInteraction } from "./chat-continuation.js";

export const UPDATE_STATE = "a008_update_execution";
export const READ_EVIDENCE = "a008_read_evidence";
export const EXECUTE_OPERATIONS = "a008_execute_operations";
export const executionToolNames = [
  UPDATE_STATE,
  READ_EVIDENCE,
  EXECUTE_OPERATIONS,
];
const text = z.string().min(1).max(400);
const ref = z.string().min(1).max(300);
const noteSchema = z
  .object({
    key: z.string().min(1).max(60),
    kind: z.enum(["finding", "hypothesis", "blocker", "decision", "constraint", "experience"]),
    text: z.string().trim().min(1).max(4000),
    sourceRefs: z.array(ref).min(1).max(8),
    epoch: z.number().int().nonnegative(),
  })
  .strict();
const observationSchema = z
  .object({
    sourceRef: ref,
    tool: z.string().max(160),
    signature: z.string(),
    status: z.enum(["completed", "failed", "unknown"]),
    excerpt: z.string().max(400),
    epoch: z.number().int().nonnegative(),
    repeats: z.number().int().positive(),
  })
  .strict();
const operationSchema = z
  .object({
    id: z.string().min(1).max(60),
    tool: z.string().min(1).max(160),
    arguments: z.string().max(16000),
    dependsOn: z.array(z.string().min(1).max(60)).max(8),
    pointer: z.string().max(200),
    equals: z.string().max(1000),
  })
  .strict();
export type Operation = z.infer<typeof operationSchema>;
export interface OperationOutcome {
  id: string;
  status: "verified" | "failed" | "unknown" | "blocked";
  toolCallId?: string;
}
const stateSchema = z
  .object({
    format: z.literal("a008_execution_v1"),
    epoch: z.number().int().nonnegative(),
    nextAction: z.string().max(400),
    notes: z.array(noteSchema),
    observations: z.array(observationSchema).max(12),
    operations: z
      .array(
        z
          .object({
            id: z.string(),
            status: z.enum(["verified", "failed", "unknown", "blocked"]),
            toolCallId: z.string().optional(),
          })
          .strict(),
      )
      .max(8),
  })
  .strict();
export type OperationalState = z.infer<typeof stateSchema>;
export type OperationalSnapshot = StateSnapshot<OperationalState>;
const noMemory = (): never => {
  throw new Error("Operational state cannot invoke ACME domain memory.");
};
export const initialNextAction = "Inspect the inputs necessary for the requested outcome";
const module: DomainModule<OperationalState, OperationalState, {}> = {
  namespace: "a008.execution",
  stateSchemaVersion: "1",
  deltaSchemaVersion: "1",
  stateSchema: stateSchema as unknown as Schema<OperationalState>,
  deltaSchema: stateSchema as unknown as Schema<OperationalState>,
  tasks: {},
  memoryPolicy: {
    validate: noMemory,
    identity: noMemory,
    retrieve: noMemory,
    resolve: noMemory,
    lifecycle: noMemory,
  },
  initialState: (): OperationalState => ({
    format: "a008_execution_v1",
    epoch: 0,
    nextAction: initialNextAction,
    notes: [],
    observations: [],
    operations: [],
  }),
  reduce: (_: OperationalState, next: OperationalState) => next,
  invariants: (next: OperationalState) =>
    new Set(next.notes.map((n) => n.key)).size === next.notes.length
      ? []
      : [
          {
            code: "DUPLICATE_NOTE",
            path: ["notes"],
            message: "Note keys must be unique",
          },
        ],
};
const engine = createStateEngine();
export function transitionOperationalState(
  runId: string,
  previous: OperationalSnapshot | null,
  next: OperationalState,
  maximumBytes: number,
): OperationalSnapshot {
  const prepared = engine.prepare(
    module,
    previous,
    previous?.revision ?? 0,
    { schemaVersion: "1", value: next },
    {
      entityId: runId,
      executionId: runId,
      operationKey: `boundary:${(previous?.revision ?? 0) + 1}`,
      now: new Date().toISOString(),
    },
  )!;
  if (Buffer.byteLength(JSON.stringify(prepared.snapshot)) > maximumBytes)
    throw new Error(
      "Mandatory operational state exceeds its byte budget; retain evidence and reduce explicit notes before continuing.",
    );
  return prepared.snapshot;
}
export function initialOperationalState(
  runId: string,
  maximumBytes: number,
): OperationalSnapshot {
  return transitionOperationalState(
    runId,
    null,
    module.initialState({ entityId: runId, now: new Date().toISOString() }),
    maximumBytes,
  );
}
export function validateOperationalSnapshot(
  value: OperationalSnapshot,
  runId: string,
  maximumBytes: number,
): OperationalSnapshot {
  if (
    value.executionId !== runId ||
    value.entityId !== runId ||
    value.namespace !== module.namespace ||
    !Number.isSafeInteger(value.revision)
  )
    throw new Error("Operational snapshot identity mismatch");
  engine.prepare(module, value, value.revision, undefined, {
    entityId: runId,
    executionId: runId,
    operationKey: "validate",
    now: value.createdAt,
  });
  if (Buffer.byteLength(JSON.stringify(value)) > maximumBytes)
    throw new Error("Operational snapshot exceeds byte budget");
  return structuredClone(value);
}
// Inspect job receipts inside a successful transport wrapper.
export function receiptStatus(
  result: string,
): "completed" | "failed" | "pending" | "unknown" {
  try {
    const outer = JSON.parse(result);
    let pending = false;
    function inspect(value: unknown, depth: number): boolean {
      if (!value || typeof value !== "object" || depth > 4) return false;
      const r = value as Record<string, unknown>;
      if (
        r.failed === true ||
        r.isError === true ||
        r.error ||
        r.success === false ||
        [
          "failed",
          "cancelled",
          "canceled",
          "denied",
          "rejected",
          "error",
          "timeout",
          "blocked",
        ].includes(String(r.status)) ||
        [
          "command_nonzero",
          "timeout",
          "process_lost",
          "spawn_failed",
          "protocol_error",
          "permission_denied",
          "denied",
        ].includes(String(r.outcome)) ||
        [r.exitCode, r.exit_code].some((v) => typeof v === "number" && v !== 0)
      )
        return true;
      if (
        [
          "queued",
          "running",
          "pending",
          "started",
          "accepted",
          "unknown",
          "in_progress",
          "delivery_unknown",
        ].includes(String(r.status))
      )
        pending = true;
      if (
        inspect(r.structuredContent, depth + 1) ||
        inspect(r.job, depth + 1) ||
        (typeof r.jobId === "string" && inspect(r.result, depth + 1))
      )
        return true;
      if (
        Array.isArray(r.content) &&
        r.content.some((v) => inspect(v, depth + 1))
      )
        return true;
      if (typeof r.text === "string" && r.text.trimStart().startsWith("{")) {
        try {
          return inspect(JSON.parse(r.text), depth + 1);
        } catch {
          /* ordinary text */
        }
      }
      return false;
    }
    if (inspect(outer, 0)) return "failed";
    return pending
      ? "pending"
      : outer?.status === "completed"
        ? "completed"
        : "unknown";
  } catch {
    return "unknown";
  }
}
export function reportedStatus(result: string) {
  const status = receiptStatus(result);
  return status === "pending" ? "unknown" : status;
}
/** Unknown tools may mutate. This qualifies facts, never authorizes tools. */
function mayMutate(call: ChatToolCall): boolean {
  return ![
    ...executionToolNames,
    "a008_select_tools",
    "read_file",
    "list_files",
  ].includes(call.name);
}
export function observeOperationalRound(
  snapshot: OperationalSnapshot,
  round: RunToolInteraction,
  maximumBytes: number,
  updated: OperationalState = snapshot.value,
): OperationalSnapshot {
  const first = round.messages[0];
  if (!first || !("toolCalls" in first))
    throw Error("Missing complete operation round");
  const epoch =
    snapshot.value.epoch +
    (first.toolCalls.some(mayMutate) ||
    first.toolCalls.some((c) => c.name === EXECUTE_OPERATIONS)
      ? 1
      : 0);
  const observations = [...updated.observations];
  for (const [i, call] of first.toolCalls.entries()) {
    const result = round.messages[i + 1];
    if (result?.role !== "tool" || result.toolCallId !== call.id)
      throw Error("Incomplete operation observation");
    const signature = createHash("sha256")
      .update(call.name + "\n" + call.arguments)
      .digest("hex");
    const previous = observations.findLast(
      (o) => o.signature === signature && o.epoch === epoch,
    );
    observations.push({
      sourceRef: round.id,
      tool: call.name,
      signature,
      status: reportedStatus(result.content),
      excerpt: result.content.slice(0, 400),
      epoch,
      repeats: (previous?.repeats ?? 0) + 1,
    });
  }
  return transitionOperationalState(
    snapshot.entityId,
    snapshot,
    { ...updated, epoch, observations: observations.slice(-12) },
    maximumBytes,
  );
}
export function updateOperationalNotes(
  snapshot: OperationalSnapshot,
  input: unknown,
  validRefs: ReadonlySet<string>,
): OperationalState {
  const schema = z
    .object({
      expectedRevision: z.number().int(),
      nextAction: text,
      removeKeys: z.array(z.string()),
      notes: z.array(noteSchema.omit({ epoch: true })),
    })
    .strict();
  const parsed = schema.parse(input);
  if (parsed.expectedRevision !== snapshot.revision)
    throw Error(
      "Stale execution revision; inspect current state before updating",
    );
  if (parsed.notes.some((n) => n.sourceRefs.some((r) => !validRefs.has(r))))
    throw Error("Unknown evidence reference");
  const existing = new Map(
    snapshot.value.notes
      .filter((n) => !parsed.removeKeys.includes(n.key))
      .map((n) => [n.key, n]),
  );
  for (const note of parsed.notes) {
    // Earlier observations remain historical; a model cannot refresh their epoch.
    const epochs = note.sourceRefs.map(
      (r) =>
        snapshot.value.observations.findLast((o) => o.sourceRef === r)?.epoch,
    );
    const epoch = epochs.every((e) => e !== undefined)
      ? Math.min(...(epochs as number[]))
      : 0;
    existing.set(note.key, { ...note, epoch });
  }
  return stateSchema.parse({
    ...snapshot.value,
    nextAction: parsed.nextAction,
    notes: [...existing.values()],
  });
}
export function projectOperationalState(snapshot: OperationalSnapshot): string {
  return JSON.stringify({
    kind: "a008_execution_v1",
    revision: snapshot.revision,
    epoch: snapshot.value.epoch,
    nextAction: snapshot.value.nextAction,
    candidateNotes: snapshot.value.notes.map((n) => ({
      ...n,
      freshness:
        n.epoch === snapshot.value.epoch
          ? "same_observed_epoch"
          : "historical_reverify_before_relying",
    })),
    observations: snapshot.value.observations.map((o) => ({
      ...o,
      freshness:
        o.epoch === snapshot.value.epoch
          ? "same_observed_epoch"
          : "historical_reverify_before_relying",
    })),
    operations: snapshot.value.operations.map((o) => ({
      ...o,
      validity:
        "historical_predicate_at_execution_only_not_current_workspace_verification",
    })),
    evidence:
      "Use a008_read_evidence for earlier sourceRefs. Observed success is not arbitrary task completion. Repeated equivalent observations without new evidence may indicate a loop.",
  });
}
export function parseOperations(
  input: unknown,
  allowedTools: ReadonlySet<string>,
): Operation[] {
  const { operations } = z
    .object({ operations: z.array(operationSchema).min(1).max(8) })
    .strict()
    .parse(input);
  const seen = new Set<string>();
  for (const op of operations) {
    if (
      seen.has(op.id) ||
      !allowedTools.has(op.tool) ||
      executionToolNames.includes(op.tool) ||
      op.tool === "a008_select_tools" ||
      op.dependsOn.some((id) => !seen.has(id))
    )
      throw Error(
        "Invalid operation identity, selected tool or dependency order",
      );
    JSON.parse(op.arguments);
    JSON.parse(op.equals);
    if (op.pointer !== "" && !op.pointer.startsWith("/"))
      throw Error("Expected a JSON pointer");
    seen.add(op.id);
  }
  return operations;
}
export function operationMatches(op: Operation, result: string): boolean {
  if (reportedStatus(result) !== "completed") return false;
  try {
    let value: unknown = JSON.parse(result);
    if (
      value &&
      typeof value === "object" &&
      "text" in value &&
      typeof value.text === "string" &&
      checkFailure(op.tool, value.text)
    )
      return false;
    for (const key of op.pointer === ""
      ? []
      : op.pointer
          .slice(1)
          .split("/")
          .map((k) => k.replace(/~1/g, "/").replace(/~0/g, "~"))) {
      if (!value || typeof value !== "object" || !Object.hasOwn(value, key))
        return false;
      value = (value as Record<string, unknown>)[key];
    }
    return JSON.stringify(value) === JSON.stringify(JSON.parse(op.equals));
  } catch {
    return false;
  }
}
export async function executeOperations(
  operations: readonly Operation[],
  execute: (op: Operation) => Promise<{ callId: string; result: string }>,
): Promise<OperationOutcome[]> {
  const outcomes: OperationOutcome[] = [];
  for (const op of operations) {
    if (
      op.dependsOn.some(
        (id) => outcomes.find((o) => o.id === id)?.status !== "verified",
      )
    ) {
      outcomes.push({ id: op.id, status: "blocked" });
      continue;
    }
    const completed = await execute(op);
    outcomes.push({
      id: op.id,
      toolCallId: completed.callId,
      status: operationMatches(op, completed.result)
        ? "verified"
        : reportedStatus(completed.result) === "unknown"
          ? "unknown"
          : "failed",
    });
  }
  return outcomes;
}
const stringArray = { type: "array", items: { type: "string" } };
export const operationalTools: readonly ChatToolDefinition[] = [
  {
    name: UPDATE_STATE,
    strict: true,
    description:
      "Update evidence-linked candidate findings, hypotheses, blockers and next action at the current revision. Release visual IDs only after saving concrete findings linked to their sourceRefs; released pixels remain available via a008_read_evidence. Release images no longer needed for the next action. Never claims arbitrary task completion. Remove notes only explicitly; preserve unresolved blockers.",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        expectedRevision: { type: "integer" },
        nextAction: { type: "string" },
        removeKeys: stringArray,
        releaseImages: { ...stringArray, description: "Exact visual IDs no longer required after saving source-linked findings; empty when none." },
        notes: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              key: { type: "string" },
              kind: {
                type: "string",
                enum: ["finding", "hypothesis", "blocker"],
              },
              text: { type: "string" },
              sourceRefs: stringArray,
            },
            required: ["key", "kind", "text", "sourceRefs"],
          },
        },
      },
      required: ["expectedRevision", "nextAction", "removeKeys", "notes", "releaseImages"],
    },
  },
  {
    name: READ_EVIDENCE,
    strict: true,
    description:
      "Read retained execution evidence by exact sourceRef without repeating a tool or effect. For a visual ID from the visual bank, use sourceRef=visual ID and offset=0 to reproject its original retained pixels. Results are historical observations, not current facts. Page text with offset.",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        sourceRef: { type: "string" },
        offset: { type: "integer" },
      },
      required: ["sourceRef", "offset"],
    },
  },
  {
    name: EXECUTE_OPERATIONS,
    strict: true,
    description:
      "Execute up to 8 known authorized selected-tool operations, in dependency order, without intermediate model calls. Each result must report completed AND match its explicit JSON pointer predicate. Failed dependencies block only dependents. Existing permissions apply; never infer permission from this plan.",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        operations: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              id: { type: "string" },
              tool: { type: "string" },
              arguments: {
                type: "string",
                description: "Exact JSON arguments for the selected tool",
              },
              dependsOn: stringArray,
              pointer: { type: "string" },
              equals: {
                type: "string",
                description: "Expected value encoded as JSON",
              },
            },
            required: [
              "id",
              "tool",
              "arguments",
              "dependsOn",
              "pointer",
              "equals",
            ],
          },
        },
      },
      required: ["operations"],
    },
  },
];
