import Database from "better-sqlite3";
import { createHash } from "node:crypto";
import type { OperationalSnapshot } from "./operational-state.js";
import type { RunToolInteraction } from "./chat-continuation.js";
import type { ChatToolCall, ChatUsage, ChatTextMessage } from "./types.js";
import type { MemoryUsageSnapshot } from "./memory-usage.js";
import type { ContextKnowledgeItem } from "../memory/types.js";
import type { HybridMemoryReadResult } from "../memory/retrieval-types.js";

export const sdeaPath = (memoryPath: string) =>
  memoryPath === ":memory:" ? memoryPath : memoryPath + ".sdea.sqlite";
export const digest = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");

export interface Base {
  projectId: string;
  conversationId: string;
  taskId: string;
  message: string;
  dialogue: readonly ChatTextMessage[];
  scopes: readonly string[];
  authority: string;
}
export interface Head {
  progress?: import("./sdea-progress.js").Progress;
  snapshot: OperationalSnapshot;
  intent: string;
  // References point to immutable round evidence, never to a prior request.
  active: string[];
  // One decision only. Exact bytes remain in the original result.
  excerpts?: {id:string;start:number;length:number}[];
  reusable: string[];
  usage?: MemoryUsageSnapshot;
}
export interface Retrieval {
  intent: string;
  memory: HybridMemoryReadResult;
}

