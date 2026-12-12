import type {
  ContextKnowledgeItem,
  ContextProjection,
  SerializedContextMeasurer,
} from "./types.js";

/** Render content once, preserving null, booleans, conditions and attribution. */
export function knowledgeText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value === null) return "null";
  if (typeof value === "object" && value !== null) {
    return JSON.stringify(value);
  }
  return String(value);
}

/** Shared model-facing allowlist. Identity and state/claim records stay internal. */
export function contextItemsForModel(items: readonly ContextKnowledgeItem[]) {
  return contextItemsForWorker(items);
}

/** Worker/user-message projection: semantic identity plus the retrieved record's readable label. */
export function contextItemsForWorker(items: readonly ContextKnowledgeItem[]) {
  const workspaces = new Map<string, number>();
  function readable(value: string, item: ContextKnowledgeItem) {
    const text = value.replace(
      /\[workspace:([^\]]+)\]|workspace: ([^;]+); revision:/gu,
      (_, prefix: string, source: string) => {
        const key = prefix ?? source;
        if (!workspaces.has(key)) workspaces.set(key, workspaces.size + 1);
        const name = "observed checkout " + workspaces.get(key);
        return prefix ? "[" + name + "]" : name + "; revision:";
      },
    );
    if (
      [item.id, item.evidenceId, item.semanticAddress].includes(text) ||
      /A008_v1_(?:project|conversation|task|agent|workspace)_[a-f0-9-]{36}/iu.test(
        text,
      )
    )
      throw Error(
        "Knowledge projection contains an unresolved internal reference",
      );
    return text;
  }
  return items.map((item) => ({
    label: readable(item.label ?? item.proposition, item),
    ...(item.history?.length
      ? { history: item.history.map((entry) => readable(entry, item)) }
      : {}),
    ...(item.provenance?.length
      ? { provenance: item.provenance.map((entry) => readable(entry, item)) }
      : {}),
  }));
}

export function serializeContextProjection(
  projection: ContextProjection,
): string {
  return JSON.stringify({
    taskId: projection.taskId,
    items: contextItemsForModel(projection.items),
  });
}

export class Utf8ByteContextMeasurer implements SerializedContextMeasurer {
  readonly unit = "utf8-bytes";

  measure(serializedContext: string): number {
    return Buffer.byteLength(serializedContext, "utf8");
  }
}
