/** Canonical semantic ownership. No opaque full-record payload column. */
export const CANONICAL_SCHEMA_VERSION = 6;
export const CANONICAL_SCHEMA = `
CREATE TABLE IF NOT EXISTS A008_semantic_schema (
 singleton INTEGER PRIMARY KEY CHECK(singleton=1), version INTEGER NOT NULL,
 migration_state TEXT NOT NULL CHECK(migration_state IN ('complete','importing')), migration_ref TEXT
);
INSERT OR IGNORE INTO A008_semantic_schema VALUES(1,6,'complete',NULL);
CREATE TABLE IF NOT EXISTS A008_semantic_partition (
 id INTEGER PRIMARY KEY CHECK(id > 0), external_owner_ref TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS A008_semantic_object (
 id INTEGER PRIMARY KEY CHECK(id > 0), partition_id INTEGER NOT NULL REFERENCES A008_semantic_partition(id),
 kind TEXT NOT NULL, identity_key TEXT NOT NULL, display_name TEXT NOT NULL,
 parent_id INTEGER REFERENCES A008_semantic_object(id), relative_locator TEXT,
 UNIQUE(partition_id,identity_key)
);
CREATE TABLE IF NOT EXISTS A008_semantic_object_alias (
 object_id INTEGER NOT NULL REFERENCES A008_semantic_object(id), alias TEXT NOT NULL, position INTEGER NOT NULL,
 PRIMARY KEY(object_id,alias), UNIQUE(object_id,position)
);
CREATE TABLE IF NOT EXISTS A008_semantic_address (
 id INTEGER PRIMARY KEY CHECK(id > 0), subject_id INTEGER NOT NULL REFERENCES A008_semantic_object(id), predicate TEXT NOT NULL,
 context_object_id INTEGER REFERENCES A008_semantic_object(id), cardinality TEXT NOT NULL CHECK(cardinality IN ('single','set')),
 value_type TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS A008_semantic_address_identity ON A008_semantic_address(subject_id,predicate,COALESCE(context_object_id,0));
CREATE TABLE IF NOT EXISTS A008_semantic_knowledge (
 id INTEGER PRIMARY KEY CHECK(id > 0), address_id INTEGER REFERENCES A008_semantic_address(id), subject_id INTEGER REFERENCES A008_semantic_object(id),
 meaning_json TEXT NOT NULL CHECK(json_valid(meaning_json)), role TEXT NOT NULL CHECK(role IN ('current','history','evidence')),
 about_time_json TEXT NOT NULL CHECK(json_valid(about_time_json)), known_at TEXT, certainty TEXT,
 disposition TEXT NOT NULL DEFAULT 'asserted' CHECK(disposition IN ('asserted','accepted','rejected','retracted')),
 CHECK((address_id IS NULL) != (subject_id IS NULL))
);
CREATE INDEX IF NOT EXISTS A008_semantic_current ON A008_semantic_knowledge(address_id,role);
CREATE TABLE IF NOT EXISTS A008_semantic_knowledge_object (
 knowledge_id INTEGER NOT NULL REFERENCES A008_semantic_knowledge(id), object_id INTEGER NOT NULL REFERENCES A008_semantic_object(id),
 role TEXT NOT NULL, position INTEGER NOT NULL, PRIMARY KEY(knowledge_id,role,position)
);
CREATE TABLE IF NOT EXISTS A008_semantic_classification (
 knowledge_id INTEGER NOT NULL REFERENCES A008_semantic_knowledge(id), axis TEXT NOT NULL CHECK(axis IN ('tag','domain')),
 value TEXT NOT NULL, position INTEGER NOT NULL, PRIMARY KEY(knowledge_id,axis,value), UNIQUE(knowledge_id,axis,position)
);
CREATE INDEX IF NOT EXISTS A008_semantic_classification_lookup ON A008_semantic_classification(axis,value,knowledge_id);
CREATE TABLE IF NOT EXISTS A008_semantic_source_ref (
 id INTEGER PRIMARY KEY CHECK(id > 0), partition_id INTEGER NOT NULL REFERENCES A008_semantic_partition(id), owner_kind TEXT NOT NULL,
 owner_ref TEXT NOT NULL, version_ref TEXT, knowledge_id INTEGER REFERENCES A008_semantic_knowledge(id), actor_id INTEGER REFERENCES A008_semantic_object(id), observed_at TEXT, locator TEXT
);
CREATE TABLE IF NOT EXISTS A008_semantic_knowledge_source (
 knowledge_id INTEGER NOT NULL REFERENCES A008_semantic_knowledge(id), source_id INTEGER NOT NULL REFERENCES A008_semantic_source_ref(id),
 relation TEXT NOT NULL, position INTEGER NOT NULL, decision TEXT, reason TEXT, PRIMARY KEY(knowledge_id,source_id,relation)
);
CREATE TABLE IF NOT EXISTS A008_semantic_change (
 id INTEGER PRIMARY KEY CHECK(id > 0), kind TEXT NOT NULL CHECK(kind IN ('transition','correction','retraction','difference_unknown','conflict_resolution')),
 recorded_at TEXT NOT NULL, reason TEXT NOT NULL, occurrence_ref TEXT NOT NULL, request_key TEXT UNIQUE
);
CREATE TABLE IF NOT EXISTS A008_semantic_change_member (
 change_id INTEGER NOT NULL REFERENCES A008_semantic_change(id), knowledge_id INTEGER NOT NULL REFERENCES A008_semantic_knowledge(id),
 role TEXT NOT NULL CHECK(role IN ('before','after','evidence')), position INTEGER NOT NULL, PRIMARY KEY(change_id,role,position)
);
CREATE TABLE IF NOT EXISTS A008_semantic_conflict (
 id INTEGER PRIMARY KEY CHECK(id > 0), address_id INTEGER REFERENCES A008_semantic_address(id), status TEXT NOT NULL CHECK(status IN ('open','resolved')),
 reason TEXT NOT NULL, opened_at TEXT NOT NULL, resolution_change_id INTEGER REFERENCES A008_semantic_change(id),
 CHECK((status='open' AND resolution_change_id IS NULL) OR (status='resolved' AND resolution_change_id IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS A008_semantic_conflict_member (
 conflict_id INTEGER NOT NULL REFERENCES A008_semantic_conflict(id), knowledge_id INTEGER NOT NULL REFERENCES A008_semantic_knowledge(id),
 PRIMARY KEY(conflict_id,knowledge_id)
);
CREATE TABLE IF NOT EXISTS A008_semantic_lifecycle (
 knowledge_id INTEGER PRIMARY KEY REFERENCES A008_semantic_knowledge(id), strength REAL NOT NULL CHECK(strength BETWEEN 0 AND 1),
 strength_at TEXT NOT NULL, last_reinforced_at TEXT, policy_json TEXT NOT NULL CHECK(json_valid(policy_json)), pinned INTEGER NOT NULL CHECK(pinned IN (0,1))
);
CREATE TABLE IF NOT EXISTS A008_semantic_association (
 id INTEGER PRIMARY KEY CHECK(id > 0), from_id INTEGER REFERENCES A008_semantic_knowledge(id), to_id INTEGER REFERENCES A008_semantic_knowledge(id),
 from_object_id INTEGER REFERENCES A008_semantic_object(id), to_object_id INTEGER REFERENCES A008_semantic_object(id),
 relation TEXT NOT NULL, scope_json TEXT NOT NULL CHECK(json_valid(scope_json)), strength REAL NOT NULL CHECK(strength BETWEEN 0 AND 1),
 strength_at TEXT NOT NULL, last_reinforced_at TEXT, policy_json TEXT NOT NULL CHECK(json_valid(policy_json)),
 attraction REAL NOT NULL DEFAULT 0 CHECK(attraction BETWEEN -1 AND 1), attraction_at TEXT NOT NULL, last_adjusted_at TEXT,
 CHECK((from_id IS NULL) != (from_object_id IS NULL)),
 CHECK((to_id IS NULL) != (to_object_id IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS A008_semantic_association_identity ON A008_semantic_association(
 COALESCE(from_id,0),COALESCE(from_object_id,0),COALESCE(to_id,0),COALESCE(to_object_id,0),relation,scope_json
);
CREATE TABLE IF NOT EXISTS A008_semantic_event (
 id INTEGER PRIMARY KEY CHECK(id > 0), occurrence_ref TEXT NOT NULL, knowledge_id INTEGER REFERENCES A008_semantic_knowledge(id),
 association_id INTEGER REFERENCES A008_semantic_association(id), kind TEXT NOT NULL, at TEXT,
 before_json TEXT CHECK(before_json IS NULL OR json_valid(before_json)), after_json TEXT NOT NULL CHECK(json_valid(after_json)),
 source_id INTEGER REFERENCES A008_semantic_source_ref(id), usage_basis TEXT, caller TEXT, reason TEXT,
 support_start INTEGER, support_end INTEGER,
 CHECK((support_start IS NULL AND support_end IS NULL) OR (source_id IS NOT NULL AND support_start>=0 AND support_end>support_start)),
 CHECK((knowledge_id IS NULL) != (association_id IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS A008_semantic_knowledge_receipt ON A008_semantic_event(occurrence_ref,knowledge_id,kind) WHERE knowledge_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS A008_semantic_association_receipt ON A008_semantic_event(occurrence_ref,association_id,kind) WHERE association_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS A008_semantic_event_effect (
 event_id INTEGER NOT NULL REFERENCES A008_semantic_knowledge(id), position INTEGER NOT NULL,
 address_id INTEGER NOT NULL REFERENCES A008_semantic_address(id), value_json TEXT NOT NULL CHECK(json_valid(value_json)),
 PRIMARY KEY(event_id,position)
);
CREATE TABLE IF NOT EXISTS A008_semantic_external_identity (
 partition_id INTEGER NOT NULL REFERENCES A008_semantic_partition(id), external_kind TEXT NOT NULL, external_id TEXT NOT NULL,
 object_id INTEGER REFERENCES A008_semantic_object(id), address_id INTEGER REFERENCES A008_semantic_address(id),
 knowledge_id INTEGER REFERENCES A008_semantic_knowledge(id), source_id INTEGER REFERENCES A008_semantic_source_ref(id),
 association_id INTEGER REFERENCES A008_semantic_association(id), change_id INTEGER REFERENCES A008_semantic_change(id), event_id INTEGER REFERENCES A008_semantic_event(id),
 PRIMARY KEY(partition_id,external_kind,external_id),
 CHECK((object_id IS NOT NULL)+(address_id IS NOT NULL)+(knowledge_id IS NOT NULL)+(source_id IS NOT NULL)+(association_id IS NOT NULL)+(change_id IS NOT NULL)+(event_id IS NOT NULL)=1)
);
`;
