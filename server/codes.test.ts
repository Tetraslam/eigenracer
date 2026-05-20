import { describe, expect, it } from 'vitest';
import { generateLobbyCode } from './codes';

describe('generateLobbyCode', () => {
  it('returns 6 uppercase alphanumeric chars', () => {
    const code = generateLobbyCode();
    expect(code).toHaveLength(6);
    expect(code).toMatch(/^[A-Z2-9]+$/);
  });

  it('generates varied codes', () => {
    const codes = new Set(Array.from({ length: 50 }, () => generateLobbyCode()));
    expect(codes.size).toBeGreaterThan(40);
  });
});
