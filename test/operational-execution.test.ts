import assert from "node:assert/strict";
import test from "node:test";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { ChatSession } from "../src/core/chat-session.js";
import {
  initialOperationalState,
  observeOperationalRound,
  updateOperationalNotes,
  validateOperationalSnapshot,
  parseOperations,
  executeOperations,
  operationMatches,
  EXECUTE_OPERATIONS,
  UPDATE_STATE,
  READ_EVIDENCE,
} from "../src/core/operational-state.js";
import {
  validateContinuationRecovery,
  type RunContinuationRecovery,
  type RunToolInteraction,
} from "../src/core/chat-continuation.js";
import type {
  ChatRequest,
  ChatToolCall,
  ChatTransport,
} from "../src/core/types.js";
import { EmbeddedAcmeChatTransport } from "../src/providers/acme/embedded-acme-chat-transport.js";

const working = {
  maximumRequestBytes: 50000,
  maximumStateBytes: 16000,
  reducerInputBytes: 50000,
  reducerOutputTokens: 4096,
  workflowEnabled: true,
  stateDrivenEnabled: true,
};
const definitions = [
  {
    name: "read_file",
    description: "Read file",
    parameters: {
      type: "object",
      properties: { path: { type: "string" } },
      required: ["path"],
      additionalProperties: false,
    },
  },
];
const round = (
  n: number,
  name = "read_file",
  result = '{"status":"completed","text":"negative evidence: key absent"}',
): RunToolInteraction => ({
  id: `run:${n}`,
  messages: [
    {
      role: "assistant",
      content: "",
      toolCalls: [{ id: `call-${n}`, name, arguments: '{"path":"file"}' }],
    },
    { role: "tool", toolCallId: `call-${n}`, content: result },
  ],
});
const call = (id: string, name: string, args: unknown) => ({
  message: { role: "assistant" as const, content: "" },
  toolCalls: [{ id, name, arguments: JSON.stringify(args) }],
});
function projection(request: ChatRequest) {
  const message = request.messages.find((m) =>
    m.content.startsWith("CURRENT OPERATIONAL STATE"),
  );
  assert.ok(message, "every state-driven request includes operational state");
  return JSON.parse(message.content.slice(message.content.indexOf("\n") + 1));
}

test("ACME validates hashes; revisions and negative/blocker evidence survive with freshness qualification", () => {
  const first = initialOperationalState("run", 16000);
  const observed = observeOperationalRound(first, round(1), 16000);
  const notes = updateOperationalNotes(
    observed,
    {
      expectedRevision: observed.revision,
      nextAction: "Resolve missing key",
      removeKeys: [],
      notes: [
        {
          key: "missing",
          kind: "blocker",
          text: "Key absent",
          sourceRefs: ["run:1"],
        },
      ],
    },
    new Set(["run:1"]),
  );
  assert.throws(() =>
    updateOperationalNotes(
      observed,
      { expectedRevision: 1, nextAction: "stale", removeKeys: [], notes: [] },
      new Set(),
    ),
  );
  const changed = observeOperationalRound(
    observed,
    round(2, "edit_file"),
    16000,
    notes,
  );
  assert.ok(changed.value.epoch > changed.value.notes[0]!.epoch);
  assert.equal(changed.value.notes[0]!.kind, "blocker");
  assert.throws(() =>
    validateOperationalSnapshot(
      { ...changed, valueHash: "forged" },
      "run",
      16000,
    ),
  );
  assert.throws(() => validateOperationalSnapshot(changed, "other-run", 16000));
  assert.throws(() =>
    updateOperationalNotes(
      changed,
      {
        expectedRevision: changed.revision,
        nextAction: "x",
        removeKeys: [],
        notes: [
          {
            key: "bad",
            kind: "finding",
            text: "fabricated",
            sourceRefs: ["run:99"],
          },
        ],
      },
      new Set(["run:1"]),
    ),
  );
});

