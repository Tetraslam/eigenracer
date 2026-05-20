import { WebSocket } from 'ws';
import type { RaceSyncPayload, RaceUpdatePayload } from '../src/game/lobby/raceSync';
import type { LobbyMessage, LobbySettings, LobbySlot, LobbyState } from '../src/game/lobby/types';
import { MAX_RACERS } from '../src/game/lobby/types';
import { generateLobbyCode } from './codes';

const AI_COLORS = ['#ff4466', '#44ff88', '#4488ff', '#ffcc44', '#ff44ff', '#44ffff', '#ff8844', '#88ff44'];

interface ConnectedPlayer {
  id: string;
  ws: WebSocket;
  name: string;
  color: string;
  lobbyId: string | null;
}

function emptySlots(): LobbySlot[] {
  return Array.from({ length: MAX_RACERS }, (_, i) => ({
    index: i,
    kind: 'empty' as const,
    playerId: null,
    name: '',
    color: '#444',
    ready: false,
    isHost: false,
  }));
}

function uid(): string {
  return Math.random().toString(36).slice(2, 12);
}

export class LobbyServer {
  private lobbies = new Map<string, LobbyState>();
  private codeIndex = new Map<string, string>();
  private players = new Map<string, ConnectedPlayer>();
  private raceStates = new Map<string, RaceSyncPayload>();

