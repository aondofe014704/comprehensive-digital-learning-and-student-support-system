import { useCallback, useEffect, useState } from 'react';
import * as api from '../lib/api';
import { Exam } from '../lib/database.types';

export function useExams(filters?: api.ExamFilters): {
  exams: Exam[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
} {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getExams(filters);
      setExams(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load exams');
    } finally {
      setLoading(false);
    }
  }, [filters?.subject, filters?.teacher_id, filters?.is_published]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { exams, loading, error, refetch: fetch };
}
