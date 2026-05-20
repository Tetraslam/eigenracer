import type { GeneratedWorld, TrackPoint, Vec3 } from '../procgen';
import type { RacerInput, RacerState } from './types';

const MAX_SPEED = 85;
const BOOST_MULT = 1.55;
const STEER_RATE = 2.8;
const DRAG = 0.985;

function hypot3(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function scale(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

function nearestTrackIndex(track: TrackPoint[], pos: Vec3): number {
  let best = 0;
  let bestDist = Infinity;
  const step = Math.max(1, Math.floor(track.length / 80));
  for (let i = 0; i < track.length; i += step) {
    const p = track[i]!.position;
    const d = (p.x - pos.x) ** 2 + (p.y - pos.y) ** 2 + (p.z - pos.z) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

export function updateRacerPhysics(
  racer: RacerState,
  input: RacerInput,
  world: GeneratedWorld,
  dt: number,
): void {
  const track = world.points;
  const idx = nearestTrackIndex(track, racer.position);
  const point = track[idx]!;
  const biome = world.biome;

  const targetRot = Math.atan2(point.tangent.x, point.tangent.z);
  let rotDiff = targetRot - racer.rotation;
  while (rotDiff > Math.PI) rotDiff -= Math.PI * 2;
  while (rotDiff < -Math.PI) rotDiff += Math.PI * 2;
  racer.rotation += rotDiff * STEER_RATE * dt + input.steer * 1.5 * dt;

  const speed = hypot3(racer.velocity);
  const maxSpd = MAX_SPEED * (input.boost && racer.boostEnergy > 0 ? BOOST_MULT : 1);
  const accel = input.throttle * biome.gravity * 2.2;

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
  racer.position = add(racer.position, scale(racer.velocity, dt));

  const offTrack =
    Math.hypot(
      racer.position.x - point.position.x,
      racer.position.z - point.position.z,
    ) > point.width * 1.2;
  if (offTrack) {
    racer.velocity = scale(racer.velocity, 0.92);
  }

  const progress = idx / track.length;
  if (progress < racer.trackProgress - 0.4) {
    racer.lap++;
  }
  racer.trackProgress = progress;

  if (racer.lap >= world.lapCount && !racer.finished) {
    racer.finished = true;
  }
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
        x: (dx / dist) * -strength * 40 * dt,
        y: 0,
        z: (dz / dist) * -strength * 40 * dt,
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
