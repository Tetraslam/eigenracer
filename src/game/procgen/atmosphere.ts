import type { SeededRng } from './rng';
import type { BiomePalette, CelestialBody, WeatherId } from './types';

export type { WeatherId, CelestialBody };

const WEATHER_IDS: WeatherId[] = [
  'clear',
  'meteor_shower',
  'aurora_storm',
  'toxic_haze',
  'solar_flare',
  'void_rain',
  'dust_storm',
  'ice_crystals',
  'neon_downpour',
  'gravity_surge',
];

function blendHex(base: string, tint: string, amount: number): string {
  const parse = (h: string) => ({
    r: parseInt(h.slice(1, 3), 16),
    g: parseInt(h.slice(3, 5), 16),
    b: parseInt(h.slice(5, 7), 16),
  });
  const a = parse(base);
  const b = parse(tint);
  const mix = (x: number, y: number) => Math.round(x + (y - x) * amount);
  const r = mix(a.r, b.r);
  const g = mix(a.g, b.g);
  const bl = mix(a.b, b.b);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
}

export function pickWeather(rng: SeededRng): WeatherId {
  return rng.pick(WEATHER_IDS);
}

export function applyWeather(biome: BiomePalette, weather: WeatherId): BiomePalette {
  const copy = { ...biome };
  switch (weather) {
    case 'meteor_shower':
      copy.fogColor = blendHex(biome.fogColor, '#331100', 0.4);
      copy.particleColor = '#ffaa44';
      copy.sunIntensity *= 0.7;
      break;
    case 'aurora_storm':
      copy.skyHorizon = blendHex(biome.skyHorizon, '#40ff80', 0.5);
      copy.accent = blendHex(biome.accent, '#ff40c0', 0.4);
      copy.particleColor = '#80ffc0';
      break;
    case 'toxic_haze':
      copy.fogColor = blendHex(biome.fogColor, '#40ff20', 0.55);
      copy.skyTop = blendHex(biome.skyTop, '#102010', 0.3);
      copy.friction *= 0.92;
      break;
    case 'solar_flare':
      copy.sunIntensity *= 1.6;
      copy.sunColor = '#ffffaa';
      copy.skyHorizon = blendHex(biome.skyHorizon, '#ff8800', 0.35);
      break;
    case 'void_rain':
      copy.skyTop = '#000000';
      copy.emissive = blendHex(biome.emissive, '#aa00ff', 0.5);
      copy.gravity *= 0.85;
      break;
    case 'dust_storm':
      copy.fogColor = blendHex(biome.fogColor, '#c8a060', 0.6);
      copy.ambientIntensity *= 0.7;
      break;
    case 'ice_crystals':
      copy.particleColor = '#e0ffff';
      copy.track = blendHex(biome.track, '#ffffff', 0.25);
      copy.friction *= 1.05;
      break;
    case 'neon_downpour':
      copy.trackEdge = blendHex(biome.trackEdge, '#00f5ff', 0.5);
      copy.emissive = blendHex(biome.emissive, '#ff00ff', 0.4);
      copy.particleColor = '#ff00ff';
      break;
    case 'gravity_surge':
      copy.gravity *= 1.25;
      copy.accent = blendHex(biome.accent, '#ff0044', 0.3);
      break;
    default:
      break;
  }
  return copy;
}

export function generateCelestials(rng: SeededRng, planetRadius: number): CelestialBody[] {
  const bodies: CelestialBody[] = [];
  const count = rng.nextInt(0, 3);

  for (let i = 0; i < count; i++) {
    const kind = rng.pick(['moon', 'ring', 'twin_sun', 'nebula'] as const);
    bodies.push({
      kind,
      color: `hsl(${rng.nextInt(0, 360)}, ${60 + rng.nextInt(0, 40)}%, ${50 + rng.nextInt(0, 30)}%)`,
      scale: planetRadius * (0.15 + rng.next() * 0.4),
      orbitSpeed: 0.02 + rng.next() * 0.08,
      tilt: rng.next() * Math.PI,
    });
  }

  return bodies;
}

export function weatherLabel(id: WeatherId): string {
  return id.replace(/_/g, ' ');
}
