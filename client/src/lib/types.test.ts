import { describe, expect, it } from 'vitest';
import { insertScoreSchema } from './types';

describe('score validation', () => {
  it('accepts a synthetic score', () => {
    const score = { playerName: 'Synthetic Player', gameType: 'math', score: 42 };
    expect(insertScoreSchema.parse(score)).toEqual(score);
  });
  it('rejects an empty name and an unknown game', () => {
    expect(insertScoreSchema.safeParse({ playerName: '', gameType: 'math', score: 42 }).success).toBe(false);
    expect(insertScoreSchema.safeParse({ playerName: 'Synthetic Player', gameType: 'unknown', score: 42 }).success).toBe(false);
  });
});
