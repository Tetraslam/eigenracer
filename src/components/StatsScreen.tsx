import { listPersonalBests } from '@/game/stats/personalBests';
import { useGameStore } from '@/store/gameStore';
import './screens.css';

export function StatsScreen() {
  const { goToMenu, setCustomSeed, startQuickRace } = useGameStore();
  const bests = listPersonalBests();

  const raceSeed = (seed: string) => {
    setCustomSeed(seed);
    startQuickRace();
  };

  return (
    <div className="screen stats-screen">
      <header className="lobby-header">
        <button type="button" className="btn ghost" onClick={goToMenu}>
          ← Back
        </button>
        <h2>Personal Bests</h2>
      </header>

      {bests.length === 0 ? (
        <p className="lobby-hint">No personal bests yet — finish a race to set one.</p>
      ) : (
        <ol className="stats-list">
          {bests.map((b) => (
            <li key={b.seed} className="stats-row">
              <span className="stats-seed">#{b.seed}</span>
              <span className="stats-time">{b.time.toFixed(2)}s</span>
              <button type="button" className="btn ghost small" onClick={() => raceSeed(b.seed)}>
                Race
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
