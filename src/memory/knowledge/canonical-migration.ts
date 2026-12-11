import { isDeepStrictEqual } from "node:util";
import type { KnowledgeNamespaceSnapshot } from "./sqlite-store.js";
import type { Instant, Interval } from "./types.js";
import type { AboutTime, Meaning } from "./canonical-contracts.js";
import {
  canonicalKnowledgeInputSchema,
  lifecyclePolicySchema,
  eventMeasuresSchema,
  jsonContract,
  semanticValueSchema,
} from "./canonical-contracts.js";
import { CanonicalMemoryStore } from "./canonical-store.js";
import { slotKey } from "./registry.js";
import { bindingValue } from "./state.js";
import type { Artifact, EntityId } from "./types.js";

export interface MigrationSourceOwner {
  registerArtifact(input: Artifact): number;
  recordUtterance(input: KnowledgeNamespaceSnapshot["utterances"][number]): {
    id: number;
    version: string;
  };
}
export function importedTime(
  value: Instant,
): Extract<AboutTime, { kind: "point" | "unknown" }> {
  if (typeof value !== "string") return { kind: "unknown" };
  const precision = /^\d{4}$/.test(value)
    ? "year"
    : /^\d{4}-\d{2}$/.test(value)
      ? "month"
      : /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? "day"
        : "instant";
  return { kind: "point", value, precision };
}
function interval(value: Interval): AboutTime {
  return {
    kind: "interval",
    from: importedTime(value.from),
    to: value.to === null ? { kind: "open" } : importedTime(value.to),
  };
}
export interface Schema5ImportAudit {
  readonly blockers: readonly string[];
  readonly entityCount: number;
  readonly claimCount: number;
  readonly sourceCount: number;
}
/** Migration is fail-closed. Unmapped variants never disappear into a payload
 * archive or get silently discarded. The caller must resolve every blocker. */
export function auditSchema5Import(
  snapshot: KnowledgeNamespaceSnapshot,
): Schema5ImportAudit {
  const blockers: string[] = [];
  const unsupported: [string, number][] = [
    ["state transition mapping", snapshot.state.transitions.length],
    ["correction mapping", snapshot.state.corrections.length],
    [
      "conflict participant reconstruction",
      snapshot.state.contestedSlotKeys.length,
    ],
    ["association mapping", snapshot.associations?.records.length ?? 0],
    [
      "association receipt mapping",
      snapshot.associations?.receipts.length ?? 0,
    ],
    [
      "association audit mapping",
      snapshot.associations?.transitions.length ?? 0,
    ],
    ["relation mapping", snapshot.relations.length],
  ];
  for (const [name, count] of unsupported)
    if (count)
      blockers.push(
        `${name}: ${count} record(s) require an explicit converter`,
      );
  const claimIds = new Set(snapshot.claims.map((x) => String(x.id)));
  for (const claim of snapshot.state.claims)
    if (!claimIds.has(claim.id))
      blockers.push(`Slot-only claim needs a carrier: ${claim.id}`);
  for (const binding of snapshot.state.bindings) {
    const claim = snapshot.state.claims.find((x) => x.id === binding.claimId);
    if (!claim || !isDeepStrictEqual(claim.value, bindingValue(binding)))
      blockers.push(
        `Binding version differs from its claim: ${binding.claimId}`,
      );
  }
  for (const claim of snapshot.claims) {
    if (claim.status === "contested")
      blockers.push(`Contested claim needs explicit participants: ${claim.id}`);
  }
  const knowledgeIds = new Set([
    ...claimIds,
    ...snapshot.utterances.map((x) => String(x.id)),
    ...snapshot.artifacts.map((x) => String(x.id)),
    ...snapshot.state.events.map((x) => x.id),
  ]);
  for (const record of snapshot.labels)
    if (!knowledgeIds.has(record.recordId))
      blockers.push(
        `Source-only classification needs a semantic carrier: ${record.recordId}`,
      );
  for (const record of snapshot.lifecycle.records) {
    if (!knowledgeIds.has(record.evidenceId))
      blockers.push(
        `Non-claim lifecycle needs a carrier: ${record.evidenceId}`,
      );
  }
  const sourceIds = new Set([
    ...snapshot.artifacts.map((x) => String(x.id)),
    ...snapshot.utterances.map((x) => String(x.id)),
  ]);
  for (const source of snapshot.provenance) {
    if (!knowledgeIds.has(source.fromId) || !sourceIds.has(source.toId))
      blockers.push(`Additional provenance edge needs mapping: ${source.id}`);
  }
  return {
    blockers,
    entityCount: snapshot.entities.length,
    claimCount: snapshot.claims.length,
    sourceCount: snapshot.artifacts.length + snapshot.utterances.length,
  };
}
/** Initial converter for the fully audited subset. NOT a default runtime cutover:
 * auditSchema5Import still reports remaining variant converters for A008-0233. */
