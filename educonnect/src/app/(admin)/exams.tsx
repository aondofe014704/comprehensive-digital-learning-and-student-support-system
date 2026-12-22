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
import { useAuth } from '@/context/AuthContext';
import { getExams } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { Exam } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type FormState = {
  title: string;
  subject: string;
  description: string;
  duration_minutes: string;
  pass_score: string;
};

const EMPTY_FORM: FormState = {
  title: '',
  subject: '',
  description: '',
  duration_minutes: '30',
  pass_score: '50',
};

export default function ExamsScreen() {
  const theme = useTheme();
  const { user } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [questionCounts, setQuestionCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchExams = useCallback(async () => {
    try {
      const data = await getExams();
      setExams(data);
      if (data.length > 0) {
        const ids = data.map((e) => e.id);
        const { data: qRows } = await supabase
          .from('questions')
          .select('exam_id')
          .in('exam_id', ids);
        const counts: Record<string, number> = {};
        for (const row of qRows ?? []) {
          counts[row.exam_id] = (counts[row.exam_id] ?? 0) + 1;
        }
        setQuestionCounts(counts);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchExams(); }, [fetchExams]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchExams();
  }, [fetchExams]);

  const handleCreate = async () => {
    if (!form.title.trim()) {
      Alert.alert('Validation', 'Title is required.');
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.from('exams').insert({
        title: form.title,
        subject: form.subject || null,
        description: form.description || null,
        duration_minutes: parseInt(form.duration_minutes) || 30,
        pass_score: parseInt(form.pass_score) || 50,
        teacher_id: user!.id,
        is_published: false,
      });
      if (error) throw error;
      setModalVisible(false);
      setForm(EMPTY_FORM);
      fetchExams();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to create exam');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (exam: Exam) => {
    Alert.alert('Delete Exam', `Delete "${exam.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const { error } = await supabase.from('exams').delete().eq('id', exam.id);
            if (error) throw error;
            fetchExams();
          } catch (err: any) {
            Alert.alert('Error', err.message ?? 'Failed to delete');
          }
        },
      },
    ]);
  };

  const togglePublished = async (exam: Exam) => {
    try {
      const { error } = await supabase
        .from('exams')
        .update({ is_published: !exam.is_published })
        .eq('id', exam.id);
      if (error) throw error;
      fetchExams();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to update');
    }
  };

  if (loading) return <LoadingSpinner message="Loading exams..." />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.heading, { color: theme.text }]}>Exams</Text>
      </View>
      <FlatList
        data={exams}
        keyExtractor={(item) => item.id}
        contentContainerStyle={exams.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <EmptyState title="No exams yet" description="Tap + to create an exam." />
        }
        renderItem={({ item }) => (
          <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>{item.title}</Text>
              <View style={styles.badges}>
                {item.subject ? <Badge label={item.subject} variant="default" /> : null}
                <Pressable onPress={() => togglePublished(item)}>
                  <Badge
                    label={item.is_published ? 'Published' : 'Draft'}
                    variant={item.is_published ? 'success' : 'warning'}
                  />
                </Pressable>
              </View>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {item.duration_minutes} min · Pass: {item.pass_score}% · {questionCounts[item.id] ?? 0} Qs
              </Text>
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
              <Text style={[styles.modalTitle, { color: theme.text }]}>Create Exam</Text>
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>Title *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.title}
                  onChangeText={(v) => setForm((f) => ({ ...f, title: v }))}
                  placeholder="Exam title"
                  placeholderTextColor={theme.textSecondary}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Subject</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.subject}
                  onChangeText={(v) => setForm((f) => ({ ...f, subject: v }))}
                  placeholder="e.g. Physics"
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
                <Text style={[styles.label, { color: theme.textSecondary }]}>Duration (minutes)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.duration_minutes}
                  onChangeText={(v) => setForm((f) => ({ ...f, duration_minutes: v }))}
                  keyboardType="numeric"
                  placeholderTextColor={theme.textSecondary}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Pass Score (%)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.pass_score}
                  onChangeText={(v) => setForm((f) => ({ ...f, pass_score: v }))}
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
  row: { borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowInfo: { flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: '600', marginBottom: 6 },
  badges: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  rowSub: { fontSize: 12 },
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
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 20, marginBottom: 8 },
  btn: { flex: 1, borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
});
