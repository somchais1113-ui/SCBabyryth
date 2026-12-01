# Device acceptance gate (not yet passed)
Use synthetic data on both devices. Record OS/browser, date, screenshots and pass/fail.
- [ ] iPhone Safari: HTTPS page opens, Add to Home Screen, cold start and navigation.
- [ ] Android Chrome: HTTPS page opens, install PWA, cold start and navigation.
- [ ] Both devices: create all record types, edit/delete, reload, close/reopen, verify values.
- [ ] Backup JSON including sample journal image: download, select file, verify preview, restore and compare record counts and values.
- [ ] Malformed JSON and wrong confirmation must not alter stored data.
- [ ] Real offline launch after successful online cache install, save/reopen, reconnect.
- [ ] Two browser tabs: stale edit guard; actual simultaneous writes still require transactional data layer.
- [ ] Dark mode, reduced motion, VoiceOver/TalkBack, text scaling and keyboard focus.
- [ ] Calendar reminders only inside app; do not expect push.
- [ ] Inspect deployed headers and service-worker update from V0.9.
- [ ] Phase 02 auth/RLS, backup, photo permissions and cross-device consistency.
- [ ] 7-day stability and family acceptance; clinical content review before reliance.
