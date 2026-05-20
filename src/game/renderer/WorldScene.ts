import * as THREE from 'three';
import type { GeneratedWorld, ObstaclePlacement, PropPlacement } from '../procgen/types';
import { animateCelestials, buildCelestials } from './celestials';
import { RacerTrails } from './RacerTrails';
import { createSkyDome } from './sky';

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
    emissiveIntensity: 0.12,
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

function buildPlanet(world: GeneratedWorld): THREE.Mesh {
  const geo = new THREE.SphereGeometry(world.planetRadius * 1.5, 64, 64);
  const mat = new THREE.MeshStandardMaterial({
    color: hexColor(world.biome.ground),
    metalness: 0.1,
    roughness: 0.85,
    wireframe: world.biome.id === 'quantum_void',
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -world.planetRadius * 0.3;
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

export class WorldScene {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private particles: THREE.Points;
  private sun: THREE.DirectionalLight;
  private ambient: THREE.AmbientLight;
  private trackGroup: THREE.Group;
  private celestialGroup: THREE.Group;
  private trails: RacerTrails;
  private racerMeshes = new Map<string, THREE.Group>();
  private racerColors = new Map<string, string>();

  constructor(canvas: HTMLCanvasElement, world: GeneratedWorld) {
    const biome = world.biome;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(hexColor(biome.fogColor), world.planetRadius * 0.5, world.planetRadius * 4);
    this.scene.background = new THREE.Color(biome.skyTop);
    this.scene.add(createSkyDome(biome.skyTop, biome.skyHorizon));

    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 5000);
    this.camera.position.set(0, 60, 120);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.ambient = new THREE.AmbientLight(hexColor(biome.accent), biome.ambientIntensity);
    this.sun = new THREE.DirectionalLight(hexColor(biome.sunColor), biome.sunIntensity);
    this.sun.position.set(100, 200, 80);
    this.sun.castShadow = true;
    const hemi = new THREE.HemisphereLight(hexColor(biome.skyHorizon), hexColor(biome.ground), 0.45);
    this.scene.add(this.ambient, this.sun, hemi);

    this.scene.add(buildPlanet(world));
    this.trackGroup = buildTrackMesh(world);
    this.scene.add(this.trackGroup);
    this.scene.add(buildObstacles(world));
    this.scene.add(buildProps(world));
    this.celestialGroup = buildCelestials(world);
    this.scene.add(this.celestialGroup);
    this.trails = new RacerTrails(this.scene);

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
  }

  createRacerMesh(id: string, color: string): THREE.Group {
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.8, 4.5),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        metalness: 0.7,
        roughness: 0.2,
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.3,
      }),
    );
    body.position.y = 0.6;
    body.castShadow = true;

    const cockpit = new THREE.Mesh(
      new THREE.SphereGeometry(0.6, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 0.9,
        roughness: 0.1,
        transparent: true,
        opacity: 0.7,
      }),
    );
    cockpit.position.set(0, 1.1, -0.3);

    const glow = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.08, 8, 32),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.8 }),
    );
    glow.rotation.x = Math.PI / 2;
    glow.position.y = 0.2;

    group.add(body, cockpit, glow);
    this.scene.add(group);
    this.racerMeshes.set(id, group);
    this.racerColors.set(id, color);
    this.trails.ensure(id, color);
    return group;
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

  followRacer(x: number, y: number, z: number, rotation: number, dt: number): void {
    const offset = new THREE.Vector3(
      -Math.sin(rotation) * 25,
      12,
      -Math.cos(rotation) * 25,
    );
    const target = new THREE.Vector3(x, y, z).add(offset);
    this.camera.position.lerp(target, 1 - Math.pow(0.001, dt));
    this.camera.lookAt(x, y + 2, z);
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  render(dt: number): void {
    this.particles.rotation.y += dt * 0.05;
    animateCelestials(this.celestialGroup, dt);
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.trails.dispose();
    this.renderer.dispose();
    this.racerMeshes.forEach((m) => this.scene.remove(m));
    this.racerMeshes.clear();
    this.racerColors.clear();
  }
}
