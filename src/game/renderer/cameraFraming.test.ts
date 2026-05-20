import { describe, expect, it } from 'vitest';
import { computeChaseCamera, computeStartGridCamera } from './cameraFraming';

const bounds = {
  center: { x: 0, y: 10, z: 0 },
  span: 200,
  minY: 0,
  maxY: 40,
};

describe('computeStartGridCamera', () => {
  it('frames multiple grid slots', () => {
    const racers = [
      { x: 100, y: 12, z: 0 },
      { x: 108, y: 12, z: 0 },
      { x: 116, y: 12, z: 0 },
    ];
    const frame = computeStartGridCamera(racers, 120, bounds);
    expect(frame.position.y).toBeGreaterThan(12);
    expect(frame.position.z).toBeGreaterThan(0);
    expect(frame.lookAt.y).toBeGreaterThan(10);
  });
});

describe('computeChaseCamera', () => {
  it('places camera behind racer', () => {
    const frame = computeChaseCamera(0, 10, 0, 0, 100, 'chase');
    expect(frame.position.z).toBeLessThan(0);
    expect(frame.lookAt.z).toBeGreaterThanOrEqual(0);
  });
});
