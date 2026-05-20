import type { GeneratedWorld, Vec3 } from '../procgen/types';

export interface TrackBounds {
  center: Vec3;
  span: number;
  minY: number;
  maxY: number;
}

/** Axis-aligned bounds of the track spline for camera + ground placement. */
export function computeTrackBounds(world: GeneratedWorld): TrackBounds {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const p of world.points) {
    const { x, y, z } = p.position;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
  }

  return {
    center: {
      x: (minX + maxX) / 2,
      y: (minY + maxY) / 2,
      z: (minZ + maxZ) / 2,
    },
    span: Math.max(maxX - minX, maxZ - minZ, maxY - minY, 1),
    minY,
    maxY,
  };
}
