import { memoryUsageSnapshotSchema, type MemoryUsageSnapshot } from "./memory-usage.js";
import { validateOperationalSnapshot, type OperationalSnapshot } from "./operational-state.js";
import { ChatError } from "./errors.js";
import type { ChatWireMessage } from "./types.js";
import { validateTaskWorkflow, type TaskWorkflow } from "./task-workflow.js";

export interface RunLockedDecision {
  readonly decision: string;
  readonly value: string;
}

/** Runtime-owned, ephemeral execution guidance; never semantic memory. */
export interface RunExecutionState {
  readonly objective: string;
  readonly current_phase: string;
  readonly current_step?: string;
  readonly completed_steps: readonly string[];
  readonly blocked_by: readonly string[];
  readonly next_action?: string;
  readonly locked_decisions: readonly RunLockedDecision[];
}

export interface RunExecutionStateSeed {
  readonly current_phase: string;
  readonly current_step?: string;
  readonly blocked_by?: readonly string[];
  readonly next_action?: string;
  /** Only explicit runtime/operator-owned decisions may be supplied here. */
  readonly locked_decisions?: readonly RunLockedDecision[];
}

export const RUN_EXECUTION_STATE_MAXIMUM_BYTES = 4096;

/** Serialize a bounded projection using runtime status and observed tool outcomes only. */
export function serializeRunExecutionState(input: {
  readonly objective: string;
  readonly seed: RunExecutionStateSeed;
  readonly completed_steps: readonly string[];
  readonly maximumBytes?: number;
}): string {
  const maximumBytes = input.maximumBytes ?? RUN_EXECUTION_STATE_MAXIMUM_BYTES;
  const text = (value: unknown, field: string, max = 512): string => {
    if (typeof value !== "string" || value.trim().length === 0 || value.length > max)
      invalid(`execution state ${field} must be a non-empty string up to ${max} characters.`);
    return value.trim();
  };
  if (!Number.isSafeInteger(maximumBytes) || maximumBytes < 1 || !Array.isArray(input.completed_steps) || input.completed_steps.length > 64)
    invalid("execution state exceeds its shape limits.");
  const decisions = input.seed.locked_decisions ?? [];
  if (!Array.isArray(decisions) || decisions.length > 16) invalid("execution state locked_decisions exceeds its shape limits.");
  const seen = new Set<string>();
  const locked_decisions = decisions.map((item, index) => {
    if (!isRecord(item) || Object.keys(item).some(key => key !== "decision" && key !== "value"))
      invalid(`execution state locked_decisions[${index}] has an unsupported shape.`);
    const decision = text(item.decision, `locked_decisions[${index}].decision`, 80);
    if (seen.has(decision)) invalid(`execution state contains duplicate locked decision ${decision}.`);
    seen.add(decision);
    return { decision, value: text(item.value, `locked_decisions[${index}].value`, 256) };
  });
  const state: RunExecutionState = {
    objective: text(input.objective.slice(0, 512), "objective", 512),
    current_phase: text(input.seed.current_phase, "current_phase", 80),
    ...(input.seed.current_step === undefined && input.completed_steps.length === 0
      ? {}
      : { current_step: text(input.seed.current_step ?? "Review the latest completed tool result", "current_step", 256) }),
    completed_steps: input.completed_steps.map((step, index) => text(step, `completed_steps[${index}]`, 160)),
    blocked_by: (input.seed.blocked_by ?? []).map((item, index) => text(item, `blocked_by[${index}]`, 160)),
    ...(input.seed.next_action === undefined ? {} : { next_action: text(input.seed.next_action, "next_action", 256) }),
    locked_decisions,
  };
  const serialized = JSON.stringify(state);
  if (Buffer.byteLength(serialized, "utf8") > maximumBytes)
    invalid(`serialized execution state exceeds ${maximumBytes} UTF-8 bytes.`);
  return serialized;
}

export const RUN_CONTINUATION_STATE_VERSION =
  "a008_run_continuation_state_v1" as const;

export interface RunContinuationEntry {
  readonly id: string;
  readonly statement: string;
  readonly sourceRefs: readonly string[];
}

/** Temporary, run-local continuation context; never semantic memory. */
export interface RunContinuationState {
  readonly version: typeof RUN_CONTINUATION_STATE_VERSION;
  readonly runId: string;
  readonly verifiedFacts: readonly RunContinuationEntry[];
  readonly hypotheses: readonly RunContinuationEntry[];
  readonly completedActions: readonly RunContinuationEntry[];
}

