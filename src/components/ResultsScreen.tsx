import { useGameStore } from '@/store/gameStore';
import './screens.css';

export function ResultsScreen() {
  const { raceSnapshot, world, goToMenu, startQuickRace } = useGameStore();
  if (!raceSnapshot || !world) return null;

  const sorted = [...raceSnapshot.racers].sort((a, b) => a.rank - b.rank);

  return (
    <div className="screen results-screen">
      <h2 className="results-title">Race Complete</h2>
      <p className="results-world">{world.biome.name} · #{world.seedLabel}</p>

      <ol className="results-list">
        {sorted.map((r, i) => (
          <li key={r.id} className={`result-row ${r.isPlayer ? 'you' : ''}`}>
            <span className="place">{i === 0 ? '🏆' : `#${r.rank}`}</span>
            <span className="dot" style={{ background: r.color }} />
            <span className="name">{r.name}</span>
            {r.isPlayer && <span className="you-tag">YOU</span>}
          </li>
        ))}
      </ol>

      <div className="btn-row">
        <button type="button" className="btn primary" onClick={startQuickRace}>
          Race Again
        </button>
        <button type="button" className="btn secondary" onClick={goToMenu}>
          Main Menu
        </button>
      </div>
    </div>
  );
}
