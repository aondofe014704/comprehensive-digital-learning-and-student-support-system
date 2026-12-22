import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useSearch } from '@/hooks/useSearch';
import { Badge, Card, EmptyState, LoadingSpinner, SearchBar } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Course, Exam, University, MarketplaceProduct, Hostel } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type TabKey = 'courses' | 'exams' | 'universities' | 'products' | 'hostels';

const TABS: { key: TabKey; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { key: 'courses', label: 'Courses', icon: 'book-outline' },
  { key: 'exams', label: 'Exams', icon: 'pencil-outline' },
  { key: 'universities', label: 'Universities', icon: 'school-outline' },
  { key: 'products', label: 'Products', icon: 'storefront-outline' },
  { key: 'hostels', label: 'Hostels', icon: 'bed-outline' },
];

// ----------------------------------------------------------------
// Result row components
// ----------------------------------------------------------------

function CourseRow({ item }: { item: Course }) {
  const theme = useTheme();
  return (
    <Card
      style={styles.resultCard}
      onPress={() => router.push(`/(student)/courses/${item.id}` as never)}
    >
      <Ionicons name="book-outline" size={18} color={PRIMARY} />
      <View style={styles.resultText}>
        <Text style={[styles.resultTitle, { color: theme.text }]} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={[styles.resultSub, { color: theme.textSecondary }]}>
          {item.subject ?? 'Course'}
        </Text>
      </View>
      {item.is_premium ? <Badge label="Premium" variant="premium" /> : <Badge label="Free" variant="free" />}
    </Card>
  );
}

function ExamRow({ item }: { item: Exam }) {
  const theme = useTheme();
  return (
    <Card
      style={styles.resultCard}
      onPress={() => router.push(`/(student)/exams/${item.id}` as never)}
    >
      <Ionicons name="pencil-outline" size={18} color={PRIMARY} />
      <View style={styles.resultText}>
        <Text style={[styles.resultTitle, { color: theme.text }]} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={[styles.resultSub, { color: theme.textSecondary }]}>
          {item.subject ?? 'Exam'} · {item.duration_minutes} min
        </Text>
      </View>
    </Card>
  );
}

function UniversityRow({ item }: { item: University }) {
  const theme = useTheme();
  return (
    <Card style={styles.resultCard}>
      <Ionicons name="school-outline" size={18} color={PRIMARY} />
      <View style={styles.resultText}>
        <Text style={[styles.resultTitle, { color: theme.text }]} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={[styles.resultSub, { color: theme.textSecondary }]}>
          {item.state ?? ''} · {item.type}
        </Text>
      </View>
    </Card>
  );
}

function ProductRow({ item }: { item: MarketplaceProduct }) {
  const theme = useTheme();
  return (
    <Card
      style={styles.resultCard}
      onPress={() => router.push(`/(student)/marketplace/${item.id}` as never)}
    >
      <Ionicons name="storefront-outline" size={18} color={PRIMARY} />
      <View style={styles.resultText}>
        <Text style={[styles.resultTitle, { color: theme.text }]} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={[styles.resultSub, { color: theme.textSecondary }]}>
          ₦{item.price.toLocaleString()} · {item.category ?? 'Product'}
        </Text>
      </View>
    </Card>
  );
}

function HostelRow({ item }: { item: Hostel }) {
  const theme = useTheme();
  return (
    <Card
      style={styles.resultCard}
      onPress={() => router.push(`/(student)/hostels/${item.id}` as never)}
    >
      <Ionicons name="bed-outline" size={18} color={PRIMARY} />
      <View style={styles.resultText}>
        <Text style={[styles.resultTitle, { color: theme.text }]} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={[styles.resultSub, { color: theme.textSecondary }]}>
          {item.state ?? ''} · {item.price_per_year ? `₦${item.price_per_year.toLocaleString()}/yr` : ''}
        </Text>
      </View>
    </Card>
  );
}

// ----------------------------------------------------------------
// Screen
// ----------------------------------------------------------------

