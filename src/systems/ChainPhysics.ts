/**
 * Chain tether maths — pure, Phaser-free, unit-tested.
 *
 * The chain is a velocity spring along the axis between the two players:
 * below `restLength` there is no force, above it both bodies are pulled
 * toward each other. Gravity and floor collision still do the rest, so a
 * grounded partner resists and an airborne one gets dragged back.
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface ChainParams {
  readonly restLength: number;
  readonly maxLength: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly snapLength: number;
  readonly maxPullSpeed: number;
}

export interface ChainVelocities {
  va: Vec2;
  vb: Vec2;
}

/** How far the chain is stretched past its rest length (never negative). */
export function stretch(a: Vec2, b: Vec2, restLength: number): number {
  return Math.max(0, distance(a, b) - restLength);
}

export function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** True once the safety net distance is exceeded (strictly greater). */
export function isSnapped(a: Vec2, b: Vec2, snapLength: number): boolean {
  return distance(a, b) > snapLength;
}

/**
 * Apply one frame of chain pull to both velocities.
 *
 * - symmetric and equal/opposite along the chain axis;
 * - saturates at `maxLength` (a fully taut chain cannot pull harder);
 * - the *added* speed is capped at `maxPullSpeed`;
 * - damping only removes separation speed, it never adds energy.
 */
export function pullVelocities(
  a: Vec2,
  b: Vec2,
  va: Vec2,
  vb: Vec2,
  params: ChainParams,
  dtSeconds: number,
): ChainVelocities {
  const unchanged = { va: { x: va.x, y: va.y }, vb: { x: vb.x, y: vb.y } };
  const dist = distance(a, b);
  if (dist < 1e-6 || dist <= params.restLength) return unchanged;

  const nx = (b.x - a.x) / dist;
  const ny = (b.y - a.y) / dist;

  const effective = Math.max(0, Math.min(dist, params.maxLength) - params.restLength);
  const dt = Math.max(0, dtSeconds);
  const pull = Math.min(effective * params.stiffness * dt, params.maxPullSpeed);

  const nextA = { x: va.x + nx * pull, y: va.y + ny * pull };
  const nextB = { x: vb.x - nx * pull, y: vb.y - ny * pull };

  // Damp the component that is stretching the chain (relative velocity > 0).
  const relative = nx * (nextB.x - nextA.x) + ny * (nextB.y - nextA.y);
  if (relative > 0) {
    const damp = Math.min(Math.max(params.damping, 0), 1) * relative * 0.5;
    nextA.x += nx * damp;
    nextA.y += ny * damp;
    nextB.x -= nx * damp;
    nextB.y -= ny * damp;
  }

  return { va: nextA, vb: nextB };
}
