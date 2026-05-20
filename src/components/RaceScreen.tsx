import { useEffect, useRef, useCallback } from 'react';
import { useGameStore } from '@/store/gameStore';
import { audioManager } from '@/game/audio/AudioManager';
import { Minimap } from './Minimap';
import { PauseOverlay } from './PauseOverlay';
import { RaceProgressBar } from './RaceProgressBar';
import { LapFlash } from './LapFlash';
import './screens.css';

export function RaceScreen() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keysRef = useRef({ up: false, down: false, left: false, right: false, boost: false });
  const lastCountdown = useRef(-1);
  const wasBoosting = useRef(false);
  const {
    raceSnapshot,
    world,
    initRaceScene,
    tickRace,
    setPlayerInput,
    goToMenu,
    togglePause,
    paused,
    cycleCameraMode,
    cameraMode,
    ghostPlayback,
  } = useGameStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    initRaceScene(canvas);
    audioManager.unlock();

    const resize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        useGameStore.getState().scene?.resize(parent.clientWidth, parent.clientHeight);
      }
    };
    resize();
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      audioManager.dispose();
    };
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

  useEffect(() => {
    const snap = raceSnapshot;
    if (!snap) return;

    if (snap.phase === 'countdown') {
      const n = Math.ceil(snap.countdown);
      if (n !== lastCountdown.current && n > 0) {
        audioManager.playCountdown(4 - n);
        lastCountdown.current = n;
      }
    }

    if (snap.phase === 'racing') {
      const player = snap.racers.find((r) => r.isPlayer);
      if (player) {
        const speed = Math.hypot(player.velocity.x, player.velocity.y, player.velocity.z);
        const boosting = keysRef.current.boost && player.boostEnergy > 0;
        audioManager.updateEngine(speed, boosting);
        if (boosting && !wasBoosting.current) audioManager.playBoost();
        wasBoosting.current = boosting;
      }
    }

    if (snap.phase === 'finished') {
      audioManager.playFinish();
      audioManager.stopEngine();
    }
  }, [raceSnapshot]);

  const onKey = useCallback((down: boolean) => (e: KeyboardEvent) => {
    if (down) audioManager.unlock();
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
      case 'Escape':
        if (down) togglePause();
        break;
      case 'KeyC':
        if (down) cycleCameraMode();
        break;
    }
  }, [togglePause, cycleCameraMode]);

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

  const setTouch = (key: keyof typeof keysRef.current, value: boolean) => {
    audioManager.unlock();
    keysRef.current[key] = value;
  };

  return (
    <div className="screen race-screen">
      <canvas ref={canvasRef} className="race-canvas" />

      <div className="hud">
        {snapshot?.phase === 'countdown' && (
          <div className="countdown">{Math.ceil(snapshot.countdown)}</div>
        )}

        {world && snapshot && (
          <Minimap world={world} racers={snapshot.racers} />
        )}

        {world && (
          <div className="world-info">
            <span className="biome">{world.biome.name}</span>
            <span className="seed">#{world.seedLabel}</span>
            <div className="tags">
              {world.featureTags.map((t, i) => (
                <span key={`${t}-${i}`} className="tag">{t}</span>
              ))}
            </div>
          </div>
        )}

        {player && snapshot?.phase === 'racing' && (
          <div className="race-stats">
            <span>Lap {Math.min(player.lap + 1, world?.lapCount ?? 3)}/{world?.lapCount}</span>
            <span>Rank {player.rank}/{snapshot.racers.length}</span>
            <RaceProgressBar
              lap={player.lap}
              trackProgress={player.trackProgress}
              lapCount={world?.lapCount ?? 3}
            />
            <div className="boost-bar">
              <div className="boost-fill" style={{ width: `${player.boostEnergy}%` }} />
            </div>
          </div>
        )}

        {player && snapshot?.phase === 'racing' && (
          <LapFlash lap={player.lap} lapCount={world?.lapCount ?? 3} />
        )}

        {snapshot?.phase === 'racing' && snapshot.elapsed < 0.6 && (
          <div className="go-flash">GO!</div>
        )}

        {ghostPlayback && snapshot?.phase === 'racing' && (
          <span className="ghost-chip">Ghost active</span>
        )}

        <span className="camera-hint">Cam: {cameraMode} (C)</span>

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

      <PauseOverlay />

      {paused && <div className="pause-dim" />}

      <div className="touch-controls">
        <button
          type="button"
          className="touch-btn steer"
          onTouchStart={() => setTouch('left', true)}
          onTouchEnd={() => setTouch('left', false)}
          onMouseDown={() => setTouch('left', true)}
          onMouseUp={() => setTouch('left', false)}
        >
          ◀
        </button>
        <button
          type="button"
          className="touch-btn boost"
          onTouchStart={() => setTouch('boost', true)}
          onTouchEnd={() => setTouch('boost', false)}
          onMouseDown={() => setTouch('boost', true)}
          onMouseUp={() => setTouch('boost', false)}
        >
          BOOST
        </button>
        <button
          type="button"
          className="touch-btn steer"
          onTouchStart={() => setTouch('right', true)}
          onTouchEnd={() => setTouch('right', false)}
          onMouseDown={() => setTouch('right', true)}
          onMouseUp={() => setTouch('right', false)}
        >
          ▶
        </button>
        <button
          type="button"
          className="touch-btn gas"
          onTouchStart={() => setTouch('up', true)}
          onTouchEnd={() => setTouch('up', false)}
          onMouseDown={() => setTouch('up', true)}
          onMouseUp={() => setTouch('up', false)}
        >
          GAS
        </button>
      </div>
    </div>
  );
}
