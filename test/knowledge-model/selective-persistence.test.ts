import { KnowledgeMemoryReader } from "../../src/memory/knowledge/live-reader.js";
import { DeterministicMemoryPromptComposer } from "../../src/orchestration/memory-prompt-composer.js";
import {
  ModelBackedPostOutputKnowledgeAnalyzer,
  ModelBackedRetrievalScopeClassifier,
} from "../../src/orchestration/semantic-json-model.js";
import type { MemoryReadRequest } from "../../src/memory/retrieval-types.js";
import assert from "node:assert/strict";
import test from "node:test";
import Database from "better-sqlite3";
import {
  createSqliteKnowledgeContext,
  sqliteKnowledgeTestProjectId,
} from "../../src/memory/knowledge/sqlite-context.js";
import { createSqliteKnowledgeContext as createReference } from "../fixtures/knowledge-snapshot-context.js";
import {
  atomicKnowledge,
  captureSnapshot,
  loadSnapshot,
} from "../../src/memory/knowledge/knowledge-transaction.js";
import { RelationIndex } from "../../src/memory/knowledge/expand.js";
import { associationKey } from "../../src/memory/knowledge/association-lifecycle.js";
import type { KnowledgeReadContext } from "../../src/memory/knowledge/read-types.js";
import type {
  ReconcileDecision,
  SlotClaim,
} from "../../src/memory/knowledge/state-types.js";

const T0 = "2026-01-01T00:00:00.000Z";
const T1 = "2026-02-01T00:00:00.000Z";
const T2 = "2026-03-01T00:00:00.000Z";
const projectId = sqliteKnowledgeTestProjectId();
const slot = {
  kind: "attribute" as const,
  entity: "house" as never,
  name: "color",
};
const secondSlot = { ...slot, name: "size" };
function claim(id: string, value: string, at = T0, ref = slot): SlotClaim {
  return {
    id,
    slot: ref,
    value,
    label: value,
    aboutInterval: { from: at, to: null },
    status: "accepted",
    attributedTo: "fixture",
    causedBy: "source",
    kind: "assertion",
    stateEligible: true,
  };
}
function decision(
  proposal: SlotClaim,
  outcome: ReconcileDecision["outcome"] = "change",
): ReconcileDecision {
  return {
    outcome,
    slot: proposal.slot,
    cardinality: "single",
    proposal,
    from: null,
    to: proposal.value,
    at: proposal.aboutInterval.from,
    competingClaimIds: [],
    targetInterval: null,
    reason: "fixed fixture response",
  };
}
const edge = {
  from: "evidence",
  to: "other",
  relation: "supports",
  scope: ["fixture"],
};
const occurrence = {
  occurrenceId: "edge-occurrence",
  at: T0,
  support: { utteranceId: "utterance", start: 0, end: 4 },
};

