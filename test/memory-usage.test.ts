import test from "node:test";
import assert from "node:assert/strict";
import {
  MemoryUsageLedger,
  MemoryUsageStream,
  decodeMemoryUsage,
  memoryUsageFingerprint,
} from "../src/core/memory-usage.js";
const a = {
  knowledgeId: "internal-a",
  evidenceId: "evidence-a",
  fingerprint: memoryUsageFingerprint("A"),
};
const b = {
  knowledgeId: "internal-b",
  evidenceId: "evidence-b",
  fingerprint: memoryUsageFingerprint("B"),
};
test("positions bind to actual invocation and durable signals survive reordering without reinterpretation", () => {
  const first = new MemoryUsageLedger("turn", [a, b]);
  first.accept([{ position: 1, use: "guided_action" }]);
  const second = new MemoryUsageLedger("turn", [b, a], first.snapshot());
  second.accept([{ position: 1, use: "supported_answer" }]);
  assert.deepEqual(
    second.snapshot().entries.map((x) => x.evidenceId),
    ["evidence-a", "evidence-b"],
  );
  assert.throws(
    () => new MemoryUsageLedger("another-turn", [a], first.snapshot()),
  );
  second.accept([{ position: 2, use: "checked_refuted" }]);
  second.accept([{ position: 2, use: "supported_answer" }]);
  assert.equal(second.snapshot().entries[0]!.use, "checked_refuted");
  assert.equal(second.snapshot().entries.length, 2);
});
test("missing, invalid and out-of-range reports never invent use", () => {
  const ledger = new MemoryUsageLedger("turn", [a]);
  ledger.accept([{ position: 0, use: "guided_action" }]);
  ledger.accept([{ position: 2, use: "guided_action" }]);
  ledger.accept([{ position: 1, use: "guided_action", reasoning: "hidden" }]);
  assert.deepEqual(ledger.snapshot().entries, []);
  assert.deepEqual(decodeMemoryUsage("I used memory 1").reports, []);
});
test("structured report is stripped consistently over every stream boundary", () => {
  const wire =
    '<a008_memory_usage>[{"position":1,"use":"guided_action"}]</a008_memory_usage>Answer';
  assert.equal(decodeMemoryUsage(wire).content, "Answer");
  for (let cut = 0; cut <= wire.length; cut++) {
    const stream = new MemoryUsageStream();
    assert.equal(
      stream.push(wire.slice(0, cut)) +
        stream.push(wire.slice(cut)) +
        stream.finish(),
      "Answer",
    );
  }
  const plain = new MemoryUsageStream();
  assert.equal(
    plain.push("Plain ") + plain.push("answer") + plain.finish(),
    "Plain answer",
  );
});

test("ordinary tool/final rounds collect intermediate use without another model call or leaked control frame", async () => {
  const { ChatSession } = await import("../src/core/chat-session.js");
  let calls = 0;
  const deltas: string[] = [];
  const chat = new ChatSession({
    model: "fixture",
    transport: {
      async complete(request, callbacks) {
        calls++;
        assert.equal(
          request.messages.filter((x) => x.role === "system").length,
          1,
        );
        assert.ok(!JSON.stringify(request).includes("internal-a"));
        const content =
          calls === 1
            ? '<a008_memory_usage>[{"position":1,"use":"guided_action"}]</a008_memory_usage>Reading file.'
            : "Done.";
        callbacks?.onDelta?.({ type: "content", text: content });
        return {
          message: { role: "assistant" as const, content },
          ...(calls === 1
            ? { toolCalls: [{ id: "call-1", name: "read", arguments: "{}" }] }
            : {}),
        };
      },
    },
  });
  const result = await chat.send("Check completion", {
    memoryUsage: { turnKey: "turn", bindings: [a] },
    onDelta: (d) => {
      if (d.type === "content") deltas.push(d.text);
    },
    tools: {
      definitions: [
        {
          name: "read",
          description: "Read fixture",
          parameters: { type: "object", properties: {} },
        },
      ],
      maximumCalls: 2,
      async execute() {
        return "complete";
      },
    },
  });
  assert.equal(calls, 2);
  assert.equal(result.message.content, "Done.");
  assert.equal(result.memoryUsage?.entries[0]?.evidenceId, a.evidenceId);
  assert.equal(deltas.join(""), "Reading file.Done.");
  assert.ok(!JSON.stringify(chat.messages).includes("a008_memory_usage"));
});
