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
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/context/AuthContext';
import { getCourses, getLiveClasses } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { Badge, Card, EmptyState, LoadingSpinner } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Course, LiveClass } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

interface DashboardStats {
  courseCount: number;
  lessonCount: number;
  questionCount: number;
  upcomingClassCount: number;
}

export default function TeacherDashboard() {
  const theme = useTheme();
  const { user, profile } = useAuth();

  const [stats, setStats] = useState<DashboardStats>({
    courseCount: 0,
    lessonCount: 0,
    questionCount: 0,
    upcomingClassCount: 0,
  });
  const [recentCourses, setRecentCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    if (!user) return;
    try {
      // Fetch teacher's courses
      const courses = await getCourses({ teacher_id: user.id });
      const courseIds = courses.map((c) => c.id);

      // Count lessons in those courses
      let lessonCount = 0;
      if (courseIds.length > 0) {
        const { count } = await supabase
          .from('lessons')
          .select('id', { count: 'exact', head: true })
          .in('course_id', courseIds);
        lessonCount = count ?? 0;
      }

      // Count questions in teacher's exams
      let questionCount = 0;
      const { data: exams } = await supabase
        .from('exams')
        .select('id')
        .eq('teacher_id', user.id);
      const examIds = (exams ?? []).map((e) => e.id);
      if (examIds.length > 0) {
        const { count } = await supabase
          .from('questions')
          .select('id', { count: 'exact', head: true })
          .in('exam_id', examIds);
        questionCount = count ?? 0;
      }

      // Count upcoming live classes
      const liveClasses = await getLiveClasses({ teacher_id: user.id, status: 'scheduled' });

      setStats({
        courseCount: courses.length,
        lessonCount,
        questionCount,
        upcomingClassCount: liveClasses.length,
      });
      setRecentCourses(courses.slice(0, 5));
    } catch (err) {
      Alert.alert('Error', 'Failed to load dashboard data.');
    }
  }, [user]);

  useEffect(() => {
    fetchData().finally(() => setLoading(false));
  }, [fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  if (loading) return <LoadingSpinner message="Loading dashboard…" />;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.greeting, { color: theme.textSecondary }]}>Welcome,</Text>
        <Text style={[styles.name, { color: theme.text }]}>
          {profile?.full_name ?? 'Teacher'} 👋
        </Text>
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: '#EDE9FE' }]}>
          <Text style={[styles.statNum, { color: PRIMARY }]}>{stats.courseCount}</Text>
          <Text style={[styles.statLabel, { color: '#5B21B6' }]}>Courses</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#D1FAE5' }]}>
          <Text style={[styles.statNum, { color: '#059669' }]}>{stats.lessonCount}</Text>
          <Text style={[styles.statLabel, { color: '#065F46' }]}>Lessons</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#FEF3C7' }]}>
          <Text style={[styles.statNum, { color: '#D97706' }]}>{stats.questionCount}</Text>
          <Text style={[styles.statLabel, { color: '#92400E' }]}>Questions</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#FEE2E2' }]}>
          <Text style={[styles.statNum, { color: '#DC2626' }]}>{stats.upcomingClassCount}</Text>
          <Text style={[styles.statLabel, { color: '#991B1B' }]}>Live</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Quick Actions</Text>
      <View style={styles.actionsRow}>
        <Pressable
          style={[styles.actionBtn, { backgroundColor: PRIMARY }]}
          onPress={() => router.push('/(teacher)/upload-lesson' as never)}
        >
          <Ionicons name="cloud-upload-outline" size={20} color="#fff" />
          <Text style={styles.actionBtnText}>Upload Lesson</Text>
        </Pressable>
        <Pressable
          style={[styles.actionBtn, { backgroundColor: '#059669' }]}
          onPress={() => router.push('/(teacher)/upload-question' as never)}
        >
          <Ionicons name="help-circle-outline" size={20} color="#fff" />
          <Text style={styles.actionBtnText}>Upload Question</Text>
        </Pressable>
        <Pressable
          style={[styles.actionBtn, { backgroundColor: '#D97706' }]}
          onPress={() => router.push('/(teacher)/schedule-class' as never)}
        >
          <Ionicons name="videocam-outline" size={20} color="#fff" />
          <Text style={styles.actionBtnText}>Schedule Live</Text>
        </Pressable>
      </View>

      {/* Recent Courses */}
      <Text style={[styles.sectionTitle, { color: theme.text, marginTop: Spacing.three }]}>
        Recent Courses
      </Text>
      {recentCourses.length === 0 ? (
        <EmptyState title="No courses yet" description="Upload a lesson to get started." />
      ) : (
        <View style={styles.list}>
          {recentCourses.map((course) => (
            <Card key={course.id} style={styles.courseRow}>
              <View style={styles.courseRowLeft}>
                <View style={[styles.courseIcon, { backgroundColor: '#EDE9FE' }]}>
                  <Ionicons name="book" size={20} color={PRIMARY} />
                </View>
                <View style={styles.courseText}>
                  <Text style={[styles.courseTitle, { color: theme.text }]} numberOfLines={1}>
                    {course.title}
                  </Text>
                  {course.subject ? (
                    <Text style={[styles.courseMeta, { color: theme.textSecondary }]}>
                      {course.subject}
                    </Text>
                  ) : null}
                  <Text style={[styles.courseMeta, { color: theme.textSecondary }]}>
                    {new Date(course.created_at).toLocaleDateString()}
                  </Text>
                </View>
              </View>
              {course.is_premium ? (
                <Badge label="Premium" variant="premium" />
              ) : (
                <Badge label="Free" variant="free" />
              )}
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: Spacing.three, paddingTop: 56, paddingBottom: 32 },

  header: { marginBottom: Spacing.three },
  greeting: { fontSize: 13 },
  name: { fontSize: 22, fontWeight: '700', marginTop: 2 },

  statsRow: { flexDirection: 'row', gap: Spacing.two, marginBottom: Spacing.three, flexWrap: 'wrap' },
  statCard: { flex: 1, minWidth: '20%', borderRadius: 12, padding: Spacing.two, alignItems: 'center' },
  statNum: { fontSize: 20, fontWeight: '700' },
  statLabel: { fontSize: 10, fontWeight: '600', marginTop: 2, textAlign: 'center' },

  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: Spacing.two },

  actionsRow: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    borderRadius: 10,
    minWidth: 100,
  },
  actionBtnText: { color: '#fff', fontWeight: '600', fontSize: 12 },

  list: { gap: Spacing.two },
  courseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  courseRowLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: Spacing.two },
  courseIcon: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  courseText: { flex: 1 },
  courseTitle: { fontSize: 14, fontWeight: '600' },
  courseMeta: { fontSize: 12, marginTop: 2 },
});
