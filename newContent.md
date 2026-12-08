# Decodify — newContent.md: DUO MODE "Chained Archive" (v2)

> **AI agent (DeepSeek): read `requirement.md`, then `progress.md`, then THIS file. Every session.**
> This file ADDS a feature. It does not replace `requirement.md`. If they conflict, `requirement.md` wins on rules (naming, `U` shortcut, offline-safe, no keys), and this file wins on Duo Mode design.
> Work in the smallest possible steps. One task (D1, D2, ...) per session. Max ~3 files per task. Test, log in `progress.md`, then continue.

---

## 0. Prime Directives for Duo Mode

1. **Solo mode must stay exactly as it is.** Every existing test (55 unit + 4 E2E) must still pass. Never change solo behaviour to make Duo easier.
2. The game stays named **Decodify**. `U` on Level Select must still unlock every level, including the new World 3.
3. Duo must work **offline, no AI, no internet**. AI is only an optional bonus (ORACLE wording) and never blocks anything.
4. No new npm dependencies. The chain visual uses plain **HTML + CSS** (a DOM overlay), the rest uses Phaser + existing systems.
5. All new logic that can be pure (chain math, math puzzles, cannon ballistics, boss state machine, shared-fate rule) goes in **Phaser-free files with unit tests**.
6. No `any`, no `@ts-ignore`, no `console.log`, no API keys.
7. A git repo **now exists** (see `git log`). Before each task, commit the green state; after each passing task, commit again with `Feat: D<n> <name>`. If a task fails twice, `git restore .` back to the last green commit and log it as a `revert` entry. (If git is unavailable, zip `src tests` to `../Decodify_backup_<taskId>` first.)
8. Time warning: feature freeze (T+4:15) is close or past. Duo Mode is big. Follow the **Cut List (section 12)** and build in the priority order. Never leave the game broken.

---

## 1. Feature Summary (what the user asked for)

| # | Feature | Priority |
|---|---------|----------|
| 1 | **Mode select screen**: Solo or Duo, then (Duo) difficulty Easy / Normal / Hard | P0 |
| 2 | **Two players**: P1 = Arrow keys, P2 = W A S D | P0 |
| 3 | **Chain** linking both players, drawn with HTML/CSS, with real tether physics | P0 |
| 4 | **Shared fate**: if either player dies or falls, both die (game over / life lost for the team) | P0 |
| 5 | **Math puzzle gates** ("saw-chain wall"): solve the puzzle to open the wall. Difficulty depends on the chosen level | P0 |
| 6 | **Cannon sections**: both get loaded in a cannon, set angle + power, launch over a river or fire pit | P1 |
| 7 | **Boss fights** at the end of each Duo level, with power-ups collected before the fight | P1 |
| 8 | New **World 3 "The Chained Archive"** with 4 levels built for Duo | P0 (3-1, 3-2), P1 (3-3, 3-4) |

---

## 2. Story / Identity (keep the theme)

BYTE found a twin: **BIT**. In the deepest vaults the Archive's security chains two decoders together ("a linked pair cannot be corrupted alone"). They must cooperate to decode the Core.
- BYTE = ice blue body (existing). BIT = **amber/gold body, magenta visor** (new procedural texture `hero-bit` in `src/core/textures.ts`).
- Chain colour: cipher green `#7ef2d0` with a faint glow. Saw wall: ice-white blades with magenta core.
- Keep ORACLE lines short (≤ 12 words). Add Duo fallback lines in `src/ai/oracle.ts` (e.g. "Two minds, one chain. Do not let go.").

---

## 3. Controls (Duo)

| Action | Player 1 (Arrows) | Player 2 (WASD) |
|---|---|---|
| Move | Left / Right | A / D |
| Jump | Up | W |
| Cipher Shift (team action) | `/` or `Enter` | `Q` |
| Cannon: aim angle | Up / Down | (not used) |
| Cannon: set power | (not used) | W / S |
| Cannon: fire | `Space` or `Enter` (either player) | `Space` |
| Reel in chain (shorten rope while grounded) | Down | S |

Shared keys unchanged: `Esc/P` pause, `R` restart from checkpoint, `H` hint, `M` mute, `~` tuning panel.
Rules:
- In **Duo mode only**, `W`, `A`, `D` are removed from P1 and Space/Z are not jump keys. P1 is arrows only. P2 is WASD only.
- In **Solo mode** the existing bindings stay (A/D/W/Space/Z/arrows all work).
- Touch controls: Duo is **keyboard only** (show "Duo needs a keyboard" on the mode screen when `matchMedia('(pointer: coarse)')` is true and let Solo be the default).
- Remember: the starter `InputManager` must NOT call `preventDefault()` on arrows (bug B11 was fixed that way). Do not re-add it.

---

## 4. Architecture & File Map

New files (PascalCase classes, one per file, `@/` alias):

