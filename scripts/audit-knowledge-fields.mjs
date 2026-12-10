import fs from "node:fs";
const source = fs.readFileSync("src/memory/knowledge/sqlite-schema.ts", "utf8");
const filename = "docs/evidence/A008-0231/field-inventory.md";
const prior = fs.readFileSync(filename, "utf8");
const intro = prior.slice(0, prior.indexOf("## A008_knowledge_"));
const payload = prior.slice(
  prior.indexOf("## Payload contracts"),
  prior.indexOf("Inventory coverage:"),
);
const owners = {
  schema:
    "sqlite-store.ts constructor/migrateSchemaVersion/assertSchemaVersion",
  migration: "sqlite-store.ts migrateV0SupersedeChains",
  meta: "sqlite-context.ts atomic; sqlite-store.ts load",
  artifacts:
    "evidence.ts addArtifact/getArtifact/listArtifacts; ingest.ts; inspection.ts",
  entities: "registry.ts EntityRegistry; define.ts; interpret.ts; expand.ts",
  entity_labels:
    "sqlite-rows.ts derived writer; no current SQL search consumer found",
  slots: "registry.ts SlotRegistry; reconcile.ts; retrieve.ts",
  bindings:
    "state.ts current/history/applyAtomicUpdate; retrieve.ts; sqlite-store.ts restoreBinding",
  slot_index:
    "sqlite-rows.ts derived writer; no current SQL search consumer found",
  transitions: "state.ts transitions/snapshot; sqlite-store.ts load",
  corrections: "state.ts corrections; inspection.ts",
  contested: "state.ts isContested/applyConflict; retrieve.ts",
  slot_claims: "state.ts claim/claims; reconcile.ts; live-commit.ts",
  events: "state.ts event/events; retrieve.ts; expand.ts",
  utterances: "evidence.ts; accept.ts; retrieve.ts; live-commit.ts",
  claims: "evidence.ts; live-commit.ts; retrieve.ts; projection-items.ts",
  claim_entities:
    "entity-references.ts; live-commit.ts; expand.ts; inspection.ts",
  provenance: "evidence.ts; retrieve.ts; payload.ts; inspection.ts",
  reinforcement_receipts:
    "lifecycle.ts reinforceOccurrence/hydrate; live-commit.ts",
  lifecycle: "lifecycle.ts; filter.ts; retrieve.ts; live-reader.ts",
  lifecycle_transitions: "lifecycle.ts transitions/snapshot; inspection.ts",
  labels: "labels.ts attach/get/matching/vocabulary; live-reader.ts",
  label_index:
    "sqlite-rows.ts derived writer; no current SQL search consumer found",
  relations: "expand.ts RelationIndex.neighbors/exportLinks",
  association_lifecycle:
    "association-lifecycle.ts; expand.ts; association-commit.ts",
  association_receipts: "association-lifecycle.ts establish/hydrate",
  association_transitions: "association-lifecycle.ts hydrate/snapshot",
  fts: "sqlite-rows.ts writer/clear; no current FTS MATCH consumer found",
};
const meanings = {
  namespace:
    "Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding.",
  singleton: "Single schema-version row identity, constrained to 1.",
  version: "Physical schema migration version, currently 5.",
  from_schema: "Name of legacy representation converted.",
  status:
    "Migration completion status or copied claim status, according to table.",
  chains_migrated: "Number of legacy supersede chains converted.",
  state_next_transition:
    "Semantic transition identity counter; not safely replaced by row count.",
  lifecycle_next_transition:
    "Lifecycle transition identity counter; sparse/hydrated identities must survive.",
  id: "Stable domain or audit record identity; also copied in payload when present.",
  content_kind: "Copied artifact media/source kind.",
  locator: "Copied source locator.",
  ingested_at: "Serialized artifact ingestion time.",
  payload_json: "Current typed domain record; nested fields are mapped below.",
  type: "Copied entity type.",
  labels_json: "Copied ordered entity aliases.",
  entity_id: "Referenced entity identity; foreign key where declared.",
  label: "Entity alias index term, or copied binding display label.",
  slot_key:
    "Deterministic semantic address used for scope/group lookup (registry.ts slotKey).",
  kind: "Copied slot/binding discriminator.",
  cardinality: "Copied single/set slot rule.",
  value_type: "Copied slot value-type rule.",
  ref_json: "Copied structured slot reference.",
  claim_id: "Owning or referenced claim identity.",
  value_json: "Copied binding value.",
  object_id: "Copied relationship object identity, otherwise null.",
  valid_from:
    "Binding world-time start; restoreBinding takes this column over payload interval.",
  valid_to:
    "Binding world-time end, null for open; restoreBinding overrides payload interval.",
  caused_by: "Copied causal source identity.",
  is_open: "Derived boolean open-binding marker, not a second HEAD owner.",
  seq: "Physical audit order; distinct from generated transition identity.",
  at_json: "Copied semantic transition timestamp.",
  transition_id: "Identity of the transition which caused a correction.",
  speaker: "Copied utterance speaker.",
  act: "Copied speech-act discriminator.",
  occurrence_id: "Distinct semantic occurrence, part of exactly-once identity.",
  evidence_id: "Lifecycle or receipt target identity.",
  evidence_kind: "Copied carrier discriminator.",
  record_id: "Identity of classified/indexed record.",
  record_kind:
    "Carrier kind; labels preserves claim vs utterance even for empty arrays.",
  axis: "Classification axis tag or domain; not interchangeable.",
  value: "Normalized classification term.",
  from_id: "Directed source node ID.",
  to_id: "Directed target node ID.",
  relation: "Typed directed relation, separate from truth ownership.",
  edge_key: "Canonical scoped semantic edge identity.",
  labels:
    "FTS text assembled from entity aliases, slot names, binding/claim/event labels or utterance content.",
};
const copies = new Set([
  "content_kind",
  "locator",
  "ingested_at",
  "type",
  "labels_json",
  "kind",
  "cardinality",
  "value_type",
  "ref_json",
  "value_json",
  "object_id",
  "caused_by",
  "at_json",
  "speaker",
  "act",
  "evidence_kind",
]);
let out = intro,
  fields = 0,
  tables = 0;
for (const m of source.matchAll(
  /CREATE (?:VIRTUAL )?TABLE IF NOT EXISTS (A008_knowledge_(\w+))(?: USING fts5)?\s*\(([\s\S]*?)\n\);/g,
)) {
  const [, name, key, body] = m;
  if (!owners[key]) throw Error(key);
  tables++;
  const line = source.slice(0, m.index).split("\n").length;
  out += `## ${name}\n\nConsumers: ${owners[key]}.\nDDL: src/memory/knowledge/sqlite-schema.ts:${line}.\nProducer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.\n\n| Field | Concrete information / use | Ownership, cost and disposition |\n| --- | --- | --- |\n`;
  for (const l of body.split("\n")) {
    const c = /^\s{2}([a-z][a-z_]+)(?:\s|,|$)/.exec(l)?.[1];
    if (!c) continue;
    if (!meanings[c]) throw Error(c);
    fields++;
    const disposition = copies.has(c)
      ? "Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity."
      : c === "payload_json"
        ? "Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided."
        : ["entity_labels", "slot_index", "label_index", "fts"].includes(key)
          ? "Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof."
          : "Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided.";
    out += `| ${c} | ${meanings[c]} | ${disposition} |\n`;
  }
  out += "\n";
}
out +=
  payload +
  `Inventory coverage: ${tables} declared tables, ${fields} declared columns.\n`;
fs.writeFileSync(filename, out);
console.log(JSON.stringify({ tables, fields }));
