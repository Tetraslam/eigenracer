import { create } from 'zustand';
import { generateWorld, type GeneratedWorld } from '@/game/procgen';
import { createOfflineLobby, type LobbyClient } from '@/game/lobby/client';
import type { LobbyState } from '@/game/lobby/types';
import { RaceEngine, computeAiInput, createAiName } from '@/game/racing';
import type { RacerState, RaceSnapshot } from '@/game/racing';
import { WorldScene } from '@/game/renderer/WorldScene';

export type AppScreen = 'menu' | 'lobby' | 'race' | 'results';

interface GameStore {
  screen: AppScreen;
  playerName: string;
  playerColor: string;
  lobby: LobbyState | null;
  world: GeneratedWorld | null;
  raceSnapshot: RaceSnapshot | null;
  engine: RaceEngine | null;
  scene: WorldScene | null;
  fillWithAi: boolean;
  useOnline: boolean;
  lobbyClient: LobbyClient | null;
  error: string | null;
  paused: boolean;
  lastRaceSeed: number | null;

  setPlayerName: (name: string) => void;
  setPlayerColor: (color: string) => void;
  setFillWithAi: (v: boolean) => void;
  setUseOnline: (v: boolean) => void;
  setError: (msg: string | null) => void;
  setLobbyClient: (client: LobbyClient | null) => void;
  refreshOfflineLobby: () => void;
  syncFillWithAi: (v: boolean) => void;
  goToMenu: () => void;
  startOfflineLobby: () => void;
  setLobby: (lobby: LobbyState) => void;
  startRaceFromLobby: () => void;
  startQuickRace: () => void;
  initRaceScene: (canvas: HTMLCanvasElement) => void;
  tickRace: (dt: number) => void;
  setPlayerInput: (throttle: number, steer: number, boost: boolean) => void;
  cleanupRace: () => void;
  togglePause: () => void;
  startRematch: () => void;
}

function buildRacersFromLobby(lobby: LobbyState, world: GeneratedWorld): RacerState[] {
  const racers: RacerState[] = [];
  const usedNames = new Set<string>();
  let aiIndex = 0;
  let posIndex = 0;

  for (const slot of lobby.slots) {
    if (slot.kind === 'empty') continue;
    const start = world.startPositions[posIndex] ?? world.startPositions[0]!;
    posIndex++;

    racers.push({
      id: slot.playerId!,
      name: slot.kind === 'ai' ? createAiName(usedNames, aiIndex++) : slot.name,
      kind: slot.kind === 'ai' ? 'ai' : 'human',
      color: slot.color,
      position: { ...start },
      velocity: { x: 0, y: 0, z: 0 },
      rotation: 0,
      trackProgress: 0,
      lap: 0,
      finished: false,
      finishTime: null,
      rank: 1,
      boostEnergy: 100,
      isPlayer: slot.playerId === 'local-player' || slot.isHost,
      lastTrackIndex: 0,
    });
  }

  if (racers.length > 0) {
    racers[0]!.isPlayer = true;
    for (let i = 1; i < racers.length; i++) racers[i]!.isPlayer = false;
  }

  return racers;
}