```
src/types.ts                         (mod) GameMode, Difficulty, LevelSpec additions, new events
src/config/duo.ts                    (new) all tunables (chain length, spring, puzzle timers, cannon limits, boss HP)
src/systems/GameMode.ts              (new) singleton: mode 'solo'|'duo', difficulty, persisted in save
src/systems/SharedFate.ts            (new, PURE) shouldTeamDie(state) rule
src/systems/ChainPhysics.ts          (new, PURE) tether math: stretch, spring velocities, snap check
src/systems/MathPuzzle.ts            (new, PURE) generateMathPuzzle(difficulty, seed) -> puzzle
src/systems/Cannon.ts                (new, PURE) ballistic path + landing check
src/systems/BossLogic.ts             (new, PURE) HP, phases, attack timer state machine
src/scenes/ModeSelectScene.ts        (new) Solo / Duo + difficulty
src/scenes/MathPuzzleScene.ts        (new) overlay scene (pauses GameScene) for the puzzle UI
src/ui/ChainOverlay.ts               (new) HTML/CSS chain, a DOM layer above the canvas
src/entities/Player2.ts              (new) second player (subclass/clone of Player with WASD)
src/entities/MathGate.ts             (new) type id `gate.math`
src/entities/CannonPad.ts            (new) type id `launcher.cannon`
src/entities/PowerUp.ts              (new) type id `item.power`
src/entities/enemies/Boss.ts         (new) type id `boss.corrupter` (config-driven, several variants)
src/levels/world3/3-1.json ... 3-4.json   (new)
tests/unit/{sharedFate,chainPhysics,mathPuzzle,cannon,bossLogic}.test.ts   (new)
tests/e2e/duo.spec.ts                (new)
```
Files to modify (read fully first): `src/main.ts`, `src/config/game.ts` (SCENES), `src/scenes/BootScene.ts` (Title -> ModeSelect), `src/scenes/GameScene.ts`, `src/systems/InputManager.ts`, `src/systems/LevelManager.ts`, `src/systems/GameState.ts`, `src/systems/SaveManager.ts` (version 3 + migrate), `src/scenes/HudScene.ts`, `src/scenes/LevelSelectScene.ts`, `src/levels/worlds.ts`, `src/content/index.ts`, `src/core/textures.ts`, `src/utils/validateLevel.ts` (if new fields need checks), `README.md`, `progress.md`.

New entity type ids (dotted lowercase): `gate.math`, `launcher.cannon`, `item.power`, `boss.corrupter`, `hazard.sawwall` (visual part of `gate.math`).
New events in `GameEvents`: `mode:changed`, `team:died`, `chain:stretch`, `puzzle:solved`, `puzzle:failed`, `cannon:fired`, `power:gained`, `boss:hit`, `boss:defeated`.

---

## 5. Task D1 — Mode Select + Game Mode state (P0)

**Goal:** after the title screen, show a screen with two big buttons: **SOLO** and **DUO**. After choosing DUO, show three difficulty buttons: **Easy / Normal / Hard** with one-line explanations. Then go to Level Select.

Details:
- `GameMode.ts`: `{ mode: 'solo' | 'duo', difficulty: 'easy' | 'normal' | 'hard' }`, getters/setters, `reset()`. Persist `lastMode` and `difficulty` via `SaveManager` (try/catch). Default = solo/normal.
- `ModeSelectScene.ts`: keyboard (Left/Right/Enter, `1` = Solo, `2` = Duo; Esc back to title), plus mouse clicks. Show a mini preview line: "DUO: Arrows + WASD, chained together".
- `BootScene.ts`: title -> `SCENES.MODE_SELECT` instead of Level Select. Keep the string `DECODIFY` exactly.
- Level Select: a small label at the top shows `MODE: SOLO` or `MODE: DUO · HARD`. Press `Tab` to go back to Mode Select.
- **Save v3:** add `mode` + `difficulty`; `migrate()` must accept v1 and v2; update `tests/unit/saveManager.test.ts` (add v2→v3 test, keep old tests).

**Done when:** solo flow is identical to before, Duo choice is remembered after reload, unit tests pass.

---

## 6. Task D2 — Second player + input split (P0)

- `InputManager.ts`: add a second key set. API sketch: `input.p1()` / `input.p2()` each returning `{ left, right, jumpPressed, jumpHeld, shiftPressed, down, up }`. In solo mode `p1()` returns the old merged bindings.
- `Player2.ts`: reuse the existing `Player` class (subclass or constructor option `{ controls: 'p2', texture: 'hero-bit' }`). Keep coyote time, jump buffer, variable jump.
- `GameScene.ts`: when `GameMode.mode === 'duo'`, create Player 2 at `playerStart2` (JSON optional, default = `playerStart.x + 1 tile`, same y). Add colliders for P2 with everything P1 collides with (tiles, phase groups, gates, springs, platforms, enemies, hazards, coins, shards, goal).
- **Camera:** follow the midpoint between the players (`camera.startFollow` on an invisible follow-target sprite updated each frame to the midpoint). Zoom out slightly if distance > 8 tiles (max 25% zoom change).
- **Goal rule:** the level completes only when **both** players overlap the goal (or P2 touches it within 2 s of P1). Show "WAITING FOR PARTNER" toast.
- **Cipher Shift** is a team action: either player can trigger it; the safety rule (`canShift`) must check **both** players' rects.
- Shards, coins, and score are shared by the team.

**Done when:** you can run, jump, collect and finish 1-1 with two people on one keyboard, and solo is unchanged.

---

## 7. Task D3 — The Chain (P0) — HTML/CSS visual + physics

### 7.1 Physics (pure logic in `ChainPhysics.ts`)

Constants in `src/config/duo.ts`:
```
chain.restLength   = 160   // px (5 tiles), no force below this
chain.maxLength    = 288   // px (9 tiles), above this the chain is fully taut
chain.stiffness    = 8     // pull strength per px of stretch (tune in play)
chain.damping      = 0.85  // velocity damping along the chain axis
chain.snapLength   = 420   // beyond this = "chain snapped" -> team dies (safety net)
```
Pure functions (no Phaser import):
- `stretch(a, b, restLength): number` -> `max(0, dist - restLength)`.
- `pullVelocities(a, b, va, vb, params, dt)` -> new `{ va, vb }` where both bodies get pulled toward each other along the chain axis proportional to stretch (equal and opposite). The grounded/anchored player resists naturally because gravity + floor collision still apply to them; the player in the air is dragged back toward the partner.
- `isSnapped(a, b, snapLength): boolean`.
- Gravity effect that the user wants: if one player falls off a ledge, the chain goes taut and **pulls the other player toward the edge**. If the partner cannot hold (not standing on ground), both fall together. Do not add magic: use only the stretch spring plus normal Arcade gravity.
- In `GameScene.update()` call `pullVelocities` once per frame and apply with `body.setVelocity`. Cap pull speed (e.g. 600 px/s) to avoid jitter. Never run the chain inside a physics callback.

### 7.2 Visual (HTML + CSS, `src/ui/ChainOverlay.ts`)

