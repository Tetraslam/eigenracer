import { applyWeather, generateCelestials, pickWeather, weatherLabel } from './atmosphere';
import { BIOME_IDS, BIOMES } from './biomes';
import { generateObstacles } from './obstacles';
import { generateProps } from './props';
import { hashString, SeededRng } from './rng';
import { generateTrackSpline, gridStartPositions } from './track';
import type { GeneratedWorld, TrackTopology } from './types';

const TOPOLOGIES: TrackTopology[] = [
  'circuit',
  'figure_eight',
  'spiral_ascent',
  'canyon_run',
  'sky_bridge',
  'hollow_torus',
  'switchback',
  'orbital_loop',
];

export interface WorldGenOptions {
  seed?: number | string;
  maxRacers?: number;
}

function resolveSeed(seed?: number | string): number {
  if (seed === undefined) {
    return (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
  }
  if (typeof seed === 'string') {
    return hashString(seed);
  }
  return seed >>> 0;
}

/** Generates a complete race world from seed — fully deterministic, never cached. */
export function generateWorld(options: WorldGenOptions = {}): GeneratedWorld {
  const seed = resolveSeed(options.seed);
  const rng = new SeededRng(seed);
  const maxRacers = options.maxRacers ?? 8;

  const biomeId = rng.pick(BIOME_IDS);
  const baseBiome = BIOMES[biomeId];
  const weather = pickWeather(rng);
  const topology = rng.pick(TOPOLOGIES);
  const planetRadius = 80 + rng.next() * 120;
  const biome = applyWeather(baseBiome, weather);
  const celestials = generateCelestials(rng, planetRadius);
  const resolution = rng.nextInt(180, 320);
  const difficulty = 0.3 + rng.next() * 0.7;

  const { points, length } = generateTrackSpline(rng, topology, planetRadius, resolution);
  const obstacles = generateObstacles(rng, biomeId, points, difficulty);
  const props = generateProps(rng, biomeId, points, planetRadius);
  const startPositions = gridStartPositions(points, maxRacers, planetRadius * 0.06);
  const lapCount = rng.nextInt(2, 4);

  const featureTags: string[] = [
    biome.name,
    weatherLabel(weather),
    topology.replace(/_/g, ' '),
    `L${lapCount}`,
    difficulty > 0.65 ? 'hard' : difficulty > 0.45 ? 'medium' : 'easy',
  ];

  if (weather !== 'clear') featureTags.push(weather.replace(/_/g, ' '));
  if (celestials.length > 0) featureTags.push(`${celestials.length} celestial`);
  if (obstacles.some((o) => o.kind === 'wormhole')) featureTags.push('wormholes');
  if (obstacles.filter((o) => o.kind === 'boost_gate').length > 4) featureTags.push('boost-heavy');
  if (topology === 'figure_eight') featureTags.push('crossover');

  return {
    seed,
    seedLabel: seed.toString(16).toUpperCase().padStart(8, '0'),
    biome,
    weather,
    celestials,
    topology,
    planetRadius,
    trackLength: length,
    lapCount,
    points,
    obstacles,
    props,
    startPositions,
    difficulty,
    featureTags,
  };
}

export function worldsAreDistinct(a: GeneratedWorld, b: GeneratedWorld): boolean {
  if (a.seed === b.seed) return false;
  if (a.biome.id !== b.biome.id) return true;
  if (a.weather !== b.weather) return true;
  if (a.topology !== b.topology) return true;
  if (Math.abs(a.trackLength - b.trackLength) > 1) return true;
  return a.points.length !== b.points.length;
}
