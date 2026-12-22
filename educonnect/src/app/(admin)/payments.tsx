import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';
import { Badge, EmptyState, LoadingSpinner } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { Payment } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type Filter = 'all' | 'success' | 'pending' | 'failed';

function formatCurrency(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

function statusVariant(status: string) {
  if (status === 'success') return 'success' as const;
  if (status === 'failed') return 'danger' as const;
  return 'warning' as const;
}

export default function PaymentsScreen() {
  const theme = useTheme();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');

  const fetchPayments = useCallback(async () => {
    try {
      let query = supabase
        .from('payments')
        .select('*')
        .order('created_at', { ascending: false });
      if (filter !== 'all') {
        query = query.eq('status', filter);
      }
      const { data, error } = await query;
      if (error) throw error;
      setPayments(data ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => { fetchPayments(); }, [fetchPayments]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchPayments();
  }, [fetchPayments]);

  const totalRevenue = payments
    .filter((p) => p.status === 'success')
    .reduce((sum, p) => sum + (p.amount ?? 0), 0);

  const FILTERS: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'success', label: 'Success' },
    { key: 'pending', label: 'Pending' },
    { key: 'failed', label: 'Failed' },
  ];

  if (loading) return <LoadingSpinner message="Loading payments..." />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.headerRow}>
        <Text style={[styles.heading, { color: theme.text }]}>Payments</Text>
        <Pressable
          style={[styles.exportBtn, { backgroundColor: theme.backgroundElement }]}
          onPress={() =>
            Alert.alert('Export', 'Export feature requires server-side processing.')
          }
        >
          <Ionicons name="download-outline" size={16} color={theme.text} />
          <Text style={[styles.exportText, { color: theme.text }]}>Export</Text>
        </Pressable>
      </View>

      {/* Revenue card */}
      <View style={[styles.revenueCard, { backgroundColor: PRIMARY }]}>
        <Text style={styles.revenueLabel}>Total Revenue (Successful)</Text>
        <Text style={styles.revenueValue}>{formatCurrency(totalRevenue)}</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTERS.map((f) => (
          <Pressable
            key={f.key}
            style={[styles.chip, { backgroundColor: filter === f.key ? PRIMARY : theme.backgroundElement }]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={{ color: filter === f.key ? '#fff' : theme.text, fontSize: 13, fontWeight: '600' }}>
              {f.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        data={payments}
        keyExtractor={(item) => item.id}
        contentContainerStyle={payments.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<EmptyState title="No payments found" />}
        renderItem={({ item }) => (
          <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
            <View style={styles.rowInfo}>
              <View style={styles.rowTopLine}>
                <Text style={[styles.amount, { color: theme.text }]}>
                  {formatCurrency(item.amount)}
                </Text>
                <Badge label={item.status} variant={statusVariant(item.status)} />
              </View>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                User: {item.user_id.slice(0, 8)}…
              </Text>
              {item.item_type ? (
                <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                  Type: {item.item_type}
                </Text>
              ) : null}
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Ref: {item.reference.slice(0, 16)}…
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {new Date(item.created_at).toLocaleDateString()}
              </Text>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  heading: { fontSize: 22, fontWeight: '700' },
  exportBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  exportText: { fontSize: 13, fontWeight: '600' },
  revenueCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 14,
    padding: 16,
  },
  revenueLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13 },
  revenueValue: { color: '#fff', fontSize: 28, fontWeight: '700', marginTop: 4 },
  filterRow: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  chip: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  list: { padding: 16, gap: 10 },
  emptyContainer: { flex: 1 },
  row: { borderRadius: 12, padding: 14 },
  rowInfo: { flex: 1 },
  rowTopLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  amount: { fontSize: 16, fontWeight: '700' },
  rowSub: { fontSize: 12, marginTop: 2 },
});
