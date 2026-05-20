import * as THREE from 'three';
import type { GeneratedWorld } from '../procgen/types';

export function buildCelestials(world: GeneratedWorld): THREE.Group {
  const group = new THREE.Group();
  const r = world.planetRadius;

  for (let i = 0; i < world.celestials.length; i++) {
    const body = world.celestials[i]!;
    const angle = body.tilt + i * 1.7;
    const dist = r * (2.5 + i * 0.8);

    switch (body.kind) {
      case 'moon': {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(body.scale, 24, 24),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(body.color),
            emissive: new THREE.Color(body.color),
            emissiveIntensity: 0.2,
          }),
        );
        mesh.position.set(Math.cos(angle) * dist, r * 0.6, Math.sin(angle) * dist);
        mesh.userData.orbitSpeed = body.orbitSpeed;
        mesh.userData.orbitRadius = dist;
        mesh.userData.orbitPhase = angle;
        group.add(mesh);
        break;
      }
      case 'ring': {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(body.scale * 2, body.scale * 0.08, 8, 64),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(body.color),
            emissive: new THREE.Color(body.color),
            emissiveIntensity: 0.4,
            transparent: true,
            opacity: 0.75,
          }),
        );
        ring.rotation.x = Math.PI / 2 + body.tilt * 0.3;
        ring.position.set(0, r * 1.2, 0);
        group.add(ring);
        break;
      }
      case 'twin_sun': {
        const sun = new THREE.Mesh(
          new THREE.SphereGeometry(body.scale * 0.5, 16, 16),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(body.color) }),
        );
        sun.position.set(dist * 0.5, r * 2, 0);
        group.add(sun);
        const sun2 = sun.clone();
        sun2.position.set(-dist * 0.4, r * 1.8, dist * 0.3);
        group.add(sun2);
        break;
      }
      case 'nebula': {
        const cloud = new THREE.Mesh(
          new THREE.SphereGeometry(body.scale * 3, 16, 16),
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(body.color),
            transparent: true,
            opacity: 0.12,
            blending: THREE.AdditiveBlending,
          }),
        );
        cloud.position.set(-dist * 0.6, r * 0.8, dist * 0.4);
        group.add(cloud);
        break;
      }
    }
  }

  return group;
}

export function animateCelestials(group: THREE.Group, dt: number): void {
  for (const child of group.children) {
    if (child.userData.orbitSpeed) {
      child.userData.orbitPhase += child.userData.orbitSpeed * dt;
      const p = child.userData.orbitPhase;
      const d = child.userData.orbitRadius;
      child.position.x = Math.cos(p) * d;
      child.position.z = Math.sin(p) * d;
    }
  }
}