test("explicit predicates, failure and unknown block only dependents; no intermediate intelligence", async () => {
  const operations = parseOperations(
    {
      operations: [
        {
          id: "a",
          tool: "read_file",
          arguments: "{}",
          dependsOn: [],
          pointer: "/ok",
          equals: "true",
        },
        {
          id: "b",
          tool: "read_file",
          arguments: "{}",
          dependsOn: ["a"],
          pointer: "/ok",
          equals: "true",
        },
        {
          id: "c",
          tool: "read_file",
          arguments: "{}",
          dependsOn: [],
          pointer: "/ok",
          equals: "true",
        },
      ],
    },
    new Set(["read_file"]),
  );
  const executed: string[] = [];
  const result = await executeOperations(operations, async (op) => {
    executed.push(op.id);
    return {
      callId: op.id,
      result: JSON.stringify({ status: "completed", ok: op.id !== "a" }),
    };
  });
  assert.deepEqual(executed, ["a", "c"]);
  assert.deepEqual(
    result.map((r) => r.status),
    ["failed", "blocked", "verified"],
  );
  assert.equal(
    operationMatches(
      { ...operations[0]!, tool: "exec_command" },
      JSON.stringify({
        status: "completed",
        ok: true,
        text: "exit: 0\nCHECK_EXIT=1",
      }),
    ),
    false,
  );
  assert.equal(
    operationMatches(operations[0]!, '{"status":"running","ok":true}'),
    false,
  );
  assert.equal(
    operationMatches(
      operations[0]!,
      '{"status":"completed","ok":true,"exitCode":1}',
    ),
    false,
  );
  assert.equal(
    operationMatches(
      operations[0]!,
      '{"status":"completed","ok":true,"outcome":"command_nonzero"}',
    ),
    false,
  );
  assert.equal(
    operationMatches(
      operations[0]!,
      '{"status":"completed","ok":true,"text":"{\\"status\\":\\"running\\"}"}',
    ),
    false,
  );
  assert.throws(() =>
    parseOperations(
      { operations: [{ ...operations[0], dependsOn: ["c"] }] },
      new Set(["read_file"]),
    ),
  );
  assert.throws(() => parseOperations({ operations }, new Set()));
});

for (const stream of [false, true])
  test(`state projection preserves native Responses call/result identity through embedded ACME, stream=${stream}`, async () => {
    let requests = 0;
    const transport = new EmbeddedAcmeChatTransport({
      catalogPath: join(tmpdir(), `a008-fixture-${randomUUID()}.json`),
      env: { OPENAI_API_KEY: "fixture" },
      fetch: async (url, init) => {
        assert.equal(String(url), "https://api.openai.com/v1/responses");
        const body = JSON.parse(String(init?.body));
        requests++;
        assert.ok(
          body.input.some((item: any) =>
            JSON.stringify(item).includes("CURRENT OPERATIONAL STATE"),
          ),
        );
        if (requests > 1) {
          assert.equal(
            body.input.filter(
              (item: any) => item.type === "function_call_output",
            ).length,
            requests - 1,
          );
          for (let n = 1; n < requests; n++) {
            const callId = `native-${n}`;
            assert.ok(body.input.some((item: any) => item.type === "function_call_output" && item.call_id === callId));
            assert.ok(body.input.some((item: any) => item.type === "function_call" && item.call_id === callId));
          }
        }
        const output =
          requests < 3
            ? [
                {
                  type: "function_call",
                  id: `fc-${requests}`,
                  call_id: `native-${requests}`,
                  name: requests === 1 ? "a008_select_tools" : "read_file",
                  arguments: JSON.stringify(
                    requests === 1
                      ? { names: ["read_file"] }
                      : { path: "file" },
                  ),
                },
              ]
            : [
                {
                  type: "message",
                  content: [{ type: "output_text", text: "done" }],
                },
              ];
        const response = {
          id: `response-${requests}`,
          model: "gpt-6-luna",
          status: "completed",
          output,
          usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 },
        };
        return new Response(
          stream
            ? `data: ${JSON.stringify({ type: "response.completed", response })}\n\n`
            : JSON.stringify(response),
          {
            status: 200,
            headers: {
              "content-type": stream ? "text/event-stream" : "application/json",
            },
          },
        );
      },
    });
    const session = new ChatSession({ model: "openai_gpt-6-luna", transport });
    const answer = await session.send("Read the file", {
      generation: { stream },
      tools: {
        definitions,
        maximumCalls: 2,
        workingContext: working,
        execute: async () => '{"status":"completed","text":"ok"}',
      },
    });
    assert.equal(answer.message.content, "done");
    assert.equal(requests, 3);
  });

