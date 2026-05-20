import { useEffect, useState } from 'react';
import { LobbyClient } from '@/game/lobby/client';
import { useGameStore } from '@/store/gameStore';
import './screens.css';

const WS_URL =
  typeof window !== 'undefined'
    ? `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.hostname}:3847`
    : 'ws://localhost:3847';

export function OnlineLobbyPanel({ onClose }: { onClose: () => void }) {
  const playerName = useGameStore((s) => s.playerName);
  const playerColor = useGameStore((s) => s.playerColor);
  const error = useGameStore((s) => s.error);
  const setLobby = useGameStore((s) => s.setLobby);
  const setFillWithAi = useGameStore((s) => s.setFillWithAi);
  const setError = useGameStore((s) => s.setError);

  const [code, setCode] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [client, setClient] = useState<LobbyClient | null>(null);

  useEffect(() => {
    const c = new LobbyClient(WS_URL);
    setClient(c);
    useGameStore.getState().setLobbyClient(c);
    useGameStore.getState().bindLobbyClient(c);

    const unsub = c.onMessage((msg) => {
      if (msg.type === 'lobby:state') {
        setLobby(msg.payload);
        setFillWithAi(msg.payload.settings.fillWithAi);
        useGameStore.setState({ screen: 'lobby', useOnline: true });
        onClose();
      }
      if (msg.type === 'lobby:error') setError(msg.payload.message);
    });
    return () => {
      unsub();
      c.disconnect();
      useGameStore.getState().setLobbyClient(null);
    };
  }, [onClose, setLobby, setFillWithAi, setError]);

  const ensureConnected = async (): Promise<boolean> => {
    if (!client) return false;
    setConnecting(true);
    setError(null);
    try {
      await client.connect();
      return true;
    } catch {
      setError('Could not connect to lobby server. Run `pnpm dev:server`.');
      return false;
    } finally {
      setConnecting(false);
    }
  };

  const handleCreate = async () => {
    if (await ensureConnected()) client?.createLobby(playerName, playerColor);
  };

  const handleJoin = async () => {
    if (!code.trim()) return;
    if (await ensureConnected()) {
      client?.joinLobby(code.trim().toUpperCase(), playerName, playerColor);
    }
  };

  return (
    <div className="online-panel">
      <h3>Online Lobby</h3>
      {error && <p className="error-text">{error}</p>}
      <button type="button" className="btn primary" disabled={connecting} onClick={handleCreate}>
        Create Lobby
      </button>
      <div className="join-row">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="LOBBY CODE"
          maxLength={6}
        />
        <button type="button" className="btn secondary" disabled={connecting} onClick={handleJoin}>
          Join
        </button>
      </div>
      <button type="button" className="btn ghost" onClick={onClose}>
        Cancel
      </button>
    </div>
  );
}
