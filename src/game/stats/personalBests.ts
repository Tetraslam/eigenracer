const STORAGE_KEY = 'eigenracer-personal-bests';

export interface PersonalBest {
  seed: string;
  time: number;
  at: number;
}

function loadAll(): Record<string, PersonalBest> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Record<string, PersonalBest>;
  } catch {
    /* ignore */
  }
  return {};
}

function saveAll(data: Record<string, PersonalBest>): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function getPersonalBest(seedLabel: string): PersonalBest | null {
  return loadAll()[seedLabel.toUpperCase()] ?? null;
}

export function listPersonalBests(): PersonalBest[] {
  return Object.values(loadAll()).sort((a, b) => a.time - b.time);
}

export function recordPersonalBest(seedLabel: string, time: number): boolean {
  const key = seedLabel.toUpperCase();
  const all = loadAll();
  const prev = all[key];
  if (prev && prev.time <= time) return false;
  all[key] = { seed: key, time, at: Date.now() };
  saveAll(all);
  return true;
}
