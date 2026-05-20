import { describe, expect, it } from 'vitest';
import { generateWorld, worldsAreDistinct } from './world';
import { BIOME_IDS } from './biomes';

describe('generateWorld', () => {
  it('generates valid world from numeric seed', () => {
    const world = generateWorld({ seed: 12345, maxRacers: 8 });
    expect(world.points.length).toBeGreaterThan(50);
    expect(world.startPositions).toHaveLength(8);
    expect(world.biome.id).toBeDefined();
    expect(BIOME_IDS).toContain(world.biome.id);
    expect(world.trackLength).toBeGreaterThan(0);
    expect(world.obstacles.length).toBeGreaterThan(0);
    expect(world.props.length).toBeGreaterThan(0);
  });

  it('is deterministic for same seed', () => {
    const a = generateWorld({ seed: 'TEST-SEED-ABC' });
    const b = generateWorld({ seed: 'TEST-SEED-ABC' });
    expect(a.seed).toBe(b.seed);
    expect(a.biome.id).toBe(b.biome.id);
    expect(a.topology).toBe(b.topology);
    expect(a.points.length).toBe(b.points.length);
    expect(a.points[0]!.position.x).toBeCloseTo(b.points[0]!.position.x);
  });

  it('generates different worlds for different seeds', () => {
    const worlds = Array.from({ length: 20 }, (_, i) => generateWorld({ seed: i * 7919 }));
    let distinctPairs = 0;
    for (let i = 0; i < worlds.length; i++) {
      for (let j = i + 1; j < worlds.length; j++) {
        if (worldsAreDistinct(worlds[i]!, worlds[j]!)) distinctPairs++;
      }
    }
    expect(distinctPairs).toBeGreaterThan(50);
  });

  it('never uses cached data — each call with no seed differs', () => {
    const a = generateWorld();
    const b = generateWorld();
    expect(a.seed).not.toBe(b.seed);
  });

  it('produces variety across biomes over many seeds', () => {
    const biomes = new Set(
      Array.from({ length: 100 }, (_, i) => generateWorld({ seed: i }).biome.id),
    );
    expect(biomes.size).toBeGreaterThanOrEqual(5);
  });

  it('honors explicit hex seed string', () => {
    const a = generateWorld({ seed: 'CAFEBABE' });
    const b = generateWorld({ seed: 'CAFEBABE' });
    expect(a.seed).toBe(b.seed);
    expect(a.biome.id).toBe(b.biome.id);
  });

  it('produces variety across topologies', () => {
    const tops = new Set(
      Array.from({ length: 100 }, (_, i) => generateWorld({ seed: i * 13 }).topology),
    );
    expect(tops.size).toBeGreaterThanOrEqual(4);
  });
});
