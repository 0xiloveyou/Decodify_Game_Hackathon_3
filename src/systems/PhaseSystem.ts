import type { GamePhase } from '@/types';

/** Axis-aligned rectangle in world pixels. */
export interface PhaseRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const PHASE_COOLDOWN_MS = 250;

/** The phase you get after flipping. */
export function otherPhase(phase: GamePhase): GamePhase {
  return phase === 'encrypted' ? 'decoded' : 'encrypted';
}

function intersects(a: PhaseRect, b: PhaseRect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Safety rule for Cipher Shift: refuse a shift that would put the player inside
 * a block that is about to become solid. This is the whole reason the mechanic
 * can never softlock the player, so it lives in a tiny pure function with a test.
 */
export function wouldTrap(playerRect: PhaseRect, targetBlockRects: readonly PhaseRect[]): boolean {
  return targetBlockRects.some((block) => intersects(playerRect, block));
}

export type ShiftFailure = 'cooldown' | 'blocked';

export interface ShiftResult {
  shifted: boolean;
  phase: GamePhase;
  reason?: ShiftFailure;
}

/**
 * Pure phase state machine. No Phaser import, so it runs in plain Node tests.
 *
 * `tryShift` only flips when the cooldown has elapsed *and* the destination
 * phase would not trap the player.
 */
export class PhaseSystem {
  private currentPhase: GamePhase = 'encrypted';
  private lastShiftAt = Number.NEGATIVE_INFINITY;

  get phase(): GamePhase {
    return this.currentPhase;
  }

  reset(phase: GamePhase = 'encrypted'): void {
    this.currentPhase = phase;
    this.lastShiftAt = Number.NEGATIVE_INFINITY;
  }

  tryShift(
    now: number,
    playerRect: PhaseRect | readonly PhaseRect[],
    targetBlockRects: readonly PhaseRect[],
  ): ShiftResult {
    if (now - this.lastShiftAt < PHASE_COOLDOWN_MS) {
      return { shifted: false, phase: this.currentPhase, reason: 'cooldown' };
    }
    // Duo safety: every member of the team must have room in the target phase.
    const rects: readonly PhaseRect[] = Array.isArray(playerRect)
      ? (playerRect as readonly PhaseRect[])
      : [playerRect as PhaseRect];
    if (rects.some((rect) => wouldTrap(rect, targetBlockRects))) {
      return { shifted: false, phase: this.currentPhase, reason: 'blocked' };
    }
    this.currentPhase = otherPhase(this.currentPhase);
    this.lastShiftAt = now;
    return { shifted: true, phase: this.currentPhase };
  }
}
