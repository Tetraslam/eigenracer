import { useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { getPersonalBest } from '@/game/stats/personalBests';
import { writeSeedToUrl } from '@/lib/urlSeed';
import './screens.css';

export function ResultsScreen() {
  const { raceSnapshot, world, goToMenu, startRematch, newPersonalBest } = useGameStore();
  const [copied, setCopied] = useState(false);

  if (!raceSnapshot || !world) return null;

  const sorted = [...raceSnapshot.racers].sort((a, b) => a.rank - b.rank);
  const player = sorted.find((r) => r.isPlayer);
  const finishTime = player?.finishTime ?? raceSnapshot.elapsed;
  const pb = getPersonalBest(world.seedLabel);

  const copySeed = async () => {
    const link = `${window.location.origin}${window.location.pathname}?seed=${world.seedLabel}`;
    await navigator.clipboard.writeText(link);
    writeSeedToUrl(world.seedLabel);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="screen results-screen">
      <h2 className="results-title">Race Complete</h2>
      {newPersonalBest && <p className="pb-banner">New personal best!</p>}
      <p className="results-world">
        {world.biome.name} · {world.weather.replace(/_/g, ' ')} · #{world.seedLabel}
      </p>
      {player && (
        <p className="results-time">
          Finish: {finishTime.toFixed(1)}s · Rank #{player.rank}
          {pb && !newPersonalBest && (
            <span className="pb-compare"> · PB {pb.time.toFixed(1)}s</span>
          )}
        </p>
      )}

      {player && player.lapTimes.length > 0 && (
        <div className="lap-splits">
          <span className="splits-label">Lap splits</span>
          {player.lapTimes.map((t, i) => (
            <span key={i} className="split-chip">
              L{i + 1}: {t.toFixed(1)}s
            </span>
          ))}
        </div>
      )}

      <ol className="results-list">
        {sorted.map((r, i) => (
          <li key={r.id} className={`result-row ${r.isPlayer ? 'you' : ''}`}>
            <span className="place">{i === 0 ? '🏆' : `#${r.rank}`}</span>
            <span className="dot" style={{ background: r.color }} />
            <span className="name">{r.name}</span>
            {r.finishTime != null && (
              <span className="finish-chip">{r.finishTime.toFixed(1)}s</span>
            )}
            {r.isPlayer && <span className="you-tag">YOU</span>}
          </li>
        ))}
      </ol>

      <div className="btn-row">
        <button type="button" className="btn primary" onClick={startRematch}>
          Rematch Same Track
        </button>
        <button type="button" className="btn secondary" onClick={copySeed}>
          {copied ? 'Link copied!' : 'Share Track Link'}
        </button>
        <button type="button" className="btn secondary" onClick={goToMenu}>
          Main Menu
        </button>
      </div>
    </div>
  );
}
