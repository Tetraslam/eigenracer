import * as THREE from 'three';

const MAX_SPARKS = 80;

export class DriftSparks {
  private points: THREE.Points;
  private positions: Float32Array;
  private velocities: Float32Array;
  private life: Float32Array;
  private head = 0;

  constructor(private scene: THREE.Scene) {
    this.positions = new Float32Array(MAX_SPARKS * 3);
    this.velocities = new Float32Array(MAX_SPARKS * 3);
    this.life = new Float32Array(MAX_SPARKS);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.8,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.points = new THREE.Points(geo, mat);
    scene.add(this.points);
  }

  emit(x: number, y: number, z: number, color: string, intensity: number): void {
    if (intensity < 0.15) return;
    const i = this.head % MAX_SPARKS;
    this.head++;
    this.positions[i * 3] = x;
    this.positions[i * 3 + 1] = y + 0.3;
    this.positions[i * 3 + 2] = z;
    this.velocities[i * 3] = (Math.random() - 0.5) * 4 * intensity;
    this.velocities[i * 3 + 1] = Math.random() * 2;
    this.velocities[i * 3 + 2] = (Math.random() - 0.5) * 4 * intensity;
    this.life[i] = 0.4 + intensity * 0.3;
    (this.points.material as THREE.PointsMaterial).color.set(color);
  }

  update(dt: number): void {
    for (let i = 0; i < MAX_SPARKS; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      this.positions[i * 3] += this.velocities[i * 3] * dt;
      this.positions[i * 3 + 1] += this.velocities[i * 3 + 1] * dt;
      this.positions[i * 3 + 2] += this.velocities[i * 3 + 2] * dt;
    }
    (this.points.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
  }

  dispose(): void {
    this.scene.remove(this.points);
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
  }
}
