import { create } from 'zustand';
import { audioManager } from '@/game/audio/AudioManager';

const STORAGE_KEY = 'eigenracer-settings';

interface Settings {
  muted: boolean;
}

function load(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Settings;
  } catch {
    /* ignore */
  }
  return { muted: false };
}

function save(s: Settings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

interface SettingsStore extends Settings {
  setMuted: (muted: boolean) => void;
  toggleMuted: () => void;
}

const initial = load();
audioManager.setMuted(initial.muted);

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  ...initial,

  setMuted: (muted) => {
    audioManager.setMuted(muted);
    save({ muted });
    set({ muted });
  },

  toggleMuted: () => get().setMuted(!get().muted),
}));
