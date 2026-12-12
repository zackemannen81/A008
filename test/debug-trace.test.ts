import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  createDebugTracer,
  sdeaProjectionSizes,
  redactHeaders,
  redactSecrets,
  tracedFetch,
  tracedChatTransport,
} from "../src/runtime/debug-trace.js";
import { isolatedMemoryEnv, uniqueTraceFile } from "./helpers.js";

test("debug tracing preserves exact selected-route request measurement without dispatch", () => {
  const tracer = createDebugTracer({ mode: "safe", surface: "test" });
  const wrapped = tracedChatTransport({ measureRequest: () => ({ routeId: "selected", serializedBytes: 123 }), async complete() { throw new Error("measurement must not dispatch"); } }, tracer, "test");
  assert.deepEqual(wrapped.measureRequest?.({ model: "fixture", messages: [] }), { routeId: "selected", serializedBytes: 123 });
});

test("redaction removes secrets from headers and payloads", () => {
  const headers = redactHeaders({
    authorization: "Bearer super-secret-key",
    "content-type": "application/json",
    "x-api-key": "another-secret",
  });
  assert.equal(headers.authorization, "[redacted]");
  assert.equal(headers["x-api-key"], "[redacted]");
  assert.equal(headers["content-type"], "application/json");
  assert.equal(
    redactSecrets("token super-secret-key used", ["super-secret-key"]),
    "token [redacted] used",
  );
});

test("off mode emits nothing and raw mode truncates oversized payloads", async () => {
  const isolated = isolatedMemoryEnv();
  const off = createDebugTracer({ mode: "off", surface: "test" });
  off.emit({
    traceId: "t",
    surface: "test",
    phase: "turn_start",
    payload: { secret: "NVIDIA_API_KEY=should-not-matter" },
  });
  await off.flush();

  const file = uniqueTraceFile(isolated.directory);
  const tracer = createDebugTracer({
    mode: "raw",
    surface: "test",
    filePath: file,
    secrets: ["super-secret-key"],
    maxEventChars: 400,
    maxFileBytes: 2_048,
  });
  tracer.emit({
    traceId: "trace-1",
    surface: "test",
    phase: "chat_request",
    payload: `super-secret-key ${"x".repeat(2_000)}`,
  });
  await tracer.flush();
  const text = readFileSync(file, "utf8");
  assert.equal(text.includes("super-secret-key"), false);
  assert.match(text, /truncated/u);
  const event = text.trim().split("\n").map(line => JSON.parse(line)).find(entry => entry.traceId === "trace-1");
  assert.equal(event.truncated, true);
  assert.ok(typeof event.payload === "string" && event.payload.length > 10);
  assert.equal(text.includes("process.env"), false);
  assert.equal(text.includes("NVIDIA_API_KEY"), false);
});

test("traced fetch clones the body and never logs authorization", async () => {
  const isolated = isolatedMemoryEnv();
  const file = uniqueTraceFile(isolated.directory);
  const tracer = createDebugTracer({
    mode: "raw",
    surface: "test",
    filePath: file,
    secrets: ["local-test-key"],
  });
  const fetch = tracedFetch(
    async () =>
      new Response('data: {"choices":[]}\n\n', {
        status: 200,
        headers: { "content-type": "text/event-stream" },
      }),
    tracer,
    "test",
  );
  const response = await fetch("http://127.0.0.1/v1/chat/completions", {
    method: "POST",
    headers: {
      authorization: "Bearer local-test-key",
      "content-type": "application/json",
    },
    body: JSON.stringify({ model: "x", messages: [] }),
  });
  const transportBody = await response.text();
  await tracer.flush();
  const recorded = readFileSync(file, "utf8");
  assert.match(transportBody, /data: /u);
  assert.equal(recorded.includes("local-test-key"), false);
  assert.equal(recorded.includes("Bearer "), false);
  assert.match(recorded, /provider_http_request/u);
  assert.match(recorded, /provider_http_response/u);
  assert.match(recorded, /"operation":"chat"/u);
  assert.match(recorded, /httpCallId/u);
  assert.match(recorded, /data: \{\\"choices\\":\[\]\}/u);
});

