import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { appendFile, mkdir, stat } from "node:fs/promises";
import { dirname } from "node:path";
import { serializeChatMessages } from "../core/chat-invocation.js";
import type {
  ChatCallbacks,
  ChatCompletion,
  ChatRequest,
  ChatTransport,
} from "../core/types.js";
import type { FetchLike } from "../providers/nvidia/nvidia-chat-transport.js";

export type DebugTraceMode = "off" | "safe" | "raw";
export type DebugTraceSurface = "cli" | "acp" | "test";

export type DebugTracePhase =
  | "turn_start"
  | "memory_read"
  | "chat_request"
  | "chat_response"
  | "analyze_request"
  | "analyze_response"
  | "classify_request"
  | "classify_response"
  | "provider_http_request"
  | "provider_http_response"
  | "commit"
  | "index"
  | "turn_complete"
  | "memory_failure"
  | "trace_sink_failure"
  | "trace_truncated";

export interface DebugTraceEvent {
  readonly ts: string;
  readonly seq?: number;
  readonly traceId: string;
  readonly httpCallId?: string;
  readonly surface: DebugTraceSurface;
  readonly phase: DebugTracePhase;
  readonly operation?: string;
  readonly status?: "ok" | "error" | "cancelled" | "degraded";
  readonly chatStatus?: string;
  readonly memoryStatus?: string;
  readonly sizes?: Readonly<Record<string, number>>;
  readonly selectedMemoryIds?: readonly string[];
  readonly commit?: Readonly<Record<string, string | number | boolean>>;
  readonly index?: Readonly<Record<string, string>>;
  readonly summary?: string;
  readonly payload?: unknown;
  readonly truncated?: boolean;
  readonly errorCode?: string;
}

export interface DebugTraceObserver {
  readonly mode: DebugTraceMode;
  emit(event: Omit<DebugTraceEvent, "ts"> & { readonly ts?: string }): void;
  track(pending: Promise<void>): void;
  flush(): Promise<void>;
  close(): Promise<void>;
  consumeSinkFailure(): string | undefined;
}

export interface DebugTraceObserverOptions {
  readonly mode: DebugTraceMode;
  readonly surface: DebugTraceSurface;
  readonly filePath?: string;
  readonly stderr?: NodeJS.WritableStream;
  readonly secrets?: readonly string[];
  readonly maxEventChars?: number;
  readonly maxFileBytes?: number;
  readonly now?: () => Date;
}

const SECRET_HEADER =
  /^(authorization|proxy-authorization|x-api-key|api-key|cookie|set-cookie)$/iu;
const SECRET_HEADER_PART = /(api-?key|token|secret|password|authorization)/iu;
export const DEFAULT_TRACE_EVENT_CHARS = 65_536;
export const DEFAULT_TRACE_FILE_BYTES = 8 * 1024 * 1024;
// Explicit raw diagnostics must fit ordinary requests after nested JSON escaping.
const RAW_TRACE_EVENT_CHARS = 8 * 1024 * 1024;
const RAW_TRACE_FILE_BYTES = 256 * 1024 * 1024;
const RAW_WARNING =
  "raw debug trace writes local prompts, projected memory, reasoning, answers, and semantic JSON";

export function redactHeaders(
  headers: HeadersInit | undefined,
): Record<string, string> {
  const result: Record<string, string> = {};
  if (headers === undefined) {
    return result;
  }
  new Headers(headers).forEach((value, key) => {
    result[key] =
      SECRET_HEADER.test(key) || SECRET_HEADER_PART.test(key)
        ? "[redacted]"
        : value;
  });
  return result;
}

export function redactSecrets(
  value: string,
  secrets: readonly string[],
): string {
  let result = value;
  for (const secret of secrets) {
    if (secret.length >= 8) {
      result = result.split(secret).join("[redacted]");
    }
  }
  return result;
}


