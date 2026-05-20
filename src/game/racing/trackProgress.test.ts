import { describe, expect, it } from 'vitest';
import { generateWorld } from '../procgen';
import { updateLapProgress } from './trackProgress';

describe('updateLapProgress', () => {
  it('increments lap on index wrap', () => {
    const world = generateWorld({ seed: 42 });
    const track = world.points;
    const racer = {
      position: track[0]!.position,
      lap: 0,
      trackProgress: 0,
      lastTrackIndex: track.length - 5,
      finished: false,
      finishTime: null,
      lapTimes: [] as number[],
    };

    updateLapProgress(track, racer, 3, 12.5);
    expect(racer.lap).toBe(1);
    expect(racer.lapTimes).toEqual([12.5]);
  });

  it('marks finished after required laps', () => {
    const world = generateWorld({ seed: 99 });
    const track = world.points;
    const racer = {
      position: track[0]!.position,
      lap: 2,
      trackProgress: 0.9,
      lastTrackIndex: track.length - 3,
      finished: false,
      finishTime: null,
      lapTimes: [10, 20],
    };

    updateLapProgress(track, racer, 3, 30);
    expect(racer.finished).toBe(true);
    expect(racer.finishTime).toBe(30);
  });
});