export default function SearchScreen() {
  const theme = useTheme();
  const { query, results, loading, search } = useSearch();
  const [activeTab, setActiveTab] = useState<TabKey>('courses');

  const counts: Record<TabKey, number> = {
    courses: results?.courses.length ?? 0,
    exams: results?.exams.length ?? 0,
    universities: results?.universities.length ?? 0,
    products: results?.products.length ?? 0,
    hostels: results?.hostels.length ?? 0,
  };

  function renderContent() {
    if (!query.trim()) {
      return (
        <EmptyState
          title="Search EduConnect"
          description="Find courses, exams, universities, products, and hostels."
        />
      );
    }
    if (loading) return <LoadingSpinner message="Searching…" />;
    if (!results) return <EmptyState title="No results" />;

    switch (activeTab) {
      case 'courses':
        return results.courses.length === 0 ? (
          <EmptyState title="No courses found" />
        ) : (
          <FlatList
            data={results.courses}
            keyExtractor={(i) => i.id}
            contentContainerStyle={styles.resultList}
            renderItem={({ item }) => <CourseRow item={item} />}
          />
        );
      case 'exams':
        return results.exams.length === 0 ? (
          <EmptyState title="No exams found" />
        ) : (
          <FlatList
            data={results.exams}
            keyExtractor={(i) => i.id}
            contentContainerStyle={styles.resultList}
            renderItem={({ item }) => <ExamRow item={item} />}
          />
        );
      case 'universities':
        return results.universities.length === 0 ? (
          <EmptyState title="No universities found" />
        ) : (
          <FlatList
            data={results.universities}
            keyExtractor={(i) => i.id}
            contentContainerStyle={styles.resultList}
            renderItem={({ item }) => <UniversityRow item={item} />}
          />
        );
      case 'products':
        return results.products.length === 0 ? (
          <EmptyState title="No products found" />
        ) : (
          <FlatList
            data={results.products}
            keyExtractor={(i) => i.id}
            contentContainerStyle={styles.resultList}
            renderItem={({ item }) => <ProductRow item={item} />}
          />
        );
      case 'hostels':
        return results.hostels.length === 0 ? (
          <EmptyState title="No hostels found" />
        ) : (
          <FlatList
            data={results.hostels}
            keyExtractor={(i) => i.id}
            contentContainerStyle={styles.resultList}
            renderItem={({ item }) => <HostelRow item={item} />}
          />
        );
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Top bar */}
      <View style={[styles.topBar, { backgroundColor: theme.background }]}>
        <Text style={[styles.screenTitle, { color: theme.text }]}>Search</Text>
        <SearchBar
          value={query}
          onChangeText={(t) => search(t)}
          placeholder="Search courses, exams, unis…"
          autoFocus
        />
      </View>

      {/* Result tabs */}
      {query.trim() ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabs}
          style={{ maxHeight: 48 }}
        >
          {TABS.map((t) => {
            const active = t.key === activeTab;
            return (
              <Pressable
                key={t.key}
                style={[
                  styles.tab,
                  active
                    ? { borderBottomColor: PRIMARY, borderBottomWidth: 2 }
                    : {},
                ]}
                onPress={() => setActiveTab(t.key)}
              >
                <Ionicons name={t.icon} size={14} color={active ? PRIMARY : theme.textSecondary} />
                <Text
                  style={[
                    styles.tabText,
                    { color: active ? PRIMARY : theme.textSecondary },
                  ]}
                >
                  {t.label}
                </Text>
                {counts[t.key] > 0 ? (
                  <View style={[styles.tabBadge, { backgroundColor: active ? PRIMARY : theme.backgroundSelected }]}>
                    <Text style={[styles.tabBadgeText, { color: active ? '#fff' : theme.textSecondary }]}>
                      {counts[t.key]}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {/* Content */}
      <View style={styles.content}>{renderContent()}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  topBar: {
    paddingTop: 56,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
    gap: Spacing.two,
  },
  screenTitle: { fontSize: 24, fontWeight: '700' },

  tabs: {
    paddingHorizontal: Spacing.three,
    gap: 2,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    marginRight: 4,
  },
  tabText: { fontSize: 13, fontWeight: '600' },
  tabBadge: { borderRadius: 99, paddingHorizontal: 6, paddingVertical: 1 },
  tabBadgeText: { fontSize: 10, fontWeight: '700' },

  content: { flex: 1 },
  resultList: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: Spacing.two },

  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
  },
  resultText: { flex: 1 },
  resultTitle: { fontSize: 14, fontWeight: '600' },
  resultSub: { fontSize: 12, marginTop: 2 },
});
