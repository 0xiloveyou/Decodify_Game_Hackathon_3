# Decodify — Requirements, Rules & Winning Plan (v2)

> **AI agent: read this ENTIRE file, then `progress.md`, before touching any code. Every session. No exceptions.**
>
> This file is the single source of truth. If anything here conflicts with your own idea, this file wins. If something here conflicts with the actual code, **the code is the truth for facts**, and you log the discrepancy in `progress.md → Decisions`.
>
> - Event: **Decode December: Online Preliminary Hackathon 2026** (Forkship × HackZar, associated with Neosaver and CLUSTER)
> - Window: **5 hours**. Top 50 teams go to the Onsite Final. Our goal is **#1**, not the Top 50.
> - Starter: https://github.com/Forkship/Decodify_Starter (fork → clone your fork)
> - Stack: Phaser **3.90.0**, TypeScript **5.9** (strict), Vite 8, Vitest, Playwright, Node **22.12+**

---

## Table of Contents

0. Agent Prime Directives (TL;DR)
1. Naming & Identity Rules (R1)
2. Mandatory Deliverables (R1–R7)
3. Forbidden Actions
4. Allowed Actions
5. Verified Starter Facts (read before coding)
6. Known Starter Bugs & UX Problems (fix early, easy points)
7. How We Win: Scoring Strategy
8. Creative Direction: "Decodify — The Frozen Cipher"
9. Feature Plan with Exact File Map (P0 / P1 / P2)
10. AI Bonus Track (+15%) Design
11. Level Design Bible
12. Juice, Audio & UI Spec
13. 5-Hour Timeline + Cut List
14. Agent Operating Procedure (how DeepSeek must work)
15. `progress.md` Rules
16. `deploy.md` Rules
17. README.md Update (R6)
18. Code Quality & Testing Rules
19. Demo Video Script
20. Definition of Done (per task)
21. Final Submission Checklist
22. Copy-Paste Prompts for the AI Agent

---

## 0. Agent Prime Directives (TL;DR)

1. The game is **Decodify**. Never rename it. The title string `DECODIFY` must stay in `src/scenes/BootScene.ts`.
2. Never break the **`U` judge shortcut** on Level Select. Every new level must be inside `WORLDS` in `src/levels/worlds.ts` so `U` unlocks it.
3. No API keys in `src/`. Never commit `.env.local`, `node_modules/`, `dist/`.
4. The game must **boot, play, and finish with no AI server and no internet**.
5. `npm run check` must exit **0** at every milestone. Never weaken a test to make it pass.
6. **Read before you write:** open every file you plan to edit and read it fully first. Never guess an API, a file path, or a function name.
7. **One task at a time → test → log in `progress.md` → commit.** No giant multi-feature changes.
8. Build/hosting info goes only in **`deploy.md`**.
9. P0 before P1 before P2. **Never start a P1 while any P0 is broken.**
10. Extend the engine; don't rewrite it. No new npm dependencies unless logged under Decisions with a reason.

---

## 1. Naming & Identity Rules (R1 — Mandatory)

`npm run check` (`scripts/verify-submission.ts`) **fails automatically** if any of these break:

| Where | Exact rule enforced by the check script | Our rule |
| :--- | :--- | :--- |
| `src/scenes/BootScene.ts` | File must contain the string `DECODIFY` (the title text lives in `TitleScene`, which is defined **inside BootScene.ts**; there is no `TitleScene.ts`) | Keep the title text `'DECODIFY'` exactly |
| `index.html` | `<title>` must contain `decodify` (case-insensitive) | Use `<title>Decodify — The Frozen Cipher</title>` |
| `README.md` | The first `#` heading must contain `decodify` | Start with `# Decodify — The Frozen Cipher` |
| `package.json` | `"name"` must contain `decodify` | Leave it as `"decodify-starter"`, or set `"decodify"`. Nothing else |

Naming conventions for everything we add:
- **Subtitle allowed, rename forbidden:** `Decodify — The Frozen Cipher` ✅ · `Frozen Cipher` alone ❌ · `Decodefy` ❌
- **Repo name:** keep `Decodify` in it (e.g. `Decodify` or `Decodify-<TeamName>`).
- **Entity type ids** (level JSON `type`): dotted lowercase, following the starter's style: `enemy.glitch`, `item.shard`, `gate.cipher`, `switch.bit`, `hazard.firewall`, `checkpoint.terminal`, `npc.oracle`.
- **Classes/files:** PascalCase, one class per file: `src/entities/CipherGate.ts`, `src/entities/enemies/GlitchCrawler.ts`.
- **Level ids:** `world-index` strings: `2-1`, `2-2`, … File names match the id: `src/levels/world2/2-1.json`.
- **Texture keys:** add to the `TEX` object in `src/core/textures.ts`, kebab-case values (`'tile-ice'`).
- **Events:** `noun:verb` like the starter (`shards:changed`, `phase:toggled`), declared in `GameEvents` in `src/types.ts`.
- **Doc files** in the repo root: `requirement.md`, `progress.md`, `deploy.md` (lowercase, exactly these names).

---

## 2. Mandatory Deliverables (R1–R7)

| ID | Requirement (official) | How we exceed it |
| :--- | :--- | :--- |
| **R1** | Keep the name Decodify | Section 1, checked automatically |
| **R2** | Boots cleanly, plays end-to-end from Level 1 through every new stage, zero crashes | Full playthrough each milestone + Playwright smoke test kept green |
| **R3** | ≥ 2 new playable levels, or substantial reworks | **4 new levels** in a new World 2 + retheme of 1-1/1-2 |
| **R4** | ≥ 1 custom entity/hazard/mechanic | **1 signature player ability + 4 original entities**, none copied from CHALLENGES.md |
| **R5** | Polish & feedback | Procedural audio, juice, reactive HUD, stats, assist mode (Section 12) |
| **R6** | README summary: levels, mechanics, controls, asset credits, offline AI behaviour | Section 17 template |
| **R7** | Clean repo passing `npm run check` + 2–5 min video | Sections 18 & 19 |

