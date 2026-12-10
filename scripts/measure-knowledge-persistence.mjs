// Synthetic local measurement only; never opens a user database or provider.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { performance, monitorEventLoopDelay } from "node:perf_hooks";
import Database from "better-sqlite3";
import {
  createSqliteKnowledgeContext,
  sqliteKnowledgeTestProjectId,
} from "../dist/src/memory/knowledge/sqlite-context.js";
import { EvidenceLifecycleStore } from "../dist/src/memory/knowledge/lifecycle.js";
import { captureSnapshot } from "../dist/src/memory/knowledge/knowledge-transaction.js";

const output = process.argv[2];
if (!output) throw Error("Provide a synthetic report output path");
const sizes = process.argv.slice(3).map(Number);
const results = [];
for (const n of sizes.length ? sizes : [100, 1000, 10000, 100000]) {
  if (!Number.isSafeInteger(n) || n < 1 || n > 100000)
    throw Error("Invalid fixture size");
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "a008-persistence-"));
  const filename = path.join(directory, "fixture.sqlite");
  let tracing = false,
    sqlStatements = 0;
  const database = new Database(filename, {
    verbose: () => {
      if (tracing) sqlStatements++;
    },
  });
  const handle = createSqliteKnowledgeContext({
    filename,
    database,
    projectId: sqliteKnowledgeTestProjectId(),
    migrateV0: false,
    clock: () => "2026-01-01T00:00:00.000Z",
  });
  try {
    const seed = captureSnapshot(handle.context);
    const lifecycle = new EvidenceLifecycleStore(
      () => "2026-01-01T00:00:00.000Z",
    );
    const claims = [];
    for (let i = 0; i < n; i++) {
      const id = `claim-${String(i).padStart(6, "0")}`;
      claims.push({
        id,
        label: `Synthetic fact ${i}`,
        proposition: {
          kind: "predicate",
          name: "synthetic_fact",
          arguments: [String(i)],
        },
        certainty: "certain",
        attributedTo: "synthetic fixture",
        derivedFrom: { kind: "artifact", id: "synthetic" },
        aboutInterval: { from: "2026-01-01T00:00:00.000Z", to: null },
        status: "asserted",
      });
      lifecycle.attach({
        evidenceId: id,
        evidenceKind: "claim",
        severity: "minor",
        at: "2026-01-01T00:00:00.000Z",
      });
    }
    handle.store.replaceNamespace({
      ...seed,
      claims,
      lifecycle: lifecycle.snapshot(),
      lifecycleNextTransition: lifecycle.transitionSequence(),
    });
    handle.reload();
    database.pragma("wal_checkpoint(TRUNCATE)");
    const dbBytes = fs.statSync(filename).size;
    const indexes = database
      .prepare(
        "SELECT coalesce(sum(pgsize),0) AS bytes FROM dbstat WHERE name IN (SELECT name FROM sqlite_master WHERE type='index')",
      )
      .get().bytes;
    let serializedBytes = 0,
      serializations = 0;
    const stringify = JSON.stringify;
    const delay = monitorEventLoopDelay({ resolution: 1 });
    delay.enable();
    await new Promise((resolve) => setTimeout(resolve, 5));
    JSON.stringify = function (...args) {
      const result = Reflect.apply(stringify, JSON, args);
      if (typeof result === "string") {
        serializations++;
        serializedBytes += Buffer.byteLength(result);
      }
      return result;
    };
    tracing = true;
    const started = performance.now();
    let changed;
    try {
      changed = handle.context.lifecycle.reinforceOccurrence({
        occurrenceId: "distinct-occurrence",
        evidenceId: "claim-000000",
        at: "2026-01-02T00:00:00.000Z",
      });
    } finally {
      tracing = false;
      JSON.stringify = stringify;
    }
    const elapsedMs = performance.now() - started;
    await new Promise((resolve) => setTimeout(resolve, 5));
    delay.disable();
    const result = {
      claims: n,
      operation: "one reinforcement occurrence",
      changed,
      sqlStatements,
      serializations,
      serializedBytes,
      elapsedMs,
      eventLoopDelayMaxMs: delay.max / 1e6,
      databaseBytes: dbBytes,
      indexBytes: indexes,
      walBytes: fs.statSync(filename + "-wal").size,
      providerRequests: 0,
    };
    results.push(result);
    fs.writeFileSync(
      output,
      JSON.stringify(
        {
          origin: "synthetic SQLite fixture, same fixed clock and occurrence",
          node: process.version,
          results,
        },
        null,
        2,
      ) + "\n",
    );
    process.stdout.write(JSON.stringify(result) + "\n");
  } finally {
    handle.close();
    database.close();
    fs.rmSync(directory, { recursive: true, force: true });
  }
}
