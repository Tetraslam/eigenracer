import { describe, expect, it } from 'vitest';
import { readSeedFromUrl } from './urlSeed';

describe('readSeedFromUrl', () => {
  it('parses seed from search params', () => {
    const original = globalThis.window;
    const location = { search: '?seed=deadbeef' };
    // @ts-expect-error test stub
    globalThis.window = { location };
    expect(readSeedFromUrl()).toBe('DEADBEEF');
    globalThis.window = original;
  });
});
