import { useCallback, useEffect, useState } from 'react';
import * as api from '../lib/api';
import { LiveClass } from '../lib/database.types';

export function useLiveClasses(filters?: api.LiveClassFilters): {
  liveClasses: LiveClass[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
} {
  const [liveClasses, setLiveClasses] = useState<LiveClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getLiveClasses(filters);
      setLiveClasses(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load live classes');
    } finally {
      setLoading(false);
    }
  }, [filters?.status, filters?.teacher_id, filters?.subject]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { liveClasses, loading, error, refetch: fetch };
}
