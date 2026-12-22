import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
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
import { getCourses } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { Course } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type FormState = {
  title: string;
  subject: string;
  description: string;
  teacher_id: string;
  is_premium: boolean;
  price: string;
};

const EMPTY_FORM: FormState = {
  title: '',
  subject: '',
  description: '',
  teacher_id: '',
  is_premium: false,
  price: '',
};

export default function CoursesScreen() {
  const theme = useTheme();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchCourses = useCallback(async () => {
    try {
      const data = await getCourses();
      setCourses(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchCourses(); }, [fetchCourses]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchCourses();
  }, [fetchCourses]);

  const openCreate = () => {
    setEditingCourse(null);
    setForm(EMPTY_FORM);
    setModalVisible(true);
  };

  const openEdit = (course: Course) => {
    setEditingCourse(course);
    setForm({
      title: course.title,
      subject: course.subject ?? '',
      description: course.description ?? '',
      teacher_id: course.teacher_id,
      is_premium: course.is_premium,
      price: course.price != null ? String(course.price) : '',
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      Alert.alert('Validation', 'Title is required.');
      return;
    }
    setSaving(true);
    try {
      if (editingCourse) {
        const { error } = await supabase
          .from('courses')
          .update({
            title: form.title,
            subject: form.subject || null,
            description: form.description || null,
            teacher_id: form.teacher_id,
            is_premium: form.is_premium,
            price: form.price ? parseFloat(form.price) : null,
          })
          .eq('id', editingCourse.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('courses').insert({
          title: form.title,
          subject: form.subject || null,
          description: form.description || null,
          teacher_id: form.teacher_id,
          is_premium: form.is_premium,
          price: form.price ? parseFloat(form.price) : null,
          currency: 'NGN',
        });
        if (error) throw error;
      }
      setModalVisible(false);
      fetchCourses();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to save course');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (course: Course) => {
    Alert.alert('Delete Course', `Delete "${course.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const { error } = await supabase.from('courses').delete().eq('id', course.id);
            if (error) throw error;
            fetchCourses();
          } catch (err: any) {
            Alert.alert('Error', err.message ?? 'Failed to delete');
          }
        },
      },
    ]);
  };

  if (loading) return <LoadingSpinner message="Loading courses..." />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.heading, { color: theme.text }]}>Courses</Text>
      </View>
      <FlatList
        data={courses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={courses.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <EmptyState
            title="No courses yet"
            description="Tap + to create the first course."
          />
        }
        renderItem={({ item }) => (
          <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>{item.title}</Text>
              <View style={styles.badges}>
                {item.subject ? <Badge label={item.subject} variant="default" /> : null}
                <Badge label={item.is_premium ? 'Premium' : 'Free'} variant={item.is_premium ? 'premium' : 'free'} />
              </View>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Teacher: {item.teacher_id.slice(0, 8)}…
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {new Date(item.created_at).toLocaleDateString()}
              </Text>
            </View>
            <View style={styles.actions}>
              <Pressable onPress={() => openEdit(item)} style={styles.iconBtn}>
                <Ionicons name="pencil-outline" size={20} color={PRIMARY} />
              </Pressable>
              <Pressable onPress={() => handleDelete(item)} style={styles.iconBtn}>
                <Ionicons name="trash-outline" size={20} color="#DC2626" />
              </Pressable>
            </View>
          </View>
        )}
      />

      {/* FAB */}
      <Pressable style={styles.fab} onPress={openCreate}>
        <Ionicons name="add" size={28} color="#fff" />
      </Pressable>

      {/* Create / Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalSheet, { backgroundColor: theme.background }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {editingCourse ? 'Edit Course' : 'Create Course'}
              </Text>
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>Title *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.title}
                  onChangeText={(v) => setForm((f) => ({ ...f, title: v }))}
                  placeholder="Course title"
                  placeholderTextColor={theme.textSecondary}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Subject</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.subject}
                  onChangeText={(v) => setForm((f) => ({ ...f, subject: v }))}
                  placeholder="e.g. Mathematics"
                  placeholderTextColor={theme.textSecondary}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Description</Text>
                <TextInput
                  style={[styles.input, styles.multiline, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.description}
                  onChangeText={(v) => setForm((f) => ({ ...f, description: v }))}
                  placeholder="Course description"
                  placeholderTextColor={theme.textSecondary}
                  multiline
                  numberOfLines={3}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Teacher User ID</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.teacher_id}
                  onChangeText={(v) => setForm((f) => ({ ...f, teacher_id: v }))}
                  placeholder="Teacher's user_id"
                  placeholderTextColor={theme.textSecondary}
                />
                <View style={styles.switchRow}>
                  <Text style={[styles.label, { color: theme.textSecondary, marginBottom: 0 }]}>Premium</Text>
                  <Switch
                    value={form.is_premium}
                    onValueChange={(v) => setForm((f) => ({ ...f, is_premium: v }))}
                    trackColor={{ true: PRIMARY }}
                  />
                </View>
                <Text style={[styles.label, { color: theme.textSecondary }]}>Price (₦)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={form.price}
                  onChangeText={(v) => setForm((f) => ({ ...f, price: v }))}
                  placeholder="0"
                  placeholderTextColor={theme.textSecondary}
                  keyboardType="numeric"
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
                    onPress={handleSave}
                    disabled={saving}
                  >
                    {saving ? (
                      <LoadingSpinner size="small" />
                    ) : (
                      <Text style={{ color: '#fff', fontWeight: '600' }}>Save</Text>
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
  badges: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  rowSub: { fontSize: 12 },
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
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '90%',
  },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 16, textAlign: 'center' },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6, marginTop: 10 },
  input: { borderRadius: 8, padding: 12, fontSize: 14 },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 20, marginBottom: 8 },
  btn: { flex: 1, borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  emptyList: { flex: 1 },
});
