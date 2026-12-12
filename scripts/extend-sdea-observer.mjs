// Extend a local Super Observer export. Input and output never contain log data.
import { readFileSync, writeFileSync } from "node:fs";
const [, , source, target] = process.argv;
if (!source || !target)
  throw Error("Supply the original HTML path and a new output path.");
let html = readFileSync(source, "utf8");
function insert(marker, replacement) {
  if (html.split(marker).length !== 2)
    throw Error("Unsupported Observer version at " + marker);
  html = html.replace(marker, () => replacement);
}

// These helpers belong to the original page. Only the two function bodies are installed.
/* global parse, $, put, metric, bytes, n, row */
function projection(event) {
  const s = event.sizes || {};
  if (Number.isSafeInteger(s.sdeaRevision)) return s;
  if (!event.payload) return;
  const parsed = parse(event.payload);
  const messages = Array.isArray(parsed) ? parsed : parsed?.messages;
  if (!Array.isArray(messages)) return;
  const size = (value) =>
    new TextEncoder().encode(JSON.stringify(value)).length;
  for (const [index, m] of messages.entries()) {
    if (m.role !== "user") continue;
    const envelope = parse(m.content);
    const state = envelope?.workingState;
    if (!Array.isArray(state?.evidence) || !Array.isArray(state.candidateNotes))
      continue;
    return {
      sdeaRevision: state.revision,
      envelopeBytes: size(envelope),
      activeEvidenceBytes: size(state.evidence),
      retrievalBytes: size(envelope.retrievedContext),
      nativeTailBytes: size(messages.slice(index + 1)),
      toolSchemaBytes: size(parsed.tools || []),
      taskKnowledgeBytes: size(state.candidateNotes),
      taskNotes: state.candidateNotes.length,
      historicalNotes: state.candidateNotes.filter((x) => x.freshness).length,
      executionHistoryBytes: state.executionHistory
        ? size(state.executionHistory)
        : null,
      priorResults: state.executionHistory?.length ?? null,
    };
  }
}
function renderSdea(a) {
  const rows = a.events
    .filter((e) => e.phase === "chat_request")
    .map((event) => ({ event, s: projection(event) }))
    .filter((r) => r.s);
  $("sdea").hidden = !rows.length;
  put("sdeaRows", []);
  put("sdeaSummary", []);
  if (!rows.length) return;
  const recent = rows.at(-1).s;
  const extracts = a.events.filter(
    (e) => e.phase === "analyze_request" && e.operation === "sdea_observation",
  ).length;
  put("sdeaSummary", [
    metric(
      "Latest envelope",
      bytes(recent.envelopeBytes),
      "Revision " + recent.sdeaRevision,
    ),
    metric(
      "Task notes",
      n(recent.taskNotes),
      n(recent.historicalNotes) + " marked historical",
    ),
    metric(
      "Prior results",
      n(recent.priorResults),
      bytes(recent.executionHistoryBytes) + " in history",
    ),
    metric("Extraction requests", n(extracts), "Tool interpretations only"),
    metric(
      "Native tail",
      bytes(recent.nativeTailBytes),
      "Internal messages after envelope",
    ),
  ]);
  put(
    "sdeaRows",
    rows.map(({ event, s }) =>
      row(
        [
          s.sdeaRevision,
          bytes(s.envelopeBytes),
          bytes(s.retrievalBytes),
          bytes(s.taskKnowledgeBytes),
          bytes(s.executionHistoryBytes),
          bytes(s.activeEvidenceBytes),
          bytes(s.nativeTailBytes),
          bytes(s.toolSchemaBytes),
          n(s.taskNotes) + " / " + n(s.historicalNotes),
        ],
        () => {
          const parsed = parse(event.payload);
          const messages = Array.isArray(parsed) ? parsed : parsed?.messages;
          const envelope = messages
            ?.map((m) => (m.role === "user" ? parse(m.content) : null))
            .find((x) => x?.workingState);
          const value = {
            sizes: s,
            envelope:
              envelope ?? "Projection content unavailable in this trace",
          };
          $("sdeaDetail").textContent = JSON.stringify(value, null, 2);
          $("sdeaDetail").hidden = false;
        },
        false,
      ),
    ),
  );
  $("sdeaDetail").hidden = true;
  $("sdeaDetail").textContent = "";
}
insert(
  "function classify(e,plannerSeen){",
  "function classify(e,plannerSeen){if(e?.operation==='sdea_observation')return 'SDEA';if(e?.sizes?.sdeaRevision)return 'Agent';",
);
insert("<option>Agent</option>", "<option>Agent</option><option>SDEA</option>");
insert(
  "function selectRun(i){",
  projection.toString() +
    "\n" +
    renderSdea.toString() +
    "\nfunction selectRun(i){",
);
insert(
  "renderCharts(a);put('phase'",
  "renderSdea(a);renderCharts(a);put('phase'",
);
insert(
  '<div class="two"><section class="section"><h2>01 / CONTEXT PRESSURE',
  [
    '<section class="section" id="sdea" hidden><h2>SDEA / WORKING STATE</h2>',
    '<div class="grid" id="sdeaSummary"></div>',
    '<p class="note">Select a revision to inspect its envelope. The native tail and tool schemas are measured outside the envelope. Older traces can contain entire tool results under Evidence. Missing measurements appear as a dash.</p>',
    '<div class="tablewrap"><table><thead><tr><th>REV</th><th>ENVELOPE</th><th>RETRIEVAL</th><th>NOTES</th><th>HISTORY</th><th>EVIDENCE</th><th>NATIVE TAIL</th><th>SCHEMAS</th><th>NOTES / HISTORICAL</th></tr></thead><tbody id="sdeaRows"></tbody></table></div>',
    '<pre id="sdeaDetail" hidden></pre></section>',
    '<div class="two"><section class="section"><h2>01 / CONTEXT PRESSURE',
  ].join(""),
);
writeFileSync(target, html, { flag: "wx" });
