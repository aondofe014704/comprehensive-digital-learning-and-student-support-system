import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { EmptyState, LoadingSpinner } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { Notification } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type Target = 'all' | 'students' | 'teachers';

export default function NotificationsScreen() {
  const theme = useTheme();
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [target, setTarget] = useState<Target>('all');
  const [sending, setSending] = useState(false);

  const [pastNotifs, setPastNotifs] = useState<Notification[]>([]);
  const [listLoading, setListLoading] = useState(true);

  const fetchPast = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('type', 'broadcast')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      setPastNotifs(data ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => { fetchPast(); }, [fetchPast]);

  const handleSend = async () => {
    if (!notifTitle.trim() || !notifMessage.trim()) {
      Alert.alert('Validation', 'Title and message are required.');
      return;
    }
    setSending(true);
    try {
      let query = supabase.from('profiles').select('user_id');
      if (target === 'students') {
        query = query.eq('role', 'student');
      } else if (target === 'teachers') {
        query = query.eq('role', 'teacher');
      }
      const { data: users, error: uErr } = await query;
      if (uErr) throw uErr;

      const userIds = (users ?? []).map((u: { user_id: string }) => u.user_id);
      if (userIds.length === 0) {
        Alert.alert('Info', 'No users found for this target.');
        return;
      }

      const rows = userIds.map((uid: string) => ({
        user_id: uid,
        title: notifTitle,
        body: notifMessage,
        type: 'broadcast',
        is_read: false,
      }));

      const { error: insErr } = await supabase.from('notifications').insert(rows);
      if (insErr) throw insErr;

      Alert.alert('Sent', 'Notification sent to all users.');
      setNotifTitle('');
      setNotifMessage('');
      fetchPast();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to send notification');
    } finally {
      setSending(false);
    }
  };

  const TARGETS: { key: Target; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'students', label: 'Students' },
    { key: 'teachers', label: 'Teachers' },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={[styles.heading, { color: theme.text }]}>Notifications</Text>

          {/* Compose section */}
          <View style={[styles.composeCard, { backgroundColor: theme.backgroundElement }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Send Notification</Text>

            <Text style={[styles.label, { color: theme.textSecondary }]}>Title</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.background, color: theme.text }]}
              value={notifTitle}
              onChangeText={setNotifTitle}
              placeholder="Notification title"
              placeholderTextColor={theme.textSecondary}
            />

            <Text style={[styles.label, { color: theme.textSecondary }]}>Message</Text>
            <TextInput
              style={[styles.input, styles.multiline, { backgroundColor: theme.background, color: theme.text }]}
              value={notifMessage}
              onChangeText={setNotifMessage}
              placeholder="Notification message"
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={4}
            />

            <Text style={[styles.label, { color: theme.textSecondary }]}>Target</Text>
            <View style={styles.chipRow}>
              {TARGETS.map((t) => (
                <Pressable
                  key={t.key}
                  style={[
                    styles.chip,
                    { backgroundColor: target === t.key ? PRIMARY : theme.backgroundSelected },
                  ]}
                  onPress={() => setTarget(t.key)}
                >
                  <Text style={{ color: target === t.key ? '#fff' : theme.text, fontSize: 13, fontWeight: '600' }}>
                    {t.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              style={[styles.sendBtn, { backgroundColor: PRIMARY, opacity: sending ? 0.7 : 1 }]}
              onPress={handleSend}
              disabled={sending}
            >
              {sending ? (
                <LoadingSpinner size="small" />
              ) : (
                <Text style={styles.sendBtnText}>Send Notification</Text>
              )}
            </Pressable>
          </View>

          {/* Past notifications */}
          <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 24 }]}>
            Past Broadcasts
          </Text>

          {listLoading ? (
            <LoadingSpinner message="Loading..." size="small" />
          ) : pastNotifs.length === 0 ? (
            <EmptyState title="No past notifications" />
          ) : (
            pastNotifs.map((item) => (
              <View
                key={item.id}
                style={[styles.notifRow, { backgroundColor: theme.backgroundElement }]}
              >
                <Text style={[styles.notifTitle, { color: theme.text }]}>{item.title}</Text>
                <Text
                  style={[styles.notifBody, { color: theme.textSecondary }]}
                  numberOfLines={2}
                >
                  {item.body}
                </Text>
                <Text style={[styles.notifDate, { color: theme.textSecondary }]}>
                  {new Date(item.created_at).toLocaleString()}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32 },
  heading: { fontSize: 22, fontWeight: '700', marginBottom: 16 },
  composeCard: { borderRadius: 14, padding: 16, marginBottom: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6, marginTop: 10 },
  input: { borderRadius: 8, padding: 12, fontSize: 14 },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  chipRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  chip: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  sendBtn: { borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  sendBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  notifRow: { borderRadius: 12, padding: 14, marginBottom: 10 },
  notifTitle: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  notifBody: { fontSize: 13, marginBottom: 4 },
  notifDate: { fontSize: 11 },
});
