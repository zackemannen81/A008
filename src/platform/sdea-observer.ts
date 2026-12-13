import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import Database from "better-sqlite3";
import { digest, type Head, type Retrieval } from "../core/sdea-store.js";
import { alias, observations, projectOutcome } from "../core/sdea-results.js";
import type { RunToolInteraction } from "../core/chat-continuation.js";
import type { ObserverSnapshot } from "../../packages/protocol/src/index.js";

export function projectWorkingPath(platform: string, project: string) {
  return (
    platform +
    "." +
    createHash("sha256").update(project).digest("hex").slice(0, 24) +
    ".sdea.sqlite"
  );
}

const clip = (text: string, n = 1600) =>
  text.length > n ? text.slice(0, n) + "…" : text;
const empty = { state: "empty" } as const;

// A separate read-only connection must never initialize, resume or repair a task.
export function inspectWorkingMemory(
  platform: string,
  project: string,
  conversation: string,
  options: { task?: string; revision?: number; known?: string } = {},
): ObserverSnapshot | typeof empty | { state: "unchanged" } {
  const path = projectWorkingPath(platform, project);
  if (!existsSync(path)) return empty;
  const db = new Database(path, {
    readonly: true,
    fileMustExist: true,
    timeout: 80,
  });
  try {
    if (db.pragma("application_id", { simple: true }) !== 0x53444541)
      throw Error("Unexpected working database");
    return db.transaction((): ReturnType<typeof inspectWorkingMemory> => {
      const task = db
        .prepare(
          `SELECT run,revision,status FROM task
        WHERE json_extract(task_key,'$[0]')=? AND json_extract(task_key,'$[1]')=?
        AND json_extract(base,'$.projectId')=? AND json_extract(base,'$.conversationId')=?
        AND (? IS NULL OR run=?) ORDER BY rowid DESC LIMIT 1`,
        )
        .get(
          project,
          conversation,
          project,
          conversation,
          options.task ?? null,
          options.task ?? null,
        ) as { run: string; revision: number; status: string } | undefined;
      if (!task) return empty;
      const { run, revision: latest, status } = task;
      const revision = options.revision ?? latest;
      if (revision > latest || revision < 1) return empty;
      const pending = db
        .prepare("SELECT count(*) FROM effect WHERE run=? AND result IS NULL")
        .pluck()
        .get(run) as number;
      const rejections = db
        .prepare("SELECT count(*) FROM rejection WHERE run=? AND seq<=?")
        .pluck()
        .get(run, revision) as number;
      const version = digest([task, revision, pending, rejections]);
      if (options.known === version) return { state: "unchanged" };
      // Avoid loading an entire tool journal (or a single huge native group).
      const row = db
        .prepare(
          `SELECT head,checksum,retrieval,
         CASE WHEN length(CAST(evidence AS BLOB))<=2097152 THEN evidence END AS evidence,
         evidence IS NOT NULL AS hasEvidence FROM revision WHERE run=? AND seq=?`,
        )
        .get(run, revision) as {
        head: string;
        checksum: string;
        retrieval: string | null;
        evidence: string | null;
        hasEvidence: number;
      };
      let limited = !!row.hasEvidence && !row.evidence;
      if (
        !limited &&
        digest([run, revision, row.head, row.evidence, row.retrieval]) !==
          row.checksum
      )
        throw Error("Invalid SDEA snapshot");
      const head = JSON.parse(row.head) as Head;
      if (head.snapshot.entityId !== run || head.snapshot.revision !== revision)
        throw Error("Invalid SDEA binding");
      const { notes, operations, nextAction } = head.snapshot.value;
      const latestRead = db
        .prepare(
          "SELECT seq,retrieval FROM revision WHERE run=? AND seq<=? AND retrieval IS NOT NULL ORDER BY seq DESC LIMIT 1",
        )
        .get(run, revision) as { seq: number; retrieval: string };
      const items = (JSON.parse(latestRead.retrieval) as Retrieval).memory
        .projection.projection.items;
      const round = row.evidence
        ? (JSON.parse(row.evidence) as RunToolInteraction)
        : undefined;
      const results = round ? observations(round, head.intent) : [];
      const progress = head.progress;
      const historical = new Set(progress?.historicalNotes);
      limited ||=
        results.length > 32 || notes.length > 100 || items.length > 60;
      return {
        state: "snapshot",
        version,
        task: run,
        project,
        conversation,
        revision,
        latest,
        status,
        intent: clip(head.intent, 4000),
        nextAction: clip(progress?.guidance ?? nextAction),
        ...(progress
          ? {
              progress: {
                fresh: progress.fresh,
                repeated: progress.repeated,
                unchangedRounds: progress.unchangedRounds,
                invalidated: progress.invalidated,
                reasons: progress.reasons,
                consumed: progress.consumed,
                ...(progress.check ? { check: progress.check } : {}),
                ...(round?.extraction
                  ? {
                      extraction: round.extraction.status,
                      rejected: [...new Set(round.extraction.rejected)],
                    }
                  : {}),
              },
            }
          : {}),
        operations: operations.map(({ id, status }) => ({ id, status })),
        pending,
        rejections,
        limited,
        active: head.active.length,
        rounds: [
          ...new Set(
            head.active
              .slice(-100)
              .map((s) => Number(alias(s).slice(6).split(".")[0])),
          ),
        ],
        noteCount: notes.length,
        notes: notes.slice(0, 100).map((n) => ({
          key: n.key,
          ...(progress ? { historical: historical.has(n.key) } : {}),
          kind: n.kind,
          text: clip(n.text),
          sources: n.sourceRefs.map(alias),
          scope: head.reusable.includes(n.key) ? "project" : "task",
        })),
        recallRevision: latestRead.seq,
        recallCount: items.length,
        recalled: items.slice(0, 60).map((i) => ({
          key: i.id,
          uses: [
            ...new Set(
              head.usage?.entries
                .filter(
                  (e) =>
                    e.knowledgeId === i.id && e.evidenceId === i.evidenceId,
                )
                .map((e) => e.use),
            ),
          ],
          kind: i.kind,
          text: clip(i.proposition),
          scope: clip(i.scope.join(", "), 180),
          sources: [...(i.domains ?? []), ...i.tags]
            .slice(0, 12)
            .map((s) => clip(s, 80)),
        })),
        outcomes: results.slice(0, 32).map((o, index) => {
          const { interpretation, ...source } = o;
          const p = projectOutcome(source, false);
          return {
            source: p.source,
            ...(progress?.occurrences?.[index]
              ? { occurrences: progress.occurrences[index] }
              : {}),
            ...(p.receiptStatus ? { receiptStatus: p.receiptStatus } : {}),
            action: clip(p.action, 300),
            status: o.pending ? "pending" : p.status,
            ...(interpretation ? { interpretation } : {}),
            intent: clip(p.intent, 400),
            expectedOutcome: clip(p.expectedOutcome, 400),
            actualOutcome: clip(
              p.checkFailure?.includes(" · ")
                ? p.checkFailure
                : p.actualOutcome,
              600,
            ),
          };
        }),
      };
    })();
  } finally {
    db.close();
  }
}
