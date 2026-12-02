# RC.3
- Mobile layout preserved; tablet uses expanded content and bottom navigation.
- Desktop sidebar with all eight existing destinations, quick record, settings, backup.
- Desktop home and dashboard multi-column layout; knowledge, health and family grids adapt.
- Updated CSP hashes, title and service worker cache version.
- No cloud sync or camera changes.

## RC.4
- Larger body text and labels; clear color-coded outline icons for functional actions, retaining glossy brand and illustration assets.
- Four manually swipeable Home banners with arrows, indicators and keyboard navigation.
- Weekly Home agenda and larger monthly calendar with event counts, selected day and today markers.
- Export pending events for selected day as .ics, one or all, with optional event names and selected duration; no automatic sync. Default generic event title protects privacy.
- Updated both HTML variants, CSP header hashes, PWA manifest and cache version. Existing care data schema unchanged.

## RC.5
- Thai lunar calendar 2026–2027; weekend colors, important days and selected-date details. Not a complete official holiday schedule.
- Equal banner slide height; desktop Quick Record aligned to banner; reduced-motion-aware transitions.
- Home weight chart from existing measurements; dedicated Baby Monitor placeholder with disconnected states.
- No schema, login, cloud, camera or detection integration changes.

## RC.6
- 16 configurable Home widgets, 11 enabled by default. Show/hide, reorder, choose full/half row on tablet/desktop, reset. Local per-caregiver settings; fixed banner, primary quick record and active sleep timer.
- Reuse existing brand favicon and PWA icons. Desktop pointer hover/focus and reduced-motion-aware lift/press feedback.
- No care schema change, cloud, camera or notification changes. Widget preferences are browser-local and not included in care backup.

## RC.7
- Aligned calendar day labels: green Buddhist observance and apricot important-day labels above dates; lunar data unchanged.
- Line-chart dashboard icon; stacked mobile shortcut icons/labels.
- Three themed vector editorial illustrations with overlay, original family photo unchanged. No new photographic assets.
- Banner autoplay roughly 7 seconds; pause control, hover/focus/interaction, visibility and reduced-motion/dark checks.

## RC.8
- Replaced three vector banner scenes with the exact three approved generated photos, optimized WebP (1280 px wide; ~202 KB total). Existing family banner, titles, CTA, layout, controls and auto-scroll retained. Responsive crop and color overlay, dark mode, offline assets and embedded standalone preview updated.

## RC.9 candidate — offline shell hardening
- Fix cached app-shell navigation for root/index.html with query strings; leave unknown routes and cross-origin/non-GET requests to the browser.
- Return an explicit network error if the shell is not cached; preserve the 18 existing precache entries and isolate cache version updates.
- Add 16 reproducible Node mock Service Worker regression tests. No visual, data schema, manifest or inline HTML changes; device acceptance remains pending.

## RC.10 candidate — Baby Companion UI
- Banner carousel controls inside the image with translucent white background, no extra footer.
- High-contrast calendar ribbons with actual special-day names; short labels on narrow displays, full details on selected day.
- Two-column weight card and interactive decorative 3D ellipsoid character, 360° manual rotation, tap messages, optional due-date setting and birth-date priority. Not a clinical depiction or measurement; no care schema changes.
- New PWA cache version; inline script CSP hashes updated. Standalone_Preview.html remains RC.8 (connector returned empty content for large file); website is the scope of this update.

## RC.11 candidate — Little Sprout
- Replace procedural canvas renderer in the active UI with the approved 11-view photo turntable, touch/pointer/keyboard rotation and tap messages. Local WebP atlas import with dimension validation and persistence; automatic load of bundled atlas when present. The binary atlas and GLB are delivered separately; no bundled image is claimed on the branch yet. No care-data change. Pregnancy date label retained; character does not represent actual fetal anatomy. RC.10 visual layout retained. Standalone remains old.

## RC.12 candidate — Panoramic Hero
- Scope home hero in its own responsive row: target 75:25 on desktop with minimum quick-record width; retain stacked mobile layout and other widget grid.
- Replace four carousel dot controls with a compact slide counter (01 / 04) and retain previous/next, play/pause, swipe and keyboard navigation. White 10% overlay inside banner.
- Keep all photos, wording, CTA, care data and Little Sprout functionality. Sync HTML meta CSP with Vercel CSP, bump offline cache and manifest version. Existing RC.11 missing bundled photo atlas remains pending; standalone unchanged.

## RC.13 candidate — Knowledge Engine V1.0
- Add private local JSON corpus import, module and result-type filters, Thai text retrieval, original FAQ/page evidence and local corpus removal. Separate from care data; no AI inference or network requests. Public repo contains no uploaded corpus content. New navigation link in Knowledge Library; RC.12 visuals retained. PWA caches the viewer code, not the private corpus.

