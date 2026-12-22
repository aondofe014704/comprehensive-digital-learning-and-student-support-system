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
import { getHostels } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { Hostel } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type Filter = 'all' | 'available' | 'unavailable';

function formatCurrency(amount: number | null): string {
  if (amount == null) return '—';
  return `₦${amount.toLocaleString('en-NG')}`;
}

export default function HostelsScreen() {
  const theme = useTheme();
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');

  const fetchHostels = useCallback(async () => {
    try {
      const filters =
        filter === 'available'
          ? { is_available: true }
          : filter === 'unavailable'
          ? { is_available: false }
          : undefined;
      const data = await getHostels(filters);
      setHostels(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => { fetchHostels(); }, [fetchHostels]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchHostels();
  }, [fetchHostels]);

  const toggleAvailability = async (hostel: Hostel) => {
    try {
      const { error } = await supabase
        .from('hostels')
        .update({ is_available: !hostel.is_available })
        .eq('id', hostel.id);
      if (error) throw error;
      fetchHostels();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to update');
    }
  };

  const handleDelete = (hostel: Hostel) => {
    Alert.alert('Delete Hostel', `Delete "${hostel.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const { error } = await supabase.from('hostels').delete().eq('id', hostel.id);
            if (error) throw error;
            fetchHostels();
          } catch (err: any) {
            Alert.alert('Error', err.message ?? 'Failed to delete');
          }
        },
      },
    ]);
  };

  const FILTERS: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'available', label: 'Available' },
    { key: 'unavailable', label: 'Unavailable' },
  ];

  if (loading) return <LoadingSpinner message="Loading hostels..." />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.heading, { color: theme.text }]}>Hostels</Text>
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
        data={hostels}
        keyExtractor={(item) => item.id}
        contentContainerStyle={hostels.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<EmptyState title="No hostels found" />}
        renderItem={({ item }) => (
          <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>{item.name}</Text>
              <View style={styles.badges}>
                <Badge
                  label={item.is_available ? 'Available' : 'Unavailable'}
                  variant={item.is_available ? 'success' : 'danger'}
                />
              </View>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {item.state ?? '—'} · {formatCurrency(item.price_per_year)}/yr
              </Text>
            </View>
            <View style={styles.actions}>
              <Pressable
                style={styles.iconBtn}
                onPress={() => toggleAvailability(item)}
              >
                <Ionicons
                  name={item.is_available ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={PRIMARY}
                />
              </Pressable>
              <Pressable style={styles.iconBtn} onPress={() => handleDelete(item)}>
                <Ionicons name="trash-outline" size={20} color="#DC2626" />
              </Pressable>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  heading: { fontSize: 22, fontWeight: '700' },
  filterRow: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  chip: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  list: { padding: 16, gap: 10 },
  emptyContainer: { flex: 1 },
  row: { borderRadius: 12, padding: 14, flexDirection: 'row', gap: 12 },
  rowInfo: { flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: '600', marginBottom: 6 },
  badges: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  rowSub: { fontSize: 12 },
  actions: { gap: 8, justifyContent: 'center' },
  iconBtn: { padding: 4 },
});
