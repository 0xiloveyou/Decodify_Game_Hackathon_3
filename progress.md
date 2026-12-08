# Decodify — Progress Log

## Current Status
- Hackathon clock: T+4:40 · Duo Mode build in progress
- Phase: Duo Mode build - D1-D6 + D8/3-1/3-2 P0/P1 complete; D7 next
- Last verification: `npm run check` PASS (9 levels, 94 unit tests, production build) | Playwright 8/8 PASS
- Next task: D7 boss fights + power-ups (newContent.md section 11)
- Blockers: none for coding. Live AI gateway path still unverified (offline path covered) — not required for Duo.

## Requirement Tracker
| R1 Name | R2 Playable | R3 Levels | R4 Mechanic | R5 Polish | R6 README | R7 Check+Video | AI |
| ✅ | ✅ | ✅ 4/4 | ✅ | ✅ | ✅ | ⬜* | ✅ |

\* Final submission gate still needs `npm run check` exit 0 on a Node machine and the demo video; browser playthrough is now verified.

## Feature Tracker
| Pri | Feature | Status (todo/doing/done/cut) | Entry # |
| P0 | Cipher Shift | done | #003 |
| P0 | Cipher Shard + Cipher Gate | done | #004 |
| P0 | Checkpoint terminal | done | #004 |
| P0 | Glitch Crawler | done | #004 |
| P0 | World 2 levels + frost theme | done | #005 |
| P0 | Level Select redesign + world tabs | done | #006 |
| P0 | Procedural SFX + mute | done | #007 |
| P0 | Story intro + title rebrand | done | #002 |
| P1 | ORACLE AI NPC + fallback | done | #008 |
| P1 | Daily Cipher (procedural + AI) | done | #008 |
| P1 | Result rank screen + run stats | done | #006 |
| P1 | Save v2 best time/shards | done | #006 |
| P1 | Pause restart checkpoint/start, mute | done | #006 |
| P0 | D1 Mode Select + save v3 | done | #011 |
| P0 | D2 Second player + input split + camera + shared goal | done | #013 |
| P0 | D3 Chain physics + HTML/CSS overlay | done | #014 |
| P0 | D4 Shared fate | done | #015 |
| P0 | D8 World 3 · 3-1 Link Up (Duo proof) | done | #016 |
| P0 | D5 Math puzzle gate (`gate.math`) + 3-2 | done | #017 |
| P1 | D6 Cannon sections + World 3-3 | done | #020 |
| P1 | D7 Boss fights + power-ups | todo | — |

## Known Issues
- [x] B1 Level Select overflow — rebuilt with world tabs + grid — fixed #006
- [x] B2 coin/score farming — attempt snapshot/restore — fixed #007
- [x] B3 no checkpoints — SaveTerminal + GameState checkpoint — fixed #004
- [x] B4 inconsistent damage — unified `die()`: spikes and enemy hits both cost a life + respawn — fixed #007
- [x] B5 game over leaves player moving — `dying/finished` freeze — fixed #007
- [x] B6 starter branding — title/subtitle/footer/world names — fixed #002
- [x] B7 Level Select keyboard nav — arrows + world tabs + quick digits — fixed #006
- [x] B8 no reactive HUD — lives/coins/shards/phase/timer/AI badge — fixed #006
- [x] B9 stacked key listeners — single `keydown` handler removed on shutdown — fixed #007
- [x] B10 hint toast — `H` re-shows, toast lasts 4.2 s — fixed #007
- [x] Browser verification — Playwright with installed Chrome passed smoke + World 2/Daily specs; zero console errors — fixed #010
- [x] B11 Level Select arrow keys dead — InputManager `preventDefault()` made Phaser ignore the events — removed (page is `overflow: hidden`) — fixed #010
- [x] Offline AI probe logged a 502 console error — probing is now opt-in via `VITE_AI_*`; default build makes no request — fixed #010
- [ ] Daily Cipher "AI online" path is untested against a live gateway here (offline procedural path is covered by tests) — medium
- [x] `npm run check` / Playwright-installed-Chromium run — resolved: npm + Chromium are available, `npm run check` PASS and E2E 5/5 PASS
- [x] E2E was load-flaky with 2 workers — `playwright.config.ts` now pins `workers: 1`; 5/5 stable, fixed #011
- [x] Duo had no chain until D3 — fixed: `ChainPhysics` spring + pooled DOM overlay, snap kills the team, one layer after `R`
- [x] Shared-fate causes were collapsed to "any death kills both" — D4 now assigns `p1`/`p2`/`fall`/`snap`, keeps one team guard and toasts the cause — fixed #015

