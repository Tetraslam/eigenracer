import { describe, expect, it } from 'vitest';
import { generateWorld } from './procgen/world';
import { computeStartGridCamera } from './renderer/cameraFraming';
import { computeTrackBounds } from './renderer/trackBounds';
import { RaceEngine, nearestTrackIndex } from './racing';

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
    const racers = world.startPositions.slice(0, 8).map((pos, i) => {
      const trackIdx = nearestTrackIndex(world.points, pos);
      const trackPt = world.points[trackIdx]!;
      return {
        id: i === 0 ? 'local-player' : `ai-${i}`,
        name: i === 0 ? 'You' : `AI ${i}`,
        kind: (i === 0 ? 'human' : 'ai') as 'human' | 'ai',
        color: '#00f5ff',
        position: {
          x: pos.x,
          y: trackPt.position.y + world.planetRadius * 0.028,
          z: pos.z,
        },
        velocity: { x: 0, y: 0, z: 0 },
        rotation: Math.atan2(trackPt.tangent.x, trackPt.tangent.z),
        trackProgress: trackPt.progress,
        lap: 0,
        finished: false,
        finishTime: null,
        lapTimes: [] as number[],
        rank: 1,
        boostEnergy: 100,
        isPlayer: i === 0,
        lastTrackIndex: trackIdx,
      };
    });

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
    expect(player!.rotation).not.toBe(0);
  });

  it('spawn rotation aligns with track tangent', () => {
    const world = generateWorld({ seed: 'ALIGN01', maxRacers: 4 });
    const start = world.startPositions[0]!;
    const idx = world.points.findIndex(
      (p) => Math.hypot(p.position.x - start.x, p.position.z - start.z) < world.planetRadius * 0.2,
    );
    expect(idx).toBeGreaterThanOrEqual(0);
    const tangent = world.points[Math.max(idx, 0)]!.tangent;
    const expected = Math.atan2(tangent.x, tangent.z);
    const engine = new RaceEngine(
      world,
      [
        {
          id: 'local-player',
          name: 'You',
          kind: 'human',
          color: '#00f5ff',
          position: { ...start, y: world.points[0]!.position.y },
          velocity: { x: 0, y: 0, z: 0 },
          rotation: expected,
          trackProgress: 0,
          lap: 0,
          finished: false,
          finishTime: null,
          lapTimes: [],
          rank: 1,
          boostEnergy: 100,
          isPlayer: true,
          lastTrackIndex: 0,
        },
      ],
      { lapCount: world.lapCount, maxRacers: 8, countdownSeconds: 3 },
    );
    expect(engine.tick(0).racers[0]!.rotation).toBeCloseTo(expected, 2);
  });
});
