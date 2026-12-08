import { bus } from '@/core/EventBus';

export interface CheckpointState {
  levelId: string;
  x: number;
  y: number;
}

/**
 * Run state that must survive a scene restart: lives, coins, score.
 *
 * Kept as a module singleton on purpose — restarting the GameScene (death,
 * retry) should not wipe the run. Per-level counters (coins, shards, deaths,
 * timer, checkpoint) reset only when the *level id* changes, so an `R` restart
 * keeps the checkpoint and the death count.
 */
class GameState {
  lives = 3;
  /** Coins collected across the whole run (shown in the HUD). */
  coins = 0;
  score = 0;
  /** Coins collected in the current level (saved as the level best). */
  levelCoins = 0;
  currentLevelId = '';

  /** Cipher shards collected in the current level. */
  shards = 0;
  /** Total shards placed in the current level. */
  shardsTotal = 0;
  /** Deaths during the current level. */
  levelDeaths = 0;
  /** Wall-clock ms when the current level was first entered. */
  levelStartedAt = 0;
  /** Last activated checkpoint, or null. */
  checkpoint: CheckpointState | null = null;
  /** Saw gates solved during this level attempt; survives scene restarts. */
  readonly solvedGates = new Set<string>();

  /** Totals to restore when an attempt fails (prevents death-loop farming). */
  private attemptCoins = 0;
  private attemptScore = 0;
  private attemptLevelCoins = 0;
  private attemptShards = 0;

  startRun(levelId: string): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.currentLevelId = '';
    this.startLevel(levelId);
  }

  /** Entering a new level keeps lives/score, resets per-level counters. */
  startLevel(levelId: string, shardsTotal = 0): void {
    const changed = levelId !== this.currentLevelId;
    if (changed) {
      this.currentLevelId = levelId;
      this.levelCoins = 0;
      this.shards = 0;
      this.levelDeaths = 0;
      this.levelStartedAt = Date.now();
      this.checkpoint = null;
      this.solvedGates.clear();
      this.shardsTotal = shardsTotal;
    } else if (shardsTotal > 0) {
      this.shardsTotal = shardsTotal;
    }
    if (changed) this.captureAttempt();
    bus.emit('shards:changed', { shards: this.shards, total: this.shardsTotal });
  }

  /** Remember the totals at the current attempt start / checkpoint. */
  captureAttempt(): void {
    this.attemptCoins = this.coins;
    this.attemptScore = this.score;
    this.attemptLevelCoins = this.levelCoins;
    this.attemptShards = this.shards;
  }

  /** Roll back the run totals to the last snapshot (death / respawn). */
  restoreAttempt(): void {
    this.coins = this.attemptCoins;
    this.score = this.attemptScore;
    this.levelCoins = this.attemptLevelCoins;
    this.shards = this.attemptShards;
    bus.emit('coins:changed', { coins: this.coins });
    bus.emit('score:changed', { score: this.score });
    bus.emit('shards:changed', { shards: this.shards, total: this.shardsTotal });
  }

  addCoin(): void {
    this.coins += 1;
    this.levelCoins += 1;
    this.addScore(10);
    bus.emit('coins:changed', { coins: this.coins });
  }

  addShard(): void {
    this.shards += 1;
    this.addScore(50);
    bus.emit('shards:changed', { shards: this.shards, total: this.shardsTotal });
  }

  addScore(points: number): void {
    this.score += points;
    bus.emit('score:changed', { score: this.score });
  }

  /** Returns true when the player still has lives left. */
  loseLife(): boolean {
    this.levelDeaths += 1;
    this.lives = Math.max(0, this.lives - 1);
    bus.emit('lives:changed', { lives: this.lives });
    return this.lives > 0;
  }

  setCheckpoint(levelId: string, x: number, y: number): void {
    this.checkpoint = { levelId, x, y };
    this.captureAttempt();
    bus.emit('checkpoint:saved', { levelId, x, y });
  }

  clearCheckpoint(): void {
    this.checkpoint = null;
  }

  markGateSolved(gateId: string): void {
    this.solvedGates.add(gateId);
  }

  isGateSolved(gateId: string): boolean {
    return this.solvedGates.has(gateId);
  }

  get elapsedMs(): number {
    return this.levelStartedAt > 0 ? Date.now() - this.levelStartedAt : 0;
  }

  reset(): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.levelCoins = 0;
    this.currentLevelId = '';
    this.shards = 0;
    this.shardsTotal = 0;
    this.levelDeaths = 0;
    this.levelStartedAt = 0;
    this.checkpoint = null;
    this.solvedGates.clear();
  }
}

export const gameState = new GameState();