- Create a `<div id="chain-layer">` appended inside the game's parent element (the one that holds the Phaser canvas). Style: `position:absolute; inset:0; pointer-events:none; overflow:hidden; z-index:5`. It must be removed on scene `shutdown` (no leaks, no duplicate layers after `R`).
- Draw the chain as N small link `<div class="chain-link">` elements (about 14 to 20 links, reused, never recreated every frame). CSS:
```css
.chain-link{position:absolute;width:12px;height:6px;border:2px solid #7ef2d0;border-radius:4px;
  box-shadow:0 0 6px #7ef2d0;background:#0b1426;transform-origin:50% 50%;will-change:transform}
.chain-link:nth-child(odd){width:6px;height:12px}  /* alternating link orientation */
```
- Each frame: convert both players' world positions to screen px with `camera.worldView` and the canvas scale factor (`game.scale.displaySize / game.scale.gameSize`, plus the canvas offset from `getBoundingClientRect()`). Place links along a **quadratic Bezier** from P1 to P2 whose control point sags downward by `sag = clamp((restLength - dist) * 0.6, 0, 60)` px when slack, and is straight when taut. Rotate each link with `transform: translate(x,y) rotate(angle)`.
- Colour shifts to amber then magenta as stretch approaches `snapLength` (set a CSS class `.taut` / `.danger`).
- Respect the existing "reduce motion" idea: no chain wobble animation when reduced motion is on.
- **Fallback:** if the DOM layer cannot be created for any reason (try/catch), draw the chain with a Phaser `Graphics` line so the game never breaks.
- E2E must still work: the overlay must not block clicks (`pointer-events:none`).

### 7.3 Tests (`tests/unit/chainPhysics.test.ts`)
- no force when dist <= restLength; force is symmetric; stretch grows monotonic; `isSnapped` boundary; pull is capped.

---

## 8. Task D4 — Shared Fate (P0)

`SharedFate.ts` (pure):
```ts
export interface TeamState { p1Alive: boolean; p2Alive: boolean; p1Y: number; p2Y: number; killY: number; chainSnapped: boolean }
export function shouldTeamDie(s: TeamState): { dead: boolean; cause: 'p1' | 'p2' | 'fall' | 'snap' | null }
```
Rules:
- If either player is hit by an enemy, spike, firewall, saw, boss attack or touches water/fire: **both** die. Use the existing unified `die()` path (life lost + respawn at checkpoint, or game over at 0 lives). Duo has a **shared life pool** (use the existing 3 lives, `GameState`).
- If either player's y > `killY` (below the world / lower ground pit): both die. Because of the chain, the falling player usually drags the other one down first; the rule is the safety net.
- `chainSnapped` -> both die, toast "CHAIN SNAPPED".
- On team death: freeze both players (reuse `dying` flag), play the hurt SFX once, camera shake, then respawn **both** at the checkpoint (P2 offset +1 tile). Must not double-trigger (guard flag).
- Stomping an enemy still works for either player and bounces only the stomper.
- The anti-farm snapshot (B2) must also restore team coins/score on death.

Unit tests: each cause, no death when both fine, snap threshold, no double count.

---

## 9. Task D5 — Math Puzzle Gate (P0)

### 9.1 Entity `gate.math` ("saw-chain wall")
- A vertical wall of rotating saw blades drawn procedurally (new texture `saw-wall` in `textures.ts`, 1 tile wide, N tiles tall from JSON `"height": 4`). It is solid AND deadly to touch (team dies) while closed.
- When any player stands within 2 tiles in front of it, a prompt shows "PRESS E TO DECODE" (P1 `Enter`, P2 `E`). This opens `MathPuzzleScene` as an overlay; `GameScene` physics pause while it is open.
- Solve -> saws stop, retract with a tween, wall `body.enable = false`, gate SFX, event `puzzle:solved`. Wrong answer -> blades flash magenta, **2 s lockout** (3 s on Hard), event `puzzle:failed`, no instant death (fair). Player can walk away and come back (puzzle regenerates with a new seed).
- Gates are restart-safe: if the level restarts or the checkpoint was passed after solving, the gate stays open (store solved gate ids in `GameState` for the attempt; clear on level change).
- JSON: `{ "type": "gate.math", "x": 30, "y": 8, "height": 4, "topic": "mix" }` where `topic` is `add | mul | mix | equation`.

### 9.2 Pure generator `MathPuzzle.ts`
```ts
export type Difficulty = 'easy' | 'normal' | 'hard'
export interface MathPuzzle { question: string; answer: number; choices: number[]; timeLimitSec: number | null }
export function generateMathPuzzle(difficulty: Difficulty, seed: number, topic?: string): MathPuzzle
```
Rules (deterministic with seed, use a tiny seeded PRNG, e.g. mulberry32):
| Difficulty | Content | Time limit | Choices |
|---|---|---|---|
| easy | `a + b` or `a - b`, numbers 1–20 | none | 4 buttons |
| normal | `a x b` (2–12), or `a + b - c`, or simple missing number `? + 7 = 15` | 30 s | 4 buttons |
| hard | `(a + b) x c`, or `a x b - c`, or one-step equation `3x + 5 = 20`, numbers up to 50 | 20 s | type the answer |
- The answer is always an integer (no negatives on easy). Wrong choices are plausible (answer ± 1..3, swapped digits), unique, never equal to the answer.
- Time limit expiry = counts as a wrong answer (lockout), not death.
- Optional, online only: ORACLE can add a one-line themed intro ("Decode the saw-lock: ..."). The math itself is ALWAYS generated locally, never by the model.

### 9.3 UI `MathPuzzleScene.ts`
- Dark panel, big question, 4 buttons (keys 1–4 or click) or a number input on Hard (digits, Backspace, Enter). Timer bar when `timeLimitSec` is set. `Esc` closes the puzzle without penalty.
- Must work without a mouse (keyboard only), because both players share one keyboard.

