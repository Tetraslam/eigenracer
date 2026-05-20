import type { GeneratedWorld } from '../procgen';
import { applyObstacleForces, updateRacerPhysics } from './physics';
import type { RaceConfig, RacePhase, RaceSnapshot, RacerInput, RacerState } from './types';

export class RaceEngine {
  private phase: RacePhase = 'countdown';
  private elapsed = 0;
  private countdown: number;
  private racers: RacerState[] = [];
  private inputs = new Map<string, RacerInput>();
  private excluded = new Set<string>();
  private world: GeneratedWorld;

  setExcludedIds(ids: string[]): void {
    this.excluded = new Set(ids);
  }
  constructor(world: GeneratedWorld, racers: RacerState[], config: RaceConfig) {
    this.world = world;
    this.racers = racers;
    this.countdown = config.countdownSeconds;
    for (const r of racers) {
      this.inputs.set(r.id, { throttle: 0, steer: 0, boost: false });
    }
  }

  setInput(id: string, input: RacerInput): void {
    this.inputs.set(id, input);
  }

  getWorld(): GeneratedWorld {
    return this.world;
  }

  tick(dt: number): RaceSnapshot {
    this.elapsed += dt;

    if (this.phase === 'countdown') {
      this.countdown -= dt;
      if (this.countdown <= 0) {
        this.phase = 'racing';
        this.countdown = 0;
      }
      return this.snapshot();
    }

    if (this.phase === 'racing') {
      for (const racer of this.racers) {
        if (racer.finished || this.excluded.has(racer.id)) continue;
        const input = this.inputs.get(racer.id) ?? { throttle: 0, steer: 0, boost: false };
        updateRacerPhysics(racer, input, this.world, dt, this.elapsed);
        applyObstacleForces(racer, this.world, dt);
      }

      this.updateRanks();

      const player = this.racers.find((r) => r.isPlayer);
      const allFinished = this.racers.every((r) => r.finished);
      const playerDone = player?.finished ?? false;
      const timedOut = this.elapsed > 180;

      if (allFinished || playerDone || timedOut) {
        this.phase = 'finished';
      }
    }

    return this.snapshot();
  }

  private updateRanks(): void {
    const sorted = [...this.racers].sort((a, b) => {
      const progA = a.lap + a.trackProgress + (a.finished ? 100 : 0);
      const progB = b.lap + b.trackProgress + (b.finished ? 100 : 0);
      return progB - progA;
    });
    sorted.forEach((r, i) => {
      r.rank = i + 1;
    });
  }

  private snapshot(): RaceSnapshot {
    const leader = [...this.racers].sort((a, b) => b.rank - a.rank)[0];
    return {
      phase: this.phase,
      elapsed: this.elapsed,
      countdown: Math.max(0, this.countdown),
      racers: this.racers,
      leaderId: leader?.id ?? null,
    };
  }
}
