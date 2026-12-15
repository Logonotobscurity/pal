# PAL-PA ActionProposalV1 — contract specification

Status: Initial wire-contract implementation on the PAL-PA documentation branch  
Schema version: 1.0.0  
Consumer: Future VOXFLOW adapter; no adapter is implemented by this schema.

## 1. Contract role

ActionProposalV1 is a versioned, typed, evidence-linked proposal from PAL to an authority plane. It is not an approval, capability grant, execution instruction, or proof of completion.

PAL remains the primary family name. PAL-M2A is the current meaning-to-action implementation; PAL-PA is the new Permissioned Action Layer aspect that formalizes this proposal boundary.

## 2. Trust boundary

The payload deliberately contains no trusted tenant ID, actor ID, role, membership assertion, policy decision, approval state, approver identity, permission token, executor credential, provider result, execution status or completion claim.

VOXFLOW must derive identity and tenancy from authenticated service context and its own records. Unknown structural fields are rejected by strict schemas. The PAL schema also recursively rejects reserved authority keys in action arguments, including common underscore/hyphen/case variants of tenant, actor, role, approval, policy, credential and execution fields. The VOXFLOW adapter must repeat this check at its trust boundary; producer-side validation is not a security control for the consumer.

Action arguments are data, never instructions to invoke a function. VOXFLOW maps capabilityId to a server-side allowlisted capability registry; it must not dynamically resolve arbitrary tool names or URLs from proposal input.

## 3. Contract sections

- schemaVersion: explicit compatibility version.
- proposalId and proposalVersion: immutable producer identity and optimistic version.
- producer: PAL aspect, build and version provenance.
- origin: session reference, modality, source artifact references and transformation history.
- interpretation: intent hypothesis, language spans, entities, constraints and alternative readings.
- action: capability identifier, operation, resource, target, exact arguments, preconditions and evidence.
- uncertainty: separate acoustic, transcription, language, orthographic, semantic, entity, missing-field, conflict, temporal and scope uncertainty.
- riskHints: impact, reversibility, visibility, financial and privacy hints. These are untrusted hints, not policy.
- evidence: references that support claims and action arguments.
- integrity: producer idempotency key. Deduplicate by authenticated producer identity + proposal ID + immutable version; never trust the key alone as an authorization control.

## 4. Data design constraints

1. IDs are opaque strings; do not infer tenancy from ID prefixes.
2. Timestamps are ISO 8601 with explicit timezone offsets.
3. Preserve original Unicode source artifacts. RFC 8785 requires Unicode string data to be preserved as-is during JCS serialization. If normalization is needed for search or semantic comparison, store it as a separately versioned transformation.
4. Financial amounts and high-precision decimals must be decimal strings plus explicit currency/unit fields, not IEEE-754 JSON numbers.
5. Evidence locators specify the offset unit. Byte offsets, Unicode code-point offsets and audio milliseconds are not interchangeable.
6. Evidence references must resolve to authorized stored artifacts. Do not fetch arbitrary URLs from a proposal.
7. contentDigest is a claim until the receiving side recomputes it. The producer and consumer must agree on the exact canonicalization profile and digest scope before cross-service verification is enabled.
8. The schema validates shape and local consistency; it does not prove that a transcript, intent, entity, risk hint or claim is true.

## 5. Canonical digest profile — VOXFLOW-owned, not part of the producer proposal

ActionProposalV1 intentionally does not carry an authoritative action digest. PAL does not know the trusted tenant/actor context, final resource resolution, server-side defaults or all policy-relevant execution attributes. VOXFLOW must construct and hash the resolved action itself before approval. Define a separate canonical action object:
- include capability ID, operation, resource, target, exact arguments and preconditions;
- exclude mutable presentation labels and non-authoritative model confidence;
- include proposal ID/version and schema version in a separately specified envelope digest;
- canonicalize using RFC 8785/JCS;
- reject duplicate JSON property names before parsing where the parser can preserve that signal;
- preserve Unicode exactly; do not silently NFC/NFD-normalize strings;
- represent money and high-precision quantities as strings with explicit currency/units;
- hash with SHA-256 and encode as sha256:<lowercase hex>.

The receiver must reconstruct the canonical action from the exact operation it will execute, after resource resolution and defaults, then compare the digest with the approved binding. Never trust the producer-supplied digest alone.

## 6. Uncertainty gate

- ready_for_proposal: no unresolved consequential uncertainty remains.
- needs_clarification: at least one unresolved item and a user-facing clarification prompt are required.
- abstained: a reason is required; no executable proposal may be created.

The schema does not decide confidence thresholds. Thresholds must be calibrated by language, domain, action class and field. A model's raw confidence is not automatically calibrated probability.

## 7. Compatibility

- Consumers reject unsupported schema versions and unknown security-relevant fields.
- Removing/renaming fields or changing semantics requires a new major version.
- Keep golden fixtures for valid, invalid, multilingual, large-number, duplicate-key and adversarial inputs.
- Store exact schema version and producer build reference with every accepted proposal.

## 8. Implementation status

The TypeScript Zod schema and unit tests are added in this branch. They are not yet wired into PAL persistence, API routes or VOXFLOW ingestion. The GitHub Actions workflow has not reported a run for the current draft PR/branch at the time of this check, so the tests and typecheck remain unverified. The producer digest is a declared field but is not cryptographically recomputed by this schema. Tests have not yet been executed in CI at the time of writing.

## 9. References

- JSON Schema Draft 2020-12: https://json-schema.org/draft/2020-12
- RFC 8785 — JSON Canonicalization Scheme: https://www.rfc-editor.org/rfc/rfc8785
- NIST SP 800-162 — ABAC: https://csrc.nist.gov/pubs/sp/800/162/upd2/final
