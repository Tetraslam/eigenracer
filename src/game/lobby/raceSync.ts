/** Network payloads for live multiplayer race sync. */

export interface RacerNetState {
  id: string;
  x: number;
  y: number;
  z: number;
  rot: number;
  vx: number;
  vy: number;
  vz: number;
  lap: number;
  progress: number;
  rank: number;
  finished: boolean;
}

export interface RaceSyncPayload {
  serverTime: number;
  racers: RacerNetState[];
}

export interface RaceUpdatePayload {
  racer: RacerNetState;
}

export function lerpNetState(
  current: { x: number; y: number; z: number; rot: number },
  target: RacerNetState,
  alpha: number,
): void {
  current.x += (target.x - current.x) * alpha;
  current.y += (target.y - current.y) * alpha;
  current.z += (target.z - current.z) * alpha;
  let dr = target.rot - current.rot;
  while (dr > Math.PI) dr -= Math.PI * 2;
  while (dr < -Math.PI) dr += Math.PI * 2;
  current.rot += dr * alpha;
}
