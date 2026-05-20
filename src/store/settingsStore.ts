import { create } from 'zustand';
import { audioManager } from '@/game/audio/AudioManager';

const STORAGE_KEY = 'eigenracer-settings';

interface Settings {
  muted: boolean;
  tutorialSeen: boolean;
}

function load(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Settings;
  } catch {
    /* ignore */
  }
  return { muted: false, tutorialSeen: false };
}

function save(s: Settings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

interface SettingsStore extends Settings {
  setMuted: (muted: boolean) => void;
  toggleMuted: () => void;
  dismissTutorial: () => void;
}

const initial = load();
audioManager.setMuted(initial.muted);

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  ...initial,

  setMuted: (muted) => {
    const next = { ...get(), muted };
    audioManager.setMuted(muted);
    save(next);
    set({ muted });
  },

  toggleMuted: () => get().setMuted(!get().muted),

  dismissTutorial: () => {
    save({ ...get(), tutorialSeen: true });
    set({ tutorialSeen: true });
  },
}));
