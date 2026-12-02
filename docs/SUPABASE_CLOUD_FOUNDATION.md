# BABY CARE — RC.19 Cloud Foundation / phase A

Status: migration draft, NOT applied to a live Supabase project. RC.18 app remains local-only and unchanged. No credentials or personal data in this public repository.

## Architecture and boundaries
- Supabase Auth: two independent verified email accounts. Admin provisions both memberships in a single private family initially; no public joining or self-assigned roles.
- Postgres: family membership, child/pregnancy profile, record-level activities. RLS checks membership using auth.uid(). Authenticated clients have SELECT only; anonymous access and all direct client writes are denied intentionally. No live synchronization yet.
- Storage: private bucket for future child photos and journal photos. No client object policies until phase B. Check for broad existing storage policies before use; use a dedicated project.
- Existing curated knowledge articles remain public static content; family data and uploaded knowledge corpus stay separate. No AI training with private health data.
- Client frontend remains Vercel/GitHub. Never include service_role, secret key, DB password, actual data, or user identifiers in GitHub. Use a publishable key for client access only after RLS tests pass.
- Dates: pregnancy due date and birth date are calendar dates; activities use timestamptz. Preserve Asia/Bangkok local date semantics on migration, not UTC calendar conversion.
- Proposed scope: one child/pregnancy profile per family, two named caregivers. Future siblings require separate child IDs and migration. Admin provisions membership in phase A, not self-registration into a family.

## Setup (developer/staging)
1. Create or identify a dedicated Supabase development project. Review region and cost; do not place real family data in staging.
2. Apply supabase/migrations/202612020001_bc_cloud_foundation.sql through SQL editor or migration tooling after reviewing the target. Do not apply twice. Existing unrelated objects must not be modified.
3. Create two test Auth users (verified email) and a third outsider test account. In SQL editor as admin, create one family and memberships for the two test UUIDs; use parameters/actual UUIDs only in the private dashboard, never commit them.
4. Seed a synthetic child profile and activity from the SQL editor, then run the access acceptance tests below using authenticated sessions, not the SQL editor's privileged role.
5. Once all tests pass, implement verified RPC write APIs and app adapter in phase B; do not use service-role from browser.

## Required acceptance tests (not executed)
- Anonymous select denied for all four tables.
- A and B can read family/profile/records; outsider sees zero family rows and no membership information.
- All authenticated direct INSERT/UPDATE/DELETE operations denied, including self-assignment of membership.
- Neither account can read another family's records, even using a guessed ID.
- Private bucket is not publicly downloadable; no client uploads or signed URLs until policies added. Inspect preexisting policies.
- Sign-out clears private in-memory UI state. Future app test must confirm local and cached content is scoped by account, never displayed to a different user.
- Production smoke test must use two distinct authenticated accounts and synthetic records before importing real data.

## Phase B: authenticated writes and adapter
- Add transaction-safe write RPCs: server derives actor from auth.uid(), validates membership and payload per kind, uses expected_version compare-and-swap, increments version server-side, preserves original creator, and handles retry via unique mutation ID. Deny cross-family operations. Use soft-delete tombstones for sync. Never implement last-write-wins whole-family snapshots.
- Implement email login and secure session handling; allowlist specific redirect origins; avoid a service worker caching auth/private API responses.
- Build one-time explicit local backup import: preview, validate, show counts, confirm source family and identity mapping A/B; no auto-overwrite. Save a local backup before migration.
- Add private Storage RLS policies based on family folder prefix; validate MIME, size, and remove data URLs from cloud payloads.
- Implement per-record sync/outbox and conflict UI, then Realtime or refresh-based updates; account switching and offline handling tested.
- Add versioned migrations, backup/restore drill, privacy review, two-device acceptance test, and production rollout after approval. No camera streaming in this phase.

Official docs:
https://supabase.com/docs/guides/database/postgres/row-level-security
https://supabase.com/docs/guides/storage/security/access-control
https://supabase.com/docs/guides/auth
https://supabase.com/docs/guides/security/production-checklist
