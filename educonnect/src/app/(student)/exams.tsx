import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useExams } from '@/hooks/useExams';
import { useAuth } from '@/context/AuthContext';
import { Badge, Card, EmptyState, LoadingSpinner } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Exam } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

const PRIMARY = '#4F46E5';

const SUBJECTS = ['All', 'Math', 'English', 'Sciences', 'Commerce', 'Arts', 'Technology'];

type AttemptSummary = {
  exam_id: string;
  score: number;
  total_questions: number;
  passed: boolean | null;
};

function ExamCard({
  exam,
  attempt,
}: {
  exam: Exam;
  attempt?: AttemptSummary;
}) {
  const theme = useTheme();

  return (
    <Card
      style={styles.examCard}
      onPress={() => router.push(`/(student)/exams/${exam.id}` as never)}
    >
      <View style={styles.examTop}>
        <View style={styles.examMeta}>
          <Text style={[styles.examTitle, { color: theme.text }]} numberOfLines={2}>
            {exam.title}
          </Text>
          <View style={styles.examTags}>
            {exam.subject ? (
              <View style={[styles.tag, { backgroundColor: '#E0E7FF' }]}>
                <Text style={[styles.tagText, { color: PRIMARY }]}>{exam.subject}</Text>
              </View>
            ) : null}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
      </View>

      <View style={styles.examStats}>
        <View style={styles.statItem}>
          <Ionicons name="time-outline" size={14} color={theme.textSecondary} />
          <Text style={[styles.statText, { color: theme.textSecondary }]}>
            {exam.duration_minutes} min
          </Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="checkmark-circle-outline" size={14} color={theme.textSecondary} />
          <Text style={[styles.statText, { color: theme.textSecondary }]}>
            Pass: {exam.pass_score}%
          </Text>
        </View>
      </View>

      {attempt !== undefined ? (
        <View style={styles.attemptRow}>
          <Text style={[styles.attemptLabel, { color: theme.textSecondary }]}>
            Last attempt: {attempt.score}/{attempt.total_questions}
          </Text>
          <Badge
            label={attempt.passed ? 'Passed' : 'Failed'}
            variant={attempt.passed ? 'success' : 'danger'}
          />
        </View>
      ) : null}
    </Card>
  );
}

export default function ExamsScreen() {
  const theme = useTheme();
  const { user } = useAuth();

  const [selectedSubject, setSelectedSubject] = useState('All');
  const [refreshing, setRefreshing] = useState(false);
  const [attempts, setAttempts] = useState<AttemptSummary[]>([]);

  const filters = useMemo(
    () =>
      selectedSubject !== 'All'
        ? { subject: selectedSubject, is_published: true }
        : { is_published: true },
    [selectedSubject],
  );

  const { exams, loading, refetch } = useExams(filters);

  // Load past attempts for the current user
  const loadAttempts = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('exam_attempts')
      .select('exam_id, score, total_questions, passed')
      .eq('student_id', user.id)
      .order('submitted_at', { ascending: false });
    if (data) {
      // Keep only the most recent attempt per exam
      const seen = new Set<string>();
      const unique: AttemptSummary[] = [];
      for (const a of data) {
        if (!seen.has(a.exam_id)) {
          seen.add(a.exam_id);
          unique.push({
            exam_id: a.exam_id,
            score: a.score ?? 0,
            total_questions: a.total_questions,
            passed: a.passed,
          });
        }
      }
      setAttempts(unique);
    }
  }, [user]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetch(), loadAttempts()]);
    setRefreshing(false);
  }, [refetch, loadAttempts]);

  // Load attempts on mount
  React.useEffect(() => {
    loadAttempts();
  }, [loadAttempts]);

  const attemptMap = useMemo(() => {
    const map = new Map<string, AttemptSummary>();
    for (const a of attempts) map.set(a.exam_id, a);
    return map;
  }, [attempts]);

  if (loading && exams.length === 0) return <LoadingSpinner message="Loading exams…" />;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.background }]}>
        <Text style={[styles.screenTitle, { color: theme.text }]}>Exams</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {SUBJECTS.map((s) => {
            const active = s === selectedSubject;
            return (
              <Pressable
                key={s}
                style={[
                  styles.chip,
                  active
                    ? { backgroundColor: PRIMARY }
                    : { backgroundColor: theme.backgroundElement },
                ]}
                onPress={() => setSelectedSubject(s)}
              >
                <Text style={[styles.chipText, { color: active ? '#fff' : theme.text }]}>
                  {s}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* List */}
      <FlatList
        data={exams}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} />
        }
        ListEmptyComponent={
          <EmptyState
            title="No exams available"
            description="Check back later or try a different subject."
          />
        }
        renderItem={({ item }) => (
          <ExamCard exam={item} attempt={attemptMap.get(item.id)} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    paddingTop: 56,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
  },
  screenTitle: { fontSize: 24, fontWeight: '700', marginBottom: Spacing.two },

  chips: { paddingRight: Spacing.three, gap: Spacing.one, paddingBottom: Spacing.two },
  chip: { paddingHorizontal: Spacing.two, paddingVertical: 6, borderRadius: 99 },
  chipText: { fontSize: 13, fontWeight: '600' },

  list: { paddingHorizontal: Spacing.three, paddingBottom: 32, gap: Spacing.two },

  examCard: { padding: Spacing.three },
  examTop: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  examMeta: { flex: 1 },
  examTitle: { fontSize: 15, fontWeight: '600', marginBottom: 6 },
  examTags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  tag: { paddingHorizontal: Spacing.two, paddingVertical: 2, borderRadius: 99 },
  tagText: { fontSize: 11, fontWeight: '600' },

  examStats: {
    flexDirection: 'row',
    gap: Spacing.three,
    marginTop: Spacing.two,
    paddingTop: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  statItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statText: { fontSize: 12 },

  attemptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.two,
    paddingTop: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  attemptLabel: { fontSize: 13 },
});
