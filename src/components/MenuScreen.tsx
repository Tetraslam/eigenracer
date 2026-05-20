import { useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { useSettingsStore } from '@/store/settingsStore';
import { OnlineLobbyPanel } from './OnlineLobbyPanel';
import { MenuBackground } from './MenuBackground';
import { TutorialOverlay } from './TutorialOverlay';
import './screens.css';

const COLORS = ['#00f5ff', '#ff2d95', '#44ff88', '#ffcc44', '#ff4466', '#aa44ff', '#ff8844', '#ffffff'];

export function MenuScreen() {
  const {
    playerName,
    playerColor,
    fillWithAi,
    setPlayerName,
    setPlayerColor,
    setFillWithAi,
    customSeed,
    setCustomSeed,
    startQuickRace,
    startOfflineLobby,
    openStats,
  } = useGameStore();
  const [showOnline, setShowOnline] = useState(false);
  const { muted, toggleMuted } = useSettingsStore();

  return (
    <div className="screen menu-screen">
      <MenuBackground />
      <div className="menu-bg" />
      <header className="menu-header">
        <h1 className="title">EIGENRACER</h1>
        <p className="subtitle">Procedural interstellar racing — no two worlds alike</p>
      </header>

      <div className="menu-panel">
        <label className="field">
          <span>Pilot name</span>
          <input
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value.slice(0, 16))}
            maxLength={16}
            placeholder="Enter callsign"
          />
        </label>

        <div className="field">
          <span>Ship color</span>
          <div className="color-row">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`color-swatch ${playerColor === c ? 'active' : ''}`}
                style={{ background: c }}
                onClick={() => setPlayerColor(c)}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
        </div>

        <label className="toggle">
          <input
            type="checkbox"
            checked={fillWithAi}
            onChange={(e) => setFillWithAi(e.target.checked)}
          />
          <span>Fill empty slots with AI racers</span>
        </label>

        <label className="toggle">
          <input type="checkbox" checked={muted} onChange={() => toggleMuted()} />
          <span>Mute audio</span>
        </label>

        <label className="field">
          <span>Track seed (hex, optional)</span>
          <input
            value={customSeed}
            onChange={(e) => setCustomSeed(e.target.value)}
            placeholder="e.g. DEADBEEF"
            maxLength={8}
          />
        </label>

        <div className="btn-row">
          <button type="button" className="btn primary" onClick={startQuickRace}>
            Quick Race
          </button>
          <button type="button" className="btn secondary" onClick={startOfflineLobby}>
            Local Lobby
          </button>
        </div>

        <button type="button" className="btn secondary full" onClick={() => setShowOnline(true)}>
          Online Multiplayer
        </button>

        <button type="button" className="btn ghost full" onClick={openStats}>
          Personal Bests
        </button>

        {showOnline && <OnlineLobbyPanel onClose={() => setShowOnline(false)} />}
      </div>

      <footer className="menu-footer">
        <span>WASD / Arrows to drive · Space to boost</span>
      </footer>

      <TutorialOverlay />
    </div>
  );
}
