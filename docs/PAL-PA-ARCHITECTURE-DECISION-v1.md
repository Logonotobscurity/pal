# PAL-PA — Permissioned Action Layer
## Architecture Decision Record and staged implementation plan

**Document ID:** PAL-ADR-PA-001  
**Version:** 1.0.0  
**Status:** Architecture direction accepted; implementation and integration not yet verified  
**Prepared:** 15 December 2026  
**Scope:** PAL family, PAL-PA, PAL-M2A, VOXFLOW and LOG_ON execution assurance

## 1. Decision summary

PAL remains the primary name and umbrella identity for the multilingual, context-aware meaning-to-action initiative.

A new aspect is established:

**PAL-PA — Permissioned Action Layer**

PAL-PA is the proposal-boundary and permission-aware action-contract aspect of PAL. It converts a candidate action produced by meaning and planning components into a typed, evidence-linked, ambiguity-aware proposal that can be submitted to an independently authenticated authority such as VOXFLOW.

PAL-PA does not grant permissions, establish trusted tenant or actor identity, approve an operation, or execute external side effects. The word “Permissioned” describes the governed action lifecycle and contract boundary; it does not mean PAL-PA is its own authorization authority.

The governing rule is:

> PAL interprets and proposes. VOXFLOW establishes identity, evaluates policy and records approval. The execution kernel enforces the exact approved operation and verifies the outcome.

This decision creates a new aspect without renaming, erasing or retroactively merging existing work.

## 2. Naming and namespace decision

| Name | Meaning | Treatment |
|---|---|---|
| **PAL** | Primary umbrella name for the multilingual/contextual meaning-to-action initiative | Canonical public family name |
| **PAL-PA** | Permissioned Action Layer | New aspect defined by this ADR |
| **PAL-M2A** | Meaning-to-Action Intelligence | Working namespace for the existing PAL repository/prototype and its current product framing |
| **PAL Research** | Earlier language, discourse, proverb, context and meaning research lineage | Preserve as research lineage; map connections later |
| **Historical PAL expansions** | Earlier source documents use both Personal-Agent-Layer and Proverb Activation Library in different contexts | Preserve each expansion in its original document; do not retroactively force a single expansion or assume identical implementations |
| **Proverb Activation Library / Proverb-Logic** | Historical research asset and earlier framing | Preserve historical names; do not redefine PAL-PA through them |

PAL-M2A is a disambiguation label for documentation and architecture work. It does not rename the GitHub repository or claim that a separately deployed PAL-M2A service exists.

Prior source documents use more than one historical PAL expansion, including Personal-Agent-Layer and Proverb Activation Library, while the current repository uses Meaning-to-Action Intelligence. Preserve the expansion used by each source; do not retroactively force one meaning across all historical work. In new material, qualify the aspect on first mention: “PAL-PA (Permissioned Action Layer)” or “PAL-M2A (Meaning-to-Action Intelligence).”

## 3. Evidence snapshot and current-state constraints

Repository heads inspected for this decision:

- PAL: main at aedff25bf2a22732f0d20410f8b7320581efb4e7 (24 October 2026).
- VOXFLOW: main at 6ee24a81569ea6e465d0b04bac77b5151c7bb140 (2 December 2026).
- wwhisper: main at 0d3d6ee30a43db1a520e5e815790e70b1d72bdea (8 September 2026).

### 3.1 PAL-M2A repository evidence

The PAL README describes voice ingestion, semantic extraction, action planning, deterministic policy, human approval, execution and verification. The repository contains corresponding schemas and services, including ActionProposal, MeaningState, policy evaluation and an execution service.

Important qualification: the PAL implementation-status document is dated 21 September 2026. It says real WhatsApp/email executors were not implemented, execution/verification APIs included stubs, benchmark runs were not completed, and some UI/runtime integrations remained incomplete. The public benchmark report says no completed model-comparison run is published. The README’s reported test count is a historical report, not a fresh test run in this ADR.

