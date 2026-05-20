import { create } from 'zustand';
import { generateWorld, hashString, SeededRng, type GeneratedWorld } from '@/game/procgen';
import { createOfflineLobby, type LobbyClient } from '@/game/lobby/client';
import { lerpNetState, type RacerNetState, type RaceSyncPayload } from '@/game/lobby/raceSync';
import type { LobbyState } from '@/game/lobby/types';
import { RaceEngine, computeAiInput, createAiName, nearestTrackIndex } from '@/game/racing';
import type { RacerState, RaceSnapshot } from '@/game/racing';
import type { GhostFrame } from '@/game/racing/ghost';
import { sampleGhostAt } from '@/game/racing/ghost';
import { readSeedFromUrl, writeSeedToUrl } from '@/lib/urlSeed';
import { recordPersonalBest } from '@/game/stats/personalBests';
import type { CameraMode } from '@/game/renderer/WorldScene';
import { WorldScene } from '@/game/renderer/WorldScene';

export type AppScreen = 'menu' | 'lobby' | 'race' | 'results' | 'stats';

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
  localPlayerId: string;
  remoteRacers: Map<string, RacerNetState>;
  netSendAccumulator: number;
  customSeed: string;
  isLoading: boolean;
  playerBoosting: boolean;
  playerSteer: number;
  cameraMode: CameraMode;
  newPersonalBest: boolean;
  ghostRecording: GhostFrame[];
  ghostPlayback: GhostFrame[] | null;
  ghostRecordAccumulator: number;
  lastBoostEnergy: number;

  setPlayerName: (name: string) => void;
  openStats: () => void;
  initFromUrl: () => void;
  cycleCameraMode: () => void;
  setCustomSeed: (seed: string) => void;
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
  applyRaceSync: (payload: RaceSyncPayload) => void;
  bindLobbyClient: (client: LobbyClient) => void;
}

function buildRacersFromLobby(
  lobby: LobbyState,
  world: GeneratedWorld,
  localPlayerId: string,
): RacerState[] {
  const racers: RacerState[] = [];
  const usedNames = new Set<string>();
  let aiIndex = 0;
  let posIndex = 0;

  for (const slot of lobby.slots) {
    if (slot.kind === 'empty') continue;
    const start = world.startPositions[posIndex] ?? world.startPositions[0]!;
    posIndex++;

    const trackIdx = nearestTrackIndex(world.points, start);
    const trackPt = world.points[trackIdx]!;
    const hover = world.planetRadius * 0.028;
    const rotation = Math.atan2(trackPt.tangent.x, trackPt.tangent.z);

    racers.push({
      id: slot.playerId!,
      name: slot.kind === 'ai' ? createAiName(usedNames, aiIndex++) : slot.name,
      kind: slot.kind === 'ai' ? 'ai' : 'human',
      color: slot.color,
      position: {
        x: start.x,
        y: trackPt.position.y + hover,
        z: start.z,
      },
      velocity: { x: 0, y: 0, z: 0 },
      rotation,
      trackProgress: trackPt.progress,
      lap: 0,
      finished: false,
      finishTime: null,
      lapTimes: [] as number[],
      rank: 1,
      boostEnergy: 100,
      isPlayer: slot.playerId === localPlayerId,
      lastTrackIndex: trackIdx,
    });
  }

  return racers;
}

function resolveGhostPlayback(
  lastRaceSeed: number | null,
  worldSeed: number,
  ghostRecording: GhostFrame[],
): GhostFrame[] | null {
  return lastRaceSeed === worldSeed && ghostRecording.length > 10 ? [...ghostRecording] : null;
}

