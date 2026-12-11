import { createHash } from "node:crypto";
import type { ChatToolCall, ChatToolImagePart, ChatToolImageEvidence } from "./types.js";

interface Source { sourceRef: string; callId: string; toolName: string; contentIndex: number }
interface Entry { id: string; image: ChatToolImagePart; sources: Source[]; active: boolean; viewed: boolean }

/** One invocation owns this bank. Payload identity is independent of projection. */
export class VisualEvidenceBank {
  readonly #byHash = new Map<string, Entry>();
  readonly #byId = new Map<string, Entry>();
  get size() { return this.#byId.size; }

  capture(call: ChatToolCall, sourceRef: string, images: readonly ChatToolImagePart[]) {
    for (const image of images) {
      const hash = createHash("sha256").update(image.mediaType).update("\0").update(image.dataRef).digest("hex");
      let entry = this.#byHash.get(hash);
      if (!entry) {
        const id = "visual-" + (this.#byId.size + 1);
        entry = { id, image: { ...image, visualId: id }, sources: [], active: true, viewed: false };
        this.#byHash.set(hash, entry);
        this.#byId.set(id, entry);
      }
      entry.sources.push({ sourceRef, callId: call.id, toolName: call.name, contentIndex: image.partIndex });
      // A new observation is automatically offered, even if its pixels match an older one.
      entry.active = true;
      entry.viewed = false;
    }
  }

  manifest() {
    return [...this.#byId.values()].map(e => ({ id: e.id, active: e.active, sources: e.sources.map(s => ({ ...s })) }));
  }

  project(): ChatToolImageEvidence[] {
    return [...this.#byId.values()].filter(e => e.active).map(e => {
      const source = e.sources[0]!;
      return { callId: source.callId, toolName: source.toolName, images: [e.image] };
    });
  }

  markViewed() {
    for (const entry of this.#byId.values()) if (entry.active) entry.viewed = true;
  }

  validateRelease(ids: unknown, notes: readonly { sourceRefs: readonly string[] }[]): string[] {
    if (!Array.isArray(ids) || ids.some(id => typeof id !== "string") || new Set(ids).size !== ids.length)
      throw Error("Invalid visual release IDs");
    for (const id of ids) {
      const e = this.#byId.get(id);
      if (!e?.active || !e.viewed) throw Error("Unknown, inactive or not yet delivered visual evidence: " + id);
      if (!notes.some(n => e.sources.some(s => n.sourceRefs.includes(s.sourceRef))))
        throw Error("Save a finding, hypothesis or blocker linked to the image source before release: " + id);
    }
    return ids;
  }

  release(ids: readonly string[]) {
    for (const id of ids) this.#byId.get(id)!.active = false;
  }

  activate(id: string) {
    const e = this.#byId.get(id);
    if (!e) throw Error("Unknown visual evidence");
    e.active = true;
    return { status: "completed", visualId: id, historical: true, sources: e.sources, note: "Original retained pixels projected in the next request." };
  }

  has(id: string) { return this.#byId.has(id); }
}
