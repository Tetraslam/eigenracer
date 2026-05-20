import { useSettingsStore } from '@/store/settingsStore';
import './screens.css';

export function TutorialOverlay() {
  const { tutorialSeen, dismissTutorial } = useSettingsStore();
  if (tutorialSeen) return null;

  return (
    <div className="tutorial-overlay">
      <div className="tutorial-panel">
        <h2>Welcome to Eigenracer</h2>
        <ul>
          <li><strong>WASD / Arrows</strong> — drive</li>
          <li><strong>Space</strong> — boost (recharges)</li>
          <li><strong>Esc</strong> — pause · <strong>C</strong> — camera</li>
          <li>Every race generates a <strong>unique planet + track</strong></li>
          <li>Optional <strong>hex seed</strong> — share tracks with friends</li>
          <li>Up to <strong>8 racers</strong> — humans + AI or online lobby</li>
        </ul>
        <button type="button" className="btn primary" onClick={dismissTutorial}>
          Let&apos;s race
        </button>
      </div>
    </div>
  );
}
