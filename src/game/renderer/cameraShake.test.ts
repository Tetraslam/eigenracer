import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CameraShake } from './cameraShake';

describe('CameraShake', () => {
  it('decays intensity over time', () => {
    const shake = new CameraShake();
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(0, 0, 0);
    shake.add(1);
    shake.apply(cam, 0.5);
    shake.apply(cam, 0.5);
    expect(cam.position.length()).toBeLessThan(2);
  });
});