export function importSchema5Subset(input: {
  snapshot: KnowledgeNamespaceSnapshot;
  memory: CanonicalMemoryStore;
  sources: MigrationSourceOwner;
  projectDisplayName: string;
  observedAt: string;
}): void {
  const { snapshot, memory, sources } = input;
  const audit = auditSchema5Import(snapshot);
  if (audit.blockers.length)
    throw new Error(`Schema-5 import not ready:\n${audit.blockers.join("\n")}`);
  memory.atomic(() => {
    const existing = memory.database
      .prepare(
        "SELECT id FROM A008_semantic_object WHERE partition_id=? LIMIT 1",
      )
      .get(memory.partitionId);
    if (existing) throw new Error("Import target partition must be empty");
    const project = memory.createObject({
      kind: "project",
      identityKey: "import-project",
      displayName: input.projectDisplayName,
    });
    const objects = new Map<string, number>(),
      addresses = new Map<string, number>(),
      sourceRefs = new Map<string, number>(),
      knowledge = new Map<string, number>();
    for (const entity of snapshot.entities) {
      const display = entity.preferredLabel ?? entity.labels[0];
      if (!display) throw new Error(`Entity has no display name: ${entity.id}`);
      // Workspace scope must be resolved from its host owner, never exposed as a name.
      if (/\[workspace:/.test(display))
        throw new Error(
          `Workspace display requires owner resolution: ${entity.id}`,
        );
      const id = memory.createObject({
        kind: entity.type,
        identityKey: entity.id,
        displayName: display,
        parentId: project,
        aliases: entity.labels,
      });
      objects.set(entity.id, id);
      memory.mapExternal("entity", entity.id, { kind: "object", id });
    }
    for (const artifact of snapshot.artifacts) {
      const owned = sources.registerArtifact(artifact);
      const id = memory.addSource({
        ownerKind: "source_artifact",
        ownerRef: String(owned),
        locator: artifact.locator,
        ...(typeof artifact.ingestedAt === "string"
          ? { observedAt: artifact.ingestedAt }
          : {}),
      });
      sourceRefs.set(artifact.id, id);
      memory.mapExternal("artifact", artifact.id, { kind: "source", id });
      const carrier = memory.putKnowledge({
        subjectId: project,
        meaning: { kind: "source" },
        role: "evidence",
        aboutTime: { kind: "unknown" },
        knownAt:
          typeof artifact.ingestedAt === "string" ? artifact.ingestedAt : null,
      });
      knowledge.set(artifact.id, carrier);
      memory.linkSource(carrier, id, "derived_from");
      memory.mapExternal("artifact_memory", artifact.id, {
        kind: "knowledge",
        id: carrier,
      });
    }
    for (const utterance of snapshot.utterances) {
      const owned = sources.recordUtterance(utterance);
      const actor = memory.createObject({
        kind: "source_actor",
        identityKey: `actor:${utterance.speaker}`,
        displayName: utterance.speaker,
        parentId: project,
      });
      const id = memory.addSource({
        ownerKind: "source_utterance",
        ownerRef: String(owned.id),
        versionRef: owned.version,
        actorId: actor,
        ...(typeof utterance.ingestedAt === "string"
          ? { observedAt: utterance.ingestedAt }
          : {}),
      });
      sourceRefs.set(utterance.id, id);
      memory.mapExternal("utterance", utterance.id, { kind: "source", id });
      const carrier = memory.putKnowledge({
        subjectId: project,
        meaning: { kind: "source" },
        role: "evidence",
        aboutTime: importedTime(utterance.assertedAt),
        knownAt:
          typeof utterance.ingestedAt === "string"
            ? utterance.ingestedAt
            : null,
      });
      knowledge.set(utterance.id, carrier);
      memory.linkSource(carrier, id, "derived_from");
      memory.mapExternal("utterance_memory", utterance.id, {
        kind: "knowledge",
        id: carrier,
      });
    }
    for (const slot of snapshot.slots) {
      const subject = objects.get(
        slot.ref.kind === "attribute" ? slot.ref.entity : slot.ref.subject,
      );
      if (!subject) throw new Error("Slot subject has no canonical object");
      if (slot.ref.kind === "relation" && slot.ref.object !== undefined)
        throw new Error("Object-qualified relation address needs mapping");
      const id = memory.createAddress({
        subjectId: subject,
        predicate: slot.ref.name,
        cardinality: slot.cardinality,
        valueType: slot.valueType,
      });
      addresses.set(slotKey(slot.ref), id);
      memory.mapExternal("slot", slotKey(slot.ref), { kind: "address", id });
    }
    for (const event of snapshot.state.events) {
      const cause = sourceRefs.get(event.causedBy);
      if (cause === undefined) throw new Error("Unresolved event origin");
      const created = snapshot.lifecycle.transitions.find(
        (t) => t.evidenceId === event.id && t.kind === "created",
      )?.at;
      const id = memory.putKnowledge({
        subjectId: project,
        meaning: {
          kind: "event",
          eventType: event.type,
          description: event.label,
          ...(event.who === undefined ? {} : { who: event.who }),
          ...(event.what === undefined ? {} : { what: event.what }),
        },
        role: "evidence",
        aboutTime: importedTime(event.eventTime),
        knownAt: typeof created === "string" ? created : null,
      });
      knowledge.set(event.id, id);
      memory.linkSource(id, cause, "caused_by");
      memory.mapExternal("event", event.id, { kind: "knowledge", id });
      event.effects.forEach((effect, position) => {
        const address = addresses.get(slotKey(effect.slot));
        if (address === undefined)
          throw new Error("Unresolved event effect address");
        memory.database
          .prepare("INSERT INTO A008_semantic_event_effect VALUES(?,?,?,?)")
          .run(
            id,
            position,
            address,
            jsonContract(semanticValueSchema, effect.value),
          );
      });
      const sourceId = memory.addSource({
        ownerKind: "semantic_event",
        ownerRef: event.id,
        knowledgeId: id,
      });
      sourceRefs.set(event.id, sourceId);
    }
    for (const claim of snapshot.claims) {
      const state = snapshot.state.claims.find((x) => x.id === claim.id);
      const bindings = snapshot.state.bindings.filter(
        (x) => x.claimId === claim.id,
      );
      if (bindings.length > 1)
        throw new Error(
          "Multiple binding intervals need distinct version mapping",
        );
      const current = bindings.some((x) => x.interval.to === null);
      const sourceId = sourceRefs.get(claim.derivedFrom.id);
      if (sourceId === undefined)
        throw new Error("Claim source has no canonical owner reference");
      const addressId = state ? addresses.get(slotKey(state.slot)) : undefined;
      if (state && addressId === undefined)
        throw new Error("Unresolved state address");
      const meaning: Meaning = {
        kind: "assertion",
        text: claim.label,
        proposition: claim.proposition,
      };
      const created = snapshot.lifecycle.transitions.find(
        (t) => t.evidenceId === claim.id && t.kind === "created",
      )?.at;
      const knownAt = typeof created === "string" ? created : null;
      const data = canonicalKnowledgeInputSchema.parse({
        ...(addressId === undefined ? { subjectId: project } : { addressId }),
        meaning,
        role: current ? "current" : bindings.length ? "history" : "evidence",
        aboutTime: interval(claim.aboutInterval),
        knownAt,
        certainty: claim.certainty,
        disposition: claim.status,
      });
      const id = memory.putKnowledge(data);
      knowledge.set(claim.id, id);
      memory.linkSource(id, sourceId, "derived_from");
      memory.mapExternal("claim", claim.id, { kind: "knowledge", id });
      if (claim.acceptance) {
        const policy = memory.addSource({
          ownerKind: "acceptance_policy",
          ownerRef: claim.acceptance.policyId,
        });
        memory.linkSource(id, policy, "accepted_under");
        memory.database
          .prepare(
            "UPDATE A008_semantic_knowledge_source SET decision=?,reason=? WHERE knowledge_id=? AND source_id=? AND relation='accepted_under'",
          )
          .run(claim.acceptance.decision, claim.acceptance.reason, id, policy);
      }
    }
    for (const labels of snapshot.labels)
      memory.classify(knowledge.get(labels.recordId)!, {
        tags: labels.tags,
        domains: labels.domains,
      });
    for (const ref of snapshot.entityReferences ?? []) {
      const k = knowledge.get(ref.claimId),
        o = objects.get(ref.entityId as EntityId);
      if (k === undefined || o === undefined)
        throw new Error("Unresolved structural entity reference");
      const position = (
        memory.database
          .prepare(
            "SELECT COUNT(*) n FROM A008_semantic_knowledge_object WHERE knowledge_id=?",
          )
          .get(k) as { n: number }
      ).n;
      memory.attachObject(k, o, "mentioned", position);
    }
    for (const source of snapshot.provenance) {
      const sourceId = sourceRefs.get(source.toId);
      if (sourceId === undefined)
        throw new Error("Unresolved provenance target");
      const from = knowledge.get(source.fromId);
      if (from === undefined) throw new Error("Unresolved provenance origin");
      memory.linkSource(from, sourceId, source.relation);
      memory.mapExternal("provenance", source.id, {
        kind: "source",
        id: sourceId,
      });
    }
    for (const entry of snapshot.lifecycle.records) {
      const life = entry.lifecycle,
        id = knowledge.get(entry.evidenceId)!;
      const policy = lifecyclePolicySchema.parse({
        version: life.policyVersion,
        decayLambda: life.decayLambda,
        threshold: life.threshold,
        boost: life.boost,
        maximum: life.maximum,
        severity: life.severity,
        legacyDecayRate: life.decayRate,
      });
      memory.attachLifecycle(
        id,
        life.strength,
        life.strengthUpdatedAt,
        policy,
        life.pinned,
      );
      memory.database
        .prepare(
          "UPDATE A008_semantic_lifecycle SET last_reinforced_at=? WHERE knowledge_id=?",
        )
        .run(
          typeof life.lastReinforcedAt === "string"
            ? life.lastReinforcedAt
            : null,
          id,
        );
      if (life.creationOccurrenceId) {
        const created = snapshot.lifecycle.transitions.find(
          (t) => t.evidenceId === entry.evidenceId && t.kind === "created",
        );
        const at = typeof created?.at === "string" ? created.at : null;
        memory.database
          .prepare(
            "INSERT INTO A008_semantic_event(occurrence_ref,knowledge_id,kind,at,after_json,usage_basis) VALUES(?,?,'creation',?,?, 'imported creation occurrence')",
          )
          .run(
            life.creationOccurrenceId,
            id,
            at,
            jsonContract(eventMeasuresSchema, {
              strength: created?.toStrength ?? null,
              at,
            }),
          );
      }
    }
    for (const entry of snapshot.lifecycle.transitions) {
      const id = knowledge.get(entry.evidenceId);
      if (id === undefined)
        throw new Error("Unresolved lifecycle audit target");
      const at = typeof entry.at === "string" ? entry.at : null;
      const event = Number(
        memory.database
          .prepare(
            "INSERT INTO A008_semantic_event(occurrence_ref,knowledge_id,kind,at,before_json,after_json,caller,reason) VALUES(?,?,?,?,?,?,?,?)",
          )
          .run(
            `imported-transition:${entry.id}`,
            id,
            `legacy:${entry.kind}`,
            at,
            jsonContract(eventMeasuresSchema, {
              strength: entry.fromStrength,
              state: entry.fromState,
              at,
            }),
            jsonContract(eventMeasuresSchema, {
              strength: entry.toStrength,
              state: entry.toState,
              at,
            }),
            entry.caller,
            entry.reason,
          ).lastInsertRowid,
      );
      memory.mapExternal("lifecycle_transition", entry.id, {
        kind: "event",
        id: event,
      });
    }
    for (const receipt of snapshot.lifecycle.receipts ?? []) {
      const id = knowledge.get(receipt.evidenceId);
      if (id === undefined) throw new Error("Unresolved reinforcement target");
      const sourceId = receipt.support
        ? sourceRefs.get(receipt.support.utteranceId)
        : undefined;
      if (receipt.support && sourceId === undefined)
        throw new Error("Unresolved reinforcement support source");
      memory.database
        .prepare(
          "INSERT INTO A008_semantic_event(occurrence_ref,knowledge_id,kind,at,after_json,source_id,support_start,support_end,usage_basis) VALUES(?,?,'reinforcement',?,?,?,?,?, 'imported receipt; historical measures unavailable')",
        )
        .run(
          receipt.occurrenceId,
          id,
          receipt.at,
          jsonContract(eventMeasuresSchema, { strength: null, at: receipt.at }),
          sourceId ?? null,
          receipt.support?.start ?? null,
          receipt.support?.end ?? null,
        );
    }
  });
}
