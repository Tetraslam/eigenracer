import type { GeneratedWorld, Vec3 } from '../procgen';
import type { RacerInput, RacerState } from './types';
import { nearestTrackIndex, updateLapProgress } from './trackProgress';

const MAX_SPEED = 95;
const BOOST_MULT = 1.6;
const STEER_RATE = 4.2;
const DRAG = 0.989;
const TRACK_GRAVITY = 16;

function hypot3(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function scale(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

function lerpVec(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

export function updateRacerPhysics(
  racer: RacerState,
  input: RacerInput,
  world: GeneratedWorld,
  dt: number,
  elapsed: number,
): void {
  const track = world.points;
  const idx = nearestTrackIndex(track, racer.position);
  const point = track[idx]!;
  const biome = world.biome;

  const speed = hypot3(racer.velocity);
  const targetRot = Math.atan2(point.tangent.x, point.tangent.z);
  let rotDiff = targetRot - racer.rotation;
  while (rotDiff > Math.PI) rotDiff -= Math.PI * 2;
  while (rotDiff < -Math.PI) rotDiff += Math.PI * 2;
  const steerMul = speed < 25 ? 2.8 : 1.6;
  racer.rotation += rotDiff * STEER_RATE * dt + input.steer * steerMul * dt;
  const maxSpd = MAX_SPEED * (input.boost && racer.boostEnergy > 0 ? BOOST_MULT : 1);
  const accel = input.throttle * TRACK_GRAVITY;

  if (input.boost && racer.boostEnergy > 0) {
    racer.boostEnergy = Math.max(0, racer.boostEnergy - dt * 25);
  } else {
    racer.boostEnergy = Math.min(100, racer.boostEnergy + dt * 8);
  }

  const forward = {
    x: Math.sin(racer.rotation),
    y: 0,
    z: Math.cos(racer.rotation),
  };

  if (speed < maxSpd) {
    racer.velocity = add(racer.velocity, scale(forward, accel * dt));
  }

  racer.velocity = scale(racer.velocity, DRAG * biome.friction);

  const trackCenter = point.position;
  const hover = world.planetRadius * 0.028;
  const pull = 1.8 * dt;
  racer.position = lerpVec(racer.position, trackCenter, pull * 0.15);
  racer.position = add(racer.position, scale(racer.velocity, dt));
  racer.position.y = trackCenter.y + hover;

  const offTrack =
    Math.hypot(
      racer.position.x - trackCenter.x,
      racer.position.z - trackCenter.z,
    ) > point.width * 1.4;
  if (offTrack) {
    racer.velocity = scale(racer.velocity, 0.88);
    racer.position = lerpVec(racer.position, trackCenter, 0.05);
  }

  updateLapProgress(track, racer, world.lapCount, elapsed);
}

export function applyObstacleForces(
  racer: RacerState,
  world: GeneratedWorld,
  dt: number,
): void {
  for (const obs of world.obstacles) {
    const dx = racer.position.x - obs.position.x;
    const dy = racer.position.y - obs.position.y;
    const dz = racer.position.z - obs.position.z;
    const dist = Math.hypot(dx, dy, dz);
    const radius = 8 * obs.scale;

    if (dist > radius || dist < 0.01) continue;

    const strength = obs.hazardStrength * (1 - dist / radius);

    if (obs.kind === 'boost_gate') {
      racer.velocity = add(racer.velocity, {
        x: (-dx / dist) * strength * 50 * dt,
        y: 0,
        z: (-dz / dist) * strength * 50 * dt,
      });
      racer.boostEnergy = Math.min(100, racer.boostEnergy + 15);
    } else if (obs.kind === 'gravity_well') {
      racer.velocity = add(racer.velocity, {
        x: (-dx / dist) * strength * 30 * dt,
        y: (-dy / dist) * strength * 10 * dt,
        z: (-dz / dist) * strength * 30 * dt,
      });
    } else {
      racer.velocity = add(racer.velocity, {
        x: (dx / dist) * strength * 20 * dt,
        y: 0,
        z: (dz / dist) * strength * 20 * dt,
      });
    }
  }
}
