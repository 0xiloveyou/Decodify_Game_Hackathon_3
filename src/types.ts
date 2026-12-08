/**
 * Shared, framework-free types.
 *
 * Everything here is data only. Nothing in this file imports Phaser, which is
 * why the level validator and the unit tests can use it in plain Node.
 */

/** The kinds of tile the level loader understands. */
export type TileKind = 'solid' | 'oneway' | 'spike' | 'spring' | 'phaseA' | 'phaseB';

/** Reality phase for the Cipher Shift mechanic. */
export type GamePhase = 'encrypted' | 'decoded';

/** Solo keeps the original run; Duo chains two decoders together. */
export type GameMode = 'solo' | 'duo';

/** Duo difficulty: gates the math puzzles, cannon previews and timers. */
export type Difficulty = 'easy' | 'normal' | 'hard';

/** A point in **tile** units (fractional values are allowed). */
export interface TilePoint {
  x: number;
  y: number;
}

/**
 * One thing to place in a level. `type` is looked up in the entity registry,
 * so participants add new object types without touching the loader.
 */
export interface SpawnSpec {
  type: string;
  x: number;
  y: number;
  [key: string]: unknown;
}

/**
 * A level is plain JSON: a rectangular ASCII map plus a list of objects.
 * See docs/LEVEL_FORMAT.md for a guided tour.
 */
export interface LevelDef {
  id: string;
  world: number;
  name: string;
  /** Visual theme. Defaults to `meadow`. */
  theme?: ThemeName;
  /** Optional override; defaults to GAME.TILE_SIZE (32). */
  tileSize?: number;
  /** Where the player appears, in tile units. */
  playerStart: TilePoint;
  /** Optional Duo spawn for P2. Defaults to one tile right of `playerStart`. */
  playerStart2?: TilePoint;
  /** Maps single characters in `map` to a tile kind. Unlisted chars are empty. */
  legend: Record<string, TileKind>;
  /** Equal-length rows of characters. */
  map: string[];
  /** Enemies, coins, NPCs, the goal, platforms… */
  objects?: SpawnSpec[];
  /** Short line shown when the level starts. */
  hint?: string;
  /** Level-specific hints; ORACLE uses these after repeated deaths. */
  hints?: string[];
}

export type ThemeName = 'meadow' | 'cave' | 'dusk' | 'frost';

/** Theme colours + which tile textures to draw. */
export interface Theme {
  sky: number;
  hillFar: number;
  hillNear: number;
  cloud: number;
  accent: number;
}

/** Payloads for the global event bus. Add your own events here. */
export interface GameEvents {
  'coins:changed': { coins: number };
  'lives:changed': { lives: number };
  'score:changed': { score: number };
  'level:started': {
    levelId: string;
    name: string;
    hint?: string;
    lives: number;
    coins: number;
    score: number;
  };
  'level:complete': { levelId: string; coins: number; score: number; lives: number };
  'game:over': { levelId: string; coins: number; score: number };
  'shards:changed': { shards: number; total: number };
  'phase:toggled': { phase: GamePhase };
  'checkpoint:saved': { levelId: string; x: number; y: number };
  'puzzle:solved': { gateId: string };
  'puzzle:failed': { gateId: string; lockoutMs: number };
  'puzzle:closed': { gateId: string };
  'cannon:fired': { angleDeg: number; power: number; hazard: 'water' | 'fire' };
  'ai:status': { online: boolean };
  toast: { text: string };
  'tuning:changed': { key: string; value: number };
}

/** Result handed to the ResultScene. */
export interface RunResult {
  outcome: 'complete' | 'gameover';
  levelId: string;
  coins: number;
  score: number;
  lives: number;
  /** Elapsed level time, ms. */
  timeMs: number;
  /** Deaths during this level attempt(s). */
  deaths: number;
  /** Shards collected / available in the level. */
  shards: number;
  shardsTotal: number;
}
