import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAuth } from '@/context/AuthContext';
import { createLiveClass } from '@/lib/api';
import { Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const PRIMARY = '#4F46E5';

const SUBJECTS = [
  'Mathematics', 'English', 'Physics', 'Chemistry', 'Biology',
  'History', 'Geography', 'Economics', 'Government', 'Literature',
  'Computer Science', 'Further Mathematics', 'Civic Education', 'Other',
];

export default function ScheduleClassScreen() {
  const theme = useTheme();
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setTitle('');
    setSubject('');
    setDescription('');
    setScheduledAt('');
    setDurationMinutes('');
  };

  const handleSchedule = async () => {
    if (!user) return;

    if (!title.trim()) { Alert.alert('Validation', 'Please enter a class title.'); return; }
    if (!scheduledAt.trim()) { Alert.alert('Validation', 'Please enter the scheduled date and time.'); return; }

    // Basic format check for YYYY-MM-DD HH:MM
    const dtPattern = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
    if (!dtPattern.test(scheduledAt.trim())) {
      Alert.alert('Validation', 'Date/time must be in format: YYYY-MM-DD HH:MM');
      return;
    }

    // Convert "YYYY-MM-DD HH:MM" to ISO string
    const isoString = new Date(scheduledAt.replace(' ', 'T') + ':00').toISOString();
    if (isNaN(new Date(isoString).getTime())) {
      Alert.alert('Validation', 'Invalid date/time. Please check your input.');
      return;
    }

    setSaving(true);
    try {
      const roomId = Math.random().toString(36).substr(2, 9);
      const jitsiUrl = `https://meet.jit.si/educonnect-${roomId}`;

      await createLiveClass({
        title: title.trim(),
        subject: subject || null,
        description: description.trim() || null,
        teacher_id: user.id,
        scheduled_at: isoString,
        duration_minutes: parseInt(durationMinutes, 10) || 60,
        jitsi_room_url: jitsiUrl,
        status: 'scheduled',
      });

      Alert.alert(
        'Class Scheduled!',
        `Your Jitsi room:\n${jitsiUrl}`,
        [
          {
            text: 'Share Link',
            onPress: () => {
              Share.share({ message: `Join my EduConnect live class: ${jitsiUrl}` }).catch(() => {});
            },
          },
          { text: 'OK', style: 'cancel' },
        ]
      );
      resetForm();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to schedule class.';
      Alert.alert('Error', msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.screenTitle, { color: theme.text }]}>Schedule Live Class</Text>

      {/* Title */}
      <Text style={[styles.label, { color: theme.text }]}>Class Title *</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.backgroundSelected }]}
        value={title}
        onChangeText={setTitle}
        placeholder="e.g. Advanced Calculus Q&A"
        placeholderTextColor={theme.textSecondary}
      />

      {/* Subject */}
      <Text style={[styles.label, { color: theme.text }]}>Subject</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
        {SUBJECTS.map((s) => {
          const selected = s === subject;
          return (
            <Pressable
              key={s}
              style={[styles.chip, selected && styles.chipSelected]}
              onPress={() => setSubject(selected ? '' : s)}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{s}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Description */}
      <Text style={[styles.label, { color: theme.text }]}>Description</Text>
      <TextInput
        style={[styles.input, styles.textArea, { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.backgroundSelected }]}
        value={description}
        onChangeText={setDescription}
        placeholder="What will be covered in this session…"
        placeholderTextColor={theme.textSecondary}
        multiline
        numberOfLines={3}
        textAlignVertical="top"
      />

      {/* Scheduled At */}
      <Text style={[styles.label, { color: theme.text }]}>Scheduled Date &amp; Time *</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.backgroundSelected }]}
        value={scheduledAt}
        onChangeText={setScheduledAt}
        placeholder="YYYY-MM-DD HH:MM"
        placeholderTextColor={theme.textSecondary}
        keyboardType="default"
        autoCapitalize="none"
      />
      <Text style={[styles.hint, { color: theme.textSecondary }]}>Format: 2025-12-31 09:00</Text>

      {/* Duration */}
      <Text style={[styles.label, { color: theme.text }]}>Duration (minutes)</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.backgroundSelected }]}
        value={durationMinutes}
        onChangeText={setDurationMinutes}
        placeholder="e.g. 60"
        placeholderTextColor={theme.textSecondary}
        keyboardType="numeric"
      />

      {/* Info box */}
      <View style={[styles.infoBox, { backgroundColor: '#EDE9FE' }]}>
        <Text style={[styles.infoText, { color: '#5B21B6' }]}>
          A Jitsi Meet room link will be generated automatically when you schedule the class. Share
          it with your students.
        </Text>
      </View>

      <Button
        title="Schedule Class"
        onPress={handleSchedule}
        loading={saving}
        style={styles.scheduleBtn}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: Spacing.three, paddingTop: 56, paddingBottom: 40 },

  screenTitle: { fontSize: 22, fontWeight: '700', marginBottom: Spacing.three },
  label: { fontSize: 14, fontWeight: '600', marginBottom: Spacing.one, marginTop: Spacing.two },
  hint: { fontSize: 12, marginTop: 4 },

  input: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    fontSize: 15,
  },
  textArea: { minHeight: 80 },

  chipScroll: { marginBottom: Spacing.one },
  chip: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    marginRight: Spacing.one,
    marginBottom: Spacing.one,
  },
  chipSelected: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  chipText: { fontSize: 13, color: '#6B7280' },
  chipTextSelected: { color: '#fff', fontWeight: '600' },

  infoBox: { borderRadius: 8, padding: Spacing.two, marginTop: Spacing.three },
  infoText: { fontSize: 13, lineHeight: 18 },

  scheduleBtn: { marginTop: Spacing.three },
});
