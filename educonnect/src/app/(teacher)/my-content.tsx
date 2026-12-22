import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/context/AuthContext';
import { getCourses, getExams } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { Badge, Card, EmptyState, LoadingSpinner } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Lesson, Question } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type TabKey = 'lessons' | 'questions';

export default function MyContentScreen() {
  const theme = useTheme();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<TabKey>('lessons');

  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchContent = useCallback(async () => {
    if (!user) return;
    try {
      // Fetch teacher's courses → lesson IDs
      const courses = await getCourses({ teacher_id: user.id });
      const courseIds = courses.map((c) => c.id);

      let fetchedLessons: Lesson[] = [];
      if (courseIds.length > 0) {
        const { data, error } = await supabase
          .from('lessons')
          .select('*')
          .in('course_id', courseIds)
          .order('created_at', { ascending: false });
        if (error) throw error;
        fetchedLessons = data ?? [];
      }

      // Fetch teacher's exams → questions
      const exams = await getExams({ teacher_id: user.id });
      const examIds = exams.map((e) => e.id);

      let fetchedQuestions: Question[] = [];
      if (examIds.length > 0) {
        const { data, error } = await supabase
          .from('questions')
          .select('*')
          .in('exam_id', examIds)
          .order('created_at', { ascending: false });
        if (error) throw error;
        fetchedQuestions = data ?? [];
      }

      setLessons(fetchedLessons);
      setQuestions(fetchedQuestions);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load content.';
      Alert.alert('Error', msg);
    }
  }, [user]);

  useEffect(() => {
    fetchContent().finally(() => setLoading(false));
  }, [fetchContent]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchContent();
    setRefreshing(false);
  }, [fetchContent]);

  const deleteLesson = (id: string) => {
    Alert.alert('Delete Lesson', 'Are you sure you want to delete this lesson?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const { error } = await supabase.from('lessons').delete().eq('id', id);
            if (error) throw error;
            setLessons((prev) => prev.filter((l) => l.id !== id));
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Delete failed.';
            Alert.alert('Error', msg);
          }
        },
      },
    ]);
  };

  const deleteQuestion = (id: string) => {
    Alert.alert('Delete Question', 'Are you sure you want to delete this question?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const { error } = await supabase.from('questions').delete().eq('id', id);
            if (error) throw error;
            setQuestions((prev) => prev.filter((q) => q.id !== id));
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Delete failed.';
            Alert.alert('Error', msg);
          }
        },
      },
    ]);
  };

  const lessonTypeColor: Record<string, string> = {
    video: '#7C3AED',
    audio: '#059669',
    pdf: '#D97706',
  };

  const difficultyVariant: Record<string, 'success' | 'warning' | 'danger'> = {
    easy: 'success',
    medium: 'warning',
    hard: 'danger',
  };

  if (loading) return <LoadingSpinner message="Loading content…" />;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} />
      }
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.screenTitle, { color: theme.text }]}>My Content</Text>

      {/* Tab Switch */}
      <View style={[styles.tabRow, { backgroundColor: theme.backgroundElement }]}>
        {(['lessons', 'questions'] as TabKey[]).map((tab) => {
          const active = tab === activeTab;
          return (
            <Pressable
              key={tab}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabText, { color: active ? '#fff' : theme.textSecondary }]}>
                {tab === 'lessons' ? `Lessons (${lessons.length})` : `Questions (${questions.length})`}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Lessons Tab */}
      {activeTab === 'lessons' && (
        <View style={styles.list}>
          {lessons.length === 0 ? (
            <EmptyState
              title="No lessons yet"
              description="Upload your first lesson to see it here."
            />
          ) : (
            lessons.map((lesson) => (
              <Card key={lesson.id} style={styles.itemCard}>
                <View style={styles.itemHeader}>
                  <View style={styles.itemInfo}>
                    <Text style={[styles.itemTitle, { color: theme.text }]} numberOfLines={2}>
                      {lesson.title}
                    </Text>
                    <Text style={[styles.itemMeta, { color: theme.textSecondary }]}>
                      {new Date(lesson.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  <Pressable
                    style={styles.deleteBtn}
                    onPress={() => deleteLesson(lesson.id)}
                    hitSlop={8}
                  >
                    <Ionicons name="trash-outline" size={18} color="#EF4444" />
                  </Pressable>
                </View>
                <View style={styles.itemBadges}>
                  <View
                    style={[
                      styles.typeBadge,
                      { backgroundColor: lessonTypeColor[lesson.lesson_type] ?? '#6B7280' },
                    ]}
                  >
                    <Text style={styles.typeBadgeText}>{lesson.lesson_type.toUpperCase()}</Text>
                  </View>
                  {lesson.is_premium && <Badge label="Premium" variant="premium" />}
                </View>
              </Card>
            ))
          )}
        </View>
      )}

      {/* Questions Tab */}
      {activeTab === 'questions' && (
        <View style={styles.list}>
          {questions.length === 0 ? (
            <EmptyState
              title="No questions yet"
              description="Upload your first question to see it here."
            />
          ) : (
            questions.map((q) => (
              <Card key={q.id} style={styles.itemCard}>
                <View style={styles.itemHeader}>
                  <View style={styles.itemInfo}>
                    <Text style={[styles.itemTitle, { color: theme.text }]} numberOfLines={3}>
                      {q.question_text}
                    </Text>
                    <Text style={[styles.itemMeta, { color: theme.textSecondary }]}>
                      {new Date(q.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  <Pressable
                    style={styles.deleteBtn}
                    onPress={() => deleteQuestion(q.id)}
                    hitSlop={8}
                  >
                    <Ionicons name="trash-outline" size={18} color="#EF4444" />
                  </Pressable>
                </View>
                <Badge
                  label={q.difficulty}
                  variant={difficultyVariant[q.difficulty] ?? 'default'}
                />
              </Card>
            ))
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: Spacing.three, paddingTop: 56, paddingBottom: 40 },

  screenTitle: { fontSize: 22, fontWeight: '700', marginBottom: Spacing.three },

  tabRow: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 4,
    marginBottom: Spacing.three,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.two,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: PRIMARY },
  tabText: { fontSize: 14, fontWeight: '600' },

  list: { gap: Spacing.two },
  itemCard: { gap: Spacing.one },
  itemHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  itemInfo: { flex: 1, marginRight: Spacing.two },
  itemTitle: { fontSize: 14, fontWeight: '600', lineHeight: 20 },
  itemMeta: { fontSize: 12, marginTop: 2 },
  deleteBtn: { padding: 4 },
  itemBadges: { flexDirection: 'row', gap: Spacing.one, flexWrap: 'wrap', marginTop: 4 },
  typeBadge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    borderRadius: 99,
    alignSelf: 'flex-start',
  },
  typeBadgeText: { color: '#fff', fontSize: 11, fontWeight: '600', letterSpacing: 0.4 },
});
