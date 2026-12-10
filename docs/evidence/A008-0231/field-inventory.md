# A008-0231 — Field-level information inventory

Status: Review evidence; no physical schema adopted
Baseline: 881c788; local source, not a production database dump.

Every declared SQLite column is listed below, including FTS logical columns.
Sources: sqlite-schema.ts (DDL), sqlite-rows.ts projectSnapshot (ordinary/bulk
producers), sqlite-store.ts load/restore/migration (SQL consumption). Consumers
then operate through the named domain methods; direct SQL consumers outside the
knowledge package are limited to project-runtime-registry.ts table/scope detection.
Unreferenced derived lookup structures are candidates, not approved deletion.
SQLite-generated FTS shadow/index internals are physical implementation, not extra
semantic fields. Actual nested payload fields belong to the typed contract map.

## A008_knowledge_schema

Consumers: sqlite-store.ts constructor/migrateSchemaVersion/assertSchemaVersion.
DDL: src/memory/knowledge/sqlite-schema.ts:4.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| singleton | Single schema-version row identity, constrained to 1. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| version | Physical schema migration version, currently 5. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |

## A008_knowledge_migration

Consumers: sqlite-store.ts migrateV0SupersedeChains.
DDL: src/memory/knowledge/sqlite-schema.ts:11.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| from_schema | Name of legacy representation converted. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| status | Migration completion status or copied claim status, according to table. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| chains_migrated | Number of legacy supersede chains converted. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |

## A008_knowledge_meta

Consumers: sqlite-context.ts atomic; sqlite-store.ts load.
DDL: src/memory/knowledge/sqlite-schema.ts:18.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| state_next_transition | Semantic transition identity counter; not safely replaced by row count. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| lifecycle_next_transition | Lifecycle transition identity counter; sparse/hydrated identities must survive. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |

## A008_knowledge_artifacts

Consumers: evidence.ts addArtifact/getArtifact/listArtifacts; ingest.ts; inspection.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:24.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| id | Stable domain or audit record identity; also copied in payload when present. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| content_kind | Copied artifact media/source kind. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| locator | Copied source locator. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| ingested_at | Serialized artifact ingestion time. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_entities

Consumers: registry.ts EntityRegistry; define.ts; interpret.ts; expand.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:34.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| id | Stable domain or audit record identity; also copied in payload when present. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| type | Copied entity type. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| labels_json | Copied ordered entity aliases. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_entity_labels

Consumers: sqlite-rows.ts derived writer; no current SQL search consumer found.
DDL: src/memory/knowledge/sqlite-schema.ts:43.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |
| entity_id | Referenced entity identity; foreign key where declared. | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |
| label | Entity alias index term, or copied binding display label. | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |

## A008_knowledge_slots

Consumers: registry.ts SlotRegistry; reconcile.ts; retrieve.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:54.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| slot_key | Deterministic semantic address used for scope/group lookup (registry.ts slotKey). | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| kind | Copied slot/binding discriminator. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| cardinality | Copied single/set slot rule. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| value_type | Copied slot value-type rule. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| ref_json | Copied structured slot reference. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_bindings

Consumers: state.ts current/history/applyAtomicUpdate; retrieve.ts; sqlite-store.ts restoreBinding.
DDL: src/memory/knowledge/sqlite-schema.ts:65.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| slot_key | Deterministic semantic address used for scope/group lookup (registry.ts slotKey). | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| claim_id | Owning or referenced claim identity. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| kind | Copied slot/binding discriminator. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| label | Entity alias index term, or copied binding display label. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| value_json | Copied binding value. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| object_id | Copied relationship object identity, otherwise null. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| valid_from | Binding world-time start; restoreBinding takes this column over payload interval. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| valid_to | Binding world-time end, null for open; restoreBinding overrides payload interval. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| caused_by | Copied causal source identity. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_slot_index

Consumers: sqlite-rows.ts derived writer; no current SQL search consumer found.
DDL: src/memory/knowledge/sqlite-schema.ts:82.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |
| slot_key | Deterministic semantic address used for scope/group lookup (registry.ts slotKey). | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |
| claim_id | Owning or referenced claim identity. | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |
| valid_from | Binding world-time start; restoreBinding takes this column over payload interval. | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |
| is_open | Derived boolean open-binding marker, not a second HEAD owner. | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |

## A008_knowledge_transitions

