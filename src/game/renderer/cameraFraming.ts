import type { Vec3 } from '../procgen/types';
import type { TrackBounds } from './trackBounds';

export interface CameraFrame {
  position: Vec3;
  lookAt: Vec3;
}

/** Pull back to show the full start grid during countdown. */
export function computeStartGridCamera(
  racers: Vec3[],
  worldScale: number,
  bounds: TrackBounds,
): CameraFrame {
  if (racers.length === 0) {
    return {
      position: {
        x: bounds.center.x,
        y: bounds.center.y + worldScale * 0.35,
        z: bounds.center.z + worldScale * 0.55,
      },
      lookAt: { ...bounds.center },
    };
  }

  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const r of racers) {
    cx += r.x;
    cy += r.y;
    cz += r.z;
  }
  cx /= racers.length;
  cy /= racers.length;
  cz /= racers.length;

  let maxDist = 0;
  for (const r of racers) {
    maxDist = Math.max(maxDist, Math.hypot(r.x - cx, r.z - cz));
  }

  const span = Math.max(maxDist * 2.8, worldScale * 0.15, 20);
  const height = span * 0.85 + worldScale * 0.18;
  const back = span * 1.1 + worldScale * 0.25;

  return {
    position: { x: cx, y: cy + height, z: cz + back },
    lookAt: { x: cx, y: cy + worldScale * 0.02, z: cz },
  };
}

export function computeChaseCamera(
  x: number,
  y: number,
  z: number,
  rotation: number,
  worldScale: number,
  mode: 'chase' | 'hood' | 'wide',
): CameraFrame {
  let back = worldScale * 0.24;
  let up = worldScale * 0.12;
  let lookAhead = worldScale * 0.03;
  if (mode === 'hood') {
    back = worldScale * 0.07;
    up = worldScale * 0.035;
    lookAhead = worldScale * 0.09;
  } else if (mode === 'wide') {
    back = worldScale * 0.42;
    up = worldScale * 0.22;
    lookAhead = 0;
  }

  return {
    position: {
      x: x - Math.sin(rotation) * back,
      y: y + up,
      z: z - Math.cos(rotation) * back,
    },
    lookAt: {
      x: x + Math.sin(rotation) * lookAhead,
      y: y + (mode === 'hood' ? 1.5 : 2.5),
      z: z + Math.cos(rotation) * lookAhead,
    },
  };
}
