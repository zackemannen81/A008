import { useEffect, useRef, useState } from "react";
import {
  guiObserverSchema,
  type ObserverSnapshot,
} from "../../../packages/protocol/src/gui-durable.js";
import {
  requestJson,
  messageFromBody,
} from "../../../packages/client/src/http.js";
import { guiHttp } from "../client.js";

export function RuntimeObserver({
  conversation,
  project,
  onSearch,
}: {
  conversation: string;
  project: string;
  onSearch: (query: string) => void;
}) {
  const [value, setValue] = useState<ObserverSnapshot | null>();
  const [selection, setSelection] = useState<{
    task: string;
    revision: number;
  }>();
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState("");
  const [checked, setChecked] = useState("");
  const [refresh, setRefresh] = useState(0);
  const version = useRef("");
  const [filter, setFilter] = useState("");
  useEffect(() => {
    if (paused) return;
    let timer: number | undefined;
    const ctrl = new AbortController();
    let busy = false;
    async function poll() {
      if (ctrl.signal.aborted || document.hidden || busy) return;
      busy = true;
      window.clearTimeout(timer);
      try {
        const params = new URLSearchParams();
        if (selection) {
          params.set("revision", String(selection.revision));
          params.set("task", selection.task);
        }
        if (version.current) params.set("known", version.current);
        const { response, body } = await requestJson(
          guiHttp(),
          "/v1/chat/v3/conversations/" +
            encodeURIComponent(conversation) +
            "/observer?" +
            params,
          { signal: ctrl.signal },
        );
        if (ctrl.signal.aborted) return;
        if (!response.ok)
          throw Error(
            messageFromBody(body, "Cannot inspect this conversation."),
          );
        const data = guiObserverSchema.parse(body);
        if (
          data.state === "snapshot" &&
          (data.conversation !== conversation || data.project !== project)
        )
          throw Error("Conversation selection changed.");
        if (data.state !== "unchanged") {
          version.current = data.state === "snapshot" ? data.version : "";
          setValue(data.state === "snapshot" ? data : null);
        }
        setError("");
        setChecked(new Date().toLocaleTimeString());
      } catch (e) {
        if (!ctrl.signal.aborted) {
          version.current = "";
          setValue(undefined);
          setError(e instanceof Error ? e.message : "Snapshot unavailable");
        }
      } finally {
        busy = false;
        if (!ctrl.signal.aborted && !selection && !document.hidden)
          timer = window.setTimeout(poll, 2000);
      }
    }
    void poll();
    document.addEventListener("visibilitychange", poll);
    return () => {
      ctrl.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [selection, conversation, project, paused, refresh]);
  function jump(revision: number) {
    if (!value || revision < 1 || revision > value.latest) return;
    setSelection({ task: value.task, revision });
    setPaused(false);
  }
  function follow() {
    setSelection(undefined);
    setPaused(false);
    setRefresh((n) => n + 1);
  }
  const matches = (a: unknown) =>
    !filter || JSON.stringify(a).toLowerCase().includes(filter.toLowerCase());
  const data =
    value && (!selection || value.revision === selection.revision)
      ? value
      : null;
  return (
    <div className="memory-content observer">
      <div className="observer-controls">
        <strong className="memory-eyebrow" role="status">
          {error
            ? "Unavailable"
            : selection
              ? "Pinned revision"
              : paused
                ? "Paused"
                : "Following · 2s"}{" "}
          {checked && " · " + checked}
        </strong>
        <div>
          <button
            className="memory-button"
            disabled={!data || data.revision <= 1}
            onClick={() => data && jump(data.revision - 1)}
          >
            ← Previous
          </button>
          {data && (
            <span className="memory-readonly">
              Rev {data.revision} / {data.latest}
            </span>
          )}
          <button
            className="memory-button"
            disabled={!data || data.revision >= data.latest}
            onClick={() => data && jump(data.revision + 1)}
          >
            Next →
          </button>
          <button
            className="memory-button"
            onClick={() => (paused || selection ? follow() : setPaused(true))}
          >
            {selection || paused ? "Follow latest" : "Pause"}
          </button>
        </div>
      </div>
      {error ? (
        <p role="alert">
          {error}{" "}
          <button className="memory-button" onClick={follow}>
            Retry
          </button>
        </p>
      ) : value === null ? (
        <p className="memory-muted">
          No saved SDEA task in this conversation yet. Start a task in Chat or
          select another conversation.
        </p>
      ) : !data ? (
        <p>Reading revision…</p>
      ) : (
        <>
          <section className="memory-card observer-intent">
            <div className="memory-section-heading">
              <h2>Information need</h2>
              <span>Task record · {data.status}</span>
            </div>
            <p>{data.intent}</p>
            {data.progress && (
              <div className="observer-progress">
                <div className="observer-metrics">
                  <span>
                    <b>{data.progress.fresh}</b> New results
                  </span>
                  <span>
                    <b>{data.progress.repeated}</b> Repeated results
                  </span>
                  <span data-alert={data.progress.unchangedRounds >= 2}>
                    <b>{data.progress.unchangedRounds}</b> Rounds without change
                  </span>
                  <span data-alert={!!data.progress.invalidated}>
                    <b>{data.progress.invalidated}</b> Newly historical
                  </span>
                </div>
                {data.progress.reasons.length > 0 && (
                  <p>Freshness review · {data.progress.reasons.join(" · ")}</p>
                )}
                {data.progress.check && (
                  <p className="observer-warning">
                    Last failed check ×{data.progress.check.count} ·{" "}
                    {data.progress.check.detail}
                  </p>
                )}
                {data.progress.extraction && (
                  <p>
                    Interpretation · {data.progress.extraction}
                    {data.progress.rejected?.length
                      ? " · " + data.progress.rejected.join(", ")
                      : ""}
                  </p>
                )}
                {data.progress.consumed && (
                  <p className="memory-muted">
                    Previous action retired after an attempt. Verify the outcome
                    below.
                  </p>
                )}
              </div>
            )}
            <div>
              <span className="memory-eyebrow">
                {data.progress ? "Next action" : "Saved next action"}
              </span>
              <p>{data.nextAction}</p>
            </div>
            <span className="memory-muted">
              {data.active} evidence{" "}
              {data.active === 1 ? "reference" : "references"} ·{" "}
              {data.rejections} rejected updates through this revision ·{" "}
              {data.pending} unconfirmed effects now
            </span>
            {!!data.rounds?.length && (
              <details>
                <summary>
                  Jump to retained evidence · last 100 references
                </summary>
                {data.rounds.map((round) => (
                  <button
                    key={round}
                    className="memory-button"
                    onClick={() => jump(round + 1)}
                  >
                    Round {round}
                  </button>
                ))}
              </details>
            )}
            {data.operations.map((o) => (
              <p key={o.id}>
                {o.id} · {o.status}
              </p>
            ))}
          </section>
          <div className="observer-controls">
            <p className="memory-muted">
              Latest saved task in this chat. A running record can remain after
              an interruption.{" "}
              {data.limited && "Preview limited by size or item count."}
            </p>
            <input
              type="search"
              aria-label="Filter this revision"
              placeholder="Filter this revision…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <div className="observer-grid">
            <section className="memory-card">
              <h2>Task notes · {data.noteCount}</h2>
              <p className="memory-muted">
                Candidate notes. Project scope allows later review. Recheck
                sources before relying on a finding.
              </p>
              {data.notes.filter(matches).map((n) => (
                <article key={n.key}>
                  <span className="memory-eyebrow">
                    {n.kind} · {n.scope}
                  </span>
                  {n.historical && (
                    <p className="observer-warning">
                      Historical source · verify again
                    </p>
                  )}
                  <p>{n.text}</p>
                  {n.sources.map((s) => (
                    <button
                      key={s}
                      title="Open the revision that recorded this result"
                      className="memory-button"
                      onClick={() => {
                        setFilter("");
                        jump(Number(s.slice(6).split(".")[0]) + 1);
                      }}
                    >
                      {s} ↗
                    </button>
                  ))}
                </article>
              ))}
            </section>
            <section className="memory-card">
              <h2>Round outcomes · {data.outcomes.length}</h2>
              <p className="memory-muted">
                Interpreted results or short previews for this revision.
              </p>
              {data.outcomes.filter(matches).map((o) => (
                <article key={o.source}>
                  <span className="memory-eyebrow">
                    {o.source} · {o.status}
                    {o.occurrences && o.occurrences > 1
                      ? " · Same result ×" + o.occurrences
                      : ""}
                  </span>
                  {o.receiptStatus && (
                    <p className="observer-warning">
                      Execution receipt · {o.receiptStatus} · check failed
                    </p>
                  )}
                  <h3>{o.action}</h3>
                  <p>Intent · {o.intent}</p>
                  <p>Expected · {o.expectedOutcome}</p>
                  <p>Result preview · {o.actualOutcome}</p>
                  {o.interpretation && (
                    <div className="observer-finding">
                      <span className="memory-eyebrow">
                        {[
                          o.interpretation.scope,
                          o.interpretation.kind ?? "finding",
                          o.interpretation.severity,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      <p>{o.interpretation.finding}</p>
                      <q>{o.interpretation.quote}</q>
                      <p className="memory-muted">
                        {[
                          ...(o.interpretation.domains ?? []),
                          ...(o.interpretation.tags ?? []),
                        ].join(" · ")}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </section>
            <section className="memory-card">
              <h2>Last retrieval · {data.recallCount}</h2>
              <p className="memory-muted">
                Read at revision {data.recallRevision}. Retrieval alone does not
                establish use.
              </p>
              {data.recalled.filter(matches).map((n, i) => (
                <article key={i}>
                  <span className="memory-eyebrow">
                    {n.kind} · {n.scope}
                  </span>
                  <p>{n.text}</p>
                  <p className="memory-muted">{n.sources.join(" · ")}</p>
                  <p>
                    {n.uses?.length
                      ? "Reported use · " +
                        n.uses.map((u) => u.replaceAll("_", " ")).join(", ")
                      : "No use reported at this revision"}
                  </p>
                  <button
                    className="memory-button"
                    onClick={() => onSearch(n.key)}
                  >
                    Find in store ↗
                  </button>
                </article>
              ))}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