Unit tests: determinism per seed, answer is always inside `choices` for easy/normal, no duplicate choices, answer is an integer, difficulty ranges respected (e.g. easy numbers ≤ 20).

---

## 10. Task D6 — Cannon sections (P1)

### 10.1 Pure ballistics `Cannon.ts`
```ts
export interface Shot { angleDeg: number; power: number }   // angle 20..80, power 1..10
export function launchVelocity(shot: Shot, maxSpeed: number): { vx: number; vy: number }
export function samplePath(x0: number, y0: number, v: {vx:number;vy:number}, gravity: number, dt: number, steps: number): {x:number;y:number}[]
export function landsInZone(path: {x:number;y:number}[], zone: {x1:number;x2:number;y:number}): boolean
```
Use the same `gravity` value as the player physics (`TUNING.gravity`, 1900) so the preview matches reality.

### 10.2 Entity `launcher.cannon`
- A cannon sprite (new procedural texture `cannon`). JSON: `{ "type": "launcher.cannon", "x": 12, "y": 10, "landX1": 40, "landX2": 46, "landY": 10, "hazard": "water" | "fire" }`.
- When **both** players are within 3 tiles of the cannon, show "ENTER CANNON: press Down (P1) / S (P2)". Both must press (within 2 s) -> both are hidden inside the barrel and the aim UI starts (also locks the chain visually: short chain).
- **Aiming UI (co-op):** P1 (Up/Down arrows) changes the **angle**, P2 (W/S) changes the **power**. A dotted trajectory preview (Phaser Graphics dots from `samplePath`) is shown on **Easy**, shortened on **Normal**, and hidden on **Hard**. `Space` fires (either player).
- On fire: both bodies get the launch velocity (P2 offset by the chain length direction), event `cannon:fired`, "BOOM" SFX (noise burst), camera shake, brief hitstop. The camera follows the pair.
- Landing: the target zone is a safe platform. Landing short = falling into **water** (extinguish SFX) or **fire** (burn) = both die (shared fate) and respawn at the cannon checkpoint (a `checkpoint.terminal` must sit right before every cannon).
- The cannon is reusable after a failed attempt (reset the barrel).
- Cipher Shift can still be used mid-air (a phase platform can be the landing zone on Hard).

Unit tests: `launchVelocity` at 45° symmetric components; higher power -> longer range; `landsInZone` true/false cases; path length equals `steps`.

---

## 11. Task D7 — Boss fights + power-ups (P1)

### 11.1 Power-ups (`item.power`, collected before the boss)
JSON: `{ "type": "item.power", "x": 20, "y": 9, "power": "shield" | "overclock" | "whip" }`
| Power | Effect (lasts for the level, resets on level change) |
|---|---|
| `shield` | Absorbs **one** team-killing hit, then breaks (shatter SFX) |
| `overclock` | +15% move speed and 1 extra air jump for both players |
| `whip` | **Chain Whip**: when the players pass each other fast (relative speed > threshold) the chain damages bosses and kills small enemies it touches |
Show active powers as small icons in the HUD. Power-ups are placed in the last third of each level before the boss door. Event `power:gained`.

### 11.2 Pure logic `BossLogic.ts`
```ts
export interface BossState { hp: number; maxHp: number; phase: 1 | 2 | 3; attackTimer: number; invulnerable: boolean }
export function damage(state: BossState, amount: number): BossState
export function nextAttack(state: BossState, seed: number): 'slam' | 'laser' | 'summon' | 'charge'
export function phaseFor(hp: number, maxHp: number): 1 | 2 | 3
```
- Phase changes at 66% and 33% HP (faster attacks, new pattern). Short invulnerability (800 ms) after each hit so a stomp cannot hit twice.

### 11.3 Entity `boss.corrupter` (`src/entities/enemies/Boss.ts`)
- One class, **config-driven by JSON**: `{ "type": "boss.corrupter", "x": 60, "y": 8, "hp": 5, "variant": "frost" | "firewall" | "core", "arenaX1": 50, "arenaX2": 70 }`. Variants only change colours, attack set and speed.
- Attacks (all telegraphed >= 400 ms, the Level Design Bible rule): **slam** (shockwave along the floor, jump over it), **laser** (vertical beam like Firewall), **summon** (2 Glitch Crawlers), **charge** (dash across the arena, players must be separated by the chain tension, so a thinking puzzle).
- **How to damage it (teamwork):** stomp from above OR Chain Whip, but the boss core is only exposed right after a **Cipher Shift** during its "vulnerable" window. Show a glowing core and a boss HP bar in the HUD (top center, `boss:hit` event updates it).
- On defeat: `boss:defeated`, big burst, drop a shard, **open the goal** (the goal is locked until the boss dies in boss levels; put a JSON flag `"requiresBoss": true` on the goal).
- Arena: invisible walls at `arenaX1/arenaX2` close behind the players when they enter (camera locks to the arena). Checkpoint right before the arena.
- Boss attack on either player = team hit (shared fate, shield can absorb it).

Unit tests: damage clamps at 0, phase thresholds, invulnerability prevents double hit, `nextAttack` deterministic with a seed and always returns a valid attack.

---

## 12. Task D8 — World 3 levels (P0 for 3-1/3-2, P1 for 3-3/3-4)

Register in `src/levels/worlds.ts` as `{ id: 3, name: 'The Chained Archive', levels: [...] }`. Add legend/theme only if needed (reuse theme `frost`). Copy `world1/_template.json`, keep rows rectangular, run `npm run validate` after every edit. Add `playerStart2` (optional) to the level type and validator (must also be on an empty tile above ground).