test("batch rejects unselected tools and insufficient physical budget before dispatch; cancellation stops dependents", async () => {
  for (const reason of [
    "unselected",
    "budget",
    "denied",
    "cancelled",
  ] as const) {
    const abort = new AbortController();
    let requests = 0,
      effects = 0;
    const session = new ChatSession({
      model: "fixture",
      transport: {
        async complete(request) {
          requests++;
          if (requests === 1)
            return call("select", "a008_select_tools", {
              names: ["read_file"],
            });
          if (requests === 2)
            return call("batch", EXECUTE_OPERATIONS, {
              operations: [
                {
                  id: "a",
                  tool: reason === "unselected" ? "unauthorized" : "read_file",
                  arguments: "{}",
                  dependsOn: [],
                  pointer: "/status",
                  equals: '"completed"',
                },
                {
                  id: "b",
                  tool: "read_file",
                  arguments: "{}",
                  dependsOn: ["a"],
                  pointer: "/status",
                  equals: '"completed"',
                },
              ],
            });
          if (reason === "denied")
            assert.deepEqual(
              projection(request).operations.map((o: any) => o.status),
              ["failed", "blocked"],
            );
          return { message: { role: "assistant", content: "Stopped safely" } };
        },
      },
    });
    const run = session.send("Checks", {
      signal: abort.signal,
      tools: {
        definitions,
        maximumCalls: reason === "budget" ? 3 : 8,
        workingContext: working,
        execute: async () => {
          effects++;
          if (reason === "cancelled") abort.abort();
          return JSON.stringify({
            status: reason === "denied" ? "rejected" : "completed",
          });
        },
      },
    });
    if (reason === "cancelled") await assert.rejects(run);
    else await run;
    assert.equal(effects, ["denied", "cancelled"].includes(reason) ? 1 : 0);
  }
});

test("110 small rounds preserve complete evidence, retain blocker and restore without reducer or replay", async (t) => {
  let latest: RunContinuationRecovery | undefined;
  let requests = 0,
    effects = 0,
    crash = true;
  const requestBytes: number[] = [];
  const used = new Set<string>();
  const transport: ChatTransport = {
    async complete(request) {
      requests++;
      const state = projection(request);
      requestBytes.push(Buffer.byteLength(JSON.stringify(request)));
      assert.equal(request.messages.filter((m) => m.role === "tool").length, state.revision - 1);
      if (effects === 55 && crash) {
        crash = false;
        throw Error("simulated process loss");
      }
      if (!request.tools?.some((d) => d.name === "read_file"))
        return call(`select-${requests}`, "a008_select_tools", {
          names: ["read_file"],
        });
      if (effects === 1 && !state.candidateNotes.length)
        return call("note", UPDATE_STATE, {
          expectedRevision: state.revision,
          nextAction:
            "Continue independent reads; missing key remains unresolved",
          removeKeys: [],
          notes: [
            {
              key: "missing",
              kind: "blocker",
              text: "Key absent; requires owner input",
              sourceRefs: [state.observations.at(-1).sourceRef],
            },
          ],
        });
      if (effects > 1) assert.equal(state.candidateNotes[0].key, "missing");
      if (effects === 110)
        return {
          message: {
            role: "assistant",
            content: "110 reads complete; missing key remains blocked.",
          },
        };
      return call(`read-${effects + 1}`, "read_file", { path: "file" });
    },
  };
  const tools = () => ({
    definitions,
    maximumCalls: 125,
    workingContext: { ...working, maximumRequestBytes: 150000 },
    durableWorkingContext: {
      recovery: {
        ...(latest ? { resume: latest } : {}),
        beforeEffect: async () => {},
      },
      persist: async (write: { recovery?: RunContinuationRecovery }) => {
        latest = validateContinuationRecovery(write.recovery!, 16000);
      },
    },
    execute: async (c: ChatToolCall) => {
      assert.ok(!used.has(c.id));
      used.add(c.id);
      effects++;
      return JSON.stringify({
        status: "completed",
        text: "key absent; bounded evidence",
      });
    },
  });
  const initial = new ChatSession({ model: "fixture", transport });
  await assert.rejects(
    initial.send("Read 110 inputs; retain unresolved missing key.", {
      tools: tools(),
    }),
    /simulated process loss/,
  );
  assert.equal(effects, 55);
  assert.ok(latest?.operational);
  const replacement = new ChatSession({ model: "fixture", transport });
  const answer = await replacement.send(
    "Read 110 inputs; retain unresolved missing key.",
    { tools: tools() },
  );
  assert.match(answer.message.content, /110 reads/);
  assert.equal(effects, 110);
  assert.equal(latest!.operational!.snapshot.value.notes[0]!.key, "missing");
  assert.ok(Math.max(...requestBytes) < 150000);
  assert.equal(latest!.recentInteractions.length, latest!.completedInteractions);
  assert.equal(latest!.operational!.retainCompleteRounds, true);
  assert.equal(
    requests,
    114,
    "only one model call per requested decision, plus explicit update/selection and crash attempt; no reducer/planner",
  );
  t.diagnostic(
    JSON.stringify({
      effects,
      requests,
      reducerCalls: 0,
      maxRequestBytes: Math.max(...requestBytes),
      finalRequestBytes: requestBytes.at(-1),
      retainedBlockers: 1,
    }),
  );
});