export const useGameStore = create<GameStore>((set, get) => ({
  screen: 'menu',
  playerName: 'Racer',
  playerColor: '#00f5ff',
  lobby: null,
  world: null,
  raceSnapshot: null,
  engine: null,
  scene: null,
  fillWithAi: true,
  useOnline: false,
  lobbyClient: null,
  error: null,
  paused: false,
  lastRaceSeed: null,

  setPlayerName: (name) => set({ playerName: name }),
  setPlayerColor: (color) => set({ playerColor: color }),
  setFillWithAi: (v) => get().syncFillWithAi(v),

  syncFillWithAi: (v) => {
    const { useOnline, lobbyClient } = get();
    set({ fillWithAi: v });
    if (useOnline && lobbyClient) {
      lobbyClient.updateSettings({ fillWithAi: v });
    } else {
      get().refreshOfflineLobby();
    }
  },

  setLobbyClient: (client) => set({ lobbyClient: client }),
  setUseOnline: (v) => set({ useOnline: v }),
  setError: (msg) => set({ error: msg }),

  refreshOfflineLobby: () => {
    const { screen, lobby, useOnline, playerName, playerColor, fillWithAi } = get();
    if (screen === 'lobby' && lobby && !useOnline) {
      set({ lobby: createOfflineLobby(playerName, playerColor, fillWithAi) });
    }
  },

  goToMenu: () => {
    get().cleanupRace();
    set({ screen: 'menu', lobby: null, error: null });
  },

  startOfflineLobby: () => {
    const { playerName, playerColor, fillWithAi } = get();
    const lobby = createOfflineLobby(playerName, playerColor, fillWithAi);
    set({ screen: 'lobby', lobby, error: null });
  },

  setLobby: (lobby) => {
    set({ lobby, fillWithAi: lobby.settings.fillWithAi });
    if (lobby.status === 'racing' && lobby.worldSeed != null && get().screen === 'lobby') {
      queueMicrotask(() => get().startRaceFromLobby());
    }
  },

  startRaceFromLobby: () => {
    const { lobby, fillWithAi, playerName, playerColor, useOnline } = get();
    if (!lobby) return;

    const activeLobby =
      !useOnline && lobby
        ? createOfflineLobby(playerName, playerColor, fillWithAi)
        : lobby;

    const seed = activeLobby.worldSeed ?? undefined;
    const world = generateWorld({ seed, maxRacers: 8 });
    if (activeLobby.settings.lapCount) world.lapCount = activeLobby.settings.lapCount;

    const racers = buildRacersFromLobby(activeLobby, world);
    const engine = new RaceEngine(world, racers, {
      lapCount: world.lapCount,
      maxRacers: 8,
      countdownSeconds: 3,
    });

    set({
      screen: 'race',
      world,
      engine,
      raceSnapshot: engine.tick(0),
      paused: false,
      lastRaceSeed: world.seed,
    });
  },

  togglePause: () => set((s) => ({ paused: !s.paused })),

  startRematch: () => {
    const { lastRaceSeed, playerName, playerColor, fillWithAi } = get();
    if (lastRaceSeed == null) {
      get().startQuickRace();
      return;
    }
    const lobby = createOfflineLobby(playerName, playerColor, fillWithAi);
    const world = generateWorld({ seed: lastRaceSeed, maxRacers: 8 });
    const racers = buildRacersFromLobby(lobby, world);
    const engine = new RaceEngine(world, racers, {
      lapCount: world.lapCount,
      maxRacers: 8,
      countdownSeconds: 3,
    });
    set({
      screen: 'race',
      lobby,
      world,
      engine,
      raceSnapshot: engine.tick(0),
      paused: false,
      lastRaceSeed: world.seed,
    });
  },

  startQuickRace: () => {
    const { playerName, playerColor, fillWithAi } = get();
    const lobby = createOfflineLobby(playerName, playerColor, fillWithAi);
    const world = generateWorld({ maxRacers: 8 });
    const racers = buildRacersFromLobby(lobby, world);
    const engine = new RaceEngine(world, racers, {
      lapCount: world.lapCount,
      maxRacers: 8,
      countdownSeconds: 3,
    });
    set({ screen: 'race', lobby, world, engine, raceSnapshot: engine.tick(0), paused: false, lastRaceSeed: world.seed });
  },

  initRaceScene: (canvas) => {
    const { world, engine, scene: existing } = get();
    if (!world || !engine) return;
    if (existing) existing.dispose();

    const scene = new WorldScene(canvas, world);
    const snapshot = get().raceSnapshot;
    if (snapshot) {
      for (const racer of snapshot.racers) {
        scene.createRacerMesh(racer.id, racer.color);
      }
    }
    set({ scene });
  },

  tickRace: (dt) => {
    const { engine, scene, paused } = get();
    if (!engine || !scene || paused) return;

    const snapshot = get().raceSnapshot;
    if (!snapshot) return;

    if (snapshot.phase === 'racing') {
      for (const racer of snapshot.racers) {
        if (racer.kind === 'ai' && !racer.finished) {
          const skill = 0.5 + Math.random() * 0.4;
          engine.setInput(racer.id, computeAiInput(racer, engine.getWorld(), skill));
        }
      }
    }

    const next = engine.tick(dt);
    const player = next.racers.find((r) => r.isPlayer);

    for (const racer of next.racers) {
      const speed = Math.hypot(racer.velocity.x, racer.velocity.y, racer.velocity.z);
      scene.updateRacer(
        racer.id,
        racer.position.x,
        racer.position.y,
        racer.position.z,
        racer.rotation,
        speed,
      );
    }

    if (player) {
      scene.followRacer(player.position.x, player.position.y, player.position.z, player.rotation, dt);
    }

    scene.render(dt);

    if (next.phase === 'finished' && get().screen === 'race') {
      set({ screen: 'results', raceSnapshot: next });
    } else {
      set({ raceSnapshot: next });
    }
  },

  setPlayerInput: (throttle, steer, boost) => {
    const { engine, raceSnapshot } = get();
    if (!engine || !raceSnapshot) return;
    const player = raceSnapshot.racers.find((r) => r.isPlayer);
    if (player) engine.setInput(player.id, { throttle, steer, boost });
  },

  cleanupRace: () => {
    const { scene } = get();
    scene?.dispose();
    set({ scene: null, engine: null, world: null, raceSnapshot: null, paused: false });
  },
}));
