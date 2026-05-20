import { describe, expect, it } from 'vitest';
import { lerpNetState } from './raceSync';

describe('lerpNetState', () => {
  it('interpolates position and rotation', () => {
    const current = { x: 0, y: 0, z: 0, rot: 0 };
    lerpNetState(current, {
      id: 'a',
      x: 10,
      y: 5,
      z: 10,
      rot: Math.PI / 2,
      vx: 0,
      vy: 0,
      vz: 0,
      lap: 1,
      progress: 0.5,
      rank: 1,
      finished: false,
    }, 0.5);
    expect(current.x).toBeCloseTo(5);
    expect(current.y).toBeCloseTo(2.5);
    expect(current.rot).toBeCloseTo(Math.PI / 4);
  });
});
