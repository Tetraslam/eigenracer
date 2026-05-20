import { useGameStore } from '@/store/gameStore';
import './screens.css';

export function PauseOverlay() {
  const { paused, togglePause, goToMenu } = useGameStore();
  if (!paused) return null;

  return (
    <div className="pause-overlay">
      <div className="pause-panel">
        <h2>Paused</h2>
        <button type="button" className="btn primary" onClick={togglePause}>
          Resume
        </button>
        <button type="button" className="btn secondary" onClick={goToMenu}>
          Quit to Menu
        </button>
        <p className="pause-hint">Press Esc to resume</p>
      </div>
    </div>
  );
}
