import type { SeededRng } from './rng';
import type { TrackPoint, TrackTopology, Vec3 } from './types';

function vec3(x: number, y: number, z: number): Vec3 {
  return { x, y, z };
}

function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function scale(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function catmull(p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, t: number): Vec3 {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
    z:
      0.5 *
      (2 * p1.z +
        (-p0.z + p2.z) * t +
        (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 +
        (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3),
  };
}

function controlPointsForTopology(
  rng: SeededRng,
  topology: TrackTopology,
  radius: number,
): Vec3[] {
  const count = rng.nextInt(8, 14);
  const points: Vec3[] = [];

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    let x = Math.cos(angle) * radius;
    let z = Math.sin(angle) * radius;
    let y = 0;

    switch (topology) {
      case 'circuit':
        y = rng.gaussian(0, radius * 0.08);
        x *= 0.8 + rng.next() * 0.4;
        z *= 0.8 + rng.next() * 0.4;
        break;
      case 'figure_eight':
        x *= Math.sin(angle * 2) * 0.5 + 0.8;
        z *= Math.cos(angle * 2) * 0.5 + 0.8;
        y = Math.sin(angle * 4) * radius * 0.15;
        break;
      case 'spiral_ascent':
        y = (i / count) * radius * 0.6;
        x *= 1 - i / (count * 1.5);
        z *= 1 - i / (count * 1.5);
        break;
      case 'canyon_run':
        y = Math.abs(Math.sin(angle * 3)) * radius * 0.2 - radius * 0.1;
        x *= 1.2;
        z *= 0.6;
        break;
      case 'sky_bridge':
        y = radius * 0.25 + Math.sin(angle * 2) * radius * 0.1;
        break;
      case 'hollow_torus':
        x = Math.cos(angle) * radius;
        z = Math.sin(angle) * radius;
        y = Math.sin(angle * 3) * radius * 0.25;
        break;
      case 'switchback':
        y = Math.sin(i * 1.2) * radius * 0.35;
        x += Math.sin(i * 2.5) * radius * 0.3;
        break;
      case 'orbital_loop':
        y = Math.cos(angle * 2) * radius * 0.35;
        x *= 1.1;
        z *= 1.1;
        break;
    }

    points.push(vec3(x, y, z));
  }

  return points;
}

export function generateTrackSpline(
  rng: SeededRng,
  topology: TrackTopology,
  planetRadius: number,
  resolution: number,
): { points: TrackPoint[]; length: number } {
  const radius = planetRadius * (0.55 + rng.next() * 0.25);
  const controls = controlPointsForTopology(rng, topology, radius);
  const closed = topology !== 'canyon_run' && topology !== 'switchback';
  const samples: TrackPoint[] = [];
  let totalLength = 0;
  let prev: Vec3 | null = null;

  const segments = closed ? controls.length : controls.length - 1;
  const stepsPerSegment = Math.floor(resolution / segments);

  for (let seg = 0; seg < segments; seg++) {
    const i0 = (seg - 1 + controls.length) % controls.length;
    const i1 = seg % controls.length;
    const i2 = (seg + 1) % controls.length;
    const i3 = (seg + 2) % controls.length;

    const p0 = controls[i0]!;
    const p1 = controls[i1]!;
    const p2 = controls[i2]!;
    const p3 = controls[i3]!;

    for (let step = 0; step < stepsPerSegment; step++) {
      const t = step / stepsPerSegment;
      const pos = catmull(p0, p1, p2, p3, t);
      const posNext = catmull(p0, p1, p2, p3, Math.min(t + 0.02, 1));
      const tangent = normalize({
        x: posNext.x - pos.x,
        y: posNext.y - pos.y,
        z: posNext.z - pos.z,
      });
      const up = vec3(0, 1, 0);
      let normal = normalize(cross(tangent, up));
      if (Math.hypot(normal.x, normal.y, normal.z) < 0.01) {
        normal = vec3(1, 0, 0);
      }
      const banking = rng.gaussian(0, 0.15) + Math.sin(seg + t * 4) * 0.2;
      const width = planetRadius * (0.12 + rng.next() * 0.08);

      if (prev) {
        totalLength += Math.hypot(pos.x - prev.x, pos.y - prev.y, pos.z - prev.z);
      }
      prev = pos;

      samples.push({
        position: pos,
        tangent,
        normal,
        width,
        banking,
        progress: 0,
      });
    }
  }

  for (let i = 0; i < samples.length; i++) {
    samples[i]!.progress = i / samples.length;
  }

  return { points: samples, length: totalLength };
}

export function gridStartPositions(
  track: TrackPoint[],
  count: number,
  spacing: number,
): Vec3[] {
  const starts: Vec3[] = [];
  const gridCols = Math.ceil(Math.sqrt(count));

  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / gridCols);
    const col = i % gridCols;
    const p = track[Math.min(i * 3, track.length - 1)]!;
    const offset = add(
      scale(p.normal, (col - gridCols / 2) * spacing),
      scale(p.tangent, -row * spacing * 2),
    );
    starts.push(add(p.position, offset));
  }

  return starts;
}