test("batch dispatch uses selected tools, physical budgets, receipts and no model between dependencies", async () => {
  let requests = 0,
    effects = 0,
    fences = 0;
  const receipts: string[] = [];
  let saved: RunContinuationRecovery | undefined;
  const session = new ChatSession({
    model: "fixture",
    transport: {
      async complete(request) {
        requests++;
        projection(request);
        if (requests === 1)
          return call("select", "a008_select_tools", { names: ["read_file"] });
        if (requests === 2)
          return call("batch", EXECUTE_OPERATIONS, {
            operations: [
              {
                id: "inspect",
                tool: "read_file",
                arguments: '{"path":"file"}',
                dependsOn: [],
                pointer: "/ok",
                equals: "true",
              },
              {
                id: "verify",
                tool: "read_file",
                arguments: '{"path":"file"}',
                dependsOn: ["inspect"],
                pointer: "/ok",
                equals: "true",
              },
            ],
          });
        assert.deepEqual(
          projection(request).operations.map(
            (o: { status: string }) => o.status,
          ),
          ["verified", "verified"],
        );
        return {
          message: { role: "assistant", content: "Named checks passed." },
        };
      },
    },
  });
  await session.send("Run the two checks", {
    tools: {
      definitions,
      maximumCalls: 4,
      workingContext: working,
      execute: async () => {
        effects++;
        return '{"status":"completed","ok":true}';
      },
      recordSelection: async (c) => {
        receipts.push(c.name);
      },
      durableWorkingContext: {
        recovery: {
          beforeEffect: async () => {
            fences++;
          },
        },
        persist: async (write) => {
          saved = validateContinuationRecovery(write.recovery!, 16000);
        },
      },
    },
  });
  assert.equal(requests, 3);
  assert.equal(effects, 2);
  assert.equal(saved!.usedToolCallIds.length, 4);
  assert.equal(saved!.recentInteractions.at(-1)!.executedTools!.length, 2);
  assert.deepEqual(receipts, ["a008_select_tools", EXECUTE_OPERATIONS]);
  assert.equal(fences, 5);
});

test("evidence lookup is paged historical data and cannot execute another effect", async () => {
  let n = 0,
    effects = 0;
  const session = new ChatSession({
    model: "fixture",
    transport: {
      async complete(request) {
        n++;
        const state = projection(request);
        if (n === 1)
          return call("select", "a008_select_tools", { names: ["read_file"] });
        if (n === 2) return call("read", "read_file", { path: "file" });
        if (n === 3)
          return call("evidence", READ_EVIDENCE, {
            sourceRef: state.observations.at(-1).sourceRef,
            offset: 0,
          });
        const evidence = JSON.parse(
          request.messages.findLast((m) => m.role === "tool")!.content,
        );
        assert.equal(evidence.historical, true);
        assert.ok(evidence.text.length <= 3000);
        assert.ok(evidence.nextOffset);
        return { message: { role: "assistant", content: "Evidence retained" } };
      },
    },
  });
  await session.send("Inspect evidence", {
    tools: {
      definitions,
      maximumCalls: 3,
      workingContext: working,
      execute: async () => {
        effects++;
        return JSON.stringify({ status: "completed", text: "e".repeat(8000) });
      },
    },
  });
  assert.equal(effects, 1);
});

