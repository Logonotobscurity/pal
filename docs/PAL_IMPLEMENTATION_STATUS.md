# PAL — Current Implementation Status

**Last updated:** 2026-09-21  
**Purpose:** Reduce doc drift (see issue #2). This file describes what exists in the repository *today* versus what `PAL_ARCHITECTURE.md` describes as the target.

---

## Product framing (implemented in UI copy)

Core promise in the product surface:

> Speak naturally. PAL understands the meaning, builds the work, and **asks before it acts**.

Pipeline language used in Command / Approvals:

```text
Speak → Understand → Plan → Ask → Act → Verify
```

Safety invariant (always visible on home):

> Agents propose. Policy decides. You approve. Executor acts. Verifier confirms.  
> No model may directly execute an external side effect.

---

## Implemented (backend + UI)

| Area | Status | Location |
|------|--------|----------|
| Auth + workspace tenancy (Supabase) | Implemented | `src/lib/auth`, `src/app/(auth)`, RLS migrations |
| Voice ingestion (Sahara adapter) | Implemented | `src/providers/sahara*`, `src/app/api/voice/*`, `src/services/voice` |
| Semantic Agent (SpeechEvent → MeaningState) | Implemented | `src/providers/openai-llm.ts`, `src/services/semantic`, `/api/semantic/analyze` |
| Workflow Agent (MeaningState → ActionPlan / WorkflowIR) | Implemented | `src/providers/openai-workflow.ts`, `src/services/workflow`, `/api/workflow/generate` |
| Workflow IR validation | Implemented | `src/core/workflow/validator.ts` |
| Capability registry | Implemented (mostly mock executors) | `src/core/capabilities/registry.ts` |
| Policy / proposal creation | Implemented | services + `/api/proposals*` |
| Approval API (approve / reject / edit + optimistic locking) | Implemented | `/api/proposals/[id]/*` |
| Approvals UI (list, card, detail) | Implemented | `src/components/approvals/*`, `src/app/approvals` |
| Execution + verification API stubs | Implemented | `/api/executions`, `/api/verifications` |
| Domain schemas (Zod) | Implemented | `src/core/schemas/*` |
| Env boundary | Implemented | `src/lib/env.ts`, `.env.example` |

---

## Partially implemented / in flight

| Area | Notes |
|------|--------|
| OpenRouter as LLM gateway | Provider + route support is merged into `main`; optional gateway configuration remains |
| ASK-centered product copy | Command, Approvals list/page/card/detail are on `main` |
| AgentStatus component | Added and used by the public `/command` demo |
| CI pipeline | Present in `.github/workflows/ci.yml` |
| Security policy doc | Active policy is present in `docs/PAL_SECURITY.md` |

---

## Not yet implemented (architecture target)

| Area | Architecture ref | Notes |
|------|------------------|--------|
| Research intelligence plane | §4 Plane B | No search/claim/evidence graph agents |
| React Flow workspace UI | §5 / structure | Schema exists; no visual editor |
| Real executors (WhatsApp, email, etc.) | §30–34 | Issue #3 — still mock |
| Supabase Realtime broadcast for live transcripts | §8 | Issue #5 |
| Activity / audit feed UI | Structure | Deferred |
| Benchmark run artifacts (dataset load + measured results) | `scripts/benchmark/` | Harness exists (`evaluate-pipeline.ts`, `load-dataset.py`, `metrics/`); no completed run published — see `MARKDOWN_VALIDATION_REPORT.md` |
| Observability (structured logs + error tracking) | — | Issue #4 |
| `agents/` top-level package layout | §9 | Logic lives under `services/` + `providers/` instead |
| Command / voice frontend fully connected | — | Backend ready; mic UI not fully wired |

---

## Repository layout (actual vs ideal)

**Actual pragmatic layout:**

```text
src/
  app/           # App Router pages + API routes
  components/    # approvals, auth, agent (status)
  core/          # schemas, capabilities, workflow validator, errors
  providers/     # sahara, openai-llm, openai-workflow
  services/      # voice, semantic, workflow, execution, …
  lib/           # auth, db, env, audio
```

Ideal layout in `PAL_ARCHITECTURE.md` §9 (agents/, benchmarks/, intelligence routes, etc.) remains the **target**. Prefer extending `services/` + `providers/` until a deliberate restructure is planned.

---

## LLM configuration (current + preferred)

| Variable | Role |
|----------|------|
| `OPENAI_API_KEY` | Direct OpenAI (required on main today) |
| `OPENAI_MODEL` | Model id (e.g. `gpt-4o-mini` or `openai/gpt-4o-mini` for OpenRouter) |
| `OPENROUTER_API_KEY` | Preferred gateway once PRs #8–#10 land |
| `OPENROUTER_BASE_URL` | Default `https://openrouter.ai/api/v1` |

---

## Open work (tracked issues)

| Issue | Priority | Topic |
|-------|----------|--------|
| #1 | P0 | Rotate previously exposed secrets (manual) |
| #2 | P1 | Architecture ↔ repo reconciliation (this file starts it) |
| #3 | P1 | Real executor path |
| #4 | P1 | Observability |
| #5 | P1 | Phase 4 hardening + challenge eval |

---

## Guidance for coding agents

1. Treat this file as the ground truth for “what exists.”
2. Do not implement Research plane or React Flow workspace without an explicit task.
3. Keep the safety invariant: **propose → policy → approve → execute → verify**.
4. Prefer small, reviewable PRs; avoid overlapping files with open PRs #6–#10.
5. When you ship a capability listed under “Not yet implemented,” update this file in the same PR.


---

## Audit addendum — 15 December 2026

This addendum preserves the historical 21 September 2026 status above. It does not retroactively convert target architecture into implementation.

### Naming
- **PAL** remains the umbrella name.
- **PAL-M2A** is the working identifier for this repository's existing Meaning-to-Action Intelligence prototype.
- **PAL-PA (Permissioned Action Layer)** is a newly specified PAL aspect documented in docs/PAL-PA-ARCHITECTURE-DECISION-v1.md.
- PAL-PA has a producer-side ActionProposalV1 Zod contract and unit-test suite. It is not wired into PAL persistence/routes; no cross-system endpoint, approval-binding record or VOXFLOW integration is claimed.

### Current evidence limits
- The latest inspected PAL main commit is aedff25bf2a22732f0d20410f8b7320581efb4e7 (24 October 2026).
- BENCHMARK_REPORT.md states that no completed model-comparison benchmark run is published. No benchmark result is claimed by this addendum.
- The README's reported test count is historical. No fresh PAL test/typecheck run was performed for this documentation change.
- The execution service and local policy/approval path are PAL-M2A prototype behavior. They are not a cross-system VOXFLOW authorization binding.
- The existing SECURITY_INCIDENT.md still records the September 2026 credential exposure as CRITICAL / REMEDIATION IN PROGRESS, with provider-side rotation and history-remediation checklist items pending. Their actual provider-side status is unverified in this repository review. See docs/PAL-PA-P0-SECURITY-RELEASE-GATE.md.

### Release rule
No production PAL-PA/VOXFLOW integration, production deployment or real external side effect is permitted until credential-exposure remediation is independently verified, VOXFLOW production identity is implemented and tested, and the approval-binding / execution controls in the PAL-PA decision record pass their acceptance tests.

Synthetic simulation without real provider credentials may continue.


### PAL-PA contract implementation addendum — 15 December 2026

A first producer-side ActionProposalV1 contract implementation has now been added on the PAL-PA draft branch:
- src/core/schemas/pal-pa-action-proposal-v1.ts
- tests/unit/pal-pa-action-proposal-v1.test.ts
- docs/PAL-PA-ACTION-PROPOSAL-V1.md

The schema is strict, versioned and separate from the existing PAL-M2A persistence schema. It rejects unknown structural fields, forbids trusted authority claims (including nested reserved-key variants), bounds action-argument complexity, requires evidence references to resolve, checks the declared provenance chain and separates clarification from abstention.

The producer contract intentionally carries no authoritative action digest. VOXFLOW must deduplicate using authenticated producer identity + proposal ID + immutable version, then compute the authoritative digest after trusted resource resolution and policy-relevant defaults.

**Verification status:** no GitHub Actions run was returned for the current draft branch when checked. No claim is made that TypeScript typecheck, lint or unit tests pass. The schema is not wired into PAL persistence/routes and no VOXFLOW consumer endpoint exists.


### Contract hardening audit — 16 December 2026

The post-merge review identified two producer-contract gaps and addressed them in the follow-up engineering branch:

- The nested authority-key denylist now covers bare identity and authority keys (tenant, actor, user, approval, policy, executor) as well as normalized punctuation/case variants. This denylist is defense-in-depth; VOXFLOW must still ignore body-supplied identity and authorization claims.
- Provenance validation now rejects duplicate source artifact references and transformation outputs that shadow an existing artifact reference.

The common structural contract is still the PAL Zod schema. JSON Schema publication is deliberately not claimed in this change: Zod refinements encode cross-field invariants that JSON Schema cannot fully represent. The next contract publication step must expose the structural JSON Schema and separately publish the invariant/golden-fixture suite so VOXFLOW can reproduce both layers.
