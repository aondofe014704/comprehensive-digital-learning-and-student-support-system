import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { Badge, LoadingSpinner } from '@/components/ui';
import * as api from '@/lib/api';
import type { Admission, University } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type TabKey = 'programs' | 'info';

const TYPE_BADGE: Record<University['type'], { label: string; variant: 'premium' | 'free' | 'default' }> = {
  federal: { label: 'Federal', variant: 'premium' },
  state: { label: 'State', variant: 'free' },
  private: { label: 'Private', variant: 'default' },
};

function AdmissionRow({ item }: { item: Admission }) {
  const theme = useTheme();
  return (
    <View style={[styles.admissionCard, { backgroundColor: theme.backgroundElement }]}>
      <Text style={[styles.programName, { color: theme.text }]}>{item.program}</Text>
      {item.cut_off_score != null ? (
        <Text style={[styles.admMeta, { color: theme.textSecondary }]}>
          Cut-off: {item.cut_off_score}
        </Text>
      ) : null}
      {item.session_year ? (
        <Text style={[styles.admMeta, { color: theme.textSecondary }]}>
          Session: {item.session_year}
        </Text>
      ) : null}
      {item.requirements ? (
        <Text style={[styles.admMeta, { color: theme.textSecondary }]} numberOfLines={3}>
          Requirements: {item.requirements}
        </Text>
      ) : null}
    </View>
  );
}

export default function UniversityDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();

  const [university, setUniversity] = useState<University | null>(null);
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('programs');

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      const [uniData, admData] = await Promise.all([
        api.getUniversity(id),
        api.getAdmissions(id),
      ]);
      setUniversity(uniData);
      setAdmissions(admData);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to load university');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingSpinner message="Loading university…" />;

  if (!university) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>University not found.</Text>
      </View>
    );
  }

  const badge = TYPE_BADGE[university.type];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Hero */}
      <View style={[styles.hero, { backgroundColor: '#E0E7FF' }]}>
        <Text style={styles.heroIcon}>🏫</Text>
      </View>

      {/* Info */}
      <View style={styles.section}>
        <View style={styles.nameRow}>
          <Text style={[styles.uniName, { color: theme.text }]}>{university.name}</Text>
          <Badge label={badge.label} variant={badge.variant} />
        </View>

        {university.state ? (
          <Text style={[styles.meta, { color: theme.textSecondary }]}>
            📍 {university.state}
          </Text>
        ) : null}

        {university.website_url ? (
          <Pressable onPress={() => Linking.openURL(university.website_url!)}>
            <Text style={[styles.website, { color: PRIMARY }]} numberOfLines={1}>
              🌐 {university.website_url}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Tab bar */}
      <View style={[styles.tabBar, { borderBottomColor: theme.backgroundSelected }]}>
        {(['programs', 'info'] as TabKey[]).map((tab) => {
          const active = activeTab === tab;
          return (
            <Pressable
              key={tab}
              style={[styles.tabItem, active && styles.tabItemActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text
                style={[
                  styles.tabLabel,
                  { color: active ? PRIMARY : theme.textSecondary },
                ]}
              >
                {tab === 'programs' ? 'Programs' : 'Info'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Tab content */}
      {activeTab === 'programs' ? (
        <View style={styles.tabContent}>
          {admissions.length === 0 ? (
            <Text style={[styles.empty, { color: theme.textSecondary }]}>
              No admission data available.
            </Text>
          ) : (
            admissions.map((adm) => <AdmissionRow key={adm.id} item={adm} />)
          )}
        </View>
      ) : (
        <View style={styles.tabContent}>
          <View style={[styles.infoRow, { backgroundColor: theme.backgroundElement }]}>
            <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Name</Text>
            <Text style={[styles.infoValue, { color: theme.text }]}>{university.name}</Text>
          </View>
          <View style={[styles.infoRow, { backgroundColor: theme.backgroundElement }]}>
            <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Type</Text>
            <Text style={[styles.infoValue, { color: theme.text, textTransform: 'capitalize' }]}>
              {university.type}
            </Text>
          </View>
          {university.state ? (
            <View style={[styles.infoRow, { backgroundColor: theme.backgroundElement }]}>
              <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>State</Text>
              <Text style={[styles.infoValue, { color: theme.text }]}>{university.state}</Text>
            </View>
          ) : null}
          {university.website_url ? (
            <View style={[styles.infoRow, { backgroundColor: theme.backgroundElement }]}>
              <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Website</Text>
              <Pressable onPress={() => Linking.openURL(university.website_url!)}>
                <Text style={[styles.infoValue, { color: PRIMARY }]} numberOfLines={1}>
                  {university.website_url}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 40 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  hero: { height: 140, alignItems: 'center', justifyContent: 'center' },
  heroIcon: { fontSize: 60 },
  section: { padding: Spacing.three },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    marginBottom: Spacing.one,
  },
  uniName: { flex: 1, fontSize: 20, fontWeight: '700' },
  meta: { fontSize: 14, marginBottom: 4 },
  website: { fontSize: 14, marginTop: 4, textDecorationLine: 'underline' },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    marginHorizontal: Spacing.three,
  },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: Spacing.two },
  tabItemActive: { borderBottomWidth: 2, borderBottomColor: '#4F46E5' },
  tabLabel: { fontSize: 14, fontWeight: '600' },
  tabContent: { padding: Spacing.three, gap: Spacing.two },
  admissionCard: { borderRadius: 10, padding: Spacing.two, gap: 4 },
  programName: { fontSize: 15, fontWeight: '600' },
  admMeta: { fontSize: 13 },
  empty: { fontSize: 14, fontStyle: 'italic' },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: Spacing.two,
    borderRadius: 8,
  },
  infoLabel: { fontSize: 13 },
  infoValue: { fontSize: 13, fontWeight: '600', maxWidth: '60%', textAlign: 'right' },
});
