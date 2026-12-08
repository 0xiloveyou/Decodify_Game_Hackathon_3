/**
 * Duo Mode tunables. One place for the chain, overlay and (later) gates,
 * cannons and bosses, so play-testing only touches numbers.
 */
export const DUO = {
  chain: {
    /** No pull below this distance (px): five tiles of slack. */
    restLength: 160,
    /** Above this the spring is fully taut (px): nine tiles. */
    maxLength: 288,
    /** Spring strength per px of stretch. */
    stiffness: 8,
    /** 0..1 velocity damping along the chain axis. */
    damping: 0.85,
    /** Safety net: beyond this the chain snaps and the team dies (px). */
    snapLength: 420,
    /** Cap on the velocity delta one frame may add (px/s). */
    maxPullSpeed: 600,
  },
  overlay: {
    /** Reused DOM link nodes. */
    linkCount: 18,
    /** Maximum visual sag when slack (px, screen space). */
    sagMax: 60,
    /** Tension ratio (over snap) that turns the chain magenta. */
    dangerRatio: 0.75,
  },
} as const;
