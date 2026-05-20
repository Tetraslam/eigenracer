import type { SeededRng } from './rng';
import type { BiomeId, ObstacleKind, ObstaclePlacement, TrackPoint } from './types';

const BIOME_OBSTACLES: Record<BiomeId, ObstacleKind[]> = {
  neon_city: ['energy_barrier', 'boost_gate', 'wormhole', 'debris_cluster'],
  volcanic: ['lava_geyser', 'meteor_field', 'gravity_well', 'debris_cluster'],
  ice_ring: ['ice_shard', 'boost_gate', 'gravity_well', 'crystal_spire'],
  crystal_cavern: ['crystal_spire', 'energy_barrier', 'wormhole', 'boost_gate'],
  toxic_jungle: ['toxic_cloud', 'gravity_well', 'debris_cluster', 'boost_gate'],
  desert_dunes: ['meteor_field', 'debris_cluster', 'boost_gate', 'gravity_well'],
  asteroid_belt: ['meteor_field', 'debris_cluster', 'gravity_well', 'wormhole'],
  ocean_depths: ['toxic_cloud', 'crystal_spire', 'boost_gate', 'gravity_well'],
  aurora_tundra: ['ice_shard', 'boost_gate', 'wormhole', 'energy_barrier'],
  quantum_void: ['wormhole', 'energy_barrier', 'gravity_well', 'meteor_field'],
};

const ALL_OBSTACLES: ObstacleKind[] = [
  'crystal_spire',
  'meteor_field',
  'boost_gate',
  'gravity_well',
  'lava_geyser',
  'ice_shard',
  'toxic_cloud',
  'energy_barrier',
  'wormhole',
  'debris_cluster',
];

export function generateObstacles(
  rng: SeededRng,
  biome: BiomeId,
  track: TrackPoint[],
  density: number,
): ObstaclePlacement[] {
  const pool = [...BIOME_OBSTACLES[biome], ...rng.shuffle([...ALL_OBSTACLES]).slice(0, 2)];
  const obstacles: ObstaclePlacement[] = [];
  const count = Math.floor(track.length * density * 0.08);

  for (let i = 0; i < count; i++) {
    const idx = rng.nextInt(5, track.length - 6);
    const point = track[idx]!;
    const kind = rng.pick(pool);
    const side = rng.chance(0.5) ? 1 : -1;
    const offset = point.width * (0.6 + rng.next() * 0.8) * side;

    obstacles.push({
      kind,
      position: {
        x: point.position.x + point.normal.x * offset,
        y: point.position.y + rng.gaussian(0, 2),
        z: point.position.z + point.normal.z * offset,
      },
      rotation: rng.next() * Math.PI * 2,
      scale: 0.6 + rng.next() * 1.4,
      hazardStrength: kind === 'boost_gate' ? -0.5 : 0.3 + rng.next() * 0.7,
    });
  }

  return obstacles;
}
