export interface GhostFrame {
  t: number;
  x: number;
  y: number;
  z: number;
  rot: number;
}

export function sampleGhostAt(frames: GhostFrame[], elapsed: number): GhostFrame | null {
  if (frames.length === 0) return null;
  if (elapsed <= frames[0]!.t) return frames[0]!;
  if (elapsed >= frames[frames.length - 1]!.t) return frames[frames.length - 1]!;

  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i]!;
    const b = frames[i + 1]!;
    if (elapsed >= a.t && elapsed <= b.t) {
      const u = (elapsed - a.t) / (b.t - a.t);
      return {
        t: elapsed,
        x: a.x + (b.x - a.x) * u,
        y: a.y + (b.y - a.y) * u,
        z: a.z + (b.z - a.z) * u,
        rot: a.rot + (b.rot - a.rot) * u,
      };
    }
  }

  return frames[frames.length - 1]!;
}
