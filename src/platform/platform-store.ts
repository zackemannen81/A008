import { createHash, randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import type { Database as BetterSqliteDatabase } from "better-sqlite3";
import {
  chatContentSchema,
  promptImageAttachmentSchema,
  sessionParametersSchema,
} from "../../packages/protocol/src/index.js";
import type { ChatContent } from "../core/types.js";
import {
  validateRunContinuationState,
  validateContinuationRecovery,
  type RunContinuationCheckpointWrite,
  type RunContinuationRecovery,
  type RunContinuationState,
} from "../core/chat-continuation.js";
import type { GuiRunActivity } from "./gui-run-session.js";
import { continuationArtifactPaths, inspectContinuationWorkspace, type ContinuationWorkspaceEvidence } from "./continuation-workspace.js";
import type { SessionProcessIdentity } from "./session-process.js";
import {
  parseRuntimeId,
  RuntimeIdentityFactory,
} from "../identity/runtime-id.js";
import {
  PLATFORM_SQLITE_SCHEMA,
  PLATFORM_SQLITE_SCHEMA_VERSION,
  SESSION_PROCESS_SCHEMA,
} from "./sqlite-schema.js";
import type {
  AcceptPlatformRun,
  AcceptedPlatformRun,
  CancelPlatformRun,
  ClaimedPlatformRun,
  ClaimPlatformRun,
  CommitPlatformAnswer,
  CreatePlatformConversation,
  ConfigurePlatformSession,
  FailPlatformRun,
  LeaseWrite,
  ListPlatformRuns,
  PlatformConversation,
  PlatformContinuationCheckpoint,
  PlatformContinuationSourceBinding,
  BindPlatformContinuationSourceInteraction,
  PlatformEffectStatus,
  PlatformEvent,
  PlatformEventPage,
  PlatformEventType,
  PlatformLease,
  PlatformMemoryStatus,
  PlatformMessage,
  PlatformRun,
  PlatformRunStatus,
  PlatformScope,
  PlatformSessionConfiguration,
  RecordMemoryOutcome,
  RenewPlatformLease,
  SavePlatformContinuationCheckpoint,
} from "./types.js";

const TERMINAL_RUN_STATUSES = new Set<PlatformRunStatus>([
  "succeeded",
  "failed",
  "cancelled",
]);
const MAX_CONVERSATION_MESSAGES = 10_000;

interface ConversationRow {
  readonly id: string;
  readonly tenant_id: string;
  readonly project_id: string;
  readonly workspace_id: string;
  readonly title: string;
  readonly created_at: number;
  readonly updated_at: number;
  readonly revision: number;
}

interface MessageRow {
  readonly id: string;
  readonly role: "user" | "assistant";
  readonly content_json: string;
  readonly created_at: number;
  readonly run_id: string | null;
}

interface RunRow {
  readonly id: string;
  readonly tenant_id: string;
  readonly project_id: string;
  readonly conversation_id: string;
  readonly workspace_id: string;
  readonly principal_id: string;
  readonly command_id: string;
  readonly model: string;
  readonly status: PlatformRunStatus;
  readonly revision: number;
  readonly created_at: number;
  readonly updated_at: number;
  readonly lease_generation: number;
  readonly lease_owner_token: string | null;
  readonly lease_expires_at: number | null;
  readonly dispatch_recorded: number;
  readonly effect_status: PlatformEffectStatus;
  readonly answer_status: PlatformRun["answerStatus"];
  readonly memory_status: PlatformMemoryStatus;
  readonly error_code: string | null;
  readonly error_message: string | null;
}

interface ReceiptRow {
  readonly payload_digest: string;
  readonly run_id: string;
}

interface SessionConfigRow {
  readonly model: string;
  readonly parameters_json: string | null;
}
interface RunInputRow {
  readonly attachment_json: string | null;
}

interface EventRow {
  readonly cursor: number;
  readonly tenant_id: string;
  readonly project_id: string;
  readonly conversation_id: string;
  readonly run_id: string | null;
  readonly type: PlatformEventType;
  readonly resource_revision: number;
  readonly created_at: number;
}

export class PlatformStoreError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "PlatformStoreError";
    this.code = code;
  }
}

export interface PlatformStoreOptions {
  readonly filename: string;
  readonly clock?: () => number;
  readonly identityFactory?: RuntimeIdentityFactory;
  readonly idFactory?: () => string;
  readonly database?: BetterSqliteDatabase;
}

/**
 * The first durable platform owner. It stores only conversation/run state,
 * receipts and outbox notifications; it never opens or writes knowledge tables.
 */
export class PlatformStore {
  readonly filename: string;
  readonly schemaVersion = PLATFORM_SQLITE_SCHEMA_VERSION;
  readonly #database: BetterSqliteDatabase;
  readonly #ownsDatabase: boolean;
  readonly #clock: () => number;
  readonly #identityFactory: RuntimeIdentityFactory;
  readonly #idFactory: () => string;
  #closed = false;

