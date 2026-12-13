import { describe, expect, it, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { useAddScore } from './use-scores';
import { insertScoreSchema } from '../lib/types';

describe('synthetic score workflow', () => {
  beforeEach(() => localStorage.clear());
  it('validates and saves a score to isolated local storage', async () => {
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(() => useAddScore(), { wrapper });
    const score = { playerName: 'Synthetic Player', gameType: 'math' as const, score: 42 };
    await act(async () => { await result.current.mutateAsync(score); });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(JSON.parse(localStorage.getItem('kidszone_scores') || '[]')).toEqual([expect.objectContaining(score)]);
  });
  it('rejects empty names and unknown game types', () => {
    expect(insertScoreSchema.safeParse({ playerName: '', gameType: 'math', score: 42 }).success).toBe(false);
    expect(insertScoreSchema.safeParse({ playerName: 'Synthetic Player', gameType: 'unknown', score: 42 }).success).toBe(false);
  });
});