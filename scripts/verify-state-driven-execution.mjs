// Explicit opt-in; synthetic data only. Uses the existing approved free NVIDIA route.
import fs from "node:fs";
import assert from "node:assert/strict";
import { ChatSession } from "../dist/src/core/chat-session.js";
import { NvidiaChatTransport } from "../dist/src/providers/nvidia/nvidia-chat-transport.js";

if (!process.argv.includes("--live"))
  throw Error("Explicit --live required; read A008-0229 budget first.");
const filename = "docs/evidence/A008-0229/live-comparison.json";
const prior = fs.existsSync(filename)
  ? JSON.parse(fs.readFileSync(filename, "utf8"))
  : undefined;
const report = prior ?? {
  model: "nvidia/nemotron-3.5-lightning-30b-a3b",
  priceBasis: "https://build.nvidia.com/nvidia/nemotron-3.5-lightning-30b-a3b",
  priceChecked: "2026-12-10",
  freeEndpoint: true,
  monetaryReservationSEK: 0,
  attempts: [],
  cases: [],
};
const save = () =>
  fs.writeFileSync(filename, JSON.stringify(report, null, 2) + "\n");
if (!process.env.NVIDIA_API_KEY)
  throw Error("Approved NVIDIA credential unavailable");
let activeCase;
const transport = new NvidiaChatTransport({
  apiKey: process.env.NVIDIA_API_KEY,
  timeoutMs: 120000,
  fetch: async (url, init) => {
    if (String(url) !== "https://integrate.api.nvidia.com/v1/chat/completions")
      throw Error("Unapproved endpoint");
    const body = String(init.body),
      parsed = JSON.parse(body);
    if (
      report.attempts.length >= 10 ||
      Buffer.byteLength(body) > 16384 ||
      parsed.max_tokens > 4096
    )
      throw Error("Verification budget exhausted");
    const attempt = {
      case: activeCase,
      requestBytes: Buffer.byteLength(body),
      started: new Date().toISOString(),
      status: "reserved",
      usage: null,
    };
    report.attempts.push(attempt);
    save();
    try {
      const response = await fetch(url, init);
      attempt.status = String(response.status);
      if (
        response.ok &&
        response.headers.get("content-type")?.includes("json")
      ) {
        const content = await response.clone().json();
        attempt.usage = content.usage ?? null;
      }
      save();
      return response;
    } catch {
      attempt.status = "network_failure_usage_unknown";
      save();
      throw Error("Live verification transport failed; usage may be unknown");
    }
  },
});
for (const stateDriven of process.argv.includes("--retry-candidate")
  ? [true]
  : [false, true]) {
  activeCase = stateDriven ? "state-driven" : "legacy";
  if (
    !process.argv.includes("--retry-candidate") &&
    report.cases.some((c) => c.mode === activeCase)
  )
    continue;
  let effects = 0;
  const start = Date.now(),
    attemptsBefore = report.attempts.length;
  const session = new ChatSession({
    model: report.model,
    transport,
    systemMessage:
      "Follow the user's synthetic acceptance task exactly. Use only requested tools. Never invent file contents.",
    generation: { stream: false, maxTokens: 1024, enableThinking: false },
  });
  try {
    const answer = await session.send(
      "Synthetic verification: select read_file using a008_select_tools, read fixture.txt exactly once, then return the eight-character token READY:42 if the file contains 42. There must be no space, markdown, or other text. Do not update a workflow or execution plan for this one-read task. No other work is needed.",
      {
        tools: {
          maximumCalls: 3,
          workingContext: {
            maximumRequestBytes: 16384,
            maximumStateBytes: 16000,
            reducerInputBytes: 16384,
            reducerOutputTokens: 1024,
            workflowEnabled: true,
            stateDrivenEnabled: stateDriven,
          },
          definitions: [
            {
              name: "read_file",
              description: "Read the synthetic fixture file",
              parameters: {
                type: "object",
                additionalProperties: false,
                properties: { path: { type: "string" } },
                required: ["path"],
              },
            },
          ],
          execute: async (call) => {
            assert.equal(call.name, "read_file");
            assert.equal(JSON.parse(call.arguments).path, "fixture.txt");
            assert.equal(effects++, 0, "no repeated operation");
            return JSON.stringify({ status: "completed", text: "42" });
          },
        },
      },
    );
    report.lastAnswerCheck = {
      mode: activeCase,
      length: answer.message.content.trim().length,
      exact: answer.message.content.trim() === "READY:42",
      numericOracle: /^READY:\s*42$/.test(answer.message.content.trim()),
    };
    assert.equal(answer.message.content.trim(), "READY:42");
    assert.equal(effects, 1);
    report.cases.push({
      mode: activeCase,
      accepted: true,
      effects,
      modelCalls: report.attempts.length - attemptsBefore,
      elapsedMs: Date.now() - start,
    });
  } catch (error) {
    report.cases.push({
      mode: activeCase,
      accepted: false,
      effects,
      modelCalls: report.attempts.length - attemptsBefore,
      elapsedMs: Date.now() - start,
      errorClass: error.constructor.name,
    });
    save();
    throw Error(
      `Synthetic acceptance failed in ${activeCase}; see safe accounting report`,
    );
  }
  save();
}
console.log(
  JSON.stringify({
    cases: report.cases,
    attempts: report.attempts.length,
    costBasis: "free endpoint; no paid fallback",
  }),
);