| Id | Name | Teaches | Contents | Priority |
|---|---|---|---|---|
| 3-1 | **Link Up** | Chain basics | Safe flat start, gentle gap that needs both players to jump in turn, ledge where one hangs and the other pulls, checkpoint, 3 shards -> gate. ORACLE explains the chain. No danger first | P0 |
| 3-2 | **Saw Lock** | Math gate | Two `gate.math` walls (first easy topic, second `mix`), spike pit that requires coordinated jumps, 1 secret shard, mini-boss (`variant: frost`, hp 3) at the end | P0 |
| 3-3 | **Cannon Run** | Cannon | Cannon over water (easy landing), second cannon over a fire pit (narrow landing), checkpoints before each, a `item.power` shield, mini-boss (`firewall`, hp 4) | P1 |
| 3-4 | **The Corrupter** | Everything | Chain + phase blocks + math gate + final cannon + all three power-ups + big boss (`core`, hp 6). Ends on the "ARCHIVE DECODED — TOGETHER" result screen | P1 |

Design rules (from `requirement.md` section 11):
- Teach -> Test -> Twist -> Payoff. Max jump gap 4 tiles, max height 3 tiles. With a 5-tile chain, no required gap may force the partner out of range; keep platforms within **8 tiles** horizontally between required positions.
- A checkpoint before every hard section, hazards telegraphed >= 300 ms.
- Every math gate has a visible hint sign nearby ("Press E / Enter at the saw wall").
- In **solo** mode, World 3 shows a "DUO ONLY" tag; selecting it asks to switch to Duo (never crash, never start a chain level with one player). `U` still unlocks them.

---

## 13. Task D9 — HUD, Level Select, Result, Pause updates (P1)

- **HUD:** show P1/P2 icons with a shared lives counter, a chain-tension bar (green -> amber -> magenta), active power icons, boss HP bar (when a boss exists), difficulty badge (`DUO · NORMAL`). Keep AI badge.
- **Level Select:** add world tab 3 with the DUO tag; card shows best time/shards as before.
- **Result screen:** add "Team deaths", "Puzzles solved", "Best chain streak (s without tension > 80%)", rank S/A/B/C still works (update `Rank.ts` tests only by adding cases, never changing old ones).
- **Pause:** keep restart from checkpoint/start, mute; add "Switch mode" -> Mode Select.

---

## 14. Task D10 — Tests, README, docs (P0 at the end)

- **Unit tests** (new, minimum 14): chainPhysics (5), sharedFate (4), mathPuzzle (5), cannon (4), bossLogic (4), saveManager v3 migration (2). All pure, no Phaser import.
- **E2E `tests/e2e/duo.spec.ts`** (use the `window.__DECODIFY__` hook): Mode Select -> Duo -> Normal; start 3-1; check two player bodies exist; press P2 `D` moves P2; chain layer `#chain-layer` exists and has links; solve a puzzle through the scene API; zero console errors. Keep every older E2E test unchanged.
- **README:** add a "Duo Mode" subsection under "What We Built": controls table (section 3 of this file), the chain, shared fate, math gates, cannon, bosses, World 3 table, and "Duo works offline". Update the unit-test count honestly. No new third-party assets (BIT texture, saw, cannon, SFX are procedural). Do NOT remove the identity rules (`DECODIFY`, `<title>`, first heading).
- **progress.md:** append entries `#011+` (one per task D1–D10), update Feature Tracker rows, Known Issues, Decisions (e.g. "Chain = DOM overlay + velocity spring, no new deps"). Do not rewrite old entries.
- Run: `npm run validate`, `npm run typecheck`, `npm test`, `npm run build`, and the E2E (Chrome channel / Bun as before).

---

## 15. Build Order (and Cut List)

Build strictly in this order. Stop after any step if time is out; the game must be shippable after every step.

1. D1 Mode Select + save v3
2. D2 Second player + camera + goal rule
3. D3 Chain (physics first, then HTML/CSS visual)
4. D4 Shared fate
5. D8 level **3-1** (proof Duo works end-to-end)
6. D5 Math gate + level **3-2**
7. D6 Cannon + level 3-3
8. D7 Power-ups + Boss + level 3-4
9. D9 HUD/Result polish
10. D10 Tests + README + video update

**Cut list (cut top first if short on time):** boss variants (keep one) -> power `whip` -> level 3-4 -> hard-mode typed answers -> cannon on Hard (hidden preview) -> Level 3-3 -> chain sag animation (straight line only) -> `overclock` power. **Never cut:** Mode Select, Player 2 controls, Chain, Shared Fate, Math gate with 3 difficulties, level 3-1, 3-2, unit tests for pure logic, README.

---

## 16. Duo Definition of Done (per task)

- [ ] Solo mode still works exactly as before (play 1-1 once).
- [ ] Duo works with BOTH players on one keyboard without key conflicts (test P1 and P2 moving/jumping at the same time).
- [ ] Death, `R`, pause, level complete all work in Duo; no double death trigger; no stuck chain overlay after restart.
- [ ] No console errors/warnings; works with no AI/no internet.
- [ ] `npm run validate` + `typecheck` + `test` pass (and `build` at milestones).
- [ ] `progress.md` entry written (honest verification).
- [ ] Backup folder made before the task.

---

## 17. Copy-Paste Prompts for DeepSeek (small steps, because the model has limited context)

**Session start**
```
Read requirement.md, progress.md and newContent.md. Do not write code yet.
Tell me which Duo task (D1..D10) is next, the exact files you will read and change (max 3),
and a plan in at most 6 bullets. Wait for my "go".
```

**Implement a task**
```
Implement Duo task <D#> exactly as specified in newContent.md. Read every file you will modify, completely, first.
Follow existing patterns. Put pure logic in a separate Phaser-free file and write its unit tests.
Do not change solo behaviour. Do not add npm packages. When done run validate, typecheck, test, build,
tell me how to test it in the browser, and append a progress.md entry (template in requirement.md section 15).
```

**Chain visual only (D3b)**
```
Implement only src/ui/ChainOverlay.ts as specified in newContent.md section 7.2 (HTML/CSS links on a DOM layer
with pointer-events:none, Bezier sag, screen-space conversion from the camera and canvas scale, cleanup on scene shutdown,
Phaser Graphics fallback if the DOM layer fails). Then hook it into GameScene.update() with the smallest possible change.
```

