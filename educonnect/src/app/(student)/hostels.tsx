import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { Badge, Card, EmptyState, LoadingSpinner, SearchBar } from '@/components/ui';
import * as api from '@/lib/api';
import type { Hostel } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

function formatPrice(price: number | null): string {
  if (price == null) return 'Price N/A';
  return `₦${price.toLocaleString()}/yr`;
}

function HostelCard({ item }: { item: Hostel }) {
  const theme = useTheme();
  const imageUri = item.images && item.images.length > 0 ? item.images[0] : null;

  return (
    <Card
      style={styles.card}
      onPress={() => router.push(`/(student)/hostels/${item.id}` as never)}
    >
      <View style={styles.cardRow}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.thumb} resizeMode="cover" />
        ) : (
          <View style={[styles.thumb, styles.thumbPlaceholder, { backgroundColor: '#FEF3C7' }]}>
            <Text style={styles.thumbIcon}>🏠</Text>
          </View>
        )}
        <View style={styles.cardInfo}>
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
            {item.name}
          </Text>
          {item.address ? (
            <Text style={[styles.address, { color: theme.textSecondary }]} numberOfLines={1}>
              📍 {item.address}
            </Text>
          ) : null}
          {item.state ? (
            <Text style={[styles.state, { color: theme.textSecondary }]}>{item.state}</Text>
          ) : null}
          <View style={styles.bottom}>
            <Text style={[styles.price, { color: PRIMARY }]}>
              {formatPrice(item.price_per_year)}
            </Text>
            <Badge
              label={item.is_available ? 'Available' : 'Full'}
              variant={item.is_available ? 'success' : 'danger'}
            />
          </View>
        </View>
      </View>
    </Card>
  );
}

export default function HostelsScreen() {
  const theme = useTheme();
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedState, setSelectedState] = useState<string | null>(null);

  const loadHostels = useCallback(async () => {
    try {
      const data = await api.getHostels();
      setHostels(data);
    } catch {
      // empty list handles UX
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHostels();
  }, [loadHostels]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadHostels();
    setRefreshing(false);
  }, [loadHostels]);

  // Derive unique states for filter chips
  const states = useMemo(() => {
    const unique = Array.from(new Set(hostels.map((h) => h.state).filter(Boolean) as string[]));
    return unique.sort();
  }, [hostels]);

  const filtered = useMemo(() => {
    return hostels.filter((h) => {
      const matchesSearch =
        !searchQuery ||
        h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (h.address ?? '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesState = !selectedState || h.state === selectedState;
      return matchesSearch && matchesState;
    });
  }, [hostels, searchQuery, selectedState]);

  if (loading) return <LoadingSpinner message="Loading hostels…" />;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Fixed header */}
      <View style={[styles.headerArea, { backgroundColor: theme.background }]}>
        <Text style={[styles.heading, { color: theme.text }]}>Hostels</Text>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search hostels…"
        />
        {states.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            <Pressable
              style={[
                styles.chip,
                {
                  backgroundColor: !selectedState ? PRIMARY : theme.backgroundElement,
                  borderColor: !selectedState ? PRIMARY : theme.backgroundSelected,
                },
              ]}
              onPress={() => setSelectedState(null)}
            >
              <Text style={[styles.chipText, { color: !selectedState ? '#fff' : theme.text }]}>
                All
              </Text>
            </Pressable>
            {states.map((s) => {
              const active = selectedState === s;
              return (
                <Pressable
                  key={s}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? PRIMARY : theme.backgroundElement,
                      borderColor: active ? PRIMARY : theme.backgroundSelected,
                    },
                  ]}
                  onPress={() => setSelectedState(active ? null : s)}
                >
                  <Text style={[styles.chipText, { color: active ? '#fff' : theme.text }]}>
                    {s}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, filtered.length === 0 && styles.emptyContainer]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} />
        }
        ListEmptyComponent={
          <EmptyState
            title="No hostels found"
            description="Try a different search or state filter."
          />
        }
        renderItem={({ item }) => <HostelCard item={item} />}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.two }} />}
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
  card: { padding: Spacing.two },
  cardRow: { flexDirection: 'row', gap: Spacing.two },
  thumb: { width: 80, height: 80, borderRadius: 10 },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  thumbIcon: { fontSize: 28 },
  cardInfo: { flex: 1, gap: 4 },
  name: { fontSize: 14, fontWeight: '700' },
  address: { fontSize: 12 },
  state: { fontSize: 12 },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  price: { fontSize: 13, fontWeight: '700' },
});
