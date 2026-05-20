import { totalRaceProgress } from '@/game/racing';

interface RaceProgressBarProps {
  lap: number;
  trackProgress: number;
  lapCount: number;
}

export function RaceProgressBar({ lap, trackProgress, lapCount }: RaceProgressBarProps) {
  const pct = Math.min(100, totalRaceProgress(lap, trackProgress, lapCount) * 100);

  return (
    <div className="race-progress" aria-label={`Race progress ${pct.toFixed(0)} percent`}>
      <div className="race-progress-track">
        <div className="race-progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="race-progress-label">{pct.toFixed(0)}%</span>
    </div>
  );
}