**Bug fix**
```
Bug: <describe + steps + console error>. Find the root cause in two sentences, then apply the smallest fix.
Do not refactor other code. Log it in progress.md (type bugfix).
```

**Final audit**
```
Run requirement.md section 21 plus newContent.md section 16 item by item. Report PASS/FAIL with evidence.
Fix only FAIL items, one at a time, and log each one.
```

---

## 18. Notes for the person (not for the agent)

- The chain is a real DOM element, so screen recordings and the Playwright E2E will see it; keep it `pointer-events:none` so it never blocks the UI.
- Duo on a single keyboard: some keyboards cannot register 3+ keys at once (key ghosting). Test P1 Up + P2 W + Right/D together. If one combination fails, move that action to another key and update the controls table here and in the README.
- Free DeepSeek models forget fast: always paste only `newContent.md` + the one task section + the files it will edit, not the entire repo.

---

# Part II — "Archive Trials" (v2 addition, D11–D16)

> This part is **additive**. Parts 0–18 still win on rules. Build Part II only after the Part I task it depends on is green. Every Part II task must leave the game shippable on its own.
> Same rules: solo untouched, offline-first, no new npm dependencies, no `any`/`@ts-ignore`/`console.log`/API keys, pure logic in Phaser-free files with unit tests, max ~4 changed files per task (split a task into `<id>a` / `<id>b` if bigger).

## 19. Continuation protocol (read this before every session)

1. Read `requirement.md`, then `progress.md`, then this file.
2. Find the **first** row below whose status in `progress.md` is not `done`, whose dependency is `done`, and whose Part I prerequisite (if any) is `done`. That is "the next step".
3. Confirm the baseline is green (`npm run typecheck`, `npm test`). If not, fix that first — do not start a new task on a red baseline.
4. Implement exactly that one task. Run the full gate in section 22. Append a `progress.md` entry with the real result.
5. **Only if the gate passed**, commit and move to the next row. If a task fails twice, revert, mark it `blocked` with the reason, and pick the next unblocked row. Never fake a `done`.

| Task | Depends on | Purpose | Priority |
|---|---|---|---|
| D1–D10 | see section 15 (Part I build order) | Duo Mode | P0/P1 |
| D11 Training Protocol | D4 + D8 (3-1 exists) | teach chain/shared fate/puzzle without a wall of text | P0 |
| D12 Echo Protocol | D2 + D3 + D8 | best-run ghost replay for both players | P1 |
| D13 The Recursion | D5 + D6 + D7 | endless seeded duo gauntlet + local depth record | P1 |
| D14 Input Remap & Access | D2 + D3 | rebinding, reduce-motion, high-contrast chain | P1 |
| D15 Corrupter Trials | D7 | boss rush + power draft, unlocked after the final boss | P2 |
| D16 Performance & Final Audit | all `done` rows | save v4, pooling, audit, docs | P0 (before submit) |

> Status lives **only** in `progress.md` (`Feature Tracker` rows D1–D16). Do not duplicate status tables here; they drift.

## 20. Quality bar shared by every Part II task

- **Determinism:** anything seeded must produce identical output for the same seed on every platform (use the existing `mulberry32`-style PRNG; integer math only where the result matters).
- **Reachability:** generated content must respect the chain rules — the partner is never required to be more than **8 tiles** away horizontally or **5 tiles** away vertically; max jump gap 4 tiles, max step-up 3 tiles.
- **No frame-time allocation:** per-frame code in `update()` must not create arrays/objects/closures. Preallocate vectors, reuse pools, or compute scalars.
- **Teardown:** every DOM node, listener, timer and tween a task adds is removed on scene `shutdown`/`destroy`. Reload, `R`, pause and mode-switch must not leak or duplicate.
- **Input:** keyboard-only must complete every new screen; mouse is optional. Never call `preventDefault()` in `InputManager`. Never steal a key already used by movement in the same mode.
- **Save safety:** unknown/corrupt values fall back to defaults, never throw; migrations keep old unlocks and bests.
- **Economy:** no infinite farming — anything that grants coins/score must snapshot/restore through `GameState.captureAttempt()`/`restoreAttempt()`.
- **Truthful docs:** update the unit-test count in `README.md` only after seeing it pass.

## 21. Task D11 — Training Protocol (guided onboarding) (P0)

**Goal:** teach the chain, shared fate and a math gate interactively inside 3-1, without blocking play and without a tutorial-only level. Returning players can skip it forever.

- Pure state machine `src/systems/TutorialDirector.ts` (no Phaser):
  ```ts
  export type TutorialSignal = 'moved' | 'jumped' | 'bothJumped' | 'chainTaut' | 'shifted' | 'puzzleSolved';
  export interface TutorialStep { id: string; prompt: string; signal: TutorialSignal; holdMs?: number }
  export interface TutorialState { index: number; done: boolean; elapsedMs: number }
  export function stepsFor(kind: 'duo-basics' | 'duo-advanced'): TutorialStep[]
  export function advance(state: TutorialState, signal: TutorialSignal, dtMs: number, steps: TutorialStep[]): TutorialState
  ```
  Rules: steps fire **in order**, each waits for its signal (a later signal never skips an earlier step), ignore signals while `done`. `holdMs` lets "hold still while taut" complete after a duration. Deterministic, no timers inside the module.
- Level JSON flag: `"tutorial": "duo-basics"` (extend `LevelDef` + level validation only if the validator already checks unknown flags; otherwise validate the string union in the loader).
- `GameScene` feeds signals (position delta, jump count, chain taut, `phase:toggled`, `puzzle:solved`) and shows one short ORACLE-style toast (≤ 12 words). No modal, no physics pause, no new scene.
- `Esc` during the tutorial closes it; the choice persists as `tutorial: 'off'` in save **v4** (or a small `localStorage` flag if v4 is not done yet). `ModeSelect` gets a tiny "Tutorial: ON/OFF" toggle with `T`.
- Never teach in Solo. Never appear twice for the same `kind` after completion.

