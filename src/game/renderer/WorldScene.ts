import * as THREE from 'three';
import type { GeneratedWorld, ObstaclePlacement, PropPlacement } from '../procgen/types';
import { animateCelestials, buildCelestials } from './celestials';
import { DriftSparks } from './DriftSparks';
import { RacerTrails } from './RacerTrails';
import { CameraShake } from './cameraShake';
import { createComposer } from './postfx';
import { createSkyDome } from './sky';
import { computeChaseCamera, computeStartGridCamera } from './cameraFraming';
import { computeTrackBounds } from './trackBounds';
import type { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';

function hexColor(hex: string): THREE.Color {
  return new THREE.Color(hex);
}

function buildTrackMesh(world: GeneratedWorld): THREE.Group {
  const group = new THREE.Group();
  const biome = world.biome;
  const avgWidth = world.points.reduce((s, p) => s + p.width, 0) / world.points.length;

  const curvePoints = world.points
    .filter((_, i) => i % 3 === 0)
    .map((p) => new THREE.Vector3(p.position.x, p.position.y, p.position.z));

  if (curvePoints.length < 4) return group;

  const curve = new THREE.CatmullRomCurve3(curvePoints, true, 'catmullrom', 0.4);

  const trackMat = new THREE.MeshStandardMaterial({
    color: hexColor(biome.track),
    metalness: 0.55,
    roughness: 0.25,
    emissive: hexColor(biome.trackEdge),
    emissiveIntensity: 0.35,
  });

  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, Math.min(world.points.length, 400), avgWidth * 0.35, 12, true),
    trackMat,
  );
  tube.receiveShadow = true;
  group.add(tube);

  const edgeMat = new THREE.MeshStandardMaterial({
    color: hexColor(biome.trackEdge),
    emissive: hexColor(biome.trackEdge),
    emissiveIntensity: 0.9,
    metalness: 0.9,
    roughness: 0.15,
  });

  const railCurve = curve.clone();
  const railInner = new THREE.Mesh(
    new THREE.TubeGeometry(railCurve, 200, 0.25, 6, true),
    edgeMat,
  );
  group.add(railInner);

  const glowMat = new THREE.MeshBasicMaterial({
    color: hexColor(biome.accent),
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
  });
  const glow = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 120, avgWidth * 0.55, 8, true),
    glowMat,
  );
  group.add(glow);

  return group;
}

function buildStartGates(world: GeneratedWorld): THREE.Group {
  const group = new THREE.Group();
  const s = Math.max(1, world.planetRadius / 100);
  const mat = new THREE.MeshStandardMaterial({
    color: hexColor(world.biome.accent),
    emissive: hexColor(world.biome.trackEdge),
    emissiveIntensity: 1,
    transparent: true,
    opacity: 0.85,
  });

  for (const pos of world.startPositions) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(5 * s, 0.3 * s, 8, 24, Math.PI), mat);
    arch.position.set(pos.x, pos.y + 4 * s, pos.z);
    arch.rotation.x = Math.PI / 2;
    group.add(arch);

    const left = new THREE.Mesh(new THREE.CylinderGeometry(0.4 * s, 0.4 * s, 8 * s, 8), mat);
    left.position.set(pos.x - 5 * s, pos.y + 4 * s, pos.z);
    group.add(left);
    const right = new THREE.Mesh(new THREE.CylinderGeometry(0.4 * s, 0.4 * s, 8 * s, 8), mat);
    right.position.set(pos.x + 5 * s, pos.y + 4 * s, pos.z);
    group.add(right);
  }

  return group;
}

