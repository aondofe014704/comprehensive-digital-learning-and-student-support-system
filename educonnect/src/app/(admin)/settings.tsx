import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { LoadingSpinner } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';

const PRIMARY = '#4F46E5';

export default function SettingsScreen() {
  const theme = useTheme();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [appName, setAppName] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [subscriptionPrice, setSubscriptionPrice] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  const fetchSettings = useCallback(async () => {
    try {
      const { data, error } = await supabase.from('settings').select('*');
      if (error) throw error;
      const map: Record<string, string | null> = {};
      for (const row of data ?? []) {
        map[row.key] = row.value;
      }
      setAppName(map['app_name'] ?? '');
      setMaintenanceMode(map['maintenance_mode'] === 'true');
      setSubscriptionPrice(map['subscription_price'] ?? '');
      setContactEmail(map['contact_email'] ?? '');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const { error } = await supabase.from('settings').upsert(
        [
          { key: 'app_name', value: appName, updated_at: now },
          { key: 'maintenance_mode', value: String(maintenanceMode), updated_at: now },
          { key: 'subscription_price', value: subscriptionPrice, updated_at: now },
          { key: 'contact_email', value: contactEmail, updated_at: now },
        ],
        { onConflict: 'key' },
      );
      if (error) throw error;
      Alert.alert('Saved', 'Settings saved.');
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!user?.email) {
      Alert.alert('Error', 'No email associated with this account.');
      return;
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email);
      if (error) throw error;
      Alert.alert('Email Sent', 'Check your email for a password reset link.');
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to send reset email');
    }
  };

  if (loading) return <LoadingSpinner message="Loading settings..." />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={[styles.heading, { color: theme.text }]}>Settings</Text>

          <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Platform Settings</Text>

            <Text style={[styles.label, { color: theme.textSecondary }]}>App Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.background, color: theme.text }]}
              value={appName}
              onChangeText={setAppName}
              placeholder="EduConnect"
              placeholderTextColor={theme.textSecondary}
            />

            <View style={styles.switchRow}>
              <Text style={[styles.label, { color: theme.textSecondary, marginBottom: 0, marginTop: 0 }]}>
                Maintenance Mode
              </Text>
              <Switch
                value={maintenanceMode}
                onValueChange={setMaintenanceMode}
                trackColor={{ true: PRIMARY }}
              />
            </View>

            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Default Subscription Price (₦)
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.background, color: theme.text }]}
              value={subscriptionPrice}
              onChangeText={setSubscriptionPrice}
              placeholder="0"
              placeholderTextColor={theme.textSecondary}
              keyboardType="numeric"
            />

            <Text style={[styles.label, { color: theme.textSecondary }]}>Contact Email</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.background, color: theme.text }]}
              value={contactEmail}
              onChangeText={setContactEmail}
              placeholder="admin@educonnect.ng"
              placeholderTextColor={theme.textSecondary}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Pressable
              style={[styles.saveBtn, { backgroundColor: PRIMARY, opacity: saving ? 0.7 : 1 }]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <LoadingSpinner size="small" />
              ) : (
                <Text style={styles.saveBtnText}>Save Settings</Text>
              )}
            </Pressable>
          </View>

          {/* Admin Account */}
          <View style={[styles.card, { backgroundColor: theme.backgroundElement, marginTop: 16 }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Admin Account</Text>
            <Text style={[styles.emailText, { color: theme.textSecondary }]}>
              {user?.email ?? '—'}
            </Text>
            <Pressable
              style={[styles.saveBtn, { backgroundColor: theme.backgroundSelected, marginTop: 12 }]}
              onPress={handleChangePassword}
            >
              <Text style={[styles.saveBtnText, { color: theme.text }]}>Change Password</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32 },
  heading: { fontSize: 22, fontWeight: '700', marginBottom: 16 },
  card: { borderRadius: 14, padding: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6, marginTop: 12 },
  input: { borderRadius: 8, padding: 12, fontSize: 14 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 4,
  },
  saveBtn: { borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  saveBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  emailText: { fontSize: 14 },
});
