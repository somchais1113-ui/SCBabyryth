# 9Rythee — RC.32.2 · Google Vision OCR (LOCAL DRAFT)

Baseline: `develop` commit `5ef303d2f6e1a04df1738a3ed0726b658f820fbf` (RC.32.1). No commit, push, merge, deployment, Google API request, or database execution performed by this package.

## Apply locally

1. Use a clean local checkout of the baseline and back up uncommitted work. Extract this package outside the checkout.
2. `node /path/to/RC32_2_OCR/apply-local.cjs /path/to/SCBabyryth --check` verifies original Git blob hashes, unique source anchors, and parses the resulting full dashboard/gateway scripts without writing. The script stops on any baseline mismatch; review and rebase rather than forcing it.
3. `node /path/to/RC32_2_OCR/apply-local.cjs /path/to/SCBabyryth` writes the candidate files into the checkout only. It does not call Git or any remote service.
4. In the checkout run `node --test tests/ultrasound-engine.test.cjs tests/ultrasound-ocr.test.cjs` and `node --check src/dashboard.js` / `node --check src/app-gateway.js`. Review the full git diff. Keep changes local until batch approval. The browser preview in this package uses fixed synthetic results, not a real Google or Supabase connection.

## Scope and design decisions

- Up to four JPEG/PNG/WebP files per scan, same exam and fetus only. HEIC/PDF are not supported in this release; choose a compatible image or use manual/text OCR intake. Original file size limit: 15 MB per image, decoded 40 MP cap; cropped preview max 2000 px per side and outbound JPEG <=1.2 MB. Server accepts one canonical base64 JPEG per request, validates header/dimensions and rejects EXIF/XMP/comment metadata segments; canvas re-encoding strips source metadata. Visual identifiers are not automatically redacted: crop them out and review each preview before consenting. Crop controls trim four edges; they do not mask interior content. Client releases previews after success, cancel, modal close, or tab hide; no app-side persistent image/text storage. Browser/OS/network behavior beyond the app is not guaranteed.
- Explicit per-image review and batch consent. Images go to Google Vision only through the server endpoint. No real scan automatically saves a result. Candidate fields are derived by the existing conservative RC.32.1 parser using explicit units; date and sex remain manual. Multiple-image conflicts clear candidate fields, including both GA components if GA conflicts. Existing form data is preserved and its confirmation reset if values conflict. A failed batch does not import partial results. Only confirmed measurements can be saved through existing RC32 Cloud flow. `vision_ocr_review` is added as distinct provenance to the still-unapplied RC32 SQL draft. It describes intake method, not a guarantee of accuracy.
- Server checks same-origin POST, bearer session via `/auth/v1/user`, exactly one verified family membership, and current membership quota RPC. No caller-supplied family ID. Rate limit is a staging SQL draft: 4 image requests per UTC minute bucket and 20 per UTC day per family; quota is shared by both caregivers and consumed even if upstream fails. Fixed windows can allow a burst at the boundary. All requests fail closed if quota DB is unavailable. Private quota table has RLS/no client table grants; private definer function checks membership, and public wrapper is invoker, authenticated only. Direct RPC callers may consume their own family quota, but cannot access Google credentials. Production staging security/advisor/concurrency tests remain mandatory.
- No images/raw OCR text stored in app DB, no request-body logs in application code. Google and hosting platform processing/retention/contract settings must be reviewed before enabling, especially for medical records. OCR is data entry assistance only, not diagnosis or interpretation. No normal/abnormal flags, percentiles or fetal anatomy conclusions.

## Staging prerequisites (do not apply on Production yet)

- Use dedicated staging Supabase with the existing family/member foundation. Review and apply the RC32 candidate schema and quota SQL as appropriate for the staging state; if RC32 already exists, create a reviewed additive constraint migration rather than replaying the base SQL. Validate owner/caregiver vs outside-family access, auth and revoked-session behavior, denied anon grants, quota under concurrent requests/day/minute rollover, deletion policy, provenance and RPC integration. Run security advisors.
- Server-only environment variables: `RC32_OCR_ENABLED` (unset or `0` by default), `RC32_SUPABASE_URL`, `RC32_SUPABASE_PUBLISHABLE_KEY`, `RC32_VISION_API_KEY`. Do not paste credentials into chat, client code or git. Restrict the Google key to Cloud Vision API and appropriate application/network restrictions; configure project billing limits, quotas and monitoring. Confirm applicable privacy requirements, Google's Vision data-usage/processing terms, and hosting log configuration. Set `RC32_OCR_ENABLED=1` only in reviewed staging after this checklist; test with de-identified synthetic/authorized images. All other environments stay disabled.
- Vercel deployment for develop remains disabled; no change to CSP, existing authentication, service worker, or production config. Function needs the Node runtime and adequate configured timeout for sequential auth/quota calls (each max 8s) and Vision (20s); verify on staging. Never log medical images or OCR responses.
- Browser test actual iOS Safari (including Files/Photos HEIC handling and canvas encoding) and Android; validate crop orientation, text readability after resizing, mobile accessibility, background/cancel and failed batch. Test Google Vision against de-identified real report formats; current strict parser intentionally leaves unsupported formats blank.

## QA and remaining blockers

Local mock tests run with exact RC32.1 engine blob `3662d28df692d03fa3d4f2914dac9d10b642eaad` and synthetic JPEG. Test output in `tests/mock-test-results.txt`. Original repo anchor counts verified read-only against the baseline. Full checkout apply/check, SQL execution, real provider requests and authenticated application end-to-end testing require a staging checkout and credentials. No provider or DB calls were made in this work session.

## References

- Google Cloud Vision OCR: https://cloud.google.com/vision/docs/ocr
- Request and authentication: https://cloud.google.com/vision/docs/request
- Vision data usage: https://cloud.google.com/vision/docs/data-usage
- Vercel Functions limits: https://vercel.com/docs/functions/limitations

### Local QA results

- 36/36 tests passed (mocked HTTP auth, member, quota and Vision; JPEG/privacy guards; candidate merging and validation). No requests sent to Google/Supabase.
- Browser preview exercised at 1440 / 430 / 375 px in Chromium: two image selection, edge crop, sanitized JPEG accepted by server header validator, consent gating, clearing after scan, mandatory field confirmation; no horizontal overflow, external requests, or JS errors. Results: `tests/browser-qa.json`. This is a standalone mocked preview, not the full authenticated web app. Browser testing was done using loaded HTML rather than file navigation due to local browser restrictions.
- Found Chromium adds an ICC segment to canvas JPEGs; added explicit APP/COM stripping before upload and regression test. Actual Safari/Android encoding still requires device QA.