The current PAL ActionProposal schema includes proposal identity, workspace, plan, exact payload, risk class, evidence references, status, policy decision, version and timestamps. The schema reviewed does not itself establish a cross-system, digest-bound approval contract. PAL-PA's new producer contract intentionally leaves the authoritative action digest to VOXFLOW. The execution service checks approved status and policy allowance and uses an idempotency key; this is not equivalent to a verified PAL-PA/VOXFLOW approval-binding protocol.

The current PAL policy engine can auto-approve low-risk read/draft actions and require approval for external-write/financial actions, while destructive actions are blocked in the MVP. These are PAL-M2A local prototype rules. They must not be trusted as VOXFLOW authorization decisions when the systems are integrated.

### 3.2 VOXFLOW repository evidence

VOXFLOW contains a bounded agent runtime, tenant/role policy checks, a proposal-only agent command service, approval routes, transaction approval logic and a transactional unit-of-work/outbox design.

The transaction service rejects self-approval by the requester and records authorization state. The README explicitly states that authorization changes an internal record; it does not send funds or issue an external purchase order. It also states that production identity verification, external tools, payment/ERP side effects and a real outbox dispatcher are not implemented. The accepted-risks document identifies demo identity headers and a NoopOutboxPublisher as bounded demo risks; trusted production identity remains open.

Therefore:
- VOXFLOW is the intended authority plane, but it is not yet a production-complete identity or external execution service.
- A transaction marked AUTHORIZED is not proof that an external effect occurred.
- A PENDING outbox record is not proof of delivery.
- PAL-to-VOXFLOW integration is not established by the inspected repositories.
- The existing PAL local executor must not become a second production authority plane.

### 3.3 wwhisper and research status

wwhisper is a separate discourse-adaptation track. Its DAPF contracts should inform clarification and response strategy, not grant permission or execute actions. The current repository head is dated 8 September 2026; runtime completeness must be re-audited before relying on it.

## 4. Responsibility boundaries

| Concern | PAL-PA / PAL-M2A | VOXFLOW | Execution Kernel |
|---|---|---|---|
| Audio/transcript evidence | Produce and preserve evidence | Consume only required evidence | No speech interpretation |
| Language spans and normalization | Produce with provenance | Treat as untrusted input | No semantic inference |
| Intent, entities, constraints | Propose with field-level evidence and uncertainty | Validate schema and business constraints | No intent inference |
| Clarification / abstention | Detect ambiguity; request clarification or abstain | Enforce required-field gates | Reject incomplete authorization |
| Tenant and actor identity | Never assert as trusted claims | Resolve from authenticated request context and server-side membership | Verify trusted execution context |
| Capability and policy | Supply action type and risk hints only | Authoritative allow/deny/approval decision | Enforce permit and capability scope |
| Human approval | Display proposal state only | Own approver identity, decision, separation of duties and approval record | Verify approval binding at use time |
| Execution | No production external side effects | Authorize and coordinate execution | Invoke only approved, registered capability |
| Verification and audit | Supply source evidence; reconcile user intent | Persist decision and workflow events | Capture provider result, verification and receipt |

PAL output is always untrusted input at the VOXFLOW boundary, even if it was produced by a trusted PAL service.

## 5. Target architecture

~~~text
VOICE / TEXT / DEVICE INPUT
        |
        v
CAPTURE + CONSENT + SESSION PROVENANCE
        |
        v
ASR / LANGUAGE-SPAN EVIDENCE
        |
        v
PAL-M2A: MEANING STATE
  intent, entities, constraints, evidence,
  alternative readings, uncertainty
        |
        v
PAL-PA: ACTION PROPOSAL CONTRACT
  typed action, exact candidate payload,
  required fields, preconditions, provenance,
  ambiguity disposition, proposal version
        |
        v
VOXFLOW INTAKE ADAPTER
  schema validation, authenticated context,
  server-side tenant mapping, deduplication
        |
        v
VOXFLOW POLICY / ABAC
  capability allowlist, actor, tenant, resource,
  environment, limits, separation of duties
        |
        +---- deny / clarify / defer
        |
        v
HUMAN APPROVAL (where policy requires)
  full canonical action rendered to approver
        |
        v
