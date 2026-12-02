# RC.3 responsive QA
119/119 Chromium HTML harness checks passed (112 screen/layout checks: 7 viewports × 8 screens × 2 themes; 7 navigation/settings/quick action checks).
Viewports: 320, 390, 430, 768, 1024, 1440, 1920 px. Checked render, image load, horizontal overflow, correct nav visibility; no uncaught JS errors in tested cases. Settings and quick record dialog opened and closed in each viewport.
File navigation is blocked by test environment; used set_content with simulated local/session storage. Screens reached via programmatic click; primary visible nav/settings/quick controls tested separately. No real device, persistent storage, PWA, full functional regression, cloud or security acceptance performed. Updated CSP SHA-256 hashes for both HTML versions and Vercel config; cache version updated. No change to original data schema or core care logic.

## RC.4 QA (2026-12-01)
96/96 Chromium harness layout checks: 6 widths (320, 390, 768, 1024, 1440, 1920 px) × 8 screens × 2 themes. No horizontal overflow, correct navigation visibility, no uncaught page errors. Interaction checks: banner next/previous, Home calendar navigation, today selection, event creation, ICS download, UTF-8 folding/escaping and storage simulation. JS syntax check passed. HTML harness uses simulated local/session storage; not a real device, installed PWA, external calendar import, cloud sync, or production security acceptance test.

## RC.5 verification
19 deterministic checks: lunar anchors, out-of-range, weekend colors, Father’s Day, SHA-256 known vector. Both scripts parsed with JavaScript Function constructor and original CSP hash verified before updating. Actual browser layout, PWA install, camera and real devices NOT tested in this round. Sources: https://myhora.com/calendar/thai-2569.aspx and https://myhora.com/calendar/thai-2570.aspx ; cross-check Buddhist observances with Thai PBS and published 2027 calendar dates. Important dates are not a comprehensive official holiday schedule.

20 mock-DOM render checks passed on final index script (all nine screens, home and dashboard weight chart from records, empty state, calendar selected date/important-day index, metric preservation, monitor disconnected and dark-mode rendering/navigation). Mock DOM is not browser layout or end-to-end test. No actual browser/device QA performed.

## RC.6 verification
29 mock-DOM logic checks passed: catalog/defaults, customization, normalization, local A/B isolation, empty layout, active sleep, growth and nine pages, dark mode. Both scripts parsed and prior CSP hash validated; new hashes computed. Not a real browser/visual, installed PWA or device test. Chrome tab favicon visibility and hover rendering require browser QA. Widget settings separate from care backup.

## RC.7 verification
27 mock-DOM logic checks passed: scenes, calendar labels, lunar and holiday, trend icon, navigation, autoplay eligibility and pause conditions, nine screens, widget catalog. Both scripts parsed and prior CSP hashes verified; new hashes computed. Actual browser layout, scrolling, SVG appearance, PWA and devices not tested. Three illustrations are not photographs.

## RC.8 verification
20 mock-DOM logic checks passed in each of main and standalone (40 total). Both scripts parse; CSP hashes recalculated; binary Git blob SHAs verified against local optimized WebP assets. Actual browser visual QA and mobile/PWA install remain untested. No change to care data or backend.

## RC.9 candidate — Service Worker regression (2026-12-01)
Baseline: main 408805b. Run `node --test tests/sw.test.cjs` (Node 20+). Local Node 22 mock Service Worker harness: RC.8 10/16; candidate 16/16. Baseline failures include offline shell query URLs, unknown navigation interception, missing cached shell returning undefined, and expected cache revision assertion. Cache and network are simulated, not real browser or image decoding tests. JavaScript syntax check passed. Production hostname could not be resolved from the test container; Chromium local HTTP navigation returned ERR_BLOCKED_BY_ADMINISTRATOR. Actual desktop/mobile visual QA, offline installation, storage persistence and device acceptance remain open. The index and standalone HTML, embedded scripts/CSP, artwork, and stored care data schema are unchanged. No new cloud or paid services. Visible application version remains RC.8 until release acceptance.

## RC.10 candidate — 2026-12-01
Pure logic and software-rendering mock checks passed 21/21: date validation, stage mapping, actual 3D front/back/360° pixel buffer comparisons at 48px, source and CSP checks, cache revision. JavaScript parsed. No browser/device visual QA, pointer event integration, 152px rendering performance or real PWA tests performed. Standalone_Preview.html was not modified because connector did not return its content. Production unchanged pending review.

RC.10 cache regression: updated cache-version assertions and simulated RC.8/RC.9 cleanup; 16/16 existing Service Worker cases passed using an isolated JavaScript mock runner. Not a native browser or Node invocation.

## RC.11 candidate
12/12 isolated JavaScript checks: angle wrapping, nearest frames, tile dimensions, image validation, CSP, retained growth and banners. Script parses. Actual browser/device interaction and production release unverified. Source supports bundled asset at assets/baby/little-sprout-turntable.webp or local import; binary not committed in this change. No 3D mesh is loaded by the website: visual rotation uses still frames.