function operations(): [string, (c: KnowledgeReadContext) => unknown][] {
  return [
    [
      "entity register",
      (c) =>
        c.entities.register({
          id: "house" as never,
          type: "fixture",
          labels: ["house"],
        }),
    ],
    ["entity ensure", (c) => c.entities.ensure("House")],
    ["entity ensure new", (c) => c.entities.ensure("Other")],
    [
      "slot register",
      (c) =>
        c.slots.register({
          ref: slot,
          cardinality: "single",
          valueType: "color",
        }),
    ],
    ["slot widen", (c) => c.slots.widenToSet(slot)],
    ["slot widen no-op", (c) => c.slots.widenToSet(slot)],
    [
      "artifact",
      (c) =>
        c.evidence.addArtifact({
          id: "artifact" as never,
          contentKind: "dialogue_assertion",
          locator: "fixture",
          ingestedAt: T0,
        }),
    ],
    [
      "utterance",
      (c) =>
        c.evidence.addUtterance({
          id: "utterance" as never,
          artifactId: "artifact" as never,
          speaker: "fixture",
          act: "assertion",
          content: "A fixed assertion",
          contentKind: "dialogue_assertion",
          assertedAt: T0,
          ingestedAt: T0,
        }),
    ],
    [
      "claim with provenance",
      (c) =>
        c.evidence.recordClaim({
          id: "evidence" as never,
          label: "A fixed assertion",
          proposition: { kind: "predicate", name: "fixture", arguments: [] },
          certainty: "certain",
          attributedTo: "fixture",
          derivedFrom: { kind: "utterance", id: "utterance" },
          aboutInterval: { from: T0, to: null },
          provenanceId: "provenance" as never,
        }),
    ],
    [
      "acceptance",
      (c) =>
        c.evidence.applyAcceptance("evidence" as never, "accepted", {
          policyId: "fixture",
          decision: "accepted",
          reason: "fixed",
        }),
    ],
    [
      "provenance",
      (c) =>
        c.evidence.addProvenance({
          id: "second-provenance" as never,
          relation: "derived_from",
          fromKind: "claim",
          fromId: "evidence",
          fromLabel: "fixed",
          toKind: "utterance",
          toId: "utterance",
          toLabel: "fixed",
        }),
    ],
    [
      "references",
      (c) => c.entityReferences.attach(" evidence ", ["house" as never]),
    ],
    [
      "references merge",
      (c) =>
        c.entityReferences.attach("evidence", [
          "house" as never,
          "other" as never,
        ]),
    ],
    [
      "labels",
      (c) =>
        c.labels.attach({
          recordId: " evidence ",
          recordKind: "claim",
          tags: ["B", "a", "B"],
          domains: ["Fixture"],
        }),
    ],
    [
      "labels merge",
      (c) =>
        c.labels.attach({
          recordId: "evidence",
          recordKind: "claim",
          tags: ["C", "a"],
        }),
    ],
    [
      "lifecycle attach",
      (c) =>
        c.lifecycle.attach({
          evidenceId: " evidence ",
          evidenceKind: "claim",
          severity: "minor",
          at: T0,
        }),
    ],
    [
      "reinforce",
      (c) =>
        c.lifecycle.reinforce({
          evidenceIds: ["evidence"],
          caller: "fixture",
          reason: "fixed",
          at: T1,
          amount: 0.1,
        }),
    ],
    [
      "weaken",
      (c) =>
        c.lifecycle.weaken({
          evidenceIds: ["evidence"],
          caller: "fixture",
          reason: "fixed",
          at: T1,
          amount: 0.2,
        }),
    ],
    [
      "reactivate",
      (c) =>
        c.lifecycle.reactivate({
          evidenceIds: ["evidence"],
          caller: "fixture",
          reason: "fixed",
          at: T1,
        }),
    ],
    [
      "decay selected",
      (c) =>
        c.lifecycle.decay({
          evidenceIds: ["evidence"],
          elapsed: 1,
          caller: "fixture",
          reason: "fixed",
          at: T1,
        }),
    ],
    [
      "decay global",
      (c) =>
        c.lifecycle.decay({
          elapsed: 1,
          caller: "fixture",
          reason: "fixed",
          at: T1,
        }),
    ],
    [
      "occurrence",
      (c) =>
        c.lifecycle.reinforceOccurrence({
          evidenceId: "evidence",
          occurrenceId: "once",
          at: T1,
        }),
    ],
    [
      "occurrence duplicate",
      (c) =>
        c.lifecycle.reinforceOccurrence({
          evidenceId: "evidence",
          occurrenceId: "once",
          at: T1,
        }),
    ],
    [
      "legacy link",
      (c) =>
        (c.relations as RelationIndex).link("evidence", "other", "supports"),
    ],
    [
      "association",
      (c) =>
        (c.relations as RelationIndex).establishAssociation(edge, occurrence),
    ],
    [
      "association duplicate",
      (c) =>
        (c.relations as RelationIndex).establishAssociation(edge, occurrence),
    ],
    [
      "association reinforce",
      (c) =>
        (c.relations as RelationIndex).establishAssociation(edge, {
          ...occurrence,
          occurrenceId: "edge-second",
          at: T1,
        }),
    ],
    [
      "attraction",
      (c) =>
        (c.relations as RelationIndex).adjustAttraction(
          associationKey(edge),
          "use",
          T1,
          "positive_use",
        ),
    ],
    [
      "attraction duplicate",
      (c) =>
        (c.relations as RelationIndex).adjustAttraction(
          associationKey(edge),
          "use",
          T1,
          "positive_use",
        ),
    ],
    ["state claim", (c) => c.state.recordClaim(claim("blue", "blue"))],
    [
      "state change",
      (c) =>
        c.state.applyAtomicUpdate(decision(claim("blue", "blue")), "fixture"),
    ],
    [
      "second slot",
      (c) =>
        c.state.applyAtomicUpdate(
          decision(claim("large", "large", T0, secondSlot)),
          "fixture",
        ),
    ],
    [
      "state claim second",
      (c) => c.state.recordClaim(claim("green", "green", T1)),
    ],
    [
      "earlier slot changes after later slot",
      (c) =>
        c.state.applyAtomicUpdate(
          decision(claim("green", "green", T1)),
          "fixture",
        ),
    ],
    ["claim status", (c) => c.state.setClaimStatus("blue", "retracted")],
    [
      "correction",
      (c) =>
        c.state.applyAtomicUpdate(
          decision(claim("fix", "red", T1), "correction"),
          "fixture",
        ),
    ],
    [
      "retraction",
      (c) =>
        c.state.applyAtomicUpdate(
          decision(
            { ...claim("retract", "red", T2), retractsClaimId: "green" },
            "retraction",
          ),
          "fixture",
        ),
    ],
    [
      "event",
      (c) =>
        c.state.recordEvent({
          id: "event",
          type: "fixture",
          label: "fixed event",
          eventTime: T0,
          causedBy: "source",
          effects: [],
        }),
    ],
    [
      "conflict",
      (c) =>
        c.state.applyConflict({
          ...decision(claim("conflict", "amber", T1), "conflict"),
          competingClaimIds: ["green"],
        }),
    ],
    [
      "duplicate entity error",
      (c) =>
        c.entities.register({
          id: "house" as never,
          type: "fixture",
          labels: [],
        }),
    ],
    [
      "missing lifecycle error",
      (c) =>
        c.lifecycle.reinforceOccurrence({
          evidenceId: "missing",
          occurrenceId: "error",
          at: T1,
        }),
    ],
    [
      "invalid association error",
      (c) =>
        (c.relations as RelationIndex).establishAssociation(edge, {
          ...occurrence,
          occurrenceId: "bad",
          support: { utteranceId: "utterance", start: 2, end: 1 },
        }),
    ],
  ];
}