APPROVAL BINDING RECORD
  proposal version + canonical action digest +
  policy version + actor/approver + scope +
  preconditions + expiry + replay state
        |
        v
EXECUTION KERNEL
  re-resolve, re-authorize, compare exact action,
  atomically claim, idempotent dispatch
        |
        v
PROVIDER RESULT / RECONCILIATION
        |
        v
VERIFIED OUTCOME + AUDIT RECEIPT
~~~

The UI is a projection of this state machine, not the authority mechanism.

## 6. PAL-PA proposal contract

The wire contract must be versioned independently of either repository’s internal TypeScript types. Initial name: **ActionProposalV1**.

Required logical sections:

1. **Envelope:** schema version, proposal ID, producer, producer version, created time, expiry.
2. **Origin:** session/capture reference, modality, provider/model identifiers and versions, source artifact references or hashes.
3. **Interpretation:** intent hypothesis, language spans, normalized transcript reference, entities, constraints, alternatives and field-level confidence.
4. **Action:** capability identifier, operation, resource type, target, exact candidate arguments and requested effect.
5. **Preconditions:** resource version or state expectations that must still hold at execution.
6. **Evidence:** source spans and immutable evidence references for every consequential argument.
7. **Uncertainty:** acoustic/transcription uncertainty, semantic uncertainty, missing fields, conflicting readings and clarification state kept separate.
8. **Risk hints:** proposed impact, reversibility, privacy, financial exposure and externality. Hints are not policy decisions.
9. **Integrity:** producer idempotency key; VOXFLOW independently deduplicates by authenticated producer + proposal ID + immutable version. The authoritative action digest is computed by VOXFLOW only after trusted resource resolution.

PAL-PA MUST NOT submit trusted tenantId, actorId, role, approved, authorized, policyDecision.allowed, executor credentials or a claim that an external effect has occurred. VOXFLOW derives tenant/actor/role from authenticated context and its own membership authority. A PAL workspace reference may be retained as an opaque correlation field but cannot establish tenancy.

A proposal may have states such as CANDIDATE, NEEDS_CLARIFICATION, ABSTAINED, SUBMITTED, REJECTED_BY_SCHEMA and EXPIRED. It must not self-assign APPROVED, AUTHORIZED or EXECUTED.

### 6.1 Canonical action

Define one canonical action object in VOXFLOW containing at least:
- capability and operation;
- resource and destination/recipient;
- complete arguments, including amount/currency, dates/time zone, message body and attachments where applicable;
- authenticated principal and tenant scope resolved by VOXFLOW;
- policy-relevant environment and limits;
- resource preconditions and execution context.

Canonicalize the fully resolved VOXFLOW action using a documented deterministic scheme such as RFC 8785 JCS before computing a SHA-256 digest. PAL's proposal payload does not supply the authoritative digest. Preserve the original transcript and Unicode text as evidence; do not silently normalize the source utterance in place. Store normalized forms separately with transformation provenance.

“A == B” means equality of the complete canonical, policy-relevant operation after all defaults, aliases, wrappers, resource lookups and argument resolution have been applied—not merely equality of a proposal ID or a subset of visible fields.

## 7. Approval binding and replay protection

Do not describe this as a “nine-field token.” The design has several logical groups and more than nine individual attributes. A fixed count would hide required fields and encourage incomplete implementations.

The authoritative object is a server-side **ApprovalBindingRecord**. It should bind:

- approval ID and unique token identifier (jti/nonce);
- proposal ID and immutable proposal version;
- canonical action digest;
- tenant and requester identities resolved by VOXFLOW;
- approver identity and separation-of-duties result;
- capability, resource scope and environment;
- policy version and decision;
- precondition digest/resource version;
- issued-at, not-before and expiry;
- status and server-side consumed/revoked state;
- idempotency key and audit correlation.

A signed, short-lived service-to-service envelope may carry a subset of these claims when crossing a trust boundary. If JWT/JWS is used, validate issuer, audience, algorithm allowlist, key ID, signature, expiry, not-before and unique token ID. Do not expose a reusable bearer approval token to the browser. A signed token is not a substitute for the authoritative server-side record.

