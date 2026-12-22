import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  SafeAreaView,
  RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';
import { LoadingSpinner } from '@/components/ui';
import { getStats, AppStats } from '@/lib/api';

const PRIMARY = '#4F46E5';

type NavCard = {
  label: string;
  icon: string;
  route: string;
  color: string;
};

const NAV_CARDS: NavCard[] = [
  { label: 'Users', icon: 'people-outline', route: '/(admin)/users', color: '#4F46E5' },
  { label: 'Courses', icon: 'book-outline', route: '/(admin)/courses', color: '#059669' },
  { label: 'Exams', icon: 'document-text-outline', route: '/(admin)/exams', color: '#D97706' },
  { label: 'Live Classes', icon: 'videocam-outline', route: '/(admin)/live-classes', color: '#DC2626' },
  { label: 'Universities', icon: 'school-outline', route: '/(admin)/universities', color: '#7C3AED' },
  { label: 'Marketplace', icon: 'storefront-outline', route: '/(admin)/marketplace', color: '#0891B2' },
  { label: 'Hostels', icon: 'home-outline', route: '/(admin)/hostels', color: '#B45309' },
  { label: 'Ads', icon: 'megaphone-outline', route: '/(admin)/ads', color: '#6D28D9' },
  { label: 'Notifications', icon: 'notifications-outline', route: '/(admin)/notifications', color: '#BE185D' },
  { label: 'Settings', icon: 'settings-outline', route: '/(admin)/settings', color: '#374151' },
];

function formatCurrency(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export default function AdminDashboard() {
  const theme = useTheme();
  const [stats, setStats] = useState<AppStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const data = await getStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to load stats', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchStats();
  }, [fetchStats]);

  if (loading) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text style={[styles.heading, { color: theme.text }]}>Admin Dashboard</Text>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: theme.backgroundElement }]}>
            <Ionicons name="people" size={24} color={PRIMARY} />
            <Text style={[styles.statValue, { color: theme.text }]}>
              {stats?.totalUsers ?? 0}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Total Students</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.backgroundElement }]}>
            <Ionicons name="book" size={24} color="#059669" />
            <Text style={[styles.statValue, { color: theme.text }]}>
              {stats?.totalCourses ?? 0}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Total Courses</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.backgroundElement }]}>
            <Ionicons name="document-text" size={24} color="#D97706" />
            <Text style={[styles.statValue, { color: theme.text }]}>
              {stats?.totalExams ?? 0}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Total Exams</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.backgroundElement }]}>
            <Ionicons name="cash" size={24} color="#DC2626" />
            <Text style={[styles.statValue, { color: theme.text }]}>
              {formatCurrency(stats?.totalRevenue ?? 0)}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Total Revenue</Text>
          </View>
        </View>

        {/* Navigation Cards */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Quick Actions</Text>
        <View style={styles.navGrid}>
          {NAV_CARDS.map((card) => (
            <Pressable
              key={card.label}
              style={({ pressed }) => [
                styles.navCard,
                { backgroundColor: theme.backgroundElement, opacity: pressed ? 0.75 : 1 },
              ]}
              onPress={() => router.push(card.route as any)}
            >
              <View style={[styles.navIconWrap, { backgroundColor: card.color + '22' }]}>
                <Ionicons name={card.icon as any} size={22} color={card.color} />
              </View>
              <Text style={[styles.navLabel, { color: theme.text }]}>{card.label}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32 },
  heading: { fontSize: 24, fontWeight: '700', marginBottom: 16 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  statCard: {
    flex: 1,
    minWidth: '45%',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    gap: 4,
  },
  statValue: { fontSize: 20, fontWeight: '700', marginTop: 4 },
  statLabel: { fontSize: 12, textAlign: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 12 },
  navGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  navCard: {
    width: '30%',
    flexGrow: 1,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    gap: 8,
  },
  navIconWrap: { borderRadius: 10, padding: 10 },
  navLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
});