test("all mutation families match the frozen snapshot adapter outputs, errors, persistence and reopen", () => {
  const candidate = createSqliteKnowledgeContext({
    filename: ":memory:",
    projectId,
    clock: () => T0,
  });
  const reference = createReference({
    filename: ":memory:",
    projectId,
    clock: () => T0,
  });
  const invoke = (
    operation: (c: KnowledgeReadContext) => unknown,
    c: KnowledgeReadContext,
  ) => {
    try {
      return { result: operation(c) };
    } catch (error) {
      return {
        error: {
          name: (error as Error).name,
          message: (error as Error).message,
        },
      };
    }
  };
  try {
    for (const [name, operation] of operations()) {
      assert.deepEqual(
        invoke(operation, candidate.context),
        invoke(operation, reference.context),
        name,
      );
      assert.deepEqual(
        captureSnapshot(candidate.context),
        captureSnapshot(reference.context),
        `${name}: memory`,
      );
      assert.deepEqual(
        candidate.store.load(),
        reference.store.load(),
        `${name}: durable`,
      );
    }
    candidate.reload();
    reference.reload();
    assert.deepEqual(
      captureSnapshot(candidate.context),
      captureSnapshot(reference.context),
    );
  } finally {
    candidate.close();
    reference.close();
  }
});

test("compound ordinary mutations never reconstruct unrelated snapshots and commit once", () => {
  const sql: string[] = [];
  const database = new Database(":memory:", {
    verbose: (statement) => sql.push(String(statement)),
  });
  const handle = createSqliteKnowledgeContext({
    filename: ":memory:",
    projectId,
    database,
    clock: () => T0,
  });
  const c = handle.context;
  try {
    // Fail if the old mandatory capture/project path or a global revision refresh is used.
    handle.store.updateNamespace = () => {
      throw Error("unexpected bulk persistence");
    };
    handle.store.load = () => {
      throw Error("unexpected global load");
    };
    const forbidden = () => {
      throw Error("unexpected full snapshot");
    };
    c.entities.list = forbidden;
    c.slots.list = forbidden;
    c.state.snapshot = forbidden;
    c.evidence.listClaims = forbidden;
    c.evidence.listArtifacts = forbidden;
    c.evidence.listUtterances = forbidden;
    c.evidence.listProvenance = forbidden;
    c.labels.list = forbidden;
    c.entityReferences.list = forbidden;
    c.lifecycle.snapshot = forbidden;
    (c.relations as RelationIndex).associationSnapshot = forbidden;
    (c.relations as RelationIndex).exportLinks = forbidden;
    sql.length = 0;
    atomicKnowledge(c, () => {
      // These SQL parents arrive later in the same compound domain operation.
      c.entityReferences.attach("future_claim", ["future_entity" as never]);
      c.evidence.recordClaim({
        id: "future_claim" as never,
        label: "future parent",
        proposition: { kind: "predicate", name: "fixture", arguments: [] },
        certainty: "certain",
        attributedTo: "fixture",
        derivedFrom: { kind: "artifact", id: "fixture" },
        aboutInterval: { from: T0, to: null },
        provenanceId: "unused" as never,
      });
      c.entities.register({
        id: "future_entity" as never,
        type: "fixture",
        labels: ["future entity"],
      });
      for (const [name, operation] of operations().slice(0, 39)) {
        assert.doesNotThrow(() => operation(c), name);
      }
      // Repeated same-row changes must coalesce while retaining every audit entry.
      c.labels.attach({
        recordId: "evidence",
        recordKind: "claim",
        tags: ["D"],
      });
    });
    assert.equal(sql.filter((s) => s === "COMMIT").length, 1);
    assert.equal(sql.filter((s) => /MAX\(seq\)/u.test(s)).length, 0);
    assert.equal(
      (
        database
          .prepare("SELECT count(*) AS n FROM A008_knowledge_labels")
          .get() as { n: number }
      ).n,
      1,
    );
    assert.equal(
      (
        database
          .prepare(
            "SELECT count(*) AS n FROM A008_knowledge_association_transitions",
          )
          .get() as { n: number }
      ).n,
      2,
    );
  } finally {
    handle.close();
    database.close();
  }
});