test("controlled legacy/state comparison preserves the same 110-read acceptance oracle", async (t) => {
  const results = [];
  for (const stateDrivenEnabled of [false, true]) {
    let effects = 0,
      modelCalls = 0,
      reducers = 0;
    const bytes: number[] = [];
    const session = new ChatSession({
      model: "fixture",
      transport: {
        async complete(request) {
          modelCalls++;
          if (!request.tools) {
            reducers++;
            const input = JSON.parse(request.messages[1]!.content);
            return {
              message: {
                role: "assistant",
                content: JSON.stringify({
                  version: "a008_run_continuation_state_v1",
                  runId: input.runId,
                  verifiedFacts: [
                    {
                      id: "negative",
                      statement:
                        "Key absent; keep blocker until explicitly resolved",
                      sourceRefs: input.requiredSourceRefs,
                    },
                  ],
                  hypotheses: [],
                  completedActions: [],
                }),
              },
            };
          }
          bytes.push(Buffer.byteLength(JSON.stringify(request)));
          if (!request.tools.some((d) => d.name === "read_file"))
            return call("select", "a008_select_tools", {
              names: ["read_file"],
            });
          if (effects === 110)
            return {
              message: {
                role: "assistant",
                content: "110 reads complete; key absent",
              },
            };
          return call(`read-${effects + 1}`, "read_file", { path: "file" });
        },
      },
    });
    const answer = await session.send(
      "Read 110 inputs and report the missing key",
      {
        tools: {
          definitions,
          maximumCalls: 111,
          workingContext: {
            ...working,
            workflowEnabled: false,
            stateDrivenEnabled,
          },
          execute: async () => {
            effects++;
            return '{"status":"completed","text":"Key absent"}';
          },
        },
      },
    );
    assert.equal(answer.message.content, "110 reads complete; key absent");
    assert.equal(effects, 110);
    results.push({
      mode: stateDrivenEnabled ? "state" : "legacy",
      effects,
      modelCalls,
      reducers,
      maximumRequestBytes: Math.max(...bytes),
    });
  }
  assert.equal(results[1]!.reducers, 0);
  assert.ok(results[0]!.reducers > 100);
  assert.ok(results[1]!.modelCalls < results[0]!.modelCalls);
  t.diagnostic(
    JSON.stringify({
      origin: "deterministic fixture; not model-quality evidence",
      results,
    }),
  );
});

test("operational context preserves decision-relevant content beyond the latest round", async () => {
  let roundNumber = 0;
  let effects = 0;
  const tokenA = "governance-tail-" + randomUUID();
  const tokenB = "workflow-tail-" + randomUUID();
  const session = new ChatSession({
    model: "fixture",
    transport: {
      async complete(request) {
        roundNumber++;
        if (roundNumber === 1) return call("select", "a008_select_tools", { names: ["read_file"] });
        if (roundNumber === 2) return call("a", "read_file", { path: "AGENTS.md" });
        if (roundNumber === 3) return call("b", "read_file", { path: "TASK_WORKFLOW.md" });
        if (roundNumber === 4) return call("c", "read_file", { path: "CURRENT_TASK.md" });
        const observed = request.messages.filter(m => m.role === "tool").map(m => m.content).join("\n");
        assert.ok(observed.includes(tokenA), "original governance tail must still be available");
        assert.ok(observed.includes(tokenB), "original workflow tail must still be available");
        assert.ok(observed.includes("current task"));
        return { message: { role: "assistant", content: "ready" } };
      },
    },
  });
  const result = await session.send("Read all three authorities before acting", {
    tools: {
      definitions, maximumCalls: 4, workingContext: working,
      execute: async c => {
        effects++;
        const path = JSON.parse(c.arguments).path;
        return JSON.stringify({ status: "completed", text: path === "AGENTS.md" ? "a".repeat(2000) + tokenA : path === "TASK_WORKFLOW.md" ? "b".repeat(2000) + tokenB : "current task" });
      },
    },
  });
  assert.equal(result.message.content, "ready");
  assert.equal(effects, 3);
  assert.equal(roundNumber, 5);
});

test("operational hard budget refuses dispatch without silently discarding completed evidence", async () => {
  let rounds = 0;
  let latest: RunContinuationRecovery | undefined;
  const session = new ChatSession({
    model: "fixture",
    transport: {
      async complete() {
        rounds++;
        if (rounds === 1) return call("select", "a008_select_tools", { names: ["read_file"] });
        return call("read-" + rounds, "read_file", { path: "file" });
      },
    },
  });
  await assert.rejects(session.send("Read until bounded", {
    tools: {
      definitions, maximumCalls: 10,
      workingContext: { ...working, maximumRequestBytes: 18000 },
      durableWorkingContext: {
        recovery: { beforeEffect: async () => {} },
        persist: async write => { latest = validateContinuationRecovery(write.recovery!, 16000); },
      },
      execute: async () => JSON.stringify({ status: "completed", text: "x".repeat(9000) }),
    },
  }), /request byte budget/);
  assert.ok(latest?.operational?.retainCompleteRounds);
  assert.equal(latest!.recentInteractions.length, latest!.completedInteractions);
  assert.ok(latest!.recentInteractions.length >= 2);
  assert.ok(rounds < 10);
});
