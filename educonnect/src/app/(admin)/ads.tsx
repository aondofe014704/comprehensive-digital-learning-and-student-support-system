import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';
import { Badge, EmptyState, LoadingSpinner } from '@/components/ui';
import { updateAdStatus } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { Advertisement } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type AdStatus = 'pending' | 'approved' | 'rejected';
type Filter = 'all' | AdStatus;

function statusVariant(status: AdStatus) {
  if (status === 'approved') return 'success' as const;
  if (status === 'rejected') return 'danger' as const;
  return 'warning' as const;
}

type AdForm = {
  title: string;
  advertiser_id: string;
  image_url: string;
  link_url: string;
  placement: string;
};

const EMPTY_FORM: AdForm = {
  title: '',
  advertiser_id: '',
  image_url: '',
  link_url: '',
  placement: '',
};

export default function AdsScreen() {
  const theme = useTheme();
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [form, setForm] = useState<AdForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchAds = useCallback(async () => {
    try {
      let query = supabase
        .from('advertisements')
        .select('*')
        .order('created_at', { ascending: false });
      if (filter !== 'all') {
        query = query.eq('status', filter);
      }
      const { data, error } = await query;
      if (error) throw error;
      setAds(data ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => { fetchAds(); }, [fetchAds]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchAds();
  }, [fetchAds]);

  const handleApprove = async (id: string) => {
    try {
      await updateAdStatus(id, 'approved');
      fetchAds();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to approve');
    }
  };

  const handleReject = async (id: string) => {
    try {
      await updateAdStatus(id, 'rejected');
      fetchAds();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to reject');
    }
  };

  const handleDelete = (ad: Advertisement) => {
    Alert.alert('Delete Ad', `Delete "${ad.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const { error } = await supabase.from('advertisements').delete().eq('id', ad.id);
            if (error) throw error;
            fetchAds();
          } catch (err: any) {
            Alert.alert('Error', err.message ?? 'Failed to delete');
          }
        },
      },
    ]);
  };

  const handleCreate = async () => {
    if (!form.title.trim() || !form.advertiser_id.trim()) {
      Alert.alert('Validation', 'Title and Advertiser ID are required.');
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.from('advertisements').insert({
        advertiser_id: form.advertiser_id,
        title: form.title,
        image_url: form.image_url || null,
        link_url: form.link_url || null,
        placement: form.placement || null,
        status: 'pending',
      });
      if (error) throw error;
      setModalVisible(false);
      setForm(EMPTY_FORM);
      fetchAds();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to create ad');
    } finally {
      setSaving(false);
    }
  };

  const FILTERS: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending' },
    { key: 'approved', label: 'Approved' },
    { key: 'rejected', label: 'Rejected' },
  ];

  if (loading) return <LoadingSpinner message="Loading ads..." />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.heading, { color: theme.text }]}>Advertisements</Text>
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
        data={ads}
        keyExtractor={(item) => item.id}
        contentContainerStyle={ads.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<EmptyState title="No ads found" />}
        renderItem={({ item }) => (
          <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>{item.title}</Text>
              <View style={styles.badges}>
                <Badge label={item.status} variant={statusVariant(item.status)} />
                {item.placement ? <Badge label={item.placement} variant="default" /> : null}
              </View>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Advertiser: {item.advertiser_id.slice(0, 8)}…
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {new Date(item.created_at).toLocaleDateString()}
              </Text>
            </View>
            <View style={styles.actions}>
              {item.status !== 'approved' && (
                <Pressable style={styles.iconBtn} onPress={() => handleApprove(item.id)}>
                  <Ionicons name="checkmark-circle-outline" size={20} color="#059669" />
                </Pressable>
              )}
              {item.status !== 'rejected' && (
                <Pressable style={styles.iconBtn} onPress={() => handleReject(item.id)}>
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

      <Pressable style={styles.fab} onPress={() => { setForm(EMPTY_FORM); setModalVisible(true); }}>
        <Ionicons name="add" size={28} color="#fff" />
      </Pressable>

      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalSheet, { backgroundColor: theme.background }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Create Ad</Text>
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>Title *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.title}
                  onChangeText={(v) => setForm((f) => ({ ...f, title: v }))}
                  placeholder="Ad title"
                  placeholderTextColor={theme.textSecondary}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Advertiser ID *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.advertiser_id}
                  onChangeText={(v) => setForm((f) => ({ ...f, advertiser_id: v }))}
                  placeholder="User ID of advertiser"
                  placeholderTextColor={theme.textSecondary}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Image URL</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.image_url}
                  onChangeText={(v) => setForm((f) => ({ ...f, image_url: v }))}
                  placeholder="https://..."
                  placeholderTextColor={theme.textSecondary}
                  autoCapitalize="none"
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Link URL</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.link_url}
                  onChangeText={(v) => setForm((f) => ({ ...f, link_url: v }))}
                  placeholder="https://..."
                  placeholderTextColor={theme.textSecondary}
                  autoCapitalize="none"
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Placement</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.placement}
                  onChangeText={(v) => setForm((f) => ({ ...f, placement: v }))}
                  placeholder="e.g. banner, sidebar"
                  placeholderTextColor={theme.textSecondary}
                />
                <View style={styles.modalButtons}>
                  <Pressable style={[styles.btn, { backgroundColor: theme.backgroundSelected }]} onPress={() => setModalVisible(false)}>
                    <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cancel</Text>
                  </Pressable>
                  <Pressable style={[styles.btn, { backgroundColor: PRIMARY }]} onPress={handleCreate} disabled={saving}>
                    {saving ? <LoadingSpinner size="small" /> : <Text style={{ color: '#fff', fontWeight: '600' }}>Create</Text>}
                  </Pressable>
                </View>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  heading: { fontSize: 22, fontWeight: '700' },
  filterRow: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  chip: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  list: { padding: 16, gap: 10, paddingBottom: 100 },
  emptyContainer: { flex: 1 },
  row: { borderRadius: 12, padding: 14, flexDirection: 'row', gap: 12 },
  rowInfo: { flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: '600', marginBottom: 6 },
  badges: { flexDirection: 'row', gap: 6, marginBottom: 6, flexWrap: 'wrap' },
  rowSub: { fontSize: 12, marginTop: 2 },
  actions: { gap: 8, justifyContent: 'center' },
  iconBtn: { padding: 4 },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: PRIMARY,
    borderRadius: 32,
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  modalSheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '90%' },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 16, textAlign: 'center' },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6, marginTop: 10 },
  input: { borderRadius: 8, padding: 12, fontSize: 14 },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 20, marginBottom: 8 },
  btn: { flex: 1, borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
});