/** A complete provider tool round retained as the raw source of continuation evidence. */
export interface RunToolInteraction {
  readonly id: string;
  /** Context that motivated the round; observational, not a verified conclusion. */
  readonly purpose?: string;
  readonly extraction?: import("./sdea-results.js").Extraction;
  readonly executedTools?: readonly { readonly call: import("./types.js").ChatToolCall; readonly result: string }[];
  readonly messages: readonly ChatWireMessage[];
}

export interface RunContinuationRouteBudget {
  /** Soft pressure trigger, strictly below the finite hard ceiling. */
  readonly pressureBytes: number;
  /** Runtime-owned hard ceiling for the selected route's serialized request. */
  readonly maximumBytes: number;
  /** Explicit bound for the reducer's tool-free serialized request. */
  readonly reducerInputBytes: number;
  /** Finite generation cap for the reducer call. */
  readonly reducerOutputTokens: number;
}

export interface RunContinuationCheckpointWrite {
  readonly runId: string;
  readonly state: RunContinuationState;
  readonly sourceInteractions: readonly RunToolInteraction[];
  readonly maximumStateBytes: number;
  readonly recovery?: RunContinuationRecovery;
  /** Compare-and-swap projection generation for journal-backed boundaries. */
  readonly expectedGeneration?: number;
}

/** Rebuild data for a completed boundary, never a list of operations to execute. */
export interface RunContinuationRecovery {
  readonly sdeaTask?: string;
  /** Visual evidence stays in the live invocation, not durable recovery. */
  readonly hasTransientToolImages?: true;
  readonly memoryUsage?: MemoryUsageSnapshot;
  readonly version: 1;
  readonly operational?: { readonly snapshot: OperationalSnapshot; readonly selectedTools: readonly string[]; readonly retainCompleteRounds?: true };
  readonly reduction?: {
    readonly version: 1; readonly sourceRevision: number; readonly generation: number;
    readonly phase: "pending" | "ready"; readonly attempts: number; readonly truncated: boolean;
    readonly selectedTools: readonly string[];
  };
  readonly state: RunContinuationState;
  readonly recentInteractions: readonly RunToolInteraction[];
  readonly completedInteractions: number;
  readonly usedToolCallIds: readonly string[];
  readonly workflow?: TaskWorkflow;
  readonly routeId: string;
}

export interface RunContinuationRecoveryBridge {
  readonly resume?: RunContinuationRecovery;
  /** Must be acknowledged durably before a tool or post-output effect starts. */
  readonly beforeEffect: () => Promise<void>;
  readonly readEvidence?: (sourceRef: string, offset: number) => Promise<string>;
}