## RC.14 candidate — Deep Dive article edition
- Expand all 24 existing articles with 4 topic-specific sections and 8 original educational points each (96 sections, 192 points). Keep original summaries, article IDs, existing body, sources, age filters, saved/read states and care data.
- Add related private knowledge module pointers where applicable and selected official source links. No uploaded PDF text or corpus committed. Content is educational editorial synthesis, not clinically reviewed. Retain high-risk warnings; no medicine dosing or diagnostic automation.
- Scope reading styles to article modal; preserve knowledge card list. Update CSP, manifest and cache version.

## RC.15 candidate — Child Profile & Topic Illustrations
- Right header child profile: Thai name, English name, optional locally resized JPEG photo; retains family settings via profile dialog and desktop settings. App brand stays on left. Backward-compatible backup validation for optional profile fields; no upload or sync.
- Hide redundant sidebar quick-record button at desktop >=1024px, retain main quick-record and mobile navigation.
- Add 24 original topic-specific pastel SVG illustrations (not photographs), reused for each article cover, precached offline. Existing RC.14 article content and states unchanged.

## RC.16 candidate — Premium Visual Knowledge
- Replace all 24 article-card illustrations and 24 article detail banners with AI-generated realistic-style artwork, optimized to WebP (192×192 icons; 640×360 banners). Banners are derived from the corresponding topic artwork with soft background extensions, not independent photo shoots. Postnatal artwork cropped to recovery supplies to avoid depicting unsafe hot drinks near a sleeping baby. Illustrations are not clinical demonstrations.
- Add 48 verified image files and map them by existing article ID; update PWA cache, manifest and CSP. Keep RC.14 article text, sources, saved/read states, profile and all other features unchanged.

## RC.17 candidate — Full Bleed Knowledge
- Reframe all 24 article cover WebPs to full-bleed 720×480 (3:2) without blurred side padding. Preserve all 24 approved icon files byte-for-byte and unchanged icon rendering. Remove overlaid photo captions from article and knowledge hero banners; simplify repetitive disclaimer copy while retaining compact educational/non-clinical notice and urgent safety guidance in body. Article sources and content retained. Update CSP and cache revision.

## RC.18 candidate — Pregnancy Journey
- Avatar-only header; profile editor retains Thai and English names. Explicit Pregnancy / Baby Care selection via child profile or Family Space. Date-based week/day calculation, pregnancy-first home, weekly planning checklist, separate maternal weight/mood/note log with history and editing, existing family appointments, explicit birth transition. Pregnancy settings and logs included in validated local backups. Week 20 educational summary with NHS sources; other weeks show general appointment guidance. No stage-specific 3D model or clinical assessments. Existing Baby Care and RC.17 knowledge visuals retained.

## RC.19 Phase B — Cloud Account
- Live Supabase foundation applied; separate email/password sign-in screen with RLS-scoped family membership view, in-memory session, local sign-out and no private data cache. Existing RC.18 local workflow preserved. Actual caregiver accounts, write APIs, cloud sync and browser QA pending.

## RC.19 Phase C/D pilot
- Private verified-email membership reservation and claim; restricted append-only maternal log RPC with retry-safe mutation id; Realtime publication and authenticated account-page pilot with 30-second refresh fallback. No real emails or passwords in source. Existing local app unchanged. Pending Auth user provisioning, actual browser/two-device testing, edit/delete, offline queue, full integration and production release.

## RC.19 Cloud UI refresh — Family Welcome
- Redesign cloud login using existing family photography, original BABY CARE type and earth-tone palette. Desktop split hero and login; signed-in view uses a wide account workspace and side-by-side pilot form/history on large screens. Mobile responsive layout, reduced-motion support, password visibility, loading state and focus feedback. Auth, RLS, realtime and existing Local application unchanged.

## RC.19 Remember Device
- Optional unchecked Remember Login for up to seven days per origin/browser. Vercel same-origin session function stores rotating refresh token in a Secure HttpOnly SameSite=Strict cookie; access token in memory, never saves passwords. Cross-tab Web Locks/BroadcastChannel, automatic refresh and Realtime reconnect, local sign-out, restore on reopen. No additional paid Supabase features. Browsers without locking/channel support use nonremember login. Existing Cloud pilot and local app retained.

## RC.20 — Unified Authentication Gateway
- Main dashboard and private knowledge library require verified family membership before initialization. Login auto-returns to dashboard; optional seven-day remember device retained, unchecked uses browser-session cookie with 12h app deadline. Local records/preferences scoped by account and family; explicit owner legacy backup, no auto import. Actual role, Cloud Pilot reachability and logout. Private documents no longer cached. Main health records local and unencrypted; no whole-app sync.

## RC.21 — Pregnancy Cloud Integration
- Shared due-date profile, maternal journal and antenatal appointment cards integrated into main Dashboard using existing visual system. Explicit Local view, preserved prior pilot records, server-validated create/edit/soft delete with version checks, stable create ID and 30-second refresh. No automatic local migration or assumed due date. Main calendar, weekly plan, child care, media and offline sync remain local/pending.
