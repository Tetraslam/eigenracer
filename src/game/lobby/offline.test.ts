import { describe, expect, it } from 'vitest';
import { createOfflineLobby } from './client';
import { MAX_RACERS } from './types';

describe('createOfflineLobby', () => {
  it('creates 8 slots', () => {
    const lobby = createOfflineLobby('Test', '#fff', true);
    expect(lobby.slots).toHaveLength(MAX_RACERS);
  });

  it('fills AI when fillWithAi is true', () => {
    const lobby = createOfflineLobby('Test', '#fff', true);
    const ai = lobby.slots.filter((s) => s.kind === 'ai');
    expect(ai.length).toBe(7);
    expect(lobby.slots.filter((s) => s.kind === 'human')).toHaveLength(1);
  });

  it('no AI when fillWithAi is false', () => {
    const lobby = createOfflineLobby('Test', '#fff', false);
    expect(lobby.slots.filter((s) => s.kind === 'ai')).toHaveLength(0);
    expect(lobby.slots.filter((s) => s.kind === 'empty')).toHaveLength(7);
  });
});