export function validateContinuationRecovery(
  value: RunContinuationRecovery,
  maximumStateBytes: number,
): RunContinuationRecovery {
  if (value.sdeaTask !== undefined && (!value.operational || value.operational.retainCompleteRounds || !value.sdeaTask || value.recentInteractions?.length !== 1)) invalid("Invalid SDEA checkpoint");
  if (value.hasTransientToolImages !== undefined && value.hasTransientToolImages !== true) invalid("Invalid transient visual evidence marker.");
  if (value.memoryUsage !== undefined) memoryUsageSnapshotSchema.parse(value.memoryUsage);
  if (value.version !== 1 || !Number.isSafeInteger(value.completedInteractions) ||
      value.completedInteractions < 1 || !Array.isArray(value.recentInteractions) ||
      ((value.reduction || value.operational) ? value.recentInteractions.length > value.completedInteractions : value.recentInteractions.length >= value.completedInteractions) ||
      !Array.isArray(value.usedToolCallIds) || value.usedToolCallIds.some(id => typeof id !== "string" || !id || id.length > 256) ||
      new Set(value.usedToolCallIds).size !== value.usedToolCallIds.length ||
      value.usedToolCallIds.length < value.completedInteractions ||
      typeof value.routeId !== "string" || !value.routeId) {
    invalid("invalid recovery boundary.");
  }
  if (value.reduction && (value.reduction.version !== 1 || value.reduction.sourceRevision !== value.completedInteractions ||
      !Number.isSafeInteger(value.reduction.generation) || value.reduction.generation < 1 ||
      !["pending", "ready"].includes(value.reduction.phase) || !Number.isSafeInteger(value.reduction.attempts) ||
      value.reduction.attempts < 0 || value.reduction.attempts > 2 || typeof value.reduction.truncated !== "boolean" ||
      !Array.isArray(value.reduction.selectedTools) || value.reduction.selectedTools.length > 16 ||
      value.reduction.selectedTools.some(name => typeof name !== "string"))) invalid("invalid reduction journal metadata.");
  const compacted = value.completedInteractions - value.recentInteractions.length;
  const refs = new Set(Array.from({ length: compacted }, (_, i) => `${value.state.runId}:${i + 1}`));
  validateRunContinuationState(value.state, { runId: value.state.runId, validSourceRefs: refs, requiredSourceRefs: value.operational ? new Set() : refs, maximumBytes: maximumStateBytes });
  if (value.operational) {
    if (value.reduction || value.workflow || value.operational.snapshot.revision !== value.completedInteractions + 1 ||
      !Array.isArray(value.operational.selectedTools) || value.operational.selectedTools.length > 16 || value.operational.selectedTools.some(n => typeof n !== "string")) invalid("Invalid operational recovery metadata");
    if (value.operational.retainCompleteRounds !== undefined &&
        (value.operational.retainCompleteRounds !== true || compacted !== 0)) invalid("Incomplete retained operational context");
    validateOperationalSnapshot(value.operational.snapshot, value.state.runId, maximumStateBytes);
    const allRefs = new Set(Array.from({ length: value.completedInteractions }, (_, i) => value.state.runId + ":" + (i + 1)));
    if (value.operational.snapshot.value.notes.some(n => n.sourceRefs.some(r => !allRefs.has(value.sdeaTask ? r.replace(/\.\d+$/, "") : r))) || value.operational.snapshot.value.observations.some(o => !allRefs.has(o.sourceRef))) invalid("Unbound operational evidence");
  }
  const tailIds = new Set<string>();
  for (const [i, interaction] of value.recentInteractions.entries()) {
    if (interaction.id !== `${value.state.runId}:${compacted + i + 1}` || !Array.isArray(interaction.messages)) invalid("invalid raw tail sequence.");
    const first = interaction.messages[0];
    if (!first || first.role !== "assistant" || !("toolCalls" in first) || !first.toolCalls.length || interaction.messages.length !== first.toolCalls.length + 1) invalid("unfinished raw tail.");
    for (const nested of interaction.executedTools ?? []) {
      if (!value.operational || typeof nested.result !== "string" || typeof nested.call.name !== "string" || typeof nested.call.arguments !== "string" || !value.usedToolCallIds.includes(nested.call.id) || tailIds.has(nested.call.id)) invalid("Invalid nested operation evidence");
      tailIds.add(nested.call.id);
    }
    for (const [j, call] of first.toolCalls.entries()) {
      const result = interaction.messages[j + 1];
      if (!value.usedToolCallIds.includes(call.id) || tailIds.has(call.id) ||
          typeof call.name !== "string" || typeof call.arguments !== "string" ||
          result?.role !== "tool" || result.toolCallId !== call.id || typeof result.content !== "string") invalid("invalid raw tail tool binding.");
      tailIds.add(call.id);
    }
  }
  const workflow = value.workflow === undefined ? undefined : validateTaskWorkflow(value.workflow);
  if (workflow) {
    const availableRefs = new Set([...refs, ...value.recentInteractions.map(item => item.id)]);
    if (workflow.checklist.some(item => item.sourceRefs.some(ref => !availableRefs.has(ref))))
      invalid("workflow checklist cites unavailable run source evidence.");
  }
  return structuredClone({
    ...value,
    ...(workflow === undefined ? {} : { workflow }),
  });
}

export interface RunContinuationPressurePolicy {
  readonly routeBudget: RunContinuationRouteBudget;
  /** Persist the validated checkpoint before an eligible projection is adopted. */
  readonly persistCheckpoint: (
    input: RunContinuationCheckpointWrite,
  ) => Promise<void>;
}

export function validateContinuationPressure(
  policy: RunContinuationPressurePolicy,
): void {
  const budget = policy.routeBudget;
  if (
    !Number.isSafeInteger(budget.pressureBytes) || budget.pressureBytes < 1 ||
    !Number.isSafeInteger(budget.maximumBytes) || budget.maximumBytes <= budget.pressureBytes ||
    !Number.isSafeInteger(budget.reducerInputBytes) || budget.reducerInputBytes < 1 ||
    !Number.isSafeInteger(budget.reducerOutputTokens) || budget.reducerOutputTokens < 1 ||
    typeof policy.persistCheckpoint !== "function"
  ) {
    throw new ChatError("configuration", "Invalid finite continuation route budget.");
  }
}

