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
import { getProducts } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { MarketplaceProduct } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type Filter = 'all' | 'available' | 'unavailable';

function formatCurrency(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export default function MarketplaceScreen() {
  const theme = useTheme();
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');

  const fetchProducts = useCallback(async () => {
    try {
      const filters =
        filter === 'available'
          ? { is_available: true }
          : filter === 'unavailable'
          ? { is_available: false }
          : undefined;
      const data = await getProducts(filters);
      setProducts(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchProducts();
  }, [fetchProducts]);

  const setAvailable = async (id: string, available: boolean) => {
    try {
      const { error } = await supabase
        .from('marketplace_products')
        .update({ is_available: available })
        .eq('id', id);
      if (error) throw error;
      fetchProducts();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to update');
    }
  };

  const handleDelete = (product: MarketplaceProduct) => {
    Alert.alert('Delete Product', `Delete "${product.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const { error } = await supabase
              .from('marketplace_products')
              .delete()
              .eq('id', product.id);
            if (error) throw error;
            fetchProducts();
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

  if (loading) return <LoadingSpinner message="Loading products..." />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.heading, { color: theme.text }]}>Marketplace</Text>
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
        data={products}
        keyExtractor={(item) => item.id}
        contentContainerStyle={products.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<EmptyState title="No products found" />}
        renderItem={({ item }) => (
          <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>{item.title}</Text>
              <View style={styles.badges}>
                {item.category ? <Badge label={item.category} variant="default" /> : null}
                <Badge
                  label={item.is_available ? 'Available' : 'Unavailable'}
                  variant={item.is_available ? 'success' : 'danger'}
                />
              </View>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {formatCurrency(item.price)} · Seller: {item.seller_id.slice(0, 8)}…
              </Text>
            </View>
            <View style={styles.actions}>
              {!item.is_available ? (
                <Pressable style={styles.iconBtn} onPress={() => setAvailable(item.id, true)}>
                  <Ionicons name="checkmark-circle-outline" size={20} color="#059669" />
                </Pressable>
              ) : (
                <Pressable style={styles.iconBtn} onPress={() => setAvailable(item.id, false)}>
                  <Ionicons name="close-circle-outline" size={20} color="#D97706" />
                </Pressable>
              )}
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
  badges: { flexDirection: 'row', gap: 6, marginBottom: 6, flexWrap: 'wrap' },
  rowSub: { fontSize: 12 },
  actions: { gap: 8, justifyContent: 'center' },
  iconBtn: { padding: 4 },
});
