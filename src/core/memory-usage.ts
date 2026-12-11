import { createHash } from "node:crypto";
import { z } from "zod";

export const MEMORY_USAGE_PREFIX = "<a008_memory_usage>";
const END = "</a008_memory_usage>";
const useSchema = z.enum([
  "supported_answer",
  "guided_action",
  "checked_supported",
  "checked_refuted",
]);
const reportSchema = z
  .array(
    z.strictObject({ position: z.number().int().positive(), use: useSchema }),
  )
  .max(256);
const bindingSchema = z.strictObject({
  knowledgeId: z.string().min(1),
  evidenceId: z.string().min(1),
  fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
  semanticAddress: z.string().optional(),
});
const entrySchema = bindingSchema.extend({ use: useSchema });
export const memoryUsageSnapshotSchema = z.strictObject({
  version: z.literal(1),
  turnKey: z.string().min(1),
  entries: z.array(entrySchema).max(2048),
});
export type MemoryUsageBinding = z.infer<typeof bindingSchema>;
export type MemoryUsageEntry = z.infer<typeof entrySchema>;
export type MemoryUsageSnapshot = z.infer<typeof memoryUsageSnapshotSchema>;
export const memoryUsageFingerprint = (value: unknown): string =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
export const MEMORY_USAGE_INSTRUCTION = `Memory use reporting: positions are 1-based in retrievedContext.items of this invocation. When an item actually helps your answer, decision, verification or tool action, report only its position and use category. At the start of ordinary assistant text (including tool-call rounds), optionally emit ${MEMORY_USAGE_PREFIX}[{"position":1,"use":"guided_action"}]${END}, then normal assistant text. Other categories: supported_answer, checked_supported, checked_refuted. Report refutation when checking disproves an item. Exposure alone is not use. Do not output private reasoning, database identifiers or extra calls just to report use. Omit the block when nothing was used.`;

/** Explicit output protocol; never interpret free prose or private reasoning. */
export function decodeMemoryUsage(content: string): {
  content: string;
  reports: z.infer<typeof reportSchema>;
} {
  if (!content.startsWith(MEMORY_USAGE_PREFIX)) return { content, reports: [] };
  const end = content.indexOf(END, MEMORY_USAGE_PREFIX.length);
  if (end < 0 || end > 16384) return { content: "", reports: [] };
  let reports: z.infer<typeof reportSchema> = [];
  try {
    reports = reportSchema.parse(
      JSON.parse(content.slice(MEMORY_USAGE_PREFIX.length, end)),
    );
  } catch {
    /* malformed report is not evidence */
  }
  return {
    content: content.slice(end + END.length).replace(/^\r?\n/, ""),
    reports,
  };
}
/** Withhold only the leading control frame; ordinary answer tokens still stream. */
export class MemoryUsageStream {
  private pending = "";
  private body = false;
  push(chunk: string): string {
    if (this.body) return chunk;
    this.pending += chunk;
    if (MEMORY_USAGE_PREFIX.startsWith(this.pending)) return "";
    if (!this.pending.startsWith(MEMORY_USAGE_PREFIX)) {
      this.body = true;
      const out = this.pending;
      this.pending = "";
      return out;
    }
    const end = this.pending.indexOf(END);
    if (end < 0) return "";
    this.body = true;
    const out = this.pending.slice(end + END.length).replace(/^\r?\n/, "");
    this.pending = "";
    return out;
  }
  finish(): string {
    if (this.body) return "";
    const out = this.pending.startsWith(MEMORY_USAGE_PREFIX)
      ? ""
      : this.pending;
    this.pending = "";
    this.body = true;
    return out;
  }
}
export class MemoryUsageLedger {
  private entries = new Map<string, MemoryUsageEntry>();
  readonly bindings: readonly (MemoryUsageBinding | null)[];
  constructor(
    readonly turnKey: string,
    bindings: readonly (MemoryUsageBinding | null)[],
    snapshot?: MemoryUsageSnapshot,
  ) {
    this.bindings = bindings.map((x) =>
      x === null ? null : bindingSchema.parse(x),
    );
    if (snapshot) {
      const saved = memoryUsageSnapshotSchema.parse(snapshot);
      if (saved.turnKey !== turnKey)
        throw new Error("Memory usage belongs to another turn");
      for (const entry of saved.entries)
        this.entries.set(this.key(entry), entry);
    }
  }
  private key(b: MemoryUsageBinding): string {
    return JSON.stringify([b.evidenceId, b.fingerprint]);
  }
  accept(reports: unknown): void {
    const parsed = reportSchema.safeParse(reports);
    if (!parsed.success) return;
    for (const report of parsed.data) {
      const binding = this.bindings[report.position - 1];
      if (!binding) continue;
      const key = this.key(binding);
      const old = this.entries.get(key);
      // A later positive report cannot erase a known refutation in this turn.
      this.entries.set(key, {
        ...binding,
        use: old?.use === "checked_refuted" ? old.use : report.use,
      });
    }
  }
  snapshot(): MemoryUsageSnapshot {
    return memoryUsageSnapshotSchema.parse({
      version: 1,
      turnKey: this.turnKey,
      entries: [...this.entries.values()],
    });
  }
}