**Done when:** a fresh save in Duo sees the ordered prompts in 3-1, can skip at any point, reloads without seeing them again, and a returning save never sees them. Unit tests: order is enforced, duplicate signal is a no-op, `holdMs` works, `done` ignores input.

## 22. Task D12 — Echo Protocol (best-run ghost) (P1)

**Goal:** after a completed duo level, replay the **team's best run** as translucent ghosts so players can learn the route. Purely local; no upload, no AI.

- Save **v4**: add `ghosts: Record<string, GhostRun>` keyed by `${levelId}:${difficulty}`. `GhostRun` = `{ seed: number; durationMs: number; frames: GhostFrame[] }`, `GhostFrame` = `{ t: number; p1x: number; p1y: number; p2x: number; p2y: number }` (tile units, rounded to 2 decimals). Hard caps: 20 Hz sampling, 3 min max, **40 KB** JSON per run, max 12 runs (drop the oldest by `savedAt`). Keep v1–v3 migration and old bests.
- Pure module `src/systems/GhostRecorder.ts`:
  ```ts
  export function sample(recorder: GhostRecorder, nowMs: number, a: Point, b: Point): GhostRecorder
  export function finish(recorder: GhostRecorder): GhostRun | null
  export function ghostAt(run: GhostRun, tMs: number): GhostFrame | null   // linear interpolation
  export function encode(run: GhostRun): string
  export function decode(raw: string): GhostRun | null                      // size + shape guards
  ```
  Rules: sampling is time-based (not frame-based), never twice within 50 ms, stops at the cap, `ghostAt` clamps at both ends and returns `null` for an empty run. `decode` rejects NaN, wrong version/length, > 40 KB.
- `GameScene`: record only while alive and while `mode === 'duo'`; on `level:complete` keep the run only if it is faster than the stored one. Render ghosts as two alpha-0.35 tinted sprites (existing textures) when `V` is on; no bodies, no colliders, depth below the player. Ghosts pause with pause and never collide.
- HUD: small "ECHO" badge when a ghost is playing. Pause menu: "Ghost: ON/OFF".

**Done when:** finish 3-1 in Duo, restart it, press `V` → two ghosts follow the recorded path; decode of a truncated/corrupt payload returns `null`; save survives reload. Unit tests: sampling cadence/cap, interpolation midpoint/clamps, encode→decode round-trip, corrupt rejection, v3→v4 migration.

## 23. Task D13 — The Recursion (endless duo gauntlet) (P1)

**Goal:** a repeatable, seeded endless mode for two players, reachable from Level Select with `E`, with a local depth record. It reuses every mechanic already built; it adds no art.

- Pure generator `src/levels/recursion.ts` (no Phaser, no `levelGen` network calls):
  ```ts
  export interface RoomPlan { index: number; kind: 'traverse' | 'gate' | 'cannon' | 'boss'; widthTiles: number; seed: number; modifiers: string[] }
  export function roomAt(depth: number, seed: number): RoomPlan
  export function nextDepth(state: { depth: number; lives: number }, result: 'clear' | 'wipe'): { depth: number; lives: number; over: boolean }
  export function scoreFor(depth: number, shards: number, timeMs: number): number
  ```
  Rules: `roomAt` is deterministic; kinds cycle with a guaranteed `traverse` first and a `boss` every 3rd room after depth 2; width ramps 14→22 tiles and caps; modifiers are a fixed list unlocked by depth (`saw`, `narrow`, `lowGravityChain` is **not** allowed — do not change physics constants at runtime; use layout-only modifiers). Never emit a required gap > 4 tiles or a chain distance > 8 tiles (assert in tests over depths 1–30).
- Runtime converts a `RoomPlan` into a `LevelDef` with the existing `proceduralLevel` helpers or a small local builder, registers it under id `recursion-<depth>`, and starts it. Checkpoint at the room entrance; death between rooms keeps the depth but costs a life; 0 lives = run over.
- Scoring: `100 * depth + 25 * shards + max(0, 30_000 - timeMs) / 100` floored. Record best depth/score in save; Level Select shows "RECURSION · best depth N".
- Solo must not see `E`; if `mode === 'solo'`, show a toast and do nothing.

**Done when:** `E` starts room 1 in Duo, clearing it advances to room 2 with a different seed, dying at 0 lives ends the run and records the depth, and reloading keeps the record. Unit tests: determinism, kind cycle, monotonic width + cap, reachability invariants for 30 rooms, scoring monotonic and integer, `nextDepth` transitions.

## 24. Task D14 — Input Remap & Access (P1)

**Goal:** let a team fix keyboard ghosting and play comfortably, without touching solo defaults.

- Pure module `src/systems/Keymap.ts`:
  ```ts
  export type Action = 'left' | 'right' | 'jump' | 'shift' | 'down' | 'interact';
  export interface Keymap { p1: Record<Action, string>; p2: Record<Action, string> }   // KeyboardEvent.code
  export function defaultKeymap(mode: 'solo' | 'duo'): Keymap
  export function bind(map: Keymap, player: 'p1' | 'p2', action: Action, code: string): { map: Keymap; conflict: string | null }
  export function conflicts(map: Keymap): string[]        // human-readable, deterministic order
  export function resolve(map: Keymap, mode: 'solo' | 'duo'): Keymap  // drops forbidden codes per mode
  ```
  Rules: in Duo, P1 may not use `KeyW/KeyA/KeyS/KeyD` and P2 may not use arrows; Shift/Cipher and interact must not collide with jump or movement of the same player; `bind` returns a **new** map (immutable) and a conflict string instead of throwing. In Solo, the old merged bindings are the default and remapping is not offered.
