# Eigenracer

Procedural interstellar racing — up to 8 racers, AI + multiplayer lobby, fully seed-driven worlds every race.

## Stack

- **pnpm** — package management
- **Vite + React + TypeScript** — UI
- **Three.js** — 3D rendering
- **Vitest** — unit tests
- **Playwright** — visual regression harness
- **ws** — lobby WebSocket server

## Commands

```bash
pnpm install
pnpm dev              # client only (:5173) — menu shows live procedural preview
pnpm dev:server       # lobby server (:3847)
pnpm dev:all          # both
pnpm test             # unit tests
pnpm test:visual      # Playwright screenshots
pnpm test:all         # everything
pnpm build
```

## Features

- **Procedural worlds**: Every race calls `generateWorld()` fresh — biomes, weather (10 types), orbiting celestials, topology, obstacles, props, track spline. 10 biomes × 8 topologies × varied params.
- **Lobby**: Up to 8 slots; host toggles “fill with AI”; humans-only races supported.
- **Racing**: WASD/arrows + Space boost; Esc pause; C cycles camera (chase/hood/wide); lap splits; personal bests per seed; ghost replay on rematch/same seed; start gates; touch controls; minimap; rematch.
- **Share tracks**: `?seed=HEX` in the URL pre-fills the seed; results screen copies a shareable link.
- **Stats**: Menu → Personal Bests — replay any saved seed.

## Multiplayer

Join/create lobbies via WebSocket (`pnpm dev:server`). Live races sync human positions at ~15 Hz via `race:update` / `race:sync`. Bloom post-processing on track visuals.

## Testing

- `src/**/*.test.ts` — procgen determinism, world variety, race engine, offline lobby
- `tests/visual/` — menu + **race playable** (canvas pixel sanity) + procgen harness
- `pnpm test:visual` — run Playwright; `pnpm test:visual:update` to refresh screenshot baselines

## Playability notes (v0.1)

- **Countdown grid camera** frames all ships at the start line; chase cam kicks in at GO.
- Racers are **scaled to world size** with emissive hulls, pad rings, and a player spotlight.
- Planet mesh replaced with ground disc (old sphere enclosed the track and hid ships).
- Run `pnpm test:visual` — Playwright checks canvas pixels + countdown HUD.

### Still can't see ships?

1. Hard refresh the page (`Ctrl+Shift+R`).
2. Confirm you're on latest code: `git log -1 --oneline` should include playability fixes.
3. Try a fixed seed: `http://localhost:5173/?seed=DEADBEEF`
4. Check browser console for WebGL errors.
- **Procgen harness**: open `/?harness=procgen` to orbit-camera preview worlds and cycle seeds
- **Custom seeds**: optional 8-char hex seed on menu/lobby — share tracks with friends
