export interface Shot {
  angleDeg: number;
  power: number;
}

export interface Velocity {
  vx: number;
  vy: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface LandingZone {
  x1: number;
  x2: number;
  y: number;
}

/** Converts an aim (20-80 degrees, power 1-10) to a launch velocity. */
export function launchVelocity(shot: Shot, maxSpeed: number): Velocity {
  const angle = (Math.max(20, Math.min(80, shot.angleDeg)) * Math.PI) / 180;
  const power = Math.max(1, Math.min(10, shot.power)) / 10;
  const speed = Math.max(0, maxSpeed) * power;
  return {
    vx: Math.cos(angle) * speed,
    vy: -Math.sin(angle) * speed,
  };
}

/** Samples a ballistic arc in world coordinates; Arcade gravity points down. */
export function samplePath(
  x0: number,
  y0: number,
  velocity: Velocity,
  gravity: number,
  dt: number,
  steps: number,
): Point[] {
  const count = Math.max(0, Math.floor(steps));
  const interval = Math.max(0, dt);
  const path: Point[] = [];
  for (let step = 1; step <= count; step++) {
    const time = step * interval;
    path.push({
      x: x0 + velocity.vx * time,
      y: y0 + velocity.vy * time + 0.5 * gravity * time * time,
    });
  }
  return path;
}

/** True if the descending arc crosses the zone's top while over its x span. */
export function landsInZone(path: readonly Point[], zone: LandingZone): boolean {
  const left = Math.min(zone.x1, zone.x2);
  const right = Math.max(zone.x1, zone.x2);
  for (let index = 1; index < path.length; index++) {
    const previous = path[index - 1];
    const current = path[index];
    if (!previous || !current || previous.y >= zone.y || current.y < zone.y) continue;
    const dy = current.y - previous.y;
    if (dy <= 0) continue;
    const fraction = (zone.y - previous.y) / dy;
    const x = previous.x + (current.x - previous.x) * fraction;
    if (x >= left && x <= right) return true;
  }
  return false;
}