export interface RunContinuationPolicy {
  readonly recovery?: RunContinuationRecoveryBridge;
  /** Number of newest completed tool rounds that always remain raw in provider context. */
  readonly recentRawInteractions: number;
  /** Maximum UTF-8 size of the serialized continuation state. */
  readonly maximumStateBytes: number;
  /** Enables soft-pressure checks and durable candidate adoption for Task 3. */
  readonly pressure?: RunContinuationPressurePolicy;
  /** Reduce eligible completed rounds into a replacement state. */
  readonly compact: (input: {
    readonly runId: string;
    readonly previous: RunContinuationState | null;
    readonly interactions: readonly RunToolInteraction[];
    readonly maximumInputBytes?: number;
    readonly maximumOutputTokens?: number;
    readonly toolsEnabled?: false;
  }) => Promise<unknown>;
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalid(detail: string): never {
  throw new ChatError(
    "invalid_response",
    `Invalid run continuation state: ${detail}`,
  );
}

function parseEntries(
  value: unknown,
  field: string,
  runId: string,
  validSources: ReadonlySet<string>,
  seenIds: Set<string>,
): RunContinuationEntry[] {
  if (!Array.isArray(value)) invalid(`${field} must be an array.`);
  return value.map((item, index) => {
    if (
      !isRecord(item) ||
      Object.keys(item).some(
        (key) => !["id", "statement", "sourceRefs"].includes(key),
      ) ||
      typeof item.id !== "string" ||
      item.id.trim().length === 0 ||
      item.id.length > 200 ||
      typeof item.statement !== "string" ||
      item.statement.trim().length === 0 ||
      !Array.isArray(item.sourceRefs) ||
      item.sourceRefs.length === 0 ||
      item.sourceRefs.some(
        (source) => typeof source !== "string" || !validSources.has(source),
      )
    ) {
      invalid(
        `${field}[${index}] must have a statement and resolvable sourceRefs.`,
      );
    }
    const id = item.id;
    if (seenIds.has(id)) invalid(`duplicate entry id ${id}.`);
    seenIds.add(id);
    const sourceRefs = item.sourceRefs as string[];
    if (new Set(sourceRefs).size !== sourceRefs.length) {
      invalid(`${field}[${index}] contains duplicate sourceRefs.`);
    }
    return {
      id,
      statement: item.statement,
      sourceRefs: [...sourceRefs],
    };
  });
}

/** Validate, detach and byte-bound reducer output before it can replace live state. */
export function validateRunContinuationState(
  value: unknown,
  input: {
    readonly runId: string;
    readonly validSourceRefs: ReadonlySet<string>;
    readonly requiredSourceRefs?: ReadonlySet<string>;
    readonly maximumBytes: number;
  },
): RunContinuationState {
  if (
    !Number.isSafeInteger(input.maximumBytes) ||
    input.maximumBytes < 1 ||
    !isRecord(value) ||
    Object.keys(value).some(
      (key) =>
        ![
          "version",
          "runId",
          "verifiedFacts",
          "hypotheses",
          "completedActions",
        ].includes(key),
    ) ||
    value.version !== RUN_CONTINUATION_STATE_VERSION ||
    value.runId !== input.runId
  ) {
    invalid("unsupported version, run binding, or object shape.");
  }
  const seenIds = new Set<string>();
  const state: RunContinuationState = {
    version: RUN_CONTINUATION_STATE_VERSION,
    runId: input.runId,
    verifiedFacts: parseEntries(
      value.verifiedFacts,
      "verifiedFacts",
      input.runId,
      input.validSourceRefs,
      seenIds,
    ),
    hypotheses: parseEntries(
      value.hypotheses,
      "hypotheses",
      input.runId,
      input.validSourceRefs,
      seenIds,
    ),
    completedActions: parseEntries(
      value.completedActions,
      "completedActions",
      input.runId,
      input.validSourceRefs,
      seenIds,
    ),
  };
  const requiredSources = input.requiredSourceRefs ?? new Set<string>();
  for (const source of requiredSources) {
    if (!input.validSourceRefs.has(source)) {
      invalid(`required source ${source} is not retained by this run.`);
    }
  }
  const suppliedSources = new Set(
    [state.verifiedFacts, state.hypotheses, state.completedActions]
      .flat()
      .flatMap((entry) => entry.sourceRefs),
  );
  for (const source of requiredSources) {
    if (!suppliedSources.has(source)) {
      invalid(`continuation state dropped required source ${source}.`);
    }
  }
  const serialized = JSON.stringify(state);
  if (Buffer.byteLength(serialized, "utf8") > input.maximumBytes) {
    invalid(`serialized state exceeds ${input.maximumBytes} UTF-8 bytes.`);
  }
  return state;
}

export function serializeRunContinuationState(
  state: Pick<
    RunContinuationState,
    "version" | "verifiedFacts" | "hypotheses" | "completedActions"
  >,
): string {
  return JSON.stringify({
    version: state.version,
    verifiedFacts: state.verifiedFacts,
    hypotheses: state.hypotheses,
    completedActions: state.completedActions,
  });
}