---

## 3. Forbidden Actions (Disqualification / Heavy Penalty)

Official (from the problem statement):
- ❌ Renaming the game away from **Decodify**.
- ❌ Removing or breaking the **`U`** judge shortcut (`SaveManager.unlockAll(...)` in `src/scenes/LevelSelectScene.ts`).
- ❌ Hardcoding API keys in `src/`, or committing `.env.local` / `node_modules`.
- ❌ A game that **crashes, hangs, or softlocks when the AI server is offline**.
- ❌ Copying another team's work, or submitting unchanged starter levels as new work.
- ⚠️ Copying `Bouncer`, `Gem`, or `npc.keeper` from `docs/CHALLENGES.md` unchanged only earns the **minimum** R3/R4. It earns zero creativity credit.

Our own hard rules (to protect the score):
- ❌ Putting a real provider key in any `VITE_*` variable for a deployed build (it ends up public in the bundle).
- ❌ Awaiting an AI call inside `update()` or blocking a scene on a network request.
- ❌ Copyrighted assets (Nintendo/Mario sprites, commercial music, ripped fonts). Only self-made, procedural, CC0/CC-BY/MIT with credit.
- ❌ Deleting or weakening tests, or using `any` / `@ts-ignore` to silence errors.
- ❌ Leftover `console.log`, debug overlays, `physics.arcade.debug: true`, or tuning-panel values that aren't copied into `src/config/physics.ts`.
- ❌ Renaming/moving starter files or folders (judges know the starter layout, and the check script reads fixed paths).
- ❌ Changing the default save so that levels start unlocked (progression must still work. `U` is the judge's tool).
- ❌ Any feature that needs audio files to exist for the game to boot.

## 4. Allowed

- ✅ AI coding assistants for code, tests, assets. Test and understand every change.
- ✅ Modifying any starter module: physics, scenes, shaders, audio, UI, save format (with migration).
- ✅ Self-made / free / open-licensed art, fonts, audio, credited in README.
- ✅ Local or remote LLMs for the AI track, with working offline fallback.

---

## 5. Verified Starter Facts (read before coding)

These were checked against the real repo. **Do not trust the PDF over this table:**

| Topic | Fact |
| :--- | :--- |
| Title screen | `TitleScene` class lives in `src/scenes/BootScene.ts` (along with `BootScene`, `PreloadScene`). Subtitle currently says "a platformer starter kit" and the footer says "Workshop build 0.1". **Replace both** |
| Level registry | `src/levels/worlds.ts` (`WORLDS`, `registerLevel`, `getLevel`, `nextLevel`). `src/config/worlds.ts` does **not** exist |
| Entity registration | `src/content/index.ts` → `registerEntity('type', (scene, spec) => new X(scene, spec.x, spec.y, ...))`. `spec.x/y` arrive **already in pixels**. Extra JSON fields are on `spec` |
| Groups | `GameScene.groups` = `coins, enemies, npcs, springs, hazards, platforms`. Entities add themselves (`scene.groups.enemies.add(this)`). New interaction types need a new group + overlap in `GameScene.setupCollisions()` |
| Tile kinds | Closed union `TileKind = 'solid' \| 'oneway' \| 'spike' \| 'spring'` in `src/types.ts`. A new tile kind requires edits in **4 places**: `types.ts`, `TILE_KINDS` in `src/data/legend.ts`, the `switch` in `LevelManager.buildTiles()` (+ `buildBodies()` if it collides), and the validator if needed |
| Themes | Closed union `ThemeName = 'meadow' \| 'cave' \| 'dusk'` in `src/types.ts` + `THEMES` in `src/config/theme.ts`. Solid tiles **always** use `TEX.tileGrass/tileDirt` regardless of theme. Themed tiles need a texture choice per theme in `LevelManager.buildTiles()` |
| Art | All art is procedural canvas in `src/core/textures.ts` (`TEX` keys). Demo PNGs in `public/assets/`. Animations in `src/core/animations.ts` |
| Audio | **None.** The game ships silent. There is no synth (the PDF is wrong). Challenge 11 in `docs/CHALLENGES.md` describes file-based audio |
| Player | `src/entities/Player.ts` already has coyote time, jump buffer, variable jump. `tryAirJump()` is an override hook. Subclass via `createPlayer` in `src/content/player.ts` |
| Enemies | Extend `Enemy` (`src/entities/Enemy.ts`), implement `tick()`. Stomp detection is in `GameScene.handleEnemy()` |
| NPC | `Npc` has `setLines(lines)` for dynamic dialogue. It talks automatically on overlap (1.2 s cooldown) |
| Run state | `src/systems/GameState.ts` singleton: lives(3), coins, score, levelCoins. Survives scene restarts |
| Save | `src/systems/SaveManager.ts`, `version: 1`, `unlocked[]`, `best{coins,score}`. Adding fields → bump version and extend `migrate()`, and update `tests/unit/saveManager.test.ts` |
| Events | `bus` in `src/core/EventBus.ts`, typed by `GameEvents` in `src/types.ts`. HUD listens to the bus only |
| AI | `src/ai/client.ts`: `ask`, `askJson(prompt, guard)`, `askLines`. All return `null` on any failure. 25 s timeout. Dev proxy `/llm` → `FREELLMAPI_URL` (`vite.config.ts`). **Proxy only exists in `npm run dev`** |
| Validator | `src/utils/validateLevel.ts`: ragged rows, unknown legend chars, spawn in wall, missing goal. Does **not** validate object types |
| Tests | Unit: `tests/unit/{math,registry,saveManager,validateLevel}.test.ts`. E2E: `tests/e2e/smoke.spec.ts` (boots, completes a level, unlocks next). Keep both green |
| Global hook | `window.__DECODIFY__` exposes the Phaser game (used by Playwright). Keep it |
| Render | 960×540, tile 32 px, `pixelArt: true`, Arcade physics |

---

## 6. Known Starter Bugs & UX Problems (fix in hour 1: cheap Gameplay + Polish points)

The organisers say the starter is deliberately "buggy, bad UX, minimal graphics". These were found by reading the code. **Confirm each by playing, then fix and log it.**

| # | Problem | Where | Fix |
| :---: | :--- | :--- | :--- |
| B1 | **Level Select cannot fit more levels.** Cards are 230 px wide in a single row per world: a 4th card overflows the 960 px screen, and a 2nd world is drawn at y≈486, **off-screen** | `LevelSelectScene.createCard()` / `create()` | Redesign as a grid (e.g. 4 columns × rows, smaller cards) or world tabs (←/→ level, ↑/↓ world). Must show every level, and `U` must still unlock all |
| B2 | **Coin/score farming:** dying restarts the level with all coins respawned, but `gameState.coins/score` keep what was collected before death | `GameScene.killPlayer()` + `GameState` | Snapshot coins/score at level start and restore them on death-restart (or after checkpoints are added, keep collected items collected) |
| B3 | **No checkpoints:** any death restarts the whole level | `GameScene` | Add a checkpoint entity (Section 9) |
| B4 | **Inconsistent damage:** spikes kill instantly (−1 life and a full restart) while enemies only knock back (−1 life, no restart) | `GameScene.setupCollisions()` | Choose one clear rule, explain it in the HUD/hint, and make spikes visibly dangerous |
| B5 | Enemy hit at 0 lives: `gameOver()` doesn't set `dying`, so the player keeps moving for 120 ms | `GameScene.handleEnemy()` | Freeze the player / set the flag |
| B6 | Title still says "a platformer starter kit" / "Workshop build 0.1"; Level Select says "Meadow World" | `BootScene.ts`, `worlds.ts` | Rebrand (keep `DECODIFY`) |
| B7 | Level Select only supports ←/→ and 1–9 quick play. With 6+ levels, digits stop scaling | `LevelSelectScene` | Add ↑/↓ and show the selection clearly |
| B8 | No death counter, timer, or feedback on lives lost except a number | `HudScene` | Reactive HUD (Section 12) |
| B9 | **Verify:** after many `R` restarts, keyboard listeners may stack (pause opening twice, double restarts) | `GameScene.bindKeys()` | Test by pressing R 10× then Esc. If it stacks, remove listeners on `shutdown` |
| B10 | Hint text appears only via the toast at level start | `HudScene` | Keep it on screen longer, or allow re-showing it with `H` |

Log every confirmed bug in `progress.md → Known Issues` before fixing it, then reference it (`B2`) in the log entry.

---

## 7. How We Win: Scoring Strategy

| Criterion | Weight | What gets the top score | Our lever |
| :--- | :---: | :--- | :--- |
| Gameplay & Fun | **30%** | Responsive controls, fair pacing, clear curve, fun custom mechanics | Signature ability designed into every level, checkpoints, teach→test→twist |
| Technical Execution | **25%** | Clean TS, reliable collisions/restarts, green check, unit tests | Data-driven entities, pure logic in testable modules, 8+ new unit tests, zero console errors |
| Creativity & Identity | **25%** | Original mechanics, fresh levels, distinct identity beyond CHALLENGES.md | One cohesive theme: every mechanic is a metaphor for "decoding" |
| Craft & Polish | **20%** | Visual cohesion, audio feedback, readable UI, clear video + README | Procedural SFX + music, juice, rank screen, great video |
| AI bonus | **+15%** | Useful AI feature with verified offline fallback | AI Oracle + AI "Daily Cipher" level with seeded procedural fallback |

**The winning principles:**
1. **First 30 seconds decide the score.** Judges see dozens of entries. The title screen, first level, and first mechanic must look and feel unlike the starter immediately.
2. **One signature idea, executed deeply** beats ten shallow features. Ours is the **Cipher Shift** (Section 9.1).
3. **Cohesion:** the theme, art, mechanics, AI, and audio all tell the same "decoding a frozen archive" story.
4. **Judge empathy:** make it easy to evaluate (Judge Quickstart in the README, `U` works, a live URL, the AI indicator, a clear video).
5. **Robustness is a feature:** zero errors, offline-safe AI, restart-safe entities. Technical judges *will* spam R, pause, and kill the AI server.
6. **Always shippable:** every commit to `main` is a submittable game.

---

## 8. Creative Direction: "Decodify — The Frozen Cipher"

- **Premise:** On the first night of December, the Great Archive, a citadel that stores the world's knowledge, froze solid and its data was scrambled into ciphertext. You are **BYTE**, a tiny decoder-bot with the power to **shift between Encrypted and Decoded reality**. Climb the frozen data-halls, recover **Cipher Shards**, and decode the Archive Core before the **Corrupter** (a glitch virus) locks it forever.
- **Tagline (title screen subtitle):** `The Frozen Cipher — shift reality, decode the Archive`
- **World names:** World 1 "Outer Firewall" (retheme of 1-1/1-2), World 2 "The Frozen Archive".
- **Visual identity:**
  - Palette: midnight navy `#0b1426`, ice blue `#8fd3ff`, frost white `#eaf6ff`, cipher green `#7ef2d0`, glitch magenta `#ff4fd8`, warning amber `#ffd166`.
  - **Encrypted phase** = cool magenta/scanline tint. **Decoded phase** = clear ice-blue/green tint. The phase must be readable from **colour + pattern** (outline vs filled blocks), not colour alone (accessibility).
  - Snowfall particles, binary "0/1" glyphs drifting in the background, a short glitch shader-like flicker (alpha/offset jitter) on corrupted things.
- **Tone:** light, witty. NPC lines are short (≤ 12 words) and use code puns sparingly.
- **Cast:**
  - **BYTE** (hero): recolour the procedural hero in `textures.ts` (ice-blue body, green visor).
  - **ORACLE** (`npc.oracle`): the Archive's surviving AI, gives hints. This is the AI-driven NPC.
  - **Glitch Crawler** / **Packet Drone** (enemies).
  - **The Corrupter** (boss, P2).

> To change the theme: edit this section first, log it under Decisions, and then keep everything consistent with it.

---

## 9. Feature Plan with Exact File Map

**P0 = must ship (the game is incomplete without it). P1 = should ship. P2 = only if ahead of schedule.**

### 9.1 Signature Mechanic: **Cipher Shift** (P0, our #1 creativity point)

The player presses **`Shift` or `X`** (touch: a new ⇄ button) to flip the world between **Encrypted** and **Decoded** phase.
- Map chars `A` = block solid only in Encrypted phase, `B` = block solid only in Decoded phase. The inactive set is drawn as a faint dashed outline and has no collision.
- Some enemies/hazards exist in only one phase (e.g. a firewall that only burns while Encrypted).
- **Safety rule (important):** a shift is **refused** if it would put the player inside a newly solid block. Play a "denied" buzz and a small shake instead. This prevents stuck/softlock bugs.
- 250 ms cooldown. HUD shows the current phase icon. The whole screen gets a 120 ms tint flash + a sound on each shift.
- Implementation:
  - `src/types.ts`: add `'phaseA' | 'phaseB'` to `TileKind`; add `'phase:toggled': { phase: 'encrypted' | 'decoded' }` to `GameEvents`.
  - `src/data/legend.ts`: add both kinds to `TILE_KINDS`.
  - `src/systems/PhaseSystem.ts` (new): pure state + `canShift(playerRect, blockRects)` overlap test (unit-testable, no Phaser import in the pure part).
  - `src/systems/LevelManager.ts`: build `phaseA` / `phaseB` merged bodies into two new static groups, plus images. Expose `setPhase(phase)` which toggles `body.enable` and alpha.
  - `src/scenes/GameScene.ts`: colliders for both groups, key binding, call `PhaseSystem`.
  - `src/systems/InputManager.ts` + `src/ui/TouchControls.ts`: add the shift input.
  - `tests/unit/phaseSystem.test.ts`: toggling, cooldown, refusal when overlapping.

### 9.2 Original Entities (R4)

| Pri | Type id | Class / file | Behaviour |
| :---: | :--- | :--- | :--- |
| P0 | `item.shard` | `src/entities/CipherShard.ts` | Collectible with a sparkle and a rising pitch per pickup. Adds to the level's shard count (`shards:changed` event) |
| P0 | `gate.cipher` | `src/entities/CipherGate.ts` | Solid barrier with JSON field `"requires": 3`. Shows `0/3`, and opens with a decode animation + sound when the shards are collected. Needs a collider with the player |
| P0 | `checkpoint.terminal` | `src/entities/SaveTerminal.ts` | Touch to set respawn. Screen flash + chime + "SAVED" toast. GameState stores `checkpoint {levelId,x,y}`, cleared on new level. Restart (`R`) returns to the checkpoint; the pause menu gets "restart from beginning" |
| P0 | `enemy.glitch` | `src/entities/enemies/GlitchCrawler.ts` | Patrols like a Walker but, every 2.5 s, flickers for 400 ms (telegraph) then **blinks 2 tiles forward** (only if the target tile is floor and not a wall, checked via `level.isSolidAt`). Stompable |
| P1 | `hazard.firewall` | `src/entities/Firewall.ts` | Vertical laser with JSON `"on": 1500, "off": 1200, "offset": 0, "phase": "encrypted"\|"any"`. Warning flicker 300 ms before turning on. Costs a life on touch while on |
| P1 | `enemy.drone` | `src/entities/enemies/PacketDrone.ts` | Flies a sine path between two JSON points, ignores gravity, can be stomped |
| P1 | tile `ice` (`~` char) | `LevelManager` + `Player` | Frost tile: lower run decel/accel while standing on it (slides). Requires a TileKind addition (see Section 5) |
| P2 | `zone.datastream` | `src/entities/DataStream.ts` | Updraft column that lifts the player. Drawn as rising particles |
| P2 | `boss.corrupter` | `src/entities/enemies/Corrupter.ts` | 3-phase boss: hops, glitch-blinks, spawns crawlers. Weak point = stomp after a phase shift reveals its core |

Rules for **every** entity:
- Configured from level JSON (`type` + optional params with defaults). Nothing level-specific is hardcoded.
- Registered in the **PARTICIPANT ZONE** of `src/content/index.ts`.
- Added to the correct group; overlaps/colliders added in `GameScene.setupCollisions()` (create a new group in `WorldGroups` if needed).
- Restart-safe: timers via `scene.time`, tweens via `scene.tweens` (auto-cleaned), and no global listeners left behind (`bus.on` → unsubscribe on scene `shutdown`).
- Has its own procedural texture key in `TEX` (`textures.ts`). Readable silhouette, not just a recolour.
- Pure logic (timers, counters, state machines) lives in a small Phaser-free function/class with a unit test.

### 9.3 Levels (R3)

Add `src/levels/world2/*.json` (copy `world1/_template.json`), import them in `src/levels/worlds.ts`, and add `{ id: 2, name: 'The Frozen Archive', levels: [...] }`. Add a new theme `frost` (ThemeName + THEMES + themed tile textures).

| Pri | Id | Name | Teaches | Key contents |
| :---: | :--- | :--- | :--- | :--- |
| P0 | 1-1 / 1-2 | (rename/retheme) | Basics | Keep the layouts working; rename to fit the story; add ORACLE intro lines |
| P0 | 2-1 | **Frozen Index** | Shards + Gate + Cipher Shift | Safe flat intro. First shift over a gap with no danger. 3 shards → gate. ORACLE explains |
| P0 | 2-2 | **Bit-Flip Halls** | Shift under pressure | Alternating A/B platforms over spikes, Glitch Crawlers, checkpoint, hidden shard |
| P0 | 2-3 | **Firewall Ascent** | Vertical climb + timing | Firewalls (or spikes if firewall is cut), ice tiles, mid checkpoint, 5-shard gate |
| P1 | 2-4 | **Archive Core** | Everything combined | Short, intense finale; ends with the story payoff screen |
| P2 | 2-5 | **The Corrupter** | Boss | Only if the boss is built |
| P1 (AI) | `daily` | **Daily Cipher** | Replayability | Generated level (AI or seeded procedural), Section 10 |

### 9.4 Progression, UI & Flow (Track D)

| Pri | Feature | Where |
| :---: | :--- | :--- |
| P0 | Level Select redesign (B1/B7): grid or world tabs, shard count + best time per card | `LevelSelectScene.ts` |
| P0 | Rebranded title: `DECODIFY` + subtitle, animated snow + glitch flicker on the logo, hero idle | `BootScene.ts` (TitleScene) |
| P0 | Story intro: 3 short text panels before 2-1 (skippable with Enter) | New `StoryScene` in `src/scenes/` + `main.ts` + `SCENES` in `config/game.ts` |
| P1 | Result screen: time, deaths, shards x/y, **rank S/A/B/C** with a count-up animation | `ResultScene.ts` (pass the new stats in `RunResult`) |
| P1 | Save best time + shards per level (save **version 2** + `migrate()` from v1 + tests) | `SaveManager.ts`, `tests/unit/saveManager.test.ts` |
| P1 | Pause menu additions: Restart from checkpoint / from start, Mute, Assist toggle | `PauseScene.ts` |
| P1 | Ending screen after the final level ("Archive Decoded") + credits | New scene or ResultScene variant |
| P2 | Assist mode: +2 lives, slower firewalls, shift-cooldown 0, persisted | `GameState`/`SaveManager` |
| P2 | Speedrun timer toggle (`T`) | `HudScene.ts` |

---

## 10. AI Bonus Track (+15%) Design

Judges run **without** our `.env.local`. So the AI feature must (a) be impressive when online, (b) be invisible-but-complete when offline, (c) be easy to *demonstrate* both ways.

### 10.1 Architecture (mandatory)

```
src/ai/client.ts            (starter, untouched: ask / askJson / askLines)
src/ai/aiStatus.ts          (new) one-time probe GET /models, 3 s timeout → 'online' | 'offline'; cached
src/ai/oracle.ts            (new) buildOraclePrompt(context) + sanitizeLines(lines) + fallbackLines(context)
src/ai/levelGen.ts          (new) prompt + type guard + validateLevel + entity whitelist
src/ai/proceduralLevel.ts   (new) seeded deterministic generator (offline fallback, NO network)
src/ai/cache.ts             (new) localStorage cache of last good AI output (try/catch everything)
```
- All network calls go through `client.ts`. Nothing else calls `fetch`.
- Pure functions (`sanitizeLines`, `fallbackLines`, `proceduralLevel(seed)`, guards) get unit tests.
- Every async result is applied only if the scene/NPC is still alive: `if (!npc.active || !scene.scene.isActive()) return;`.
- The HUD shows a small badge: `◆ AI ONLINE` (green) / `◇ AI OFFLINE · local mode` (grey). This makes the fallback visible to judges.

### 10.2 Feature A (P1): ORACLE, the reactive NPC

- `npc.oracle` is an `Npc` (custom texture) with authored fallback lines in level JSON.
- At level start, and after every 3rd death in a level, build context `{ levelName, deaths, shards, shardsTotal, timeSec, lastDeathCause }` and call `askLines` (system prompt: "You are ORACLE… ≤ 12 words per line, 3 lines, no markdown").
- `sanitizeLines`: trim, strip markdown/quotes, max 70 chars, max 4 lines, drop empties. If the result is empty → keep the fallback.
- Offline: `fallbackLines(context)` picks from a hand-written table keyed by situation (many deaths → encouragement + concrete hint; all shards → praise; slow → speed tip).
- **Adaptive hint:** 3+ deaths near the same spot → ORACLE says the level-specific hint from the JSON field `"hints": [...]` (offline) or an AI rephrasing (online).

### 10.3 Feature B (P2, highest wow): "Daily Cipher" generated level

- A Level Select card `★ Daily Cipher`. Generation runs **in the background as soon as Level Select opens**. The card shows `generating…` then `ready`. **Never a blocking spinner.**
- Online: `askJson` with a small schema + one valid example in the system prompt. Guard = shape check **+ `validateLevel()` with no errors + entity type whitelist** (`coin, item.shard, gate.cipher, enemy.walker, enemy.glitch, goal`, …) + size limits (≤ 120×17) + a reachability sanity check if time allows. On failure: retry once with the validator errors, then fall back.
- Offline / failure: `proceduralLevel(seed)`, where seed = today's date (`YYYYMMDD`). Built from hand-made "chunks" (8–10 small authored segments stitched together), so it's always beatable.
- `registerLevel(level)` then `scene.start(SCENES.GAME, { levelId })`. The card shows `AI-generated` or `Procedural (offline)`.
- Cache the last good AI level so it starts instantly next time.

### 10.4 AI rules checklist (judges test these)
- [ ] Gateway off → game boots, all levels completable, ORACLE uses fallback lines, Daily Cipher gives a procedural level.
- [ ] Gateway slow (25 s) → nothing waits; fallback already shown.
- [ ] Model returns garbage → rejected by guard, fallback kept, **no console error** (`console.warn` at most, ideally nothing).
- [ ] Player restarts mid-request → no crash (active checks).
- [ ] No key in git; `.env.local` ignored; no real key in `VITE_*` on a deployed host.
- [ ] Discoverable in < 10 s (badge + Oracle near the spawn + Daily Cipher card).
- [ ] One sentence for README/video: *"The model decides ORACLE's words and the Daily Cipher layout; the game guarantees validity, beatability, and a full offline experience."*

---

## 11. Level Design Bible

- **Teach → Test → Twist → Payoff:** introduce a mechanic with no danger, then with mild danger, then combine it with another, then reward the player (shards/coins/view).
- **Length:** 1–3 minutes for a first-time player. Checkpoint before every hard section and at least one per level from 2-2 on.
- **Readability:** no blind jumps (the camera must show the landing). Telegraph every hazard ≥ 300 ms before it hurts. Mark the first instance of each mechanic with an ORACLE line or a sign.
- **Fairness:** every jump must be possible with default `TUNING`. Max safe gap ≈ 4 tiles flat run-jump, max height ≈ 3 tiles (`jumpVelocity 650`, `gravity 1900` → ~111 px ≈ 3.4 tiles). **Verify every jump in play.**
- **Secrets:** ≥ 1 per level (hidden shard behind a phase wall, coin room up top). Count them on the result screen.
- **Map format:** rectangular rows (validator), legend chars documented in the JSON `_readme`. Keep `playerStart` on an empty tile above solid ground.
- **Pacing across World 2:** difficulty 2 → 4 → 6 → 7 (of 10). Never two hard levels in a row without a breather section.
- After **every** JSON edit: `npm run validate`, then play the level once start-to-finish.

---

## 12. Juice, Audio & UI Spec

### 12.1 Audio (P0) — procedural, zero files, zero licensing risk
- New `src/systems/Sfx.ts`: a tiny WebAudio synth (oscillator + gain envelope) using `this.sound.context` when it's a `WebAudioSoundManager`, otherwise no-op. **Every call is wrapped so it can never throw.**
- Sounds: jump (square blip up), land (soft thud), coin (two-note ding), shard (rising arpeggio, pitch climbs per shard), stomp (noise burst), hurt (down sweep), shift (quick "zip" up for decoded, down for encrypted), denied (buzz), gate open (chord), checkpoint (chime), level clear (short fanfare).
- Music (P1): a short procedural chiptune loop (4-bar bass + arpeggio) started on the first key press (autoplay policy). Volume lower on pause.
- `M` toggles mute, persisted in localStorage (try/catch). Shown in the pause menu and README.
- Trigger sounds from **event-bus listeners** where possible (decoupled, matches the starter's architecture).

### 12.2 Juice (P0/P1)
- Squash & stretch on jump/land (scale tween on the sprite, not the body).
- Hitstop 60 ms on stomp (`physics.world.pause` + `time.delayedCall`, or `timeScale`), camera shake on hurt (already partly there).
- Particles: snowfall layer (background), shard sparkle trail, phase-shift ripple, gate decode burst, dust on landing.
- Screen flash on checkpoint. Brief chromatic/glitch flicker on Glitch Crawler blink.
- **Reduce-motion option** (disables shake/flash) in pause → accessibility points.

### 12.3 HUD (P0)
- Left: coins + score. Center: level name + **phase indicator**. Right: lives (hearts) + pause.
- Shard counter `◆ 2/3` with a pop scale-tween on change. Gate progress mirrors it.
- Toasts for "SAVED", "GATE OPEN", "SHIFT BLOCKED".
- Timer (P1), AI badge (AI track).
- Touch controls must include the new Shift button (mobile judges).

---

## 13. 5-Hour Timeline + Cut List

| Clock | Phase | Deliverable / exit criteria |
| :--- | :--- | :--- |
| **0:00–0:20** | Setup | Fork (keep `Decodify` in the repo name), clone, `npm install`, `npm run dev`, `npm run check` PASS on the untouched starter. Create `progress.md`, `deploy.md`. Play 1-1 and 1-2 |
| **0:20–0:45** | Quick wins | Confirm & fix B2, B5, B6, B9. Rebrand title/subtitle/footer, `index.html` title, `frost` theme. Commit |
| **0:45–1:45** | Core mechanic | **Cipher Shift** + tests, Shard + Gate, HUD shard/phase. Level **2-1** playable. Commit |
| **1:45–2:30** | Content | Checkpoint, Glitch Crawler, Level Select redesign (B1), Level **2-2**. Commit |
| **2:30–3:15** | Audio + juice | `Sfx.ts`, mute, squash/stretch, particles, Level **2-3**. **All P0 complete**, full playthrough, check PASS |
| **3:15–3:55** | AI + P1 | ORACLE + fallback + AI badge, Firewall, result-screen stats/rank, story intro. Offline test |
| **3:55–4:15** | Buffer / P2 | 2-4, Daily Cipher (procedural first, AI second), music — **only if everything else is green** |
| **4:15** | 🧊 **FEATURE FREEZE** | Official advice: freeze 45 min early. Bug fixes only after this |
| **4:15–4:35** | Docs | README (R6), `deploy.md`, `progress.md` final status, `npm run format`, check PASS, deploy |
| **4:35–4:55** | Video | Record 3–5 min (Section 19), upload, verify the link opens in incognito |
| **4:55–5:00** | Submit | Final push, verify GitHub shows the latest commit, submit form |

**Cut list (when behind schedule, cut in this order, top first):** Boss → Daily Cipher AI part (keep procedural) → Data Stream → 2-4 → music → story intro → Packet Drone → Firewall (replace with spikes) → ice tiles. **Never cut:** Cipher Shift, Shard+Gate, checkpoint, 2-1/2-2/2-3, SFX, Level Select fix, README, video.

---

## 14. Agent Operating Procedure (DeepSeek must follow)

**Session start (every new chat/session):**
1. Read `requirement.md` (this file) fully, then `progress.md` (Current Status + last 5 entries + Known Issues).
2. Run `git status` and `npm run check`. If check fails, **fixing it is the first task**.
3. State the next task from `progress.md → Current Status → Next task` and its priority.

**Task loop (repeat):**
1. **Plan:** list the files to read and files to change (≤ ~5 files per task). If a task needs more, split it.
2. **Read** every file you'll modify, fully. Check existing patterns (`Walker`, `Coin`, `Spring`, `registerEntity`) and copy their style.
3. **Implement** the smallest working version. TypeScript strict, `@/` import alias, no `any`.
4. **Verify:** `npm run validate` (if JSON changed) → `npm run typecheck` → `npm test` → play the affected level in `npm run dev` (death, `R` restart, pause, complete) → console has no errors.
5. **Log** the entry in `progress.md` (Section 15) and update Current Status.
6. **Commit** with a conventional message (Section 18).

**When stuck (2 failed attempts at the same error):** stop, revert to the last commit (`git checkout -- <file>` / `git stash`), log it under Known Issues with the exact error, and pick the next task or a simpler approach. Never leave `main` broken.

**Never:**
- Invent Phaser APIs. If unsure, check `node_modules/phaser/types/phaser.d.ts` (v3.90) or use the patterns already in the repo.
- Change files outside the task's scope "while you're there" (log it as a separate task instead).
- Mark a task done without actually running the game.
- Write to `progress.md` anything you didn't actually do or verify.

---

## 15. `progress.md` Rules (Mandatory)

`progress.md` (repo root) is the project's memory. A fresh agent must be able to continue the work from it alone.

1. Create it at minute 0 with the template below.
2. **Append** one entry per completed task, immediately after verifying it. Never rewrite or delete old entries. Only the top blocks (Current Status, Requirement Tracker, Known Issues) are edited in place.
3. List exact files created/modified/deleted.
4. Record `npm run check` (or at least typecheck + test) result for that change, honestly.
5. Broken/unfinished things go to **Known Issues**, never hidden.
6. Plan changes (cut features, theme change, new dependency) go to **Decisions** with a reason.
7. Every external asset goes to **Asset Credits** immediately (author, license, link).
8. Failed attempts that were reverted are logged too (type `revert`), so nobody repeats them.
9. Times use local clock `HH:MM` (Asia/Dhaka) plus elapsed hackathon time `T+1:20`.

### Template

```markdown
# Decodify — Progress Log

## Current Status
- Hackathon clock: T+0:00 (started HH:MM) · Feature freeze at T+4:15
- Phase: Setup
- Last `npm run check`: PASS/FAIL @ HH:MM
- Next task: ...
- Blockers: none

## Requirement Tracker
| R1 Name | R2 Playable | R3 Levels | R4 Mechanic | R5 Polish | R6 README | R7 Check+Video | AI |
| ✅ | ⬜ | ⬜ 0/3 | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |

## Feature Tracker
| Pri | Feature | Status (todo/doing/done/cut) | Entry # |
| P0 | Cipher Shift | todo | |

## Known Issues
- [ ] B2 coin farming on death — GameScene.ts — high

## Decisions
- T+0:05 — Theme "Frozen Cipher" — fits Decode December + decoding identity

## Asset Credits
- Procedural art/audio — our team — original

## Log

### [#001] HH:MM (T+0:10) — Short title
- **Type:** feature | level | bugfix | polish | ai | test | refactor | docs | revert | deploy
- **Priority:** P0 / P1 / P2 · **Req/Score:** R4, Creativity
- **What:** 1–2 sentences
- **Files:** `src/entities/CipherGate.ts` (new), `src/content/index.ts` (mod)
- **How to test:** Play 2-1 → collect 3 shards → gate opens with sound
- **Verified:** typecheck ✅ test ✅ played ✅ console clean ✅ · `npm run check` PASS
- **Commit:** `feat: add cipher gate` (hash)
- **Notes / follow-ups:** ...
```

---

## 16. `deploy.md` Rules

All build/hosting knowledge lives in `deploy.md` (repo root). It must contain:

1. **Prerequisites:** Node ≥ 22.12 (`node -v`), npm. Windows PowerShell → use `npm.cmd`.
2. **Local dev:** `npm install` → `npm run dev` → open the printed URL (port 5173).
3. **Production build:** `npm run build` → `dist/` → `npm run preview` to test.
4. **Pre-deploy gate:** `npm run check` exit 0 + one full playthrough of the **preview** build (not just dev).
5. **Hosting** (`vite.config.ts` already has `base: './'`):
   - **Vercel (recommended):** Import repo → Framework *Vite* → Build `npm run build` → Output `dist` → Node 22.
   - **Netlify:** Build `npm run build`, publish `dist`, env `NODE_VERSION=22`.
   - **GitHub Pages:** Actions workflow (`actions/setup-node@v4` node 22 → `npm ci` → `npm run build` → `actions/upload-pages-artifact` path `dist` → `actions/deploy-pages`).
6. **AI on deploy:** the deployed build has **no** `/llm` proxy, so it runs in offline mode (ORACLE fallback, procedural Daily Cipher). State this clearly. Optional: a serverless proxy that holds the key server-side. **Never** a real key in `VITE_*`.
7. **AI in local dev:** run FreeLLMAPI (or any OpenAI-compatible `/v1`) on `:3001`, `cp .env.example .env.local`, fill it in, restart dev, verify with `await fetch('/llm/v1/models').then(r => r.status)` in the console.
8. **Live URL + deployed commit hash + date.**
9. **Troubleshooting:** blank page (check console, `base`), 404 assets, wrong Node version, AI badge shows offline in production (expected).
10. **Deploy log table:** time · commit · URL · result. Each deploy also gets a `deploy` entry in `progress.md`.

---

## 17. README.md Update (R6)

Keep the first heading containing Decodify. Put **our** content at the top; keep the starter docs below under "Starter Kit Reference".

```markdown
# Decodify — The Frozen Cipher

> Shift reality. Decode the Archive.  [Live demo](URL) · [Demo video](URL)

## Judge Quickstart (60 seconds)
- `npm install && npm run dev` → Enter → press **U** on Level Select to unlock everything
- Best showcase: **2-2 Bit-Flip Halls** (Cipher Shift) and **★ Daily Cipher**
- AI: works offline by default (badge shows "AI OFFLINE · local mode"); see "AI Features" to enable

## What We Built
### Story & Theme
### New Levels (table: id · name · teaches · secrets)
### Original Mechanics & Entities (table: name · what it does · file)
### Controls (full table incl. new keys: Shift/X phase shift, M mute, H hint, T timer)
### Polish (audio, juice, HUD, UI, bug fixes B1–B10 with one line each)
### AI Features (what the model decides · what the game guarantees · how to enable · **exact offline behaviour**)
### Technical Notes (architecture, new systems, tests added, `npm run check` passing)
### Asset Credits (every asset: name · author · license · link; "all art and audio procedurally generated by the team" if true)
### Team

## Starter Kit Reference
(original starter README content)
```

---

## 18. Code Quality & Testing Rules (25%)

- TypeScript strict; no `any`, no `@ts-ignore`, no non-null `!` on things that can really be null.
- Follow the starter's structure and comment style (short JSDoc on every new class explaining *what* and *why*).
- Data-driven: tunables in `src/config/` or level JSON with sane defaults (`Number(spec.speed ?? 80)` pattern).
- Pure logic separated from Phaser for testability (`src/systems/*` logic, `src/ai/*` helpers).
- **New unit tests (minimum target 8):** phase system (toggle/cooldown/refusal), shard counter & gate requirement, checkpoint state, save v1→v2 migration, `sanitizeLines`, `fallbackLines`, `proceduralLevel(seed)` (deterministic + passes `validateLevel`), AI level guard rejects bad input, Firewall timing function.
- Keep `tests/e2e/smoke.spec.ts` passing (`npx playwright install chromium` once, `npm run test:e2e`). Update it only if a flow genuinely changed (e.g. a new story scene). Never delete assertions.
- Zero console errors **and** warnings in a full playthrough (the registry warns on unknown types, so fix those).
- Commits: small, conventional: `feat:`, `fix:`, `level:`, `polish:`, `ai:`, `test:`, `docs:`, `chore:`. Example: `feat(entity): add CipherGate with shard requirement`.
- Before the final commit: `npm run format`, `npm run check`.

---

## 19. Demo Video Script (target 4:00–4:45, max 5:00)

| Time | Show | Say (key line) |
| :--- | :--- | :--- |
| 0:00–0:15 | Title screen, snowfall, logo glitch | "Decodify — The Frozen Cipher: shift reality to decode a frozen archive." |
| 0:15–2:00 | Play 2-1 → 2-2 → 2-3 highlights: Cipher Shift, shards → gate, Glitch Crawler blink, checkpoint, firewall, secrets, result rank | Name each original mechanic as it appears |
| 2:00–3:15 | Code: `PhaseSystem.ts` + its test, an entity + `registerEntity`, a level JSON, `LevelManager` phase groups, terminal running `npm run check` → PASS | "Everything is data-driven and tested." |
| 3:15–4:15 | AI: badge online, ORACLE reacting to deaths, Daily Cipher generated → **stop the gateway** → reload → badge offline, ORACLE fallback, procedural Daily Cipher still playable | "The model decides words and layouts; the game guarantees validity and a full offline game." |
| 4:15–4:45 | Recap list + "Press U on Level Select" + secrets hint | What makes us distinct |

Rules: 1080p, readable font size (zoom the editor), clear voiceover or captions, no dead air, game audio audible but below the voice. Upload as YouTube unlisted / Drive "anyone with link", **test in incognito**.

---

## 20. Definition of Done (per task)

- [ ] Works when actually played in the browser (including death, `R` restart, pause/resume, level complete).
- [ ] No console errors/warnings.
- [ ] `npm run typecheck` + `npm test` pass (and `npm run validate` if JSON changed). `npm run check` at milestones.
- [ ] Works on touch controls if it adds an input.
- [ ] Works with the AI gateway off (if AI-related).
- [ ] `progress.md` entry written and Current Status updated.
- [ ] Committed.

---

## 21. Final Submission Checklist (T+4:15 onwards)

- [ ] `DECODIFY` in `BootScene.ts` title; `Decodify` in `index.html` `<title>`, README first heading, `package.json` name.
- [ ] `npm run check` (Windows: `npm.cmd run check`) exits **0** on a **fresh clone** (`git clone <fork> tmp && cd tmp && npm ci && npm run check`).
- [ ] Full playthrough 1-1 → final level in a fresh incognito tab: jumps, shifts, checkpoints, `R`, pause, mute, result screens.
- [ ] `U` on Level Select unlocks **every** level, including World 2 (and the layout shows them all).
- [ ] Clear `localStorage` → game still boots with default progress.
- [ ] Gateway stopped / no `.env.local` → boots, plays, finishes; badge shows offline.
- [ ] `git ls-files | grep -E "\.env\.local|node_modules|dist/"` returns nothing; no keys in `src/`.
- [ ] No `console.log`, no `debug: true`, tuning values copied to `physics.ts`.
- [ ] README complete (Section 17), with working video + live links.
- [ ] `progress.md` Current Status = "Submitted"; `deploy.md` has the live URL.
- [ ] Video 2–5 min, link works logged-out.
- [ ] Latest commit visible on GitHub before the deadline; submission form sent.

---

## 22. Copy-Paste Prompts for the AI Agent

**Session start**
```
Read requirement.md fully, then progress.md. Run git status and npm run check and report the results.
Then tell me the next task from progress.md, which files you will read and change, and your plan in ≤ 6 bullets.
Do not write code until I say go.
```

**Implement a task**
```
Implement task: <TASK NAME> (priority <P0/P1/P2>) exactly as specified in requirement.md section <N>.
First read every file you will modify. Follow existing patterns (Walker/Coin/registerEntity).
Keep the change small. Add unit tests for pure logic. Then run typecheck + test (+ validate if JSON changed),
tell me how to test it in the browser, and append a progress.md entry using the template in section 15.
```

**Bug fix**
```
Bug: <describe exactly + steps to reproduce + console error>.
Find the root cause first and explain it in 2 sentences, then apply the minimal fix.
Do not refactor unrelated code. Log it in progress.md (type bugfix) and update Known Issues.
```

**Level design**
```
Create level <ID> "<NAME>" per requirement.md sections 9.3 and 11. Copy src/levels/world1/_template.json,
keep rows rectangular, keep jumps within ≤4 tiles gap / ≤3 tiles height, add ≥1 checkpoint and ≥1 secret,
register it in src/levels/worlds.ts under World 2, run npm run validate, and describe the intended route.
```

**Pre-submission audit**
```
Run the Final Submission Checklist in requirement.md section 21 item by item. Report PASS/FAIL per item with evidence.
Fix only FAIL items, one at a time, logging each in progress.md.
```
