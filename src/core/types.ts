import type { RunContinuationPolicy, RunExecutionStateSeed } from "./chat-continuation.js";

export type ChatRole = "system" | "user" | "assistant";

export type GeneratedImageStatus =
  "pending" | "completed" | "failed" | "cancelled";

export interface ChatTextContentPart {
  readonly type: "text";
  readonly text: string;
}

export interface ChatGeneratedImageContentPart {
  readonly type: "generated_image";
  readonly generationId: string;
  readonly prompt: string;
  readonly status: GeneratedImageStatus;
  readonly locator?: string | undefined;
  readonly mediaType?: string | undefined;
  readonly filename?: string | undefined;
  readonly error?: string | undefined;
}

export type ChatContentPart =
  ChatTextContentPart | ChatGeneratedImageContentPart;
export type ChatContent = string | readonly ChatContentPart[];

export interface ChatMessage {
  readonly role: ChatRole;
  readonly content: ChatContent;
}

/** Provider-facing text message. Durable multimodal content is projected separately. */
export interface ChatTextMessage {
  readonly role: ChatRole;
  readonly content: string;
}

export interface ChatToolDefinition {
  readonly strict?: boolean;
  readonly name: string;
  readonly description: string;
  readonly parameters: Record<string, unknown>;
}
export interface ChatToolCall {
  readonly id: string;
  readonly name: string;
  readonly arguments: string;
}
/** Tool observations are invocation data, never committed conversation history. */
export type ChatWireMessage =
  | ChatTextMessage
  | {
      readonly role: "assistant";
      readonly content: string;
      readonly toolCalls: readonly ChatToolCall[];
      readonly reasoning?: string;
      readonly responseItems?: readonly Record<string, unknown>[];
    }
  | {
      readonly role: "tool";
      readonly toolCallId: string;
      readonly content: string;
    };
export interface ChatTools {
  /** Record runtime-only selection in the existing raw tool evidence stream. */
  readonly recordSelection?: (call: ChatToolCall, result: string, status?: "completed" | "failed") => Promise<void>;
  /** Product runtime: compact catalog, demand-loaded schemas and completed work. */
  readonly durableWorkingContext?: {
    readonly persist: (input: import("./chat-continuation.js").RunContinuationCheckpointWrite) => Promise<void>;
    readonly recovery?: import("./chat-continuation.js").RunContinuationRecoveryBridge;
  };
  readonly workingContext?: {
    readonly maximumRequestBytes?: number;
    readonly maximumStateBytes: number;
    readonly reducerInputBytes: number;
    readonly reducerOutputTokens: number;
    /** Stateful, self-contained run working document. */
    readonly workflowEnabled?: boolean;
    readonly stateDrivenEnabled?: boolean;
    readonly preselected?: boolean;
  };
  readonly definitions: readonly ChatToolDefinition[];
  readonly maximumCalls: number;
  /** Opt-in, ephemeral compaction for completed tool interactions in this turn. */
  readonly continuation?: RunContinuationPolicy;
  /** Trusted per-run status, separate from model-reduced continuation evidence. */
  readonly executionState?: {
    readonly objective: string;
    readonly seed: RunExecutionStateSeed;
    readonly maximumBytes?: number;
  };
  execute(call: ChatToolCall, signal?: AbortSignal, onImages?: (images: readonly ChatToolImagePart[]) => void): Promise<string>;
}

export interface ChatGenerationOptions {
  readonly temperature?: number | null;
  readonly topP?: number | null;
  readonly maxTokens?: number;
  readonly reasoningBudget?: number | null;
  readonly enableThinking?: boolean | null;
  readonly stream?: boolean;
  readonly reasoningEffort?: string | null;
  readonly seed?: number | null;
  readonly stop?: readonly string[] | null;
}

export interface ChatImageAttachment {
  readonly mediaType: string;
  /** Provider-ready transient reference (normally a data URL); never committed to history. */
  readonly dataRef: string;
}

/** Transient visual evidence, identified by original MCP content position. */
export interface ChatToolImagePart extends ChatImageAttachment {
  readonly partIndex: number;
  readonly visualId?: string;
}
export interface ChatToolImageEvidence {
  readonly callId: string;
  readonly toolName: string;
  readonly images: readonly ChatToolImagePart[];
}

export interface SerializedChatRequestMeasurement {
  readonly routeId: string;
  readonly serializedBytes: number;
}

export interface ChatRequest {
  readonly model: string;
  readonly messages: readonly ChatWireMessage[];
  readonly imageAttachments?: readonly ChatImageAttachment[];
  readonly toolImages?: readonly ChatToolImageEvidence[];
  readonly tools?: readonly ChatToolDefinition[];
  readonly options?: ChatGenerationOptions;
  readonly outputSchema?: { readonly name: string; readonly schema: Readonly<Record<string, unknown>> };
  readonly signal?: AbortSignal;
}

export type ChatDeltaType = "reasoning" | "content";

export interface ChatDelta {
  readonly type: ChatDeltaType;
  readonly text: string;
}

export interface ChatUsage {
  readonly promptTokens?: number;
  readonly completionTokens?: number;
  readonly totalTokens?: number;
}

export interface ChatExecutionEvidence {
  readonly id?: string;
  readonly replayed?: boolean;
  readonly diagnosticKind?: string;
}

export interface ChatCompletion {
  readonly memoryUsage?: import("./memory-usage.js").MemoryUsageSnapshot;
  /** Opaque native continuation items; excluded from committed chat. */
  readonly responseItems?: readonly Record<string, unknown>[];
  readonly message: ChatTextMessage;
  readonly reasoning?: string;
  readonly finishReason?: string | null;
  readonly usage?: ChatUsage;
  readonly toolCalls?: readonly ChatToolCall[];
  /** Execution-level identity/diagnostics; never semantic memory or chat content. */
  readonly execution?: ChatExecutionEvidence;
}

export interface ChatCallbacks {
  readonly onDelta?: (delta: ChatDelta) => void;
}

export interface ChatTransport {
  /** Exact selected-route request measurement using the same serializer as dispatch. */
  measureRequest?(request: ChatRequest): SerializedChatRequestMeasurement;
  complete(
    request: ChatRequest,
    callbacks?: ChatCallbacks,
  ): Promise<ChatCompletion>;
}

/**
 * An input a model accepts. Text is universal but stated rather than implied,
 * so a profile never has an empty list.
 */
export type ModelModality = "text" | "image" | "video" | "audio";

/** Who executes a prepared chat call. Distinct from vendor `provider`. */
export type ExecutionProvider =
  "openai" | "nvidia" | "kie" | "openrouter" | "groq" | "google" | "opencode";

export interface ModelProfile {
  readonly id: string;
  readonly name: string;
  readonly provider: string;
  /**
   * A008-owned execution route. ACME receives this as `providerHint`.
   * Vendor identity stays in `provider` (Kimi is `moonshotai`, executed by NVIDIA).
   */
  readonly executionProvider?: ExecutionProvider;
  readonly defaults: ChatGenerationOptions;
  /**
   * What the model accepts as input.
   *
   * Canonical committed chat may be multimodal under ADR 0045. Provider
   * invocation remains capability-gated and uses an explicit projection rather
   * than leaking durable source-store metadata into unsupported routes.
   */
  readonly inputModalities: readonly ModelModality[];
  /**
   * Where this profile's numbers came from, as an ISO date. A profile without
   * it is unverified and should be treated as a guess.
   */
  readonly verifiedOn?: string;
}
