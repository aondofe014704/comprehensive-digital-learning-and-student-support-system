import { useCallback, useState } from 'react';
import * as api from '../lib/api';

export function useSearch(): {
  query: string;
  setQuery: (q: string) => void;
  results: api.SearchResults | null;
  loading: boolean;
  search: (q: string) => void;
} {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<api.SearchResults | null>(null);
  const [loading, setLoading] = useState(false);

  const search = useCallback(async (q: string) => {
    setQuery(q);
    if (!q.trim()) {
      setResults(null);
      return;
    }
    setLoading(true);
    try {
      const data = await api.searchAll(q);
      setResults(data);
    } catch {
      setResults(null);
    } finally {
      setLoading(false);
    }
  }, []);

  return { query, setQuery, results, loading, search };
}
