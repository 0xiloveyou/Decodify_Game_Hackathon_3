import { SAVE_KEY } from '@/config/game';
import type { Difficulty, GameMode } from '@/types';

/** Minimal storage interface so the save system is testable in Node. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface BestEntry {
  coins: number;
  score: number;
  /** Best completion time in ms (only present after a timed completion). */
  timeMs?: number;
  /** Most shards collected in the level. */
  shards?: number;
}

export interface SaveData {
  version: 3;
  /** Level ids the player may enter. */
  unlocked: string[];
  /** Personal bests per level id. */
  best: Record<string, BestEntry>;
  /** Last chosen game mode, restored on the next session. */
  mode: GameMode;
  /** Last chosen Duo difficulty. */
  difficulty: Difficulty;
}

const DEFAULT_UNLOCKED = ['1-1'];
const MODES: readonly GameMode[] = ['solo', 'duo'];
const DIFFICULTIES: readonly Difficulty[] = ['easy', 'normal', 'hard'];

function isMode(value: unknown): value is GameMode {
  return typeof value === 'string' && (MODES as readonly string[]).includes(value);
}

function isDifficulty(value: unknown): value is Difficulty {
  return typeof value === 'string' && (DIFFICULTIES as readonly string[]).includes(value);
}

function defaultSave(): SaveData {
  return {
    version: 3,
    unlocked: [...DEFAULT_UNLOCKED],
    best: {},
    mode: 'solo',
    difficulty: 'normal',
  };
}

function detectStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined') return null;
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

/**
 * Progress persistence. Deliberately boring: one JSON blob, one version field.
 *
 * If you add fields later, bump `version` and extend `migrate()` so old saves
 * keep working instead of silently resetting a participant's progress.
 */
export class SaveManager {
  private data: SaveData;

  constructor(private storage: StorageLike | null = detectStorage()) {
    this.data = this.load();
  }

  private load(): SaveData {
    if (!this.storage) return defaultSave();
    try {
      const raw = this.storage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      return this.migrate(JSON.parse(raw) as Partial<SaveData>);
    } catch {
      return defaultSave();
    }
  }

  private migrate(raw: Partial<SaveData>): SaveData {
    // Accept v1 (starter), v2 (best time + shards) and v3 (mode + difficulty).
    // Unknown versions reset. Fields are validated individually so one bad
    // value can never wipe a whole save.
    const version = (raw as { version?: number }).version;
    if (version !== 1 && version !== 2 && version !== 3) return defaultSave();
    return {
      version: 3,
      unlocked:
        Array.isArray(raw.unlocked) && raw.unlocked.length > 0
          ? [...new Set([...DEFAULT_UNLOCKED, ...raw.unlocked])]
          : [...DEFAULT_UNLOCKED],
      best: raw.best && typeof raw.best === 'object' ? raw.best : {},
      mode: isMode(raw.mode) ? raw.mode : 'solo',
      difficulty: isDifficulty(raw.difficulty) ? raw.difficulty : 'normal',
    };
  }

  private persist(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Private mode / quota — progress simply will not persist.
    }
  }

  get snapshot(): SaveData {
    return {
      version: this.data.version,
      unlocked: [...this.data.unlocked],
      best: { ...this.data.best },
      mode: this.data.mode,
      difficulty: this.data.difficulty,
    };
  }

  get lastMode(): GameMode {
    return this.data.mode;
  }

  get difficulty(): Difficulty {
    return this.data.difficulty;
  }

  /** Remember the mode pick. Safe to call every time the player confirms. */
  rememberMode(mode: GameMode, difficulty: Difficulty): void {
    if (this.data.mode === mode && this.data.difficulty === difficulty) return;
    this.data.mode = isMode(mode) ? mode : 'solo';
    this.data.difficulty = isDifficulty(difficulty) ? difficulty : 'normal';
    this.persist();
  }

  isUnlocked(levelId: string): boolean {
    return this.data.unlocked.includes(levelId);
  }

  unlock(levelId: string): void {
    if (this.isUnlocked(levelId)) return;
    this.data.unlocked.push(levelId);
    this.persist();
  }

  /** Unlock every provided level id (used by the Level Select judge shortcut). */
  unlockAll(levelIds: string[]): void {
    let changed = false;
    for (const id of levelIds) {
      if (!this.isUnlocked(id)) {
        this.data.unlocked.push(id);
        changed = true;
      }
    }
    if (changed) this.persist();
  }

  bestFor(levelId: string): BestEntry | undefined {
    return this.data.best[levelId];
  }

  recordBest(levelId: string, entry: BestEntry): void {
    const previous = this.data.best[levelId];
    const merged: BestEntry = {
      coins: Math.max(previous?.coins ?? 0, entry.coins),
      score: Math.max(previous?.score ?? 0, entry.score),
    };
    const times = [previous?.timeMs, entry.timeMs].filter(
      (value): value is number => typeof value === 'number' && value > 0,
    );
    if (times.length > 0) merged.timeMs = Math.min(...times);
    const shards = Math.max(previous?.shards ?? 0, entry.shards ?? 0);
    if (shards > 0) merged.shards = shards;
    this.data.best[levelId] = merged;
    this.persist();
  }

  reset(): void {
    this.data = defaultSave();
    this.persist();
  }
}

export const save = new SaveManager();
