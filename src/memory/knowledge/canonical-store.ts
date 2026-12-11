import { createHash } from "node:crypto";
import type { Database } from "better-sqlite3";
import { z } from "zod";
import {
  CANONICAL_SCHEMA,
  CANONICAL_SCHEMA_VERSION,
} from "./canonical-schema.js";
import {
  aboutTimeSchema,
  canonicalKnowledgeInputSchema,
  eventMeasuresSchema,
  jsonContract,
  lifecyclePolicySchema,
  meaningSchema,
  scopeSchema,
  type CanonicalKnowledgeInput,
  type LifecyclePolicy,
} from "./canonical-contracts.js";

type KnowledgeRow = {
  id: number;
  address_id: number | null;
  subject_id: number | null;
  meaning_json: string;
  role: "current" | "history" | "evidence";
  about_time_json: string;
  known_at: string | null;
  certainty: string | null;
  disposition: "asserted" | "accepted" | "rejected" | "retracted";
};
type LifeRow = {
  strength: number;
  strength_at: string;
  policy_json: string;
  pinned: number;
};
const text = z.string().trim().min(1).max(4096);
const time = z.iso.datetime({ offset: true });
const ident = z.number().int().positive();
const unit = z.number().finite().min(0).max(1);
export interface CanonicalProjection {
  readonly items: readonly {
    readonly text: string;
    readonly knowledgeId: number;
  }[];
}

/** One partition-authorized semantic writer. Model-facing text is assembled
 * separately from internal keys. The caller owns the database connection. */