  handleConnection(ws: WebSocket): void {
    const playerId = uid();
    const player: ConnectedPlayer = {
      id: playerId,
      ws,
      name: '',
      color: '#00f5ff',
      lobbyId: null,
    };
    this.players.set(playerId, player);

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString()) as LobbyMessage;
        this.handleMessage(playerId, msg);
      } catch {
        this.send(ws, { type: 'lobby:error', payload: { message: 'Invalid message' } });
      }
    });

    ws.on('close', () => {
      this.handleLeave(playerId);
      this.players.delete(playerId);
    });
  }

  private handleMessage(playerId: string, msg: LobbyMessage): void {
    switch (msg.type) {
      case 'lobby:create':
        this.createLobby(playerId, msg.payload.name, msg.payload.color);
        break;
      case 'lobby:join':
        this.joinLobby(playerId, msg.payload.code, msg.payload.name, msg.payload.color);
        break;
      case 'lobby:update_settings':
        this.updateSettings(playerId, msg.payload);
        break;
      case 'lobby:toggle_ready':
        this.toggleReady(playerId);
        break;
      case 'lobby:start':
        this.startRace(playerId);
        break;
      case 'lobby:leave':
        this.handleLeave(playerId);
        break;
      case 'race:update':
        this.handleRaceUpdate(playerId, msg.payload);
        break;
    }
  }

  private handleRaceUpdate(playerId: string, payload: RaceUpdatePayload): void {
    const lobby = this.getLobbyForPlayer(playerId);
    if (!lobby || lobby.status !== 'racing') return;

    let sync = this.raceStates.get(lobby.id);
    if (!sync) {
      sync = { serverTime: Date.now(), racers: [] };
      this.raceStates.set(lobby.id, sync);
    }

    sync.serverTime = Date.now();
    const idx = sync.racers.findIndex((r) => r.id === payload.racer.id);
    if (idx >= 0) sync.racers[idx] = payload.racer;
    else sync.racers.push(payload.racer);

    this.broadcastRaceSync(lobby.id, sync);
  }

  private broadcastRaceSync(lobbyId: string, payload: RaceSyncPayload): void {
    for (const player of this.players.values()) {
      if (player.lobbyId === lobbyId) {
        this.send(player.ws, { type: 'race:sync', payload });
      }
    }
  }

  private createLobby(playerId: string, name: string, color: string): void {
    const player = this.players.get(playerId);
    if (!player) return;

    const lobbyId = uid();
    let code = generateLobbyCode();
    while (this.codeIndex.has(code)) code = generateLobbyCode();

    const slots = emptySlots();
    slots[0] = {
      index: 0,
      kind: 'human',
      playerId,
      name,
      color,
      ready: false,
      isHost: true,
    };

    const lobby: LobbyState = {
      id: lobbyId,
      code,
      hostId: playerId,
      status: 'waiting',
      slots,
      settings: { fillWithAi: true, lapCount: null, seed: null },
      worldSeed: null,
      createdAt: Date.now(),
    };

    this.lobbies.set(lobbyId, lobby);
    this.codeIndex.set(code, lobbyId);
    player.lobbyId = lobbyId;
    player.name = name;
    player.color = color;
    this.broadcastLobby(lobbyId);
  }

  private joinLobby(playerId: string, code: string, name: string, color: string): void {
    const lobbyId = this.codeIndex.get(code.toUpperCase());
    if (!lobbyId) {
      this.sendError(playerId, 'Lobby not found');
      return;
    }

    const lobby = this.lobbies.get(lobbyId)!;
    if (lobby.status !== 'waiting') {
      this.sendError(playerId, 'Race already in progress');
      return;
    }

    const existing = lobby.slots.find((s) => s.playerId === playerId);
    if (existing) return;

    const empty = lobby.slots.find((s) => s.kind === 'empty');
    if (!empty) {
      this.sendError(playerId, 'Lobby is full');
      return;
    }

    empty.kind = 'human';
    empty.playerId = playerId;
    empty.name = name;
    empty.color = color;
    empty.ready = false;

    const player = this.players.get(playerId)!;
    player.lobbyId = lobbyId;
    player.name = name;
    player.color = color;
    this.broadcastLobby(lobbyId);
  }

  private updateSettings(playerId: string, settings: Partial<LobbySettings>): void {
    const lobby = this.getLobbyForPlayer(playerId);
    if (!lobby || lobby.hostId !== playerId) return;
    Object.assign(lobby.settings, settings);
    this.broadcastLobby(lobby.id);
  }

  private toggleReady(playerId: string): void {
    const lobby = this.getLobbyForPlayer(playerId);
    if (!lobby) return;
    const slot = lobby.slots.find((s) => s.playerId === playerId);
    if (slot) slot.ready = !slot.ready;
    this.broadcastLobby(lobby.id);
  }

  private startRace(playerId: string): void {
    const lobby = this.getLobbyForPlayer(playerId);
    if (!lobby || lobby.hostId !== playerId) return;

    const humans = lobby.slots.filter((s) => s.kind === 'human');
    if (humans.length === 0) return;
    if (!humans.every((s) => s.ready)) return;

    if (lobby.settings.fillWithAi) {
      let aiIdx = 0;
      for (const slot of lobby.slots) {
        if (slot.kind === 'empty') {
          slot.kind = 'ai';
          slot.playerId = `ai-${aiIdx}`;
          slot.name = `AI ${aiIdx + 1}`;
          slot.color = AI_COLORS[aiIdx % AI_COLORS.length]!;
          slot.ready = true;
          aiIdx++;
        }
      }
    }

    lobby.status = 'generating';
    lobby.worldSeed = lobby.settings.seed
      ? parseInt(lobby.settings.seed, 16) || Date.now()
      : (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;

    this.raceStates.set(lobby.id, { serverTime: Date.now(), racers: [] });

    setTimeout(() => {
      lobby.status = 'racing';
      this.broadcastLobby(lobby.id);
    }, 800);
  }

  private handleLeave(playerId: string): void {
    const player = this.players.get(playerId);
    if (!player?.lobbyId) return;

    const lobby = this.lobbies.get(player.lobbyId);
    if (!lobby) return;

    const slot = lobby.slots.find((s) => s.playerId === playerId);
    if (slot) {
      slot.kind = 'empty';
      slot.playerId = null;
      slot.name = '';
      slot.ready = false;
      slot.isHost = false;
    }

    if (lobby.hostId === playerId) {
      const nextHost = lobby.slots.find((s) => s.kind === 'human' && s.playerId);
      if (nextHost) {
        lobby.hostId = nextHost.playerId!;
        nextHost.isHost = true;
      } else {
        this.lobbies.delete(lobby.id);
        this.codeIndex.delete(lobby.code);
        this.raceStates.delete(lobby.id);
        return;
      }
    }

    player.lobbyId = null;
    this.broadcastLobby(lobby.id);
  }

  private getLobbyForPlayer(playerId: string): LobbyState | null {
    const player = this.players.get(playerId);
    if (!player?.lobbyId) return null;
    return this.lobbies.get(player.lobbyId) ?? null;
  }

  private broadcastLobby(lobbyId: string): void {
    const lobby = this.lobbies.get(lobbyId);
    if (!lobby) return;

    for (const player of this.players.values()) {
      if (player.lobbyId === lobbyId) {
        this.send(player.ws, { type: 'lobby:state', payload: lobby });
      }
    }
  }

  private send(ws: WebSocket, msg: LobbyMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }

  private sendError(playerId: string, message: string): void {
    const player = this.players.get(playerId);
    if (player) {
      this.send(player.ws, { type: 'lobby:error', payload: { message } });
    }
  }
}
