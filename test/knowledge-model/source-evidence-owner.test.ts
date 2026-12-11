import test from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { CanonicalMemoryStore } from "../../src/memory/knowledge/canonical-store.js";
import { SourceEvidenceStore } from "../../src/runtime/source-evidence-store.js";
import { asArtifactId } from "../../src/memory/knowledge/ids.js";
import { asUtteranceId } from "../../src/memory/knowledge/evidence.js";
test("source transfer preserves raw attribution and unknown time outside semantic payloads", () => {
  const db = new Database(":memory:");
  try {
    const memory = new CanonicalMemoryStore(db, "a"),
      owner = new SourceEvidenceStore(db, memory.partitionId);
    const artifact = {
      id: asArtifactId("artifact-old"),
      contentKind: "dialogue_assertion" as const,
      locator: "conversation:example",
      ingestedAt: { unknown: true } as const,
    };
    const utterance = {
      id: asUtteranceId("utterance-old"),
      artifactId: artifact.id,
      speaker: "assistant",
      act: "assertion" as const,
      contentKind: artifact.contentKind,
      content: "Refactoring is complete.",
      assertedAt: { unknown: true } as const,
      ingestedAt: "2026-12-11T12:00:00Z",
    };
    const artifactId = owner.registerArtifact(artifact);
    const stored = owner.recordUtterance(utterance);
    assert.deepEqual(owner.artifact(artifactId), artifact);
    assert.deepEqual(owner.utterance(stored.id, stored.version), utterance);
    assert.deepEqual(owner.recordUtterance(utterance), stored);
    assert.throws(() =>
      owner.recordUtterance({ ...utterance, content: "Changed" }),
    );
    const sourceId = memory.addSource({
      ownerKind: "source_evidence",
      ownerRef: String(stored.id),
      versionRef: stored.version,
    });
    memory.mapExternal("utterance", utterance.id, {
      kind: "source",
      id: sourceId,
    });
    const other = new CanonicalMemoryStore(db, "b"),
      otherSources = new SourceEvidenceStore(db, other.partitionId);
    assert.equal(other.lookupExternal("utterance", utterance.id), undefined);
    assert.throws(() => otherSources.utterance(stored.id));
    assert.throws(() =>
      other.mapExternal("utterance", utterance.id, {
        kind: "source",
        id: sourceId,
      }),
    );
    const semantic = db.prepare("SELECT * FROM A008_semantic_source_ref").all();
    assert.ok(!JSON.stringify(semantic).includes(utterance.content));
    db.prepare("UPDATE A008_source_utterance SET content=? WHERE id=?").run(
      "tampered",
      stored.id,
    );
    assert.throws(() => owner.utterance(stored.id, stored.version));
  } finally {
    db.close();
  }
});
test("source and semantic records roll back together on failed import", () => {
  const db = new Database(":memory:");
  try {
    const memory = new CanonicalMemoryStore(db, "a"),
      owner = new SourceEvidenceStore(db, memory.partitionId);
    assert.throws(() =>
      memory.atomic(() => {
        owner.registerArtifact({
          id: asArtifactId("a"),
          contentKind: "source_code",
          locator: "file",
          ingestedAt: { unknown: true },
        });
        memory.addSource({ ownerKind: "file", ownerRef: "file" });
        throw new Error("injected");
      }),
    );
    for (const table of ["A008_source_artifact", "A008_semantic_source_ref"])
      assert.equal(
        (db.prepare(`SELECT COUNT(*) n FROM ${table}`).get() as { n: number })
          .n,
        0,
      );
  } finally {
    db.close();
  }
});
