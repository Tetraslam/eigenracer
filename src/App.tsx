import { useGameStore } from '@/store/gameStore';
import { ProcgenHarness } from '@/testing/ProcgenHarness';
import { MenuScreen } from '@/components/MenuScreen';
import { LobbyScreen } from '@/components/LobbyScreen';
import { RaceScreen } from '@/components/RaceScreen';
import { ResultsScreen } from '@/components/ResultsScreen';
import { StatsScreen } from '@/components/StatsScreen';
import { LoadingOverlay } from '@/components/LoadingOverlay';
import { useEffect } from 'react';
import './App.css';

export default function App() {
  if (typeof window !== 'undefined' && window.location.search.includes('harness=procgen')) {
    return <ProcgenHarness />;
  }

  const screen = useGameStore((s) => s.screen);
  const isLoading = useGameStore((s) => s.isLoading);
  const initFromUrl = useGameStore((s) => s.initFromUrl);

  useEffect(() => {
    initFromUrl();
  }, [initFromUrl]);

  return (
    <div className="app">
      {isLoading && <LoadingOverlay message="Building track…" />}
      {screen === 'menu' && <MenuScreen />}
      {screen === 'lobby' && <LobbyScreen />}
      {screen === 'race' && <RaceScreen />}
      {screen === 'results' && <ResultsScreen />}
      {screen === 'stats' && <StatsScreen />}
    </div>
  );
}
