import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Linking,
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
import { useAuth } from '@/context/AuthContext';
import { getLiveClasses, createLiveClass } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { LiveClass } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type Status = 'scheduled' | 'live' | 'ended';

function statusVariant(status: Status) {
  if (status === 'live') return 'live' as const;
  if (status === 'ended') return 'default' as const;
  return 'warning' as const;
}

type FormState = {
  title: string;
  subject: string;
  description: string;
  scheduledAt: string;
  durationMinutes: string;
};

const EMPTY_FORM: FormState = {
  title: '',
  subject: '',
  description: '',
  scheduledAt: '',
  durationMinutes: '60',
};

export default function LiveClassesScreen() {
  const theme = useTheme();
  const { user } = useAuth();
  const [classes, setClasses] = useState<LiveClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchClasses = useCallback(async () => {
    try {
      const data = await getLiveClasses();
      setClasses(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchClasses(); }, [fetchClasses]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchClasses();
  }, [fetchClasses]);

  const handleCreate = async () => {
    if (!form.title.trim()) {
      Alert.alert('Validation', 'Title is required.');
      return;
    }
    setSaving(true);
    try {
      const roomId = Math.random().toString(36).substr(2, 9);
      const jitsiUrl = `https://meet.jit.si/educonnect-${roomId}`;
      await createLiveClass({
        title: form.title,
        subject: form.subject || null,
        description: form.description || null,
        teacher_id: user!.id,
        scheduled_at: form.scheduledAt,
        duration_minutes: parseInt(form.durationMinutes) || 60,
        jitsi_room_url: jitsiUrl,
        status: 'scheduled',
      });
      setModalVisible(false);
      setForm(EMPTY_FORM);
      fetchClasses();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to create class');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: LiveClass) => {
    Alert.alert('Delete Class', `Delete "${item.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const { error } = await supabase.from('live_classes').delete().eq('id', item.id);
            if (error) throw error;
            fetchClasses();
          } catch (err: any) {
            Alert.alert('Error', err.message ?? 'Failed to delete');
          }
        },
      },
    ]);
  };

  const updateStatus = async (item: LiveClass, status: Status) => {
    try {
      const { error } = await supabase.from('live_classes').update({ status }).eq('id', item.id);
      if (error) throw error;
      fetchClasses();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to update status');
    }
  };

  if (loading) return <LoadingSpinner message="Loading classes..." />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.heading, { color: theme.text }]}>Live Classes</Text>
      </View>
      <FlatList
        data={classes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={classes.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <EmptyState title="No live classes" description="Tap + to schedule one." />
        }
        renderItem={({ item }) => (
          <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>{item.title}</Text>
              <View style={styles.badges}>
                {item.subject ? <Badge label={item.subject} variant="default" /> : null}
                <Badge label={item.status} variant={statusVariant(item.status)} />
              </View>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {new Date(item.scheduled_at).toLocaleString()} · {item.duration_minutes} min
              </Text>
              {item.jitsi_room_url ? (
                <Pressable onPress={() => Linking.openURL(item.jitsi_room_url!)}>
                  <Text style={[styles.link, { color: PRIMARY }]} numberOfLines={1}>
                    {item.jitsi_room_url}
                  </Text>
                </Pressable>
              ) : null}
              {/* Status chips */}
              <View style={styles.statusChips}>
                {(['scheduled', 'live', 'ended'] as Status[]).map((s) => (
                  <Pressable
                    key={s}
                    style={[
                      styles.chip,
                      { backgroundColor: item.status === s ? PRIMARY : theme.backgroundSelected },
                    ]}
                    onPress={() => updateStatus(item, s)}
                  >
                    <Text style={{ color: item.status === s ? '#fff' : theme.text, fontSize: 11, fontWeight: '600' }}>
                      {s}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <Pressable onPress={() => handleDelete(item)} style={styles.iconBtn}>
              <Ionicons name="trash-outline" size={20} color="#DC2626" />
            </Pressable>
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
              <Text style={[styles.modalTitle, { color: theme.text }]}>Schedule Live Class</Text>
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>Title *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.title}
                  onChangeText={(v) => setForm((f) => ({ ...f, title: v }))}
                  placeholder="Class title"
                  placeholderTextColor={theme.textSecondary}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Subject</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.subject}
                  onChangeText={(v) => setForm((f) => ({ ...f, subject: v }))}
                  placeholder="e.g. Chemistry"
                  placeholderTextColor={theme.textSecondary}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Description</Text>
                <TextInput
                  style={[styles.input, styles.multiline, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.description}
                  onChangeText={(v) => setForm((f) => ({ ...f, description: v }))}
                  placeholder="Description"
                  placeholderTextColor={theme.textSecondary}
                  multiline
                  numberOfLines={3}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Scheduled At (YYYY-MM-DD HH:MM)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.scheduledAt}
                  onChangeText={(v) => setForm((f) => ({ ...f, scheduledAt: v }))}
                  placeholder="2024-12-01 09:00"
                  placeholderTextColor={theme.textSecondary}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Duration (minutes)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.durationMinutes}
                  onChangeText={(v) => setForm((f) => ({ ...f, durationMinutes: v }))}
                  keyboardType="numeric"
                  placeholderTextColor={theme.textSecondary}
                />
                <View style={styles.modalButtons}>
                  <Pressable
                    style={[styles.btn, { backgroundColor: theme.backgroundSelected }]}
                    onPress={() => setModalVisible(false)}
                  >
                    <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.btn, { backgroundColor: PRIMARY }]}
                    onPress={handleCreate}
                    disabled={saving}
                  >
                    {saving ? (
                      <LoadingSpinner size="small" />
                    ) : (
                      <Text style={{ color: '#fff', fontWeight: '600' }}>Create</Text>
                    )}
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
  list: { padding: 16, gap: 10, paddingBottom: 100 },
  emptyContainer: { flex: 1 },
  row: { borderRadius: 12, padding: 14, flexDirection: 'row', gap: 12 },
  rowInfo: { flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: '600', marginBottom: 6 },
  badges: { flexDirection: 'row', gap: 6, marginBottom: 6, flexWrap: 'wrap' },
  rowSub: { fontSize: 12, marginBottom: 4 },
  link: { fontSize: 12, textDecorationLine: 'underline', marginBottom: 8 },
  statusChips: { flexDirection: 'row', gap: 6, marginTop: 4 },
  chip: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  iconBtn: { padding: 4, alignSelf: 'flex-start' },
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
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 20, marginBottom: 8 },
  btn: { flex: 1, borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
});
