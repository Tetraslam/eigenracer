import { useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import './screens.css';

export function ResultsScreen() {
  const { raceSnapshot, world, goToMenu, startRematch } = useGameStore();
  const [copied, setCopied] = useState(false);

  if (!raceSnapshot || !world) return null;

  const sorted = [...raceSnapshot.racers].sort((a, b) => a.rank - b.rank);
  const player = sorted.find((r) => r.isPlayer);
  const elapsed = raceSnapshot.elapsed.toFixed(1);

  const copySeed = async () => {
    const text = world.seedLabel;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="screen results-screen">
      <h2 className="results-title">Race Complete</h2>
      <p className="results-world">
        {world.biome.name} · {world.weather.replace(/_/g, ' ')} · #{world.seedLabel}
      </p>
      {player && (
        <p className="results-time">
          Your time: {elapsed}s · Rank #{player.rank}
        </p>
      )}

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
        <button type="button" className="btn primary" onClick={startRematch}>
          Rematch Same Track
        </button>
        <button type="button" className="btn secondary" onClick={copySeed}>
          {copied ? 'Copied!' : 'Copy Seed'}
        </button>
        <button type="button" className="btn secondary" onClick={goToMenu}>
          Main Menu
        </button>
      </div>
    </div>
  );
}