// Only byte sizes and counts escape in safe mode. Native protocol overhead
// is measured separately from the semantic envelope.
export function sdeaProjectionSizes(
  request: ChatRequest,
): Record<string, number> {
  const index = request.messages.findLastIndex(
    (m) => m.role === "user" && m.content.startsWith('{"retrievedContext"'),
  );
  if (index < 0) return {};
  const bytes = (value: unknown) => Buffer.byteLength(JSON.stringify(value));
  try {
    const content = request.messages[index]!.content;
    const { retrievedContext, workingState: w } = JSON.parse(content);
    if (w?.format !== "sdea_v1" || !Number.isSafeInteger(w.revision)) return {};
    return {
      sdeaRevision: w.revision,
      ...(Number.isSafeInteger(w.unchangedRounds) ? {unchangedRounds:w.unchangedRounds} : {}),
      envelopeBytes: Buffer.byteLength(content),
      retrievalBytes: bytes(retrievedContext),
      taskKnowledgeBytes: bytes(w.candidateNotes),
      taskNotes: w.candidateNotes.length,
      historicalNotes: w.candidateNotes.filter(
        (n: { freshness?: string }) => n.freshness,
      ).length,
      executionHistoryBytes: bytes(w.executionHistory),
      priorResults: w.executionHistory.length,
      activeEvidenceBytes:
        bytes(w.evidence) + (w.exactExcerpts ? bytes(w.exactExcerpts) : 0),
      nativeTailBytes: bytes(request.messages.slice(index + 1)),
      toolSchemaBytes: bytes(request.tools ?? []),
    };
  } catch {
    return {};
  }
}
function semanticOperation(
  request: ChatRequest,
):
  | "knowledge_analysis"
  | "sdea_observation"
  | "relation_classification"
  | "retrieval_scope"
  | undefined {
  const content = request.messages.at(-1)?.content;
  if (content === undefined) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(content) as unknown;
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return undefined;
    }
    const operation = (parsed as { readonly operation?: unknown }).operation;
    if (
      operation === "sdea_observation" ||
      operation === "knowledge_analysis" ||
      operation === "relation_classification" ||
      operation === "retrieval_scope"
    ) {
      return operation;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function createDebugTracer(
  options: DebugTraceObserverOptions,
): DebugTraceObserver {
  if (options.mode === "off") {
    return new OffDebugTracer();
  }
  return new WritingDebugTracer(options);
}

class OffDebugTracer implements DebugTraceObserver {
  readonly mode = "off" as const;

  emit(): void {}

  track(): void {}

  async flush(): Promise<void> {}

  async close(): Promise<void> {}

  consumeSinkFailure(): undefined {
    return undefined;
  }
}

class WritingDebugTracer implements DebugTraceObserver {
  readonly mode: Exclude<DebugTraceMode, "off">;
  readonly #surface: DebugTraceSurface;
  readonly #filePath: string | undefined;
  readonly #stderr: NodeJS.WritableStream | undefined;
  readonly #secrets: readonly string[];
  readonly #maxEventChars: number;
  readonly #maxFileBytes: number;
  readonly #now: () => Date;
  #writes: Promise<void> = Promise.resolve();
  #fileBytes = 0;
  #fileStopped = false;
  #prepared = false;
  #sinkFailure: string | undefined;
  #warnedRaw = false;
  #seq = 0;

  constructor(options: DebugTraceObserverOptions) {
    this.mode = options.mode === "raw" ? "raw" : "safe";
    this.#surface = options.surface;
    this.#filePath = options.filePath;
    this.#stderr = options.stderr;
    this.#secrets = options.secrets ?? [];
    this.#maxEventChars = options.maxEventChars ?? (this.mode === "raw" ? RAW_TRACE_EVENT_CHARS : DEFAULT_TRACE_EVENT_CHARS);
    this.#maxFileBytes = options.maxFileBytes ?? (this.mode === "raw" ? RAW_TRACE_FILE_BYTES : DEFAULT_TRACE_FILE_BYTES);
    this.#now = options.now ?? (() => new Date());
  }

  emit(event: Omit<DebugTraceEvent, "ts"> & { readonly ts?: string }): void {
    const record = this.#prepare(event);
    if (this.mode === "safe" && this.#stderr !== undefined) {
      this.#writeStderr(record);
    }
    if (this.#filePath !== undefined) {
      this.#writes = this.#writes
        .then(() => this.#append(record))
        .catch((error: unknown) => {
          this.#sinkFailure =
            error instanceof Error ? error.message : "trace sink failed";
        });
    }
  }

  track(pending: Promise<void>): void {
    this.#writes = this.#writes
      .then(() => pending)
      .catch((error: unknown) => {
        this.#sinkFailure =
          error instanceof Error ? error.message : "trace sink failed";
      });
  }

  async flush(): Promise<void> {
    let current = this.#writes;
    while (true) {
      await current;
      if (current === this.#writes) {
        return;
      }
      current = this.#writes;
    }
  }

  async close(): Promise<void> {
    await this.flush();
  }

  consumeSinkFailure(): string | undefined {
    const failure = this.#sinkFailure;
    this.#sinkFailure = undefined;
    return failure;
  }

  #prepare(
    event: Omit<DebugTraceEvent, "ts"> & { readonly ts?: string },
  ): DebugTraceEvent {
    const raw: DebugTraceEvent = {
      ts: event.ts ?? this.#now().toISOString(),
      seq: event.seq ?? (this.#seq += 1),
      traceId: event.traceId,
      ...(event.httpCallId === undefined
        ? {}
        : { httpCallId: event.httpCallId }),
      surface: event.surface ?? this.#surface,
      phase: event.phase,
      ...(event.operation === undefined ? {} : { operation: event.operation }),
      ...(event.status === undefined ? {} : { status: event.status }),
      ...(event.chatStatus === undefined
        ? {}
        : { chatStatus: event.chatStatus }),
      ...(event.memoryStatus === undefined
        ? {}
        : { memoryStatus: event.memoryStatus }),
      ...(event.sizes === undefined ? {} : { sizes: { ...event.sizes } }),
      ...(event.selectedMemoryIds === undefined
        ? {}
        : { selectedMemoryIds: [...event.selectedMemoryIds] }),
      ...(event.commit === undefined ? {} : { commit: { ...event.commit } }),
      ...(event.index === undefined ? {} : { index: { ...event.index } }),
      ...(event.summary === undefined ? {} : { summary: event.summary }),
      ...(this.mode === "raw" && event.payload !== undefined
        ? { payload: event.payload }
        : {}),
      ...(event.truncated === true ? { truncated: true } : {}),
      ...(event.errorCode === undefined ? {} : { errorCode: event.errorCode }),
    };
    return this.#bound(this.#redact(raw));
  }

  #redact(event: DebugTraceEvent): DebugTraceEvent {
    const serialized = redactSecrets(JSON.stringify(event), this.#secrets);
    return JSON.parse(serialized) as DebugTraceEvent;
  }

  #bound(event: DebugTraceEvent): DebugTraceEvent {
    const serialized = JSON.stringify(event);
    if (serialized.length <= this.#maxEventChars) {
      return event;
    }
    if (event.payload !== undefined) {
      const payloadText =
        typeof event.payload === "string"
          ? event.payload
          : JSON.stringify(event.payload);
      // Measure the actual serialized record: an already JSON-encoded body
      // can expand substantially when escaped again. Preserve the largest prefix.
      let low = 0, high = Math.min(payloadText.length, this.#maxEventChars);
      let best: DebugTraceEvent | undefined;
      while (low <= high) {
        const middle = Math.floor((low + high) / 2);
        const reduced: DebugTraceEvent = { ...event, payload: payloadText.slice(0, middle), truncated: true };
        if (JSON.stringify(reduced).length <= this.#maxEventChars) {
          best = reduced;
          low = middle + 1;
        } else high = middle - 1;
      }
      if (best) return best;
    }
    const { payload: _payload, ...rest } = event;
    return { ...rest, truncated: true };
  }

  #writeStderr(event: DebugTraceEvent): void {
    if (this.#stderr === undefined) {
      return;
    }
    const parts = [
      "trace>",
      event.phase,
      event.operation === undefined ? undefined : event.operation,
      event.status === undefined ? undefined : event.status,
      event.summary,
    ].filter((part): part is string => part !== undefined && part.length > 0);
    this.#stderr.write(`${parts.join(" ")}\n`);
  }

  async #append(event: DebugTraceEvent): Promise<void> {
    if (this.#filePath === undefined || this.#fileStopped) {
      return;
    }
    if (!this.#prepared) {
      await mkdir(dirname(this.#filePath), { recursive: true });
      if (this.mode === "raw" && !this.#warnedRaw) {
        this.#warnedRaw = true;
        await appendFile(
          this.#filePath,
          `${JSON.stringify({
            ts: this.#now().toISOString(),
            traceId: "trace-warning",
            surface: this.#surface,
            phase: "turn_start",
            summary: RAW_WARNING,
          })}\n`,
          "utf8",
        );
      }
      try {
        this.#fileBytes = (await stat(this.#filePath)).size;
      } catch {
        this.#fileBytes = 0;
      }
      this.#prepared = true;
    }
    const line = `${JSON.stringify(event)}\n`;
    const nextBytes = this.#fileBytes + Buffer.byteLength(line, "utf8");
    if (nextBytes > this.#maxFileBytes) {
      this.#fileStopped = true;
      const truncated = `${JSON.stringify({
        ts: this.#now().toISOString(),
        traceId: event.traceId,
        surface: this.#surface,
        phase: "trace_truncated",
        truncated: true,
        sizes: { fileBytes: this.#fileBytes, maxFileBytes: this.#maxFileBytes },
      })}\n`;
      if (
        this.#fileBytes + Buffer.byteLength(truncated, "utf8") <=
        this.#maxFileBytes
      ) {
        await appendFile(this.#filePath, truncated, "utf8");
      }
      return;
    }
    await appendFile(this.#filePath, line, "utf8");
    this.#fileBytes = nextBytes;
  }
}

export class TraceIdHolder {
  current = "unassigned";
}

export const debugTraceIdStorage = new AsyncLocalStorage<string>();

export function currentTraceId(fallback = "unassigned"): string {
  return debugTraceIdStorage.getStore() ?? fallback;
}

export async function withTraceId<T>(
  traceId: string,
  work: () => Promise<T>,
): Promise<T> {
  return debugTraceIdStorage.run(traceId, work);
}

export function tracedChatTransport(
  inner: ChatTransport,
  tracer: DebugTraceObserver,
  surface: DebugTraceSurface,
  correlation: TraceIdHolder = new TraceIdHolder(),
): ChatTransport {
  if (tracer.mode === "off") {
    return inner;
  }
  return {
    ...(inner.measureRequest ? { measureRequest: inner.measureRequest.bind(inner) } : {}),
    async complete(request: ChatRequest, callbacks: ChatCallbacks = {}) {
      const operation = semanticOperation(request) ?? "chat";
      const serialized = JSON.stringify(
        request.tools
          ? { messages: request.messages, tools: request.tools }
          : request.messages,
      );
      const requestPhase =
        operation === "knowledge_analysis" || operation === "sdea_observation"
          ? "analyze_request"
          : operation === "relation_classification" ||
              operation === "retrieval_scope"
            ? "classify_request"
            : "chat_request";
      const responsePhase =
        operation === "knowledge_analysis" || operation === "sdea_observation"
          ? "analyze_response"
          : operation === "relation_classification" ||
              operation === "retrieval_scope"
            ? "classify_response"
            : "chat_response";
      tracer.emit({
        traceId: currentTraceId(correlation.current),
        surface,
        phase: requestPhase,
        operation,
        sizes: {
          ...sdeaProjectionSizes(request),
          messageCount: request.messages.length,
          requestBytes: Buffer.byteLength(serialized, "utf8"),
          imageDataBytes: [...(request.imageAttachments ?? []), ...(request.toolImages ?? []).flatMap(e => e.images)].reduce((sum, image) => sum + Buffer.byteLength(image.dataRef, "utf8"), 0),
        },
        summary: `messages=${request.messages.length}`,
        payload: tracer.mode === "raw" ? serialized : undefined,
      });
      try {
        const completion = await inner.complete(request, {
          onDelta: (delta) => callbacks.onDelta?.(delta),
        });
        tracer.emit({
          traceId: currentTraceId(correlation.current),
          surface,
          phase: responsePhase,
          operation,
          status: "ok",
          sizes: {
            contentChars: completion.message.content.length,
            reasoningChars: completion.reasoning?.length ?? 0,
          },
          payload:
            tracer.mode === "raw"
              ? {
                  content: completion.message.content,
                  reasoning: completion.reasoning ?? "",
                }
              : undefined,
        });
        return completion;
      } catch (error) {
        tracer.emit({
          traceId: currentTraceId(correlation.current),
          surface,
          phase: responsePhase,
          operation,
          status:
            error instanceof Error && /cancel/iu.test(error.message)
              ? "cancelled"
              : "error",
          errorCode: error instanceof Error ? error.name : "error",
          summary: error instanceof Error ? error.message : "transport failed",
        });
        throw error;
      }
    },
  };
}

export function tracedFetch(
  inner: FetchLike,
  tracer: DebugTraceObserver,
  surface: DebugTraceSurface,
  correlation: TraceIdHolder = new TraceIdHolder(),
): FetchLike {
  if (tracer.mode === "off") {
    return inner;
  }
  return async (input, init) => {
    const traceId = currentTraceId(correlation.current);
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    const method =
      init?.method ?? (input instanceof Request ? input.method : "POST");
    const headers = redactHeaders(
      init?.headers ?? (input instanceof Request ? input.headers : undefined),
    );
    const rawBody = typeof init?.body === "string" ? init.body : "";
    const httpCallId = randomUUID();
    const started = Date.now();
    const operation = providerOperationFromBody(rawBody);
    tracer.emit({
      traceId,
      httpCallId,
      surface,
      phase: "provider_http_request",
      operation,
      sizes: { requestBytes: Buffer.byteLength(rawBody, "utf8") },
      summary: `${method} ${url}`,
      payload:
        tracer.mode === "raw"
          ? { url, method, headers, body: rawBody }
          : { url, method, headers },
    });
    try {
      const response = await inner(input, init);
      const clone = response.clone();
      tracer.track(
        clone.text().then((text) => {
          tracer.emit({
            traceId,
            httpCallId,
            surface,
            phase: "provider_http_response",
            operation,
            status: response.ok ? "ok" : "error",
            sizes: {
              responseBytes: Buffer.byteLength(text, "utf8"),
              httpStatus: response.status,
              elapsedMs: Date.now() - started,
            },
            summary: `HTTP ${response.status}`,
            payload:
              tracer.mode === "raw"
                ? { httpStatus: response.status, body: text }
                : undefined,
          });
        }),
      );
      return response;
    } catch (error) {
      tracer.emit({
        traceId,
        httpCallId,
        surface,
        phase: "provider_http_response",
        operation,
        status: "error",
        summary: "fetch failed",
        sizes: { elapsedMs: Date.now() - started },
        ...networkErrorCode(error),
      });
      throw error;
    }
  };
}

/** Do not serialize error causes: they may contain credentials, URLs or request bodies. */
function networkErrorCode(error: unknown): { errorCode?: string } {
  let value = error;
  for (let depth = 0; depth < 5 && value && typeof value === "object"; depth++) {
    const e = value as { code?: unknown; cause?: unknown };
    if (typeof e.code === "string" && /^(?:UND_ERR_[A-Z_]+|E(?:CONNRESET|CONNREFUSED|TIMEDOUT|PIPE|HOSTUNREACH|NETUNREACH|AI_AGAIN|NOTFOUND)|ABORT_ERR|ERR_TLS_[A-Z_]+|CERT_HAS_EXPIRED|UNABLE_TO_VERIFY_LEAF_SIGNATURE)$/u.test(e.code)) return { errorCode: e.code };
    value = e.cause;
  }
  return {};
}

function providerOperationFromBody(rawBody: string): string {
  try {
    const payload = JSON.parse(rawBody) as {
      readonly messages?: Array<{ readonly content?: unknown }>;
    };
    const content = payload.messages?.at(-1)?.content;
    if (typeof content !== "string") {
      return "chat";
    }
    const envelope = JSON.parse(content) as { readonly operation?: unknown };
    if (
      envelope.operation === "sdea_observation" ||
      envelope.operation === "knowledge_analysis" ||
      envelope.operation === "relation_classification" ||
      envelope.operation === "retrieval_scope"
    ) {
      return envelope.operation;
    }
  } catch {
    return "chat";
  }
  return "chat";
}

export function completionPayload(completion: ChatCompletion): {
  readonly content: string;
  readonly reasoning: string;
} {
  return {
    content: completion.message.content,
    reasoning: completion.reasoning ?? "",
  };
}
