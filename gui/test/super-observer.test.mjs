import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

// Test the exact script shipped in the single-file viewer, without a DOM.
const html = readFileSync(
  new URL("../public/super-observer.html", import.meta.url),
  "utf8",
);
const core = html.split("<script>")[1].split("let generation = 0")[0];
const { group, indexFile } = runInNewContext(
  core + "\nconst generation=1; ({group,indexFile})",
  {
    TextDecoder,
    TextEncoder,
    document: { getElementById: () => ({}) },
  },
);
const event = (phase, extras = {}) =>
  JSON.stringify({
    phase,
    ts: "2026-12-13T04:05:06Z",
    traceId: "one",
    ...extras,
  });

test("Super Observer indexes split UTF-8 lines, ignores invalid data and retries only the unfinished tail", async () => {
  const first = event("turn_start", { summary: "memory-aware turn" });
  const request = event("chat_request", {
    payload: [
      {
        role: "user",
        content: JSON.stringify({
          message: "Ångström",
          workingState: {
            revision: 7,
            format: "sdea_v1",
            candidateNotes: [],
            executionHistory: [{}, {}],
            evidence: [],
          },
        }),
      },
    ],
  });
  const content = new Blob([
    "\ufeff",
    first,
    "\r\n",
    event("commit", { payload: "ü".repeat(1500000) }),
    "\ninvalid\n",
    request,
  ]);
  const split = (await content.text()).indexOf("Ångström");
  assert.ok(split > 0);
  const index = await indexFile(
    content.slice(
      0,
      content.size -
        new Blob([request.slice(request.indexOf("Ångström"))]).size +
        1,
    ),
    null,
    1,
  );
  assert.equal(index.invalid, 2);
  const next = await indexFile(content, index, 1);
  assert.equal(next.events.length, 3);
  assert.equal(next.invalid, 1);
  const r = group(next.events)[0];
  assert.equal(r.revisions[0].sizes.priorResults, 2);
  assert.equal(r.revisions[0].subject, "Ångström");
  assert.equal(
    await content.slice(r.revisions[0].start, r.revisions[0].end).text(),
    request,
  );
  assert.equal(JSON.stringify(next.events).includes("üüüü"), false);
});

test("Super Observer matches interleaved turns and delayed HTTP responses, safe sizes and streaming usage", async () => {
  const events = [
    event("turn_start"),
    event("chat_request", { sizes: { sdeaRevision: 4, taskNotes: 2 } }),
    event("provider_http_request", { httpCallId: "a" }),
    event("turn_start", { traceId: "two" }),
    event("analyze_request", { traceId: "two", operation: "sdea_observation" }),
    event("provider_http_request", { traceId: "two", httpCallId: "b" }),
    event("provider_http_response", {
      traceId: "two",
      httpCallId: "b",
      status: "error",
    }),
    event("provider_http_response", {
      httpCallId: "a",
      payload: {
        body: 'data: {"usage":{"prompt_tokens":12,"completion_tokens":9}}\ndata: [DONE]',
      },
    }),
  ];
  const [a, b] = group(
    (await indexFile(new Blob([events.join("\n")]), null, 1)).events,
  );
  assert.equal(a.calls[0].res.input, 12);
  assert.equal(a.calls[0].res.output, 9);
  assert.equal(a.revisions[0].sizes.taskNotes, 2);
  assert.equal(b.calls[0].kind, "Observation");
  assert.equal(b.calls[0].res.issue, true);
});
