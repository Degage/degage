'use client';

import { useCallback, useEffect, useState } from 'react';

import type { PlayConnectorStatus } from '@/domain/play-connector.model';

export type PlayConnectorStatusState =
  | { state: 'loading'; status: null }
  | { state: 'error'; status: null }
  | { state: 'ready'; status: PlayConnectorStatus };

export const usePlayConnectorStatus = () => {
  const [result, setResult] = useState<PlayConnectorStatusState>({ state: 'loading', status: null });

  const load = useCallback(async (signal?: { cancelled: boolean }) => {
    try {
      const response = await fetch('/api/play-connector');
      if (!response.ok) throw new Error('load failed');
      const data = (await response.json()) as PlayConnectorStatus;
      if (!signal?.cancelled) setResult({ state: 'ready', status: data });
    } catch {
      if (!signal?.cancelled) setResult({ state: 'error', status: null });
    }
  }, []);

  useEffect(() => {
    const signal = { cancelled: false };
    void load(signal);
    return () => {
      signal.cancelled = true;
    };
  }, [load]);

  const setStatus = useCallback((status: PlayConnectorStatus) => setResult({ state: 'ready', status }), []);

  return { ...result, reload: load, setStatus };
};
