import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';

import { useAuth } from '@/context/AuthContext';
import { AudioPlayer, Button, LoadingSpinner, PaywallModal, VideoPlayer } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import * as api from '@/lib/api';
import type { Lesson } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

export default function LessonViewerScreen() {
  const { id: courseId, lessonId } = useLocalSearchParams<{ id: string; lessonId: string }>();
  const theme = useTheme();
  const { user } = useAuth();

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [allLessons, setAllLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);
  const [paywallVisible, setPaywallVisible] = useState(false);

  const loadLesson = useCallback(async () => {
    if (!lessonId || !courseId) return;
    try {
      const [lessonData, courseListData] = await Promise.all([
        api.getLesson(lessonId),
        api.getLessons(courseId),
      ]);
      setLesson(lessonData);
      setAllLessons(courseListData);

      if (user && lessonData?.is_premium) {
        const sub = await api.getSubscription(user.id, 'course', courseId);
        setHasAccess(!!sub?.is_active);
      } else {
        setHasAccess(true);
      }
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to load lesson');
    } finally {
      setLoading(false);
    }
  }, [lessonId, courseId, user]);

  useEffect(() => {
    loadLesson();
  }, [loadLesson]);

  // Show paywall automatically if no access to premium lesson
  useEffect(() => {
    if (!loading && lesson?.is_premium && !hasAccess) {
      setPaywallVisible(true);
    }
  }, [loading, lesson, hasAccess]);

  const currentIndex = allLessons.findIndex((l) => l.id === lessonId);
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson = currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;

  const goToLesson = (target: Lesson) => {
    router.replace(`/(student)/courses/${courseId}/lessons/${target.id}` as never);
  };

  if (loading) return <LoadingSpinner message="Loading lesson…" />;

  if (!lesson) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>Lesson not found.</Text>
      </View>
    );
  }

  const renderPlayer = () => {
    if (!hasAccess) {
      return (
        <View style={[styles.lockedOverlay, { backgroundColor: theme.backgroundElement }]}>
          <Ionicons name="lock-closed" size={48} color={theme.textSecondary} />
          <Text style={[styles.lockedText, { color: theme.textSecondary }]}>
            Premium content — subscribe to unlock
          </Text>
        </View>
      );
    }

    const fileUrl = lesson.file_url ?? '';

    switch (lesson.lesson_type) {
      case 'video':
        return <VideoPlayer uri={fileUrl} style={styles.videoPlayer} />;

      case 'audio':
        return (
          <View style={styles.audioWrapper}>
            <AudioPlayer uri={fileUrl} title={lesson.title} />
          </View>
        );

      case 'pdf': {
        const viewerUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(fileUrl)}&embedded=true`;
        return (
          <WebView
            source={{ uri: viewerUrl }}
            style={styles.pdfViewer}
            startInLoadingState
            originWhitelist={['*']}
          />
        );
      }

      default:
        return (
          <View style={[styles.lockedOverlay, { backgroundColor: theme.backgroundElement }]}>
            <Text style={{ color: theme.textSecondary }}>Unsupported lesson type.</Text>
          </View>
        );
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.background }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
          {lesson.title}
        </Text>
      </View>

      {/* PDF takes full remaining height; others scroll */}
      {lesson.lesson_type === 'pdf' && hasAccess ? (
        <>
          {renderPlayer()}
          <View style={styles.navRow}>
            <Button
              title="← Previous"
              onPress={() => prevLesson && goToLesson(prevLesson)}
              variant="outline"
              size="sm"
              disabled={!prevLesson}
            />
            <Button
              title="Next →"
              onPress={() => nextLesson && goToLesson(nextLesson)}
              variant="outline"
              size="sm"
              disabled={!nextLesson}
            />
          </View>
        </>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {renderPlayer()}

          <View style={styles.info}>
            <Text style={[styles.lessonTitle, { color: theme.text }]}>{lesson.title}</Text>
            {lesson.description ? (
              <Text style={[styles.lessonDesc, { color: theme.textSecondary }]}>
                {lesson.description}
              </Text>
            ) : null}
          </View>

          {/* Prev / Next */}
          <View style={styles.navRow}>
            <Button
              title="← Previous"
              onPress={() => prevLesson && goToLesson(prevLesson)}
              variant="outline"
              size="sm"
              disabled={!prevLesson}
            />
            <Button
              title="Next →"
              onPress={() => nextLesson && goToLesson(nextLesson)}
              variant="outline"
              size="sm"
              disabled={!nextLesson}
            />
          </View>
        </ScrollView>
      )}

      <PaywallModal
        visible={paywallVisible}
        onClose={() => {
          setPaywallVisible(false);
          router.back();
        }}
        onSubscribe={() => {
          setPaywallVisible(false);
          Alert.alert('Payment', 'Redirect to payment screen.');
        }}
        contentTitle={lesson.title}
        price="Premium"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 52,
    paddingBottom: Spacing.two,
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  backBtn: { padding: 4 },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: '600' },

  scroll: { paddingBottom: 40 },

  videoPlayer: { width: '100%' },

  audioWrapper: { margin: Spacing.three },

  pdfViewer: { flex: 1 },

  lockedOverlay: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    marginHorizontal: Spacing.three,
    borderRadius: 12,
    marginTop: Spacing.two,
  },
  lockedText: { fontSize: 14, textAlign: 'center', paddingHorizontal: Spacing.three },

  info: { padding: Spacing.three },
  lessonTitle: { fontSize: 18, fontWeight: '700', marginBottom: Spacing.two },
  lessonDesc: { fontSize: 14, lineHeight: 22 },

  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: Spacing.two,
  },
});
