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
import { getAdmissions } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { University, Admission } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type UniType = 'federal' | 'state' | 'private';

type UniForm = { name: string; state: string; type: UniType; website_url: string };
const EMPTY_UNI_FORM: UniForm = { name: '', state: '', type: 'federal', website_url: '' };

type AdmForm = { program: string; cut_off_score: string; requirements: string; session_year: string };
const EMPTY_ADM_FORM: AdmForm = { program: '', cut_off_score: '', requirements: '', session_year: '' };

export default function UniversitiesScreen() {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState<'universities' | 'admissions'>('universities');

  // Universities
  const [universities, setUniversities] = useState<University[]>([]);
  const [uniLoading, setUniLoading] = useState(true);
  const [uniRefreshing, setUniRefreshing] = useState(false);
  const [uniModal, setUniModal] = useState(false);
  const [uniForm, setUniForm] = useState<UniForm>(EMPTY_UNI_FORM);
  const [uniSaving, setUniSaving] = useState(false);

  // Admissions
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [admLoading, setAdmLoading] = useState(false);
  const [admModal, setAdmModal] = useState(false);
  const [admForm, setAdmForm] = useState<AdmForm>(EMPTY_ADM_FORM);
  const [admSaving, setAdmSaving] = useState(false);
  const [selectedUniId, setSelectedUniId] = useState<string | null>(null);

  const fetchUniversities = useCallback(async () => {
    try {
      const { data, error } = await supabase.from('universities').select('*').order('name');
      if (error) throw error;
      setUniversities(data ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setUniLoading(false);
      setUniRefreshing(false);
    }
  }, []);

  const fetchAdmissions = useCallback(async (uniId: string) => {
    setAdmLoading(true);
    try {
      const data = await getAdmissions(uniId);
      setAdmissions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setAdmLoading(false);
    }
  }, []);

  useEffect(() => { fetchUniversities(); }, [fetchUniversities]);

  useEffect(() => {
    if (selectedUniId) fetchAdmissions(selectedUniId);
  }, [selectedUniId, fetchAdmissions]);

  const handleCreateUni = async () => {
    if (!uniForm.name.trim()) {
      Alert.alert('Validation', 'Name is required.');
      return;
    }
    setUniSaving(true);
    try {
      const { error } = await supabase.from('universities').insert({
        name: uniForm.name,
        state: uniForm.state || null,
        type: uniForm.type,
        website_url: uniForm.website_url || null,
      });
      if (error) throw error;
      setUniModal(false);
      setUniForm(EMPTY_UNI_FORM);
      fetchUniversities();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to create');
    } finally {
      setUniSaving(false);
    }
  };

  const handleDeleteUni = (uni: University) => {
    Alert.alert('Delete University', `Delete "${uni.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const { error } = await supabase.from('universities').delete().eq('id', uni.id);
            if (error) throw error;
            if (selectedUniId === uni.id) setSelectedUniId(null);
            fetchUniversities();
          } catch (err: any) {
            Alert.alert('Error', err.message ?? 'Failed to delete');
          }
        },
      },
    ]);
  };

  const handleCreateAdm = async () => {
    if (!admForm.program.trim() || !selectedUniId) {
      Alert.alert('Validation', 'Select a university and enter a program.');
      return;
    }
    setAdmSaving(true);
    try {
      const { error } = await supabase.from('admissions').insert({
        university_id: selectedUniId,
        program: admForm.program,
        cut_off_score: admForm.cut_off_score ? parseInt(admForm.cut_off_score) : null,
        requirements: admForm.requirements || null,
        session_year: admForm.session_year || null,
      });
      if (error) throw error;
      setAdmModal(false);
      setAdmForm(EMPTY_ADM_FORM);
      fetchAdmissions(selectedUniId);
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to create');
    } finally {
      setAdmSaving(false);
    }
  };

  const handleDeleteAdm = (adm: Admission) => {
    Alert.alert('Delete Admission', `Delete "${adm.program}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const { error } = await supabase.from('admissions').delete().eq('id', adm.id);
            if (error) throw error;
            if (selectedUniId) fetchAdmissions(selectedUniId);
          } catch (err: any) {
            Alert.alert('Error', err.message ?? 'Failed to delete');
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.heading, { color: theme.text }]}>Universities</Text>
      </View>

      {/* Tab switcher */}
      <View style={styles.tabRow}>
        {(['universities', 'admissions'] as const).map((tab) => (
          <Pressable
            key={tab}
            style={[
              styles.tabBtn,
              { backgroundColor: activeTab === tab ? PRIMARY : theme.backgroundElement },
            ]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={{ color: activeTab === tab ? '#fff' : theme.text, fontWeight: '600', fontSize: 13 }}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>

      {activeTab === 'universities' ? (
        <>
          {uniLoading ? (
            <LoadingSpinner message="Loading universities..." />
          ) : (
            <FlatList
              data={universities}
              keyExtractor={(item) => item.id}
              contentContainerStyle={universities.length === 0 ? styles.emptyContainer : styles.list}
              refreshControl={<RefreshControl refreshing={uniRefreshing} onRefresh={() => { setUniRefreshing(true); fetchUniversities(); }} />}
              ListEmptyComponent={<EmptyState title="No universities" description="Tap + to add one." />}
              renderItem={({ item }) => (
                <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
                  <View style={styles.rowInfo}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>{item.name}</Text>
                    <View style={styles.badges}>
                      <Badge label={item.type} variant="default" />
                      {item.state ? <Text style={[styles.rowSub, { color: theme.textSecondary }]}>{item.state}</Text> : null}
                    </View>
                    {item.website_url ? (
                      <Text style={[styles.rowSub, { color: theme.textSecondary }]} numberOfLines={1}>{item.website_url}</Text>
                    ) : null}
                  </View>
                  <Pressable onPress={() => handleDeleteUni(item)} style={styles.iconBtn}>
                    <Ionicons name="trash-outline" size={20} color="#DC2626" />
                  </Pressable>
                </View>
              )}
            />
          )}
          <Pressable style={styles.fab} onPress={() => { setUniForm(EMPTY_UNI_FORM); setUniModal(true); }}>
            <Ionicons name="add" size={28} color="#fff" />
          </Pressable>
        </>
      ) : (
        <>
          {/* University picker */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pickerRow}
          >
            {universities.map((u) => (
              <Pressable
                key={u.id}
                style={[
                  styles.chip,
                  { backgroundColor: selectedUniId === u.id ? PRIMARY : theme.backgroundElement },
                ]}
                onPress={() => setSelectedUniId(u.id)}
              >
                <Text style={{ color: selectedUniId === u.id ? '#fff' : theme.text, fontSize: 12, fontWeight: '600' }}>
                  {u.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {!selectedUniId ? (
            <EmptyState title="Select a university" description="Pick one above to view admissions." />
          ) : admLoading ? (
            <LoadingSpinner message="Loading admissions..." />
          ) : (
            <FlatList
              data={admissions}
              keyExtractor={(item) => item.id}
              contentContainerStyle={admissions.length === 0 ? styles.emptyContainer : styles.list}
              ListEmptyComponent={<EmptyState title="No admissions" description="Tap + to add one." />}
              renderItem={({ item }) => (
                <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
                  <View style={styles.rowInfo}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>{item.program}</Text>
                    <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                      Cut-off: {item.cut_off_score ?? '—'} · Year: {item.session_year ?? '—'}
                    </Text>
                    {item.requirements ? (
                      <Text style={[styles.rowSub, { color: theme.textSecondary }]} numberOfLines={2}>{item.requirements}</Text>
                    ) : null}
                  </View>
                  <Pressable onPress={() => handleDeleteAdm(item)} style={styles.iconBtn}>
                    <Ionicons name="trash-outline" size={20} color="#DC2626" />
                  </Pressable>
                </View>
              )}
            />
          )}
          {selectedUniId ? (
            <Pressable style={styles.fab} onPress={() => { setAdmForm(EMPTY_ADM_FORM); setAdmModal(true); }}>
              <Ionicons name="add" size={28} color="#fff" />
            </Pressable>
          ) : null}
        </>
      )}

      {/* Create University Modal */}
      <Modal visible={uniModal} animationType="slide" transparent onRequestClose={() => setUniModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalSheet, { backgroundColor: theme.background }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Add University</Text>
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>Name *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={uniForm.name}
                  onChangeText={(v) => setUniForm((f) => ({ ...f, name: v }))}
                  placeholder="University name"
                  placeholderTextColor={theme.textSecondary}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>State</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={uniForm.state}
                  onChangeText={(v) => setUniForm((f) => ({ ...f, state: v }))}
                  placeholder="e.g. Lagos"
                  placeholderTextColor={theme.textSecondary}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Type</Text>
                <View style={styles.chipRow}>
                  {(['federal', 'state', 'private'] as UniType[]).map((t) => (
                    <Pressable
                      key={t}
                      style={[styles.chip, { backgroundColor: uniForm.type === t ? PRIMARY : theme.backgroundSelected }]}
                      onPress={() => setUniForm((f) => ({ ...f, type: t }))}
                    >
                      <Text style={{ color: uniForm.type === t ? '#fff' : theme.text, fontSize: 13, fontWeight: '600' }}>{t}</Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={[styles.label, { color: theme.textSecondary }]}>Website URL</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={uniForm.website_url}
                  onChangeText={(v) => setUniForm((f) => ({ ...f, website_url: v }))}
                  placeholder="https://..."
                  placeholderTextColor={theme.textSecondary}
                  autoCapitalize="none"
                />
                <View style={styles.modalButtons}>
                  <Pressable style={[styles.btn, { backgroundColor: theme.backgroundSelected }]} onPress={() => setUniModal(false)}>
                    <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cancel</Text>
                  </Pressable>
                  <Pressable style={[styles.btn, { backgroundColor: PRIMARY }]} onPress={handleCreateUni} disabled={uniSaving}>
                    {uniSaving ? <LoadingSpinner size="small" /> : <Text style={{ color: '#fff', fontWeight: '600' }}>Save</Text>}
                  </Pressable>
                </View>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Create Admission Modal */}
      <Modal visible={admModal} animationType="slide" transparent onRequestClose={() => setAdmModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalSheet, { backgroundColor: theme.background }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Add Admission</Text>
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>Program *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={admForm.program}
                  onChangeText={(v) => setAdmForm((f) => ({ ...f, program: v }))}
                  placeholder="e.g. Computer Science"
                  placeholderTextColor={theme.textSecondary}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Cut-off Score</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={admForm.cut_off_score}
                  onChangeText={(v) => setAdmForm((f) => ({ ...f, cut_off_score: v }))}
                  keyboardType="numeric"
                  placeholderTextColor={theme.textSecondary}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Requirements</Text>
                <TextInput
                  style={[styles.input, styles.multiline, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={admForm.requirements}
                  onChangeText={(v) => setAdmForm((f) => ({ ...f, requirements: v }))}
                  placeholder="Entry requirements..."
                  placeholderTextColor={theme.textSecondary}
                  multiline
                  numberOfLines={3}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Session Year</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
                  value={admForm.session_year}
                  onChangeText={(v) => setAdmForm((f) => ({ ...f, session_year: v }))}
                  placeholder="e.g. 2024/2025"
                  placeholderTextColor={theme.textSecondary}
                />
                <View style={styles.modalButtons}>
                  <Pressable style={[styles.btn, { backgroundColor: theme.backgroundSelected }]} onPress={() => setAdmModal(false)}>
                    <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cancel</Text>
                  </Pressable>
                  <Pressable style={[styles.btn, { backgroundColor: PRIMARY }]} onPress={handleCreateAdm} disabled={admSaving}>
                    {admSaving ? <LoadingSpinner size="small" /> : <Text style={{ color: '#fff', fontWeight: '600' }}>Save</Text>}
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
  tabRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 8 },
  tabBtn: { flex: 1, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  pickerRow: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  chip: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  list: { padding: 16, gap: 10, paddingBottom: 100 },
  emptyContainer: { flex: 1 },
  row: { borderRadius: 12, padding: 14, flexDirection: 'row', gap: 12 },
  rowInfo: { flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: '600', marginBottom: 6 },
  badges: { flexDirection: 'row', gap: 6, marginBottom: 4, alignItems: 'center' },
  rowSub: { fontSize: 12, marginTop: 2 },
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
