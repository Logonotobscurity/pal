import { z } from "zod";

/**
 * PAL-PA wire contract. This is a proposal contract, not an authorization
 * or execution contract. Do not add trusted tenant/actor identity, policy
 * decisions, approval state, credentials, or provider execution outcomes.
 */
const Id = z.string().min(1).max(160);
const DateTime = z.iso.datetime({ offset: true });
const Sha256 = z.string().regex(/^sha256:[a-f0-9]{64}$/);

const JsonValue = z.json();

function validateJsonBudget(value: unknown): string | undefined {
  let nodes = 0;
  let failure: string | undefined;
  const visit = (current: unknown, depth: number): void => {
    nodes += 1;
    if (nodes > 5_000) { failure = "Action arguments exceed the 5000-node limit."; return; }
    if (depth > 12) { failure = "Action arguments exceed the maximum nesting depth of 12."; return; }
    if (typeof current === "string" && current.length > 100_000) {
      failure = "An action argument string exceeds 100000 characters.";
      return;
    }
    if (Array.isArray(current)) {
      if (current.length > 1_000) { failure = "An action argument array exceeds 1000 items."; return; }
      for (const item of current) { visit(item, depth + 1); if (failure) return; }
      return;
    }
    if (current !== null && typeof current === "object") {
      const entries = Object.entries(current);
      if (entries.length > 200) { failure = "An action argument object exceeds 200 properties."; return; }
      for (const [key, nested] of entries) {
        if (key.length > 160) { failure = "An action argument key exceeds 160 characters."; return; }
        visit(nested, depth + 1);
        if (failure) return;
      }
    }
  };
  visit(value, 0);
  return failure;
}

const RESERVED_AUTHORITY_KEYS = new Set([
  // Identity and tenancy claims must be resolved by VOXFLOW, never supplied
  // inside a proposal's free-form capability arguments.
  "tenant", "tenantid", "actor", "actorid", "user", "userid",
  // Policy, approval, execution and provider authority claims are reserved.
  "role", "roles", "approved", "approval", "approvalid", "approvaltoken",
  "authorized", "authorization", "policy", "policydecision", "permission",
  "permissions", "executor", "executortoken", "credentials", "credential",
  "secret", "providerresult", "executionstatus", "executionresult",
  "completed",
]);

function findReservedAuthorityKey(value: unknown, path = "action.arguments"): string | undefined {
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      const found = findReservedAuthorityKey(value[index], path + "[" + index + "]");
      if (found) return found;
    }
    return undefined;
  }
  if (value !== null && typeof value === "object") {
    for (const [key, nested] of Object.entries(value)) {
      const normalizedKey = key.replace(/[^a-z0-9]/gi, "").toLowerCase();
      if (RESERVED_AUTHORITY_KEYS.has(normalizedKey)) return path + "." + key;
      const found = findReservedAuthorityKey(nested, path + "." + key);
      if (found) return found;
    }
  }
  return undefined;
}

export const PALPAEvidenceReferenceSchema = z.object({
  evidenceId: Id,
  artifactRef: Id,
  artifactDigest: Sha256.optional(),
  kind: z.enum(["audio", "transcript", "text", "image", "document", "semantic", "context"]),
  locator: z.object({
    start: z.number().int().nonnegative().optional(),
    end: z.number().int().positive().optional(),
    unit: z.enum(["utf8_byte", "unicode_code_point", "millisecond"]).optional(),
  }).strict().optional(),
  claim: z.string().min(1).max(500),
}).strict().superRefine((value, ctx) => {
  const locator = value.locator;
  if (!locator) return;
  if ((locator.start === undefined) !== (locator.end === undefined)) {
    ctx.addIssue({ code: "custom", message: "Locator start and end must be supplied together.", path: ["locator"] });
  }
  if (locator.start !== undefined && locator.end !== undefined && locator.end <= locator.start) {
    ctx.addIssue({ code: "custom", message: "Locator end must be greater than start.", path: ["locator", "end"] });
  }
  if ((locator.start !== undefined || locator.end !== undefined) && locator.unit === undefined) {
    ctx.addIssue({ code: "custom", message: "Locator unit is required when offsets are supplied.", path: ["locator", "unit"] });
  }
});

