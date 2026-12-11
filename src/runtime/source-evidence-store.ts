import { isDeepStrictEqual } from "node:util";
import { createHash } from "node:crypto";
import type { Database } from "better-sqlite3";
import type { Artifact, Instant } from "../memory/knowledge/types.js";
import type { Utterance } from "../memory/knowledge/evidence-types.js";
import { asArtifactId } from "../memory/knowledge/ids.js";
import { asUtteranceId } from "../memory/knowledge/evidence.js";

/** Raw imported source owner, separate from semantic knowledge. Columns describe
 * source observations; no arbitrary metadata/payload JSON is accepted. */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS A008_source_artifact (
 id INTEGER PRIMARY KEY, partition_id INTEGER NOT NULL REFERENCES A008_semantic_partition(id),
 external_id TEXT NOT NULL, content_kind TEXT NOT NULL, locator TEXT NOT NULL, ingested_at TEXT,
 UNIQUE(partition_id,external_id)
);
CREATE TABLE IF NOT EXISTS A008_source_utterance (
 id INTEGER PRIMARY KEY, artifact_id INTEGER NOT NULL REFERENCES A008_source_artifact(id),
 external_id TEXT NOT NULL, speaker TEXT NOT NULL, act TEXT NOT NULL, content_kind TEXT NOT NULL,
 content TEXT NOT NULL, content_sha256 TEXT NOT NULL, asserted_at TEXT, ingested_at TEXT,
 UNIQUE(artifact_id,external_id)
);
`;
function known(value: Instant): string | null {
  return typeof value === "string" ? value : null;
}
function instant(value: string | null): Instant {
  return value === null ? { unknown: true } : value;
}
function digest(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}
export class SourceEvidenceStore {
  constructor(
    readonly database: Database,
    readonly partitionId: number,
  ) {
    if (
      !database
        .prepare("SELECT id FROM A008_semantic_partition WHERE id=?")
        .get(partitionId)
    )
      throw new Error("Unknown source partition");
    database.exec(SCHEMA);
  }
  registerArtifact(input: Artifact): number {
    return this.database
      .transaction(() => {
        const old = this.database
          .prepare(
            "SELECT id FROM A008_source_artifact WHERE partition_id=? AND external_id=?",
          )
          .get(this.partitionId, input.id) as { id: number } | undefined;
        if (old) {
          if (!isDeepStrictEqual(this.artifact(old.id), input))
            throw new Error(
              "Source identity already has different artifact metadata",
            );
          return old.id;
        }
        return Number(
          this.database
            .prepare(
              "INSERT INTO A008_source_artifact(partition_id,external_id,content_kind,locator,ingested_at) VALUES(?,?,?,?,?)",
            )
            .run(
              this.partitionId,
              input.id,
              input.contentKind,
              input.locator,
              known(input.ingestedAt),
            ).lastInsertRowid,
        );
      })
      .immediate();
  }
  artifact(id: number): Artifact {
    const row = this.database
      .prepare(
        "SELECT * FROM A008_source_artifact WHERE id=? AND partition_id=?",
      )
      .get(id, this.partitionId) as
      | {
          external_id: string;
          content_kind: Artifact["contentKind"];
          locator: string;
          ingested_at: string | null;
        }
      | undefined;
    if (!row) throw new Error("Unknown or inaccessible source artifact");
    return {
      id: asArtifactId(row.external_id),
      contentKind: row.content_kind,
      locator: row.locator,
      ingestedAt: instant(row.ingested_at),
    };
  }
  recordUtterance(input: Utterance): { id: number; version: string } {
    return this.database
      .transaction(() => {
        const artifact = this.database
          .prepare(
            "SELECT id FROM A008_source_artifact WHERE partition_id=? AND external_id=?",
          )
          .get(this.partitionId, input.artifactId) as
          { id: number } | undefined;
        if (!artifact)
          throw new Error("Source utterance requires its artifact");
        const existing = this.database
          .prepare(
            "SELECT u.id FROM A008_source_utterance u JOIN A008_source_artifact a ON a.id=u.artifact_id WHERE a.partition_id=? AND u.external_id=?",
          )
          .get(this.partitionId, input.id) as { id: number } | undefined;
        if (existing) {
          if (!isDeepStrictEqual(this.utterance(existing.id), input))
            throw new Error(
              "Source identity already has different utterance content",
            );
          return { id: existing.id, version: digest(input.content) };
        }
        const version = digest(input.content);
        const id = Number(
          this.database
            .prepare(
              "INSERT INTO A008_source_utterance(artifact_id,external_id,speaker,act,content_kind,content,content_sha256,asserted_at,ingested_at) VALUES(?,?,?,?,?,?,?,?,?)",
            )
            .run(
              artifact.id,
              input.id,
              input.speaker,
              input.act,
              input.contentKind,
              input.content,
              version,
              known(input.assertedAt),
              known(input.ingestedAt),
            ).lastInsertRowid,
        );
        return { id, version };
      })
      .immediate();
  }
  utterance(id: number, expectedVersion?: string): Utterance {
    const row = this.database
      .prepare(
        `SELECT u.*,a.external_id AS artifact_external_id FROM A008_source_utterance u
   JOIN A008_source_artifact a ON a.id=u.artifact_id WHERE u.id=? AND a.partition_id=?`,
      )
      .get(id, this.partitionId) as
      | {
          external_id: string;
          artifact_external_id: string;
          speaker: string;
          act: Utterance["act"];
          content_kind: Utterance["contentKind"];
          content: string;
          content_sha256: string;
          asserted_at: string | null;
          ingested_at: string | null;
        }
      | undefined;
    if (!row) throw new Error("Unknown or inaccessible source utterance");
    if (
      digest(row.content) !== row.content_sha256 ||
      (expectedVersion !== undefined && row.content_sha256 !== expectedVersion)
    )
      throw new Error("Source content version mismatch");
    return {
      id: asUtteranceId(row.external_id),
      speaker: row.speaker,
      act: row.act,
      contentKind: row.content_kind,
      content: row.content,
      assertedAt: instant(row.asserted_at),
      ingestedAt: instant(row.ingested_at),
      artifactId: asArtifactId(row.artifact_external_id),
    };
  }
}