export class CanonicalMemoryStore {
  readonly partitionId: number;
  constructor(
    readonly database: Database,
    owner: string,
    private readonly options: {
      resolveSource?: (source: {owner_kind:string;owner_ref:string;version_ref:string|null;locator:string|null}) => string | undefined;
    } = {},
  ) {
    text.parse(owner);
    database.pragma("foreign_keys = ON");
    database
      .transaction(() => {
        database.exec(CANONICAL_SCHEMA);
        const schema = database
          .prepare(
            "SELECT version,migration_state FROM A008_semantic_schema WHERE singleton=1",
          )
          .get() as { version: number; migration_state: string };
        if (
          schema.version !== CANONICAL_SCHEMA_VERSION ||
          schema.migration_state !== "complete"
        )
          throw new Error("Unsupported or incomplete semantic schema");
        database
          .prepare(
            "INSERT OR IGNORE INTO A008_semantic_partition(external_owner_ref) VALUES(?)",
          )
          .run(owner);
      })
      .immediate();
    this.partitionId = (
      database
        .prepare(
          "SELECT id FROM A008_semantic_partition WHERE external_owner_ref=?",
        )
        .get(owner) as { id: number }
    ).id;
  }
  atomic<T>(fn: () => T): T {
    return this.database.transaction(fn).immediate();
  }
  object(id: number): {
    id: number;
    kind: string;
    display_name: string;
    parent_id: number | null;
    relative_locator: string | null;
  } {
    const row = this.database
      .prepare(
        "SELECT * FROM A008_semantic_object WHERE id=? AND partition_id=?",
      )
      .get(ident.parse(id), this.partitionId) as
      ReturnType<CanonicalMemoryStore["object"]> | undefined;
    if (!row) throw new Error("Unknown or inaccessible object");
    return row;
  }
  createObject(input: {
    kind: string;
    identityKey: string;
    displayName: string;
    parentId?: number;
    relativeLocator?: string;
    aliases?: readonly string[];
  }): number {
    return this.atomic(() => {
      if (input.parentId !== undefined) this.object(input.parentId);
      const existing = this.database
        .prepare(
          "SELECT id FROM A008_semantic_object WHERE partition_id=? AND identity_key=?",
        )
        .get(this.partitionId, text.parse(input.identityKey)) as
        { id: number } | undefined;
      if (existing) return existing.id;
      const id = Number(
        this.database
          .prepare(
            "INSERT INTO A008_semantic_object(partition_id,kind,identity_key,display_name,parent_id,relative_locator) VALUES(?,?,?,?,?,?)",
          )
          .run(
            this.partitionId,
            text.parse(input.kind),
            input.identityKey,
            text.parse(input.displayName),
            input.parentId ?? null,
            input.relativeLocator === undefined
              ? null
              : text.parse(input.relativeLocator),
          ).lastInsertRowid,
      );
      [...new Set(input.aliases ?? [])].forEach((alias, i) =>
        this.database
          .prepare("INSERT INTO A008_semantic_object_alias VALUES(?,?,?)")
          .run(id, text.parse(alias), i),
      );
      return id;
    });
  }
  address(id: number): {
    id: number;
    subject_id: number;
    predicate: string;
    context_object_id: number | null;
    cardinality: "single" | "set";
    value_type: string;
  } {
    const row = this.database
      .prepare(
        "SELECT a.* FROM A008_semantic_address a JOIN A008_semantic_object o ON o.id=a.subject_id WHERE a.id=? AND o.partition_id=?",
      )
      .get(ident.parse(id), this.partitionId) as
      ReturnType<CanonicalMemoryStore["address"]> | undefined;
    if (!row) throw new Error("Unknown or inaccessible address");
    return row;
  }
  createAddress(input: {
    subjectId: number;
    predicate: string;
    contextObjectId?: number;
    cardinality: "single" | "set";
    valueType: string;
  }): number {
    return this.atomic(() => {
      this.object(input.subjectId);
      if (input.contextObjectId !== undefined)
        this.object(input.contextObjectId);
      const old = this.database
        .prepare(
          "SELECT id,cardinality,value_type FROM A008_semantic_address WHERE subject_id=? AND predicate=? AND COALESCE(context_object_id,0)=?",
        )
        .get(
          input.subjectId,
          text.parse(input.predicate),
          input.contextObjectId ?? 0,
        ) as
        { id: number; cardinality: string; value_type: string } | undefined;
      if (old) {
        if (
          old.cardinality !== input.cardinality ||
          old.value_type !== input.valueType
        )
          throw new Error("Address contract mismatch");
        return old.id;
      }
      return Number(
        this.database
          .prepare(
            "INSERT INTO A008_semantic_address(subject_id,predicate,context_object_id,cardinality,value_type) VALUES(?,?,?,?,?)",
          )
          .run(
            input.subjectId,
            input.predicate,
            input.contextObjectId ?? null,
            input.cardinality,
            text.parse(input.valueType),
          ).lastInsertRowid,
      );
    });
  }
  knowledge(id: number): KnowledgeRow {
    const row = this.database
      .prepare(
        `SELECT k.* FROM A008_semantic_knowledge k
      LEFT JOIN A008_semantic_address a ON a.id=k.address_id
      JOIN A008_semantic_object o ON o.id=COALESCE(k.subject_id,a.subject_id)
      WHERE k.id=? AND o.partition_id=?`,
      )
      .get(ident.parse(id), this.partitionId) as KnowledgeRow | undefined;
    if (!row) throw new Error("Unknown or inaccessible knowledge");
    meaningSchema.parse(JSON.parse(row.meaning_json));
    aboutTimeSchema.parse(JSON.parse(row.about_time_json));
    return row;
  }
  putKnowledge(raw: CanonicalKnowledgeInput): number {
    const input = canonicalKnowledgeInputSchema.parse(raw);
    return this.atomic(() => {
      if (input.subjectId !== undefined) this.object(input.subjectId);
      if (input.addressId !== undefined) {
        const address = this.address(input.addressId);
        if (input.role === "current") {
          const existing = this.database
            .prepare(
              "SELECT id,meaning_json FROM A008_semantic_knowledge WHERE address_id=? AND role='current'",
            )
            .all(input.addressId) as { id: number; meaning_json: string }[];
          if (address.cardinality === "single" && existing.length)
            throw new Error("Current single state requires an atomic change");
          if (
            existing.some(
              (x) => x.meaning_json === JSON.stringify(input.meaning),
            )
          )
            throw new Error("Duplicate current set member");
        }
      }
      return Number(
        this.database
          .prepare(
            "INSERT INTO A008_semantic_knowledge(address_id,subject_id,meaning_json,role,about_time_json,known_at,certainty,disposition) VALUES(?,?,?,?,?,?,?,?)",
          )
          .run(
            input.addressId ?? null,
            input.subjectId ?? null,
            jsonContract(meaningSchema, input.meaning),
            input.role,
            jsonContract(aboutTimeSchema, input.aboutTime),
            input.knownAt,
            input.certainty ?? null,
            input.disposition ?? "asserted",
          ).lastInsertRowid,
      );
    });
  }
  attachObject(
    knowledgeId: number,
    objectId: number,
    role: string,
    position: number,
  ): void {
    this.knowledge(knowledgeId);
    this.object(objectId);
    this.database
      .prepare("INSERT INTO A008_semantic_knowledge_object VALUES(?,?,?,?)")
      .run(
        knowledgeId,
        objectId,
        text.parse(role),
        z.number().int().nonnegative().parse(position),
      );
  }
  classify(
    id: number,
    labels: { tags: readonly string[]; domains: readonly string[] },
  ): void {
    this.atomic(() => {
      this.knowledge(id);
      this.database
        .prepare(
          "DELETE FROM A008_semantic_classification WHERE knowledge_id=?",
        )
        .run(id);
      for (const [axis, values] of [
        ["tag", labels.tags],
        ["domain", labels.domains],
      ] as const)
        [...new Set(values)].forEach((value, i) =>
          this.database
            .prepare("INSERT INTO A008_semantic_classification VALUES(?,?,?,?)")
            .run(id, axis, text.parse(value), i),
        );
    });
  }
  source(id: number): {
    id: number;
    owner_kind: string;
    owner_ref: string;
    version_ref: string | null;
    locator: string | null;
  } {
    const row = this.database
      .prepare(
        "SELECT * FROM A008_semantic_source_ref WHERE id=? AND partition_id=?",
      )
      .get(ident.parse(id), this.partitionId) as
      ReturnType<CanonicalMemoryStore["source"]> | undefined;
    if (!row) throw new Error("Unknown or inaccessible source");
    return row;
  }
  addSource(input: {
    ownerKind: string;
    ownerRef: string;
    versionRef?: string;
    knowledgeId?: number;
    actorId?: number;
    observedAt?: string;
    locator?: string;
  }): number {
    if (input.actorId !== undefined) this.object(input.actorId);
    if (input.knowledgeId !== undefined) this.knowledge(input.knowledgeId);
    return Number(
      this.database
        .prepare(
          "INSERT INTO A008_semantic_source_ref(partition_id,owner_kind,owner_ref,version_ref,knowledge_id,actor_id,observed_at,locator) VALUES(?,?,?,?,?,?,?,?)",
        )
        .run(
          this.partitionId,
          text.parse(input.ownerKind),
          text.parse(input.ownerRef),
          input.versionRef === undefined ? null : text.parse(input.versionRef),
          input.knowledgeId ?? null,
          input.actorId ?? null,
          input.observedAt === undefined ? null : time.parse(input.observedAt),
          input.locator === undefined ? null : text.parse(input.locator),
        ).lastInsertRowid,
    );
  }
  linkSource(
    id: number,
    sourceId: number,
    relation:
      | "supports"
      | "refutes"
      | "attributed_to"
      | "derived_from"
      | "appears_in"
      | "caused_by"
      | "accepted_under",
    position = 0,
  ): void {
    this.knowledge(id);
    this.source(sourceId);
    this.database
      .prepare(
        "INSERT OR IGNORE INTO A008_semantic_knowledge_source(knowledge_id,source_id,relation,position) VALUES(?,?,?,?)",
      )
      .run(
        id,
        sourceId,
        relation,
        z.number().int().nonnegative().parse(position),
      );
  }
  change(input: {
    before: readonly number[];
    after: CanonicalKnowledgeInput;
    kind: "transition" | "correction" | "difference_unknown";
    reason: string;
    occurrence: string;
    at: string;
    sourceIds: readonly number[];
  }): { knowledgeId: number; changeId: number } {
    return this.atomic(() => {
      const requestKey = createHash("sha256")
        .update(JSON.stringify({ partition: this.partitionId, ...input }))
        .digest("hex");
      const replay = this.database
        .prepare("SELECT id FROM A008_semantic_change WHERE request_key=?")
        .get(requestKey) as { id: number } | undefined;
      if (replay) {
        const after = this.database
          .prepare(
            "SELECT knowledge_id FROM A008_semantic_change_member WHERE change_id=? AND role='after'",
          )
          .get(replay.id) as { knowledge_id: number };
        this.knowledge(after.knowledge_id);
        return { knowledgeId: after.knowledge_id, changeId: replay.id };
      }
      const before = input.before.map((id) => this.knowledge(id));
      if (!before.length || !input.sourceIds.length)
        throw new Error("Change requires prior knowledge and source");
      input.sourceIds.forEach((id) => this.source(id));
      if (
        before.some(
          (x) =>
            x.address_id !== (input.after.addressId ?? null) ||
            x.subject_id !== (input.after.subjectId ?? null),
        )
      )
        throw new Error("Change crosses semantic identity");
      for (const row of before)
        this.database
          .prepare(
            "UPDATE A008_semantic_knowledge SET role='history' WHERE id=?",
          )
          .run(row.id);
      const knowledgeId = this.putKnowledge(input.after);
      input.sourceIds.forEach((s, i) =>
        this.linkSource(knowledgeId, s, "supports", i),
      );
      const changeId = Number(
        this.database
          .prepare(
            "INSERT INTO A008_semantic_change(kind,recorded_at,reason,occurrence_ref,request_key) VALUES(?,?,?,?,?)",
          )
          .run(
            input.kind,
            time.parse(input.at),
            text.parse(input.reason),
            text.parse(input.occurrence),
            requestKey,
          ).lastInsertRowid,
      );
      input.before.forEach((id, i) =>
        this.database
          .prepare(
            "INSERT INTO A008_semantic_change_member VALUES(?,?, 'before',?)",
          )
          .run(changeId, id, i),
      );
      this.database
        .prepare(
          "INSERT INTO A008_semantic_change_member VALUES(?,?, 'after',0)",
        )
        .run(changeId, knowledgeId);
      return { knowledgeId, changeId };
    });
  }
  openConflict(members: readonly number[], reason: string, at: string): number {
    return this.atomic(() => {
      if (new Set(members).size < 2)
        throw new Error("Conflict requires distinct participants");
      const rows = members.map((id) => this.knowledge(id));
      const address = rows[0]!.address_id;
      const id = Number(
        this.database
          .prepare(
            "INSERT INTO A008_semantic_conflict(address_id,status,reason,opened_at) VALUES(?,'open',?,?)",
          )
          .run(
            rows.every((x) => x.address_id === address) ? address : null,
            text.parse(reason),
            time.parse(at),
          ).lastInsertRowid,
      );
      [...new Set(members)].forEach((k) =>
        this.database
          .prepare("INSERT INTO A008_semantic_conflict_member VALUES(?,?)")
          .run(id, k),
      );
      return id;
    });
  }
  resolveConflict(
    id: number,
    winner: number,
    sourceIds: readonly number[],
    reason: string,
    occurrence: string,
    at: string,
  ): void {
    this.atomic(() => {
      this.knowledge(winner);
      sourceIds.forEach((s) => this.source(s));
      if (!sourceIds.length)
        throw new Error("Resolution requires source evidence");
      const members = this.database
        .prepare(
          "SELECT knowledge_id FROM A008_semantic_conflict_member WHERE conflict_id=?",
        )
        .all(ident.parse(id)) as { knowledge_id: number }[];
      if (!members.some((x) => x.knowledge_id === winner))
        throw new Error("Resolution winner is not a participant");
      members.forEach((x) => this.knowledge(x.knowledge_id));
      const state = this.database
        .prepare("SELECT status FROM A008_semantic_conflict WHERE id=?")
        .get(id) as { status: string };
      if (state.status !== "open") throw new Error("Conflict already resolved");
      const change = Number(
        this.database
          .prepare(
            "INSERT INTO A008_semantic_change(kind,recorded_at,reason,occurrence_ref) VALUES('conflict_resolution',?,?,?)",
          )
          .run(time.parse(at), text.parse(reason), text.parse(occurrence))
          .lastInsertRowid,
      );
      members.forEach((x, i) => {
        this.database
          .prepare("UPDATE A008_semantic_knowledge SET role=? WHERE id=?")
          .run(
            x.knowledge_id === winner ? "current" : "history",
            x.knowledge_id,
          );
        this.database
          .prepare("INSERT INTO A008_semantic_change_member VALUES(?,?,?,?)")
          .run(
            change,
            x.knowledge_id,
            x.knowledge_id === winner ? "after" : "before",
            i,
          );
      });
      sourceIds.forEach((s, i) => this.linkSource(winner, s, "supports", i));
      this.database
        .prepare(
          "UPDATE A008_semantic_conflict SET status='resolved',resolution_change_id=? WHERE id=?",
        )
        .run(change, id);
    });
  }
  attachLifecycle(
    id: number,
    strength: number,
    at: string,
    policy: LifecyclePolicy,
    pinned = false,
  ): void {
    this.knowledge(id);
    this.database
      .prepare("INSERT INTO A008_semantic_lifecycle VALUES(?,?,?,NULL,?,?)")
      .run(
        id,
        unit.parse(strength),
        time.parse(at),
        jsonContract(lifecyclePolicySchema, policy),
        pinned ? 1 : 0,
      );
  }
  lifecycle(
    id: number,
    at: string,
  ): { strength: number; active: boolean; policy: LifecyclePolicy } {
    this.knowledge(id);
    time.parse(at);
    const row = this.database
      .prepare("SELECT * FROM A008_semantic_lifecycle WHERE knowledge_id=?")
      .get(id) as LifeRow | undefined;
    if (!row) throw new Error("Missing knowledge lifecycle");
    const policy = lifecyclePolicySchema.parse(JSON.parse(row.policy_json));
    const strength = row.pinned
      ? row.strength
      : row.strength *
        Math.exp(
          -policy.decayLambda *
            Math.max(0, (Date.parse(at) - Date.parse(row.strength_at)) / 1000),
        );
    return {
      strength,
      active: row.pinned === 1 || strength >= policy.threshold,
      policy,
    };
  }
  reinforce(
    id: number,
    occurrence: string,
    at: string,
    basis: string,
  ): boolean {
    return this.atomic(() => {
      const life = this.lifecycle(id, at);
      text.parse(occurrence);
      text.parse(basis);
      if (
        this.database
          .prepare(
            "SELECT id FROM A008_semantic_event WHERE occurrence_ref=? AND knowledge_id=? AND kind IN ('reinforcement','creation')",
          )
          .get(occurrence, id)
      )
        return false;
      const next = Math.min(
        life.policy.maximum,
        life.strength + life.policy.boost,
      );
      this.database
        .prepare(
          "INSERT INTO A008_semantic_event(occurrence_ref,knowledge_id,kind,at,before_json,after_json,usage_basis) VALUES(?,?,'reinforcement',?,?,?,?)",
        )
        .run(
          occurrence,
          id,
          at,
          jsonContract(eventMeasuresSchema, { strength: life.strength, at }),
          jsonContract(eventMeasuresSchema, { strength: next, at }),
          basis,
        );
      this.database
        .prepare(
          "UPDATE A008_semantic_lifecycle SET strength=?,strength_at=?,last_reinforced_at=? WHERE knowledge_id=?",
        )
        .run(next, at, at, id);
      return true;
    });
  }
  private requireAssociation(id: number): void {
    const edge = this.database
      .prepare(
        "SELECT from_id,to_id,from_object_id,to_object_id FROM A008_semantic_association WHERE id=?",
      )
      .get(ident.parse(id)) as
      | {
          from_id: number | null;
          to_id: number | null;
          from_object_id: number | null;
          to_object_id: number | null;
        }
      | undefined;
    if (!edge) throw new Error("Unknown association");
    if (edge.from_id !== null) this.knowledge(edge.from_id);
    else this.object(edge.from_object_id!);
    if (edge.to_id !== null) this.knowledge(edge.to_id);
    else this.object(edge.to_object_id!);
  }
  mapExternal(
    externalKind: string,
    externalId: string,
    target: {
      kind:
        | "object"
        | "address"
        | "knowledge"
        | "source"
        | "association"
        | "change"
        | "event";
      id: number;
    },
  ): void {
    this.atomic(() => {
      text.parse(externalKind);
      text.parse(externalId);
      ident.parse(target.id);
      if (target.kind === "object") this.object(target.id);
      else if (target.kind === "address") this.address(target.id);
      else if (target.kind === "knowledge") this.knowledge(target.id);
      else if (target.kind === "source") this.source(target.id);
      else if (target.kind === "association") {
        this.requireAssociation(target.id);
      } else if (target.kind === "change") {
        const members = this.database
          .prepare(
            "SELECT knowledge_id FROM A008_semantic_change_member WHERE change_id=?",
          )
          .all(target.id) as { knowledge_id: number }[];
        if (!members.length) throw new Error("Unknown change");
        members.forEach((x) => this.knowledge(x.knowledge_id));
      } else {
        const event = this.database
          .prepare(
            "SELECT knowledge_id,association_id FROM A008_semantic_event WHERE id=?",
          )
          .get(target.id) as
          | { knowledge_id: number | null; association_id: number | null }
          | undefined;
        if (!event) throw new Error("Unknown event");
        if (event.knowledge_id !== null) this.knowledge(event.knowledge_id);
        else {
          this.requireAssociation(event.association_id!);
        }
      }
      const existing = this.lookupExternal(externalKind, externalId);
      if (existing) {
        if (existing.kind !== target.kind || existing.id !== target.id)
          throw new Error("External identity cannot be rebound");
        return;
      }
      this.database
        .prepare(
          `INSERT INTO A008_semantic_external_identity(partition_id,external_kind,external_id,${target.kind}_id) VALUES(?,?,?,?)`,
        )
        .run(this.partitionId, externalKind, externalId, target.id);
    });
  }
  lookupExternal(
    externalKind: string,
    externalId: string,
  ):
    | {
        kind:
          | "object"
          | "address"
          | "knowledge"
          | "source"
          | "association"
          | "change"
          | "event";
        id: number;
      }
    | undefined {
    const row = this.database
      .prepare(
        "SELECT * FROM A008_semantic_external_identity WHERE partition_id=? AND external_kind=? AND external_id=?",
      )
      .get(
        this.partitionId,
        text.parse(externalKind),
        text.parse(externalId),
      ) as Record<string, unknown> | undefined;
    if (!row) return undefined;
    for (const kind of [
      "object",
      "address",
      "knowledge",
      "source",
      "association",
      "change",
      "event",
    ] as const)
      if (typeof row[`${kind}_id`] === "number")
        return { kind, id: row[`${kind}_id`] as number };
    throw new Error("Corrupt external identity mapping");
  }
  private objectText(id: number, visited = new Set<number>()): string {
    if (visited.has(id)) throw new Error("Object ancestry cycle");
    visited.add(id);
    const o = this.object(id);
    const own = o.relative_locator ?? o.display_name;
    return o.parent_id === null
      ? own
      : `${this.objectText(o.parent_id, visited)} / ${own}`;
  }
  private baseText(id: number): string {
    const k = this.knowledge(id);
    const m = meaningSchema.parse(JSON.parse(k.meaning_json));
    const a = k.address_id === null ? null : this.address(k.address_id);
    const subject = this.objectText(a?.subject_id ?? k.subject_id!);
    const objects = (
      this.database
        .prepare(
          "SELECT object_id FROM A008_semantic_knowledge_object WHERE knowledge_id=? ORDER BY position",
        )
        .all(id) as { object_id: number }[]
    ).map((x) => this.objectText(x.object_id));
    const sourceText = () => {
      const references = this.database
        .prepare(
          "SELECT source_id FROM A008_semantic_knowledge_source WHERE knowledge_id=? ORDER BY position",
        )
        .all(id) as { source_id: number }[];
      for (const reference of references) {
        const source = this.source(reference.source_id);
        const resolved = this.options.resolveSource?.(source);
        if (resolved !== undefined) return resolved;
      }
      return "Source content unavailable";
    };
    const meaning =
      m.kind === "source"
        ? sourceText()
        : m.kind === "value"
          ? JSON.stringify(m.value)
          : m.kind === "text" || m.kind === "assertion"
            ? m.text
            : m.kind === "relationship"
              ? `${m.relation} ${objects.join(", ")}`
              : m.kind === "predicate"
                ? `${m.negated ? "not " : ""}${m.predicate}(${m.arguments.join(", ")})`
                : m.description;
    const about = aboutTimeSchema.parse(JSON.parse(k.about_time_json));
    const when =
      about.kind === "unknown"
        ? "time unknown"
        : about.kind === "point"
          ? about.value
          : `${about.from.kind === "unknown" ? "unknown" : about.from.value} – ${about.to.kind === "point" ? about.to.value : about.to.kind}`;
    return `${subject}${a ? ` — ${a.predicate}` : ""}: ${meaning} (${when}; learned ${k.known_at ?? "unknown"})`;
  }
  project(ids: readonly number[]): CanonicalProjection {
    return {
      items: [...new Set(ids)].map((id) => {
        let value = this.baseText(id);
        const disposition = this.knowledge(id).disposition;
        if (disposition === "rejected" || disposition === "retracted")
          value += ` [${disposition}]`;
        const conflicts = this.database
          .prepare(
            "SELECT c.id FROM A008_semantic_conflict c JOIN A008_semantic_conflict_member m ON m.conflict_id=c.id WHERE m.knowledge_id=? AND c.status='open'",
          )
          .all(id) as { id: number }[];
        for (const conflict of conflicts) {
          const other = this.database
            .prepare(
              "SELECT knowledge_id FROM A008_semantic_conflict_member WHERE conflict_id=? AND knowledge_id!=?",
            )
            .all(conflict.id, id) as { knowledge_id: number }[];
          value += ` [UNRESOLVED CONFLICT: ${other.map((x) => this.baseText(x.knowledge_id)).join("; ")}]`;
        }
        const changes = this.database
          .prepare(
            "SELECT c.id,c.kind,c.reason FROM A008_semantic_change c JOIN A008_semantic_change_member m ON m.change_id=c.id WHERE m.knowledge_id=? AND m.role='before' ORDER BY c.id",
          )
          .all(id) as { id: number; kind: string; reason: string }[];
        for (const change of changes) {
          const after = this.database
            .prepare(
              "SELECT knowledge_id FROM A008_semantic_change_member WHERE change_id=? AND role='after' ORDER BY position",
            )
            .all(change.id) as { knowledge_id: number }[];
          value += ` [${change.kind}: ${change.reason}; ${after.map((x) => this.baseText(x.knowledge_id)).join("; ")}]`;
        }
        return { text: value, knowledgeId: id };
      }),
    };
  }
  search(
    labels: readonly string[],
    at: string,
    options: {
      history?: boolean;
      directIds?: readonly number[];
      applicabilityScopes?: readonly string[];
    } = {},
  ): number[] {
    const selected = new Set<number>();
    for (const id of options.directIds ?? []) {
      this.knowledge(id);
      selected.add(id);
    }
    for (const label of labels) {
      const rows = this.database
        .prepare(
          `SELECT DISTINCT k.id,k.role FROM A008_semantic_classification c JOIN A008_semantic_knowledge k ON k.id=c.knowledge_id
        LEFT JOIN A008_semantic_address a ON a.id=k.address_id JOIN A008_semantic_object o ON o.id=COALESCE(k.subject_id,a.subject_id)
        WHERE o.partition_id=? AND c.value=? AND k.disposition NOT IN ('rejected','retracted')`,
        )
        .all(this.partitionId, text.parse(label)) as {
        id: number;
        role: string;
      }[];
      for (const row of rows)
        if (
          (options.history || row.role !== "history") &&
          this.lifecycle(row.id, at).active
        )
          selected.add(row.id);
    }
    // One hop from active retrieved knowledge. Dormant target admission is read-only.
    for (const id of [...selected]) {
      if (!this.lifecycle(id, at).active) continue;
      const links = this.database
        .prepare(
          "SELECT to_id,scope_json,strength,strength_at,policy_json FROM A008_semantic_association WHERE from_id=? AND to_id IS NOT NULL",
        )
        .all(id) as {
        to_id: number;
        scope_json: string;
        strength: number;
        strength_at: string;
        policy_json: string;
      }[];
      for (const edge of links) {
        const scope = scopeSchema.parse(JSON.parse(edge.scope_json));
        if (
          scope.length &&
          !scope.some((x) => options.applicabilityScopes?.includes(x))
        )
          continue;
        const policy = lifecyclePolicySchema.parse(
          JSON.parse(edge.policy_json),
        );
        const strength =
          edge.strength *
          Math.exp(
            -policy.decayLambda *
              Math.max(
                0,
                (Date.parse(at) - Date.parse(edge.strength_at)) / 1000,
              ),
          );
        if (strength < policy.threshold) continue;
        const k = this.knowledge(edge.to_id);
        if (options.history || k.role !== "history") selected.add(k.id);
      }
    }
    return [...selected];
  }
  associate(
    from: number | { objectId: number },
    to: number | { objectId: number },
    relation: string,
    scope: readonly string[],
    policy: LifecyclePolicy,
    at: string,
  ): number {
    if (typeof from === "number") this.knowledge(from);
    else this.object(from.objectId);
    if (typeof to === "number") this.knowledge(to);
    else this.object(to.objectId);
    time.parse(at);
    return Number(
      this.database
        .prepare(
          "INSERT INTO A008_semantic_association(from_id,to_id,from_object_id,to_object_id,relation,scope_json,strength,strength_at,policy_json,attraction_at) VALUES(?,?,?,?,?,?,1,?,?,?)",
        )
        .run(
          typeof from === "number" ? from : null,
          typeof to === "number" ? to : null,
          typeof from === "number" ? null : from.objectId,
          typeof to === "number" ? null : to.objectId,
          text.parse(relation),
          jsonContract(scopeSchema, [...scope].sort()),
          at,
          jsonContract(lifecyclePolicySchema, policy),
          at,
        ).lastInsertRowid,
    );
  }
}
