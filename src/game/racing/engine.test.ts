import { describe, expect, it } from 'vitest';
import { generateWorld } from '../procgen';
import { RaceEngine } from './engine';
import type { RacerState } from './types';

function makeRacer(id: string): RacerState {
  return {
    id,
    name: id,
    kind: 'human',
    color: '#00f5ff',
    position: { x: 0, y: 0, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    rotation: 0,
    trackProgress: 0,
    lap: 0,
    finished: false,
    finishTime: null,
    lapTimes: [],
    rank: 1,
    boostEnergy: 100,
    isPlayer: id === 'p1',
    lastTrackIndex: 0,
  };
}

describe('RaceEngine', () => {
  it('counts down before racing', () => {
    const world = generateWorld({ seed: 1 });
    const engine = new RaceEngine(world, [makeRacer('p1')], {
      lapCount: 2,
      maxRacers: 8,
      countdownSeconds: 3,
    });

    const snap = engine.tick(1);
    expect(snap.phase).toBe('countdown');
    expect(snap.countdown).toBeLessThan(3);
  });

  it('transitions to racing after countdown', () => {
    const world = generateWorld({ seed: 2 });
    const engine = new RaceEngine(world, [makeRacer('p1')], {
      lapCount: 2,
      maxRacers: 8,
      countdownSeconds: 1,
    });

    engine.tick(1.5);
    const snap = engine.tick(0.016);
    expect(snap.phase).toBe('racing');
  });

  it('assigns ranks during race', () => {
    const world = generateWorld({ seed: 3 });
    const racers = [makeRacer('p1'), makeRacer('p2')];
    const engine = new RaceEngine(world, racers, {
      lapCount: 1,
      maxRacers: 8,
      countdownSeconds: 0,
    });

    engine.setInput('p1', { throttle: 1, steer: 0, boost: false });
    engine.setInput('p2', { throttle: 0.5, steer: 0, boost: false });

    for (let i = 0; i < 60; i++) engine.tick(0.05);
    const snap = engine.tick(0.05);
    const ranks = new Set(snap.racers.map((r) => r.rank));
    expect(ranks.size).toBe(2);
  });
});
