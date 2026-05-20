import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getPersonalBest, recordPersonalBest } from './personalBests';

describe('personalBests', () => {
  const store: Record<string, string> = {};

  beforeEach(() => {
    Object.keys(store).forEach((k) => delete store[k]);
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => {
        store[k] = v;
      },
    });
  });

  it('records and retrieves best time', () => {
    expect(recordPersonalBest('ABCD1234', 45.2)).toBe(true);
    const best = getPersonalBest('abcd1234');
    expect(best?.time).toBe(45.2);
  });

  it('only updates if faster', () => {
    recordPersonalBest('FF00', 50);
    expect(recordPersonalBest('FF00', 60)).toBe(false);
    expect(recordPersonalBest('FF00', 40)).toBe(true);
    expect(getPersonalBest('FF00')?.time).toBe(40);
  });
});
