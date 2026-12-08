import { describe, expect, it } from 'vitest';
import {
  PHASE_COOLDOWN_MS,
  PhaseSystem,
  otherPhase,
  wouldTrap,
  type PhaseRect,
} from '@/systems/PhaseSystem';

const player: PhaseRect = { x: 100, y: 100, width: 24, height: 30 };
const block: PhaseRect = { x: 110, y: 110, width: 32, height: 32 };

describe('PhaseSystem', () => {
  it('alternates phases', () => {
    expect(otherPhase('encrypted')).toBe('decoded');
    expect(otherPhase('decoded')).toBe('encrypted');
  });

  it('detects a trapping overlap and ignores a clean one', () => {
    expect(wouldTrap(player, [block])).toBe(true);
    expect(wouldTrap(player, [{ x: 300, y: 300, width: 32, height: 32 }])).toBe(false);
  });

  it('shifts when the destination is safe', () => {
    const system = new PhaseSystem();
    const result = system.tryShift(0, player, []);
    expect(result).toEqual({ shifted: true, phase: 'decoded' });
    expect(system.phase).toBe('decoded');
  });

  it('refuses a shift that would trap the player', () => {
    const system = new PhaseSystem();
    const result = system.tryShift(0, player, [block]);
    expect(result.shifted).toBe(false);
    expect(result.reason).toBe('blocked');
    expect(system.phase).toBe('encrypted');
  });

  it('enforces the cooldown between shifts', () => {
    const system = new PhaseSystem();
    expect(system.tryShift(0, player, []).shifted).toBe(true);
    const early = system.tryShift(PHASE_COOLDOWN_MS - 1, player, []);
    expect(early.shifted).toBe(false);
    expect(early.reason).toBe('cooldown');
    expect(system.tryShift(PHASE_COOLDOWN_MS, player, []).shifted).toBe(true);
  });

  it('reset restores phase and clears cooldown', () => {
    const system = new PhaseSystem();
    system.tryShift(0, player, []);
    system.reset();
    expect(system.phase).toBe('encrypted');
    expect(system.tryShift(1, player, []).shifted).toBe(true);
  });

  it('refuses a duo shift when either player would be trapped', () => {
    const system = new PhaseSystem();
    const partner: PhaseRect = { x: 200, y: 200, width: 24, height: 30 };
    const partnerBlock: PhaseRect = { x: 190, y: 190, width: 32, height: 32 };

    const blocked = system.tryShift(0, [player, partner], [partnerBlock]);
    expect(blocked.shifted).toBe(false);
    expect(blocked.reason).toBe('blocked');
    expect(system.phase).toBe('encrypted');

    const clear = system.tryShift(1, [player, partner], []);
    expect(clear.shifted).toBe(true);
  });
});