## RC.12 candidate
12/12 isolated source/logic checks: counter formatting and state synchronization, no active dot buttons, retained navigation/photo paths/Little Sprout, responsive hero source rules, CSP meta/header hash alignment, cache revision. JS parses. Not a real browser visual or device test. No production changes.

## RC.13 candidate
18/18 isolated source/schema/search checks on a synthetic fixture passed; existing JS parses. Service Worker test definitions updated from 18 to 20 assets with 2 additional cache cases; native Node/browser integration not run in connector environment. Actual document corpus is delivered separately and is not clinically validated. No live browser/phone QA, production changes or trained model.

## RC.14 candidate — 2026-12-01
32 isolated source/render-logic checks passed, including all 24 article detail outputs (4 sections, 8 points each), original IDs/body unchanged, save/read markers, CSP, cache and private knowledge navigation. JS syntax parsed. Source review targeted official pages for high-risk and selected other topics, not exhaustive claim-by-claim clinical validation. Private document module references are related-reading pointers, not clinical endorsements. Browser visual/device QA, standalone update and release remain pending.

## RC.15 candidate
36 isolated source/validation/render checks passed: backward-compatible backup, photo validation, all 24 unique mapped SVGs with offline paths, retained settings/quick actions/article content, CSP and cache count. JavaScript parsed. Actual browser image decoding, device visual QA, photo picker and restore in browser, and production release not tested. No private photo committed. Standalone remains unchanged.

## RC.16 candidate
48/48 topic icon/cover path and precache mapping checks passed. All 48 binary WebP blobs transferred with Git blob SHA-1 matched against locally prepared assets; total 427466 bytes. Inline script and service-worker/test syntax parsed, CSP hash aligned, 68 precache entries. Native browser visual QA, actual device/offline tests, standalone and production release remain pending. Images are illustrative AI artwork, not clinically validated demonstrations.

## RC.17 candidate
48 isolated render checks: all 24 icon HTML outputs unchanged and all 24 cover paths mapped to new asset, with 720×480 dimensions and no image caption. All 24 new WebP blob SHA values verified at transfer; local crop contact sheet inspected. JS and service worker syntax parsed. Browser/device visual QA and production release pending. No article medical facts changed.

## RC.18 candidate
14 isolated date, migration, preservation and backup checks passed; main script, service worker and test syntax parsed. Native browser/device QA, live storage, birth transition and appointment UI tests pending. No actual pregnancy date assumed or prefilled as 20 weeks. No clinical review or production merge.

## RC.19 Phase B
Live SQL: 4 tables RLS enabled; anonymous reads and authenticated writes denied. Private bucket verified. Synthetic owner/caregiver/outsider role checks executed within rolled-back transaction; table counts 0 afterwards. Security advisor returned no lints. 15 isolated client source/option checks passed. Main/auth/service-worker syntax parsed. No actual login accounts or browser/device end-to-end test. No data imported.

## RC.19 C/D pilot
Live migration 20261202021611 applied. One private family and two unclaimed reservations verified; no real Auth accounts or health records created. First role test combined claim/read and failed; separate claim/read statements passed in rolled-back SQL fixture (verified users, caregiver read, unverified denial, invalid weight, idempotent retry). Realtime publication verified. Security advisor INFO for intentionally inaccessible pending_members table with RLS and no policies; no client grants. 12 isolated source checks and JS syntax passed. Realtime transport, actual login and browser/device E2E not verified. Pilot is append-only, do not enter real health data.

## RC.19 Cloud UI refresh
15 isolated source/structure checks passed; cloud JS syntax parsed. Existing IDs, network routines, maternal sync pilot, CSP (font data allowance only), and session clearing retained. Responsive CSS and motion preferences present; actual browser screenshots and signed-in device QA pending. No database changes or production merge.

## RC.19 Remember Device
17 isolated syntax/helper/HTTP guard/DOM checks passed. Actual deployed function, cookie persistence, Supabase token rotation, mobile and two-device testing pending. Seven-day cookie is a client convenience limit, not Supabase server-enforced session lifetime. Vercel usage subject to existing plan limits. No production merge.

## RC.20 gateway
23 isolated structure/helper checks and JS syntax passed. SW test expectations updated; actual browser/Node CI not run. Supabase browser login, redirect, cookie renewal, logout, cross-tab and mobile QA pending. Old offline service worker may require online update. No auto migration or full sync. No paid settings changed.

## RC.21
Live migration 20261202033000 applied. Rolled-back SQL fixture passed owner/caregiver profile create/edit/read, stale-version rejection, idempotent create, invalid weight, appointment create/edit/soft-delete and outsider read/write denial. Advisor: prior private pending_members no-policy INFO, leaked password protection disabled WARN. 18 isolated source checks and JS syntax passed. Browser login and actual two-device E2E still pending. Existing 2 pilot records preserved separately; no real due date set or data imported.
