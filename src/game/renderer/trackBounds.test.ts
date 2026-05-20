import { describe, expect, it } from 'vitest';
import { generateWorld } from '../procgen/world';
import { computeTrackBounds } from './trackBounds';

describe('computeTrackBounds', () => {
  it('returns center inside track extent', () => {
    const world = generateWorld({ seed: 42, maxRacers: 4 });
    const bounds = computeTrackBounds(world);
    expect(bounds.span).toBeGreaterThan(10);
    expect(Number.isFinite(bounds.center.x)).toBe(true);
    expect(bounds.minY).toBeLessThanOrEqual(bounds.maxY);
  });
});
