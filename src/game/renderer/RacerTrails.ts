import * as THREE from 'three';

const MAX_TRAIL = 24;

export class RacerTrails {
  private trails = new Map<string, THREE.Points>();
  private history = new Map<string, THREE.Vector3[]>();

  constructor(private scene: THREE.Scene) {}

  ensure(id: string, color: string): void {
    if (this.trails.has(id)) return;

    const positions = new Float32Array(MAX_TRAIL * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: new THREE.Color(color),
      size: 2.5,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    this.trails.set(id, points);
    this.history.set(id, []);
  }

  update(id: string, x: number, y: number, z: number, speed: number): void {
    const trail = this.trails.get(id);
    const hist = this.history.get(id);
    if (!trail || !hist) return;

    if (speed > 8) {
      hist.push(new THREE.Vector3(x, y + 0.5, z));
      if (hist.length > MAX_TRAIL) hist.shift();
    }

    const posAttr = trail.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < MAX_TRAIL; i++) {
      const h = hist[i];
      if (h) {
        posAttr.setXYZ(i, h.x, h.y, h.z);
      } else {
        posAttr.setXYZ(i, x, y, z);
      }
    }
    posAttr.needsUpdate = true;
    trail.visible = hist.length > 2;
  }

  dispose(): void {
    for (const t of this.trails.values()) {
      this.scene.remove(t);
      t.geometry.dispose();
      (t.material as THREE.Material).dispose();
    }
    this.trails.clear();
    this.history.clear();
  }
}