/** Independent task database. No semantic tables or changes to the platform schema. */
export class SdeaStore {
  readonly db: Database.Database;
  constructor(path: string) {
    const db = (this.db = new Database(path));
    try {
      db.pragma("foreign_keys = ON");
      db.transaction(() => {
        if (
          db.prepare("SELECT 1 FROM sqlite_master WHERE type='table'").get() &&
          db.pragma("application_id", { simple: true }) !== 0x53444541
        )
          throw Error("Expected a dedicated SDEA database");
        db.exec(`
          PRAGMA application_id = 0x53444541;
          CREATE TABLE IF NOT EXISTS task(
            run TEXT PRIMARY KEY, base TEXT NOT NULL, revision INTEGER NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('running','pending','committing','committed','blocked')),
            answer TEXT, transport TEXT, task_key TEXT NOT NULL UNIQUE
          );
          CREATE TABLE IF NOT EXISTS revision(
            run TEXT REFERENCES task, seq INTEGER, head TEXT NOT NULL, evidence TEXT,
            retrieval TEXT, checksum TEXT NOT NULL, PRIMARY KEY(run,seq)
          );
          CREATE TABLE IF NOT EXISTS effect(
            run TEXT REFERENCES task, call TEXT, seq INTEGER NOT NULL, request TEXT NOT NULL,
            result TEXT, PRIMARY KEY(run,call)
          );
          CREATE TABLE IF NOT EXISTS rejection(
            run TEXT REFERENCES task, seq INTEGER, proposal TEXT NOT NULL, reason TEXT NOT NULL
          );
          CREATE TABLE IF NOT EXISTS request_metric(
            run TEXT REFERENCES task, seq INTEGER, bytes INTEGER, elapsed_ms INTEGER, usage TEXT
          );
        `);
      }).immediate();
    } catch (e) {
      db.close();
      throw e;
    }
  }
  close() {
    this.db.close();
  }
  start(base: Base, head: Head, memory: HybridMemoryReadResult) {
    const run = head.snapshot.entityId;
    this.db
      .transaction(() => {
        this.db
          .prepare(
            "INSERT INTO task(run,base,revision,status,task_key) VALUES(?,?,1,'running',?)",
          )
          .run(
            run,
            JSON.stringify(base),
            JSON.stringify([base.projectId, base.conversationId, base.taskId]),
          );
        this.write(head, null, { intent: head.intent, memory });
      })
      .immediate();
  }
  private write(
    head: Head,
    evidence: RunToolInteraction | null,
    retrieval?: Retrieval,
  ) {
    const parts = [
      head.snapshot.entityId,
      head.snapshot.revision,
      JSON.stringify(head),
      evidence ? JSON.stringify(evidence) : null,
      retrieval ? JSON.stringify(retrieval) : null,
    ];
    this.db
      .prepare("INSERT INTO revision VALUES(?,?,?,?,?,?)")
      .run(...parts, digest(parts));
  }
  // The host fence must also succeed. Never infer eligibility from this database alone.
  restore(run: string, base: Base, expected: OperationalSnapshot) {
    const row = this.db.prepare("SELECT * FROM task WHERE run=?").get(run) as
      { base: string; revision: number; status: string } | undefined;
    if (!row)
      throw Error("SDEA checkpoint mismatch: working database has no such run");
    const original = JSON.parse(row.base) as Base;
    for (const key of Object.keys(base) as (keyof Base)[]) {
      if (digest(original[key]) !== digest(base[key]))
        throw Error("SDEA checkpoint mismatch: " + key);
    }
    if (
      row.status !== "running" ||
      row.revision !== expected.revision ||
      this.db
        .prepare(
          "SELECT 1 FROM effect WHERE run=? AND (result IS NULL OR seq>?)",
        )
        .get(run, row.revision)
    )
      throw Error("SDEA checkpoint mismatch or unreconciled effect");
    const rows = this.db
      .prepare("SELECT * FROM revision WHERE run=? ORDER BY seq")
      .all(run) as {
      seq: number;
      head: string;
      evidence: string | null;
      retrieval: string | null;
      checksum: string;
    }[];
    const rounds: RunToolInteraction[] = [];
    const retrievals: Retrieval[] = [];
    let head: Head | undefined;
    for (const [index, entry] of rows.entries()) {
      if (
        entry.seq !== index + 1 ||
        digest([
          run,
          entry.seq,
          entry.head,
          entry.evidence,
          entry.retrieval,
        ]) !== entry.checksum
      )
        throw Error("SDEA evidence integrity failure");
      if (entry.retrieval) retrievals.push(JSON.parse(entry.retrieval));
      if (entry.evidence) rounds.push(JSON.parse(entry.evidence));
      head = JSON.parse(entry.head);
    }
    if (
      !head ||
      rounds.length !== row.revision - 1 ||
      digest(head.snapshot) !== digest(expected) ||
      !retrievals.length
    )
      throw Error("Missing SDEA revision or evidence");
    return { head, rounds, retrievals };
  }
  rejection(head: Head, call: ChatToolCall, reason: string) {
    this.db
      .prepare("INSERT INTO rejection VALUES(?,?,?,?)")
      .run(
        head.snapshot.entityId,
        head.snapshot.revision,
        JSON.stringify(call),
        reason,
      );
  }
  // Native continuation stays outside semantic evidence, expires at the next boundary.
  transport(head: Head): readonly Record<string, unknown>[] | undefined {
    const { entityId: run, revision } = head.snapshot;
    const value = this.db
      .prepare("SELECT transport FROM task WHERE run=? AND revision=?")
      .pluck()
      .get(run, revision);
    if (!value) return undefined;
    const { items, checksum } = JSON.parse(String(value));
    if (!Array.isArray(items) || digest([run, revision, items]) !== checksum)
      throw Error("Invalid SDEA transport binding");
    return items;
  }
  dispatch(head: Head, call: ChatToolCall) {
    const { entityId: run, revision } = head.snapshot;
    const result = this.db
      .prepare(
        `INSERT INTO effect(run,call,seq,request)
      SELECT run,?,?,? FROM task WHERE run=? AND revision=? AND status='running'`,
      )
      .run(call.id, revision + 1, JSON.stringify(call), run, revision);
    if (!result.changes) throw Error("Stale SDEA effect");
  }
  receipt(run: string, id: string, result: string) {
    if (
      !this.db
        .prepare(
          "UPDATE effect SET result=? WHERE run=? AND call=? AND result IS NULL",
        )
        .run(result, run, id).changes
    )
      throw Error("Unbound or duplicate SDEA receipt");
  }
  advance(
    head: Head,
    round: RunToolInteraction,
    retrieval?: Retrieval,
    items?: readonly Record<string, unknown>[],
  ) {
    const { entityId: run, revision } = head.snapshot;
    this.db
      .transaction(() => {
        if (
          round.id !== run + ":" + (revision - 1) ||
          !this.db
            .prepare(
              `UPDATE task SET revision=?,transport=? WHERE run=? AND revision=? AND status='running'
        AND NOT EXISTS (SELECT 1 FROM effect WHERE run=? AND result IS NULL)`,
            )
            .run(
              revision,
              items?.length
                ? JSON.stringify({
                    items,
                    checksum: digest([run, revision, items]),
                  })
                : null,
              run,
              revision - 1,
              run,
            ).changes
        )
          throw Error("Stale SDEA revision or unknown delivery");
        this.write(head, round, retrieval);
        // The exact result is now owned by this revision. Retain the dispatch
        // request (including any effective edit hash) and its receipt binding.
        this.db
          .prepare("UPDATE effect SET result='recorded' WHERE run=? AND seq=?")
          .run(run, revision);
      })
      .immediate();
  }
  measure(head: Head, bytes: number, elapsed: number, usage?: ChatUsage) {
    this.db
      .prepare("INSERT INTO request_metric VALUES(?,?,?,?,?)")
      .run(
        head.snapshot.entityId,
        head.snapshot.revision,
        bytes,
        elapsed,
        usage ? JSON.stringify(usage) : null,
      );
  }
  finish(
    head: Head,
    answer: string,
    blocked: boolean,
    items: readonly ContextKnowledgeItem[],
    findings: string[],
  ) {
    const { entityId: run, revision } = head.snapshot;
    if (
      !this.db
        .prepare(
          `UPDATE task SET status=?,answer=?,transport=NULL WHERE run=? AND revision=? AND status='running'
        AND NOT EXISTS (SELECT 1 FROM effect WHERE run=? AND (result IS NULL OR seq>?))`,
        )
        .run(
          blocked ? "blocked" : "pending",
          JSON.stringify({
            answer,
            usage: head.usage,
            findings,
            bindings: items.map((item) => digest(item)),
          }),
          run,
          revision,
          run,
          revision,
        ).changes
    )
      throw Error("Cannot finish stale SDEA task or unresolved effect");
  }
  pending(project: string, conversation: string, task: string) {
    const row = this.db
      .prepare(
        "SELECT run,base,answer FROM task WHERE task_key=? AND status='pending'",
      )
      .get(JSON.stringify([project, conversation, task])) as
      { run: string; base: string; answer: string } | undefined;
    if (!row) throw Error("No retryable SDEA close for this task");
    const base = JSON.parse(row.base) as Base;
    const final = JSON.parse(row.answer) as {
      answer: string;
      usage: MemoryUsageSnapshot;
      findings: string[];
      bindings: string[];
    };
    if (
      base.projectId !== project ||
      base.conversationId !== conversation ||
      base.taskId !== task ||
      final.usage.turnKey !== [project, conversation, task].join(":")
    )
      throw Error("Invalid SDEA close binding");
    const found = new Map<string, ContextKnowledgeItem>();
    const rows = this.db
      .prepare("SELECT * FROM revision WHERE run=? AND retrieval IS NOT NULL")
      .all(row.run) as {
      seq: number;
      head: string;
      evidence: string | null;
      retrieval: string;
      checksum: string;
    }[];
    for (const entry of rows) {
      if (
        digest([
          row.run,
          entry.seq,
          entry.head,
          entry.evidence,
          entry.retrieval,
        ]) !== entry.checksum
      )
        throw Error("SDEA retrieval integrity failure");
      const source = JSON.parse(entry.retrieval) as Retrieval;
      for (const item of source.memory.projection.projection.items)
        found.set(digest(item), item);
    }
    const items = final.bindings.map((key) => {
      const item = found.get(key);
      if (!item) throw Error("Missing SDEA close evidence");
      return item;
    });
    return {
      run: row.run,
      message: base.message,
      answer: final.answer,
      workingFindings: final.findings,
      retrievedContext: items,
      runtimeUsage: final.usage,
      applicabilityScopes: base.scopes,
    };
  }
  claim(run: string) {
    if (
      !this.db
        .prepare(
          "UPDATE task SET status='committing' WHERE run=? AND status='pending'",
        )
        .run(run).changes
    )
      throw Error("SDEA memory close already claimed or blocked");
  }
  settle(run: string, success: boolean) {
    if (
      !this.db
        .prepare("UPDATE task SET status=? WHERE run=? AND status='committing'")
        .run(success ? "committed" : "pending", run).changes
    )
      throw Error("Missing SDEA memory close");
  }
}
