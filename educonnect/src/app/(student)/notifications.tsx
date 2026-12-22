import React, { useCallback } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { EmptyState } from '@/components/ui';
import * as api from '@/lib/api';
import type { Notification } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

function formatDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return d.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' });
}

function NotificationItem({
  item,
  onPress,
}: {
  item: Notification;
  onPress: (id: string) => void;
}) {
  const theme = useTheme();

  return (
    <Pressable
      style={[
        styles.row,
        {
          backgroundColor: item.is_read ? theme.background : theme.backgroundElement,
          borderBottomColor: theme.backgroundSelected,
        },
      ]}
      onPress={() => onPress(item.id)}
    >
      <View style={styles.dotWrapper}>
        <View
          style={[
            styles.dot,
            { backgroundColor: item.is_read ? 'transparent' : PRIMARY },
          ]}
        />
      </View>
      <View style={styles.rowContent}>
        <View style={styles.rowHeader}>
          <Text
            style={[
              styles.rowTitle,
              { color: theme.text, fontWeight: item.is_read ? '500' : '700' },
            ]}
            numberOfLines={1}
          >
            {item.title}
          </Text>
          <Text style={[styles.time, { color: theme.textSecondary }]}>
            {formatDate(item.created_at)}
          </Text>
        </View>
        {item.body ? (
          <Text
            style={[styles.body, { color: theme.textSecondary }]}
            numberOfLines={2}
          >
            {item.body}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export default function NotificationsScreen() {
  const theme = useTheme();
  const { user } = useAuth();
  const { notifications, markAsRead, loading } = useNotifications();

  const handleMarkAllRead = useCallback(async () => {
    if (!user) return;
    try {
      await api.markAllRead(user.id);
    } catch {
      // silent — the notification context state may already be updated via markAllRead
    }
  }, [user]);

  const handleItemPress = useCallback(
    async (id: string) => {
      await markAsRead(id);
    },
    [markAsRead],
  );

  const unread = notifications.filter((n) => !n.is_read);
  const read = notifications.filter((n) => n.is_read);

  // Flat list data: unread first, then read
  const listData: (Notification | { type: 'section'; title: string })[] = [];
  if (unread.length > 0) {
    listData.push({ type: 'section', title: 'Unread' } as const);
    listData.push(...unread);
  }
  if (read.length > 0) {
    listData.push({ type: 'section', title: 'Read' } as const);
    listData.push(...read);
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.background, borderBottomColor: theme.backgroundSelected }]}>
        <Text style={[styles.heading, { color: theme.text }]}>Notifications</Text>
        {unread.length > 0 ? (
          <Pressable onPress={handleMarkAllRead}>
            <Text style={[styles.markAll, { color: PRIMARY }]}>Mark All Read</Text>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={listData as Array<Notification | { type: string; title: string }>}
        keyExtractor={(item, index) =>
          'id' in item ? item.id : `section-${index}`
        }
        contentContainerStyle={[
          notifications.length === 0 && styles.emptyContainer,
        ]}
        ListEmptyComponent={
          loading ? undefined : (
            <EmptyState
              title="No notifications"
              description="You're all caught up!"
            />
          )
        }
        renderItem={({ item }) => {
          if ('type' in item && item.type === 'section') {
            return (
              <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
                {item.title}
              </Text>
            );
          }
          const notification = item as Notification;
          return (
            <NotificationItem item={notification} onPress={handleItemPress} />
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: 52,
    paddingBottom: 12,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  heading: { fontSize: 22, fontWeight: '700' },
  markAll: { fontSize: 14, fontWeight: '600' },
  emptyContainer: { flex: 1 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: Spacing.two,
    paddingRight: Spacing.three,
    borderBottomWidth: 1,
  },
  dotWrapper: {
    width: 32,
    paddingTop: 4,
    alignItems: 'center',
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  rowContent: { flex: 1 },
  rowHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  rowTitle: { flex: 1, fontSize: 14, marginRight: Spacing.one },
  time: { fontSize: 11, marginTop: 1 },
  body: { fontSize: 13, lineHeight: 18, marginTop: 2 },
});
