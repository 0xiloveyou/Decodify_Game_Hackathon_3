# Decodify — The Frozen Cipher

> Shift reality. Decode the Archive. · [Live demo](<add URL>) · [Demo video](<add URL>)

Decodify is a 2D Phaser 3 + TypeScript platformer made for **Decode December: Online Preliminary Hackathon 2026**. You are **BYTE**, a decoder-bot inside a frozen archive. Flip between **Encrypted** and **Decoded** reality, recover **Cipher Shards**, and open the Core before the corruption locks it forever.

## Judge Quickstart (60 seconds)

- `npm install && npm run dev` → Enter → Enter (Solo) → press **`U`** on Level Select to unlock everything.
- Best showcase: **2-2 Bit-Flip Halls** (Cipher Shift under pressure) and **★ Daily Cipher**. For Duo, choose **2 Duo** at Mode Select, then `U` → `↓` ×2 → `Enter` to play **3-1 Link Up**.
- AI is optional and offline-safe: the HUD badge reads `◇ AI OFFLINE · local mode` by default. See [AI Features](#ai-features).

## What We Built

### Story & Theme

On the first night of December, the Great Archive froze and its data scrambled into ciphertext. **ORACLE**, its surviving AI, guides BYTE through the Outer Firewall and into the Frozen Archive. The visual identity is midnight navy, ice blue, frost white and cipher green, with snowfall, glitch flicker and phase-readable blocks (colour **and** fill/outline).

### New Levels

| Id | Name | Teaches | Notes |
| :--- | :--- | :--- | :--- |
| 1-1 | Boot Sector | Rebranded basics | Original layout kept playable, rethemed |
| 1-2 | Frozen Toolkit | Springs, moving platform | ORACLE intro lines, frost theme |
| 2-1 | Frozen Index | Shards + Gate + Cipher Shift | Safe flat intro; first shift over an empty wall |
| 2-2 | Bit-Flip Halls | Alternating A/B blocks | Spike pit, Glitch Crawlers, checkpoint, secret shard |
| 2-3 | Firewall Ascent | Vertical climb + timing | One-way ledges, pulsing firewalls, spikes, mid checkpoint, 5-shard gate |
| 2-4 | Archive Core | Everything combined | Firewall + drone climax; unlocks World 3 |
| 3-1 | Link Up | Chain basics | Duo only; safe start, staggered gaps, high anchor ledge, checkpoint, 3-shard gate |
| 3-2 | Saw Lock | Math puzzle gates | Duo only; two deterministic saw-lock puzzles, checkpoint, spike break, secret shard |
| 3-3 | Cannon Run | Co-op ballistics | Duo only; two reusable cannons over water/fire with checkpoints and difficulty-scaled aim previews |
| ★ daily | Daily Cipher | Replayability | AI layout when online, seeded procedural otherwise |

### Original Mechanics & Entities

| Name | What it does | File |
| :--- | :--- | :--- |
| **Cipher Shift** (`Shift` / `X`) | Flips reality. `A` blocks are solid only while Encrypted, `B` only while Decoded. Refused if it would trap BYTE; 250 ms cooldown; screen tint + zip sound. | `src/systems/PhaseSystem.ts`, `src/systems/LevelManager.ts` |
| **Cipher Shard** (`item.shard`) | Collectible with rising pickup pitch; feeds the level's shard counter. | `src/entities/CipherShard.ts` |
| **Cipher Gate** (`gate.cipher`) | Solid barrier with `"requires": N`; shows progress and decodes open with a chord. | `src/entities/CipherGate.ts` |
| **Save Terminal** (`checkpoint.terminal`) | Sets respawn, flash + chime + `SAVED`; `R` returns to it, pause offers restart-from-start. | `src/entities/SaveTerminal.ts` |
| **Glitch Crawler** (`enemy.glitch`) | Patrols, telegraphs, then blinks two tiles forward if the floor is valid. Stompable. | `src/entities/enemies/GlitchCrawler.ts` |
| **Firewall** (`hazard.firewall`) | Vertical laser on an on/off cycle with a 300 ms amber warning; can be locked to one phase so Cipher Shift bypasses it. | `src/entities/Firewall.ts`, `src/systems/firewall.ts` |
| **Packet Drone** (`enemy.drone`) | Gravity-free drone tracing a configurable sine loop; stompable. | `src/entities/enemies/PacketDrone.ts` |
| **ORACLE** (`npc.oracle`) | Reactive AI NPC; authored fallback lines plus generated hints after deaths. | `src/ai/oracle.ts`, `src/entities/Npc.ts` |

### Controls

| Action | Keys |
| :--- | :--- |
| Move | `A` / `D` or Left / Right |
| Jump | `Space`, `W`, `Z`, or Up |
| **Cipher Shift** | **`Shift` or `X`** (touch: ⇄ button) |
| Pause | `Esc` or `P` |
| Restart level (checkpoint) | `R` |
| Show level hint | `H` |
| Mute / unmute | `M` |
| Tuning panel | `~` (backtick) |
| Level Select | Arrows, `Enter`, `1-4`, `G` daily, `Tab` mode, `U` unlock all, `Esc` title |
| Mode Select | `1` Solo / `2` Duo, arrows, `Enter` confirm, `Esc` title |
| Touch | On-screen move / jump / shift controls |

### Duo Mode (beta)

- Title → Mode Select → **`2` Duo** → Easy / Normal / Hard → Level Select.
- **P1 (arrows):** Left / Right move, Up jump, `/` or `Enter` Cipher Shift.
- **P2 (WASD):** A / D move, W jump, Q Cipher Shift. No key is shared with P1.
- Camera follows the midpoint; the goal completes only when **both** players touch it (within 2 s). Coins, shards and score are shared. Touch controls are Solo-only.
- **Chain:** a real HTML/CSS chain (18 reused link nodes, `pointer-events:none`) with a velocity-spring tether. Below 5 tiles it hangs slack with a Bézier sag; past 9 tiles it is taut and turns amber, then magenta near the 420 px snap limit (which kills the team). The chain is drawn above the canvas and re-created cleanly after `R`; reduced-motion removes the sag.
- **Shared fate:** one three-life pool. Enemy contact, spikes/saws, fire/water, a pit fall or a chain snap kills **both** decoders with one hurt sound and shake, then respawns both at the checkpoint (BIT one safe tile over). A snap toasts `CHAIN SNAPPED`; a fall toasts `BOTH DECODERS FELL`. The anti-farm snapshot rolls back shared coins, score and shards.
- **World 3: The Chained Archive:** 3-1 Link Up teaches the chain on a safe route. 3-2 Saw Lock adds two local math gates, a checkpoint, spike gap and secret shard. 3-3 Cannon Run uses two co-op cannon sections, each with its own checkpoint. Solo players see a DUO ONLY prompt and can switch to Duo before entry.
- **Math gates:** press P1 `Enter` or P2 `E` near a saw wall. Easy has no timer, Normal has four choices and 30 seconds, Hard asks for a typed answer with 20 seconds. Wrong answers lock the wall briefly without killing the team; solved gates stay open after `R`.
- **Cannons:** both players board with P1 Down and P2 S within two seconds. P1 aims with Up/Down; P2 sets power with W/S; either fires with Space. Easy shows the full dotted arc, Normal a shortened arc, and Hard hides it. Cipher Shift stays available in flight. A missed landing costs one shared life and returns the team to the section checkpoint.

### Polish

- Procedural WebAudio SFX (jump, land, coin, shard, stomp, hurt, shift, denied, gate, cannon, checkpoint, clear) and persisted mute.
- Squash/stretch on jump/land, hitstop-style shake, shard bursts, phase flash, snowfall, reactive HUD (lives, coins, shards, phase, timer, AI badge).
- Fixed starter issues **B1–B11**: level-select grid/world tabs, anti-farm rollback, checkpoints, unified death rule, game-over freeze, rebrand, keyboard navigation, reactive HUD, listener cleanup, re-showable hints.
- Result screen with time, deaths, shards, coins, score and an animated **S/A/B/C** rank; ending screen **ARCHIVE DECODED**.

### AI Features

- **ORACLE** (`src/ai/oracle.ts`): at level start and after repeated deaths, the model writes up to 3 short lines using level/death/shard/time context. Output is sanitized (markdown, quotes, length, count) and only applied while the scene and NPC are alive.
- **Daily Cipher** (`src/ai/levelGen.ts`): Level Select generates a layout in the background. Online: `askJson` + shape guard + entity whitelist + `validateLevel` + size limits, cached in `localStorage`. Offline / slow / invalid: `proceduralLevel(seed)` from today's `YYYYMMDD`, built on a guaranteed-flat floor with reachable ledges.
- **Enable online mode:** run an OpenAI-compatible gateway on `:3001` (see `.env.example`), create `.env.local`, restart dev. Without it — and on every deployed build — the game runs in local mode.
- **Guarantee:** the model only decides words and layout; the game guarantees validity, beatability and a complete offline experience.

### Technical Notes

- Phaser 3.90, TypeScript strict, Vite 8, Vitest. No runtime dependencies added.
- Pure, tested logic: `PhaseSystem` (flip/cooldown/trap refusal, now duo-aware), `ChainPhysics` (stretch/spring/damping/snap), `SharedFate` (priority-ordered team death causes), deterministic `MathPuzzle`, cannon ballistics and landing checks, `Rank`, ORACLE sanitize/fallback, procedural generator, generated-level guard, save v1→v3 migration.
- Tests: **94 unit tests across 14 files**, plus level validation for all 9 authored levels and 8 Playwright E2E specs (including World 3 Duo entry and the 3-2 math-gate solve/restart path).
- Offline-first: no network request ever blocks gameplay or the boot flow.

### Asset Credits

- All art and audio are **procedurally generated by the team** (canvas textures in `src/core/textures.ts`, WebAudio in `src/systems/Sfx.ts`). No third-party sprites, music or fonts.

### Team

- `<add team name>` — Decode December 2026.

---

## Starter Kit Reference

Decodify is a 2D Phaser 3 + TypeScript platformer starter kit for the **Decode December: Online Preliminary Hackathon** (5 hours, top 50 teams qualify for the Onsite Final). The starter ships two levels, three lives, coins, stompable enemies, springs, moving platforms, NPCs with dialogue, a level validator, and a live physics tuning panel. Every feature is either JSON data or a small module you can extend.

### Prerequisites and quickstart

Install **Node 22.12+ LTS** (`node -v` to verify).

```bash
npm install
npm run dev
```

On Windows PowerShell, if `npm` fails with a script execution policy error, run `npm.cmd` (or use Command Prompt or Git Bash). Open the printed URL, press Enter twice, and play.

### Keep the name

The game must remain named **Decodify** across the title screen, browser tab (`index.html`), this README heading, and `package.json`.

### Hackathon rules and judging

- **Time and cutoff:** 5 hours. The top 50 teams qualify for the Onsite Final.
- **AI coding assistants:** allowed; test and understand every change.
- **Originality rule:** copying tutorial examples from [docs/CHALLENGES.md](docs/CHALLENGES.md) unchanged only meets the minimum baseline.
- **Deliverables:** repository, a **2–5 minute demo video**, README summary, and offline AI proof if using the AI track.

### Project map

```text
src/
  main.ts                 Phaser config + scene list
  types.ts                shared, Phaser-free data types
  ai/                     client, status probe, ORACLE, level generator, cache
  config/                 game size, depth, physics tuning, themes
  core/                   event bus, entity registry, procedural art, animations
  content/                hero spec + custom entity registrations
  data/legend.ts          map character -> tile kind rules
  entities/               Player, enemies, shards, gate, terminal, NPC, goal…
  levels/                 worlds.ts + world1/ + world2/ JSON
  scenes/                 Boot/Title, Story, LevelSelect, Game, HUD, Pause, Result
  systems/                input, save, run state, level builder, phase, rank, sfx
  ui/                     Button, TuningPanel, TouchControls
  utils/                  math, level validation
scripts/                  validate-levels.ts, verify-submission.ts
docs/                     CHALLENGES.md, AI.md, LEVEL_FORMAT.md, and more
```

### Scripts

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start Vite dev server with hot reload |
| `npm run check` | Identity + secret scan, then validate, typecheck, test, build |
| `npm run build` | Type-check and build static files into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright smoke test (`npx playwright install chromium` once) |
| `npm run validate` | Validate every level JSON |
| `npm run format` | Run Prettier across the project |

### Deploying (optional)

`vite.config.ts` sets `base: './'`, so `dist/` works on Vercel, Netlify, or GitHub Pages. Never commit `.env.local` or put real provider keys in `VITE_` variables. See [deploy.md](deploy.md).

### Note for organizers and judges

Read [docs/Decodify_Problem_Statement.pdf](docs/Decodify_Problem_Statement.pdf) and [docs/CHALLENGES.md](docs/CHALLENGES.md). On Level Select, press **`U`** to unlock every level immediately so you can reach custom levels in seconds.
