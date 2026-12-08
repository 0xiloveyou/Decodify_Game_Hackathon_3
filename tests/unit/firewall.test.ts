import { describe, expect, it } from 'vitest';
import { firewallOnAt, firewallTimeToChange, firewallWarningAt } from '@/systems/firewall';

const cycle = { on: 1000, off: 1000 };

describe('firewall timing', () => {
  it('is on for the first half of the cycle', () => {
    expect(firewallOnAt(0, cycle)).toBe(true);
    expect(firewallOnAt(999, cycle)).toBe(true);
    expect(firewallOnAt(1000, cycle)).toBe(false);
    expect(firewallOnAt(1500, cycle)).toBe(false);
    expect(firewallOnAt(2000, cycle)).toBe(true);
  });

  it('applies the offset by shifting the whole cycle', () => {
    const shifted = { on: 1000, off: 1000, offset: 500 };
    expect(firewallOnAt(0, shifted)).toBe(true);
    expect(firewallOnAt(500, shifted)).toBe(false);
    expect(firewallOnAt(1500, shifted)).toBe(true);
  });

  it('warns only in the last moments of the safe window', () => {
    expect(firewallWarningAt(900, cycle)).toBe(false);
    expect(firewallWarningAt(1750, cycle)).toBe(true);
    expect(firewallWarningAt(1999, cycle)).toBe(true);
    expect(firewallWarningAt(0, cycle)).toBe(false);
  });

  it('never allows a zero-length phase', () => {
    const tiny = { on: 0, off: 0 };
    expect(firewallOnAt(0, tiny)).toBe(true);
    expect(firewallOnAt(199, tiny)).toBe(true);
    expect(firewallOnAt(200, tiny)).toBe(false);
  });

  it('reports time until the next state change', () => {
    expect(firewallTimeToChange(300, cycle)).toBe(700);
    expect(firewallTimeToChange(1500, cycle)).toBe(500);
    expect(firewallTimeToChange(0, cycle)).toBe(1000);
  });

  it('handles negative offsets without going NaN', () => {
    const negative = { on: 500, off: 500, offset: -250 };
    expect(firewallOnAt(-500, negative)).toBe(true);
    expect(firewallOnAt(1000, negative)).toBe(false);
  });
});
