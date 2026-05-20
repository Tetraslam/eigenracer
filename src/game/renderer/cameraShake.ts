import type * as THREE from 'three';

export class CameraShake {
  private intensity = 0;

  add(amount: number): void {
    this.intensity = Math.min(1.5, this.intensity + amount);
  }

  apply(camera: THREE.PerspectiveCamera, dt: number): void {
    if (this.intensity < 0.001) return;
    camera.position.x += (Math.random() - 0.5) * this.intensity * 0.8;
    camera.position.y += (Math.random() - 0.5) * this.intensity * 0.5;
    camera.position.z += (Math.random() - 0.5) * this.intensity * 0.8;
    this.intensity *= 1 - Math.min(1, dt * 6);
  }
}
