import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAuth } from '@/context/AuthContext';
import { getCourses } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { Avatar, Card, EmptyState, LoadingSpinner, SearchBar } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Course, Profile, Subscription } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

interface StudentRow {
  profile: Profile;
  courseName: string;
  enrolledAt: string;
}

export default function StudentsScreen() {
  const theme = useTheme();
  const { user } = useAuth();

  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchStudents = useCallback(async () => {
    if (!user) return;
    try {
      // 1. Fetch teacher's courses
      const courses = await getCourses({ teacher_id: user.id });
      const courseIds = courses.map((c) => c.id);
      const courseMap = new Map<string, string>(courses.map((c) => [c.id, c.title]));

      if (courseIds.length === 0) {
        setStudents([]);
        return;
      }

      // 2. Fetch active subscriptions for those courses
      const { data: subs, error: subsError } = await supabase
        .from('subscriptions')
        .select('*')
        .in('item_id', courseIds)
        .eq('item_type', 'course')
        .eq('is_active', true);
      if (subsError) throw subsError;

      const subscriptions: Subscription[] = subs ?? [];
      if (subscriptions.length === 0) {
        setStudents([]);
        return;
      }

      // 3. Fetch profiles for enrolled student user_ids
      const studentIds = [...new Set(subscriptions.map((s) => s.user_id))];
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .in('user_id', studentIds);
      if (profilesError) throw profilesError;

      const profileMap = new Map<string, Profile>(
        (profiles ?? []).map((p) => [p.user_id, p as Profile])
      );

      // 4. Join
      const rows: StudentRow[] = subscriptions
        .map((sub) => {
          const profile = profileMap.get(sub.user_id);
          if (!profile) return null;
          return {
            profile,
            courseName: courseMap.get(sub.item_id) ?? 'Unknown Course',
            enrolledAt: sub.created_at,
          };
        })
        .filter((r): r is StudentRow => r !== null);

      setStudents(rows);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load students.';
      Alert.alert('Error', msg);
    }
  }, [user]);

  useEffect(() => {
    fetchStudents().finally(() => setLoading(false));
  }, [fetchStudents]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchStudents();
    setRefreshing(false);
  }, [fetchStudents]);

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return students;
    const q = searchQuery.toLowerCase();
    return students.filter(
      (s) =>
        (s.profile.full_name ?? '').toLowerCase().includes(q) ||
        (s.profile.email ?? '').toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  if (loading) return <LoadingSpinner message="Loading students…" />;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} />
      }
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.screenTitle, { color: theme.text }]}>Students</Text>

      <View style={styles.searchBar}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by name or email…"
        />
      </View>

      {filtered.length === 0 ? (
        <EmptyState
          title={searchQuery ? 'No students match your search' : 'No students enrolled yet'}
          description={
            searchQuery
              ? 'Try a different search term.'
              : 'Students who enrol in your courses will appear here.'
          }
        />
      ) : (
        <View style={styles.list}>
          {filtered.map((row, index) => (
            <Card key={`${row.profile.user_id}-${index}`} style={styles.studentCard}>
              <View style={styles.studentRow}>
                <Avatar
                  uri={row.profile.avatar_url}
                  name={row.profile.full_name ?? undefined}
                  size="md"
                />
                <View style={styles.studentInfo}>
                  <Text style={[styles.studentName, { color: theme.text }]}>
                    {row.profile.full_name ?? 'Unknown'}
                  </Text>
                  {row.profile.email ? (
                    <Text style={[styles.studentEmail, { color: theme.textSecondary }]}>
                      {row.profile.email}
                    </Text>
                  ) : null}
                  <Text style={[styles.courseName, { color: PRIMARY }]} numberOfLines={1}>
                    {row.courseName}
                  </Text>
                  <Text style={[styles.enrolledDate, { color: theme.textSecondary }]}>
                    Enrolled {new Date(row.enrolledAt).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: Spacing.three, paddingTop: 56, paddingBottom: 40 },

  screenTitle: { fontSize: 22, fontWeight: '700', marginBottom: Spacing.three },
  searchBar: { marginBottom: Spacing.three },

  list: { gap: Spacing.two },
  studentCard: {},
  studentRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  studentInfo: { flex: 1 },
  studentName: { fontSize: 15, fontWeight: '600' },
  studentEmail: { fontSize: 13, marginTop: 2 },
  courseName: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  enrolledDate: { fontSize: 12, marginTop: 2 },
});
