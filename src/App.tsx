import { useGameStore } from '@/store/gameStore';
import { MenuScreen } from '@/components/MenuScreen';
import { LobbyScreen } from '@/components/LobbyScreen';
import { RaceScreen } from '@/components/RaceScreen';
import { ResultsScreen } from '@/components/ResultsScreen';
import './App.css';

export default function App() {
  const screen = useGameStore((s) => s.screen);

  return (
    <div className="app">
      {screen === 'menu' && <MenuScreen />}
      {screen === 'lobby' && <LobbyScreen />}
      {screen === 'race' && <RaceScreen />}
      {screen === 'results' && <ResultsScreen />}
    </div>
  );
}
