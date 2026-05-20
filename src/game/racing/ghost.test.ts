import { describe, expect, it } from 'vitest';
import { sampleGhostAt } from './ghost';

describe('sampleGhostAt', () => {
  const frames = [
    { t: 0, x: 0, y: 0, z: 0, rot: 0 },
    { t: 10, x: 10, y: 0, z: 0, rot: 1 },
  ];

  it('interpolates between frames', () => {
    const s = sampleGhostAt(frames, 5)!;
    expect(s.x).toBeCloseTo(5);
    expect(s.t).toBe(5);
  });

  it('clamps to ends', () => {
    expect(sampleGhostAt(frames, -1)?.x).toBe(0);
    expect(sampleGhostAt(frames, 99)?.x).toBe(10);
  });
});
