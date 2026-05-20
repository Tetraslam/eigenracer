import { useGameStore } from '@/store/gameStore';
import { MAX_RACERS } from '@/game/lobby/types';
import './screens.css';

export function LobbyScreen() {
  const {
    lobby,
    fillWithAi,
    syncFillWithAi,
    useOnline,
    goToMenu,
    startRaceFromLobby,
  } = useGameStore();

  if (!lobby) return null;

  const filled = lobby.slots.filter((s) => s.kind !== 'empty').length;
  const humans = lobby.slots.filter((s) => s.kind === 'human').length;
  const expectedRacers = fillWithAi ? MAX_RACERS : humans;

  return (
    <div className="screen lobby-screen">
      <header className="lobby-header">
        <button type="button" className="btn ghost" onClick={goToMenu}>
          ← Back
        </button>
        <h2>Lobby {lobby.code} {useOnline && <span className="online-tag">ONLINE</span>}</h2>
        <span className="badge">{filled} / {MAX_RACERS} slots</span>
      </header>

      <div className="lobby-grid">
        {lobby.slots.map((slot) => (
          <div
            key={slot.index}
            className={`slot-card ${slot.kind} ${slot.isHost ? 'host' : ''}`}
          >
            <span className="slot-num">#{slot.index + 1}</span>
            {slot.kind === 'empty' ? (
              <span className="slot-empty">Empty</span>
            ) : (
              <>
                <span className="slot-dot" style={{ background: slot.color }} />
                <span className="slot-name">{slot.name}</span>
                <span className="slot-type">{slot.kind === 'ai' ? 'AI' : 'Human'}</span>
                {slot.isHost && <span className="host-tag">HOST</span>}
              </>
            )}
          </div>
        ))}
      </div>

      <div className="lobby-controls">
        <label className="toggle">
          <input
            type="checkbox"
            checked={fillWithAi}
            onChange={(e) => syncFillWithAi(e.target.checked)}
          />
          <span>Fill with AI ({expectedRacers} racers at start)</span>
        </label>

        <button type="button" className="btn primary large" onClick={startRaceFromLobby}>
          Launch Race
        </button>
      </div>
    </div>
  );
}
