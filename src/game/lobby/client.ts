import type { RaceUpdatePayload } from './raceSync';
import type { LobbyMessage, LobbyState, LocalPlayer } from './types';

type MessageHandler = (msg: LobbyMessage) => void;

export class LobbyClient {
  private ws: WebSocket | null = null;
  private handlers = new Set<MessageHandler>();
  private player: LocalPlayer | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private url: string) {}

  connect(): Promise<void> {
    if (this.ws?.readyState === WebSocket.OPEN) return Promise.resolve();
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.url);
      } catch (e) {
        reject(e);
        return;
      }

      this.ws.onopen = () => resolve();
      this.ws.onerror = () => reject(new Error('WebSocket connection failed'));
      this.ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data as string) as LobbyMessage;
          this.handlers.forEach((h) => h(msg));
        } catch {
          /* ignore malformed */
        }
      };
      this.ws.onclose = () => {
        this.scheduleReconnect();
      };
    });
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect().catch(() => undefined);
    }, 2000);
  }

  onMessage(handler: MessageHandler): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  send(msg: LobbyMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  createLobby(name: string, color: string): void {
    this.player = { id: '', name, color };
    this.send({ type: 'lobby:create', payload: { name, color } });
  }

  joinLobby(code: string, name: string, color: string): void {
    this.player = { id: '', name, color };
    this.send({ type: 'lobby:join', payload: { code, name, color } });
  }

  updateSettings(settings: Partial<LobbyState['settings']>): void {
    this.send({ type: 'lobby:update_settings', payload: settings });
  }

  toggleReady(): void {
    this.send({ type: 'lobby:toggle_ready' });
  }

  startRace(): void {
    this.send({ type: 'lobby:start' });
  }

  sendRaceUpdate(payload: RaceUpdatePayload): void {
    this.send({ type: 'race:update', payload });
  }

  sendRaceInput(throttle: number, steer: number, boost: boolean): void {
    this.send({ type: 'race:input', payload: { throttle, steer, boost } });
  }

  leave(): void {
    this.send({ type: 'lobby:leave' });
    this.ws?.close();
  }

  getPlayer(): LocalPlayer | null {
    return this.player;
  }

  setPlayerId(id: string): void {
    if (this.player) this.player.id = id;
  }

  disconnect(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.ws = null;
  }
}

/** Offline lobby for solo / local play without server. */
export function createOfflineLobby(
  playerName: string,
  playerColor: string,
  fillWithAi: boolean,
  humanCount = 1,
): LobbyState {
  const slots: LobbyState['slots'] = Array.from({ length: 8 }, (_, i) => ({
    index: i,
    kind: 'empty' as const,
    playerId: null,
    name: '',
    color: '#888',
    ready: false,
    isHost: false,
  }));

  slots[0] = {
    index: 0,
    kind: 'human',
    playerId: 'local-player',
    name: playerName,
    color: playerColor,
    ready: true,
    isHost: true,
  };

  let slotIdx = 1;
  const aiCount = fillWithAi ? 8 - humanCount : 0;

  for (let i = 0; i < aiCount && slotIdx < 8; i++, slotIdx++) {
    slots[slotIdx] = {
      index: slotIdx,
      kind: 'ai',
      playerId: `ai-${i}`,
      name: `AI ${i + 1}`,
      color: ['#ff4466', '#44ff88', '#4488ff', '#ffcc44', '#ff44ff', '#44ffff', '#ff8844', '#88ff44'][i % 8]!,
      ready: true,
      isHost: false,
    };
  }

  return {
    id: 'offline',
    code: 'LOCAL',
    hostId: 'local-player',
    status: 'waiting',
    slots,
    settings: { fillWithAi, lapCount: null, seed: null },
    worldSeed: null,
    createdAt: Date.now(),
  };
}
