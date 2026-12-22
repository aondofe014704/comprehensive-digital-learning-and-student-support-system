import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';

import { useAuth } from '@/context/AuthContext';
import { getCourses } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { Button, LoadingSpinner } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Course } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type ContentType = 'video' | 'audio' | 'pdf';

const SUBJECTS = [
  'Mathematics', 'English', 'Physics', 'Chemistry', 'Biology',
  'History', 'Geography', 'Economics', 'Government', 'Literature',
  'Computer Science', 'Further Mathematics', 'Civic Education', 'Other',
];

const CONTENT_TYPES: { label: string; value: ContentType }[] = [
  { label: 'Video', value: 'video' },
  { label: 'Audio', value: 'audio' },
  { label: 'PDF', value: 'pdf' },
];

export default function UploadLessonScreen() {
  const theme = useTheme();
  const { user } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [coursesLoading, setCoursesLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [contentType, setContentType] = useState<ContentType>('video');
  const [durationSeconds, setDurationSeconds] = useState('');
  const [isPremium, setIsPremium] = useState(false);
  const [price, setPrice] = useState('');

  const [pickedFile, setPickedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [uploading, setUploading] = useState(false);

  const fetchCourses = useCallback(async () => {
    if (!user) return;
    try {
      const data = await getCourses({ teacher_id: user.id });
      setCourses(data);
      if (data.length > 0) setSelectedCourseId(data[0].id);
    } catch {
      Alert.alert('Error', 'Failed to load your courses.');
    } finally {
      setCoursesLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const pickFile = async () => {
    const mimeType =
      contentType === 'video'
        ? 'video/*'
        : contentType === 'audio'
        ? 'audio/*'
        : 'application/pdf';
    const result = await DocumentPicker.getDocumentAsync({ type: mimeType });
    if (!result.canceled && result.assets.length > 0) {
      setPickedFile(result.assets[0]);
    }
  };

  const resetForm = () => {
    setTitle('');
    setSubject('');
    setDescription('');
    setContentType('video');
    setDurationSeconds('');
    setIsPremium(false);
    setPrice('');
    setPickedFile(null);
    if (courses.length > 0) setSelectedCourseId(courses[0].id);
  };

  const handleUpload = async () => {
    if (!user) return;
    if (!title.trim()) { Alert.alert('Validation', 'Please enter a lesson title.'); return; }
    if (!selectedCourseId) { Alert.alert('Validation', 'Please select a course.'); return; }
    if (!pickedFile) { Alert.alert('Validation', 'Please pick a file to upload.'); return; }

    setUploading(true);
    try {
      // Upload file to Supabase storage
      const path = `${user.id}/${Date.now()}-${pickedFile.name}`;
      const response = await fetch(pickedFile.uri);
      const blob = await response.blob();

      const { error: uploadError } = await supabase.storage
        .from('lessons')
        .upload(path, blob, { contentType: pickedFile.mimeType ?? 'application/octet-stream' });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('lessons').getPublicUrl(path);
      const publicUrl = urlData.publicUrl;

      // Insert lesson record
      const { error: insertError } = await supabase.from('lessons').insert({
        course_id: selectedCourseId,
        title: title.trim(),
        description: description.trim() || null,
        lesson_type: contentType,
        file_url: publicUrl,
        duration_seconds: durationSeconds ? parseInt(durationSeconds, 10) || null : null,
        order_index: 0,
        is_premium: isPremium,
      });

      if (insertError) throw insertError;

      Alert.alert('Success', 'Lesson uploaded!');
      resetForm();
      router.push('/(teacher)/my-content' as never);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      Alert.alert('Error', msg);
    } finally {
      setUploading(false);
    }
  };

  if (coursesLoading) return <LoadingSpinner message="Loading courses…" />;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.screenTitle, { color: theme.text }]}>Upload Lesson</Text>

      {/* Course Picker */}
      <Text style={[styles.label, { color: theme.text }]}>Select Course *</Text>
      {courses.length === 0 ? (
        <View style={[styles.infoBox, { backgroundColor: theme.backgroundElement }]}>
          <Text style={[styles.infoText, { color: theme.textSecondary }]}>
            No courses found. Create a course first in the Admin panel or contact admin.
          </Text>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {courses.map((c) => {
            const selected = c.id === selectedCourseId;
            return (
              <Pressable
                key={c.id}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={() => setSelectedCourseId(c.id)}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {c.title}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {/* Title */}
      <Text style={[styles.label, { color: theme.text }]}>Lesson Title *</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.backgroundSelected }]}
        value={title}
        onChangeText={setTitle}
        placeholder="e.g. Introduction to Algebra"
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
        placeholder="Brief description of the lesson…"
        placeholderTextColor={theme.textSecondary}
        multiline
        numberOfLines={3}
        textAlignVertical="top"
      />

      {/* Content Type */}
      <Text style={[styles.label, { color: theme.text }]}>Content Type *</Text>
      <View style={styles.chipRow}>
        {CONTENT_TYPES.map(({ label, value }) => {
          const selected = value === contentType;
          return (
            <Pressable
              key={value}
              style={[styles.chip, selected && styles.chipSelected]}
              onPress={() => setContentType(value)}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Duration */}
      <Text style={[styles.label, { color: theme.text }]}>Duration (seconds)</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.backgroundSelected }]}
        value={durationSeconds}
        onChangeText={setDurationSeconds}
        placeholder="e.g. 3600"
        placeholderTextColor={theme.textSecondary}
        keyboardType="numeric"
      />

      {/* Premium */}
      <View style={styles.switchRow}>
        <Text style={[styles.label, { color: theme.text, marginBottom: 0 }]}>Premium Content</Text>
        <Switch
          value={isPremium}
          onValueChange={setIsPremium}
          trackColor={{ false: '#D1D5DB', true: PRIMARY }}
          thumbColor="#fff"
        />
      </View>

      {isPremium && (
        <>
          <Text style={[styles.label, { color: theme.text }]}>Price (NGN)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.backgroundSelected }]}
            value={price}
            onChangeText={setPrice}
            placeholder="e.g. 2000"
            placeholderTextColor={theme.textSecondary}
            keyboardType="numeric"
          />
        </>
      )}

      {/* File Picker */}
      <Text style={[styles.label, { color: theme.text }]}>File *</Text>
      <Pressable
        style={[styles.filePicker, { borderColor: PRIMARY, backgroundColor: theme.backgroundElement }]}
        onPress={pickFile}
      >
        <Ionicons name="document-attach-outline" size={22} color={PRIMARY} />
        <Text style={[styles.filePickerText, { color: pickedFile ? theme.text : theme.textSecondary }]}>
          {pickedFile ? pickedFile.name : `Pick a ${contentType} file…`}
        </Text>
      </Pressable>

      {/* Upload Button */}
      {uploading ? (
        <View style={styles.uploadingRow}>
          <ActivityIndicator color={PRIMARY} />
          <Text style={[styles.uploadingText, { color: theme.textSecondary }]}>Uploading…</Text>
        </View>
      ) : (
        <Button
          title="Upload Lesson"
          onPress={handleUpload}
          disabled={courses.length === 0}
          style={styles.uploadBtn}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: Spacing.three, paddingTop: 56, paddingBottom: 40 },

  screenTitle: { fontSize: 22, fontWeight: '700', marginBottom: Spacing.three },

  label: { fontSize: 14, fontWeight: '600', marginBottom: Spacing.one, marginTop: Spacing.two },

  input: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    fontSize: 15,
  },
  textArea: { minHeight: 80 },

  chipScroll: { marginBottom: Spacing.one },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one, marginBottom: Spacing.one },
  chip: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    marginRight: Spacing.one,
    marginBottom: Spacing.one,
    backgroundColor: 'transparent',
  },
  chipSelected: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  chipText: { fontSize: 13, color: '#6B7280' },
  chipTextSelected: { color: '#fff', fontWeight: '600' },

  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: Spacing.two,
  },

  filePicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: Spacing.three,
    marginTop: Spacing.one,
  },
  filePickerText: { flex: 1, fontSize: 14 },

  uploadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two, marginTop: Spacing.three },
  uploadingText: { fontSize: 14 },
  uploadBtn: { marginTop: Spacing.three },

  infoBox: { borderRadius: 8, padding: Spacing.two, marginBottom: Spacing.two },
  infoText: { fontSize: 13, lineHeight: 18 },
});
