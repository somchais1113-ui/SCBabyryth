# BABY CARE V1.0 RC.3 — Mobile-first Responsive Local
Base: RC.2 Sukhumvit.
- index.html + assets: original PWA architecture, responsive desktop/tablet/mobile UI.
- Standalone_Preview.html: self-contained private local preview.
- Use the same origin to preserve Local Storage. Back up before updating; new file/origin may have separate storage.
- No cloud sync, authentication or remote access. Test with demo data only.
- Existing embedded Sukhumvit Set font has Preview & Print embedding flags; review web/app embedding license before hosting.
- Development workflow: develop → pull request → main. No intentional production deployment without approval.

## RC.4 — Readability, Calendar & Banner
Larger typography and functional icons, swipeable Home banners, weekly agenda, expanded month calendar and optional ICS export. `src/rc4.css` and `src/rc4.js` document the RC.4 additions embedded in both HTML entry points; keep those inline copies and CSP hashes in sync when changing them. No automatic calendar synchronization or cloud connection.

RC.5: Thai calendar (lunar data 2569–2570 only), equal banners, weight chart on Home/Dashboard, disconnected Monitor UI. Important days are not an official holiday schedule. Camera, cry and motion detection are not connected.

RC.6: Home → ปรับแต่ง to show/hide, reorder and choose widget size; layout stored per selected caregiver in the current browser, not synced or included in data backup. Banner, primary quick record and active sleep timer remain visible. Chrome tab favicon uses existing app icon.

RC.7: aligned Thai calendar labels, line graph icon, spaced mobile shortcuts, themed vector banner scenes and optional autoplay. Original family photo preserved; no schema changes.

RC.8: approved photorealistic banner assets replace three vector scenes, original family image and behavior unchanged.
