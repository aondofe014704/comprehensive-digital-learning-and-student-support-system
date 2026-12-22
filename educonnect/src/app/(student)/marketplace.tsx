import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { Badge, Card, EmptyState, LoadingSpinner } from '@/components/ui';
import * as api from '@/lib/api';
import type { MarketplaceProduct } from '@/lib/database.types';

const PRIMARY = '#4F46E5';
const NUM_COLUMNS = 2;

type CategoryFilter =
  | 'All'
  | 'Clothing'
  | 'Electronics'
  | 'Bags'
  | 'Books'
  | 'Power Banks'
  | 'Other';

const CATEGORIES: CategoryFilter[] = [
  'All',
  'Clothing',
  'Electronics',
  'Bags',
  'Books',
  'Power Banks',
  'Other',
];

function formatPrice(price: number): string {
  return `₦${price.toLocaleString()}`;
}

function ProductCard({ item }: { item: MarketplaceProduct }) {
  const theme = useTheme();
  const imageUri = item.images && item.images.length > 0 ? item.images[0] : null;

  return (
    <Card
      style={styles.card}
      onPress={() => router.push(`/(student)/marketplace/${item.id}` as never)}
    >
      {imageUri ? (
        <Image source={{ uri: imageUri }} style={styles.thumb} resizeMode="cover" />
      ) : (
        <View style={[styles.thumb, styles.thumbPlaceholder, { backgroundColor: '#E0E7FF' }]}>
          <Text style={styles.thumbIcon}>🛍️</Text>
        </View>
      )}
      <Text style={[styles.productTitle, { color: theme.text }]} numberOfLines={2}>
        {item.title}
      </Text>
      <Text style={[styles.price, { color: PRIMARY }]}>{formatPrice(item.price)}</Text>
      <Badge
        label={item.is_available ? 'Available' : 'Sold'}
        variant={item.is_available ? 'success' : 'danger'}
      />
    </Card>
  );
}

export default function MarketplaceScreen() {
  const theme = useTheme();
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadProducts = useCallback(async (cat: CategoryFilter) => {
    try {
      const filters = cat !== 'All' ? { category: cat } : undefined;
      const data = await api.getProducts(filters);
      setProducts(data);
    } catch {
      // empty list handles UX
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    loadProducts(category);
  }, [category, loadProducts]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadProducts(category);
    setRefreshing(false);
  }, [category, loadProducts]);

  if (loading) return <LoadingSpinner message="Loading marketplace…" />;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header and category chips */}
      <View style={[styles.headerArea, { backgroundColor: theme.background }]}>
        <Text style={[styles.heading, { color: theme.text }]}>Marketplace</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <Pressable
                key={cat}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? PRIMARY : theme.backgroundElement,
                    borderColor: active ? PRIMARY : theme.backgroundSelected,
                  },
                ]}
                onPress={() => setCategory(cat)}
              >
                <Text style={[styles.chipText, { color: active ? '#fff' : theme.text }]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        numColumns={NUM_COLUMNS}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={[
          styles.list,
          products.length === 0 && styles.emptyContainer,
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} />
        }
        ListEmptyComponent={
          <EmptyState
            title="No products found"
            description="Check back later or try a different category."
          />
        }
        renderItem={({ item }) => <ProductCard item={item} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerArea: { paddingTop: 52, paddingHorizontal: Spacing.three, paddingBottom: Spacing.one },
  heading: { fontSize: 22, fontWeight: '700', marginBottom: Spacing.two },
  chips: { paddingVertical: Spacing.one, gap: Spacing.one },
  chip: { paddingHorizontal: Spacing.two, paddingVertical: 6, borderRadius: 99, borderWidth: 1 },
  chipText: { fontSize: 13, fontWeight: '600' },
  list: { padding: Spacing.three, paddingTop: Spacing.two },
  emptyContainer: { flex: 1 },
  columnWrapper: { gap: Spacing.two, marginBottom: Spacing.two },
  card: { flex: 1, padding: Spacing.two, gap: 6 },
  thumb: { width: '100%', height: 110, borderRadius: 8, marginBottom: 4 },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  thumbIcon: { fontSize: 32 },
  productTitle: { fontSize: 13, fontWeight: '600' },
  price: { fontSize: 14, fontWeight: '700' },
});