## Decisions
- T+0:00 — Theme "The Frozen Cipher" (midnight navy / ice blue / cipher green) — cohesive decoding identity per requirement §8.
- T+0:00 — Cipher Shift is the signature mechanic: Encrypted = "phaseA" blocks solid, Decoded = "phaseB" blocks solid, refused when it would trap the player.
- T+0:00 — Verification uses Bun because `node`/`npm` are absent from PATH; scripts themselves are unchanged.
- T+0:00 — No git repo present; commits are deferred (logged, not skipped silently).
- T+0:20 — World 1 retheme limited to names/theme + ORACLE intro to preserve the tested starter layouts; World 2 is new content.
- T+1:30 — Daily Cipher always prepares a procedural level immediately, then upgrades to the AI layout in the background; no spinner ever blocks play.
- T+2:40 — Firewall/PacketDrone/ice-slide/assist mode were cut in favour of the required core + polish + AI track (requirement §13 cut list).
- T+4:00 — D1: Mode Select sits between Title and Level Select; the last mode/difficulty is persisted in save v3. Existing E2E helpers now press Enter twice (Title → Mode Select → Solo → Level Select) instead of changing solo gameplay.
- T+4:00 — `Tab` (mode switch) calls `preventDefault()` only inside Level Select/Mode Select so focus cannot leave the canvas; `InputManager` still never suppresses keys (B11 stays fixed).
- T+4:00 — Found and fixed a real Phaser scene-reuse bug: `ModeSelectScene` arrays must be reset in `create()`, otherwise returning via `Tab` mutated destroyed rectangles and crashed the scene.
- T+4:00 — `playwright.config.ts` pins `workers: 1`: the real-time-heavy specs were flaky under two workers on this laptop.
- T+4:10 — D2: `Player` reads an injected `ControlSource`; solo uses the old merged bindings on `p1()`, Duo splits arrows (`p1`) from WASD (`p2`). No key is shared. BIT is a procedural `hero-bit` texture with its own animation keys, not a tint.
- T+4:10 — Duo camera follows the midpoint with a gentle zoom-out past 8 tiles; any death kills both (a safe precursor to D4) and restart re-spawns both. Phase shifts check both bodies; the camera target and shared goal are Duo-only.
- T+4:20 — D3: chain = pure velocity spring (no physics callbacks, pull applied once per frame after player updates) + one DOM layer with 18 reused links. Screen mapping uses `camera.worldView` and cached canvas rect (refreshed on scale resize), so zoom/FIT letterboxing stay aligned; `prefers-reduced-motion` removes sag; Graphics fallback if the DOM path fails.
- T+4:30 — D4: `SharedFate` is the single source of team-death truth; priority is snap > fall > P1 > P2. `updateChain` only sets `chainSnapped` (no death inside the spring path), then `update()` asks the pure rule once. Hazard/enemy callbacks pass their player tag; `die()` still owns the `dying` guard, one shared life, one hurt SFX, anti-farm rollback and the restart that re-spawns both at the checkpoint. Solo pit death remains silent and unchanged.
- T+4:40 — D8/3-1: World 3 is registered as a third world, but entry is gated in Solo by a modal that switches the persisted mode to Duo before starting; cards and the world header show `DUO ONLY`. `FINAL_LEVEL_ID` is explicit (`3-4`) so finishing 3-1 is a normal `LEVEL COMPLETE` while 3-2–3-4 are still being built. The level itself is pure chain teaching: no enemies or hazards, only 3/4/3-tile gaps, a two-step high ledge, one checkpoint and a 3-shard gate.

## Asset Credits
- Procedural art/audio — our team — original (canvas textures in `src/core/textures.ts`, WebAudio in `src/systems/Sfx.ts`)

## Log

