# RC.38–40 — Unified integration, mobile optimization, release gate

Baseline: develop `5ef303d2f6e1a04df1738a3ed0726b658f820fbf`. All five baseline blob identities were confirmed read-only against GitHub. PR #29 was open/draft. RC35 Timeline is not included (it has not been developed). The batch contains the existing RC32.2/3, RC33, RC34, RC36, RC37 patches and the RC38/39 enhancements. No production changes, DB writes, or Google Vision calls. Do not treat this package as a production-ready release.

## Changes
- Shared read-only snapshot for the three ultrasound modules. Reject all duplicate record IDs consistently. Distinct results on same date remain distinct; do not infer sequence. Lazy mount with persistent tab state, keyboard arrows/Home/End, proper tab roles, 44px targets, reduced-motion CSS. No new network request from hub.
- JPEG header and entropy marker checks tightened: baseline single-scan JPEG only, JFIF header without thumbnail allowed, reject metadata after scan and appended second image. This is a conservative format guard, not a full JPEG decoder, image redaction guarantee, or proof of content safety. Actual camera/browser codecs still require staging tests. OCR remains disabled by default.
- Source patch order enforced by installer. --check runs a disposable local checkout rehearsal, not a live DB migration. Apply only to a fresh checkout at baseline; normal apply modifies local files, and should be run on an expendable working copy. If any step fails, discard that working copy and investigate; do not commit partial changes.

## Verification performed
- Combined Node regression: 121/121 (includes 39 OCR mock tests, 10 staging environment guard tests, 14 Growth, 14 Anatomy, 18 Assistant, 22 Newborn, 4 shared Hub). OCR parser in test fixture matches Git blob 3662d28df692d03fa3d4f2914dac9d10b642eaad. No network/provider calls.
- Combined module Chromium preview: 1440/430/375 px; 118 nodes on initial tab vs 290 after opening all three; initial DOM work reduced 59.3% in this preview only. Selection retention, keyboard, dark mode, zero/100 rows, no overflow/errors/external requests in this test. See browser-qa.json. No actual Safari or Android tests, no measured live startup speed.
- Repository baseline verified but full checkout not available in container. The actual application has not been launched with all patched source files under authenticated sessions. Installer is provided for that next step; don't claim end-to-end QA.

## Blocking release items
- Supabase listing shows only active scbabyryth Production project, no isolated active staging. Never apply candidate SQL or use actual family as destructive QA fixture. Provision explicitly approved disposable staging or local Supabase (not existing inactive unrelated projects).
- Existing direct INSERT/DELETE grants on ultrasound candidate could bypass UI confirmation. The installer now replaces them with a candidate RPC-only write design, private membership-checked helpers, explicit `reviewed:true` attestation and pre-cast numeric precision checks. Public wrappers use invoker rights. Expanded staging test script checks direct valid insert/delete denial, missing review and excess precision. Human confirmation cannot be proved solely by server. This is unexecuted SQL; verify permissions, helper ownership and private schema exposure in real staging before committing/release.
- Run all RC323/37 real staging RLS, authorization, concurrency, replay, revocation, birth transition and archive checks; verify private schema is not exposed, review DB advisors, confirm provider privacy, credentials and quotas. Real birth transition is one-way; test recovery policy before deployment. Use synthetic users and reports only.
- Full authenticated integrated browser QA: production gateway URL must not be used for staging; configure staging separately, verify logout/session change/background/cancel, service worker cache, existing nine pages, mobile Safari and Android. Medical content review still pending. RC35 remains open; decide whether it is release scope.
- Do not merge or activate OCR until these gates pass. A source-control draft may be used solely for review; do not represent it as a released app.

## Local workflow
1. From fresh baseline checkout: `node /path/to/RC40_Release/apply-rc40.cjs /path/to/checkout --check`.
2. Inspect output and local changes; use a fresh disposable worktree for normal apply. `node .../apply-rc40.cjs /path/to/checkout`.
3. Complete security fixes and staging acceptance; after review batch commit once to develop, update Draft PR #29; merge only after approval. Keep SQL separate until authorized.
