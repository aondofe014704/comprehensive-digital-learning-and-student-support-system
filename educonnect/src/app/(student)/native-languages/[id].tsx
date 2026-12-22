import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { AudioPlayer, Badge, EmptyState, LoadingSpinner, PaywallModal } from '@/components/ui';
import * as api from '@/lib/api';
import type { LanguageCourse, LanguageLesson } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

export default function NativeLanguageDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { user } = useAuth();

  const [course, setCourse] = useState<LanguageCourse | null>(null);
  const [lessons, setLessons] = useState<LanguageLesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);
  const [paywallVisible, setPaywallVisible] = useState(false);

  const loadData = useCallback(async () => {
    if (!id || !user) return;
    try {
      const [courseData, lessonsData, access] = await Promise.all([
        api.getLanguageCourse(id),
        api.getLanguageLessons(id),
        api.checkAccess(user.id, 'language_course', id),
      ]);
      setCourse(courseData);
      setLessons(lessonsData);
      setHasAccess(access);

      // Show paywall immediately if premium and no access
      if (courseData?.is_premium && !access) {
        setPaywallVisible(true);
      }
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to load course');
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingSpinner message="Loading course…" />;

  if (!course) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>Course not found.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={[styles.hero, { backgroundColor: '#FEF3C7' }]}>
          <Text style={styles.heroEmoji}>🗣️</Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.langName, { color: PRIMARY }]}>{course.language_name}</Text>
          <Text style={[styles.title, { color: theme.text }]}>{course.title}</Text>

          {course.is_premium ? (
            <View style={styles.badgeRow}>
              <Badge label="Premium" variant="premium" />
              {course.price != null ? (
                <Text style={[styles.priceText, { color: theme.textSecondary }]}>
                  ₦{course.price.toLocaleString()}
                </Text>
              ) : null}
            </View>
          ) : (
            <Badge label="Free" variant="free" />
          )}

          {course.description ? (
            <Text style={[styles.description, { color: theme.textSecondary }]}>
              {course.description}
            </Text>
          ) : null}
        </View>

        {/* Lessons */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Lessons ({lessons.length})
        </Text>

        {lessons.length === 0 ? (
          <EmptyState title="No lessons yet" description="Lessons will appear here when available." />
        ) : (
          lessons.map((lesson) => (
            <LessonRow
              key={lesson.id}
              lesson={lesson}
              locked={course.is_premium && !hasAccess}
            />
          ))
        )}
      </ScrollView>

      {course.is_premium ? (
        <PaywallModal
          visible={paywallVisible}
          onClose={() => setPaywallVisible(false)}
          onSubscribe={() => {
            setPaywallVisible(false);
            Alert.alert('Payment', 'Redirect to payment screen.');
          }}
          contentTitle={course.title}
          price={course.price != null ? `₦${course.price.toLocaleString()}` : 'Premium'}
        />
      ) : null}
    </View>
  );
}

function LessonRow({ lesson, locked }: { lesson: LanguageLesson; locked: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.lessonCard, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.lessonHeader}>
        <View style={[styles.orderBadge, { backgroundColor: PRIMARY }]}>
          <Text style={styles.orderText}>{lesson.order_index}</Text>
        </View>
        <Text style={[styles.lessonTitle, { color: theme.text }]} numberOfLines={2}>
          {lesson.title}
        </Text>
        {locked ? <Text style={styles.lockIcon}>🔒</Text> : null}
      </View>

      {!locked && lesson.audio_url ? (
        <AudioPlayer uri={lesson.audio_url} title={lesson.title} />
      ) : !locked && lesson.transcript ? (
        <Text style={[styles.transcript, { color: theme.textSecondary }]}>
          {lesson.transcript}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingBottom: 40 },
  hero: { height: 120, alignItems: 'center', justifyContent: 'center' },
  heroEmoji: { fontSize: 50 },
  section: { padding: Spacing.three, gap: 8 },
  langName: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  title: { fontSize: 20, fontWeight: '700' },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  priceText: { fontSize: 14 },
  description: { fontSize: 14, lineHeight: 22, marginTop: 4 },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    paddingHorizontal: Spacing.three,
    marginBottom: Spacing.two,
  },
  lessonCard: {
    marginHorizontal: Spacing.three,
    marginBottom: Spacing.two,
    borderRadius: 10,
    padding: Spacing.two,
    gap: Spacing.two,
  },
  lessonHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  orderBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  lessonTitle: { flex: 1, fontSize: 14, fontWeight: '600' },
  lockIcon: { fontSize: 16 },
  transcript: { fontSize: 13, lineHeight: 20 },
});
