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
import { Badge, Button, Card, EmptyState, LoadingSpinner } from '@/components/ui';
import * as api from '@/lib/api';
import type { LiveClass } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type BadgeVariantMap = {
  scheduled: 'default';
  live: 'live';
  ended: 'success';
};

const STATUS_BADGE: BadgeVariantMap = {
  scheduled: 'default',
  live: 'live',
  ended: 'success',
};

const STATUS_LABEL: Record<LiveClass['status'], string> = {
  scheduled: 'Scheduled',
  live: 'Live',
  ended: 'Ended',
};

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-NG', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function LiveClassCard({ item, onJoin }: { item: LiveClass; onJoin: () => void }) {
  const theme = useTheme();
  const canJoin = item.status === 'scheduled' || item.status === 'live';

  return (
    <Card style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
          {item.title}
        </Text>
        <Badge
          label={STATUS_LABEL[item.status]}
          variant={STATUS_BADGE[item.status]}
        />
      </View>
      {item.subject ? (
        <Text style={[styles.subject, { color: theme.textSecondary }]}>{item.subject}</Text>
      ) : null}
      <View style={styles.meta}>
        <Text style={[styles.metaText, { color: theme.textSecondary }]}>
          📅 {formatDateTime(item.scheduled_at)}
        </Text>
        <Text style={[styles.metaText, { color: theme.textSecondary }]}>
          ⏱ {item.duration_minutes} min
        </Text>
      </View>
      {canJoin ? (
        <Button
          title={item.status === 'live' ? '🔴 Join Now' : 'Join'}
          onPress={onJoin}
          variant="primary"
          size="sm"
          style={styles.joinBtn}
        />
      ) : null}
    </Card>
  );
}

export default function LiveClassesScreen() {
  const theme = useTheme();
  const [classes, setClasses] = useState<LiveClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadClasses = useCallback(async () => {
    try {
      const data = await api.getLiveClasses();
      setClasses(data);
    } catch {
      // silently fail — empty list handles UX
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadClasses();
    setRefreshing(false);
  }, [loadClasses]);

  if (loading) return <LoadingSpinner message="Loading live classes…" />;

  return (
    <FlatList
      data={classes}
      keyExtractor={(item) => item.id}
      contentContainerStyle={[
        styles.list,
        { backgroundColor: theme.background },
        classes.length === 0 && styles.emptyContainer,
      ]}
      style={{ backgroundColor: theme.background }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} />
      }
      ListEmptyComponent={
        <EmptyState
          title="No live classes"
          description="Check back later for upcoming live sessions."
        />
      }
      ListHeaderComponent={
        <Text style={[styles.heading, { color: theme.text }]}>Live Classes</Text>
      }
      renderItem={({ item }) => (
        <LiveClassCard
          item={item}
          onJoin={() => router.push(`/(student)/live-classes/${item.id}` as never)}
        />
      )}
      ItemSeparatorComponent={() => <View style={{ height: Spacing.two }} />}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.three, paddingTop: Spacing.four },
  emptyContainer: { flex: 1 },
  heading: { fontSize: 22, fontWeight: '700', marginBottom: Spacing.three },
  card: { padding: Spacing.three },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.one,
    gap: Spacing.two,
  },
  title: { flex: 1, fontSize: 15, fontWeight: '700' },
  subject: { fontSize: 13, marginBottom: Spacing.one },
  meta: { gap: 4, marginBottom: Spacing.two },
  metaText: { fontSize: 13 },
  joinBtn: { alignSelf: 'flex-start' },
});
