import type { GeneratedWorld } from '../procgen';
import type { RacerInput, RacerState } from './types';

const AI_NAMES = [
  'Nova', 'Blitz', 'Cipher', 'Helix', 'Quasar', 'Echo', 'Flux', 'Zenith',
  'Rift', 'Pulse', 'Axiom', 'Vortex', 'Nebula', 'Spark', 'Drift', 'Ion',
];

export function createAiName(used: Set<string>, index: number): string {
  const base = AI_NAMES[index % AI_NAMES.length]!;
  if (!used.has(base)) {
    used.add(base);
    return base;
  }
  let n = 2;
  while (used.has(`${base}-${n}`)) n++;
  const name = `${base}-${n}`;
  used.add(name);
  return name;
}

export function computeAiInput(
  racer: RacerState,
  world: GeneratedWorld,
  skill: number,
  noise = Math.random(),
): RacerInput {
  const targetIdx = Math.floor(
    ((racer.trackProgress + 0.05) % 1) * world.points.length,
  );
  const target = world.points[targetIdx]!;
  const dx = target.position.x - racer.position.x;
  const dz = target.position.z - racer.position.z;
  const desired = Math.atan2(dx, dz);
  let diff = desired - racer.rotation;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  const steer = Math.max(-1, Math.min(1, diff * (2 + skill)));
  const throttle = 0.7 + skill * 0.3 + noise * 0.05;
  const boost = racer.boostEnergy > 60 && noise > 1 - 0.02 * skill;

  return { throttle, steer, boost };
}

export const AI_COLORS = [
  '#ff4466', '#44ff88', '#4488ff', '#ffcc44',
  '#ff44ff', '#44ffff', '#ff8844', '#88ff44',
];