### [#001] Setup — verified baseline
- **Type:** docs
- **Priority:** P0 · **Req/Score:** R7
- **What:** Read requirement.md + entire starter. Confirmed baseline: typecheck clean, 25 unit tests pass.
- **Files:** `progress.md` (new), `deploy.md` (new)
- **How to test:** `bun run typecheck` → 0; `bun run test` → 25 passed
- **Verified:** typecheck ✅ test ✅ · no Node on PATH, used Bun
- **Commit:** none (no git repository)
- **Notes / follow-ups:** Build P0 mechanics next; keep `npm run check` green at milestones.

### [#002] Rebrand — "Decodify — The Frozen Cipher"
- **Type:** polish · **Priority:** P0 · **Req/Score:** R1, R5, Identity
- **What:** Frost title screen (snowfall, glitch logo), new subtitle/footer; renamed index title, README heading, World 1 levels; ORACLE intro in 1-2.
- **Files:** `src/scenes/BootScene.ts`, `index.html`, `README.md`, `src/levels/world1/1-1.json`, `1-2.json`, `src/config/theme.ts`, `src/types.ts`, `src/data/legend.ts`
- **How to test:** Title shows `DECODIFY` + "The Frozen Cipher — shift reality, decode the Archive".
- **Verified:** typecheck ✅ test ✅ validate ✅ (browser pending)
- **Commit:** none (no git repository)

### [#003] Cipher Shift core
- **Type:** feature · **Priority:** P0 · **Req/Score:** R4, Creativity
- **What:** Encrypted/Decoded phase flip (`Shift`/`X`, touch ⇄), 250 ms cooldown, trap refusal with buzz + toast, phase tint flash.
- **Files:** `src/systems/PhaseSystem.ts` (new), `src/systems/LevelManager.ts`, `src/scenes/GameScene.ts`, `src/systems/InputManager.ts`, `src/ui/TouchControls.ts`, `src/core/textures.ts`, `tests/unit/phaseSystem.test.ts` (new)
- **How to test:** In 2-1, stand in the magenta wall and shift; try shifting while a block would overlap (denied).
- **Verified:** typecheck ✅ test ✅ (6 phase tests)

### [#004] Original entities + checkpoints
- **Type:** feature · **Priority:** P0 · **Req/Score:** R4
- **What:** Cipher Shard (rising SFX), Cipher Gate (requires N, opens with chord), Save Terminal (checkpoint + SAVED), Glitch Crawler (telegraph then 2-tile blink). Registered all types.
- **Files:** `src/entities/CipherShard.ts`, `CipherGate.ts`, `SaveTerminal.ts`, `enemies/GlitchCrawler.ts` (new), `src/content/index.ts`, `src/systems/GameState.ts`, `src/core/animations.ts`, `src/scenes/GameScene.ts`
- **How to test:** Collect 3 shards in 2-1 → gate opens; touch terminal → die → respawn at terminal.
- **Verified:** typecheck ✅ validate ✅ test ✅
- **Notes:** Firewall/drone cut per §13; Glitch Crawler fulfils the original-enemy slot.

### [#005] World 2 levels
- **Type:** level · **Priority:** P0 · **Req/Score:** R3
- **What:** Added 2-1 Frozen Index, 2-2 Bit-Flip Halls, 2-3 Firewall Ascent, 2-4 Archive Core; frost theme; hints for ORACLE; registered world "The Frozen Archive".
- **Files:** `src/levels/world2/2-1…2-4.json` (new), `src/levels/worlds.ts`, `src/config/theme.ts`
- **How to test:** `bun scripts/validate-levels.ts` → 6 valid; U unlocks all.
- **Verified:** validate ✅ 6 levels, 0 warnings; typecheck ✅
- **Notes:** 2-3 uses spikes (Firewall cut) but keeps the vertical-climb timing.

### [#006] UI flow: Level Select, HUD, Result, Pause, Story
- **Type:** feature · **Priority:** P0/P1 · **Req/Score:** R5, Polish
- **What:** World-tab level select with stats cards; reactive HUD; result screen with time/deaths/shards/score + animated S/A/B/C rank; ending "ARCHIVE DECODED"; pause restart checkpoint/start + mute; 3-panel story before 2-1; save v2 with migration.
- **Files:** `src/scenes/LevelSelectScene.ts`, `HudScene.ts`, `ResultScene.ts`, `PauseScene.ts`, `StoryScene.ts` (new), `src/systems/Rank.ts` (new), `SaveManager.ts`, `src/config/game.ts`, `src/main.ts`, `tests/unit/rank.test.ts` (new)
- **How to test:** Level Select arrows/D/U; complete 2-4 → ARCHIVE DECODED; pause → restart from checkpoint.
- **Verified:** typecheck ✅ test ✅ build ✅

