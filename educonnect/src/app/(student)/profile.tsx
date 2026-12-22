import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/context/AuthContext';
import { Avatar, Badge, Button, Card, LoadingSpinner } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import * as api from '@/lib/api';
import type { Subscription } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

const PRIMARY = '#4F46E5';

function SettingsRow({
  icon,
  label,
  onPress,
  tint,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  tint?: string;
}) {
  const theme = useTheme();
  return (
    <Pressable style={styles.settingsRow} onPress={onPress}>
      <View style={[styles.settingsIcon, { backgroundColor: tint ? `${tint}20` : theme.backgroundElement }]}>
        <Ionicons name={icon} size={18} color={tint ?? PRIMARY} />
      </View>
      <Text style={[styles.settingsLabel, { color: tint ?? theme.text }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const theme = useTheme();
  const { profile, user, loading: authLoading, updateProfile, signOut } = useAuth();

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [institution, setInstitution] = useState(profile?.institution ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [subsLoading, setSubsLoading] = useState(false);

  // Sync state when profile loads
  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? '');
      setInstitution(profile.institution ?? '');
      setBio(profile.bio ?? '');
    }
  }, [profile]);

  // Load active subscriptions
  const loadSubscriptions = useCallback(async () => {
    if (!user) return;
    setSubsLoading(true);
    const { data } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    if (data) setSubscriptions(data as Subscription[]);
    setSubsLoading(false);
  }, [user]);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  async function handleSave() {
    setSaving(true);
    try {
      await updateProfile({
        full_name: fullName.trim() || null,
        institution: institution.trim() || null,
        bio: bio.trim() || null,
      });
      Alert.alert('Saved', 'Your profile has been updated.');
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handlePickAvatar() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow photo library access to change your avatar.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    const fileName = `avatar_${Date.now()}.jpg`;

    setUploadingAvatar(true);
    try {
      const publicUrl = await api.uploadAvatar(user!.id, {
        uri: asset.uri,
        name: fileName,
        type: asset.mimeType ?? 'image/jpeg',
      });
      await updateProfile({ avatar_url: publicUrl });
    } catch (e: unknown) {
      Alert.alert('Upload failed', e instanceof Error ? e.message : 'Could not upload avatar.');
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSignOut() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(auth)/login');
        },
      },
    ]);
  }

  if (authLoading) return <LoadingSpinner message="Loading profile…" />;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <Pressable onPress={handlePickAvatar} disabled={uploadingAvatar}>
            <Avatar
              uri={profile?.avatar_url}
              name={profile?.full_name ?? undefined}
              size="lg"
            />
            <View style={styles.cameraOverlay}>
              <Ionicons name="camera" size={14} color="#fff" />
            </View>
          </Pressable>
          {uploadingAvatar ? (
            <Text style={[styles.uploadingText, { color: theme.textSecondary }]}>
              Uploading…
            </Text>
          ) : null}
        </View>

        {/* Read-only info */}
        <Text style={[styles.email, { color: theme.textSecondary }]}>
          {profile?.email ?? user?.email ?? ''}
        </Text>

        {/* Editable fields */}
        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.text }]}>Full Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.backgroundSelected }]}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Your full name"
              placeholderTextColor={theme.textSecondary}
              returnKeyType="next"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.text }]}>Institution</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.backgroundSelected }]}
              value={institution}
              onChangeText={setInstitution}
              placeholder="School / University"
              placeholderTextColor={theme.textSecondary}
              returnKeyType="next"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.text }]}>Bio</Text>
            <TextInput
              style={[styles.input, styles.bioInput, { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.backgroundSelected }]}
              value={bio}
              onChangeText={setBio}
              placeholder="Tell us about yourself"
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={3}
            />
          </View>

          <Button
            title="Save Changes"
            onPress={handleSave}
            variant="primary"
            size="lg"
            loading={saving}
            style={styles.saveBtn}
          />
        </View>

        {/* Subscriptions */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Subscriptions</Text>
        <Card style={styles.subsCard}>
          {subsLoading ? (
            <LoadingSpinner size="small" />
          ) : subscriptions.length === 0 ? (
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No active subscriptions.
            </Text>
          ) : (
            subscriptions.map((sub) => (
              <View key={sub.id} style={[styles.subRow, { borderBottomColor: theme.backgroundSelected }]}>
                <View>
                  <Text style={[styles.subType, { color: theme.text }]}>
                    {sub.item_type.charAt(0).toUpperCase() + sub.item_type.slice(1)}
                  </Text>
                  {sub.expires_at ? (
                    <Text style={[styles.subExpiry, { color: theme.textSecondary }]}>
                      Expires: {new Date(sub.expires_at).toLocaleDateString()}
                    </Text>
                  ) : null}
                </View>
                <Badge label="Active" variant="success" />
              </View>
            ))
          )}
        </Card>

        {/* Account section */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Account</Text>
        <Card style={styles.accountCard}>
          <SettingsRow
            icon="notifications-outline"
            label="Notification Settings"
            onPress={() => { /* navigate to notifications settings */ }}
          />
          <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />
          <SettingsRow
            icon="card-outline"
            label="Payment History"
            onPress={() => { /* navigate to payments */ }}
          />
          <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />
          <SettingsRow
            icon="log-out-outline"
            label="Sign Out"
            onPress={handleSignOut}
            tint="#EF4444"
          />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: Spacing.three, paddingTop: 56, paddingBottom: 48 },

  avatarSection: { alignItems: 'center', marginBottom: Spacing.two },
  cameraOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadingText: { marginTop: 6, fontSize: 13 },

  email: { textAlign: 'center', fontSize: 14, marginBottom: Spacing.three },

  form: { gap: Spacing.three, marginBottom: Spacing.four },
  fieldGroup: {},
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 15,
  },
  bioInput: { minHeight: 80, textAlignVertical: 'top', paddingTop: Spacing.two },
  saveBtn: {},

  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: Spacing.two },

  subsCard: { padding: 0, overflow: 'hidden', marginBottom: Spacing.three },
  subRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.three,
    borderBottomWidth: 1,
  },
  subType: { fontSize: 14, fontWeight: '600' },
  subExpiry: { fontSize: 12, marginTop: 2 },
  emptyText: { padding: Spacing.three, textAlign: 'center', fontSize: 14 },

  accountCard: { padding: 0, overflow: 'hidden', marginBottom: Spacing.three },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    gap: Spacing.two,
  },
  settingsIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  settingsLabel: { flex: 1, fontSize: 15, fontWeight: '500' },
  divider: { height: 1, marginHorizontal: Spacing.three },
});
