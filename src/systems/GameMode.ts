import type { Difficulty, GameMode } from '@/types';
import { save, type SaveManager } from '@/systems/SaveManager';

/** The slice of SaveManager this module needs; lets tests pass a tiny fake. */
export type ModeStore = Pick<SaveManager, 'lastMode' | 'difficulty' | 'rememberMode'>;

const DIFFICULTIES: readonly Difficulty[] = ['easy', 'normal', 'hard'];

/**
 * One source of truth for Solo/Duo and the Duo difficulty.
 *
 * The values are read back from the save store instead of being cached, so
 * "erase progress" on the title screen also resets the remembered mode. The
 * store is injectable for Node tests.
 */
export class GameModeManager {
  constructor(private store: ModeStore = save) {}

  get mode(): GameMode {
    return this.store.lastMode;
  }

  get difficulty(): Difficulty {
    return this.store.difficulty;
  }

  get isDuo(): boolean {
    return this.mode === 'duo';
  }

  /** Small label for the Level Select header. */
  get label(): string {
    return this.isDuo ? `DUO · ${this.difficulty.toUpperCase()}` : 'SOLO';
  }

  setMode(mode: GameMode): void {
    this.store.rememberMode(mode, this.difficulty);
  }

  setDifficulty(difficulty: Difficulty): void {
    this.store.rememberMode(this.mode, difficulty);
  }

  set(mode: GameMode, difficulty: Difficulty): void {
    this.store.rememberMode(mode, difficulty);
  }

  reset(): void {
    this.store.rememberMode('solo', 'normal');
  }

  static indexOf(difficulty: Difficulty): number {
    return Math.max(0, DIFFICULTIES.indexOf(difficulty));
  }

  static difficultyAt(index: number): Difficulty {
    const wrapped = ((index % DIFFICULTIES.length) + DIFFICULTIES.length) % DIFFICULTIES.length;
    return DIFFICULTIES[wrapped];
  }

  static get difficulties(): readonly Difficulty[] {
    return DIFFICULTIES;
  }
}

export const gameMode = new GameModeManager();
