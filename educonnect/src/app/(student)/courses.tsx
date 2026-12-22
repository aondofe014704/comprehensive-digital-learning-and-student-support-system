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

import { useCourses } from '@/hooks/useCourses';
import { Badge, Card, EmptyState, LoadingSpinner, PaywallModal, SearchBar } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Course } from '@/lib/database.types';

const PRIMARY = '#4F46E5';
const PAGE_SIZE = 20;

const SUBJECTS = ['All', 'Math', 'English', 'Sciences', 'Commerce', 'Arts', 'Technology', 'Languages'];

function CourseGridCard({
  course,
  onPress,
}: {
  course: Course;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Card style={styles.gridCard} onPress={onPress}>
      <View style={[styles.thumbnail, { backgroundColor: '#E0E7FF' }]}>
        {course.thumbnail_url ? (
          // expo-image is available; using Image for simplicity
          <Ionicons name="book" size={36} color={PRIMARY} />
        ) : (
          <Ionicons name="book" size={36} color={PRIMARY} />
        )}
        <View style={styles.badgeOnThumbnail}>
          {course.is_premium ? (
            <Badge label="Premium" variant="premium" />
          ) : (
            <Badge label="Free" variant="free" />
          )}
        </View>
      </View>
      <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={2}>
        {course.title}
      </Text>
      {course.subject ? (
        <Text style={[styles.cardSubject, { color: theme.textSecondary }]}>{course.subject}</Text>
      ) : null}
      <Text style={[styles.cardPrice, { color: PRIMARY }]}>
        {course.is_premium && course.price
          ? `₦${course.price.toLocaleString()}`
          : 'Free'}
      </Text>
    </Card>
  );
}

export default function CoursesScreen() {
  const theme = useTheme();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [page, setPage] = useState(1);
  const [paywallCourse, setPaywallCourse] = useState<Course | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const filters = useMemo(
    () =>
      selectedSubject !== 'All' ? { subject: selectedSubject } : undefined,
    [selectedSubject],
  );

  const { courses, loading, refetch } = useCourses(filters);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const base = q
      ? courses.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            (c.subject ?? '').toLowerCase().includes(q),
        )
      : courses;
    return base.slice(0, page * PAGE_SIZE);
  }, [courses, searchQuery, page]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setPage(1);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  function handleCoursePress(course: Course) {
    if (course.is_premium) {
      // Check subscription later in the detail screen; show paywall here
      setPaywallCourse(course);
      return;
    }
    router.push(`/(student)/courses/${course.id}` as never);
  }

  if (loading && courses.length === 0) return <LoadingSpinner message="Loading courses…" />;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.background }]}>
        <Text style={[styles.screenTitle, { color: theme.text }]}>Courses</Text>
        <View style={styles.searchWrap}>
          <SearchBar
            value={searchQuery}
            onChangeText={(t) => { setSearchQuery(t); setPage(1); }}
            placeholder="Search courses…"
          />
        </View>
        {/* Subject filter chips */}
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
                onPress={() => { setSelectedSubject(s); setPage(1); }}
              >
                <Text style={[styles.chipText, { color: active ? '#fff' : theme.text }]}>
                  {s}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Grid */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} />
        }
        onEndReached={() => {
          if (filtered.length < courses.length) setPage((p) => p + 1);
        }}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          <EmptyState
            title="No courses found"
            description="Try a different search or filter."
          />
        }
        renderItem={({ item }) => (
          <CourseGridCard course={item} onPress={() => handleCoursePress(item)} />
        )}
      />

      {/* Paywall */}
      <PaywallModal
        visible={!!paywallCourse}
        onClose={() => setPaywallCourse(null)}
        onSubscribe={() => {
          setPaywallCourse(null);
          if (paywallCourse) {
            router.push(`/(student)/courses/${paywallCourse.id}` as never);
          }
        }}
        contentTitle={paywallCourse?.title ?? ''}
        price={
          paywallCourse?.price
            ? `₦${paywallCourse.price.toLocaleString()}`
            : 'Premium'
        }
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
  searchWrap: { marginBottom: Spacing.two },

  chips: { paddingRight: Spacing.three, gap: Spacing.one, paddingBottom: Spacing.two },
  chip: { paddingHorizontal: Spacing.two, paddingVertical: 6, borderRadius: 99 },
  chipText: { fontSize: 13, fontWeight: '600' },

  list: { paddingHorizontal: Spacing.three, paddingBottom: 32 },
  row: { gap: Spacing.two, marginBottom: Spacing.two },

  gridCard: { flex: 1, padding: Spacing.two },
  thumbnail: {
    width: '100%',
    height: 110,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
    overflow: 'hidden',
  },
  badgeOnThumbnail: { position: 'absolute', top: 6, right: 6 },
  cardTitle: { fontSize: 13, fontWeight: '600', marginBottom: 4 },
  cardSubject: { fontSize: 12, marginBottom: 4 },
  cardPrice: { fontSize: 13, fontWeight: '700' },
});
