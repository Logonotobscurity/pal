import { describe, expect, it } from "vitest";
import { PALPAActionProposalV1Schema } from "@/core/schemas/pal-pa-action-proposal-v1";

const digest = "sha256:" + "a".repeat(64);

function validProposal() {
  return {
    schemaVersion: "1.0.0",
    proposalId: "prop_01",
    proposalVersion: 1,
    producer: { name: "PAL", aspect: "PAL-M2A", version: "0.4.0", buildRef: "git:abc123" },
    createdAt: "2026-12-15T10:00:00.000Z",
    expiresAt: "2026-12-15T10:05:00.000Z",
    origin: {
      sessionRef: "session_01",
      modality: "voice",
      provider: "sahara",
      model: "asr",
      modelVersion: "2.5",
      sourceArtifacts: [{ artifactRef: "artifact_transcript_01", kind: "transcript", digest }],
      transformations: [],
    },
    interpretation: {
      intent: { label: "message.send", summary: "Send a payment reminder", evidenceIds: ["ev_transcript"] },
      languageSpans: [{ languageTag: "yo", start: 0, end: 12, unit: "unicode_code_point", evidenceId: "ev_transcript" }],
      entities: [{ entityId: "entity_recipient", type: "person", value: "Adé", evidenceIds: ["ev_transcript"] }],
      constraints: [],
      alternatives: [],
    },
    action: {
      capabilityId: "messaging.send",
      operation: "send",
      resource: { type: "message" },
      target: { kind: "contact", reference: "contact_ref_01", display: "Adé" },
      arguments: { message: "Ẹ kú àárọ̀", amount: "1500.00", currency: "NGN" },
      preconditions: [],
      requestedEffect: "Send one payment reminder to the selected contact.",
      evidenceIds: ["ev_transcript"],
    },
    uncertainty: { disposition: "ready_for_proposal", items: [] },
    riskHints: {
      impact: "moderate",
      reversibility: "irreversible",
      externalVisibility: "external",
      financialExposure: "none",
      privacySensitivity: "sensitive",
      rationale: "External message to a contact.",
    },
    evidence: [{
      evidenceId: "ev_transcript",
      artifactRef: "artifact_transcript_01",
      artifactDigest: digest,
      kind: "transcript",
      claim: "The utterance requests a payment reminder.",
      locator: { start: 0, end: 12, unit: "unicode_code_point" },
    }],
    integrity: { idempotencyKey: "pal:prop_01:v1" },
  };
}

describe("PAL-PA ActionProposalV1", () => {
  it("accepts a complete proposal with code-switched Unicode and provenance", () => {
    expect(PALPAActionProposalV1Schema.safeParse(validProposal()).success).toBe(true);
  });

  it("rejects forged identity and approval fields at the root", () => {
    const input = { ...validProposal(), tenantId: "tenant_forged", actorId: "user_forged", approved: true };
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });

  it("rejects unknown root fields rather than silently stripping them", () => {
    const input = { ...validProposal(), policyDecision: { allowed: true } };
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });

  it("rejects nested authority claims inside arbitrary action arguments", () => {
    const input = validProposal();
    Object.assign(input.action.arguments, { recipient: { tenantId: "tenant_forged" } });
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });

  it.each(["Tenant_ID", "tenant-id", "Tenant.ID"])(
    "rejects authority keys with case and punctuation variations: %s",
    (key) => {
      const input = validProposal();
      Object.assign(input.action.arguments, { recipient: { [key]: "forged" } });
      expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
    },
  );

  it.each(["tenant", "actor", "user", "approval", "policy", "executor", "credentials", "provider_result", "execution.status"])(
    "rejects reserved authority argument key %s",
    (key) => {
      const input = validProposal();
      Object.assign(input.action.arguments, { [key]: "untrusted" });
      expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
    },
  );

  it("rejects duplicate source artifact references", () => {
    const input = validProposal();
    input.origin.sourceArtifacts.push({ ...input.origin.sourceArtifacts[0]! });
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });

  it("rejects a transformation output that shadows an existing artifact", () => {
    const input = validProposal();
    input.origin.transformations.push({
      name: "transcribe",
      version: "1.0.0",
      inputArtifactRef: "artifact_transcript_01",
      outputArtifactRef: "artifact_transcript_01",
    });
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });

  it("bounds deeply nested and oversized action argument payloads", () => {
    const input = validProposal();
    Object.assign(input.action.arguments, { batch: Array(1001).fill("item") });
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });

  it("rejects action arguments beyond the nesting-depth limit", () => {
    const input = validProposal();
    let nested: unknown = "leaf";
    for (let index = 0; index < 14; index += 1) nested = { child: nested };
    Object.assign(input.action.arguments, { nested });
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });

  it("rejects duplicate evidence identifiers", () => {
    const input = validProposal();
    input.evidence.push({ ...input.evidence[0]! });
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });

  it("requires evidence artifacts to belong to the declared provenance chain", () => {
    const input = validProposal();
    input.evidence[0]!.artifactRef = "undeclared_artifact";
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });

  it("requires all evidence references to resolve within the proposal", () => {
    const input = validProposal();
    input.action.evidenceIds = ["ev_missing"];
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });

  it("requires a prompt and uncertainty item for clarification", () => {
    const input = validProposal();
    Object.assign(input.uncertainty, { disposition: "needs_clarification", items: [], clarificationPrompt: "Which contact?" });
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });

  it("requires an abstention reason", () => {
    const input = validProposal();
    Object.assign(input.uncertainty, { disposition: "abstained", items: [] });
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });

  it("rejects proposals that expire before they are created", () => {
    const input = validProposal();
    input.expiresAt = "2026-12-15T09:59:59.000Z";
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });

  it("requires ordered evidence offsets and an explicit unit", () => {
    const input = validProposal();
    const firstEvidence = input.evidence[0];
    if (firstEvidence) firstEvidence.locator = { start: 12, end: 2, unit: "unicode_code_point" };
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });

  it("does not accept a producer-supplied authoritative action digest", () => {
    const input = validProposal();
    Object.assign(input.integrity, { contentDigest: digest });
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });

  it("does not accept approval or execution lifecycle fields", () => {
    const input = { ...validProposal(), status: "approved" };
    expect(PALPAActionProposalV1Schema.safeParse(input).success).toBe(false);
  });
});