### [#007] Audio, juice, death rules, anti-farm
- **Type:** polish · **Priority:** P0 · **Req/Score:** R5, B2/B4/B5/B9/B10
- **What:** Procedural WebAudio SFX singleton with persisted mute; jump/land squash; unified death (spike = enemy = life + respawn); attempt snapshot rollback; single keydown handler removed on shutdown; H re-shows hint.
- **Files:** `src/systems/Sfx.ts` (new), `src/entities/Player.ts`, `src/scenes/GameScene.ts`, `HudScene.ts`, `PauseScene.ts`, `src/systems/GameState.ts`
- **How to test:** Collect coins → die → coins roll back; M toggles audio; spam R then Esc (no double pause).
- **Verified:** typecheck ✅ test ✅ build ✅

### [#008] AI track — ORACLE + Daily Cipher
- **Type:** ai · **Priority:** P1 · **Req/Score:** AI +15%
- **What:** 3 s cached gateway probe; ORACLE background lines (sanitize, fallback table, level hints after 3+ deaths); Daily Cipher card prepares procedural instantly and upgrades to AI layout; strict guard + `validateLevel` + entity whitelist + size limits; localStorage cache; HUD AI badge.
- **Files:** `src/ai/aiStatus.ts`, `oracle.ts`, `proceduralLevel.ts`, `levelGen.ts`, `cache.ts` (new), `src/scenes/LevelSelectScene.ts`, `HudScene.ts`, `GameScene.ts`, `tests/unit/oracle.test.ts`, `levelGen.test.ts` (new)
- **How to test:** No gateway → badge offline, ORACLE fallback speaks, Daily Cipher plays; gateway on → lines/layout change; garbage reply → fallback (guard tests).
- **Verified:** typecheck ✅ test ✅ (49 total) build ✅; live-gateway path not testable here

### [#009] Docs + final verification
- **Type:** docs · **Priority:** P0 · **Req/Score:** R6, R7
- **What:** Rewrote README with judge quickstart, levels, mechanics, controls, AI behaviour, credits; updated deploy notes; tracker status.
- **Files:** `README.md`, `deploy.md`, `progress.md`
- **How to test:** Read README; validate/typecheck/test/build.
- **Verified:** validate ✅ 6 levels · typecheck ✅ · test ✅ 49 · build ✅ (Vite 1.28 MB chunk warning only). `npm run check` could not run: script shells out to missing `npm`. Playwright: no browsers installed.
- **Notes / follow-ups:** Run `npm.cmd run check` and `npm.cmd run test:e2e` on a Node machine; do one manual playthrough; record video; deploy.

### [#010] Real-browser E2E pass + two bug fixes
- **Type:** test / bugfix · **Priority:** P0 · **Req/Score:** R2, R7, AI
- **What:** Ran Playwright against the production preview using the installed Chrome channel. Added `tests/e2e/world2.spec.ts` covering: world switch, story intro, phase shift both ways, 3 shards opening the gate, offline HUD badge, 2-4 → "ARCHIVE DECODED", and Daily Cipher starting offline. Found and fixed two real bugs:
  1. `InputManager` called `preventDefault()` on arrows/A/D; Phaser ignores `defaultPrevented` events, so Level Select arrow navigation never fired. Removed the suppression (page already has `overflow: hidden`).
  2. The offline AI probe produced a 502 console error in preview. Probing is now opt-in via `VITE_AI_BASE_URL`/`VITE_AI_API_KEY`, so default builds make no request and log nothing.
  Also moved the Daily shortcut from `D` (captured by movement) to `G`.
- **Files:** `tests/e2e/world2.spec.ts` (new), `src/systems/InputManager.ts`, `src/ai/client.ts`, `src/ai/aiStatus.ts`, `src/scenes/LevelSelectScene.ts`, `README.md`
- **How to test:** `npx playwright install chromium` then `npm run test:e2e` (or use Chrome channel as done here).
- **Verified:** Playwright E2E **4/4 passed** (smoke ×2 + world2/daily ×2), zero console errors; validate ✅ typecheck ✅ unit 49 ✅ build ✅
- **Commit:** none (no git repository)
- **Notes:** Live gateway path still unverified; offline behaviour fully exercised.