test("registry hydrate stays staged and explicit bulk hydration matches baseline", () => {
  const candidate = createSqliteKnowledgeContext({
    filename: ":memory:",
    projectId,
    clock: () => T0,
  });
  const reference = createReference({
    filename: ":memory:",
    projectId,
    clock: () => T0,
  });
  try {
    for (const handle of [candidate, reference]) {
      handle.context.entities.hydrate([
        { id: "staged" as never, type: "fixture", labels: ["staged"] },
      ]);
      handle.context.labels.hydrate([
        { recordId: "bulk", recordKind: "claim", tags: [], domains: [] },
      ]);
    }
    assert.deepEqual(candidate.store.load(), reference.store.load());
    assert.equal(candidate.store.load().entities.length, 0);
    candidate.persist();
    reference.persist();
    assert.deepEqual(candidate.store.load(), reference.store.load());
    assert.equal(candidate.store.load().entities.length, 1);
  } finally {
    candidate.close();
    reference.close();
  }
});

test("bulk hydrate after appended audits restores canonical physical order for source rollback", () => {
  const database = new Database(":memory:");
  const candidate = createSqliteKnowledgeContext({
    filename: ":memory:",
    projectId,
    database,
    clock: () => T0,
  });
  const reference = createReference({
    filename: ":memory:",
    projectId,
    clock: () => T0,
  });
  try {
    for (const handle of [candidate, reference]) {
      for (const [, operation] of operations().slice(0, 39))
        operation(handle.context);
      const snapshot = captureSnapshot(handle.context);
      atomicKnowledge(handle.context, () =>
        loadSnapshot(handle.context, snapshot),
      );
    }
    assert.deepEqual(candidate.store.load(), reference.store.load());
    const physical = database
      .prepare(
        "SELECT id FROM A008_knowledge_transitions WHERE namespace = ? ORDER BY seq, id",
      )
      .all(projectId) as { id: string }[];
    assert.deepEqual(
      physical.map((row) => row.id),
      captureSnapshot(candidate.context).state.transitions.map((row) => row.id),
    );
    candidate.persist();
    candidate.reload();
    reference.reload();
    assert.deepEqual(
      captureSnapshot(candidate.context),
      captureSnapshot(reference.context),
    );
  } finally {
    candidate.close();
    reference.close();
    database.close();
  }
});

