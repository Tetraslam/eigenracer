import { describe, expect, it } from 'vitest';
import { generateWorld } from './procgen/world';
import { computeStartGridCamera } from './renderer/cameraFraming';
import { computeTrackBounds } from './renderer/trackBounds';
import { RaceEngine } from './racing';

describe('race start playability', () => {
  it('start grid camera sees every racer slot', () => {
    const world = generateWorld({ seed: 'PLAYTEST1', maxRacers: 8 });
    const starts = world.startPositions.slice(0, 8);
    const bounds = computeTrackBounds(world);
    const cam = computeStartGridCamera(starts, world.planetRadius, bounds);

    expect(cam.position.y).toBeGreaterThan(bounds.minY);
    expect(cam.position.z).toBeGreaterThan(starts[0]!.z);

    for (const s of starts) {
      const dist = Math.hypot(
        cam.position.x - s.x,
        cam.position.y - s.y,
        cam.position.z - s.z,
      );
      expect(dist).toBeLessThan(world.planetRadius * 3);
    }
  });

  it('quick-race engine spawns player + AI with valid positions', () => {
    const world = generateWorld({ seed: 0x1234, maxRacers: 8 });
    const racers = world.startPositions.slice(0, 8).map((pos, i) => ({
      id: i === 0 ? 'local-player' : `ai-${i}`,
      name: i === 0 ? 'You' : `AI ${i}`,
      kind: (i === 0 ? 'human' : 'ai') as 'human' | 'ai',
      color: '#00f5ff',
      position: { ...pos },
      velocity: { x: 0, y: 0, z: 0 },
      rotation: 0,
      trackProgress: 0,
      lap: 0,
      finished: false,
      finishTime: null,
      lapTimes: [] as number[],
      rank: 1,
      boostEnergy: 100,
      isPlayer: i === 0,
      lastTrackIndex: 0,
    }));

    const engine = new RaceEngine(world, racers, {
      lapCount: world.lapCount,
      maxRacers: 8,
      countdownSeconds: 3,
    });
    const snap = engine.tick(0);

    expect(snap.phase).toBe('countdown');
    expect(snap.racers.length).toBeGreaterThanOrEqual(2);
    const player = snap.racers.find((r) => r.isPlayer);
    expect(player).toBeDefined();
    expect(Math.hypot(player!.position.x, player!.position.z)).toBeGreaterThan(10);
  });
});