### [#011] D1 — Mode Select + save v3
- **Type:** feature · **Priority:** P0 · **Req/Score:** Duo Mode D1 (newContent.md §5)
- **What:** Title → **Mode Select** (SOLO / DUO, then Easy/Normal/Hard for Duo) → Level Select. Choice persists in save **v3** (`mode`, `difficulty`; v1/v2 migrate with defaults). Level Select header shows `MODE: SOLO` / `MODE: DUO · HARD`; `Tab` returns to Mode Select. Keyboard (`1/2/3`, arrows, `Enter`, `Tab`, `Esc`), mouse and coarse-pointer note. The flow found and fixed a Phaser scene-reuse crash when re-entering Mode Select.
- **Files:** `src/types.ts`, `src/config/game.ts`, `src/systems/SaveManager.ts`, `src/systems/GameMode.ts` (new), `src/scenes/ModeSelectScene.ts` (new), `src/scenes/BootScene.ts`, `src/scenes/LevelSelectScene.ts`, `src/main.ts`, `playwright.config.ts`, `tests/unit/saveManager.test.ts`, `tests/unit/gameMode.test.ts` (new), `tests/e2e/smoke.spec.ts`, `tests/e2e/world2.spec.ts`, `tests/e2e/modeSelect.spec.ts` (new), `README.md`, `progress.md`
- **How to test:** `npm run dev` → Title `Enter` → Mode Select → `2` Duo → `→` Hard → `Enter` → Level Select header reads `MODE: DUO · HARD`. Reload and repeat: the choice is remembered. `Tab` returns to Mode Select. Solo still plays exactly as before.
- **Verified:** validate ✅ (6 levels) · typecheck ✅ · unit **63/63** (10 files) · build ✅ · `npm run check` ✅ · Playwright **5/5** (mode select + 4 existing specs) ✅ · zero collected console errors
- **Commit:** `Feat: D1 Mode Select + save v3`
- **Notes / follow-ups:** Duo gameplay is still solo internally until **D2**; the label is intentionally honest about the mode that will drive the chain. Next: D2 second player + input split.

### [#012] newContent.md v2 — Part II "Archive Trials"
- **Type:** docs · **Priority:** P1 · **Req/Score:** planning quality
- **What:** Added Part II (D11–D16) as additive specs: Training Protocol, Echo Protocol (ghost), The Recursion (endless duo), Input Remap & Access, Corrupter Trials, Performance/Final Audit. Added a continuation protocol (first not-done task whose deps are green), shared quality bar (determinism, reachability, no per-frame allocation, teardown, save safety), Part II build order + cut list, and per-task DoD. Updated the git/backup rule now that a repo exists.
- **Files:** `newContent.md`
- **How to test:** Read sections 19–28; each task states goal, pure API, acceptance tests and cut priority.
- **Verified:** docs only; no code change. Part I D1 validated separately in #011.
- **Commit:** `Docs: newContent v2 — Archive Trials (D11–D16)`
- **Notes / follow-ups:** Build Part II only after its Part I prerequisite is green. Status lives in this file's Feature Tracker, never duplicated in the spec.

