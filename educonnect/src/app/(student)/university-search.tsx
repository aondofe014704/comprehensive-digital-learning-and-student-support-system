import React, { useCallback, useEffect, useState } from 'react';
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

import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { Badge, Card, EmptyState, LoadingSpinner, SearchBar } from '@/components/ui';
import * as api from '@/lib/api';
import type { University } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type UniversityType = 'all' | 'federal' | 'state' | 'private';

const FILTER_CHIPS: { label: string; value: UniversityType }[] = [
  { label: 'All', value: 'all' },
  { label: 'Federal', value: 'federal' },
  { label: 'State', value: 'state' },
  { label: 'Private', value: 'private' },
];

const TYPE_BADGE: Record<University['type'], { label: string; variant: 'premium' | 'free' | 'default' }> = {
  federal: { label: 'Federal', variant: 'premium' },
  state: { label: 'State', variant: 'free' },
  private: { label: 'Private', variant: 'default' },
};

function UniversityCard({ item }: { item: University }) {
  const theme = useTheme();
  const badge = TYPE_BADGE[item.type];

  return (
    <Card
      style={styles.card}
      onPress={() => router.push(`/(student)/university-search/${item.id}` as never)}
    >
      <View style={styles.cardRow}>
        <View style={styles.cardInfo}>
          <Text style={[styles.uniName, { color: theme.text }]} numberOfLines={2}>
            {item.name}
          </Text>
          {item.state ? (
            <Text style={[styles.uniState, { color: theme.textSecondary }]}>
              📍 {item.state}
            </Text>
          ) : null}
        </View>
        <Badge label={badge.label} variant={badge.variant} />
      </View>
    </Card>
  );
}

export default function UniversitySearchScreen() {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState<UniversityType>('all');
  const [universities, setUniversities] = useState<University[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadUniversities = useCallback(async (q: string, type: UniversityType) => {
    try {
      const filters = type !== 'all' ? { type } : undefined;
      const data = await api.searchUniversities(q, filters);
      setUniversities(data);
    } catch {
      // empty list handles UX
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      loadUniversities(query, selectedType);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, selectedType, loadUniversities]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadUniversities(query, selectedType);
    setRefreshing(false);
  }, [query, selectedType, loadUniversities]);

  if (loading) return <LoadingSpinner message="Searching universities…" />;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Fixed header area */}
      <View style={[styles.headerArea, { backgroundColor: theme.background }]}>
        <Text style={[styles.heading, { color: theme.text }]}>University Search</Text>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search universities…"
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {FILTER_CHIPS.map((chip) => {
            const active = selectedType === chip.value;
            return (
              <Pressable
                key={chip.value}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? PRIMARY : theme.backgroundElement,
                    borderColor: active ? PRIMARY : theme.backgroundSelected,
                  },
                ]}
                onPress={() => setSelectedType(chip.value)}
              >
                <Text style={[styles.chipText, { color: active ? '#fff' : theme.text }]}>
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={universities}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.list,
          universities.length === 0 && styles.emptyContainer,
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} />
        }
        ListEmptyComponent={
          <EmptyState
            title="No universities found"
            description="Try a different search term or filter."
          />
        }
        renderItem={({ item }) => <UniversityCard item={item} />}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.two }} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerArea: { paddingTop: 52, paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  heading: { fontSize: 22, fontWeight: '700', marginBottom: Spacing.two },
  chips: { paddingVertical: Spacing.two, gap: Spacing.one },
  chip: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  list: { padding: Spacing.three, paddingTop: Spacing.two },
  emptyContainer: { flex: 1 },
  card: { padding: Spacing.two },
  cardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  cardInfo: { flex: 1 },
  uniName: { fontSize: 15, fontWeight: '600', marginBottom: 4 },
  uniState: { fontSize: 13 },
});