- `InputManager` reads the active keymap (set once on scene create, not per frame). Keep the current API (`left`, `right`, `down`, `jumpHeld`, `consumeJump`, `consumeShift`) so `Player` does not change. Never `preventDefault()`.
- Settings overlay `src/scenes/SettingsScene.ts` (launched from Pause and Mode Select with `S`): list P1/P2 actions, click or `Enter` to rebind, next key captured, conflicts shown in red and rejected, `Esc` cancels, "Restore defaults" button. Keyboard-only reachable. Persist in save v4 (or a dedicated `decodify.keymap.v1` if v4 is not done).
- Accessibility toggles in the same overlay: `Reduce motion` (no chain sag/wobble, shorter shake, no hitstop), `High contrast` (chain solid + thicker outline, hazards get a bright border), `Chain pattern` (dashed links when tension > 70% so colour is not the only signal). All read by `ChainOverlay`/`GameScene`; reduced motion must default to the OS `prefers-reduced-motion`.
- Touch/Solo controls keep working; Duo stays keyboard-only.

**Done when:** rebinding P2 jump to `KeyI` works immediately in Duo, a conflicting bind is refused with a readable message, defaults restore, settings survive reload, and the reduce-motion chain has no sag animation. Unit tests: immutability, forbidden codes per mode, duplicate detection, resolve keeps defaults valid, round-trip persistence helper.

## 25. Task D15 — Corrupter Trials (boss rush) (P2)

**Goal:** an end-game challenge for teams that finished 3-4: three bosses in a row with a power-up draft between fights and one shared life pool.

- Pure module `src/systems/BossRush.ts`:
  ```ts
  export interface RushState { index: number; hp: number; lives: number; draft: PowerId[]; over: boolean; won: boolean }
  export function startRush(seed: number): RushState
  export function afterFight(state: RushState, won: boolean, seed: number): RushState
  export function draftOffers(seed: number, index: number): [PowerId, PowerId, PowerId]
  export function choosePower(state: RushState, power: PowerId): RushState
  export function rushScore(state: RushState, timeMs: number): number
  ```
  Rules: `draftOffers` is deterministic, three **distinct** powers, never repeats a power already held if alternatives exist; `afterFight` decrements lives only on a loss and ends at 0; winning all 3 sets `won`; scoring rewards remaining lives and time, integer only.
- Reuse `Boss` with variants `frost → firewall → core` (hp tuned in `duo.ts`, do **not** edit Part I boss values). Between fights: 3s safe room with the draft overlay (keyboard `1–3`), then the next arena. One shared life; no checkpoints inside the rush (a wipe restarts the rush from fight 1, no meta progress lost).
- Unlock: only when save has a completed run of `3-4` (add a boolean/derived check; do not unlock by `U`). Level Select shows a locked card with the requirement. Result screen shows a `RUSH` rank using the existing `Rank` helper (add cases only).
- No new textures: reuse boss/arena art; the draft cards are rectangles + text.

**Done when:** the card is locked before 3-4, starts after it, three fights advance with drafts, a wipe ends the run, a win records the best score, and Solo cannot start it. Unit tests: deterministic offers/distinctness, life loss, win path, score monotonic, no repeat picks when avoidable.

## 26. Task D16 — Performance, save v4 consolidation, final audit (P0)

**Goal:** make Part I + Part II measurably solid and leave a truthful submission.

- **Save v4 consolidation:** one `version: 4` schema carrying `mode`, `difficulty`, `ghosts`, `tutorial`, `keymap`, `recursionBest`, `rushBest`. `migrate()` accepts 1/2/3/4 with per-field validation; one test per source version and one corrupt-field test. Never lose `unlocked`/`best`.
- **Pooling:** the chain overlay creates its link nodes once and only mutates `transform`/classes; the ghost renderer reuses two sprites; the cannon preview reuses one `Graphics` and clears it instead of recreating. Add a unit-testable pure helper where it helps (e.g. `linkTransforms(count, a, b, sag)`), but no DOM in unit tests.
- **Leak audit:** enter/leave a Duo level 5× (including `R`, pause, mode switch) and assert exactly one `#chain-layer`, one keydown listener, no `setInterval`, no growing `scene.children`. Use the Playwright `window.__DECODIFY__` hook; keep it read-only.
- **Repo audit:** no `console.log`, no `any`, no `@ts-ignore`, no API keys, no new deps (`git diff package.json`); `npm run validate` (all levels incl. World 3), `typecheck`, `test`, `build`, `test:e2e` (Chrome channel fallback allowed).
- **Docs:** README Duo + Part II sections, honest test counts, controls tables for remap defaults, "offline, no keys"; `progress.md` D1–D16 rows, Known Issues, Decisions (chain DOM overlay, ghost caps, no runtime physics modifiers); `deploy.md` re-checked.
- **Final report:** run the section 16 Duo DoD **and** this Part II bar item by item, PASS/FAIL with evidence (command + result). Fix FAILs one at a time.

**Done when:** every gate is green, the audit has no findings, and the docs match the code (test counts included). No new gameplay in this task.

## 27. Part II build order + cut list

1. D11 Training Protocol (after 3-1)
2. D12 Echo Protocol (after D2/D3)
3. D13 The Recursion (after gates/cannon/boss)
4. D14 Input Remap & Access
5. D15 Corrupter Trials
6. D16 Final audit

**Cut top first:** D15 → ghost interpolation (snap to keyframes) → Recursion modifiers → remap UI (keep reduce-motion + high contrast) → tutorial hold steps. **Never cut:** D16 audit, save migrations, teardown/leak checks, the truthfulness of docs.

## 28. Part II Definition of Done (per task)

- [ ] Baseline was green before starting; the gate is green after.
- [ ] Pure logic lives in a Phaser-free file; tests cover the listed edge cases.
- [ ] Solo, pause, `R`, Level Select, `U` and the Part I E2E still pass.
- [ ] Keyboard-only path works; no `preventDefault()` added.
- [ ] Offline, no keys, no new npm packages.
- [ ] No per-frame allocations in the new hot path; teardown removes everything.
- [ ] `progress.md` entry written before claiming `done`; commit made.