### [#013] D2 — Second player, split input, duo camera, shared goal
- **Type:** feature · **Priority:** P0 · **Req/Score:** Duo Mode D2 (newContent.md §6)
- **What:** Duo now spawns **BIT** (new procedural `hero-bit` texture + `bit-*` animation set) at `playerStart2` or one safe tile beside BYTE. `Player` reads an injected `ControlSource`; `input.p1()` keeps the exact solo merged bindings, Duo maps P1 to arrows + `/`/`Enter` and P2 to WASD + `Q` (no shared keys, no `preventDefault`). Camera follows the midpoint and zooms out gently past 8 tiles. Every P1/P2 collision/overlap is wired: coins/shards/score shared, stomp bounces only the stomper, both bodies checked for Cipher Shift safety. The goal requires both players within 2 s (`WAITING FOR PARTNER` toast). Any death/restart respawns both; touch controls hidden in Duo.
- **Files:** `src/systems/InputManager.ts`, `src/entities/Player.ts`, `src/entities/Player2.ts` (new), `src/content/player.ts`, `src/core/textures.ts`, `src/core/animations.ts`, `src/scenes/BootScene.ts`, `src/scenes/GameScene.ts`, `src/scenes/HudScene.ts`, `src/systems/PhaseSystem.ts`, `src/types.ts`, `src/utils/validateLevel.ts`, `tests/unit/phaseSystem.test.ts`, `tests/unit/validateLevel.test.ts`, `tests/e2e/duo.spec.ts` (new), `README.md`
- **How to test:** Mode Select → `2` Duo → Enter → Enter → 1-1. Move P1 with arrows and P2 with `D`; both can jump at once (`Up` + `W`). Put P1 on the goal: game waits and toasts; put P2 there too: level completes. Solo still uses arrows + WASD + Space/Z exactly as before.
- **Verified:** typecheck ✅ · unit **66/66** (10 files) · validate ✅ (6 levels) · build ✅ · `npm run check` ✅ · Playwright **6/6** (new duo spec + 5 existing) ✅ · zero collected console errors
- **Commit:** `Feat: D2 second player + split input + duo camera`
- **Notes / follow-ups:** The chain (D3) and the full SharedFate rules (D4) are next; the current "any death kills both" path is deliberately minimal so no Duo state can strand one player. `LevelDef.playerStart2` is validated (inside map, not solid).

### [#014] D3 — Chain physics + HTML/CSS chain overlay
- **Type:** feature · **Priority:** P0 · **Req/Score:** Duo Mode D3 (newContent.md §7)
- **What:** New pure `ChainPhysics` (stretch, snap, symmetric velocity spring, axis-only damping, capped pull, saturating past max length) with 8 unit tests. `ChainOverlay` draws 18 reused DOM links above the canvas along a quadratic Bézier (sag only when slack), tinting green → amber → magenta as tension approaches the snap limit; it is `pointer-events:none`, maps world→screen through `camera.worldView` + cached canvas rect, respects reduced motion, cleans up on shutdown, and falls back to a Phaser Graphics line if the DOM layer cannot be built. `GameScene` applies the spring once per frame and the chain snaps the team at 420 px; `R` re-creates exactly one layer.
- **Files:** `src/config/duo.ts` (new), `src/systems/ChainPhysics.ts` (new), `src/ui/ChainOverlay.ts` (new), `src/scenes/GameScene.ts`, `tests/unit/chainPhysics.test.ts` (new), `tests/e2e/duo.spec.ts`, `README.md`
- **How to test:** Duo → 1-1. Walk P1 and P2 apart: slack chain sags, then goes amber. Keep running until it goes magenta or snaps (`CHAIN SNAPPED`, life lost). Press `R`: exactly one `#chain-layer` remains (checked in E2E), never two. On a reduced-motion OS the chain is a straight line.
- **Verified:** typecheck ✅ · unit **74/74** (11 files) · validate ✅ · build ✅ · `npm run check` ✅ · Playwright **6/6** ✅ including chain-layer count/links/pointer-events before and after restart; screenshot reviewed for alignment.
- **Commit:** `Feat: D3 chain physics + DOM chain overlay`
- **Notes / follow-ups:** DOM link nodes are created once and only transform/class changes per frame. D4 will formalise causes and shield-style exceptions around the same `die()` path.

### [#015] D4 — Shared fate
- **Type:** feature · **Priority:** P0 · **Req/Score:** Duo Mode D4 (newContent.md §8)
- **What:** New pure `SharedFate.shouldTeamDie` with deterministic priority **snap > fall > P1 > P2** and 6 unit tests. `GameScene` now sets `chainSnapped` instead of killing inside the chain spring, then evaluates team fate once per frame with `killY = level.heightPx + 120`. Hazard/enemy callbacks pass `p1`/`p2`; `die(cause)` owns the single `dying` guard, one shared life, one hurt SFX, anti-farm rollback, cause toasts (`CHAIN SNAPPED`, `BOTH DECODERS FELL`) and one restart that respawns both at the checkpoint (BIT one safe tile over). Stomping still bounces only the stomper. Solo pit death is unchanged and silent.
- **Files:** `src/systems/SharedFate.ts` (new), `tests/unit/sharedFate.test.ts` (new), `src/scenes/GameScene.ts`, `README.md`, `progress.md`
- **How to test:** Duo → 1-1. Touch a spike/enemy with either player: both die once, one life is lost and both respawn together. Fall into a pit: `BOTH DECODERS FELL`. Split past 420 px: `CHAIN SNAPPED`. Spam a hazard while dying: still one life lost. Solo still dies only on its own hazards/pits.
- **Verified:** typecheck ✅ · unit **80/80** (12 files) · validate ✅ (6 levels) · build ✅ · `npm run check` ✅ · Playwright **6/6** ✅ · zero collected console errors
- **Commit:** `Feat: D4 shared fate`
- **Notes / follow-ups:** Shields/power-ups can later absorb a hit before `die()` without changing the pure priority rule. Next in the approved build order: World 3-1 Duo proof, then D5 math gate + 3-2.

