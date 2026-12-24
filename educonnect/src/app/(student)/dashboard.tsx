import React, { useCallback, useMemo, useState } from 'react';
import {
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
import { useNotifications } from '@/context/NotificationContext';
import { useCourses } from '@/hooks/useCourses';
import { useExams } from '@/hooks/useExams';
import { useLiveClasses } from '@/hooks/useLiveClasses';
import { Avatar, Badge, Card, EmptyState, LoadingSpinner } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Course, Exam, LiveClass, Notification } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

// ----------------------------------------------------------------
// Quick-access grid items
// ----------------------------------------------------------------
const QUICK_ITEMS = [
  { label: 'AI Assistant', icon: 'sparkles-outline' as const, route: null },
  { label: 'Universities', icon: 'school-outline' as const, route: '/(student)/search' as const },
  { label: 'Marketplace', icon: 'storefront-outline' as const, route: '/(student)/marketplace' as const },
  { label: 'Hostels', icon: 'bed-outline' as const, route: '/(student)/hostels' as const },
  { label: 'Languages', icon: 'language-outline' as const, route: null },
] as const;

// ----------------------------------------------------------------
// Sub-components
// ----------------------------------------------------------------

function SectionHeader({ title, onSeeAll }: { title: string; onSeeAll?: () => void }) {
  const theme = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
      {onSeeAll ? (
        <Pressable onPress={onSeeAll}>
          <Text style={styles.seeAll}>See All</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function CourseCard({ course }: { course: Course }) {
  const theme = useTheme();
  return (
    <Card
      style={styles.courseCard}
      onPress={() => router.push(`/(student)/courses/${course.id}` as never)}
    >
      <View style={[styles.courseThumbnail, { backgroundColor: '#E0E7FF' }]}>
        <Ionicons name="book" size={28} color={PRIMARY} />
      </View>
      <Text style={[styles.courseTitle, { color: theme.text }]} numberOfLines={2}>
        {course.title}
      </Text>
      {course.subject ? (
        <Text style={[styles.courseSubject, { color: theme.textSecondary }]}>
          {course.subject}
        </Text>
      ) : null}
      {course.is_premium ? (
        <Badge label="Premium" variant="premium" />
      ) : (
        <Badge label="Free" variant="free" />
      )}
    </Card>
  );
}

function ExamRow({ exam }: { exam: Exam }) {
  const theme = useTheme();
  return (
    <Card
      style={styles.examRow}
      onPress={() => router.push(`/(student)/exams/${exam.id}` as never)}
    >
      <View style={styles.examRowLeft}>
        <Ionicons name="pencil" size={20} color={PRIMARY} />
        <View style={styles.examRowText}>
          <Text style={[styles.examTitle, { color: theme.text }]} numberOfLines={1}>
            {exam.title}
          </Text>
          <Text style={[styles.examMeta, { color: theme.textSecondary }]}>
            {exam.subject ?? 'General'} · {exam.duration_minutes} min
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
    </Card>
  );
}

function LiveClassRow({ lc }: { lc: LiveClass }) {
  const theme = useTheme();
  const isLive = lc.status === 'live';
  return (
    <Card style={styles.examRow}>
      <View style={styles.examRowLeft}>
        <Ionicons name="videocam" size={20} color={isLive ? '#EF4444' : PRIMARY} />
        <View style={styles.examRowText}>
          <Text style={[styles.examTitle, { color: theme.text }]} numberOfLines={1}>
            {lc.title}
          </Text>
          <Text style={[styles.examMeta, { color: theme.textSecondary }]}>
            {lc.subject ?? 'General'} · {lc.duration_minutes} min
          </Text>
        </View>
      </View>
      {isLive ? <Badge label="LIVE" variant="live" /> : null}
    </Card>
  );
}

function NotificationRow({ n }: { n: Notification }) {
  const theme = useTheme();
  return (
    <View style={[styles.notifRow, { borderBottomColor: theme.backgroundSelected }]}>
      <View style={[styles.notifDot, { backgroundColor: n.is_read ? 'transparent' : PRIMARY }]} />
      <View style={styles.notifContent}>
        <Text style={[styles.notifTitle, { color: theme.text }]} numberOfLines={1}>
          {n.title}
        </Text>
        {n.body ? (
          <Text style={[styles.notifBody, { color: theme.textSecondary }]} numberOfLines={2}>
            {n.body}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

// ----------------------------------------------------------------
// Screen
// ----------------------------------------------------------------

export default function DashboardScreen() {
  const theme = useTheme();
  const { profile, user } = useAuth();
  const { notifications } = useNotifications();

  const todayStart = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  }, []);

  const todayEnd = useMemo(() => {
    const d = new Date();
    d.setHours(23, 59, 59, 999);
    return d.toISOString();
  }, []);

  const { courses: enrolledCourses, loading: coursesLoading, refetch: refetchCourses } = useCourses();
  const { exams, loading: examsLoading, refetch: refetchExams } = useExams({ is_published: true });
  const { liveClasses, loading: liveLoading, refetch: refetchLive } = useLiveClasses();
  const [refreshing, setRefreshing] = useState(false);

  // Filter live classes to today
  const todayClasses = useMemo(
    () =>
      liveClasses.filter((lc) => {
        const t = lc.scheduled_at;
        return t >= todayStart && t <= todayEnd;
      }),
    [liveClasses, todayStart, todayEnd],
  );

  const recentNotifs = notifications.slice(0, 3);
  const topCourses = enrolledCourses.slice(0, 5);
  const upcomingExams = exams.slice(0, 3);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchCourses(), refetchExams(), refetchLive()]);
    setRefreshing(false);
  }, [refetchCourses, refetchExams, refetchLive]);

  const isLoading = coursesLoading && examsLoading && liveLoading;

  if (isLoading) return <LoadingSpinner message="Loading dashboard…" />;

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
        <View style={styles.headerText}>
          <Text style={[styles.greeting, { color: theme.textSecondary }]}>Good day,</Text>
          <Text style={[styles.name, { color: theme.text }]}>
            {profile?.full_name
              ? profile.full_name.split(' ')[0]
              : user?.email?.split('@')[0] ?? 'there'} 👋
          </Text>
        </View>
        <Avatar uri={profile?.avatar_url} name={profile?.full_name ?? undefined} size="md" />
      </View>

      {/* Quick Stats */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: '#EDE9FE' }]}>
          <Text style={[styles.statNum, { color: PRIMARY }]}>{enrolledCourses.length}</Text>
          <Text style={[styles.statLabel, { color: '#5B21B6' }]}>Courses</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#D1FAE5' }]}>
          <Text style={[styles.statNum, { color: '#059669' }]}>{exams.length}</Text>
          <Text style={[styles.statLabel, { color: '#065F46' }]}>Exams</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#FEF3C7' }]}>
          <Text style={[styles.statNum, { color: '#D97706' }]}>Active</Text>
          <Text style={[styles.statLabel, { color: '#92400E' }]}>Status</Text>
        </View>
      </View>

      {/* My Courses */}
      <SectionHeader
        title="My Courses"
        onSeeAll={() => router.push('/(student)/courses' as never)}
      />
      {topCourses.length === 0 ? (
        <EmptyState title="No courses yet" description="Explore and enrol in courses." />
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.hScroll}
        >
          {topCourses.map((c) => (
            <CourseCard key={c.id} course={c} />
          ))}
        </ScrollView>
      )}

      {/* Upcoming Exams */}
      <SectionHeader
        title="Upcoming Exams"
        onSeeAll={() => router.push('/(student)/exams' as never)}
      />
      {upcomingExams.length === 0 ? (
        <EmptyState title="No exams available" />
      ) : (
        <View style={styles.listSection}>
          {upcomingExams.map((e) => (
            <ExamRow key={e.id} exam={e} />
          ))}
        </View>
      )}

      {/* Live Classes Today */}
      <SectionHeader title="Live Classes Today" />
      {todayClasses.length === 0 ? (
        <EmptyState title="No live classes today" />
      ) : (
        <View style={styles.listSection}>
          {todayClasses.map((lc) => (
            <LiveClassRow key={lc.id} lc={lc} />
          ))}
        </View>
      )}

      {/* Recent Notifications */}
      <SectionHeader
        title="Recent Notifications"
        onSeeAll={() => {/* Navigate to notifications list */}}
      />
      {recentNotifs.length === 0 ? (
        <EmptyState title="No notifications" />
      ) : (
        <Card style={styles.notifCard}>
          {recentNotifs.map((n) => (
            <NotificationRow key={n.id} n={n} />
          ))}
        </Card>
      )}

      {/* Quick Access Grid */}
      <Text style={[styles.sectionTitle, { color: theme.text, marginTop: Spacing.three }]}>
        Quick Access
      </Text>
      <View style={styles.quickGrid}>
        {QUICK_ITEMS.map((item) => (
          <Pressable
            key={item.label}
            style={[styles.quickItem, { backgroundColor: theme.backgroundElement }]}
            onPress={() => {
              if (item.route) router.push(item.route as never);
            }}
          >
            <Ionicons name={item.icon} size={28} color={PRIMARY} />
            <Text style={[styles.quickLabel, { color: theme.text }]}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: Spacing.three, paddingTop: 56, paddingBottom: 32 },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.three },
  headerText: {},
  greeting: { fontSize: 13 },
  name: { fontSize: 20, fontWeight: '700', marginTop: 2 },

  statsRow: { flexDirection: 'row', gap: Spacing.two, marginBottom: Spacing.three },
  statCard: { flex: 1, borderRadius: 12, padding: Spacing.two, alignItems: 'center' },
  statNum: { fontSize: 20, fontWeight: '700' },
  statLabel: { fontSize: 11, fontWeight: '600', marginTop: 2 },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.three, marginBottom: Spacing.two },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  seeAll: { fontSize: 13, color: PRIMARY, fontWeight: '600' },

  hScroll: { paddingRight: Spacing.three, gap: Spacing.two },
  courseCard: { width: 160 },
  courseThumbnail: { width: '100%', height: 90, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.two },
  courseTitle: { fontSize: 13, fontWeight: '600', marginBottom: 4 },
  courseSubject: { fontSize: 12, marginBottom: 6 },

  listSection: { gap: Spacing.two },
  examRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: Spacing.two },
  examRowLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: Spacing.two },
  examRowText: { flex: 1 },
  examTitle: { fontSize: 14, fontWeight: '600' },
  examMeta: { fontSize: 12, marginTop: 2 },

  notifCard: { padding: 0, overflow: 'hidden' },
  notifRow: { flexDirection: 'row', alignItems: 'flex-start', padding: Spacing.three, borderBottomWidth: 1 },
  notifDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5, marginRight: Spacing.two },
  notifContent: { flex: 1 },
  notifTitle: { fontSize: 14, fontWeight: '600' },
  notifBody: { fontSize: 13, marginTop: 2, lineHeight: 18 },

  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.two },
  quickItem: { width: '30%', aspectRatio: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 6 },
  quickLabel: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
});
