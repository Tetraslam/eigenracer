import type { Vec3 } from '../procgen';

export type RacerKind = 'human' | 'ai';

export interface RacerInput {
  throttle: number;
  steer: number;
  boost: boolean;
}

export interface RacerState {
  id: string;
  name: string;
  kind: RacerKind;
  color: string;
  position: Vec3;
  velocity: Vec3;
  rotation: number;
  trackProgress: number;
  lap: number;
  finished: boolean;
  finishTime: number | null;
  lapTimes: number[];
  rank: number;
  boostEnergy: number;
  isPlayer: boolean;
  lastTrackIndex: number;
}

export interface RaceConfig {
  lapCount: number;
  maxRacers: number;
  countdownSeconds: number;
}

export type RacePhase = 'countdown' | 'racing' | 'finished';

export interface RaceSnapshot {
  phase: RacePhase;
  elapsed: number;
  countdown: number;
  racers: RacerState[];
  leaderId: string | null;
}