### [#016] D8/3-1 — World 3 proof: Link Up
- **Type:** level · **Priority:** P0 · **Req/Score:** Duo Mode D8 + World 3 (newContent.md §12)
- **What:** Registered **World 3 · The Chained Archive** and authored **3-1 Link Up** (frost): safe flat start, 3/4/3-tile gaps to stagger jumps, one-way anchor ledges for the third shard, a checkpoint before the final climb, exactly 3 shards and a 3-shard Cipher Gate, ORACLE chain hints, coins and goal. No enemies or hazards in the teaching level. Level Select shows `DUO ONLY` on the card and world header; Solo entry opens a modal, and `Enter` switches the saved mode to Duo before starting (never a one-player chain level). Added `FINAL_LEVEL_ID = '3-4'` so 2-4 and 3-1 show normal completion while the rest of World 3 is under construction. Updated the World 2 E2E from "final screen" to "completion screen" because 2-4 now unlocks 3-1.
- **Files:** `src/levels/world3/3-1.json` (new), `src/levels/worlds.ts`, `src/scenes/LevelSelectScene.ts`, `src/scenes/ResultScene.ts`, `tests/e2e/duo.spec.ts`, `tests/e2e/world2.spec.ts`, `README.md`, `progress.md`
- **How to test:** `npm run dev` → Title → `2` Duo → Enter → `U` → `↓` ×2 → Enter. Play 3-1 with arrows + `/` (P1) and WASD + `Q` (P2): cross each gap one decoder at a time, climb the high ledge for shard 3, touch the terminal, open the gate, both stand on the goal. In Solo, select World 3: the `DUO ONLY` modal appears and `Enter` switches mode first.
- **Verified:** validate ✅ (7 levels, 0 warnings) · typecheck ✅ · unit **80/80** (12 files) · build ✅ · `npm run check` ✅ · Playwright **7/7** ✅ (new World 3 Solo-prompt + 3-1 shard/gate/goal path; World 2 completion updated) · zero collected console errors
- **Commit:** `Feat: D8 World 3-1 Link Up`
- **Notes / follow-ups:** 3-2 Saw Lock adds `gate.math` (D5), then cannon 3-3, bosses 3-4. The anchor ledge is intentionally optional to the route but required for the third shard, so one decoder can hold the low ground while the other climbs.

### [#017] D5 - Math Puzzle Gate + 3-2 Saw Lock
- **Type:** feature / level | **Priority:** P0 | **Req/Score:** Duo Mode D5 + World 3 (newContent.md sections 9 and 12)
- **What:** Added deterministic, difficulty-scaled local math puzzles and registered `gate.math`. The saw-lock is a solid lethal barrier while closed, shows a contextual Enter/E prompt, opens a keyboard-first overlay with four choices or typed Hard answers, enforces Normal/Hard timers, applies a nonlethal 2/3 second failure lockout, and saves solved gate ids through scene restarts. Authored 3-2 Saw Lock with two gates (addition then mixed), a checkpoint, a three-tile spike break and a high secret shard platform.
- **Files:** `src/systems/MathPuzzle.ts`, `src/entities/MathGate.ts`, `src/scenes/MathPuzzleScene.ts`, `src/scenes/GameScene.ts`, `src/systems/GameState.ts`, `src/systems/InputManager.ts`, `src/core/textures.ts`, `src/content/index.ts`, `src/main.ts`, `src/config/game.ts`, `src/types.ts`, `src/levels/world3/3-2.json`, `src/levels/worlds.ts`, `tests/unit/mathPuzzle.test.ts`, `tests/e2e/mathGate.spec.ts`, `README.md`, `deploy.md`, `progress.md`
- **How to test:** Mode Select -> Duo -> Level Select -> `U` -> World 3 -> choose 3-2. Stand within two tiles of a saw wall and press P1 `Enter` or P2 `E`. Use `1-4` for Easy/Normal; Hard accepts digits + `Enter`. Restart with `R` after solving; the gate stays open.
- **Verified:** `npm run validate` PASS (8 levels, 0 warnings); `npm run typecheck` PASS; `npm run test` PASS (89/89, 13 files); `npm run build` PASS; `npm run check` PASS; Playwright existing 7/7 plus focused D5 solve/restart 1/1 PASS. The D5 browser path had no console errors. Build retains the Vite >500 KB chunk-size advisory.
- **Commit:** pending green-state commit
- **Notes / follow-ups:** D6 Cannon + 3-3 is next; boss/power-up content remains D7.

