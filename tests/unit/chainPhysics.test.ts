import { describe, expect, it } from 'vitest';
import {
  distance,
  isSnapped,
  pullVelocities,
  stretch,
  type ChainParams,
  type Vec2,
} from '@/systems/ChainPhysics';

const params: ChainParams = {
  restLength: 160,
  maxLength: 288,
  stiffness: 8,
  damping: 0.85,
  snapLength: 420,
  maxPullSpeed: 600,
};

const at = (x: number, y = 0): Vec2 => ({ x, y });
const still = { x: 0, y: 0 };

describe('ChainPhysics', () => {
  it('reports no stretch at or below the rest length', () => {
    expect(stretch(at(0), at(160), 160)).toBe(0);
    expect(stretch(at(0), at(100), 160)).toBe(0);
    expect(stretch(at(0), at(220), 160)).toBeCloseTo(60);
  });

  it('pulls both bodies symmetrically toward each other', () => {
    const a = at(0);
    const b = at(260);
    const result = pullVelocities(a, b, still, still, params, 0.016);
    expect(result.va.x).toBeGreaterThan(0);
    expect(result.vb.x).toBeLessThan(0);
    expect(result.va.x).toBeCloseTo(-result.vb.x);
    expect(result.va.y).toBe(0);
    expect(result.vb.y).toBe(0);
  });

  it('grows monotonically with distance', () => {
    const near = pullVelocities(at(0), at(200), still, still, params, 0.016);
    const far = pullVelocities(at(0), at(300), still, still, params, 0.016);
    expect(far.va.x).toBeGreaterThan(near.va.x);
  });

  it('is symmetric in both axes (a diagonal chain)', () => {
    const result = pullVelocities(at(0, 0), at(120, 160), still, still, params, 0.016);
    expect(result.va.x).toBeCloseTo(-result.vb.x);
    expect(result.va.y).toBeCloseTo(-result.vb.y);
    expect(result.va.x / result.va.y).toBeCloseTo(120 / 160);
  });

  it('caps the added pull speed', () => {
    const a = at(0);
    const b = at(10_000);
    const result = pullVelocities(a, b, still, still, params, 1);
    expect(Math.hypot(result.va.x, result.va.y)).toBeLessThanOrEqual(params.maxPullSpeed + 1e-6);
    expect(Math.hypot(result.vb.x, result.vb.y)).toBeLessThanOrEqual(params.maxPullSpeed + 1e-6);
  });

  it('does not change velocities when the chain is slack', () => {
    const result = pullVelocities(at(0), at(40), { x: 10, y: 5 }, { x: -4, y: 2 }, params, 0.016);
    expect(result).toEqual({ va: { x: 10, y: 5 }, vb: { x: -4, y: 2 } });
  });

  it('damps the separation speed, never the approach speed', () => {
    const separating = pullVelocities(at(0), at(300), { x: -100, y: 0 }, { x: 100, y: 0 }, params, 0);
    expect(separating.vb.x - separating.va.x).toBeLessThan(200);

    const approaching = pullVelocities(at(0), at(300), { x: 100, y: 0 }, { x: -100, y: 0 }, params, 0);
    expect(approaching).toEqual({ va: { x: 100, y: 0 }, vb: { x: -100, y: 0 } });
  });

  it('snaps only beyond the safety distance', () => {
    expect(isSnapped(at(0), at(420), 420)).toBe(false);
    expect(isSnapped(at(0), at(420.01), 420)).toBe(true);
    expect(distance(at(0), at(3, 4))).toBe(5);
  });
});