Consumers: state.ts transitions/snapshot; sqlite-store.ts load.
DDL: src/memory/knowledge/sqlite-schema.ts:93.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| id | Stable domain or audit record identity; also copied in payload when present. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| slot_key | Deterministic semantic address used for scope/group lookup (registry.ts slotKey). | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| seq | Physical audit order; distinct from generated transition identity. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| at_json | Copied semantic transition timestamp. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_corrections

Consumers: state.ts corrections; inspection.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:105.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| transition_id | Identity of the transition which caused a correction. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| slot_key | Deterministic semantic address used for scope/group lookup (registry.ts slotKey). | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_contested

Consumers: state.ts isContested/applyConflict; retrieve.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:113.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| slot_key | Deterministic semantic address used for scope/group lookup (registry.ts slotKey). | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |

## A008_knowledge_slot_claims

Consumers: state.ts claim/claims; reconcile.ts; live-commit.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:119.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| id | Stable domain or audit record identity; also copied in payload when present. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| slot_key | Deterministic semantic address used for scope/group lookup (registry.ts slotKey). | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_events

Consumers: state.ts event/events; retrieve.ts; expand.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:129.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| id | Stable domain or audit record identity; also copied in payload when present. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_utterances

Consumers: evidence.ts; accept.ts; retrieve.ts; live-commit.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:136.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| id | Stable domain or audit record identity; also copied in payload when present. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| speaker | Copied utterance speaker. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| act | Copied speech-act discriminator. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_claims

Consumers: evidence.ts; live-commit.ts; retrieve.ts; projection-items.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:145.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| id | Stable domain or audit record identity; also copied in payload when present. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| status | Migration completion status or copied claim status, according to table. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_claim_entities

Consumers: entity-references.ts; live-commit.ts; expand.ts; inspection.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:153.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| claim_id | Owning or referenced claim identity. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| entity_id | Referenced entity identity; foreign key where declared. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |

## A008_knowledge_provenance

Consumers: evidence.ts; retrieve.ts; payload.ts; inspection.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:166.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| id | Stable domain or audit record identity; also copied in payload when present. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_reinforcement_receipts

Consumers: lifecycle.ts reinforceOccurrence/hydrate; live-commit.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:173.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| occurrence_id | Distinct semantic occurrence, part of exactly-once identity. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| evidence_id | Lifecycle or receipt target identity. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_lifecycle

Consumers: lifecycle.ts; filter.ts; retrieve.ts; live-reader.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:181.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| evidence_id | Lifecycle or receipt target identity. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| evidence_kind | Copied carrier discriminator. | Physical copy, repeated bytes/serialization. Derivation candidate only after restore/contract parity. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_lifecycle_transitions

Consumers: lifecycle.ts transitions/snapshot; inspection.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:189.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| id | Stable domain or audit record identity; also copied in payload when present. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| evidence_id | Lifecycle or receipt target identity. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| seq | Physical audit order; distinct from generated transition identity. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_labels

Consumers: labels.ts attach/get/matching/vocabulary; live-reader.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:198.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| record_id | Identity of classified/indexed record. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| record_kind | Carrier kind; labels preserves claim vs utterance even for empty arrays. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_label_index

Consumers: sqlite-rows.ts derived writer; no current SQL search consumer found.
DDL: src/memory/knowledge/sqlite-schema.ts:206.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |
| record_id | Identity of classified/indexed record. | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |
| axis | Classification axis tag or domain; not interchangeable. | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |
| value | Normalized classification term. | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |

## A008_knowledge_relations

Consumers: expand.ts RelationIndex.neighbors/exportLinks.
DDL: src/memory/knowledge/sqlite-schema.ts:217.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| from_id | Directed source node ID. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| to_id | Directed target node ID. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| relation | Typed directed relation, separate from truth ownership. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |

## A008_knowledge_association_lifecycle

Consumers: association-lifecycle.ts; expand.ts; association-commit.ts.
DDL: src/memory/knowledge/sqlite-schema.ts:225.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| edge_key | Canonical scoped semantic edge identity. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_association_receipts

Consumers: association-lifecycle.ts establish/hydrate.
DDL: src/memory/knowledge/sqlite-schema.ts:232.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| occurrence_id | Distinct semantic occurrence, part of exactly-once identity. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| edge_key | Canonical scoped semantic edge identity. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_association_transitions

