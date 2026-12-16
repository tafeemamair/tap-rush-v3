# Tap Rush V4 — Playgama integration draft

Status: **NOT FOR SUBMISSION / DO NOT MERGE YET.** Baseline ee7aab9c77b136414f296b3a7457b911eba8b50f. Latest local TR-06G work has not been reconciled.

## Candidate
Run `node scripts/build-playgama.mjs` with Node 22+. The separate dist-playgama folder contains a Bridge v2 CDN startup shell, config, game files, platform storage adapter, initial audio state handlers and gated game-over interstitial integration. Existing root web/Android files and npm build are unchanged. External font requests and external score sharing are omitted from this build. Do not commit generated files. Serve the folder over HTTP for QA; do not open the HTML from file://.

## Required release gates
- [ ] Reconcile latest local source with this GitHub baseline; run existing npm test and build.
- [ ] Run the experimental build and inspect output; test SDK initialization, loading progress, ready and English fallback on actual Playgama QA tool.
- [ ] Replace runtime procedural music and sound effects with properly produced compressed OGG/MP3 files with documented rights. Add accessible global mute. Verify mute persistence and no scheduled notes leaking.
- [ ] Implement true active-run pause/resume: freeze target expiry, spawn timers, event timeouts, timed deadlines and input; preserve run and visual state. Current adapter only gates input and audio; game timers continue. Verify visibility, platform pause, resize and rotation.
- [ ] Validate Bridge storage for scores, preferences, themes and achievements, reload and save failures. Do not overwrite existing cloud saves on initialization errors.
- [ ] Enable game-over ad QA only after the above fixes; use the SDK's own cadence, not a custom cooldown. Test opened, closed, failed, unsupported and no-fill states, rapid retry, audio and no gameplay interruptions. Remove the experimental ad guard only after passing.
- [ ] Verify onboarding, mobile touch, portrait sizing, desktop input and performance; select only tested devices and English. Decide which partner platforms to allow.
- [ ] Prepare ZIP of the contents of dist-playgama (index.html at ZIP root, <=300 MB), listing copy and screenshots/cover. Upload a draft to developer.playgama.com; use Test Game; submit only after owner review.

Official docs:
- https://wiki.playgama.com/playgama/bridge-sdk/api
- https://wiki.playgama.com/playgama/bridge-sdk/api/storage
- https://wiki.playgama.com/playgama/bridge-sdk/api/platform
- https://wiki.playgama.com/playgama/bridge-sdk/api/advertisement/interstitial
- https://wiki.playgama.com/playgama/game-requirements/user-experience-requirements
- https://wiki.playgama.com/playgama/submitting-a-game