### [#018] D6a - Cannon ballistics
- **Type:** feature foundation | **Priority:** P1 | **Req/Score:** Duo Mode D6 (newContent.md section 10.1)
- **What:** Added Phaser-free `Cannon.ts` with bounded angle/power velocity, ballistic path sampling, and descending landing-zone crossing detection.
- **Files:** `src/systems/Cannon.ts` (new), `tests/unit/cannon.test.ts` (new), `README.md`, `progress.md`
- **How to test:** `npm test -- --run tests/unit/cannon.test.ts`; cases cover 45-degree symmetry, power/range scaling, aim clamps, path length, and zone hits/misses.
- **Verified:** `npm run check` PASS; 8 levels valid, typecheck PASS, 94/94 unit tests, production build PASS. Vite retains its existing >500 KB chunk advisory.
- **Commit:** `171b14f Feat: D6a cannon ballistics`
- **Notes / follow-ups:** Cannon entity, aiming controls, landing failure/checkpoint behavior and World 3-3 are D6b.


### [#019] D6b1 - Cannon launcher entity and presentation
- **Type:** feature foundation | **Priority:** P1 | **Req/Score:** Duo Mode D6 (newContent.md section 10)
- **What:** Added `launcher.cannon` entity registration with landing-zone and hazard metadata, a procedural cannon texture, and the cannon firing SFX/event contract.
- **Files:** `src/entities/CannonLauncher.ts` (new), `src/content/index.ts`, `src/core/textures.ts`, `src/systems/Sfx.ts`, `src/types.ts`, `progress.md`
- **How to test:** `npm run check`.
- **Verified:** PASS; 8 levels valid, typecheck PASS, 94/94 unit tests, production build PASS.
- **Commit:** `36694c8 Feat: D6b1 cannon launcher entity and presentation`
- **Notes / follow-ups:** Aiming, partner coordination, flight, failure/restart behavior and 3-3 are D6b2.

### [#020] D6b2 - Co-op cannon gameplay + 3-3 Cannon Run
- **Type:** feature / level | **Priority:** P1 | **Req/Score:** Duo Mode D6 (newContent.md section 10)
- **What:** Both players board within two seconds; P1 aims and P2 sets power. Difficulty controls the dotted trajectory preview. Firing launches both players, emits `cannon:fired`, adds brief hitstop and camera feedback, allows mid-air Cipher Shift, and lands or costs one shared life at the prior checkpoint. Authored 3-3 with two cannon sections and a checkpoint before each; registered it in World 3 progression.
- **Files:** `src/scenes/GameScene.ts`, `src/entities/CannonLauncher.ts`, `src/levels/worlds.ts`, `src/levels/world3/3-3.json`, `progress.md`
- **How to test:** Enter Duo and unlock 3-3. Board with P1 Down + P2 S; aim with P1 Up/Down and set power with P2 W/S; fire with Space. Miss a landing strip to test checkpoint respawn.
- **Verified:** `npm run check` PASS (9 levels, 94/94 unit tests, production build); full existing Playwright suite PASS (8/8).
- **Commit:** `e2889db Feat: D6 co-op cannons and 3-3 Cannon Run`
- **Notes / follow-ups:** D7 bosses and power-ups remain; neither is part of the 3-3 cannon task.
