import { useEffect, useState } from 'react';
import './screens.css';

interface LapFlashProps {
  lap: number;
  lapCount: number;
}

export function LapFlash({ lap, lapCount }: LapFlashProps) {
  const [visible, setVisible] = useState(false);
  const [shown, setShown] = useState(lap);

  useEffect(() => {
    if (lap > shown && lap < lapCount) {
      setShown(lap);
      setVisible(true);
      const t = setTimeout(() => setVisible(false), 1200);
      return () => clearTimeout(t);
    }
  }, [lap, lapCount, shown]);

  if (!visible) return null;

  return (
    <div className="lap-flash" aria-live="polite">
      Lap {lap + 1}
    </div>
  );
}
