// Synthetic source-version compatibility check; never opens a user database.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import {
  createSqliteKnowledgeContext,
  sqliteKnowledgeTestProjectId,
} from "../dist/src/memory/knowledge/sqlite-context.js";
import { captureSnapshot } from "../dist/src/memory/knowledge/knowledge-transaction.js";

const [baselineRoot, output] = process.argv.slice(2);
if (!baselineRoot || !output)
  throw Error("Provide baseline checkout and report path");
const baseline = await import(
  pathToFileURL(
    path.resolve(baselineRoot, "dist/src/memory/knowledge/sqlite-context.js"),
  )
);
const baselineTransactions = await import(
  pathToFileURL(
    path.resolve(
      baselineRoot,
      "dist/src/memory/knowledge/knowledge-transaction.js",
    ),
  )
);
const directory = fs.mkdtempSync(
  path.join(os.tmpdir(), "a008-source-rollback-"),
);
const filename = path.join(directory, "fixture.sqlite");
const options = {
  filename,
  projectId: sqliteKnowledgeTestProjectId(),
  migrateV0: false,
  clock: () => "2026-01-01T00:00:00.000Z",
};
const update = (context, name, sequence) => {
  const at = `2026-01-${String(sequence).padStart(2, "0")}T00:00:00.000Z`;
  const slot = { kind: "attribute", entity: "fixture", name };
  const proposal = {
    id: `claim-${sequence}`,
    slot,
    value: sequence,
    label: String(sequence),
    aboutInterval: { from: at, to: null },
    status: "accepted",
    attributedTo: "fixture",
    causedBy: "source",
    kind: "assertion",
  };
  context.state.recordClaim(proposal);
  context.state.applyAtomicUpdate(
    {
      outcome: "change",
      slot,
      cardinality: "single",
      proposal,
      from: null,
      to: sequence,
      at,
      competingClaimIds: [],
      targetInterval: null,
      reason: "fixture",
    },
    "fixture",
  );
};
let current, old;
try {
  current = createSqliteKnowledgeContext(options);
  for (const [index, slot] of ["a", "b", "b", "a", "b", "a"].entries())
    update(current.context, slot, index + 1);
  current.reload();
  old = baseline.createSqliteKnowledgeContext(options);
  assert.deepEqual(
    baselineTransactions.captureSnapshot(old.context),
    captureSnapshot(current.context),
  );
  old.close();
  old = undefined;
  // Explicit bulk checkpoint restores canonical grouped physical positions
  // before switching to an older writer that assumes canonical sequence rows.
  current.persist();
  current.close();
  current = undefined;
  old = baseline.createSqliteKnowledgeContext(options);
  update(old.context, "a", 7);
  const before = baselineTransactions.captureSnapshot(old.context);
  old.reload();
  assert.deepEqual(baselineTransactions.captureSnapshot(old.context), before);
  old.close();
  old = undefined;
  current = createSqliteKnowledgeContext(options);
  assert.deepEqual(captureSnapshot(current.context), before);
  update(current.context, "b", 8);
  current.persist();
  const expected = captureSnapshot(current.context);
  current.close();
  current = undefined;
  old = baseline.createSqliteKnowledgeContext(options);
  assert.deepEqual(baselineTransactions.captureSnapshot(old.context), expected);
  const report = {
    baselineCommit: execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: baselineRoot,
      encoding: "utf8",
    }).trim(),
    baselineKnowledgeSourceEquivalentTo:
      "881c788 (git diff a417712 881c788 -- src/memory/knowledge is empty)",
    schemaVersion: old.store.schemaVersion,
    directBaselineContextRead: "passed",
    explicitPersistBeforeOlderWriter: "passed",
    baselineWritesAndCandidateReopen: "passed",
    candidateWritesAndBaselineReopen: "passed",
    transitionOrder: expected.state.transitions.map((item) => item.id),
    productionDatabasesTouched: 0,
  };
  fs.writeFileSync(output, JSON.stringify(report, null, 2) + "\n");
  process.stdout.write(JSON.stringify(report) + "\n");
} finally {
  current?.close();
  old?.close();
  fs.rmSync(directory, { recursive: true, force: true });
}