Consumers: association-lifecycle.ts hydrate/snapshot.
DDL: src/memory/knowledge/sqlite-schema.ts:240.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| seq | Physical audit order; distinct from generated transition identity. | Identity, required metadata or relation; key/index bytes. Preserve meaning; encoding undecided. |
| payload_json | Current typed domain record; nested fields are mapped below. | Loaded domain payload, variable UTF-8 bytes plus parse/clone. Preserve required fields; encoding undecided. |

## A008_knowledge_fts

Consumers: sqlite-rows.ts writer/clear; no current FTS MATCH consumer found.
DDL: src/memory/knowledge/sqlite-schema.ts:247.
Producer: sqlite-rows.ts projectSnapshot for domain tables; sqlite-store.ts constructor/migration for schema/migration metadata.

| Field | Concrete information / use | Ownership, cost and disposition |
| --- | --- | --- |
| namespace | Project isolation key; repeats the external project identity per row. Preserve isolation, not necessarily this encoding. | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |
| record_kind | Carrier kind; labels preserves claim vs utterance even for empty arrays. | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |
| record_id | Identity of classified/indexed record. | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |
| labels | FTS text assembled from entity aliases, slot names, binding/claim/event labels or utterance content. | Derived search structure; duplicated keys/terms/pages. No current search consumer found; investigate with rollback proof. |

## Payload contracts and real fixture examples

The names below are persisted nested fields, not permission to change semantics.
For optional/union fields, absence and variant retain their current meaning.

- Entity (types.ts): id, type, labels, preferredLabel. EntityRegistry clones these fields; labels and preference affect resolution and projection.
- SlotDefinition (types.ts): ref (attribute entity/name or relation subject/name/object), cardinality, valueType. SlotRegistry, reconcile and state consume all.
- Binding / SlotClaim / StateTransition / CorrectionRecord / StubEvent (state-types.ts): complete declared variants; cloneBinding/cloneClaim/cloneTransition/cloneCorrection/cloneEvent in state.ts define exact persistence contract. Intervals, causal/provenance IDs, values and address qualifiers cannot be removed by assuming a simple single-value HEAD model.
- Artifact / Instant / Interval (types.ts): source identity, contentKind, locator, ingestedAt and known/unknown time representation. EvidenceStore and restoreBinding preserve these distinctions.
- Utterance (evidence-types.ts): id, speaker, act, contentKind, content, assertedAt, ingestedAt, artifactId.
- Claim (evidence-types.ts): id, label, proposition (attribute_binding, relationship_binding, event_occurrence, predicate, negation), certainty, attributedTo, derivedFrom(kind,id), aboutInterval(from,to), status, optional acceptance(policyId,decision,reason). All are consumed by evidence/state/retrieval/inspection paths.
- ProvenanceRecord (evidence-types.ts): id, relation, fromKind/fromId/fromLabel, toKind/toId/toLabel. Labels qualify human-readable evidence; they are not safely discarded solely because IDs exist.
- LabelRecord (labels.ts): recordId, recordKind, tags, domains. JSON preserves kind, emptiness and order absent from current index rows.
- LifecycleRecord (lifecycle-types.ts): evidenceId, evidenceKind, lifecycle(creationOccurrenceId?, severity, policyVersion, decayLambda, strengthUpdatedAt, boost, maximum, state, strength, decayRate, threshold, pinned, lastReinforcedAt). Existing validation and policy calculations consume these; legacy maintenance rate cannot simply be removed.
- ReinforcementReceipt: occurrenceId, evidenceId, at, optional support(utteranceId,start,end). Receipt identity prevents repeated boost; bad support currently has an observable error.
- LifecycleTransition: id, evidenceId, kind, fromStrength/toStrength, fromState/toState, at, caller, reason. Audit/order/external IDs retained.
- AssociationRecord/Receipt/Transition/Attraction (association-lifecycle.ts): complete scoped edge identity, persistence baseline, occurrence/provenance and ordered signed adjustments. Hydrate validates cross-record receipt/audit consistency.

Synthetic fixture observed through the actual adapter: namespace is the 52-byte
project ID returned by sqliteKnowledgeTestProjectId(); target is claim-000000;
reinforcement receipt is distinct-occurrence × claim-000000 at
2026-01-02T00:00:00.000Z. The payload retains a predicate proposition and minor
severity; the unchanged method updates strength and writes one receipt/audit.
See baseline.json for cumulative physical sizes and JSON work. No user rows or
private content were copied. Full per-field byte attribution and production
workload frequency remain unknown; whole-operation measurements do not establish
that every duplicate dominates real workloads.

Inventory coverage: 28 declared tables, 119 declared columns.
