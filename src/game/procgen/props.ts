import type { SeededRng } from './rng';
import type { BiomeId, PropPlacement, TrackPoint } from './types';

type PropKind = PropPlacement['kind'];

const BIOME_PROPS: Record<BiomeId, PropKind[]> = {
  neon_city: ['spire', 'satellite', 'ruin'],
  volcanic: ['rock', 'spire'],
  ice_ring: ['crystal', 'rock'],
  crystal_cavern: ['crystal', 'spire', 'ruin'],
  toxic_jungle: ['tree', 'coral'],
  desert_dunes: ['cactus', 'rock', 'ruin'],
  asteroid_belt: ['rock', 'satellite', 'crystal'],
  ocean_depths: ['coral', 'crystal', 'ruin'],
  aurora_tundra: ['tree', 'crystal', 'rock'],
  quantum_void: ['spire', 'crystal', 'satellite'],
};

export function generateProps(
  rng: SeededRng,
  biome: BiomeId,
  track: TrackPoint[],
  planetRadius: number,
): PropPlacement[] {
  const kinds = BIOME_PROPS[biome];
  const props: PropPlacement[] = [];
  const count = rng.nextInt(40, 120);

  for (let i = 0; i < count; i++) {
    const point = track[rng.nextInt(0, track.length - 1)]!;
    const dist = planetRadius * (0.3 + rng.next() * 0.5);
    const angle = rng.next() * Math.PI * 2;
    const side = rng.chance(0.5) ? 1 : -1;

    props.push({
      kind: rng.pick(kinds),
      position: {
        x: point.position.x + Math.cos(angle) * dist * side,
        y: point.position.y + rng.gaussian(0, planetRadius * 0.05),
        z: point.position.z + Math.sin(angle) * dist * side,
      },
      scale: 0.5 + rng.next() * 3,
      hue: rng.next(),
    });
  }

  return props;
}
