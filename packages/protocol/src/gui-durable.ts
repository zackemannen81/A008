import { z } from "zod";
import { sessionProcessSchema } from "./session-lifecycle.js";
export * from "./session-lifecycle.js";
import { sessionSnapshotSchema } from "./schemas.js";
import {
  platformV3ConversationSchema,
  platformV3RunSchema,
} from "./platform-v3.js";
import { workspaceSessionSchema } from "./http-schemas.js";

/** Live observer state; committed conversation/run records remain authoritative. */
export const guiRunActivitySchema = z.object({
  /** Ephemeral host revision for live waits, not the durable event cursor. */
  liveRevision: z.string().optional(),
  cursor: z.number().int().nonnegative().optional(),
  snapshot: sessionSnapshotSchema.optional(),
  thought: z.string(),
  answer: z.string(),
  tools: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      status: z.string(),
      text: z.string(),
      outcome: z.string().optional(),
      modelVisibleBytes: z.number().int().nonnegative().optional(),
      startedAt: z.number().int().nonnegative().optional(),
      finishedAt: z.number().int().nonnegative().optional(),
    }),
  ),
  permission: z
    .object({ id: z.string(), title: z.string(), text: z.string() })
    .optional(),
});
export const guiRunPermissionSchema = z
  .object({ id: z.string().min(1), allow: z.boolean() })
  .strict();
export type GuiRunActivity = z.infer<typeof guiRunActivitySchema>;

export const guiConversationViewSchema = z.object({
  conversation: platformV3ConversationSchema,
  runs: z.array(platformV3RunSchema),
  snapshot: sessionSnapshotSchema,
  workspace: workspaceSessionSchema.nullable(),
  process: sessionProcessSchema.optional(),
});
export type GuiConversationView = z.infer<typeof guiConversationViewSchema>;

/** GUI-only read model. No raw tools, provider continuation or hidden reasoning. */
const entry = z.object({
  key: z.string(),
  kind: z.string(),
  text: z.string(),
  scope: z.string(),
  sources: z.array(z.string()),
  uses: z.array(z.string()).optional(),
  historical: z.boolean().optional(),
});
export const guiObserverSchema = z.union([
  z.object({ state: z.literal("empty") }),
  z.object({ state: z.literal("unchanged") }),
  z.object({
    state: z.literal("snapshot"),
    version: z.string(),
    task: z.string(),
    project: z.string(),
    conversation: z.string(),
    revision: z.number().int(),
    latest: z.number().int(),
    status: z.string(),
    intent: z.string(),
    nextAction: z.string(),
    progress: z
      .object({
        fresh: z.number(),
        repeated: z.number(),
        unchangedRounds: z.number(),
        invalidated: z.number(),
        reasons: z.array(z.string()),
        consumed: z.boolean(),
        check: z.object({ detail: z.string(), count: z.number() }).optional(),
        extraction: z.string().optional(),
        rejected: z.array(z.string()).optional(),
      })
      .optional(),
    noteCount: z.number(),
    notes: z.array(entry),
    active: z.number(),
    rounds: z.array(z.number()).optional(),
    recalled: z.array(entry),
    recallCount: z.number(),
    recallRevision: z.number(),
    rejections: z.number(),
    pending: z.number(),
    limited: z.boolean(),
    outcomes: z.array(
      z.object({
        source: z.string(),
        status: z.string(),
        intent: z.string(),
        action: z.string(),
        expectedOutcome: z.string(),
        actualOutcome: z.string(),
        receiptStatus: z.string().optional(),
        occurrences: z.number().int().positive().optional(),
        interpretation: z
          .object({
            scope: z.string(),
            finding: z.string(),
            quote: z.string(),
            kind: z.string().optional(),
            severity: z.string().optional(),
            domains: z.array(z.string()).optional(),
            tags: z.array(z.string()).optional(),
          })
          .optional(),
      }),
    ),
    operations: z.array(z.object({ id: z.string(), status: z.string() })),
  }),
]);
export type ObserverSnapshot = Extract<
  z.infer<typeof guiObserverSchema>,
  { state: "snapshot" }
>;