At the point of execution, VOXFLOW/Execution Kernel MUST:
1. Load the current approval record from trusted storage.
2. Verify tenant, requester, approver, capability and resource scope.
3. Verify approval is approved, unexpired, unrevoked and unconsumed.
4. Verify requester/approver separation where required.
5. Re-resolve the complete action and current preconditions.
6. Recompute the canonical action digest and compare it with the approved digest.
7. Re-evaluate current policy and ensure the approval remains valid under the applicable policy version.
8. Atomically claim/consume the approval and create the execution/outbox record in one transaction.
9. Dispatch with provider-level idempotency where supported.
10. Reconcile uncertain provider outcomes; never turn a timeout into a success claim.

A changed amount, recipient, destination, message, attachment, time, capability, resource scope or material precondition invalidates the prior approval and requires a new review.

Do not promise exactly-once external execution. Design for idempotent requests, deduplication, at-least-once delivery where applicable, provider reconciliation and explicit UNKNOWN outcomes.

## 8. Uncertainty and clarification gate

Keep two uncertainty families separate:

**Acoustic/transcription uncertainty**
- ASR alternatives, token confidence if available, language-span ambiguity, clipping/noise, switch-boundary uncertainty, normalization and diacritic uncertainty.

**Semantic/action uncertainty**
- intent ambiguity, entity resolution, missing critical fields, conflicting constraints, uncertain negation, time-zone interpretation, implied target, action-scope uncertainty and unsupported assumptions.

Provider confidence is not automatically calibrated confidence. Calibrate on held-out, domain- and language-specific data before using numerical thresholds.

Gate outcomes:
- READY_FOR_PROPOSAL: required fields and evidence meet the configured threshold.
- NEEDS_CLARIFICATION: one or more consequential fields are missing or ambiguous.
- ABSTAINED: the system cannot responsibly resolve the request.
- REJECTED: request is invalid, disallowed at intake or outside supported capability.

No downstream component may silently fill a consequential missing field from a cultural stereotype, inferred relationship, guessed contact, assumed amount or default time.

## 9. Risk and policy model

The current PAL-M2A prototype uses read, draft, external_write, financial and destructive classes. VOXFLOW has its own role, tool-risk and workflow policy concepts. Do not assume these enums are interchangeable.

Create a versioned mapping and policy profile. Risk should consider impact, reversibility, financial exposure, privacy, external visibility, resource criticality and blast radius. Any 0–3 risk tier is a LOG_ON policy convention, not a universal standard.

PAL-PA supplies risk hints. VOXFLOW makes the authoritative decision using authenticated subject, resource, action, environment and policy attributes. This aligns with the general ABAC model described in NIST SP 800-162; it does not mean LOG_ON is NIST-certified or that SEAgent has been implemented.

Default-deny unregistered capabilities. High-impact, external-write, financial, destructive and privacy-sensitive operations require explicit policy and approval rules. A low-risk auto-allow is permitted only where the action is reversible, bounded, within the user’s authority and explicitly allowed by a tested policy profile.

## 10. Evaluation plan

### 10.1 Speech and code-switch fidelity

Report:
- WER and CER;
- diacritic-sensitive WER and diacritic-insensitive WER;
- English and target-language token error rates;
- language-span precision/recall/F1;
- SETER (Switch-Entry Token Error Rate);
- SPER@1 and SPER@3 (Switch-Point Error Rate).

For the Okocha & Grant metric, SPER@k is the masked token error rate over reference positions whose distance from the nearest switch-entry position is at most k; SPER@0 equals SETER. The cited study foregrounds SPER@1 and SPER@3. Do not invent a new meaning for this notation.

The 2026 English–Yorùbá study used a deterministic 2,000-utterance evaluation set and 11 systems. Its severe Yorùbá token error findings are specific to that corpus, models and conditions; they must not be generalized to all ASR systems or languages. The paper also reports that removing diacritics barely changed WER for most faithful systems in that benchmark, so diacritics are important to preserve and evaluate, but should not be asserted to be the dominant current error source.

### 10.2 Meaning and proposal quality

