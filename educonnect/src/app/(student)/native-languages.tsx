import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { Badge, Card, EmptyState, LoadingSpinner } from '@/components/ui';
import * as api from '@/lib/api';
import type { LanguageCourse } from '@/lib/database.types';

const PRIMARY = '#4F46E5';
const NUM_COLUMNS = 2;

function LanguageCourseCard({ item }: { item: LanguageCourse }) {
  const theme = useTheme();
  return (
    <Card
      style={styles.card}
      onPress={() => router.push(`/(student)/native-languages/${item.id}` as never)}
    >
      <Text style={styles.langEmoji}>🗣️</Text>
      <Text style={[styles.langName, { color: PRIMARY }]} numberOfLines={1}>
        {item.language_name}
      </Text>
      <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
        {item.title}
      </Text>
      {item.is_premium ? (
        <View style={styles.badgeRow}>
          <Badge label="Premium" variant="premium" />
          {item.price != null ? (
            <Text style={[styles.price, { color: theme.textSecondary }]}>
              ₦{item.price.toLocaleString()}
            </Text>
          ) : null}
        </View>
      ) : (
        <Badge label="Free" variant="free" />
      )}
    </Card>
  );
}

export default function NativeLanguagesScreen() {
  const theme = useTheme();
  const [courses, setCourses] = useState<LanguageCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadCourses = useCallback(async () => {
    try {
      const data = await api.getLanguageCourses();
      setCourses(data);
    } catch {
      // empty list handles UX
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadCourses();
    setRefreshing(false);
  }, [loadCourses]);

  if (loading) return <LoadingSpinner message="Loading language courses…" />;

  return (
    <FlatList
      data={courses}
      keyExtractor={(item) => item.id}
      numColumns={NUM_COLUMNS}
      columnWrapperStyle={styles.columnWrapper}
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.list,
        courses.length === 0 && styles.emptyContainer,
      ]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} />
      }
      ListHeaderComponent={
        <Text style={[styles.heading, { color: theme.text }]}>Native Languages</Text>
      }
      ListEmptyComponent={
        <EmptyState
          title="No language courses"
          description="Check back later for available language courses."
        />
      }
      renderItem={({ item }) => <LanguageCourseCard item={item} />}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.three, paddingTop: Spacing.four },
  emptyContainer: { flex: 1 },
  heading: { fontSize: 22, fontWeight: '700', marginBottom: Spacing.three },
  columnWrapper: { gap: Spacing.two, marginBottom: Spacing.two },
  card: { flex: 1, padding: Spacing.two, gap: 6 },
  langEmoji: { fontSize: 28, marginBottom: 4 },
  langName: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  title: { fontSize: 13, fontWeight: '600' },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  price: { fontSize: 11 },
});
