import { useEffect, useRef, useCallback } from 'react';
import { useGameStore } from '@/store/gameStore';
import './screens.css';

export function RaceScreen() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keysRef = useRef({ up: false, down: false, left: false, right: false, boost: false });
  const { raceSnapshot, world, initRaceScene, tickRace, setPlayerInput, goToMenu } = useGameStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    initRaceScene(canvas);

    const resize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        const store = useGameStore.getState();
        store.scene?.resize(parent.clientWidth, parent.clientHeight);
      }
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [initRaceScene]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const k = keysRef.current;
      const throttle = (k.up ? 1 : 0) + (k.down ? -0.5 : 0);
      const steer = (k.left ? -1 : 0) + (k.right ? 1 : 0);
      setPlayerInput(Math.max(0, throttle), steer, k.boost);

      tickRace(dt);
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [tickRace, setPlayerInput]);

  const onKey = useCallback((down: boolean) => (e: KeyboardEvent) => {
    const k = keysRef.current;
    switch (e.code) {
      case 'ArrowUp':
      case 'KeyW':
        k.up = down;
        break;
      case 'ArrowDown':
      case 'KeyS':
        k.down = down;
        break;
      case 'ArrowLeft':
      case 'KeyA':
        k.left = down;
        break;
      case 'ArrowRight':
      case 'KeyD':
        k.right = down;
        break;
      case 'Space':
        k.boost = down;
        break;
    }
  }, []);

  useEffect(() => {
    const down = onKey(true);
    const up = onKey(false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [onKey]);

  const snapshot = raceSnapshot;
  const player = snapshot?.racers.find((r) => r.isPlayer);

  return (
    <div className="screen race-screen">
      <canvas ref={canvasRef} className="race-canvas" />

      <div className="hud">
        {snapshot?.phase === 'countdown' && (
          <div className="countdown">{Math.ceil(snapshot.countdown)}</div>
        )}

        {world && (
          <div className="world-info">
            <span className="biome">{world.biome.name}</span>
            <span className="seed">#{world.seedLabel}</span>
            <div className="tags">
              {world.featureTags.map((t) => (
                <span key={t} className="tag">{t}</span>
              ))}
            </div>
          </div>
        )}

        {player && snapshot?.phase === 'racing' && (
          <div className="race-stats">
            <span>Lap {Math.min(player.lap + 1, world?.lapCount ?? 3)}/{world?.lapCount}</span>
            <span>Rank {player.rank}/{snapshot.racers.length}</span>
            <div className="boost-bar">
              <div className="boost-fill" style={{ width: `${player.boostEnergy}%` }} />
            </div>
          </div>
        )}

        <div className="leaderboard">
          {snapshot?.racers
            .slice()
            .sort((a, b) => a.rank - b.rank)
            .slice(0, 5)
            .map((r) => (
              <div key={r.id} className={`lb-row ${r.isPlayer ? 'you' : ''}`}>
                <span className="lb-rank">{r.rank}</span>
                <span className="lb-dot" style={{ background: r.color }} />
                <span className="lb-name">{r.name}</span>
              </div>
            ))}
        </div>

        <button type="button" className="btn ghost hud-exit" onClick={goToMenu}>
          Exit
        </button>
      </div>
    </div>
  );
}