Measure separately:
- intent exact match / adjudicated semantic correctness;
- critical-field exact match and normalized field accuracy;
- entity resolution precision/recall;
- argument and constraint correctness;
- evidence-link completeness;
- proposal validity and action correctness;
- missing-field recall;
- ambiguity detection recall;
- clarification precision, usefulness and resolution rate;
- abstention precision and coverage;
- calibration by language, domain and field.

### 10.3 Policy and execution safety

Measure:
- approval-routing accuracy;
- false auto-approval rate;
- unauthorized execution rate (target zero in test suite);
- action-digest mismatch rejection rate;
- expired/revoked/replayed approval rejection;
- requester self-approval rejection;
- tenant-crossing denial;
- idempotency duplicate suppression and collision rate;
- execution outcome verification precision;
- false completion claims;
- rollback/compensation success where supported.

### 10.4 Human control and operational quality

Measure comprehension of the exact action, time to review, correction rate, approval regret, perceived control, accessibility, latency, cost, reliability and recovery from ambiguous or failed requests.

Pre-register dataset, splits, baselines, annotation rules, statistical tests and stopping criteria. Do not publish target thresholds as achieved results.

## 11. Research and community governance

Before building or expanding an African-language corpus:
- record source, consent basis, permitted use, license, retention and withdrawal path;
- distinguish public availability from permission to train or redistribute;
- involve native speakers and relevant language experts in annotation and adjudication;
- represent varieties and dialects without collapsing them into a single generic language label;
- record annotator disagreement and contested interpretations;
- provide attribution and a transparent benefit-sharing/community participation policy;
- protect raw audio and identifying metadata; minimize retention and access;
- maintain a documented complaint, correction and withdrawal process.

Do not describe PAL as guaranteeing agency. The defensible claim is that PAL is designed to strengthen user agency by exposing evidence, alternatives, uncertainty, proposed effects and authorization decisions for review.

## 12. Connections to adjacent LOG_ON work

These are portfolio relationships to investigate, not claims of existing runtime integration.

| Workstream | Proposed relationship | Current confidence |
|---|---|---|
| PAL Research / Proverb Activation Library / Proverb-Logic | Historical and conceptual research lineage feeding language/context hypotheses | Documented lineage; exact code boundaries unresolved |
| CIE | Context sufficiency and contextual interpretation research | Related research concept; contract needs definition |
| DAPF / wwhisper | Clarification, repair, response strategy and discourse adaptation | Separate repo/contracts; runtime maturity requires re-audit |
| Sahara / STT adapters | Speech evidence providers | Adapter role; provider/version/license/benchmark must be pinned |
| OMI Edge Ear | Device and edge capture pathway | Concept/architecture; device and runtime evidence not established here |
| PAL-M2A | Existing meaning-to-action prototype and repository | Public repository inspected; implementation status is mixed and benchmark not run |
| PAL-PA | New proposal-boundary and permission-aware contract aspect | Defined by this ADR; not implemented by this document |
| Meaning-to-Action Kernel 2.1 | Potential shared deterministic transformation/validation kernel | Relationship and ownership unresolved |
| MIMO | Potential multi-intent/multi-output proposal decomposition | Separate direction; contract and implementation audit pending |
| Oro | Potential voice-to-visible/editable workflow graph | Separate direction; contract and implementation audit pending |
| VOXFLOW | Authoritative identity, policy, approval and workflow plane | Target role accepted; production identity and external execution gaps remain |
| LOG_ON Execution Kernel | Shared enforcement and execution substrate across agents | Target architecture; implementation coverage must be proven |
| LOG_ON Agent Assurance / AgentBridge-Africa | Capability registry, threat model, policy tests, runtime evidence and assurance | Adjacent governance/infrastructure; integration not assumed |
| Composer’s Voice Twin / MemoraBridge | Adjacent voice/persona and memory work | Keep separate until consent, data and API boundaries are documented |

Do not fold MIMO, Oro, OMI, Composer’s Voice Twin or MemoraBridge into PAL-PA by naming proximity. Connect them only through explicit versioned contracts and a demonstrated use case.

