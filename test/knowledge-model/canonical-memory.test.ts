import test from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { CanonicalMemoryStore } from "../../src/memory/knowledge/canonical-store.js";
import {
  meaningSchema,
  aboutTimeSchema,
  lifecyclePolicySchema,
} from "../../src/memory/knowledge/canonical-contracts.js";
const now = "2026-12-11T12:00:00Z";
const policy = {
  version: "exponential-v1" as const,
  decayLambda: 0,
  threshold: 0.5,
  boost: 0.2,
  maximum: 1 as const,
};
function fixture() {
  const db = new Database(":memory:");
  const store = new CanonicalMemoryStore(db, "project-a");
  const project = store.createObject({
    kind: "project",
    identityKey: "project-a",
    displayName: "Thorium",
  });
  const file = store.createObject({
    kind: "file",
    identityKey: "file:series",
    displayName: "series",
    parentId: project,
    relativeLocator: "patch_scripts/series/series",
  });
  const address = store.createAddress({
    subjectId: file,
    predicate: "refactoring",
    cardinality: "single",
    valueType: "string",
  });
  const source = store.addSource({
    ownerKind: "repository",
    ownerRef: "handoff.md",
    versionRef: "commit-example",
    observedAt: now,
  });
  const input = (value: string, role: "current" | "evidence" = "current") => ({
    addressId: address,
    meaning: { kind: "value" as const, value },
    role,
    aboutTime: { kind: "unknown" as const },
    knownAt: now,
  });
  return { db, store, project, file, address, source, input };
}
test("canonical schema has nineteen owned tables including ordered event effects, no full-record payload", () => {
  const { db } = fixture();
  try {
    const tables = db
      .prepare(
        "SELECT name,sql FROM sqlite_master WHERE type='table' AND name LIKE 'A008_semantic_%'",
      )
      .all() as { name: string; sql: string }[];
    assert.equal(tables.length, 19);
    assert.ok(tables.every((t) => !t.sql.includes("payload_json")));
  } finally {
    db.close();
  }
});
test("atomic correction retains wrong history with explicit qualification and unknown world time", () => {
  const { db, store, input, source } = fixture();
  try {
    const before = store.putKnowledge(input("not started"));
    const result = store.change({
      before: [before],
      after: input("completed"),
      kind: "correction",
      reason: "repository handoff confirms completion",
      occurrence: "turn-1",
      at: now,
      sourceIds: [source],
    });
    assert.equal(store.knowledge(before).role, "history");
    assert.equal(
      JSON.parse(store.knowledge(before).meaning_json).value,
      "not started",
    );
    const projected = store.project([before, result.knowledgeId]);
    assert.match(projected.items[0]!.text, /correction/);
    assert.match(projected.items[0]!.text, /completed/);
    assert.match(projected.items[1]!.text, /Thorium.*patch_scripts/);
    assert.match(projected.items[1]!.text, /time unknown/);
    assert.deepEqual(
      JSON.parse(store.knowledge(result.knowledgeId).about_time_json),
      { kind: "unknown" },
    );
    assert.equal(db.prepare("PRAGMA foreign_key_check").all().length, 0);
  } finally {
    db.close();
  }
});
test("failed change rolls back old role, new row and change links", () => {
  const { db, store, input, source } = fixture();
  try {
    const before = store.putKnowledge(input("not started"));
    assert.throws(() =>
      store.change({
        before: [before],
        after: input("complete"),
        kind: "transition",
        reason: "",
        occurrence: "t",
        at: now,
        sourceIds: [source],
      }),
    );
    assert.equal(store.knowledge(before).role, "current");
    assert.equal(
      (
        db.prepare("SELECT COUNT(*) n FROM A008_semantic_knowledge").get() as {
          n: number;
        }
      ).n,
      1,
    );
    assert.equal(
      (
        db.prepare("SELECT COUNT(*) n FROM A008_semantic_change").get() as {
          n: number;
        }
      ).n,
      0,
    );
  } finally {
    db.close();
  }
});
test("conflict is not resolved by dormancy or latest-write, resolution requires source", () => {
  const { db, store, input, source } = fixture();
  try {
    const a = store.putKnowledge(input("not started")),
      b = store.putKnowledge(input("complete", "evidence"));
    store.attachLifecycle(a, 0.9, now, policy);
    store.attachLifecycle(b, 0.1, now, policy);
    const conflict = store.openConflict([a, b], "contradictory status", now);
    assert.match(
      store.project([a]).items[0]!.text,
      /UNRESOLVED CONFLICT.*complete/,
    );
    assert.throws(() =>
      store.resolveConflict(conflict, b, [], "verified", "turn", now),
    );
    store.resolveConflict(
      conflict,
      b,
      [source],
      "verified in handoff",
      "turn",
      now,
    );
    assert.equal(store.knowledge(a).role, "history");
    assert.equal(store.knowledge(b).role, "current");
    assert.doesNotMatch(store.project([b]).items[0]!.text, /UNRESOLVED/);
    assert.match(store.project([a]).items[0]!.text, /conflict_resolution/);
  } finally {
    db.close();
  }
});
test("same labels cannot cross project boundaries through links or lookups", () => {
  const { db, store, input, file } = fixture();
  try {
    const other = new CanonicalMemoryStore(db, "project-b");
    const object = other.createObject({
      kind: "file",
      identityKey: "file:series",
      displayName: "series",
    });
    const k = other.putKnowledge({
      subjectId: object,
      meaning: { kind: "text", text: "different" },
      role: "evidence",
      aboutTime: { kind: "unknown" },
      knownAt: now,
    });
    const own = store.putKnowledge(input("a"));
    assert.throws(() => store.knowledge(k));
    assert.throws(() => store.attachObject(own, object, "object", 0));
    assert.throws(() => store.openConflict([own, k], "mixed", now));
    assert.throws(() =>
      other.createAddress({
        subjectId: file,
        predicate: "p",
        cardinality: "single",
        valueType: "string",
      }),
    );
  } finally {
    db.close();
  }
});
test("dormant direct and associative recall never boosts, reinforcement is exactly once and threshold-based", () => {
  const { db, store, input, file } = fixture();
  try {
    const seed = store.putKnowledge(input("complete"));
    const dormant = store.putKnowledge({
      subjectId: file,
      meaning: { kind: "text", text: "location guide" },
      role: "evidence",
      aboutTime: { kind: "unknown" },
      knownAt: now,
    });
    store.attachLifecycle(seed, 0.8, now, policy);
    store.attachLifecycle(dormant, 0.1, now, policy);
    store.classify(seed, { tags: ["refactoring"], domains: [] });
    store.classify(dormant, { tags: ["location"], domains: [] });
    assert.deepEqual(store.search(["location"], now), []);
    assert.deepEqual(store.search([], now, { directIds: [dormant] }), [
      dormant,
    ]);
    store.associate(seed, dormant, "location", [], policy, now);
    assert.deepEqual(store.search(["refactoring"], now), [seed, dormant]);
    assert.equal(store.lifecycle(dormant, now).strength, 0.1);
    assert.equal(
      store.reinforce(dormant, "turn-1", now, "guided_action"),
      true,
    );
    assert.equal(store.reinforce(dormant, "turn-1", now, "extraction"), false);
    assert.equal(store.lifecycle(dormant, now).active, false);
    store.reinforce(dormant, "turn-2", now, "guided_action");
    assert.equal(store.lifecycle(dormant, now).active, true);
    assert.equal(store.lifecycle(seed, now).strength, 0.8);
  } finally {
    db.close();
  }
});
test("JSON contracts reject unknown envelope fields, oversized/deep values and mismatched time precision", () => {
  assert.throws(() =>
    meaningSchema.parse({ kind: "value", value: 1, transcript: [] }),
  );
  assert.throws(() =>
    meaningSchema.parse({ kind: "value", value: "x".repeat(65537) }),
  );
  let value: unknown = 1;
  for (let i = 0; i < 18; i++) value = { nested: value };
  assert.throws(() => meaningSchema.parse({ kind: "value", value }));
  assert.throws(() =>
    aboutTimeSchema.parse({ kind: "point", value: now, precision: "day" }),
  );
  assert.throws(() =>
    lifecyclePolicySchema.parse({ ...policy, strength: 0.4 }),
  );
  assert.deepEqual(
    meaningSchema.parse({ kind: "value", value: ["Raspberry Pi", "SSE2"] }),
    { kind: "value", value: ["Raspberry Pi", "SSE2"] },
  );
});
