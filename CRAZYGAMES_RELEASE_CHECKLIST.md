# CrazyGames release checklist for NEXYRON

## Changes in this branch
- CrazyGames host detection accepts the official domain/subdomains and the preview query flag `isCrazyGames=true`.
- CrazyGames sessions enter guest mode directly; the custom username/password form is not shown or used.
- Guest progress remains in browser local storage.
- The CrazyGames SDK v3 is loaded and initialized; gameplay start/stop events are wired to launch and pause/resume.
- CrazyGames guest sessions do not call the Supabase public leaderboard RPC.
- Added a Missions page with a daily three-trade challenge, XP/levels, and four achievement milestones.
- Added timestamps to new trade records so daily challenge progress can be counted.
- Added optional CrazyGames rewarded-video bonuses: +€1,000 virtual cash or 2× positive realized trading profit for 10 minutes; rewards are granted only in `adFinished`, never on `adError`.
- Rewarded ads use the CrazyGames SDK v3 `requestAd("rewarded", callbacks)` API, pause gameplay while the ad is active, and enforce a 3-minute in-game cooldown.

## Still required before submission
1. Test the build in CrazyGames Preview on desktop and mobile, including reload, pause/resume, and API failure cases.
2. Confirm initial download size and total size in the portal. CrazyGames currently documents a 50 MB initial-download limit and 250 MB total-size limit for Basic implementation.
3. Review privacy disclosures for the standalone site and any remaining Supabase data flows.
4. For Full Launch, implement CrazyGames User authentication end-to-end: obtain the SDK user token, verify its JWT and gameId server-side, map the verified userId to a profile, and sync progress. Never trust a client-supplied userId.
5. Publish an appropriate privacy policy/terms if the game processes personal data beyond platform SDK events.
6. Verify QA requirements (readability, PEGI 12, no external ads, responsive layout, immediate gameplay) and submit through the CrazyGames Developer Portal.

## Rewarded ads rollout
- The reward UI is deliberately feature-gated off by default (`nxRewardAdsEnabled = false`) so Basic Launch does not show rewarded-ad buttons while CrazyGames disables ads.
- After CrazyGames approves Full Launch and ads are enabled for the game, set `nxRewardAdsEnabled = true` and test both reward paths in the CrazyGames QA tool.
- If a rewarded video is unfilled, blocked, or errors, no reward is granted; the player can continue without watching an ad.

## Important
This is a first implementation pass, not QA certification. The game has not been run inside CrazyGames Preview in this workflow. Mission rewards are virtual XP only; they do not represent money or financial returns.
## CrazyGames name and cloud save
- The CrazyGames build asks for a display name only once; it is stored together with the guest game state through `window.CrazyGames.SDK.data`.
- CrazyGames Data Module uses local storage for guests and syncs data to the player's CrazyGames account after sign-in. Cross-device sync requires the player to be signed in to the same CrazyGames account.
- In the CrazyGames submission flow, enable the **Progress Save / Data Module** option for this game. If it is disabled, SDK data calls can throw `dataModuleDisabled`; the code keeps a local-storage fallback, but that fallback is not cross-device cloud save.
- The game has not yet been visually tested on a physical iPad in portrait orientation. The portrait layout is implemented with responsive CSS and must be checked in CrazyGames Preview.