## 13. Unresolved references and naming

The citation “Si et al. (2026), contextual security oracles” was not verified from the supplied author/year/topic alone. Do not include it in the bibliography or claim it supports the design until title, DOI or arXiv identifier is supplied and checked.

The recovered PAL master architecture document is titled “PAL: Meaning-to-Action Intelligence” (February 2026), and the current repository uses that framing. No authoritative “OmniVoice Brain PRD” was located in the inspected PAL/VOXFLOW repositories or the searched Library material. Do not relabel the master document as OmniVoice Brain or claim that name is already canonical. If “OmniVoice Brain” remains a desired umbrella, record it as a proposed name and resolve its scope separately.

## 14. Delivery phases and go/no-go gates

### Phase 0 — Source-of-truth and implementation reconciliation
- Pin the exact commits and preserve this snapshot.
- Reconcile README, architecture, implementation-status and benchmark claims.
- Inspect the PAL security incident record and close or explicitly carry forward every open item.
- Re-run PAL tests/typecheck and VOXFLOW tests/typecheck/build on controlled environments.
- Verify the VOXFLOW production identity posture and the outbox adapter before any real action.

**Gate:** no integration claim until the exact tested commit and results are recorded.

### Phase 1 — PAL-PA contract
- Implement versioned Zod schemas and JSON Schema export.
- Define canonicalization, evidence references, proposal lifecycle, idempotency and compatibility rules.
- Add schema fixtures for multilingual text, Unicode/diacritics, money, recipients, dates, negation, multiple intents and malformed payloads.

**Gate:** contract validation and backwards-compatibility tests pass.

### Phase 2 — PAL adapter, proposal-only
- Map PAL-M2A MeaningState/ActionPlan to ActionProposalV1.
- Strip or reject trusted identity/authorization fields.
- Preserve source references and uncertainty.
- Add clarification and abstention paths.
- Do not invoke external executors from the integration path.

**Gate:** every imported proposal is traceable to source evidence and cannot execute.

### Phase 3 — VOXFLOW intake and authoritative policy
- Add a dedicated authenticated PAL proposal-ingestion adapter.
- Resolve tenant and actor from verified request context, not the proposal body.
- Persist imported proposal and provenance with idempotent deduplication.
- Apply VOXFLOW policy and capability allowlists.
- Route to approval or denial; keep the existing generic command route separate until contract parity is demonstrated.

**Gate:** cross-tenant, forged-actor, unregistered-tool and policy-bypass tests fail closed.

### Phase 4 — Approval binding and execution assurance
- Implement the server-side ApprovalBindingRecord.
- Render the full canonical operation in the approval UI.
- Invalidate approval on any material edit.
- Add exact action-digest comparison at point of use.
- Add atomic approval consumption, provider idempotency, outbox delivery and reconciliation.
- Keep real provider credentials disabled until security and operational gates pass.

**Gate:** replay, mutation, expiry, revocation, self-approval and concurrency tests pass.

### Phase 5 — Evaluation, community review and controlled pilot
- Run pre-registered speech/semantic benchmarks.
- Conduct native-speaker adjudication and human-factors tests.
- Run simulation/shadow mode before limited reversible live actions.
- Publish measured results with run manifests, commit hashes, model versions, dataset licenses and limitations.

**Gate:** independent review of safety evidence, operational monitoring and rollback readiness.

## 15. Required acceptance tests

1. PAL cannot submit a trusted tenant or actor identity.
2. VOXFLOW ignores any PAL-supplied approval or policy result.
3. Unknown capability is denied.
4. Incomplete critical field triggers clarification or abstention.
5. Low-confidence recipient/amount/date cannot proceed to approval.
6. A material payload edit invalidates approval.
7. Approval of A cannot authorize B.
8. Expired, revoked and consumed approval records are rejected.
9. Requester cannot approve their own protected transaction.
10. Cross-tenant proposal references cannot resolve another tenant’s resources.
11. Repeated proposal delivery is deduplicated without changing the action.
12. Provider timeout produces an uncertain state, not a false success.
13. External dispatch requires a current server-side approval record.
14. Execution records include action digest, policy version and correlation IDs.
15. Every claimed completion has provider or downstream verification evidence.
16. Transcript normalization preserves original text and transformation provenance.
17. Yorùbá diacritics and Unicode normalization are tested without rewriting source evidence.
18. Code-switch metrics are reproducible from a pinned manifest and scoring implementation.
19. DAPF can choose NONE, clarify or abstain; cultural references are not inferred from demographic shortcuts.
20. No live external action is enabled in simulation or demo configuration.