/** Distant ground disc — avoids enclosing the track in a solid sphere (ships were invisible inside). */
function buildGroundDisc(world: GeneratedWorld, bounds: ReturnType<typeof computeTrackBounds>): THREE.Mesh {
  const radius = bounds.span * 0.85 + world.planetRadius * 0.25;
  const geo = new THREE.CircleGeometry(radius, 64);
  const mat = new THREE.MeshStandardMaterial({
    color: hexColor(world.biome.ground),
    metalness: 0.05,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(bounds.center.x, bounds.minY - world.planetRadius * 0.04, bounds.center.z);
  mesh.receiveShadow = true;
  return mesh;
}

function obstacleGeometry(kind: ObstaclePlacement['kind']): THREE.BufferGeometry {
  switch (kind) {
    case 'crystal_spire':
      return new THREE.OctahedronGeometry(1, 0);
    case 'meteor_field':
      return new THREE.DodecahedronGeometry(1, 0);
    case 'boost_gate':
      return new THREE.TorusGeometry(1, 0.2, 8, 16);
    case 'gravity_well':
      return new THREE.SphereGeometry(1, 16, 16);
    case 'lava_geyser':
      return new THREE.ConeGeometry(0.8, 2, 8);
    case 'ice_shard':
      return new THREE.ConeGeometry(0.5, 2.5, 4);
    case 'toxic_cloud':
      return new THREE.IcosahedronGeometry(1.2, 1);
    case 'energy_barrier':
      return new THREE.BoxGeometry(0.2, 3, 3);
    case 'wormhole':
      return new THREE.TorusKnotGeometry(0.6, 0.15, 64, 8);
    default:
      return new THREE.BoxGeometry(1, 1, 1);
  }
}

function buildObstacles(world: GeneratedWorld): THREE.Group {
  const group = new THREE.Group();
  const accent = hexColor(world.biome.accent);
  const emissive = hexColor(world.biome.emissive);

  for (const obs of world.obstacles) {
    const geo = obstacleGeometry(obs.kind);
    const isBoost = obs.kind === 'boost_gate';
    const mat = new THREE.MeshStandardMaterial({
      color: isBoost ? accent : emissive,
      emissive: isBoost ? accent : emissive,
      emissiveIntensity: isBoost ? 1.2 : 0.5,
      metalness: 0.6,
      roughness: 0.3,
      transparent: obs.kind === 'toxic_cloud',
      opacity: obs.kind === 'toxic_cloud' ? 0.7 : 1,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(obs.position.x, obs.position.y, obs.position.z);
    mesh.rotation.y = obs.rotation;
    mesh.scale.setScalar(obs.scale * 3);
    group.add(mesh);
  }

  return group;
}

function propGeometry(kind: PropPlacement['kind']): THREE.BufferGeometry {
  switch (kind) {
    case 'tree':
      return new THREE.ConeGeometry(1, 4, 6);
    case 'coral':
      return new THREE.SphereGeometry(1, 8, 6);
    case 'cactus':
      return new THREE.CapsuleGeometry(0.4, 2, 4, 8);
    case 'crystal':
      return new THREE.OctahedronGeometry(1, 0);
    case 'satellite':
      return new THREE.BoxGeometry(1.5, 0.3, 0.8);
  }
  return new THREE.DodecahedronGeometry(1, 0);
}

function buildProps(world: GeneratedWorld): THREE.Group {
  const group = new THREE.Group();
  const baseColor = hexColor(world.biome.ground).lerp(hexColor(world.biome.accent), 0.4);

  for (const prop of world.props) {
    const geo = propGeometry(prop.kind);
    const mat = new THREE.MeshStandardMaterial({
      color: baseColor.clone().offsetHSL(prop.hue * 0.1, 0, 0.1),
      roughness: 0.7,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(prop.position.x, prop.position.y, prop.position.z);
    mesh.scale.setScalar(prop.scale);
    group.add(mesh);
  }

  return group;
}

export type CameraMode = 'chase' | 'hood' | 'wide';

export class WorldScene {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  cameraMode: CameraMode = 'chase';
  private readonly worldScale: number;
  private readonly trackBounds: ReturnType<typeof computeTrackBounds>;
  private renderer: THREE.WebGLRenderer;
  private particles: THREE.Points;
  private sun: THREE.DirectionalLight;
  private ambient: THREE.AmbientLight;
  private playerLight: THREE.PointLight | null = null;
  private trackGroup: THREE.Group;
  private celestialGroup: THREE.Group;
  private trails: RacerTrails;
  private driftSparks: DriftSparks;
  private composer: EffectComposer;
  private cameraShake = new CameraShake();
  private racerMeshes = new Map<string, THREE.Group>();
  private racerColors = new Map<string, string>();
  private ghostMesh: THREE.Group | null = null;
  private cameraSnapped = false;

  constructor(canvas: HTMLCanvasElement, world: GeneratedWorld) {
    const biome = world.biome;
    this.worldScale = world.planetRadius;
    this.trackBounds = computeTrackBounds(world);
    const fogFar = this.trackBounds.span * 3 + world.planetRadius;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(hexColor(biome.fogColor), fogFar * 0.25, fogFar);
    this.scene.background = new THREE.Color(biome.skyTop);
    this.scene.add(createSkyDome(biome.skyTop, biome.skyHorizon));

    this.camera = new THREE.PerspectiveCamera(65, 1, 0.5, fogFar * 1.5);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.ambient = new THREE.AmbientLight(hexColor(biome.accent), biome.ambientIntensity + 0.35);
    this.sun = new THREE.DirectionalLight(hexColor(biome.sunColor), biome.sunIntensity + 0.4);
    this.sun.position.set(
      this.trackBounds.center.x + 120,
      this.trackBounds.maxY + 180,
      this.trackBounds.center.z + 80,
    );
    this.sun.castShadow = true;
    const hemi = new THREE.HemisphereLight(hexColor(biome.skyHorizon), hexColor(biome.ground), 0.65);
    this.scene.add(this.ambient, this.sun, hemi);

    this.scene.add(buildGroundDisc(world, this.trackBounds));
    this.trackGroup = buildTrackMesh(world);
    this.scene.add(this.trackGroup);
    this.scene.add(buildStartGates(world));
    this.scene.add(buildObstacles(world));
    this.scene.add(buildProps(world));
    this.celestialGroup = buildCelestials(world);
    this.scene.add(this.celestialGroup);
    this.trails = new RacerTrails(this.scene);
    this.driftSparks = new DriftSparks(this.scene);

    const particleGeo = new THREE.BufferGeometry();
    const count = 800;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) positions[i] = (Math.random() - 0.5) * world.planetRadius * 6;
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: hexColor(biome.particleColor),
      size: 1.5,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
    });
    this.particles = new THREE.Points(particleGeo, particleMat);
    this.scene.add(this.particles);

    const parent = canvas.parentElement;
    const initW = Math.max(canvas.clientWidth, parent?.clientWidth ?? 0, 320);
    const initH = Math.max(canvas.clientHeight, parent?.clientHeight ?? 0, 240);
    this.renderer.setSize(initW, initH);
    this.composer = createComposer(this.renderer, this.scene, this.camera, initW, initH);
  }

  createRacerMesh(id: string, color: string, isPlayer = false): THREE.Group {
    const group = new THREE.Group();
    const shipScale = Math.max(1.2, this.worldScale / 95);
    group.scale.setScalar(shipScale);

    const c = new THREE.Color(color);
    const hullMat = new THREE.MeshStandardMaterial({
      color: c,
      metalness: 0.7,
      roughness: 0.2,
      emissive: c,
      emissiveIntensity: isPlayer ? 1.1 : 0.75,
    });

    const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 3.2, 6, 12), hullMat);
    fuselage.rotation.x = Math.PI / 2;
    fuselage.position.y = 0.8;
    fuselage.castShadow = true;

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.6, 8), hullMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, 0.85, 2.4);

    const wingMat = hullMat.clone();
    const wing = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 1.2), wingMat);
    wing.position.set(0, 0.75, 0);

    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.9), wingMat);
    fin.position.set(0, 1.2, -1.8);

    const cockpit = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0xeeffff,
        metalness: 1,
        roughness: 0,
        transparent: true,
        opacity: 0.75,
      }),
    );
    cockpit.position.set(0, 1.15, 0.6);

    const glow = new THREE.Mesh(
      new THREE.TorusGeometry(1.4, 0.06, 8, 32),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85 }),
    );
    glow.rotation.x = Math.PI / 2;
    glow.position.y = 0.25;

    const pad = new THREE.Mesh(
      new THREE.RingGeometry(1.8, 2.4, 24),
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: isPlayer ? 0.9 : 0.55,
        side: THREE.DoubleSide,
      }),
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.05;

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12 * shipScale, 0.05 * shipScale, 14 * shipScale, 8),
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: isPlayer ? 0.55 : 0.35,
        blending: THREE.AdditiveBlending,
      }),
    );
    beam.position.y = 7 * shipScale;

    group.add(fuselage, nose, wing, fin, cockpit, glow, pad, beam);

    if (isPlayer) {
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      beacon.position.set(0, 2.4 * shipScale, 0);
      group.add(beacon);

      this.playerLight = new THREE.PointLight(c, 2.2, this.worldScale * 1.2, 1.4);
      this.playerLight.position.set(0, 3, 0);
      group.add(this.playerLight);
    }

    this.scene.add(group);
    this.racerMeshes.set(id, group);
    this.racerColors.set(id, color);
    this.trails.ensure(id, color);
    return group;
  }

  createGhostMesh(color: string): void {
    if (this.ghostMesh) {
      this.scene.remove(this.ghostMesh);
    }
    const group = new THREE.Group();
    group.scale.setScalar(Math.max(1.2, this.worldScale / 95));
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity: 0.35,
      emissive: new THREE.Color(color),
      emissiveIntensity: 0.5,
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 3.2, 6, 12), mat);
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.8;
    group.add(body);
    this.scene.add(group);
    this.ghostMesh = group;
  }

  updateGhost(x: number, y: number, z: number, rotation: number): void {
    if (!this.ghostMesh) return;
    this.ghostMesh.position.set(x, y, z);
    this.ghostMesh.rotation.y = rotation;
  }

  emitDrift(x: number, y: number, z: number, color: string, intensity: number): void {
    this.driftSparks.emit(x, y, z, color, intensity);
  }

  emitBoostFlash(x: number, y: number, z: number): void {
    for (let i = 0; i < 6; i++) {
      this.driftSparks.emit(x, y, z, '#00f5ff', 0.8);
    }
  }

  updateRacer(
    id: string,
    x: number,
    y: number,
    z: number,
    rotation: number,
    speed = 0,
  ): void {
    const mesh = this.racerMeshes.get(id);
    if (!mesh) return;
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotation;
    this.trails.update(id, x, y, z, speed);
  }

  /** Wide shot of the start grid so all racers are visible before GO. */
  snapCameraToStartGrid(
    racers: { position: { x: number; y: number; z: number } }[],
  ): void {
    const frame = computeStartGridCamera(
      racers.map((r) => r.position),
      this.worldScale,
      this.trackBounds,
    );
    this.camera.position.set(frame.position.x, frame.position.y, frame.position.z);
    this.camera.lookAt(frame.lookAt.x, frame.lookAt.y, frame.lookAt.z);
    this.cameraSnapped = true;
  }

  /** Instantly place camera behind the racer (race / chase). */
  snapCameraTo(x: number, y: number, z: number, rotation: number): void {
    const frame = computeChaseCamera(x, y, z, rotation, this.worldScale, this.cameraMode);
    this.camera.position.set(frame.position.x, frame.position.y, frame.position.z);
    this.camera.lookAt(frame.lookAt.x, frame.lookAt.y, frame.lookAt.z);
    this.cameraSnapped = true;
  }

  followRacer(
    x: number,
    y: number,
    z: number,
    rotation: number,
    dt: number,
    opts?: { boosting?: boolean; speed?: number; snap?: boolean },
  ): void {
    if (opts?.boosting) this.cameraShake.add(0.12);
    if ((opts?.speed ?? 0) > 50) this.cameraShake.add(0.02);

    const frame = computeChaseCamera(x, y, z, rotation, this.worldScale, this.cameraMode);
    const target = new THREE.Vector3(frame.position.x, frame.position.y, frame.position.z);

    if (opts?.snap || !this.cameraSnapped) {
      this.camera.position.copy(target);
      this.cameraSnapped = true;
    } else {
      const smooth = 1 - Math.pow(0.00008, Math.max(dt, 0.001));
      this.camera.position.lerp(target, smooth);
    }

    this.camera.lookAt(frame.lookAt.x, frame.lookAt.y, frame.lookAt.z);
    this.cameraShake.apply(this.camera, dt);
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
  }

  render(dt: number): void {
    this.particles.rotation.y += dt * 0.05;
    animateCelestials(this.celestialGroup, dt);
    this.driftSparks.update(dt);
    this.composer.render();
  }

  dispose(): void {
    this.driftSparks.dispose();
    this.trails.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    this.playerLight = null;
    this.racerMeshes.forEach((m) => this.scene.remove(m));
    this.racerMeshes.clear();
    this.racerColors.clear();
    if (this.ghostMesh) {
      this.scene.remove(this.ghostMesh);
      this.ghostMesh = null;
    }
  }
}
