import type { TrackPoint, Vec3 } from '../procgen';

export function nearestTrackIndex(track: TrackPoint[], pos: Vec3): number {
  let best = 0;
  let bestDist = Infinity;
  const step = Math.max(1, Math.floor(track.length / 120));
  for (let i = 0; i < track.length; i += step) {
    const p = track[i]!.position;
    const d = (p.x - pos.x) ** 2 + (p.y - pos.y) ** 2 + (p.z - pos.z) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

/** Detect lap completion when spline index wraps forward across start line. */
export function updateLapProgress(
  track: TrackPoint[],
  racer: {
    position: Vec3;
    lap: number;
    trackProgress: number;
    lastTrackIndex: number;
    finished: boolean;
    finishTime: number | null;
    lapTimes: number[];
  },
  lapCount: number,
  elapsed: number,
): void {
  const idx = nearestTrackIndex(track, racer.position);
  const len = track.length;
  const wrapThreshold = Math.floor(len * 0.15);

  if (
    racer.lastTrackIndex > len - wrapThreshold &&
    idx < wrapThreshold &&
    racer.lap < lapCount
  ) {
    racer.lapTimes.push(elapsed);
    racer.lap++;
  }

  racer.lastTrackIndex = idx;
  racer.trackProgress = idx / len;

  if (racer.lap >= lapCount && !racer.finished) {
    racer.finished = true;
    racer.finishTime = elapsed;
  }
}

export function totalRaceProgress(lap: number, trackProgress: number, lapCount: number): number {
  return (lap + trackProgress) / lapCount;
}
