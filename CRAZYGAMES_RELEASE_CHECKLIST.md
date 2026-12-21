# CrazyGames release checklist for NEXYRON

## Changes in this branch
- CrazyGames host detection accepts the official domain/subdomains and the preview query flag `isCrazyGames=true`.
- CrazyGames sessions enter guest mode directly; the custom username/password form is not shown or used.
- Guest progress remains in browser local storage.
- The CrazyGames SDK v3 is loaded and initialized; gameplay start/stop events are wired to launch and pause/resume.
- CrazyGames guest sessions do not call the Supabase public leaderboard RPC.
- Added a Missions page with a daily three-trade challenge, XP/levels, and four achievement milestones.
- Added timestamps to new trade records so daily challenge progress can be counted.

## Still required before submission
1. Test the build in CrazyGames Preview on desktop and mobile, including reload, pause/resume, and API failure cases.
2. Confirm initial download size and total size in the portal. CrazyGames currently documents a 50 MB initial-download limit and 250 MB total-size limit for Basic implementation.
3. Review privacy disclosures for the standalone site and any remaining Supabase data flows.
4. For Full Launch, implement CrazyGames User authentication end-to-end: obtain the SDK user token, verify its JWT and gameId server-side, map the verified userId to a profile, and sync progress. Never trust a client-supplied userId.
5. Publish an appropriate privacy policy/terms if the game processes personal data beyond platform SDK events.
6. Verify QA requirements (readability, PEGI 12, no external ads, responsive layout, immediate gameplay) and submit through the CrazyGames Developer Portal.

## Important
This is a first implementation pass, not QA certification. The game has not been run inside CrazyGames Preview in this workflow. Mission rewards are virtual XP only; they do not represent money or financial returns.
