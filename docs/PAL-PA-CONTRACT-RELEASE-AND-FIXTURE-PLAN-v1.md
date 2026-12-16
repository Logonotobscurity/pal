# PAL-PA ActionProposalV1 — shared contract release plan

Status: Contract-hardening plan; implementation and CI verification pending  
Contract: ActionProposalV1 1.0.0  
Owner: PAL producer contract  
Consumer: VOXFLOW

## 1. Authority and source of truth

The producer-side Zod definition at `src/core/schemas/pal-pa-action-proposal-v1.ts` is the semantic source of truth for version 1.0.0. The JSON Schema artifact is a generated interoperability projection, not a second hand-maintained schema.

The release process MUST pin:
- the exact PAL commit and producer schema version;
- JSON Schema Draft 2020-12;
- the generator implementation and version;
- generation options, including how Zod refinements are represented;
- a checksum for the published schema artifact.

Do not publish a generated schema as complete validation if Zod refinements were omitted or weakened. Generation MUST fail closed or explicitly annotate every invariant that cannot be represented in JSON Schema. The consumer must implement those invariants independently.

## 2. Contract artifacts

The versioned release bundle is expected to contain:
- `schema/action-proposal-v1.schema.json`: generated Draft 2020-12 structural schema;
- `fixtures/valid/minimal-ready.json`: smallest valid proposal;
- `fixtures/valid/code-switch-yoruba-pidgin.json`: Unicode-preserving mixed-language proposal;
- `fixtures/valid/clarification-required.json`: unresolved uncertainty with a prompt;
- `fixtures/valid/abstained.json`: abstention with a reason;
- `fixtures/invalid/unsupported-version.json`;
- `fixtures/invalid/unknown-top-level-field.json`;
- `fixtures/invalid/forged-authority-key-nested.json`;
- `fixtures/invalid/duplicate-evidence-id.json`;
- `fixtures/invalid/undeclared-evidence-reference.json`;
- `fixtures/invalid/provenance-shadowing.json`;
- `fixtures/invalid/invalid-time-window.json`;
- `fixtures/invalid/invalid-evidence-locator.json`;
- `fixtures/invalid/ready-with-unresolved-uncertainty.json`.

Fixtures are synthetic test data. They must contain no real customer data, credentials, provider tokens, or personal information.

## 3. Invariants not delegated to JSON Schema

Both producer and consumer MUST independently enforce:
1. `expiresAt > createdAt`.
2. Evidence IDs are unique.
3. Source artifact references are unique.
4. Each transformation input refers to a source or earlier transformation output.
5. Each transformation output is new and unique in the ordered provenance chain.
6. Every evidence artifact reference resolves within that chain.
7. Every evidence ID referenced by intent, entities, constraints, alternatives, action, uncertainty and language spans exists.
8. Language span end is greater than start.
9. `needs_clarification` requires uncertainty items and a clarification prompt.
10. `abstained` requires an abstention reason.
11. `ready_for_proposal` cannot carry unresolved uncertainty items.
12. Action arguments obey node, depth, string, array, object and key-size budgets.
13. Authority-bearing keys are recursively rejected after punctuation/case normalization.
14. The consumer resolves artifact references only through its own authorized storage; it never fetches arbitrary proposal-supplied URLs.

The exact limits and reserved-key set are part of the versioned contract. Changes that alter acceptance behavior require compatibility review and may require a new major version.

## 4. Unicode and numeric preservation

- Preserve original Unicode strings byte-for-byte at the JSON text boundary; do not silently normalize NFC/NFD.
- Include Yorùbá diacritics, Nigerian Pidgin, and mixed-language examples in fixtures.
- Use decimal strings plus explicit currency/unit fields for money and high-precision values.
- Evidence offsets MUST state their unit: UTF-8 bytes, Unicode code points, or milliseconds.
- Do not compare offsets from different units without an explicit conversion backed by source metadata.

## 5. Versioning and compatibility

- Consumers reject unsupported major schema versions.
- Unknown fields are rejected under the strict contract.
- Additive fields are not automatically safe because strict consumers reject unknown properties; coordinate producer and consumer rollout.
- Field removal, rename, type changes, enum narrowing, changed meaning, or changed invariant semantics require a new major version.
- Persist exact schema version, producer build reference, received payload digest and acceptance timestamp with every accepted proposal.
- Never use a PAL-provided digest as the authoritative action digest. VOXFLOW computes its own digest after trusted identity and resource resolution.

## 6. Cross-repository conformance

A release candidate is not publishable until:
- the generated schema is reproducible from the pinned producer commit;
- every valid fixture passes producer Zod validation and consumer validation;
- every invalid fixture is rejected by both;
- invariant-specific tests run in both repositories;
- the consumer independently tests tenant/actor spoofing, unknown capability, replay, expiry and cross-tenant artifact access;
- the fixture manifest records expected outcome and invariant ID;
- the test report records exact commit SHAs and tool versions.

Do not claim conformance from schema compilation alone. Do not claim the CI baseline is green while GitHub Actions execution remains unresolved.

## 7. Security boundary

ActionProposalV1 remains a proposal only. It is not an authorization grant, approval, capability token, execution command, or completion receipt. PAL-M2A interprets and proposes; PAL-PA packages the proposal; VOXFLOW authenticates the producer, resolves tenant/actor/resource context, independently validates, applies policy, records approval and controls execution eligibility.

No production external action is enabled by this contract release. The outstanding PAL credential incident and all P0 security-release gates remain independent blockers.

## 8. Implementation sequence

1. Add a deterministic schema-generation script using the repository's pinned Zod 4 API.
2. Make generation fail if the output contains unresolved/unsafe representations of refinements.
3. Add the fixture set and producer-side conformance tests.
4. Publish the schema and fixtures as a versioned PAL contract bundle.
5. Pin that exact bundle in VOXFLOW and add independent consumer-side conformance tests.
6. Only after conformance, implement the proposal-only adapter. Keep execution simulated.

## 9. Current status

This document defines the release and conformance requirements. It does not claim that the JSON Schema, fixtures, generator, consumer validator, endpoint, or integration have been implemented or tested.
