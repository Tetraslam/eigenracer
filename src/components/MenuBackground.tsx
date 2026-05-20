import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { generateWorld } from '@/game/procgen';
import { buildCelestials, animateCelestials } from '@/game/renderer/celestials';
import { createSkyDome } from '@/game/renderer/sky';

/** Animated procedural backdrop for the main menu. */
export function MenuBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
    camera.position.set(0, 80, 200);

    const lights = new THREE.Group();
    scene.add(lights);

    let worldGroup = new THREE.Group();
    let sky: THREE.Mesh | null = null;
    scene.add(worldGroup);
    let previewSeed = 1;
    let swapTimer = 0;

    const disposeGroup = (g: THREE.Group) => {
      g.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          const mat = o.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
      });
    };

    const rebuild = (seed: number) => {
      scene.remove(worldGroup);
      disposeGroup(worldGroup);
      if (sky) {
        scene.remove(sky);
        sky.geometry.dispose();
        (sky.material as THREE.Material).dispose();
      }
      lights.clear();

      worldGroup = new THREE.Group();
      const world = generateWorld({ seed });
      const biome = world.biome;
      scene.background = new THREE.Color(biome.skyTop);
      sky = createSkyDome(biome.skyTop, biome.skyHorizon);
      scene.add(sky);
      scene.fog = new THREE.Fog(new THREE.Color(biome.fogColor), 50, 400);

      const planet = new THREE.Mesh(
        new THREE.SphereGeometry(world.planetRadius, 48, 48),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(biome.ground),
          metalness: 0.2,
          roughness: 0.8,
        }),
      );
      planet.position.y = -world.planetRadius * 0.2;
      worldGroup.add(planet);

      const curvePoints = world.points
        .filter((_, i) => i % 6 === 0)
        .map((p) => new THREE.Vector3(p.position.x, p.position.y, p.position.z));
      if (curvePoints.length >= 4) {
        const curve = new THREE.CatmullRomCurve3(curvePoints, true);
        worldGroup.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(curve, 120, 6, 8, true),
            new THREE.MeshStandardMaterial({
              color: new THREE.Color(biome.trackEdge),
              emissive: new THREE.Color(biome.trackEdge),
              emissiveIntensity: 0.8,
              metalness: 0.7,
              roughness: 0.2,
            }),
          ),
        );
      }

      worldGroup.add(buildCelestials(world));
      lights.add(new THREE.DirectionalLight(new THREE.Color(biome.sunColor), biome.sunIntensity));
      lights.children[0]!.position.set(60, 100, 40);
      lights.add(new THREE.AmbientLight(new THREE.Color(biome.accent), biome.ambientIntensity));
      scene.add(worldGroup);
    };

    rebuild(previewSeed);

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let t = 0;
    const loop = () => {
      const dt = 0.016;
      t += dt;
      swapTimer += dt;
      if (swapTimer > 5) {
        swapTimer = 0;
        previewSeed = (previewSeed * 16807 + 1) >>> 0;
        rebuild(previewSeed);
      }

      worldGroup.rotation.y += dt * 0.08;
      for (const child of worldGroup.children) {
        if (child.type === 'Group') animateCelestials(child as THREE.Group, dt);
      }

      camera.position.x = Math.sin(t * 0.15) * 30;
      camera.lookAt(0, 20, 0);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      renderer.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className="menu-canvas" aria-hidden />;
}
