import { describe, expect, it } from 'vitest';
import { generateWorld } from '../procgen';
import { computeAiInput } from './ai';
import type { RacerState } from './types';

function mockRacer(): RacerState {
  return {
    id: 'ai-0',
    name: 'Test',
    kind: 'ai',
    color: '#fff',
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
    isPlayer: false,
    lastTrackIndex: 0,
  };
}

describe('computeAiInput', () => {
  it('is deterministic for same noise', () => {
    const world = generateWorld({ seed: 1 });
    const racer = mockRacer();
    const a = computeAiInput(racer, world, 0.8, 0.42);
    const b = computeAiInput(racer, world, 0.8, 0.42);
    expect(a).toEqual(b);
  });
});
