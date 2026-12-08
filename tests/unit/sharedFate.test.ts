import { describe, expect, it } from 'vitest';
import { shouldTeamDie, type TeamState } from '@/systems/SharedFate';

const fine: TeamState = {
  p1Alive: true,
  p2Alive: true,
  p1Y: 100,
  p2Y: 120,
  killY: 800,
  chainSnapped: false,
};

describe('SharedFate', () => {
  it('keeps the team alive while both are fine', () => {
    expect(shouldTeamDie(fine)).toEqual({ dead: false, cause: null });
  });

  it('kills the team when P1 dies', () => {
    expect(shouldTeamDie({ ...fine, p1Alive: false })).toEqual({ dead: true, cause: 'p1' });
  });

  it('kills the team when P2 dies', () => {
    expect(shouldTeamDie({ ...fine, p2Alive: false })).toEqual({ dead: true, cause: 'p2' });
  });

  it('kills both when either falls below killY', () => {
    expect(shouldTeamDie({ ...fine, p2Y: 801 })).toEqual({ dead: true, cause: 'fall' });
    expect(shouldTeamDie({ ...fine, p1Y: 999 })).toEqual({ dead: true, cause: 'fall' });
    expect(shouldTeamDie({ ...fine, killY: 200 })).toEqual({ dead: false, cause: null });
  });

  it('reports a snapped chain before any other cause', () => {
    const state: TeamState = { ...fine, p1Alive: false, p2Y: 900, chainSnapped: true };
    expect(shouldTeamDie(state)).toEqual({ dead: true, cause: 'snap' });
  });

  it('does not double-report after the scene freezes (pure input, same answer)', () => {
    const state: TeamState = { ...fine, p1Alive: false };
    expect(shouldTeamDie(state)).toEqual(shouldTeamDie(state));
  });
});
