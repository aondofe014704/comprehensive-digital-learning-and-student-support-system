import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/context/AuthContext';
import { Badge, Button, LoadingSpinner, PaywallModal } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import * as api from '@/lib/api';
import type { Course, Lesson } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

function formatDuration(seconds: number | null): string {
  if (!seconds) return '';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

function lessonTypeIcon(type: Lesson['lesson_type']): string {
  switch (type) {
    case 'video':
      return 'videocam-outline';
    case 'audio':
      return 'musical-notes-outline';
    case 'pdf':
      return 'document-text-outline';
    default:
      return 'document-outline';
  }
}

export default function CourseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { user } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [paywallVisible, setPaywallVisible] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      const [courseData, lessonData] = await Promise.all([
        api.getCourse(id),
        api.getLessons(id),
      ]);
      setCourse(courseData);
      setLessons(lessonData);

      if (user && courseData) {
        const sub = await api.getSubscription(user.id, 'course', id);
        setEnrolled(!!sub?.is_active);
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

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const handleEnroll = async () => {
    if (!user || !course) return;
    if (course.is_premium && !enrolled) {
      setPaywallVisible(true);
      return;
    }
    try {
      setEnrolling(true);
      await api.enrollCourse(user.id, course.id);
      setEnrolled(true);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Enrollment failed');
    } finally {
      setEnrolling(false);
    }
  };

  const handleLessonPress = (lesson: Lesson) => {
    if (lesson.is_premium && !enrolled) {
      setPaywallVisible(true);
      return;
    }
    router.push(`/(student)/courses/${id}/lessons/${lesson.id}` as never);
  };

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
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} />
        }
      >
        {/* Back button + Hero */}
        <View style={styles.heroWrapper}>
          {course.thumbnail_url ? (
            <Image source={{ uri: course.thumbnail_url }} style={styles.heroImage} resizeMode="cover" />
          ) : (
            <View style={[styles.heroFallback, { backgroundColor: '#E0E7FF' }]}>
              <Ionicons name="book" size={56} color={PRIMARY} />
            </View>
          )}
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </Pressable>
          {course.is_premium && (
            <View style={styles.premiumBadge}>
              <Badge label="Premium" variant="premium" />
            </View>
          )}
        </View>

        <View style={styles.content}>
          {/* Title & meta */}
          <Text style={[styles.title, { color: theme.text }]}>{course.title}</Text>

          <View style={styles.metaRow}>
            {course.subject ? (
              <View style={[styles.subjectChip, { backgroundColor: '#E0E7FF' }]}>
                <Text style={[styles.subjectText, { color: PRIMARY }]}>{course.subject}</Text>
              </View>
            ) : null}
            {course.is_premium && course.price ? (
              <Text style={styles.price}>
                ₦{course.price.toLocaleString()}
                {course.currency ? ` ${course.currency}` : ''}
              </Text>
            ) : (
              <Text style={styles.freeLabel}>Free</Text>
            )}
          </View>

          {course.description ? (
            <Text style={[styles.description, { color: theme.textSecondary }]}>
              {course.description}
            </Text>
          ) : null}

          {/* Enroll button */}
          <Button
            title={enrolled ? 'Already Enrolled ✓' : course.is_premium ? `Enroll — ₦${(course.price ?? 0).toLocaleString()}` : 'Enroll Free'}
            onPress={enrolled ? () => {} : handleEnroll}
            variant={enrolled ? 'secondary' : 'primary'}
            size="lg"
            loading={enrolling}
            disabled={enrolled}
            style={styles.enrollBtn}
          />

          {/* Lessons */}
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Lessons ({lessons.length})
          </Text>

          {lessons.length === 0 ? (
            <Text style={[styles.empty, { color: theme.textSecondary }]}>
              No lessons available yet.
            </Text>
          ) : (
            lessons.map((lesson, index) => (
              <Pressable
                key={lesson.id}
                style={[styles.lessonRow, { backgroundColor: theme.backgroundElement }]}
                onPress={() => handleLessonPress(lesson)}
              >
                <View style={styles.lessonIndex}>
                  <Text style={styles.lessonIndexText}>{index + 1}</Text>
                </View>
                <Ionicons
                  name={lessonTypeIcon(lesson.lesson_type) as never}
                  size={18}
                  color={PRIMARY}
                  style={styles.lessonTypeIcon}
                />
                <View style={styles.lessonMeta}>
                  <Text style={[styles.lessonTitle, { color: theme.text }]} numberOfLines={2}>
                    {lesson.title}
                  </Text>
                  {lesson.duration_seconds ? (
                    <Text style={[styles.lessonDuration, { color: theme.textSecondary }]}>
                      {formatDuration(lesson.duration_seconds)}
                    </Text>
                  ) : null}
                </View>
                {lesson.is_premium && !enrolled ? (
                  <Ionicons name="lock-closed-outline" size={16} color={theme.textSecondary} />
                ) : (
                  <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
                )}
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>

      <PaywallModal
        visible={paywallVisible}
        onClose={() => setPaywallVisible(false)}
        onSubscribe={() => {
          setPaywallVisible(false);
          // In a real flow this would open a payment screen
          Alert.alert('Payment', 'Redirect to payment screen.');
        }}
        contentTitle={course.title}
        price={course.price ? `₦${course.price.toLocaleString()}` : 'Premium'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  heroWrapper: { position: 'relative' },
  heroImage: { width: '100%', height: 220 },
  heroFallback: {
    width: '100%',
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 48,
    left: Spacing.three,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumBadge: {
    position: 'absolute',
    top: 48,
    right: Spacing.three,
  },

  content: { padding: Spacing.three },

  title: { fontSize: 22, fontWeight: '700', marginBottom: Spacing.two },

  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  subjectChip: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
    borderRadius: 99,
  },
  subjectText: { fontSize: 12, fontWeight: '600' },
  price: { fontSize: 16, fontWeight: '700', color: PRIMARY },
  freeLabel: { fontSize: 14, fontWeight: '600', color: '#10B981' },

  description: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: Spacing.three,
  },

  enrollBtn: { marginBottom: Spacing.four },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: Spacing.two,
  },

  empty: { fontSize: 14, fontStyle: 'italic' },

  lessonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.two,
    borderRadius: 10,
    marginBottom: Spacing.one,
    gap: Spacing.two,
  },
  lessonIndex: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonIndexText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  lessonTypeIcon: {},
  lessonMeta: { flex: 1 },
  lessonTitle: { fontSize: 14, fontWeight: '500' },
  lessonDuration: { fontSize: 12, marginTop: 2 },
});