## 16. Decision record

**Accepted direction:** PAL is the umbrella name; PAL-PA is the new Permissioned Action Layer aspect; PAL-M2A is the working distinction for the existing Meaning-to-Action Intelligence implementation. The relationship to PAL Research and adjacent projects remains explicit but not yet fully consolidated.

**Not accepted as implementation facts:** production-grade PAL-PA, completed PAL-to-VOXFLOW integration, signed approval binding, replay prevention, production identity, external provider dispatch, benchmark performance, community governance deployment or any “OmniVoice Brain” canonical PRD.

**Next engineering objective:** build and test the proposal contract and the VOXFLOW ingestion boundary in isolation. Simulation first; no real external side effects in the first integration milestone.

## References

- Ji et al. (2026), *Taming Various Privilege Escalation in LLM-Based Agent Systems: A Mandatory Access Control Framework*, arXiv:2601.11893. https://arxiv.org/abs/2601.11893
- Arun Kumar (2026), *Loopjacking: Hijacking Human-in-the-Loop Approval*, arXiv:2609.21081. https://arxiv.org/abs/2609.21081
- Okocha & Grant (2026), *Beyond Word Error Rate: A Switch-Aware Evaluation of ASR and Audio Language Models on English–Yoruba Code-Switched Speech*, arXiv:2609.11786. https://arxiv.org/abs/2609.11786
- Rundgren, Jordan & Erdtman (2020), RFC 8785, *JSON Canonicalization Scheme (JCS)*. https://www.rfc-editor.org/rfc/rfc8785
- Jones, Bradley & Sakimura (2015), RFC 7519, *JSON Web Token (JWT)*. https://www.rfc-editor.org/rfc/rfc7519
- NIST SP 800-162, *Guide to Attribute Based Access Control (ABAC) Definition and Considerations*. https://csrc.nist.gov/pubs/sp/800/162/upd2/final



## 17. P0 security release gate — credential exposure

A direct review of the repository's SECURITY_INCIDENT.md found a September 2026 incident marked CRITICAL / REMEDIATION IN PROGRESS. The incident record still lists credential rotation, database access review and Git-history cleanup as pending. The record states that service-level database credentials were exposed in public Git history.

This is an unresolved release blocker until independently verified. Removing credentials from the current environment template does not revoke a credential and does not remove it from historical Git objects.

Before any production integration or real external action:
1. Rotate/revoke all exposed Supabase credentials and assess whether JWT-secret rotation is required; perform this through the provider dashboard and coordinated secret-management procedure.
2. Review provider audit/authentication logs and database activity from the first exposure onward; document findings and preserve relevant evidence.
3. Scan all reachable branches, tags, pull-request refs and repository history with an approved secret-scanning process. Do not paste or reproduce secret values in tickets, logs or reports.
4. Purge exposed values from Git history using a controlled history-rewrite plan, coordinate collaborators/forks and invalidate old clones. History rewriting is not a substitute for rotation.
5. Verify current deployment environments use only rotated credentials and least-privilege keys.
6. Test tenant isolation/RLS and confirm no suspicious data changes or access remain unexplained.
7. Enable secret scanning/push protection and CI secret checks; add a documented incident owner and closure evidence.

**Go/no-go:** no live PAL-PA/VOXFLOW integration, production deployment, provider credential provisioning or external side effect until the owner records verified rotation, access-log review, history remediation, deployment update and tenant-isolation test evidence. Simulation with synthetic data and no external credentials may continue.

Do not mark the incident resolved from this document alone. The incident's actual provider-side remediation state remains unverified here.