test("caught nested errors preserve the same partial domain changes and outer rollback restores all families", () => {
  const candidate = createSqliteKnowledgeContext({
    filename: ":memory:",
    projectId,
    clock: () => T0,
  });
  const reference = createReference({
    filename: ":memory:",
    projectId,
    clock: () => T0,
  });
  try {
    for (const handle of [candidate, reference]) {
      for (const [, operation] of operations().slice(0, 11))
        operation(handle.context);
      atomicKnowledge(handle.context, () => {
        // recordClaim records the claim before addProvenance rejects this ID.
        assert.throws(
          () =>
            handle.context.evidence.recordClaim({
              id: "partial" as never,
              label: "partial",
              proposition: {
                kind: "predicate",
                name: "fixture",
                arguments: [],
              },
              certainty: "certain",
              attributedTo: "fixture",
              derivedFrom: { kind: "utterance", id: "utterance" },
              aboutInterval: { from: T0, to: null },
              provenanceId: "provenance" as never,
            }),
          /already recorded/u,
        );
        handle.context.entities.ensure("After caught error");
      });
      const before = captureSnapshot(handle.context);
      assert.throws(
        () =>
          atomicKnowledge(handle.context, () => {
            handle.context.entities.ensure("Rollback me");
            handle.context.lifecycle.attach({
              evidenceId: "rollback",
              evidenceKind: "claim",
              at: T0,
            });
            throw Error("outer abort");
          }),
        /outer abort/u,
      );
      // Reload ordering is the pre-existing rollback behavior.
      const durable = handle.store.load();
      assert.equal(durable.entities.length, before.entities.length);
      assert.equal(
        durable.lifecycle.records.length,
        before.lifecycle.records.length,
      );
    }
    assert.deepEqual(candidate.store.load(), reference.store.load());
    assert.ok(candidate.context.evidence.getClaim("partial" as never));
  } finally {
    candidate.close();
    reference.close();
  }
});

test("revision refresh rejects unrelated persisted corruption before a local write", () => {
  const database = new Database(":memory:");
  const handle = createSqliteKnowledgeContext({
    filename: ":memory:",
    projectId,
    database,
    clock: () => T0,
  });
  try {
    for (const evidenceId of ["target", "unrelated"])
      handle.context.lifecycle.attach({
        evidenceId,
        evidenceKind: "claim",
        at: T0,
      });
    database
      .prepare(
        "UPDATE A008_knowledge_lifecycle SET payload_json = json_set(payload_json, '$.lifecycle.strength', 2) WHERE evidence_id = 'unrelated'",
      )
      .run();
    assert.throws(
      () =>
        handle.context.lifecycle.reinforceOccurrence({
          evidenceId: "target",
          occurrenceId: "blocked",
          at: T1,
        }),
      /strength must be between zero and one/u,
    );
    assert.equal(
      (
        database
          .prepare(
            "SELECT count(*) AS n FROM A008_knowledge_reinforcement_receipts",
          )
          .get() as { n: number }
      ).n,
      0,
    );
  } finally {
    handle.close();
    database.close();
  }
});

test("fixed responses preserve retrieval order, worker envelope and extractor requests before/after reopen", async () => {
  const trace = async (factory: typeof createSqliteKnowledgeContext) => {
    const handle = factory({
      filename: ":memory:",
      projectId,
      clock: () => T1,
    });
    const requests: unknown[] = [];
    try {
      for (const [, operation] of operations().slice(0, 34))
        operation(handle.context);
      const reader = new KnowledgeMemoryReader({
        context: handle.context,
        scopeClassifier: new ModelBackedRetrievalScopeClassifier({
          async generate(input) {
            requests.push(structuredClone(input));
            return {
              retrieve: true,
              domains: ["fixture"],
              relatedDomains: [],
              tags: ["a"],
              relatedTags: [],
            };
          },
        }),
      });
      const outputs: unknown[] = [];
      for (const reopen of [false, true]) {
        if (reopen) handle.reload();
        const request = {
          projectId,
          conversationId:
            "A008_v1_conversation_20000000-0000-4000-8000-000000000002",
          taskId: "A008_v1_task_20000000-0000-4000-8000-000000000004",
          agentId: "A008_v1_agent_20000000-0000-4000-8000-000000000003",
          message: "Tell me about House and A fixed assertion",
          applicabilityScopes: ["fixture"],
        } as unknown as MemoryReadRequest;
        const result = await reader.read(request);
        assert.ok(result.projection.projection.items.length > 0);
        const worker = new DeterministicMemoryPromptComposer().compose(
          result.projection,
          request.message,
        );
        const analyzer = new ModelBackedPostOutputKnowledgeAnalyzer({
          async generate(input) {
            requests.push(structuredClone(input));
            return {
              new_knowledge: [],
              state_updates: [],
              relation_updates: [],
              reinforcements: [{ knowledgeId: "1" }],
            };
          },
        });
        const answer = await analyzer.analyze({
          kind: "dialogue",
          retrievedContext: { items: result.projection.projection.items },
          userMessage: request.message,
          responseText: "Fixed response",
        });
        outputs.push({ result, worker, answer });
      }
      return { requests, outputs };
    } finally {
      handle.close();
    }
  };
  assert.deepEqual(
    await trace(createSqliteKnowledgeContext),
    await trace(createReference),
  );
});
