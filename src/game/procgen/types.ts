export type BiomeId =
  | 'neon_city'
  | 'volcanic'
  | 'ice_ring'
  | 'crystal_cavern'
  | 'toxic_jungle'
  | 'desert_dunes'
  | 'asteroid_belt'
  | 'ocean_depths'
  | 'aurora_tundra'
  | 'quantum_void';

export type TrackTopology =
  | 'circuit'
  | 'figure_eight'
  | 'spiral_ascent'
  | 'canyon_run'
  | 'sky_bridge'
  | 'hollow_torus'
  | 'switchback'
  | 'orbital_loop';

export type WeatherId =
  | 'clear'
  | 'meteor_shower'
  | 'aurora_storm'
  | 'toxic_haze'
  | 'solar_flare'
  | 'void_rain'
  | 'dust_storm'
  | 'ice_crystals'
  | 'neon_downpour'
  | 'gravity_surge';

export interface CelestialBody {
  kind: 'moon' | 'ring' | 'twin_sun' | 'nebula';
  color: string;
  scale: number;
  orbitSpeed: number;
  tilt: number;
}

export type ObstacleKind =
  | 'crystal_spire'
  | 'meteor_field'
  | 'boost_gate'
  | 'gravity_well'
  | 'lava_geyser'
  | 'ice_shard'
  | 'toxic_cloud'
  | 'energy_barrier'
  | 'wormhole'
  | 'debris_cluster';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface TrackPoint {
  position: Vec3;
  tangent: Vec3;
  normal: Vec3;
  width: number;
  banking: number;
  progress: number;
}

export interface ObstaclePlacement {
  kind: ObstacleKind;
  position: Vec3;
  rotation: number;
  scale: number;
  hazardStrength: number;
}

export interface PropPlacement {
  kind: 'tree' | 'rock' | 'spire' | 'coral' | 'cactus' | 'crystal' | 'ruin' | 'satellite';
  position: Vec3;
  scale: number;
  hue: number;
}

export interface BiomePalette {
  id: BiomeId;
  name: string;
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  ground: string;
  track: string;
  trackEdge: string;
  accent: string;
  emissive: string;
  ambientIntensity: number;
  sunColor: string;
  sunIntensity: number;
  particleColor: string;
  gravity: number;
  friction: number;
}

export interface GeneratedWorld {
  seed: number;
  seedLabel: string;
  biome: BiomePalette;
  weather: WeatherId;
  celestials: CelestialBody[];
  topology: TrackTopology;
  planetRadius: number;
  trackLength: number;
  lapCount: number;
  points: TrackPoint[];
  obstacles: ObstaclePlacement[];
  props: PropPlacement[];
  startPositions: Vec3[];
  difficulty: number;
  featureTags: string[];
}
