import { describe, expect, it } from 'vitest';
import { launchVelocity, landsInZone, samplePath } from '@/systems/Cannon';

describe('Cannon ballistics', () => {
  it('produces symmetric components at 45 degrees', () => {
    const velocity = launchVelocity({ angleDeg: 45, power: 10 }, 600);
    expect(velocity.vx).toBeCloseTo(velocity.vy * -1, 10);
  });

  it('increases range at higher power', () => {
    const low = launchVelocity({ angleDeg: 45, power: 4 }, 600);
    const high = launchVelocity({ angleDeg: 45, power: 8 }, 600);
    const lowRange = (low.vx * Math.abs(low.vy)) / 1900;
    const highRange = (high.vx * Math.abs(high.vy)) / 1900;
    expect(highRange).toBeGreaterThan(lowRange);
  });

  it('clamps aim values to the cannon limits', () => {
    expect(launchVelocity({ angleDeg: -20, power: 0 }, 600)).toEqual(
      launchVelocity({ angleDeg: 20, power: 1 }, 600),
    );
    expect(launchVelocity({ angleDeg: 120, power: 12 }, 600)).toEqual(
      launchVelocity({ angleDeg: 80, power: 10 }, 600),
    );
  });

  it('samples exactly the requested number of steps', () => {
    expect(samplePath(0, 0, { vx: 10, vy: -20 }, 1900, 0.1, 8)).toHaveLength(8);
    expect(samplePath(0, 0, { vx: 10, vy: -20 }, 1900, 0.1, -2)).toHaveLength(0);
  });

  it('detects descending zone crossings and rejects misses', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 10, y: 8 },
      { x: 20, y: 20 },
    ];
    expect(landsInZone(path, { x1: 11, x2: 12, y: 10 })).toBe(true);
    expect(landsInZone(path, { x1: 14, x2: 18, y: 10 })).toBe(false);
    expect(landsInZone(path, { x1: 9, x2: 11, y: -2 })).toBe(false);
  });
});