test("traced fetch labels semantic HTTP calls by operation", async () => {
  const isolated = isolatedMemoryEnv();
  const file = uniqueTraceFile(isolated.directory);
  const tracer = createDebugTracer({
    mode: "safe",
    surface: "test",
    filePath: file,
  });
  const fetch = tracedFetch(
    async () => new Response("{}", { status: 200 }),
    tracer,
    "test",
  );
  await fetch("http://127.0.0.1/v1/chat/completions", {
    method: "POST",
    body: JSON.stringify({
      stream: false,
      messages: [
        {
          role: "user",
          content: JSON.stringify({
            operation: "knowledge_analysis",
            input: { message: "m", answer: "a" },
          }),
        },
      ],
    }),
  });
  await tracer.flush();
  const recorded = readFileSync(file, "utf8");
  assert.match(recorded, /"operation":"knowledge_analysis"/u);
});

test("raw default retains heavily escaped HTTP payload larger than the former event cap", async () => {
  const isolated = isolatedMemoryEnv();
  const file = isolated.directory + "/large-raw.jsonl";
  const tracer = createDebugTracer({ mode: "raw", surface: "test", filePath: file, secrets: ["fixture-secret-key"] });
  const body = JSON.stringify({ content: ('quoted "line"\n').repeat(12000), secret: "fixture-secret-key", end: "final-marker" });
  tracer.emit({ traceId: "large", surface: "test", phase: "provider_http_request", payload: { body } });
  await tracer.flush();
  const event = readFileSync(file, "utf8").trim().split("\n").map(line => JSON.parse(line)).find(entry => entry.traceId === "large");
  assert.equal(event.truncated, undefined);
  assert.equal(JSON.parse(event.payload.body).end, "final-marker");
  assert.equal(JSON.parse(event.payload.body).secret, "[redacted]");
});

test("fetch failure captures allowlisted nested network code and elapsed time without leaking cause text", async () => {
  const isolated=isolatedMemoryEnv(),file=uniqueTraceFile(isolated.directory);
  const tracer=createDebugTracer({mode:"safe",surface:"test",filePath:file});
  const failure=new TypeError("fetch failed",{cause:Object.assign(new Error("secret-private-cause"),{code:"ECONNRESET"})});
  const fetcher=tracedFetch(async()=>{throw failure;},tracer,"test");
  await assert.rejects(fetcher("https://example.com/v1/responses",{method:"POST",body:"{}"}),e=>e===failure);
  await tracer.flush();
  const raw=readFileSync(file,"utf8");
  const e=raw.trim().split("\n").map(line=>JSON.parse(line)).find(e=>e.phase==="provider_http_response");
  assert.equal(e.errorCode,"ECONNRESET");
  assert.equal(e.summary,"fetch failed");
  assert.ok(e.sizes.elapsedMs>=0);
  assert.equal(raw.includes("secret-private-cause"),false);
});

test("SDEA observer measures the envelope separately from exact native output", () => {
  const content = JSON.stringify({
    retrievedContext: { items: [] },
    workingState: {
      format: "sdea_v1",
      revision: 12,
      executionHistory: [{ action: "review" }],
      evidence: [],
      candidateNotes: [{ text: "PRIVATE", freshness: "historical" }],
    },
  });
  const result = sdeaProjectionSizes({
    model: "fixture",
    messages: [
      { role: "user", content },
      { role: "tool", toolCallId: "call", content: "PRIVATE".repeat(200) },
    ],
  });
  assert.equal(result.sdeaRevision, 12);
  assert.equal(result.envelopeBytes, Buffer.byteLength(content));
  assert.equal(result.historicalNotes, 1);
  assert.equal(result.priorResults, 1);
  assert.ok(Number(result.nativeTailBytes) > 1000);
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE/);
});
