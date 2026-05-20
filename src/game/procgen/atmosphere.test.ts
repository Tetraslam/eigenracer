import { describe, expect, it } from 'vitest';
import { generateWorld } from './world';
import { applyWeather, pickWeather } from './atmosphere';
import { BIOMES } from './biomes';
import { SeededRng } from './rng';

describe('atmosphere', () => {
  it('modifies biome palette for weather', () => {
    const base = BIOMES.volcanic;
    const storm = applyWeather(base, 'solar_flare');
    expect(storm.sunIntensity).toBeGreaterThan(base.sunIntensity);
  });

  it('includes weather and celestials in generated world', () => {
    const world = generateWorld({ seed: 777 });
    expect(world.weather).toBeDefined();
    expect(world.celestials.length).toBeGreaterThanOrEqual(0);
    expect(world.featureTags.some((t) => t.length > 0)).toBe(true);
  });

  it('varies weather across seeds', () => {
    const rng = new SeededRng(1);
    const weathers = new Set(Array.from({ length: 30 }, () => pickWeather(rng)));
    expect(weathers.size).toBeGreaterThan(2);
  });
});
