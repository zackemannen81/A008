// Compare just the old evidence array with deterministic v1 receipt history.
// No dispatch, provider calls, writes or logging of any source material.
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { observations, projectOutcome } from "../dist/src/core/sdea-results.js";
const [, , file] = process.argv;
if (!file) throw Error("Supply a v0.1 raw JSONL trace.");
const sizes = (value) => Buffer.byteLength(JSON.stringify(value));
let turn = 0,
  malformed = 0;
let names = new Map();
for await (const line of createInterface({
  input: createReadStream(file),
  crlfDelay: Infinity,
})) {
  if (!line.slice(0, 512).includes('"chat_request"')) continue;
  let request;
  try {
    const event = JSON.parse(line);
    if (event.phase !== "chat_request") continue;
    request =
      typeof event.payload === "string"
        ? JSON.parse(event.payload)
        : event.payload;
  } catch {
    malformed++;
    continue;
  }
  const messages = Array.isArray(request) ? request : request?.messages;
  const text = messages?.findLast(
    (m) =>
      m.role === "user" &&
      typeof m.content === "string" &&
      m.content.startsWith('{"retrievedContext"'),
  )?.content;
  if (!text) continue;
  let envelope;
  try {
    envelope = JSON.parse(text);
  } catch {
    malformed++;
    continue;
  }
  const w = envelope.workingState;
  if (!Array.isArray(w?.evidence) || w.format === "sdea_v1") continue;
  if (w.revision === 1) {
    turn++;
    names = new Map();
  }
  for (const tool of request.tools ?? []) {
    if (tool.name.startsWith("mcp_"))
      names.set(tool.name, tool.description.split(".")[0].split(": ").at(-1));
  }
  const entries = [];
  for (const item of w.evidence) {
    if (!Array.isArray(item.observations)) continue;
    const calls = item.observations.map((o, i) => ({
      name: o.tool,
      arguments: o.arguments,
      id: String(i),
    }));
    const results = item.observations.map((o, i) => {
      let content = o.result;
      if (names.has(o.tool)) {
        try {
          content = JSON.stringify({
            ...JSON.parse(content),
            mcpOperation: names.get(o.tool),
          });
        } catch {
          /* unstructured receipt */
        }
      }
      return { role: "tool", toolCallId: String(i), content };
    });
    entries.push(
      ...observations(
        {
          id: "trace:" + item.source.slice(6),
          messages: [
            { role: "assistant", content: "", toolCalls: calls },
            ...results,
          ],
        },
        w.informationNeed || envelope.message,
      ),
    );
  }
  const history = entries.map((o, i) =>
    projectOutcome(o, false, i < entries.length - 12),
  );
  console.log(
    JSON.stringify({
      turn,
      revision: w.revision,
      observations: history.length,
      originalEvidenceBytes: sizes(w.evidence),
      estimatedHistoryBytes: sizes(history),
      completed: history.filter((o) => o.status === "completed").length,
      failed: history.filter((o) => o.status === "failed").length,
      unknown: history.filter((o) => o.status === "unknown").length,
    }),
  );
}
if (malformed) console.error("Skipped unreadable events:", malformed);
