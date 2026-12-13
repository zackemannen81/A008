import type { Observation } from "./sdea-results.js";

export interface Progress {
  unchangedRounds: number;
  repeated: number;
  occurrences: number[];
  fresh: number;
  invalidated: number;
  reasons: string[];
  historicalNotes: string[];
  consumed: boolean;
  guidance: string;
  check?: { detail: string; count: number };
}

type Seen = { count: number; firstIntent: string; latest: Observation };

// A plan is computed against the last committed revision. Apply only after
// SQLite accepts the new HEAD. Recovery rebuilds this index from originals.
export class EvidenceIndex {
  readonly historical = new Set<string>();
  readonly repetitions = new Map<string, Seen>();
  private versions = new Map<string, string>();
  private current = new Map<string, Seen>();

  known() {
    return new Set(this.current.keys());
  }

  plan(records: ReadonlyMap<string, Observation>, incoming: Observation[]) {
    const versions = new Map(this.versions);
    const current = new Map(this.current);
    const invalidated = new Set<string>();
    const reasons = new Set<string>();
    const seen = new Map<string, Seen>();
    const preceding: Observation[] = [];
    for (const o of incoming) {
      const key = o.resource;
      const changed = !!(
        key &&
        o.version &&
        versions.has(key) &&
        versions.get(key) !== o.version
      );
      if (o.mutation || changed) {
        const global = o.mutation === "*";
        reasons.add(
          global
            ? "possible unscoped write"
            : changed
              ? "source version changed"
              : "targeted write",
        );
        const invalidate = (prior: Observation) => {
          if (this.historical.has(prior.id)) return;
          if (
            global ||
            prior.resource === key ||
            prior.tool === "git" ||
            prior.tool === "exec_command"
          ) {
            invalidated.add(prior.id);
            current.delete(prior.fingerprint);
          }
        };
        records.forEach(invalidate);
        preceding.forEach(invalidate);
        if (global) versions.clear();
        else if (key) versions.delete(key);
      }
      if (key && o.version) versions.set(key, o.version);
      preceding.push(o);
      if (!o.reusable) continue;
      const prior = current.get(o.fingerprint);
      if (prior?.latest.interpretation && !o.interpretation)
        o.interpretation = prior.latest.interpretation;
      const item = {
        count: (prior?.count ?? 0) + 1,
        firstIntent: prior?.firstIntent ?? o.intent,
        latest: o,
      };
      current.set(o.fingerprint, item);
      seen.set(o.id, item);
    }
    // Only a new physical file read with the exact same version and
    // returned page can corroborate an expired source. Never a journal read.
    const rechecked = new Map<string, string>();
    for (const o of incoming) {
      if (
        o.tool === "read_file" &&
        o.version &&
        o.resource &&
        o.status === "completed" &&
        !invalidated.has(o.id)
      )
        rechecked.set(o.fingerprint, o.id);
    }
    const repeated = [...seen.values()].filter((item) => item.count > 1).length;
    return {
      repeated,
      occurrences: incoming.map((o) => seen.get(o.id)?.count ?? 1),
      invalidated,
      rechecked,
      reasons: [...reasons],
      commit: () => {
        this.versions = versions;
        this.current = current;
        for (const [id, item] of seen) this.repetitions.set(id, item);
        for (const id of invalidated) this.historical.add(id);
      },
    };
  }
}

// A diagnostic can recur even when unrelated output, labels and the
// surrounding commands differ. Keep those observations distinct.
export function checkProgress(
  previous: Progress | undefined,
  incoming: Observation[],
) {
  let check = previous?.check;
  for (const o of incoming) {
    if (o.mutation) check = undefined;
    if (o.diagnostic) {
      const cause = o.diagnostic.split(" · ").at(-1) ?? o.diagnostic;
      const detail = /^exit[:=]/i.test(cause)
        ? o.action + " · " + cause
        : cause;
      const count = check?.detail === detail ? check.count + 1 : 1;
      check = { detail, count };
    } else if (
      o.status === "completed" &&
      (o.tool === "exec_command" || o.tool === "git") &&
      /(?:\bapply\b.*--check|\b\w+_EXIT\s*=\s*0\b)/i.test(
        o.action + " " + o.body,
      )
    )
      check = undefined;
  }
  return check;
}

export function progressGuidance(unchanged: number, failure?: string) {
  const advice =
    unchanged >= 5
      ? "Stop repeating inspections. Take a different authorized step or report the concrete blocker and what is needed."
      : unchanged >= 2
        ? "No new evidence. Use the existing results. Change approach or explain what is blocking progress."
        : "Continue from the observed outcomes. Address unresolved work and answer when the task is satisfied.";
  return failure ? "Check failed: " + failure + ". " + advice : advice;
}
