import { describe, expect, it } from 'vitest';
import { SeededRng, hashString } from './rng';

describe('SeededRng', () => {
  it('is deterministic for same seed', () => {
    const a = new SeededRng(42);
    const b = new SeededRng(42);
    const seqA = Array.from({ length: 20 }, () => a.next());
    const seqB = Array.from({ length: 20 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('differs for different seeds', () => {
    const a = new SeededRng(1);
    const b = new SeededRng(2);
    const valsA = Array.from({ length: 10 }, () => a.next());
    const valsB = Array.from({ length: 10 }, () => b.next());
    expect(valsA).not.toEqual(valsB);
  });

  it('nextInt stays in bounds', () => {
    const rng = new SeededRng(99);
    for (let i = 0; i < 100; i++) {
      const v = rng.nextInt(5, 10);
      expect(v).toBeGreaterThanOrEqual(5);
      expect(v).toBeLessThanOrEqual(10);
    }
  });

  it('shuffle preserves elements', () => {
    const rng = new SeededRng(7);
    const input = [1, 2, 3, 4, 5];
    const shuffled = rng.shuffle([...input]);
    expect(shuffled.sort()).toEqual(input.sort());
  });
});

describe('hashString', () => {
  it('is stable', () => {
    expect(hashString('eigenracer')).toBe(hashString('eigenracer'));
    expect(hashString('a')).not.toBe(hashString('b'));
  });
});