function racerToNetState(r: RacerState): RacerNetState {
  return {
    id: r.id,
    x: r.position.x,
    y: r.position.y,
    z: r.position.z,
    rot: r.rotation,
    vx: r.velocity.x,
    vy: r.velocity.y,
    vz: r.velocity.z,
    lap: r.lap,
    progress: r.trackProgress,
    rank: r.rank,
    finished: r.finished,
  };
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
  localPlayerId: 'local-player',
  remoteRacers: new Map(),
  netSendAccumulator: 0,
  customSeed: '',
  isLoading: false,
  playerBoosting: false,
  playerSteer: 0,
  cameraMode: 'chase',
  newPersonalBest: false,
  ghostRecording: [],
  ghostPlayback: null,
  ghostRecordAccumulator: 0,
  lastBoostEnergy: 100,

  setPlayerName: (name) => set({ playerName: name }),

  initFromUrl: () => {
    const seed = readSeedFromUrl();
    if (seed) set({ customSeed: seed });
  },

  openStats: () => set({ screen: 'stats' }),

  cycleCameraMode: () => {
    const order: CameraMode[] = ['chase', 'hood', 'wide'];
    const { cameraMode, scene } = get();
    const next = order[(order.indexOf(cameraMode) + 1) % order.length]!;
    if (scene) scene.cameraMode = next;
    set({ cameraMode: next });
  },
  setCustomSeed: (seed) => set({ customSeed: seed.toUpperCase().replace(/[^A-F0-9]/g, '').slice(0, 8) }),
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
    const { playerName } = get();
    const mySlot = lobby.slots.find((s) => s.kind === 'human' && s.name === playerName);
    const localPlayerId = mySlot?.playerId ?? 'local-player';
    set({ lobby, fillWithAi: lobby.settings.fillWithAi, localPlayerId });
    if (lobby.status === 'racing' && lobby.worldSeed != null && get().screen === 'lobby') {
      queueMicrotask(() => get().startRaceFromLobby());
    }
  },

  bindLobbyClient: (client) => {
    client.onMessage((msg) => {
      if (msg.type === 'race:sync') get().applyRaceSync(msg.payload);
    });
  },

  applyRaceSync: (payload) => {
    const { localPlayerId } = get();
    const remote = new Map<string, RacerNetState>();
    for (const r of payload.racers) {
      if (r.id !== localPlayerId) remote.set(r.id, r);
    }
    set({ remoteRacers: remote });
  },

  startRaceFromLobby: () => {
    const { lobby, fillWithAi, playerName, playerColor, useOnline } = get();
    if (!lobby) return;

    const activeLobby =
      !useOnline && lobby
        ? createOfflineLobby(playerName, playerColor, fillWithAi)
        : lobby;

    const { customSeed } = get();
    const seed =
      activeLobby.worldSeed ??
      (customSeed ? parseInt(customSeed, 16) : undefined);
    set({ isLoading: true });
    const world = generateWorld({ seed, maxRacers: 8 });
    if (activeLobby.settings.lapCount) world.lapCount = activeLobby.settings.lapCount;

    const racers = buildRacersFromLobby(activeLobby, world, get().localPlayerId);
    const engine = new RaceEngine(world, racers, {
      lapCount: world.lapCount,
      maxRacers: 8,
      countdownSeconds: 3,
    });

    const { ghostRecording, lastRaceSeed } = get();
    writeSeedToUrl(world.seedLabel);
    set({
      screen: 'race',
      world,
      engine,
      raceSnapshot: engine.tick(0),
      paused: false,
      lastRaceSeed: world.seed,
      remoteRacers: new Map(),
      netSendAccumulator: 0,
      isLoading: false,
      ghostRecording: [],
      ghostPlayback: resolveGhostPlayback(lastRaceSeed, world.seed, ghostRecording),
      ghostRecordAccumulator: 0,
      lastBoostEnergy: 100,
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
    const { ghostRecording } = get();
    const world = generateWorld({ seed: lastRaceSeed, maxRacers: 8 });
    writeSeedToUrl(world.seedLabel);
    const racers = buildRacersFromLobby(lobby, world, get().localPlayerId);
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
      remoteRacers: new Map(),
      netSendAccumulator: 0,
      ghostRecording: [],
      ghostPlayback: resolveGhostPlayback(lastRaceSeed, world.seed, ghostRecording),
      ghostRecordAccumulator: 0,
      lastBoostEnergy: 100,
    });
  },

  startQuickRace: () => {
    const { playerName, playerColor, fillWithAi, customSeed, ghostRecording, lastRaceSeed } = get();
    const lobby = createOfflineLobby(playerName, playerColor, fillWithAi);
    const world = generateWorld({
      seed: customSeed ? parseInt(customSeed, 16) : undefined,
      maxRacers: 8,
    });
    writeSeedToUrl(world.seedLabel);
    const racers = buildRacersFromLobby(lobby, world, 'local-player');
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
      localPlayerId: 'local-player',
      remoteRacers: new Map(),
      netSendAccumulator: 0,
      ghostRecording: [],
      ghostPlayback: resolveGhostPlayback(lastRaceSeed, world.seed, ghostRecording),
      ghostRecordAccumulator: 0,
      lastBoostEnergy: 100,
    });
  },

  initRaceScene: (canvas) => {
    const { world, engine, scene: existing } = get();
    if (!world || !engine) return;
    if (existing) existing.dispose();

    const { cameraMode } = get();
    const scene = new WorldScene(canvas, world);
    scene.cameraMode = cameraMode;
    const snapshot = get().raceSnapshot;
    if (snapshot) {
      for (const racer of snapshot.racers) {
        scene.createRacerMesh(racer.id, racer.color, racer.isPlayer);
        scene.updateRacer(
          racer.id,
          racer.position.x,
          racer.position.y,
          racer.position.z,
          racer.rotation,
          0,
        );
      }
      scene.snapCameraToStartGrid(snapshot.racers);
    }
    const { ghostPlayback, playerColor } = get();
    if (ghostPlayback) scene.createGhostMesh(playerColor);

    const parent = canvas.parentElement;
    const w = Math.max(parent?.clientWidth ?? 0, window.innerWidth, 320);
    const h = Math.max(parent?.clientHeight ?? 0, window.innerHeight, 240);
    scene.resize(w, h);
    if (snapshot) scene.render(0);

    set({ scene, isLoading: false });
  },

  tickRace: (dt) => {
    const { engine, scene, paused, useOnline, lobbyClient, localPlayerId, remoteRacers } = get();
    if (!engine || !scene || paused) return;

    const snapshot = get().raceSnapshot;
    if (!snapshot) return;

    const remoteIds = useOnline
      ? snapshot.racers.filter((r) => r.kind === 'human' && r.id !== localPlayerId).map((r) => r.id)
      : [];
    engine.setExcludedIds(remoteIds);

    if (snapshot.phase === 'racing') {
      for (const racer of snapshot.racers) {
        if (remoteIds.includes(racer.id)) continue;
        if (racer.kind === 'ai' && !racer.finished) {
          const world = engine.getWorld();
          const tick = Math.floor(snapshot.elapsed * 20);
          const rng = new SeededRng(hashString(`${world.seed}:${racer.id}:${tick}`));
          const skill = 0.5 + rng.next() * 0.4;
          engine.setInput(racer.id, computeAiInput(racer, world, skill, rng.next()));
        }
      }
    }

    const next = engine.tick(dt);
    const player = next.racers.find((r) => r.isPlayer);

    if (useOnline && lobbyClient && player && snapshot.phase === 'racing') {
      let acc = get().netSendAccumulator + dt;
      if (acc >= 0.066) {
        lobbyClient.sendRaceUpdate({ racer: racerToNetState(player) });
        acc = 0;
      }
      set({ netSendAccumulator: acc });

      for (const racer of next.racers) {
        if (racer.kind === 'human' && racer.id !== localPlayerId) {
          const net = remoteRacers.get(racer.id);
          if (net) {
            const proxy = {
              x: racer.position.x,
              y: racer.position.y,
              z: racer.position.z,
              rot: racer.rotation,
            };
            lerpNetState(proxy, net, 0.35);
            racer.position = { x: proxy.x, y: proxy.y, z: proxy.z };
            racer.rotation = proxy.rot;
            racer.lap = net.lap;
            racer.trackProgress = net.progress;
            racer.rank = net.rank;
            racer.finished = net.finished;
            racer.velocity = { x: net.vx, y: net.vy, z: net.vz };
          }
        }
      }
    }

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
      const speed = Math.hypot(player.velocity.x, player.velocity.y, player.velocity.z);
      const steer = get().playerSteer;
      if (Math.abs(steer) > 0.4 && speed > 20) {
        scene.emitDrift(
          player.position.x,
          player.position.y,
          player.position.z,
          player.color,
          Math.min(1, Math.abs(steer) * speed / 60),
        );
      }

      const { ghostPlayback, ghostRecording, ghostRecordAccumulator, lastBoostEnergy } = get();
      if (ghostPlayback && next.phase === 'racing') {
        const g = sampleGhostAt(ghostPlayback, next.elapsed);
        if (g) scene.updateGhost(g.x, g.y, g.z, g.rot);
      }

      if (next.phase === 'racing') {
        let acc = ghostRecordAccumulator + dt;
        const frames = [...ghostRecording];
        if (acc >= 0.1) {
          frames.push({
            t: next.elapsed,
            x: player.position.x,
            y: player.position.y,
            z: player.position.z,
            rot: player.rotation,
          });
          acc = 0;
        }
        set({ ghostRecording: frames, ghostRecordAccumulator: acc });
      }

      if (player.boostEnergy > lastBoostEnergy + 10) {
        scene.emitBoostFlash(player.position.x, player.position.y, player.position.z);
      }
      set({ lastBoostEnergy: player.boostEnergy });
    }

    if (next.phase === 'countdown') {
      scene.snapCameraToStartGrid(next.racers);
    } else if (player) {
      const speed = Math.hypot(player.velocity.x, player.velocity.y, player.velocity.z);
      scene.followRacer(player.position.x, player.position.y, player.position.z, player.rotation, dt, {
        boosting: get().playerBoosting,
        speed,
        snap: next.elapsed < 0.5,
      });
    }

    scene.render(dt);

    if (next.phase === 'finished' && get().screen === 'race') {
      const { world } = get();
      let newPersonalBest = false;
      const player = next.racers.find((r) => r.isPlayer);
      if (world && player?.finishTime != null) {
        newPersonalBest = recordPersonalBest(world.seedLabel, player.finishTime);
      }
      set({
        screen: 'results',
        raceSnapshot: next,
        newPersonalBest,
        lastRaceSeed: world?.seed ?? null,
      });
    } else {
      set({ raceSnapshot: next });
    }
  },

  setPlayerInput: (throttle, steer, boost) => {
    const { engine, raceSnapshot } = get();
    set({ playerBoosting: boost, playerSteer: steer });
    if (!engine || !raceSnapshot) return;
    const player = raceSnapshot.racers.find((r) => r.isPlayer);
    if (player) engine.setInput(player.id, { throttle, steer, boost });
  },

  cleanupRace: () => {
    const { scene } = get();
    scene?.dispose();
    set({
      scene: null,
      engine: null,
      world: null,
      raceSnapshot: null,
      paused: false,
      remoteRacers: new Map(),
    });
  },
}));
