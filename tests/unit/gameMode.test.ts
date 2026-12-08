import { describe, expect, it } from 'vitest';
import { GameModeManager, type ModeStore } from '@/systems/GameMode';
import type { Difficulty, GameMode } from '@/types';

function fakeStore(mode: GameMode = 'solo', difficulty: Difficulty = 'normal'): ModeStore {
  const state = { mode, difficulty };
  return {
    get lastMode() {
      return state.mode;
    },
    get difficulty() {
      return state.difficulty;
    },
    rememberMode(next: GameMode, nextDifficulty: Difficulty) {
      state.mode = next;
      state.difficulty = nextDifficulty;
    },
  };
}

describe('GameModeManager', () => {
  it('defaults to solo / normal', () => {
    const manager = new GameModeManager(fakeStore());
    expect(manager.mode).toBe('solo');
    expect(manager.difficulty).toBe('normal');
    expect(manager.isDuo).toBe(false);
    expect(manager.label).toBe('SOLO');
  });

  it('sets the mode without losing the chosen difficulty', () => {
    const manager = new GameModeManager(fakeStore('solo', 'hard'));
    manager.setMode('duo');
    expect(manager.mode).toBe('duo');
    expect(manager.difficulty).toBe('hard');
    expect(manager.label).toBe('DUO · HARD');
  });

  it('sets both values and resets to the defaults', () => {
    const manager = new GameModeManager(fakeStore());
    manager.set('duo', 'easy');
    expect(manager.label).toBe('DUO · EASY');

    manager.reset();
    expect(manager.mode).toBe('solo');
    expect(manager.difficulty).toBe('normal');
  });

  it('wraps difficulty indexes in both directions', () => {
    expect(GameModeManager.difficultyAt(0)).toBe('easy');
    expect(GameModeManager.difficultyAt(2)).toBe('hard');
    expect(GameModeManager.difficultyAt(3)).toBe('easy');
    expect(GameModeManager.difficultyAt(-1)).toBe('hard');
    expect(GameModeManager.indexOf('hard')).toBe(2);
  });
});
