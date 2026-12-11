import { z } from "zod";

// Closed records at the write boundary. Scalar semantic values are deliberately
// recursive, but bounded: they are values, never a second record envelope.
export type SemanticValue =
  | null
  | boolean
  | number
  | string
  | SemanticValue[]
  | { [key: string]: SemanticValue };
function bounded(value: unknown): value is SemanticValue {
  const visit = (v: unknown, depth: number): boolean => {
    if (depth > 16) return false;
    if (v === null || typeof v === "boolean" || typeof v === "string")
      return true;
    if (typeof v === "number") return Number.isFinite(v);
    if (typeof v !== "object") return false;
    if (
      !Array.isArray(v) &&
      Object.getPrototypeOf(v) !== Object.prototype &&
      Object.getPrototypeOf(v) !== null
    )
      return false;
    return Object.values(v).every((x) => visit(x, depth + 1));
  };
  return (
    visit(value, 0) && Buffer.byteLength(JSON.stringify(value), "utf8") <= 65536
  );
}
export const semanticValueSchema = z.custom<SemanticValue>(
  bounded,
  "Invalid or oversized semantic value",
);
const name = z.string().trim().min(1).max(4096);
const timestamp = z.iso.datetime({ offset: true });
const unknownTime = z.strictObject({ kind: z.literal("unknown") });
const pointTime = z
  .strictObject({
    kind: z.literal("point"),
    value: name,
    precision: z.enum(["year", "month", "day", "instant"]),
  })
  .superRefine((v, ctx) => {
    const patterns = {
      year: /^\d{4}$/,
      month: /^\d{4}-(0[1-9]|1[0-2])$/,
      day: /^\d{4}-\d{2}-\d{2}$/,
      instant: /^\d{4}-\d{2}-\d{2}T/,
    };
    if (
      !patterns[v.precision].test(v.value) ||
      !Number.isFinite(Date.parse(v.value))
    )
      ctx.addIssue({ code: "custom", message: "Invalid time precision/value" });
  });
export const aboutTimeSchema = z.union([
  unknownTime,
  pointTime,
  z.strictObject({
    kind: z.literal("interval"),
    from: z.union([unknownTime, pointTime]),
    to: z.union([
      unknownTime,
      pointTime,
      z.strictObject({ kind: z.literal("open") }),
    ]),
  }),
]);
const propositionAtom = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("attribute_binding"),
    entityLabel: name,
    attribute: name,
    value: semanticValueSchema,
  }),
  z.strictObject({
    kind: z.literal("relationship_binding"),
    subjectLabel: name,
    relation: name,
    objectLabel: name,
  }),
  z.strictObject({
    kind: z.literal("event_occurrence"),
    type: name,
    participants: z.array(name).max(256).optional(),
  }),
  z.strictObject({
    kind: z.literal("predicate"),
    name,
    arguments: z.array(name).max(256),
  }),
]);
// Negation is semantic content, never an escape hatch for arbitrary record data.
function validProposition(value: unknown): boolean {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    return false;
  const raw = value as Record<string, unknown>;
  if (raw.kind === "negation")
    return (
      Object.keys(raw).sort().join() === "kind,of" && validProposition(raw.of)
    );
  return propositionAtom.safeParse(value).success;
}
export const assertionPropositionSchema = z.custom<
  import("./evidence-types.js").ClaimProposition
>(
  (value) => bounded(value) && validProposition(value),
  "Invalid structured assertion",
);
export const meaningSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("source") }),
  z.strictObject({
    kind: z.literal("assertion"),
    text: name,
    proposition: assertionPropositionSchema,
  }),
  z.strictObject({ kind: z.literal("value"), value: semanticValueSchema }),
  z.strictObject({ kind: z.literal("text"), text: name }),
  z.strictObject({ kind: z.literal("relationship"), relation: name }),
  z.strictObject({
    kind: z.literal("predicate"),
    predicate: name,
    arguments: z.array(name).max(256),
    negated: z.boolean(),
  }),
  z.strictObject({
    kind: z.literal("event"),
    eventType: name,
    description: name,
    who: name.optional(),
    what: name.optional(),
  }),
  z.strictObject({ kind: z.literal("plan"), description: name }),
]);
export const lifecyclePolicySchema = z.strictObject({
  version: z.enum(["exponential-v1", "legacy-exponential-v1"]),
  severity: z.enum(["minor", "important", "critical"]).nullable().optional(),
  legacyDecayRate: z.number().finite().nonnegative().optional(),
  decayLambda: z.number().finite().nonnegative(),
  threshold: z.number().min(0).max(1),
  boost: z.number().nonnegative().max(1),
  maximum: z.literal(1),
});
export const scopeSchema = z
  .array(name)
  .max(256)
  .refine((xs) => new Set(xs).size === xs.length, "Duplicate scope");
export const eventMeasuresSchema = z.strictObject({
  strength: z.number().min(0).max(1).nullable(),
  at: timestamp.nullable(),
  state: z.enum(["active", "dormant"]).optional(),
});
export const usageSchema = z.strictObject({
  position: z.number().int().positive(),
  use: z.enum([
    "supported_answer",
    "guided_action",
    "checked_supported",
    "checked_refuted",
  ]),
});
export type MemoryUsage = z.infer<typeof usageSchema>;
export type Meaning = z.infer<typeof meaningSchema>;
export type AboutTime = z.infer<typeof aboutTimeSchema>;
export type LifecyclePolicy = z.infer<typeof lifecyclePolicySchema>;
export const canonicalKnowledgeInputSchema = z
  .strictObject({
    addressId: z.number().int().positive().optional(),
    subjectId: z.number().int().positive().optional(),
    meaning: meaningSchema,
    role: z.enum(["current", "history", "evidence"]),
    aboutTime: aboutTimeSchema,
    knownAt: timestamp.nullable(),
    disposition: z
      .enum(["asserted", "accepted", "rejected", "retracted"])
      .optional(),
    certainty: z
      .enum(["certain", "probable", "possible", "unlikely"])
      .optional(),
  })
  .refine(
    (v) => (v.addressId === undefined) !== (v.subjectId === undefined),
    "Exactly one address or subject required",
  );
export type CanonicalKnowledgeInput = z.infer<
  typeof canonicalKnowledgeInputSchema
>;
export function jsonContract<T>(schema: z.ZodType<T>, value: unknown): string {
  return JSON.stringify(schema.parse(value));
}
