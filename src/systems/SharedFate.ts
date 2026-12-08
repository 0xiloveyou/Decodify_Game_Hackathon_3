/**
 * Shared-fate rule — pure and Phaser-free.
 *
 * In Duo the pair is one team: a hit, a pit fall or a snapped chain costs one
 * shared life for both. Only the *cause* differs, which the scene uses for the
 * toast and SFX.
 */

export type TeamDeathCause = 'p1' | 'p2' | 'fall' | 'snap';

export interface TeamState {
  p1Alive: boolean;
  p2Alive: boolean;
  p1Y: number;
  p2Y: number;
  /** Below this world Y the team is considered fallen out of the level. */
  killY: number;
  chainSnapped: boolean;
}

export interface TeamFate {
  dead: boolean;
  cause: TeamDeathCause | null;
}

/**
 * Deterministic priority: snap > fall > a specific player's death.
 * Returns `dead: false` only when both players are alive, above `killY`, and
 * the chain is intact.
 */
export function shouldTeamDie(state: TeamState): TeamFate {
  if (state.chainSnapped) return { dead: true, cause: 'snap' };
  if (state.p1Y > state.killY || state.p2Y > state.killY) {
    return { dead: true, cause: 'fall' };
  }
  if (!state.p1Alive) return { dead: true, cause: 'p1' };
  if (!state.p2Alive) return { dead: true, cause: 'p2' };
  return { dead: false, cause: null };
}
