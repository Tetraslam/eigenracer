import { useGameStore } from '@/store/gameStore';
import { LoadingOverlay } from './LoadingOverlay';
import { MAX_RACERS } from '@/game/lobby/types';
import './screens.css';

export function LobbyScreen() {
  const {
    lobby,
    playerName,
    fillWithAi,
    syncFillWithAi,
    customSeed,
    setCustomSeed,
    useOnline,
    lobbyClient,
    goToMenu,
    startRaceFromLobby,
  } = useGameStore();

  if (!lobby) return null;

  const filled = lobby.slots.filter((s) => s.kind !== 'empty').length;
  const humans = lobby.slots.filter((s) => s.kind === 'human').length;
  const expectedRacers = fillWithAi ? MAX_RACERS : humans;
  const mySlot = lobby.slots.find((s) => s.name === playerName && s.kind === 'human');
  const isHost = mySlot?.isHost ?? (!useOnline && lobby.hostId === 'local-player');
  const allHumansReady = lobby.slots
    .filter((s) => s.kind === 'human')
    .every((s) => s.ready);
  const isGenerating = lobby.status === 'generating';

  const handleLaunch = () => {
    if (useOnline && lobbyClient) {
      lobbyClient.startRace();
    } else {
      startRaceFromLobby();
    }
  };

  const syncSeed = (seed: string) => {
    setCustomSeed(seed);
    if (useOnline && lobbyClient && isHost) {
      lobbyClient.updateSettings({ seed: seed || null });
    }
  };

  return (
    <div className="screen lobby-screen">
      {isGenerating && <LoadingOverlay message="Generating planetary course…" />}
      <header className="lobby-header">
        <button type="button" className="btn ghost" onClick={goToMenu}>
          ← Back
        </button>
        <h2>
          Lobby {lobby.code}
          {useOnline && <span className="online-tag">ONLINE</span>}
        </h2>
        <span className="badge">{filled} / {MAX_RACERS} slots</span>
      </header>

      <div className="lobby-grid">
        {lobby.slots.map((slot) => (
          <div
            key={slot.index}
            className={`slot-card ${slot.kind} ${slot.isHost ? 'host' : ''} ${slot.ready ? 'ready' : ''}`}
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
                {slot.kind === 'human' && (
                  <span className="ready-tag">{slot.ready ? 'READY' : '…'}</span>
                )}
              </>
            )}
          </div>
        ))}
      </div>

      <div className="lobby-controls">
        {isHost && (
          <>
            <label className="toggle">
              <input
                type="checkbox"
                checked={fillWithAi}
                onChange={(e) => syncFillWithAi(e.target.checked)}
              />
              <span>Fill with AI ({expectedRacers} racers at start)</span>
            </label>
            <label className="field">
              <span>Track seed (hex)</span>
              <input
                value={customSeed}
                onChange={(e) => syncSeed(e.target.value)}
                placeholder="Random if empty"
                maxLength={8}
              />
            </label>
          </>
        )}

        {useOnline && mySlot && !isHost && (
          <button
            type="button"
            className="btn secondary full"
            onClick={() => lobbyClient?.toggleReady()}
          >
            {mySlot.ready ? 'Unready' : 'Ready Up'}
          </button>
        )}

        {isHost && (
          <button
            type="button"
            className="btn primary large"
            onClick={handleLaunch}
            disabled={isGenerating || (useOnline && !allHumansReady)}
          >
            {isGenerating ? 'Generating…' : 'Launch Race'}
          </button>
        )}

        {!isHost && useOnline && (
          <p className="lobby-hint">Waiting for host to launch…</p>
        )}

        {!useOnline && (
          <button type="button" className="btn primary large" onClick={handleLaunch}>
            Launch Race
          </button>
        )}
      </div>
    </div>
  );
}