  constructor(options: PlatformStoreOptions) {
    this.filename = options.filename;
    this.#database = options.database ?? new Database(options.filename);
    this.#ownsDatabase = options.database === undefined;
    this.#clock = options.clock ?? Date.now;
    this.#identityFactory =
      options.identityFactory ?? new RuntimeIdentityFactory();
    this.#idFactory = options.idFactory ?? randomUUID;
    try {
      this.#database.pragma("foreign_keys = ON");
      this.#database.pragma("busy_timeout = 5000");
      this.#initializeSchema();
    } catch (error) {
      if (this.#ownsDatabase) this.#database.close();
      throw error;
    }
  }

  createConversation(
    scope: PlatformScope,
    input: CreatePlatformConversation,
  ): PlatformConversation {
    this.#requireOpen();
    this.#validateScope(scope);
    const title = this.#bounded(input.title, "title", 1, 200);
    const workspaceId = this.#bounded(
      input.workspaceId ?? "legacy-unbound",
      "workspaceId",
      1,
      256,
    );
    if (input.parameters !== undefined && input.model === undefined)
      throw new PlatformStoreError(
        "INVALID_REQUEST",
        "Session parameters require an explicit model.",
      );
    const model =
      input.model === undefined
        ? undefined
        : this.#bounded(input.model, "model", 1, 256);
    const parameters =
      input.parameters === undefined
        ? undefined
        : sessionParametersSchema.parse(input.parameters);
    const id = parseRuntimeId(
      input.id ?? this.#identityFactory.create("conversation"),
      "conversation",
    );
    const now = this.#now();
    this.#immediate(() => {
      this.#database
        .prepare(
          `INSERT INTO A008_platform_conversations
           (id, tenant_id, project_id, workspace_id, title, created_at, updated_at, revision)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
        )
        .run(id, scope.tenantId, scope.projectId, workspaceId, title, now, now);
      if (model !== undefined)
        this.#database
          .prepare(
            `INSERT INTO A008_session_config (session_id, model, parameters_json)
             VALUES (?, ?, ?)`,
          )
          .run(
            id,
            model,
            parameters === undefined ? null : JSON.stringify(parameters),
          );
      this.#appendEvent(scope, id, null, "conversation.created", 0, now);
    });
    return this.#conversation(scope, id);
  }

  listConversations(scope: PlatformScope): readonly PlatformConversation[] {
    this.#requireOpen();
    this.#validateScope(scope);
    const rows = this.#database
      .prepare(
        `SELECT id FROM A008_platform_conversations
         WHERE tenant_id = ? AND project_id = ? ORDER BY updated_at DESC, id`,
      )
      .all(scope.tenantId, scope.projectId) as { readonly id: string }[];
    return rows.map((row) => this.#conversation(scope, row.id));
  }

  getConversation(
    scope: PlatformScope,
    conversationId: string,
  ): PlatformConversation {
    this.#requireOpen();
    this.#validateScope(scope);
    return this.#conversation(scope, conversationId);
  }

  getSessionConfiguration(
    scope: PlatformScope,
    conversationId: string,
  ): PlatformSessionConfiguration | undefined {
    this.#requireOpen();
    this.#validateScope(scope);
    const id = parseRuntimeId(conversationId, "conversation");
    this.#conversationRow(scope, id);
    const row = this.#database
      .prepare(
        `SELECT model, parameters_json FROM A008_session_config WHERE session_id = ?`,
      )
      .get(id) as SessionConfigRow | undefined;
    if (row === undefined) return undefined;
    return {
      model: row.model,
      ...(row.parameters_json === null
        ? {}
        : { parameters: sessionParametersSchema.parse(JSON.parse(row.parameters_json)) }),
    };
  }

  configureSession(
    scope: PlatformScope,
    input: ConfigurePlatformSession,
  ): PlatformConversation {
    this.#requireOpen();
    this.#validateScope(scope);
    const conversationId = parseRuntimeId(input.conversationId, "conversation");
    const model = this.#bounded(input.model, "model", 1, 256);
    const parameters = sessionParametersSchema.parse(input.parameters);
    this.#safeInteger(input.expectedRevision, "expectedRevision");
    const now = this.#now();
    this.#immediate(() => {
      const conversation = this.#conversationRow(scope, conversationId);
      if (conversation.revision !== input.expectedRevision)
        throw new PlatformStoreError(
          "REVISION_CONFLICT",
          "Conversation revision does not match.",
        );
      const active = this.#database
        .prepare(
          `SELECT id FROM A008_platform_runs
           WHERE tenant_id = ? AND project_id = ? AND conversation_id = ?
             AND status IN ('queued', 'running', 'cancel_requested') LIMIT 1`,
        )
        .get(scope.tenantId, scope.projectId, conversationId) as
        | { readonly id: string }
        | undefined;
      if (active !== undefined)
        throw new PlatformStoreError(
          "CONVERSATION_BUSY",
          "Cannot configure a session while it has an active run.",
        );
      this.#database
        .prepare(
          `INSERT INTO A008_session_config (session_id, model, parameters_json)
           VALUES (?, ?, ?)
           ON CONFLICT(session_id) DO UPDATE SET
             model = excluded.model, parameters_json = excluded.parameters_json`,
        )
        .run(conversationId, model, JSON.stringify(parameters));
      const revision = conversation.revision + 1;
      this.#database
        .prepare(
          `UPDATE A008_platform_conversations SET revision = ?, updated_at = ? WHERE id = ?`,
        )
        .run(revision, now, conversationId);
      this.#appendEvent(
        scope,
        conversationId,
        null,
        "conversation.updated",
        revision,
        now,
      );
    });
    return this.#conversation(scope, conversationId);
  }

  /**
   * Read-only command receipt check. It uses the same canonical digest as
   * `acceptRun` and never inserts a conversation, message, run, or event.
   */
  lookupRunReceipt(
    scope: PlatformScope,
    input: AcceptPlatformRun,
  ): AcceptedPlatformRun | undefined {
    this.#requireOpen();
    this.#validateScope(scope);
    const canonical = this.#canonicalRunCreate(input);
    return this.#matchingReceipt(
      scope,
      canonical.commandId,
      canonical.payloadDigest,
    );
  }

  acceptRun(
    scope: PlatformScope,
    input: AcceptPlatformRun,
  ): AcceptedPlatformRun {
    this.#requireOpen();
    this.#validateScope(scope);
    const canonical = this.#canonicalRunCreate(input);
    const conversationId = canonical.conversationId;
    const commandId = canonical.commandId;
    const model = canonical.model;
    const text = canonical.text;
    const attachment = canonical.attachment;
    const payloadDigest = canonical.payloadDigest;
    const runId = this.#opaqueId(input.runId, "runId", "run");
    const messageId = this.#opaqueId(input.messageId, "messageId", "message");
    const now = this.#now();
    let accepted: AcceptedPlatformRun | undefined;

    this.#immediate(() => {
      const replay = this.#matchingReceipt(scope, commandId, payloadDigest);
      if (replay !== undefined) {
        accepted = replay;
        return;
      }

      const conversation = this.#conversationRow(scope, conversationId);
      const config = this.#database
        .prepare(`SELECT model, parameters_json FROM A008_session_config WHERE session_id = ?`)
        .get(conversationId) as SessionConfigRow | undefined;
      if (config !== undefined && config.model !== model)
        throw new PlatformStoreError(
          "INVALID_REQUEST",
          "Run model does not match the durable session model.",
        );
      if (conversation.revision !== canonical.expectedRevision) {
        throw new PlatformStoreError(
          "REVISION_CONFLICT",
          "Conversation revision does not match.",
        );
      }
      const active = this.#database
        .prepare(
          `SELECT id FROM A008_platform_runs
           WHERE tenant_id = ? AND project_id = ? AND conversation_id = ?
             AND status IN ('queued', 'running', 'cancel_requested') LIMIT 1`,
        )
        .get(scope.tenantId, scope.projectId, conversationId) as
        { readonly id: string } | undefined;
      if (active !== undefined) {
        throw new PlatformStoreError(
          "CONVERSATION_BUSY",
          "Conversation already has a nonterminal writing run.",
        );
      }
      const messageCount = this.#database
        .prepare(
          "SELECT count(*) AS count FROM A008_platform_messages WHERE conversation_id = ?",
        )
        .get(conversationId) as { readonly count: number };
      // Reserve one slot for the accepted user message and one for its only answer.
      if (messageCount.count > MAX_CONVERSATION_MESSAGES - 2) {
        throw new PlatformStoreError(
          "CAPACITY_EXCEEDED",
          "Conversation has no bounded snapshot capacity for another run and answer.",
        );
      }

      const nextConversationRevision = conversation.revision + 1;
      const memoryStatus: PlatformMemoryStatus =
        input.memoryRequested === true ? "pending" : "not_requested";
      this.#database
        .prepare(
          `INSERT INTO A008_platform_messages
           (id, conversation_id, role, content_json, created_at, run_id)
           VALUES (?, ?, 'user', ?, ?, ?)`,
        )
        .run(messageId, conversationId, JSON.stringify(text), now, runId);
      this.#database
        .prepare(
          `UPDATE A008_platform_conversations SET revision = ?, updated_at = ? WHERE id = ?`,
        )
        .run(nextConversationRevision, now, conversationId);
      this.#database
        .prepare(
          `INSERT INTO A008_platform_runs
           (id, tenant_id, project_id, conversation_id, workspace_id, principal_id, command_id, model,
            status, revision, created_at, updated_at, lease_generation, dispatch_recorded,
            effect_status, answer_status, memory_status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'queued', 0, ?, ?, 0, 0, 'none', 'pending', ?)`,
        )
        .run(
          runId,
          scope.tenantId,
          scope.projectId,
          conversationId,
          conversation.workspace_id,
          scope.principalId,
          commandId,
          model,
          now,
          now,
          memoryStatus,
        );
      if (config === undefined)
        this.#database
          .prepare(
            `INSERT INTO A008_session_config (session_id, model, parameters_json) VALUES (?, ?, NULL)`,
          )
          .run(conversationId, model);
      if (attachment !== undefined)
        this.#database
          .prepare(
            `INSERT INTO A008_run_input (run_id, attachment_json) VALUES (?, ?)`,
          )
          .run(runId, JSON.stringify(attachment));
      this.#database
        .prepare(
          `INSERT INTO A008_platform_command_receipts
           (tenant_id, principal_id, command_id, operation, payload_digest, run_id, created_at)
           VALUES (?, ?, ?, 'run.create', ?, ?, ?)`,
        )
        .run(
          scope.tenantId,
          scope.principalId,
          commandId,
          payloadDigest,
          runId,
          now,
        );
      this.#appendEvent(scope, conversationId, runId, "run.queued", 0, now);
      this.#appendEvent(
        scope,
        conversationId,
        runId,
        "conversation.updated",
        nextConversationRevision,
        now,
      );
      accepted = { run: this.#run(scope, runId), replayed: false };
    });
    return accepted!;
  }

  getRun(scope: PlatformScope, runId: string): PlatformRun {
    this.#requireOpen();
    this.#validateScope(scope);
    return this.#run(scope, runId);
  }

  /** Scoped recovery/queue inspection. It deliberately exposes no scheduler. */
  listRuns(
    scope: PlatformScope,
    input: ListPlatformRuns = {},
  ): readonly PlatformRun[] {
    this.#requireOpen();
    this.#validateScope(scope);
    const statuses = input.statuses;
    if (statuses !== undefined && statuses.length === 0) return [];
    if (
      statuses !== undefined &&
      statuses.some((status) => !isRunStatus(status))
    ) {
      throw new PlatformStoreError(
        "INVALID_REQUEST",
        "Run status filter contains an unsupported status.",
      );
    }
    const filter =
      statuses === undefined
        ? ""
        : ` AND status IN (${statuses.map(() => "?").join(", ")})`;
    const rows = this.#database
      .prepare(
        `SELECT * FROM A008_platform_runs WHERE tenant_id = ? AND project_id = ?${filter}
         ORDER BY created_at, id`,
      )
      .all(scope.tenantId, scope.projectId, ...(statuses ?? [])) as RunRow[];
    return rows.map((row) => this.#run(scope, row.id));
  }

  claimRun(scope: PlatformScope, input: ClaimPlatformRun): ClaimedPlatformRun {
    this.#requireOpen();
    this.#validateScope(scope);
    const ownerToken = this.#bounded(input.ownerToken, "ownerToken", 1, 256);
    this.#positiveInteger(input.leaseDurationMs, "leaseDurationMs");
    const now = this.#now();
    let result: ClaimedPlatformRun | undefined;
    this.#immediate(() => {
      const run = this.#runRow(scope, input.runId);
      if (run.status !== "queued") {
        throw new PlatformStoreError(
          "LEASE_LOST",
          "Only a queued run can be claimed.",
        );
      }
      const generation = run.lease_generation + 1;
      const expiresAt = now + input.leaseDurationMs;
      const revision = run.revision + 1;
      this.#database
        .prepare(
          `UPDATE A008_platform_runs
           SET status = 'running', revision = ?, updated_at = ?, lease_generation = ?,
               lease_owner_token = ?, lease_expires_at = ? WHERE id = ?`,
        )
        .run(revision, now, generation, ownerToken, expiresAt, run.id);
      this.#appendEvent(
        scope,
        run.conversation_id,
        run.id,
        "run.updated",
        revision,
        now,
      );
      result = {
        run: this.#run(scope, run.id),
        lease: { runId: run.id, ownerToken, generation, expiresAt },
      };
    });
    return result!;
  }

  renewLease(scope: PlatformScope, input: RenewPlatformLease): PlatformLease {
    this.#requireOpen();
    this.#validateScope(scope);
    this.#positiveInteger(input.leaseDurationMs, "leaseDurationMs");
    const now = this.#now();
    let lease: PlatformLease | undefined;
    this.#immediate(() => {
      const run = this.#currentLease(scope, input, now);
      const expiresAt = now + input.leaseDurationMs;
      this.#database
        .prepare(
          "UPDATE A008_platform_runs SET lease_expires_at = ? WHERE id = ?",
        )
        .run(expiresAt, run.id);
      lease = {
        runId: run.id,
        ownerToken: input.ownerToken,
        generation: input.generation,
        expiresAt,
      };
    });
    return lease!;
  }

  recordDispatch(scope: PlatformScope, input: LeaseWrite): PlatformRun {
    return this.#leaseTransition(scope, input, "running", (run, now) => {
      const revision = run.revision + 1;
      this.#database
        .prepare(
          `UPDATE A008_platform_runs SET dispatch_recorded = 1, effect_status = 'unknown',
           revision = ?, updated_at = ? WHERE id = ?`,
        )
        .run(revision, now, run.id);
      this.#appendEvent(
        scope,
        run.conversation_id,
        run.id,
        "run.updated",
        revision,
        now,
      );
    });
  }

  commitAnswer(scope: PlatformScope, input: CommitPlatformAnswer): PlatformRun {
    this.#requireOpen();
    this.#validateScope(scope);
    const content = chatContentSchema.parse(input.content) as ChatContent;
    const messageId = this.#opaqueId(input.messageId, "messageId", "message");
    const now = this.#now();
    let result: PlatformRun | undefined;
    this.#immediate(() => {
      const run = this.#currentLease(scope, input, now);
      this.#requireRevision(run, input.expectedRevision);
      if (run.status !== "running" && run.status !== "cancel_requested") {
        throw new PlatformStoreError(
          "REVISION_CONFLICT",
          "Only a running or cancellation-requested run can commit an answer.",
        );
      }
      const conversation = this.#conversationRow(scope, run.conversation_id);
      const conversationRevision = conversation.revision + 1;
      const revision = run.revision + 1;
      this.#database
        .prepare(
          `INSERT INTO A008_platform_messages
           (id, conversation_id, role, content_json, created_at, run_id)
           VALUES (?, ?, 'assistant', ?, ?, ?)`,
        )
        .run(
          messageId,
          run.conversation_id,
          JSON.stringify(content),
          now,
          run.id,
        );
      this.#database
        .prepare(
          "UPDATE A008_platform_conversations SET revision = ?, updated_at = ? WHERE id = ?",
        )
        .run(conversationRevision, now, run.conversation_id);
      this.#database
        .prepare(
          `UPDATE A008_platform_runs
           SET status = 'succeeded', revision = ?, updated_at = ?, lease_owner_token = NULL,
               lease_expires_at = NULL, effect_status = 'known', answer_status = 'completed'
           WHERE id = ?`,
        )
        .run(revision, now, run.id);
      this.#appendEvent(
        scope,
        run.conversation_id,
        run.id,
        "run.updated",
        revision,
        now,
      );
      this.#appendEvent(
        scope,
        run.conversation_id,
        run.id,
        "conversation.updated",
        conversationRevision,
        now,
      );
      result = this.#run(scope, run.id);
    });
    return result!;
  }

  failRun(scope: PlatformScope, input: FailPlatformRun): PlatformRun {
    this.#requireOpen();
    this.#validateScope(scope);
    const code = this.#bounded(input.error.code, "error.code", 1, 128);
    const message = this.#bounded(
      input.error.message,
      "error.message",
      1,
      1024,
    );
    return this.#leaseTransition(scope, input, "running", (run, now) => {
      // failRun means the active owner received a definite failure outcome.
      // A dispatched model request can therefore move from provisional
      // "unknown" to "known" here. Process/IPC loss never calls failRun.
      const revision = run.revision + 1;
      this.#database
        .prepare(
          `UPDATE A008_platform_runs SET status = 'failed', revision = ?, updated_at = ?,
             lease_owner_token = NULL, lease_expires_at = NULL, effect_status = 'known',
             answer_status = 'failed', error_code = ?, error_message = ? WHERE id = ?`,
        )
        .run(revision, now, code, message, run.id);
      this.#appendEvent(
        scope,
        run.conversation_id,
        run.id,
        "run.updated",
        revision,
        now,
      );
    });
  }

  requestCancel(scope: PlatformScope, input: CancelPlatformRun): PlatformRun {
    this.#requireOpen();
    this.#validateScope(scope);
    this.#safeInteger(input.expectedRevision, "expectedRevision");
    const now = this.#now();
    let result: PlatformRun | undefined;
    this.#immediate(() => {
      const run = this.#runRow(scope, input.runId);
      if (TERMINAL_RUN_STATUSES.has(run.status)) {
        result = this.#run(scope, run.id);
        return;
      }
      if (run.status === "needs_reconciliation") {
        throw new PlatformStoreError(
          "NEEDS_RECONCILIATION",
          "A run with an unknown effect cannot be cancelled without reconciliation.",
        );
      }
      this.#requireRevision(run, input.expectedRevision);
      const status: PlatformRunStatus =
        run.status === "queued" ? "cancelled" : "cancel_requested";
      this.#advanceContinuationFence(run.id);
      const revision = run.revision + 1;
      this.#database
        .prepare(
          `UPDATE A008_platform_runs SET status = ?, revision = ?, updated_at = ?,
           lease_owner_token = CASE WHEN ? = 'cancelled' THEN NULL ELSE lease_owner_token END,
           lease_expires_at = CASE WHEN ? = 'cancelled' THEN NULL ELSE lease_expires_at END
           WHERE id = ?`,
        )
        .run(status, revision, now, status, status, run.id);
      this.#appendEvent(
        scope,
        run.conversation_id,
        run.id,
        "run.updated",
        revision,
        now,
      );
      result = this.#run(scope, run.id);
    });
    return result!;
  }

  confirmCancellation(scope: PlatformScope, input: LeaseWrite): PlatformRun {
    return this.#leaseTransition(
      scope,
      input,
      "cancel_requested",
      (run, now) => {
        if (run.effect_status === "unknown") {
          throw new PlatformStoreError(
            "NEEDS_RECONCILIATION",
            "An unknown dispatched effect cannot be confirmed as cancelled.",
          );
        }
        const revision = run.revision + 1;
        this.#database
          .prepare(
            `UPDATE A008_platform_runs SET status = 'cancelled', revision = ?, updated_at = ?,
             lease_owner_token = NULL, lease_expires_at = NULL WHERE id = ?`,
          )
          .run(revision, now, run.id);
        this.#appendEvent(
          scope,
          run.conversation_id,
          run.id,
          "run.updated",
          revision,
          now,
        );
      },
    );
  }

  recordMemoryOutcome(
    scope: PlatformScope,
    input: RecordMemoryOutcome,
  ): PlatformRun {
    this.#requireOpen();
    this.#validateScope(scope);
    const allowed = new Set<PlatformMemoryStatus>([
      "completed",
      "failed",
      "unknown",
    ]);
    if (!allowed.has(input.status)) {
      throw new PlatformStoreError(
        "INVALID_REQUEST",
        "Memory outcome must be completed, failed, or unknown.",
      );
    }
    const now = this.#now();
    let result: PlatformRun | undefined;
    this.#immediate(() => {
      const run = this.#runRow(scope, input.runId);
      this.#requireRevision(run, input.expectedRevision);
      if (run.answer_status !== "completed") {
        throw new PlatformStoreError(
          "REVISION_CONFLICT",
          "Memory outcome is recorded only after the answer is committed.",
        );
      }
      const revision = run.revision + 1;
      this.#database
        .prepare(
          "UPDATE A008_platform_runs SET memory_status = ?, revision = ?, updated_at = ? WHERE id = ?",
        )
        .run(input.status, revision, now, run.id);
      this.#appendEvent(
        scope,
        run.conversation_id,
        run.id,
        "run.updated",
        revision,
        now,
      );
      result = this.#run(scope, run.id);
    });
    return result!;
  }

  /** Requeues only verified pre-dispatch work; dispatched uncertainty stays blocked. */
  recoverExpiredLeases(scope: PlatformScope): readonly PlatformRun[] {
    this.#requireOpen();
    this.#validateScope(scope);
    const now = this.#now();
    const recovered: PlatformRun[] = [];
    this.#immediate(() => {
      const rows = this.#database
        .prepare(
          `SELECT * FROM A008_platform_runs
           WHERE tenant_id = ? AND project_id = ? AND status IN ('running', 'cancel_requested')
             AND lease_expires_at IS NOT NULL AND lease_expires_at <= ?`,
        )
        .all(scope.tenantId, scope.projectId, now) as RunRow[];
      for (const run of rows) {
        const status: PlatformRunStatus =
          run.dispatch_recorded === 1
            ? "needs_reconciliation"
            : run.status === "cancel_requested"
              ? "cancelled"
              : "queued";
        const revision = run.revision + 1;
        this.#database
          .prepare(
            `UPDATE A008_platform_runs SET status = ?, revision = ?, updated_at = ?,
             lease_owner_token = NULL, lease_expires_at = NULL WHERE id = ?`,
          )
          .run(status, revision, now, run.id);
        this.#appendEvent(
          scope,
          run.conversation_id,
          run.id,
          "run.updated",
          revision,
          now,
        );
        recovered.push(this.#run(scope, run.id));
      }
    });
    return recovered;
  }

  readEvents(
    scope: PlatformScope,
    input: { readonly after?: number; readonly limit?: number } = {},
  ): PlatformEventPage {
    this.#requireOpen();
    this.#validateScope(scope);
    const after = input.after ?? 0;
    const limit = input.limit ?? 100;
    this.#safeInteger(after, "after");
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1000) {
      throw new PlatformStoreError(
        "INVALID_REQUEST",
        "Event limit must be a safe integer from 1 through 1000.",
      );
    }
    const rows = this.#database
      .prepare(
        `SELECT * FROM A008_platform_events
         WHERE tenant_id = ? AND project_id = ? AND cursor > ? ORDER BY cursor LIMIT ?`,
      )
      .all(scope.tenantId, scope.projectId, after, limit + 1) as EventRow[];
    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const events = pageRows.map(eventFromRow);
    return { events, nextCursor: events.at(-1)?.cursor ?? after, hasMore };
  }

  close(): void {
    if (this.#closed) return;
    this.#closed = true;
    if (this.#ownsDatabase) this.#database.close();
  }

  recordSessionIdentity(
    scope: PlatformScope,
    identity: SessionProcessIdentity,
  ): void {
    const conversation = this.#conversationRow(scope, identity.sessionId);
    if (conversation.workspace_id !== identity.workspaceId)
      throw new PlatformStoreError(
        "INVALID_REQUEST",
        "Session workspace mismatch.",
      );
    this.#database
      .prepare(
        "INSERT INTO A008_session_instances VALUES (?, ?) ON CONFLICT(session_id) DO UPDATE SET identity_json = excluded.identity_json",
      )
      .run(identity.sessionId, JSON.stringify(identity));
  }

  sessionIdentity(
    scope: PlatformScope,
    sessionId: string,
  ): SessionProcessIdentity | undefined {
    this.#conversationRow(scope, sessionId);
    const row = this.#database
      .prepare(
        "SELECT identity_json FROM A008_session_instances WHERE session_id = ?",
      )
      .get(sessionId) as { identity_json: string } | undefined;
    return row
      ? (JSON.parse(row.identity_json) as SessionProcessIdentity)
      : undefined;
  }

  bindContinuationSourceInteraction(
    scope: PlatformScope,
    input: BindPlatformContinuationSourceInteraction,
  ): void {
    this.#requireOpen();
    this.#validateScope(scope);
    const run = this.#runRow(scope, input.runId);
    const sourceRef = this.#bounded(input.interaction.id, "sourceRef", 1, 300);
    const separator = sourceRef.lastIndexOf(":");
    const runtimeRunId =
      separator < 1 ? "" : sourceRef.slice(0, separator);
    const sourceSequence = this.#sourceSequence(sourceRef);
    if (sourceRef !== `${runtimeRunId}:${sourceSequence}`) {
      throw new PlatformStoreError(
        "INVALID_REQUEST",
        "Source reference is not a Task 1 interaction ID.",
      );
    }
    this.#validateContinuationBinding(run, {
      runId: input.runId,
      turnId: input.turnId,
      workspaceId: input.workspaceId,
      runtimeRunId,
    });
    const assistantCallIds = [...(input.interaction.executedTools ?? []).map(item => this.#bounded(item.call.id, "toolCallId", 1, 256)), ...input.interaction.messages.flatMap((message) =>
      message.role === "assistant" && "toolCalls" in message
        ? message.toolCalls.map((call) =>
            this.#bounded(call.id, "toolCallId", 1, 256),
          )
        : [],
    )];
    const resultCallIds = [...(input.interaction.executedTools ?? []).map(item => this.#bounded(item.call.id, "toolCallId", 1, 256)), ...input.interaction.messages.flatMap((message) =>
      message.role === "tool"
        ? [this.#bounded(message.toolCallId, "toolCallId", 1, 256)]
        : [],
    )];
    if (
      assistantCallIds.length === 0 ||
      new Set(assistantCallIds).size !== assistantCallIds.length ||
      assistantCallIds.length !== resultCallIds.length ||
      assistantCallIds.some((id) => !resultCallIds.includes(id))
    ) {
      throw new PlatformStoreError(
        "INVALID_REQUEST",
        "Task 1 interaction must contain one retained result for every distinct tool call.",
      );
    }
    this.#immediate(() => {
      const events = assistantCallIds.map((toolCallId) => {
        const eventCursor = this.#latestTerminalToolEventCursor(run.id, toolCallId);
        if (eventCursor === undefined) {
          throw new PlatformStoreError(
            "INVALID_REQUEST",
            "Source tool is not retained terminal raw evidence for this run.",
          );
        }
        return { toolCallId, eventCursor };
      });
      const existing = this.#database.prepare(
        `SELECT e.tool_call_id
         FROM A008_run_continuation_sources AS s
         LEFT JOIN A008_run_continuation_source_events AS e
           ON e.run_id = s.run_id AND e.turn_id = s.turn_id
          AND e.workspace_id = s.workspace_id
          AND e.runtime_run_id = s.runtime_run_id
          AND e.source_ref = s.source_ref
         WHERE s.run_id = ? AND s.turn_id = ? AND s.workspace_id = ?
           AND s.runtime_run_id = ? AND s.source_ref = ?
         ORDER BY e.tool_call_id`,
      ).all(
        run.id,
        input.turnId,
        input.workspaceId,
        runtimeRunId,
        sourceRef,
      ) as { tool_call_id: string | null }[];
      if (existing.length > 0) {
        const existingIds = existing
          .flatMap((row) => row.tool_call_id === null ? [] : [row.tool_call_id])
          .sort();
        const intendedIds = [...assistantCallIds].sort();
        if (JSON.stringify(existingIds) !== JSON.stringify(intendedIds)) {
          throw new PlatformStoreError(
            "INVALID_REQUEST",
            "Continuation source reference is already bound to different raw evidence.",
          );
        }
        return;
      }
      this.#database.prepare(
        `INSERT INTO A008_run_continuation_sources
         (run_id, turn_id, workspace_id, runtime_run_id, source_ref) VALUES (?, ?, ?, ?, ?)`,
      ).run(run.id, input.turnId, input.workspaceId, runtimeRunId, sourceRef);
      const insert = this.#database.prepare(
        `INSERT INTO A008_run_continuation_source_events
         (run_id, turn_id, workspace_id, runtime_run_id, source_ref, tool_call_id, event_cursor)
         VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
      );
      for (const event of events) {
        insert.run(
          run.id,
          input.turnId,
          input.workspaceId,
          runtimeRunId,
          sourceRef,
          event.toolCallId,
          event.eventCursor,
        );
      }
    });
  }

  saveContinuationCheckpoint(
    scope: PlatformScope,
    input: SavePlatformContinuationCheckpoint,
    pendingJournal = false,
  ): PlatformContinuationCheckpoint {
    this.#requireOpen();
    this.#validateScope(scope);
    const now = this.#now();
    let saved: PlatformContinuationCheckpoint | undefined;
    this.#immediate(() => {
      const run = this.#runRow(scope, input.runId);
      this.#validateContinuationBinding(run, input);
      const bindings = this.#continuationBindings(run.id, input.turnId, input.workspaceId, input.runtimeRunId);
      const validSourceRefs = new Set(bindings.keys());
      const state = validateRunContinuationState(input.state, {
        runId: input.runtimeRunId,
        validSourceRefs,
        maximumBytes: input.maximumStateBytes,
      });
      const sourceRefs = [...new Set(continuationStateSourceRefs(state))].sort();
      if (sourceRefs.length === 0 && !pendingJournal) {
        throw new PlatformStoreError("INVALID_REQUEST", "A persisted continuation checkpoint must cite durable source events.");
      }
      const maximumStateBytes = input.maximumStateBytes;
      const prior = this.#database.prepare(
        `SELECT coalesce(max(sequence), 0) AS sequence FROM A008_run_continuation_checkpoints
         WHERE run_id = ? AND turn_id = ? AND workspace_id = ?`,
      ).get(run.id, input.turnId, input.workspaceId) as { sequence: number };
      const sequence = prior.sequence + 1;
      const payload = JSON.stringify(state);
      this.#database.prepare(
        `INSERT INTO A008_run_continuation_checkpoints
         (run_id, turn_id, workspace_id, runtime_run_id, sequence, format_version,
          maximum_state_bytes, payload_json, source_refs_json, created_at)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`,
      ).run(run.id, input.turnId, input.workspaceId, input.runtimeRunId, sequence,
        maximumStateBytes, payload, JSON.stringify(sourceRefs), now);
      saved = { runId: run.id, turnId: input.turnId, workspaceId: input.workspaceId,
        runtimeRunId: input.runtimeRunId, sequence, formatVersion: 1, state,
        sourceRefs, createdAt: now };
    });
    return saved!;
  }

  latestContinuationCheckpoint(
    scope: PlatformScope,
    input: { readonly runId: string; readonly turnId: string; readonly workspaceId: string },
  ): PlatformContinuationCheckpoint | undefined {
    this.#requireOpen();
    this.#validateScope(scope);
    const run = this.#runRow(scope, input.runId);
    const turnId = this.#bounded(input.turnId, "turnId", 1, 256);
    const workspaceId = this.#bounded(input.workspaceId, "workspaceId", 1, 256);
    if (run.workspace_id !== workspaceId) return undefined;
    const rows = this.#database.prepare(
      `SELECT * FROM A008_run_continuation_checkpoints
       WHERE run_id = ? AND turn_id = ? AND workspace_id = ? ORDER BY sequence DESC`,
    ).all(run.id, turnId, workspaceId) as {
      run_id: string; turn_id: string; workspace_id: string; runtime_run_id: string;
      sequence: number; format_version: number; maximum_state_bytes: number;
      payload_json: string; source_refs_json: string; created_at: number;
    }[];
    for (const row of rows) {
      try {
        if (row.format_version !== 1 || !Number.isSafeInteger(row.sequence) || row.sequence < 1 ||
          row.turn_id !== turnId || row.workspace_id !== workspaceId || row.run_id !== run.id) continue;
        const bindings = this.#continuationBindings(run.id, turnId, workspaceId, row.runtime_run_id);
        const rawState: unknown = JSON.parse(row.payload_json);
        const parsedRefs: unknown = JSON.parse(row.source_refs_json);
        if (!Array.isArray(parsedRefs) || parsedRefs.some((ref) => typeof ref !== "string")) continue;
        const state = validateRunContinuationState(rawState, {
          runId: row.runtime_run_id,
          validSourceRefs: new Set(bindings.keys()),
          maximumBytes: row.maximum_state_bytes,
        });
        const sourceRefs = [...new Set(continuationStateSourceRefs(state))].sort();
        if (JSON.stringify(sourceRefs) !== JSON.stringify([...parsedRefs].sort())) continue;
        return { runId: row.run_id, turnId: row.turn_id, workspaceId: row.workspace_id,
          runtimeRunId: row.runtime_run_id, sequence: row.sequence, formatVersion: 1,
          state, sourceRefs, createdAt: row.created_at };
      } catch {
        // A corrupt newer checkpoint is skipped; an earlier valid one remains usable.
      }
    }
    return undefined;
  }

  /** Acknowledged before effects; older checkpoints cannot authorize later replay. */
  fenceContinuation(scope: PlatformScope, input: LeaseWrite): void {
    this.#immediate(() => {
      const run = this.#currentLease(scope, input, this.#now());
      this.#requireRevision(run, input.expectedRevision);
      if (run.status !== "running")
        throw new PlatformStoreError(
          "LEASE_LOST",
          "Run no longer permits effects.",
        );
      this.#advanceContinuationFence(run.id);
    });
  }

  disableContinuationRecovery(scope: PlatformScope, runId: string): void {
    this.#runRow(scope, runId);
    this.#advanceContinuationFence(runId);
  }

  saveContinuationBoundary(
    scope: PlatformScope,
    lease: LeaseWrite,
    checkpoint: RunContinuationCheckpointWrite,
    cwd: string,
  ): void {
    this.#immediate(() => {
      const run = this.#currentLease(scope, lease, this.#now());
      this.#requireRevision(run, lease.expectedRevision);
      if (run.status !== "running")
        throw new PlatformStoreError(
          "LEASE_LOST",
          "Cancelled run cannot save recovery eligibility.",
        );
      const recovery =
        checkpoint.recovery === undefined
          ? undefined
          : validateContinuationRecovery(
              checkpoint.recovery,
              checkpoint.maximumStateBytes,
            );
      if (
        recovery &&
        JSON.stringify(recovery.state) !== JSON.stringify(checkpoint.state)
      )
        throw new PlatformStoreError(
          "INVALID_REQUEST",
          "Recovery/checkpoint state mismatch.",
        );
      const previousJournal = this.#database.prepare("SELECT recovery_json FROM A008_continuation_recovery WHERE run_id = ? ORDER BY sequence DESC LIMIT 1").get(run.id) as { recovery_json: string } | undefined;
      if (previousJournal && (JSON.parse(previousJournal.recovery_json) as RunContinuationRecovery).reduction && !recovery?.reduction)
        throw new PlatformStoreError("REVISION_CONFLICT", "A journal-backed run requires revision-bound reduction metadata.");
      const priorRecovery = previousJournal ? JSON.parse(previousJournal.recovery_json) as RunContinuationRecovery : undefined;
      if (!!priorRecovery?.operational !== !!recovery?.operational && priorRecovery)
        throw new PlatformStoreError("REVISION_CONFLICT", "Cannot switch execution format within a run");
      if (priorRecovery && priorRecovery.sdeaTask !== recovery?.sdeaTask)
        throw new PlatformStoreError("REVISION_CONFLICT", "Cannot change SDEA turn identity");
      if (recovery?.operational) {
        if (priorRecovery?.operational && priorRecovery.operational.retainCompleteRounds !== recovery.operational.retainCompleteRounds)
          throw new PlatformStoreError("REVISION_CONFLICT", "Cannot switch operational retention policy within a run");
        const previousRevision = priorRecovery?.operational?.snapshot.revision ?? 0;
        if (checkpoint.expectedGeneration !== previousRevision ||
            recovery.completedInteractions !== (priorRecovery?.completedInteractions ?? 0) + 1 ||
            (priorRecovery && priorRecovery.state.runId !== recovery.state.runId))
          throw new PlatformStoreError("REVISION_CONFLICT", "Stale operational revision or source boundary");
      }
      if (recovery?.reduction) {
        const previous = this.#database.prepare("SELECT recovery_json, epoch FROM A008_continuation_recovery WHERE run_id = ? ORDER BY sequence DESC LIMIT 1").get(run.id) as { recovery_json: string; epoch: number } | undefined;
        const last = previous ? JSON.parse(previous.recovery_json) as RunContinuationRecovery : undefined;
        const generation = last?.reduction?.generation ?? 0;
        if ((last && last.state.runId !== recovery.state.runId) ||
            (recovery.reduction.phase === "ready" && (last?.reduction?.phase !== "pending" || last.completedInteractions !== recovery.completedInteractions)))
          throw new PlatformStoreError("REVISION_CONFLICT", "Reduction candidate does not match a pending source boundary.");
        if (checkpoint.expectedGeneration !== generation || recovery.reduction.generation !== generation + 1 ||
            (last && recovery.completedInteractions < last.completedInteractions) ||
            (last && recovery.completedInteractions === last.completedInteractions && previous!.epoch !== this.#continuationEpoch(run.id)))
          throw new PlatformStoreError("REVISION_CONFLICT", "Stale reducer source revision, generation or effect fence.");
        if (last?.reduction && recovery.completedInteractions === last.completedInteractions &&
            recovery.reduction.phase === "pending" && recovery.reduction.attempts < last.reduction.attempts)
          throw new PlatformStoreError("REVISION_CONFLICT", "Reducer attempts cannot reset without explicit resume.");
      }
      const interactions = [
        ...checkpoint.sourceInteractions,
        ...(recovery?.recentInteractions ?? []),
      ];
      for (const interaction of interactions)
        this.bindContinuationSourceInteraction(scope, {
          runId: run.id,
          turnId: run.id,
          workspaceId: run.workspace_id,
          interaction,
        });
      const saved = this.saveContinuationCheckpoint(scope, {
        runId: run.id,
        turnId: run.id,
        workspaceId: run.workspace_id,
        runtimeRunId: checkpoint.runId,
        state: checkpoint.state,
        maximumStateBytes: checkpoint.maximumStateBytes,
      }, recovery?.reduction !== undefined || recovery?.operational !== undefined);
      if (!recovery) return;
      const prior = this.#database
        .prepare(
          "SELECT evidence_json FROM A008_continuation_recovery WHERE run_id = ? ORDER BY sequence DESC LIMIT 1",
        )
        .get(run.id) as { evidence_json: string } | undefined;
      const artifacts = continuationArtifactPaths(
        interactions,
        prior
          ? (JSON.parse(prior.evidence_json) as ContinuationWorkspaceEvidence)
          : undefined,
      );
      const evidence = inspectContinuationWorkspace(cwd, artifacts);
      if (recovery.reduction && prior) {
        const previous = this.#database.prepare("SELECT recovery_json FROM A008_continuation_recovery WHERE run_id = ? ORDER BY sequence DESC LIMIT 1").get(run.id) as { recovery_json: string };
        const last = JSON.parse(previous.recovery_json) as RunContinuationRecovery;
        const before = JSON.parse(prior.evidence_json) as ContinuationWorkspaceEvidence;
        if (last.reduction?.sourceRevision === recovery.reduction.sourceRevision &&
            (before.verifiable !== evidence.verifiable || before.digest !== evidence.digest || before.revision !== evidence.revision))
          throw new PlatformStoreError("REVISION_CONFLICT", "Workspace changed during reduction; prior journal retained for reconciliation.");
      }
      this.#currentLease(scope, lease, this.#now());
      this.#database
        .prepare(
          "INSERT INTO A008_continuation_recovery (run_id, sequence, epoch, maximum_state_bytes, recovery_json, evidence_json) VALUES (?, ?, ?, ?, ?, ?)",
        )
        .run(
          run.id,
          saved.sequence,
          this.#continuationEpoch(run.id),
          checkpoint.maximumStateBytes,
          JSON.stringify(recovery),
          JSON.stringify(evidence),
        );
    });
  }

  /** Run-scoped lookup of retained terminal evidence; never a tool replay. */
  readOperationalEvidence(scope: PlatformScope, runId: string, sourceRef: string, offset: number): string {
    const run = this.#runRow(scope, runId);
    if (!Number.isSafeInteger(offset) || offset < 0 || typeof sourceRef !== "string" || sourceRef.length > 300)
      throw new PlatformStoreError("INVALID_REQUEST", "Invalid evidence address");
    const rows = this.#database.prepare(
      "SELECT e.tool_call_id, a.activity_json FROM A008_run_continuation_source_events e JOIN A008_session_activity a ON a.cursor=e.event_cursor AND a.run_id=e.run_id WHERE e.run_id=? AND e.workspace_id=? AND e.source_ref=? ORDER BY e.tool_call_id"
    ).all(run.id, run.workspace_id, sourceRef) as { tool_call_id: string; activity_json: string }[];
    if (!rows.length) throw new PlatformStoreError("INVALID_REQUEST", "Evidence is unavailable for this run");
    const evidence = rows.map(row => (JSON.parse(row.activity_json) as { tools?: { id: string }[] }).tools?.find(t => t.id === row.tool_call_id));
    const serialized = JSON.stringify(evidence);
    return JSON.stringify({ status: "completed", sourceRef, historical: true, representation: "retained_terminal_activity", text: serialized.slice(offset, offset + 3000), nextOffset: offset + 3000 < serialized.length ? offset + 3000 : null });
  }

  readContinuationRecovery(
    scope: PlatformScope,
    runId: string,
  ):
    | {
        sequence: number;
        recovery: RunContinuationRecovery;
        evidence: ContinuationWorkspaceEvidence;
      }
    | undefined {
    const run = this.#runRow(scope, runId);
    const checkpoint = this.latestContinuationCheckpoint(scope, {
      runId,
      turnId: runId,
      workspaceId: run.workspace_id,
    });
    if (!checkpoint) return undefined;
    const row = this.#database
      .prepare(
        "SELECT * FROM A008_continuation_recovery WHERE run_id = ? AND sequence = ? AND epoch = ?",
      )
      .get(runId, checkpoint.sequence, this.#continuationEpoch(runId)) as
      | {
          recovery_json: string;
          evidence_json: string;
          maximum_state_bytes: number;
        }
      | undefined;
    if (!row) return undefined;
    try {
      const recovery = validateContinuationRecovery(
        JSON.parse(row.recovery_json) as RunContinuationRecovery,
        row.maximum_state_bytes,
      );
      if (JSON.stringify(recovery.state) !== JSON.stringify(checkpoint.state))
        return undefined;
      const bindings = this.#continuationBindings(
        runId,
        runId,
        run.workspace_id,
        checkpoint.runtimeRunId,
      );
      const callIds: string[] = [];
      for (let i = 1; i <= recovery.completedInteractions; i++) {
        const binding = bindings.get(`${checkpoint.runtimeRunId}:${i}`);
        if (!binding) return undefined;
        callIds.push(...binding);
      }
      if (
        JSON.stringify([...callIds].sort()) !==
        JSON.stringify([...recovery.usedToolCallIds].sort())
      )
        return undefined;
      const evidence = JSON.parse(
        row.evidence_json,
      ) as ContinuationWorkspaceEvidence;
      if (
        !Array.isArray(evidence.paths) ||
        evidence.paths.some((path) => typeof path !== "string") ||
        typeof evidence.verifiable !== "boolean" ||
        (evidence.verifiable &&
          (typeof evidence.digest !== "string" ||
            typeof evidence.revision !== "string"))
      )
        return undefined;
      return { sequence: checkpoint.sequence, recovery, evidence };
    } catch {
      return undefined;
    }
  }

  /** Consume recovery once, using the ordinary queue/lease transition transaction. */
  claimContinuationRecovery(
    scope: PlatformScope,
    input: ClaimPlatformRun & {
      readonly expectedRevision: number;
      readonly sequence: number;
    },
  ): ClaimedPlatformRun {
    return this.#immediate(() => {
      const run = this.#runRow(scope, input.runId);
      this.#requireRevision(run, input.expectedRevision);
      const candidate = this.readContinuationRecovery(scope, run.id);
      const conversation = this.getConversation(scope, run.conversation_id);
      const lastUser = conversation.messages.findLast(
        (message) => message.role === "user",
      );
      if (
        run.status !== "needs_reconciliation" ||
        run.answer_status !== "pending" ||
        candidate?.sequence !== input.sequence ||
        !candidate.evidence.verifiable ||
        lastUser?.runId !== run.id ||
        this.listRuns(scope).some(
          (other) =>
            other.id !== run.id &&
            other.conversationId === run.conversation_id &&
            !TERMINAL_RUN_STATUSES.has(other.status),
        )
      ) {
        throw new PlatformStoreError(
          "LEASE_LOST",
          "Recovery no longer owns this unfinished turn.",
        );
      }
      if (!candidate.recovery.reduction) this.#advanceContinuationFence(run.id);
      this.#database
        .prepare(
          "UPDATE A008_platform_runs SET status = 'queued', error_code = NULL, error_message = NULL WHERE id = ?",
        )
        .run(run.id);
      return this.claimRun(scope, input);
    });
  }

  pauseReduction(scope: PlatformScope, input: LeaseWrite, message: string): void {
    this.#immediate(() => {
      const run = this.#currentLease(scope, input, this.#now());
      this.#requireRevision(run, input.expectedRevision);
      if (run.status !== "running" || !this.readContinuationRecovery(scope, run.id)?.recovery.reduction)
        throw new PlatformStoreError("LEASE_LOST", "No durable reducer boundary is available.");
      this.#database.prepare("UPDATE A008_platform_runs SET status = 'needs_reconciliation', lease_owner_token = NULL, lease_expires_at = NULL, revision = ?, error_code = 'REDUCTION_PAUSED', error_message = ?, updated_at = ? WHERE id = ?")
        .run(run.revision + 1, message, this.#now(), run.id);
      this.#appendEvent(scope, run.conversation_id, run.id, "run.updated", run.revision + 1, this.#now());
    });
  }

  resumeReduction(scope: PlatformScope, runId: string, expectedRevision: number): PlatformRun {
    return this.#immediate(() => {
      const run = this.#runRow(scope, runId);
      this.#requireRevision(run, expectedRevision);
      const saved = this.readContinuationRecovery(scope, runId);
      if (run.status !== "needs_reconciliation" || run.error_code !== "REDUCTION_PAUSED" || !saved?.recovery.reduction)
        throw new PlatformStoreError("INVALID_REQUEST", "This run has no paused reduction to resume.");
      const recovery = { ...saved.recovery, reduction: { ...saved.recovery.reduction, attempts: 0, truncated: false, generation: saved.recovery.reduction.generation + 1 } };
      const previous = this.#database.prepare("SELECT maximum_state_bytes, evidence_json, epoch FROM A008_continuation_recovery WHERE run_id = ? AND sequence = ?").get(runId, saved.sequence) as { maximum_state_bytes: number; evidence_json: string; epoch: number };
      const next = this.saveContinuationCheckpoint(scope, { runId, turnId: runId, workspaceId: run.workspace_id,
        runtimeRunId: recovery.state.runId, state: recovery.state, maximumStateBytes: previous.maximum_state_bytes }, true);
      this.#database.prepare("INSERT INTO A008_continuation_recovery (run_id, sequence, epoch, maximum_state_bytes, recovery_json, evidence_json) VALUES (?, ?, ?, ?, ?, ?)")
        .run(runId, next.sequence, previous.epoch, previous.maximum_state_bytes, JSON.stringify(recovery), previous.evidence_json);
      this.#database.prepare("UPDATE A008_platform_runs SET revision = ?, error_code = NULL, error_message = NULL, updated_at = ? WHERE id = ?")
        .run(run.revision + 1, this.#now(), runId);
      this.#appendEvent(scope, run.conversation_id, runId, "run.updated", run.revision + 1, this.#now());
      return this.#run(scope, runId);
    });
  }

  rejectContinuationRecovery(
    scope: PlatformScope,
    runId: string,
    expectedRevision: number,
    reason: string,
    code = "CONTINUATION_UNCERTAIN",
  ): void {
    this.#immediate(() => {
      const run = this.#runRow(scope, runId);
      this.#requireRevision(run, expectedRevision);
      if (run.status !== "needs_reconciliation") return;
      this.#advanceContinuationFence(runId);
      const now = this.#now();
      this.#database
        .prepare(
          "UPDATE A008_platform_runs SET revision = ?, updated_at = ?, error_code = ?, error_message = ? WHERE id = ?",
        )
        .run(run.revision + 1, now, code, reason, runId);
      this.#appendEvent(
        scope,
        run.conversation_id,
        runId,
        "run.updated",
        run.revision + 1,
        now,
      );
    });
  }

  #continuationEpoch(runId: string): number {
    return (
      (
        this.#database
          .prepare(
            "SELECT epoch FROM A008_continuation_fences WHERE run_id = ?",
          )
          .get(runId) as { epoch: number } | undefined
      )?.epoch ?? 0
    );
  }

  #advanceContinuationFence(runId: string): void {
    this.#database
      .prepare(
        "INSERT INTO A008_continuation_fences (run_id, epoch) VALUES (?, 1) ON CONFLICT(run_id) DO UPDATE SET epoch = epoch + 1",
      )
      .run(runId);
  }
  recordActivity(
    scope: PlatformScope,
    runId: string,
    activity: GuiRunActivity,
  ): number {
    this.#runRow(scope, runId);
    // Private reasoning is live-only. Persist public answer/tool/approval state.
    const {
      thought: _thought,
      snapshot: _snapshot,
      ...publicActivity
    } = activity;
    let cursor = 0;
    this.#immediate(() => {
      const prior = this.readActivity(scope, runId);
      const changes: Record<string, unknown> = {};
      if (prior?.answer !== activity.answer)
        changes.answer =
          prior && activity.answer.startsWith(prior.answer)
            ? { append: activity.answer.slice(prior.answer.length) }
            : { replace: activity.answer };
      const tools = activity.tools.filter(
        (tool) =>
          JSON.stringify(prior?.tools.find((entry) => entry.id === tool.id)) !==
          JSON.stringify(tool),
      );
      if (tools.length) changes.tools = tools;
      if (
        JSON.stringify(prior?.permission) !==
        JSON.stringify(activity.permission)
      )
        changes.permission = activity.permission ?? null;
      if (prior && Object.keys(changes).length === 0) {
        cursor = prior.cursor;
        return;
      }
      const result = this.#database
        .prepare(
          "INSERT INTO A008_session_activity(run_id, activity_json) VALUES (?, ?)",
        )
        .run(runId, JSON.stringify(changes));
      cursor = Number(result.lastInsertRowid);
      this.#database
        .prepare(
          "INSERT INTO A008_session_activity_current VALUES (?, ?, ?) ON CONFLICT(run_id) DO UPDATE SET cursor = excluded.cursor, activity_json = excluded.activity_json",
        )
        .run(runId, cursor, JSON.stringify({ ...publicActivity, thought: "", tools: [...new Map([...(prior?.tools ?? []), ...activity.tools].map(tool => [tool.id, tool])).values()] }));
    });
    return cursor;
  }

  readActivity(scope: PlatformScope, runId: string) {
    this.#runRow(scope, runId);
    const row = this.#database
      .prepare(
        "SELECT cursor, activity_json FROM A008_session_activity_current WHERE run_id = ?",
      )
      .get(runId) as { cursor: number; activity_json: string } | undefined;
    return row
      ? {
          ...(JSON.parse(row.activity_json) as GuiRunActivity),
          cursor: row.cursor,
        }
      : undefined;
  }

  activityEvents(scope: PlatformScope, runId: string, after: number) {
    this.#runRow(scope, runId);
    this.#safeInteger(after, "after");
    const rows = this.#database
      .prepare(
        "SELECT cursor, activity_json FROM A008_session_activity WHERE run_id = ? AND cursor > ? ORDER BY cursor LIMIT 101",
      )
      .all(runId, after) as { cursor: number; activity_json: string }[];
    const events = rows
      .slice(0, 100)
      .map((row) => ({
        cursor: row.cursor,
        changes: JSON.parse(row.activity_json) as Record<string, unknown>,
      }));
    return {
      events,
      nextCursor: events.at(-1)?.cursor ?? after,
      hasMore: rows.length > 100,
    };
  }

  acknowledgeEffects(
    scope: PlatformScope,
    runId: string,
    expectedRevision: number,
  ): PlatformRun {
    this.#immediate(() => {
      const run = this.#runRow(scope, runId);
      this.#requireRevision(run, expectedRevision);
      if (run.status !== "needs_reconciliation")
        throw new PlatformStoreError(
          "REVISION_CONFLICT",
          "Run is not awaiting effect review.",
        );
      const revision = run.revision + 1;
      this.#database
        .prepare(
          "UPDATE A008_platform_runs SET status = 'failed', effect_status = 'known', revision = ?, updated_at = ?, error_code = 'INTERRUPTED_REVIEWED', error_message = 'Interrupted run; effects reviewed by the user. No replay performed.' WHERE id = ?",
        )
        .run(revision, this.#now(), runId);
      this.#appendEvent(
        scope,
        run.conversation_id,
        runId,
        "run.updated",
        revision,
        this.#now(),
      );
    });
    return this.#run(scope, runId);
  }

  markInterrupted(scope: PlatformScope, input: LeaseWrite): void {
    this.#immediate(() => {
      const run = this.#currentLease(scope, input, this.#now());
      this.#requireRevision(run, input.expectedRevision);
      if (run.status !== "running" && run.status !== "cancel_requested") return;
      const revision = run.revision + 1;
      this.#database
        .prepare(
          "UPDATE A008_platform_runs SET status = 'needs_reconciliation', revision = ?, lease_owner_token = NULL, lease_expires_at = NULL, updated_at = ? WHERE id = ?",
        )
        .run(revision, this.#now(), run.id);
      this.#appendEvent(
        scope,
        run.conversation_id,
        run.id,
        "run.updated",
        revision,
        this.#now(),
      );
    });
  }

  #initializeSchema(): void {
    this.#immediate(() => {
      this.#database.exec(`CREATE TABLE IF NOT EXISTS A008_platform_schema (
        singleton INTEGER PRIMARY KEY CHECK (singleton = 1), version INTEGER NOT NULL
      )`);
      const existing = this.#database
        .prepare("SELECT version FROM A008_platform_schema WHERE singleton = 1")
        .get() as { readonly version: number } | undefined;
      if (existing !== undefined) {
        if (existing.version > PLATFORM_SQLITE_SCHEMA_VERSION) {
          throw new PlatformStoreError(
            "INVALID_REQUEST",
            "Platform SQLite database uses a future schema version.",
          );
        }
        if (existing.version === 1) {
          this.#database.exec(
            "ALTER TABLE A008_platform_conversations ADD COLUMN workspace_id TEXT",
          );
          this.#database.exec(
            "ALTER TABLE A008_platform_runs ADD COLUMN workspace_id TEXT",
          );
          const legacyWorkspaceId = "legacy-unbound";
          this.#database
            .prepare(
              "UPDATE A008_platform_conversations SET workspace_id = ? WHERE workspace_id IS NULL",
            )
            .run(legacyWorkspaceId);
          this.#database
            .prepare(
              "UPDATE A008_platform_runs SET workspace_id = ? WHERE workspace_id IS NULL",
            )
            .run(legacyWorkspaceId);
          this.#database.exec(SESSION_PROCESS_SCHEMA);
          this.#database
            .prepare("UPDATE A008_platform_schema SET version = 4 WHERE singleton = 1")
            .run();
        } else if (existing.version === 2 || existing.version === 3 || existing.version === 4 || existing.version === 5) {
          this.#database.exec(SESSION_PROCESS_SCHEMA);
        } else if (existing.version !== PLATFORM_SQLITE_SCHEMA_VERSION) {
          throw new PlatformStoreError("INVALID_REQUEST", "Platform SQLite schema version is unsupported.");
        }
        if (existing.version < PLATFORM_SQLITE_SCHEMA_VERSION) {
          this.#database
            .prepare("UPDATE A008_platform_schema SET version = ? WHERE singleton = 1")
            .run(PLATFORM_SQLITE_SCHEMA_VERSION);
        }
        return;
      }
      this.#database.exec(PLATFORM_SQLITE_SCHEMA);
      this.#database.exec(SESSION_PROCESS_SCHEMA);
      this.#database
        .prepare(
          "INSERT INTO A008_platform_schema(singleton, version) VALUES (1, ?)",
        )
        .run(PLATFORM_SQLITE_SCHEMA_VERSION);
    });
  }

  #validateContinuationBinding(
    run: RunRow,
    input: {
      readonly runId: string;
      readonly turnId: string;
      readonly workspaceId: string;
      readonly runtimeRunId: string;
    },
  ): void {
    const turnId = this.#bounded(input.turnId, "turnId", 1, 256);
    const workspaceId = this.#bounded(input.workspaceId, "workspaceId", 1, 256);
    const runtimeRunId = this.#bounded(input.runtimeRunId, "runtimeRunId", 1, 256);
    if (run.id !== input.runId || run.workspace_id !== workspaceId || turnId !== run.id) {
      throw new PlatformStoreError("INVALID_REQUEST", "Continuation checkpoint run, turn, or workspace binding does not match.");
    }
    if (!runtimeRunId) {
      throw new PlatformStoreError("INVALID_REQUEST", "Runtime run identity is required.");
    }
  }

  #sourceSequence(sourceRef: string): number {
    const match = /^(.+):([1-9][0-9]*)$/u.exec(sourceRef);
    const sequence = match?.[2] === undefined ? NaN : Number(match[2]);
    if (match?.[1] === undefined || !Number.isSafeInteger(sequence) || sequence < 1) {
      throw new PlatformStoreError("INVALID_REQUEST", "Source reference is malformed.");
    }
    return sequence;
  }

  #isTerminalToolEvent(activityJson: string, toolCallId: string): boolean {
    try {
      const value: unknown = JSON.parse(activityJson);
      if (!value || typeof value !== "object" || Array.isArray(value)) return false;
      const tools = (value as Record<string, unknown>).tools;
      return Array.isArray(tools) && tools.some((tool) => {
        if (!tool || typeof tool !== "object" || Array.isArray(tool)) return false;
        const record = tool as Record<string, unknown>;
        return (
          record.id === toolCallId &&
          (record.status === "completed" || record.status === "failed")
        );
      });
    } catch {
      return false;
    }
  }

  #latestTerminalToolEventCursor(
    runId: string,
    toolCallId: string,
  ): number | undefined {
    const rows = this.#database.prepare(
      "SELECT cursor, activity_json FROM A008_session_activity WHERE run_id = ? ORDER BY cursor DESC",
    ).all(runId) as { cursor: number; activity_json: string }[];
    return rows.find((row) =>
      this.#isTerminalToolEvent(row.activity_json, toolCallId),
    )?.cursor;
  }

  #continuationBindings(
    runId: string,
    turnId: string,
    workspaceId: string,
    runtimeRunId: string,
  ): Map<string, Set<string>> {
    const rows = this.#database.prepare(
      `SELECT s.source_ref, e.tool_call_id, e.event_cursor, a.run_id, a.activity_json
       FROM A008_run_continuation_sources AS s
       JOIN A008_run_continuation_source_events AS e
         ON e.run_id = s.run_id AND e.turn_id = s.turn_id
        AND e.workspace_id = s.workspace_id AND e.runtime_run_id = s.runtime_run_id
        AND e.source_ref = s.source_ref
       JOIN A008_session_activity AS a ON a.cursor = e.event_cursor
       WHERE s.run_id = ? AND s.turn_id = ? AND s.workspace_id = ? AND s.runtime_run_id = ?`,
    ).all(runId, turnId, workspaceId, runtimeRunId) as {
      source_ref: string; tool_call_id: string; event_cursor: number;
      run_id: string; activity_json: string;
    }[];
    const bindings = new Map<string, Set<string>>();
    for (const row of rows) {
      if (row.run_id !== runId || !this.#isTerminalToolEvent(row.activity_json, row.tool_call_id)) continue;
      const calls = bindings.get(row.source_ref) ?? new Set<string>();
      calls.add(row.tool_call_id);
      bindings.set(row.source_ref, calls);
    }
    return bindings;
  }

  #conversation(scope: PlatformScope, id: string): PlatformConversation {
    const row = this.#conversationRow(scope, id);
    const messages = this.#database
      .prepare(
        `SELECT id, role, content_json, created_at, run_id FROM A008_platform_messages
         WHERE conversation_id = ? ORDER BY created_at, id`,
      )
      .all(row.id) as MessageRow[];
    return {
      id: row.id,
      tenantId: row.tenant_id,
      projectId: row.project_id,
      workspaceId: row.workspace_id,
      title: row.title,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      revision: row.revision,
      messages: messages.map(messageFromRow),
    };
  }

  #conversationRow(scope: PlatformScope, id: string): ConversationRow {
    const row = this.#database
      .prepare(
        `SELECT * FROM A008_platform_conversations
         WHERE id = ? AND tenant_id = ? AND project_id = ?`,
      )
      .get(id, scope.tenantId, scope.projectId) as ConversationRow | undefined;
    if (row === undefined)
      throw new PlatformStoreError(
        "NOT_FOUND",
        "Conversation was not found in the trusted scope.",
      );
    return row;
  }

  #run(scope: PlatformScope, id: string): PlatformRun {
    const row = this.#runRow(scope, id);
    const input = this.#database
      .prepare(`SELECT attachment_json FROM A008_run_input WHERE run_id = ?`)
      .get(row.id) as RunInputRow | undefined;
    return runFromRow(row, input?.attachment_json ?? null);
  }

  #runRow(scope: PlatformScope, id: string): RunRow {
    const row = this.#database
      .prepare(
        `SELECT * FROM A008_platform_runs
         WHERE id = ? AND tenant_id = ? AND project_id = ?`,
      )
      .get(id, scope.tenantId, scope.projectId) as RunRow | undefined;
    if (row === undefined)
      throw new PlatformStoreError(
        "NOT_FOUND",
        "Run was not found in the trusted scope.",
      );
    return row;
  }

  #currentLease(
    scope: PlatformScope,
    input: Pick<LeaseWrite, "runId" | "ownerToken" | "generation">,
    now: number,
  ): RunRow {
    const run = this.#runRow(scope, input.runId);
    if (
      run.lease_owner_token !== input.ownerToken ||
      run.lease_generation !== input.generation ||
      run.lease_expires_at === null ||
      run.lease_expires_at <= now
    ) {
      throw new PlatformStoreError(
        "LEASE_LOST",
        "Run lease is no longer current and unexpired.",
      );
    }
    return run;
  }

  #leaseTransition(
    scope: PlatformScope,
    input: LeaseWrite,
    status: PlatformRunStatus,
    write: (run: RunRow, now: number) => void,
  ): PlatformRun {
    this.#requireOpen();
    this.#validateScope(scope);
    const now = this.#now();
    let result: PlatformRun | undefined;
    this.#immediate(() => {
      const run = this.#currentLease(scope, input, now);
      this.#requireRevision(run, input.expectedRevision);
      if (run.status !== status) {
        throw new PlatformStoreError(
          "REVISION_CONFLICT",
          `Run is ${run.status}, not ${status}.`,
        );
      }
      write(run, now);
      result = this.#run(scope, run.id);
    });
    return result!;
  }

  #appendEvent(
    scope: PlatformScope,
    conversationId: string,
    runId: string | null,
    type: PlatformEventType,
    revision: number,
    createdAt: number,
  ): void {
    this.#database
      .prepare(
        `INSERT INTO A008_platform_events
         (tenant_id, project_id, conversation_id, run_id, type, resource_revision, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        scope.tenantId,
        scope.projectId,
        conversationId,
        runId,
        type,
        revision,
        createdAt,
      );
  }

  #requireRevision(run: RunRow, expected: number): void {
    this.#safeInteger(expected, "expectedRevision");
    if (run.revision !== expected) {
      throw new PlatformStoreError(
        "REVISION_CONFLICT",
        "Run revision does not match.",
      );
    }
  }

  #canonicalRunCreate(input: AcceptPlatformRun): {
    readonly conversationId: string;
    readonly commandId: string;
    readonly expectedRevision: number;
    readonly model: string;
    readonly text: string;
    readonly attachment?: import("../../packages/protocol/src/index.js").PromptImageAttachment;
    readonly payloadDigest: string;
  } {
    const conversationId = parseRuntimeId(input.conversationId, "conversation");
    const commandId = this.#bounded(input.commandId, "commandId", 1, 256);
    const model = this.#bounded(input.model, "model", 1, 256);
    const text = this.#bounded(input.text, "text", 1, 65536);
    if (Buffer.byteLength(text, "utf8") > 65536)
      throw new PlatformStoreError(
        "INVALID_REQUEST",
        "text must not exceed 65536 UTF-8 bytes.",
      );
    const attachment =
      input.attachment === undefined
        ? undefined
        : promptImageAttachmentSchema.parse(input.attachment);
    this.#safeInteger(input.expectedRevision, "expectedRevision");
    return {
      conversationId,
      commandId,
      expectedRevision: input.expectedRevision,
      model,
      text,
      ...(attachment === undefined ? {} : { attachment }),
      payloadDigest: digest({
        conversationId,
        expectedRevision: input.expectedRevision,
        model,
        text,
        attachment: attachment ?? null,
      }),
    };
  }

  #matchingReceipt(
    scope: PlatformScope,
    commandId: string,
    payloadDigest: string,
  ): AcceptedPlatformRun | undefined {
    const receipt = this.#database
      .prepare(
        `SELECT payload_digest, run_id FROM A008_platform_command_receipts
         WHERE tenant_id = ? AND principal_id = ? AND command_id = ?`,
      )
      .get(scope.tenantId, scope.principalId, commandId) as
      ReceiptRow | undefined;
    if (receipt === undefined) return undefined;
    if (receipt.payload_digest !== payloadDigest) {
      throw new PlatformStoreError(
        "COMMAND_CONFLICT",
        "commandId was already accepted with a different run.create payload.",
      );
    }
    return { run: this.#run(scope, receipt.run_id), replayed: true };
  }

  #validateScope(scope: PlatformScope): void {
    this.#bounded(scope.tenantId, "tenantId", 1, 256);
    this.#bounded(scope.projectId, "projectId", 1, 256);
    this.#bounded(scope.principalId, "principalId", 1, 256);
  }

  #opaqueId(value: string | undefined, field: string, kind: string): string {
    return this.#bounded(
      value ?? `A008_platform_${kind}_${this.#idFactory()}`,
      field,
      1,
      256,
    );
  }

  #bounded(
    value: string,
    field: string,
    minimum: number,
    maximum: number,
  ): string {
    if (typeof value !== "string")
      throw new PlatformStoreError(
        "INVALID_REQUEST",
        `${field} must be a string.`,
      );
    const normalized = value.trim();
    if (normalized.length < minimum || normalized.length > maximum) {
      throw new PlatformStoreError(
        "INVALID_REQUEST",
        `${field} must contain ${minimum} through ${maximum} characters.`,
      );
    }
    return normalized;
  }

  #safeInteger(value: number, field: string): void {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new PlatformStoreError(
        "INVALID_REQUEST",
        `${field} must be a nonnegative safe integer.`,
      );
    }
  }

  #positiveInteger(value: number, field: string): void {
    if (!Number.isSafeInteger(value) || value < 1) {
      throw new PlatformStoreError(
        "INVALID_REQUEST",
        `${field} must be a positive safe integer.`,
      );
    }
  }

  #now(): number {
    const now = this.#clock();
    this.#safeInteger(now, "clock value");
    return now;
  }

  #requireOpen(): void {
    if (this.#closed)
      throw new PlatformStoreError(
        "INTERNAL_ERROR",
        "Platform store is closed.",
      );
  }

  #immediate<T>(work: () => T): T {
    return this.#database.transaction(work).immediate();
  }
}