export const PALPAUncertaintyItemSchema = z.object({
  fieldPath: Id,
  kind: z.enum(["acoustic", "transcription", "language_identification", "orthographic", "semantic", "entity_resolution", "missing_field", "conflicting_evidence", "temporal", "scope"]),
  description: z.string().min(1).max(1_000),
  alternatives: z.array(z.string().min(1).max(500)).max(10).default([]),
  evidenceIds: z.array(Id).max(50).default([]),
}).strict();

export const PALPAActionProposalV1Schema = z.object({
  schemaVersion: z.literal("1.0.0"),
  proposalId: Id,
  proposalVersion: z.number().int().positive(),
  producer: z.object({
    name: z.literal("PAL"),
    aspect: z.enum(["PAL-M2A", "PAL-PA"]),
    version: Id,
    buildRef: Id.optional(),
  }).strict(),
  createdAt: DateTime,
  expiresAt: DateTime,
  origin: z.object({
    sessionRef: Id,
    modality: z.enum(["voice", "text", "image", "mixed"]),
    provider: Id.optional(),
    model: Id.optional(),
    modelVersion: Id.optional(),
    sourceArtifacts: z.array(z.object({
      artifactRef: Id,
      kind: z.enum(["audio", "transcript", "text", "image", "document"]),
      digest: Sha256.optional(),
      capturedAt: DateTime.optional(),
    }).strict()).min(1).max(100),
    transformations: z.array(z.object({
      name: Id,
      version: Id,
      inputArtifactRef: Id,
      outputArtifactRef: Id,
    }).strict()).max(100).default([]),
  }).strict(),
  interpretation: z.object({
    intent: z.object({
      label: Id,
      summary: z.string().min(1).max(2_000),
      evidenceIds: z.array(Id).min(1).max(100),
    }).strict(),
    languageSpans: z.array(z.object({
      languageTag: z.string().min(2).max(35),
      start: z.number().int().nonnegative(),
      end: z.number().int().positive(),
      unit: z.enum(["utf8_byte", "unicode_code_point", "millisecond"]),
      evidenceId: Id,
    }).strict()).max(1_000).default([]),
    entities: z.array(z.object({
      entityId: Id,
      type: Id,
      value: z.string().min(1).max(2_000),
      normalizedValue: z.string().max(2_000).optional(),
      evidenceIds: z.array(Id).min(1).max(50),
    }).strict()).max(500).default([]),
    constraints: z.array(z.object({
      constraintId: Id,
      description: z.string().min(1).max(1_000),
      evidenceIds: z.array(Id).min(1).max(50),
    }).strict()).max(500).default([]),
    alternatives: z.array(z.object({
      summary: z.string().min(1).max(1_000),
      evidenceIds: z.array(Id).max(50),
    }).strict()).max(20).default([]),
  }).strict(),
  action: z.object({
    capabilityId: Id,
    operation: Id,
    resource: z.object({ type: Id, reference: Id.optional() }).strict(),
    target: z.object({ kind: Id, reference: Id.optional(), display: z.string().max(500).optional() }).strict(),
    arguments: z.record(z.string().min(1).max(160), JsonValue).superRefine((value, ctx) => {
      const failure = validateJsonBudget(value);
      if (failure) ctx.addIssue({ code: "custom", message: failure });
    }),
    preconditions: z.array(z.object({
      kind: Id,
      resourceRef: Id.optional(),
      expectedVersion: Id.optional(),
      expectedDigest: Sha256.optional(),
      description: z.string().max(500).optional(),
    }).strict()).max(100).default([]),
    requestedEffect: z.string().min(1).max(2_000),
    evidenceIds: z.array(Id).min(1).max(200),
  }).strict(),
  uncertainty: z.object({
    disposition: z.enum(["ready_for_proposal", "needs_clarification", "abstained"]),
    items: z.array(PALPAUncertaintyItemSchema).max(200).default([]),
    clarificationPrompt: z.string().min(1).max(1_000).optional(),
    abstentionReason: z.string().min(1).max(1_000).optional(),
  }).strict().superRefine((value, ctx) => {
    if (value.disposition === "needs_clarification") {
      if (value.items.length === 0) ctx.addIssue({ code: "custom", message: "Clarification requires uncertainty items.", path: ["items"] });
      if (!value.clarificationPrompt) ctx.addIssue({ code: "custom", message: "Clarification requires a prompt.", path: ["clarificationPrompt"] });
    }
    if (value.disposition === "abstained" && !value.abstentionReason) {
      ctx.addIssue({ code: "custom", message: "Abstention requires a reason.", path: ["abstentionReason"] });
    }
    if (value.disposition === "ready_for_proposal" && value.items.length > 0) {
      ctx.addIssue({ code: "custom", message: "Ready proposals cannot contain unresolved uncertainty items.", path: ["items"] });
    }
  }),
  riskHints: z.object({
    impact: z.enum(["low", "moderate", "high", "critical", "unknown"]),
    reversibility: z.enum(["reversible", "partially_reversible", "irreversible", "unknown"]),
    externalVisibility: z.enum(["internal", "external", "public", "unknown"]),
    financialExposure: z.enum(["none", "low", "material", "high", "unknown"]),
    privacySensitivity: z.enum(["none", "low", "sensitive", "highly_sensitive", "unknown"]),
    rationale: z.string().min(1).max(1_000),
  }).strict(),
  evidence: z.array(PALPAEvidenceReferenceSchema).min(1).max(500),
  integrity: z.object({
    idempotencyKey: Id,
  }).strict(),
}).strict().superRefine((proposal, ctx) => {
  if (Date.parse(proposal.expiresAt) <= Date.parse(proposal.createdAt)) {
    ctx.addIssue({ code: "custom", message: "expiresAt must be later than createdAt.", path: ["expiresAt"] });
  }

  const evidenceIds = new Set(proposal.evidence.map((item) => item.evidenceId));
  if (evidenceIds.size !== proposal.evidence.length) {
    ctx.addIssue({ code: "custom", message: "Evidence IDs must be unique within a proposal.", path: ["evidence"] });
  }
  const sourceArtifactRefs = proposal.origin.sourceArtifacts.map((item) => item.artifactRef);
  const artifactRefs = new Set(sourceArtifactRefs);
  if (artifactRefs.size !== sourceArtifactRefs.length) {
    ctx.addIssue({ code: "custom", message: "Source artifact references must be unique within a proposal.", path: ["origin", "sourceArtifacts"] });
  }
  for (const transformation of proposal.origin.transformations) {
    if (!artifactRefs.has(transformation.inputArtifactRef)) {
      ctx.addIssue({ code: "custom", message: "Transformation input artifact is not declared by the source or an earlier transformation.", path: ["origin", "transformations"] });
    }
    if (artifactRefs.has(transformation.outputArtifactRef)) {
      ctx.addIssue({ code: "custom", message: "Transformation output artifact references must be new and unique in the provenance chain.", path: ["origin", "transformations"] });
    }
    artifactRefs.add(transformation.outputArtifactRef);
  }
  for (const item of proposal.evidence) {
    if (!artifactRefs.has(item.artifactRef)) {
      ctx.addIssue({ code: "custom", message: "Evidence references an artifact outside the declared provenance chain.", path: ["evidence"] });
    }
  }
  const referencedIds = [
    ...proposal.interpretation.intent.evidenceIds,
    ...proposal.interpretation.entities.flatMap((item) => item.evidenceIds),
    ...proposal.interpretation.constraints.flatMap((item) => item.evidenceIds),
    ...proposal.interpretation.alternatives.flatMap((item) => item.evidenceIds),
    ...proposal.action.evidenceIds,
    ...proposal.uncertainty.items.flatMap((item) => item.evidenceIds),
  ];
  for (const evidenceId of referencedIds) {
    if (!evidenceIds.has(evidenceId)) {
      ctx.addIssue({ code: "custom", message: "Referenced evidence is not declared: " + evidenceId, path: ["evidence"] });
    }
  }
  const reservedKeyPath = findReservedAuthorityKey(proposal.action.arguments);
  if (reservedKeyPath) {
    ctx.addIssue({ code: "custom", message: "Reserved authority field is forbidden in action arguments: " + reservedKeyPath, path: ["action", "arguments"] });
  }

  for (const span of proposal.interpretation.languageSpans) {
    if (span.end <= span.start) {
      ctx.addIssue({ code: "custom", message: "Language span end must be greater than start.", path: ["interpretation", "languageSpans"] });
    }
    if (!evidenceIds.has(span.evidenceId)) {
      ctx.addIssue({ code: "custom", message: "Language span references undeclared evidence.", path: ["interpretation", "languageSpans"] });
    }
  }
});

export type PALPAActionProposalV1 = z.infer<typeof PALPAActionProposalV1Schema>;

export function parsePALPAActionProposalV1(input: unknown): PALPAActionProposalV1 {
  return PALPAActionProposalV1Schema.parse(input);
}
