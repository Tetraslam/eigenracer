import { useEffect, useRef, useState } from 'react';
import { generateWorld } from '@/game/procgen';
import { WorldScene } from '@/game/renderer/WorldScene';

/** Dev visual harness: ?harness=procgen — cycle seeds and screenshot worlds. */
export function ProcgenHarness() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<WorldScene | null>(null);
  const [seed, setSeed] = useState(0);
  const [info, setInfo] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    sceneRef.current?.dispose();
    const world = generateWorld({ seed });
    setInfo(`${world.biome.name} · ${world.topology} · ${world.featureTags.join(', ')}`);

    const scene = new WorldScene(canvas, world);
    sceneRef.current = scene;
    scene.resize(window.innerWidth, window.innerHeight);

    let raf = 0;
    let t = 0;
    const loop = () => {
      t += 0.016;
      scene.camera.position.set(
        Math.cos(t * 0.2) * world.planetRadius,
        world.planetRadius * 0.4,
        Math.sin(t * 0.2) * world.planetRadius,
      );
      scene.camera.lookAt(0, 0, 0);
      scene.render(0.016);
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      scene.dispose();
    };
  }, [seed]);

  return (
    <div className="harness" data-testid="procgen-harness">
      <canvas ref={canvasRef} style={{ width: '100vw', height: '100vh' }} />
      <div className="harness-ui">
        <p>{info}</p>
        <p>Seed: {seed}</p>
        <button type="button" onClick={() => setSeed((s) => s + 1)}>
          Next World
        </button>
        <button type="button" onClick={() => setSeed(Math.floor(Math.random() * 1e9))}>
          Random
        </button>
      </div>
      <style>{`
        .harness { position: relative; width: 100vw; height: 100vh; background: #000; }
        .harness-ui {
          position: absolute; bottom: 1rem; left: 1rem;
          background: rgba(0,0,0,0.7); padding: 1rem; border-radius: 8px;
          font-family: monospace; color: #0ff;
        }
        .harness-ui button { margin-right: 0.5rem; margin-top: 0.5rem; }
      `}</style>
    </div>
  );
}