function continuationStateSourceRefs(state: RunContinuationState): readonly string[] {
  return [state.verifiedFacts, state.hypotheses, state.completedActions]
    .flat()
    .flatMap((entry) => entry.sourceRefs);
}

function digest(payload: unknown): string {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

function messageFromRow(row: MessageRow): PlatformMessage {
  const content = chatContentSchema.parse(
    JSON.parse(row.content_json),
  ) as ChatContent;
  return {
    id: row.id,
    role: row.role,
    content,
    createdAt: row.created_at,
    ...(row.run_id === null ? {} : { runId: row.run_id }),
  };
}

function runFromRow(
  row: RunRow,
  attachmentJson: string | null = null,
): PlatformRun {
  const attachment =
    attachmentJson === null
      ? undefined
      : promptImageAttachmentSchema.parse(JSON.parse(attachmentJson));
  return {
    id: row.id,
    tenantId: row.tenant_id,
    projectId: row.project_id,
    conversationId: row.conversation_id,
    workspaceId: row.workspace_id,
    principalId: row.principal_id,
    commandId: row.command_id,
    model: row.model,
    ...(attachment === undefined ? {} : { attachment }),
    status: row.status,
    revision: row.revision,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    leaseGeneration: row.lease_generation,
    effectStatus: row.effect_status,
    answerStatus: row.answer_status,
    memoryStatus: row.memory_status,
    ...(row.error_code === null || row.error_message === null
      ? {}
      : { error: { code: row.error_code, message: row.error_message } }),
  };
}

function eventFromRow(row: EventRow): PlatformEvent {
  return {
    cursor: row.cursor,
    tenantId: row.tenant_id,
    projectId: row.project_id,
    conversationId: row.conversation_id,
    ...(row.run_id === null ? {} : { runId: row.run_id }),
    type: row.type,
    resourceRevision: row.resource_revision,
    createdAt: row.created_at,
  };
}

function isRunStatus(value: string): value is PlatformRunStatus {
  return [
    "queued",
    "running",
    "cancel_requested",
    "needs_reconciliation",
    "succeeded",
    "failed",
    "cancelled",
  ].includes(value);
}
