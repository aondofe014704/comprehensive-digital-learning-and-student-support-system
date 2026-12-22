import { useCallback, useEffect, useState } from 'react';
import * as api from '../lib/api';
import { Course } from '../lib/database.types';

export function useCourses(filters?: api.CourseFilters): {
  courses: Course[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
} {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getCourses(filters);
      setCourses(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  }, [filters?.subject, filters?.is_premium, filters?.teacher_id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { courses, loading, error, refetch: fetch };
}
