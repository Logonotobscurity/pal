# PAL-PA P0 security release gate
## Supabase credential exposure — verification checklist

**Severity in existing incident record:** CRITICAL  
**Existing incident status:** REMEDIATION IN PROGRESS  
**PAL-PA release status:** BLOCKED for production integration and real external effects  
**Prepared:** 15 December 2026

The PAL repository's SECURITY_INCIDENT.md records that Supabase credentials, including service-level database access, were committed to public Git history in September 2026. Its checklist still marks provider-side rotation, access-log review and Git-history cleanup as pending.

This document does not establish whether provider-side rotation has since happened. Do not infer closure from the cleaned current .env.example.

## Required evidence to close

- [ ] Supabase service-role credential revoked/rotated.
- [ ] Public/anonymous key rotated where exposed and session impact assessed.
- [ ] Database password rotated.
- [ ] JWT signing secret rotation risk assessed and completed if required.
- [ ] Provider authentication/audit logs reviewed from first exposure onward.
- [ ] Database activity reviewed for suspicious access, exports, changes and workspace creation.
- [ ] Reachable branches, tags, PR refs and Git history scanned for exposed material.
- [ ] History rewritten/purged under a controlled plan; collaborators, forks and old clones addressed.
- [ ] All deployed environments updated to rotated secrets.
- [ ] Least-privilege credentials confirmed; no service-role key in client/browser bundles.
- [ ] RLS and cross-tenant isolation tests pass against a controlled database.
- [ ] GitHub secret scanning and push protection enabled where available.
- [ ] CI secret scanning and pre-commit checks enabled.
- [ ] Incident owner records dates, provider confirmations, log-review outcome and residual risks.

## Safety rules

1. Never copy a credential into this checklist, an issue, a chat, a commit or a test fixture.
2. Revoke/rotate first; history cleanup alone does not make an exposed credential safe.
3. Preserve audit evidence before destructive cleanup.
4. Coordinate force-push/history rewriting with contributors and maintainers.
5. Revoke old clones and cached deployment variables where practical.
6. If provider logs are unavailable or the impact cannot be bounded, document that uncertainty and keep the production gate closed.

## Go/no-go

**GO for synthetic simulation only** when no real provider credentials or external effects are enabled.

**NO-GO for production integration or live external actions** until every critical item above has verifiable evidence and a named owner signs the closure decision.

The incident is not marked resolved by creating this checklist.
