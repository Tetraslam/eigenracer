export const MAX_RACERS = 8;

export type LobbyStatus = 'waiting' | 'generating' | 'racing' | 'finished';

export type SlotKind = 'empty' | 'human' | 'ai';

export interface LobbySlot {
  index: number;
  kind: SlotKind;
  playerId: string | null;
  name: string;
  color: string;
  ready: boolean;
  isHost: boolean;
}

export interface LobbySettings {
  fillWithAi: boolean;
  lapCount: number | null;
  seed: string | null;
}

export interface LobbyState {
  id: string;
  code: string;
  hostId: string;
  status: LobbyStatus;
  slots: LobbySlot[];
  settings: LobbySettings;
  worldSeed: number | null;
  createdAt: number;
}

export type LobbyMessage =
  | { type: 'lobby:join'; payload: { code: string; name: string; color: string } }
  | { type: 'lobby:create'; payload: { name: string; color: string } }
  | { type: 'lobby:state'; payload: LobbyState }
  | { type: 'lobby:update_settings'; payload: Partial<LobbySettings> }
  | { type: 'lobby:toggle_ready' }
  | { type: 'lobby:start' }
  | { type: 'lobby:leave' }
  | { type: 'lobby:error'; payload: { message: string } }
  | { type: 'race:input'; payload: { throttle: number; steer: number; boost: boolean } }
  | { type: 'race:update'; payload: import('./raceSync').RaceUpdatePayload }
  | { type: 'race:sync'; payload: import('./raceSync').RaceSyncPayload };

export interface LocalPlayer {
  id: string;
  name: string;
  color: string;
}
