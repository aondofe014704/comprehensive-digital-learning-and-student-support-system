import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAuth } from '@/context/AuthContext';
import { getExams } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { Button, LoadingSpinner } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Exam } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type Difficulty = 'easy' | 'medium' | 'hard';
type CorrectOption = 'a' | 'b' | 'c' | 'd';

const SUBJECTS = [
  'Mathematics', 'English', 'Physics', 'Chemistry', 'Biology',
  'History', 'Geography', 'Economics', 'Government', 'Literature',
  'Computer Science', 'Further Mathematics', 'Civic Education', 'Other',
];

const DIFFICULTIES: { label: string; value: Difficulty; color: string }[] = [
  { label: 'Easy', value: 'easy', color: '#059669' },
  { label: 'Medium', value: 'medium', color: '#D97706' },
  { label: 'Hard', value: 'hard', color: '#DC2626' },
];

const OPTIONS: { label: string; value: CorrectOption }[] = [
  { label: 'A', value: 'a' },
  { label: 'B', value: 'b' },
  { label: 'C', value: 'c' },
  { label: 'D', value: 'd' },
];

export default function UploadQuestionScreen() {
  const theme = useTheme();
  const { user } = useAuth();

  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [examsLoading, setExamsLoading] = useState(true);

  const [questionText, setQuestionText] = useState('');
  const [subject, setSubject] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [examLabel, setExamLabel] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [optionD, setOptionD] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState<CorrectOption | null>(null);
  const [explanation, setExplanation] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchExams = useCallback(async () => {
    if (!user) return;
    try {
      const data = await getExams({ teacher_id: user.id });
      setExams(data);
      if (data.length > 0) setSelectedExamId(data[0].id);
    } catch {
      Alert.alert('Error', 'Failed to load your exams.');
    } finally {
      setExamsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  const resetForm = () => {
    setQuestionText('');
    setSubject('');
    setDifficulty('medium');
    setExamLabel('');
    setOptionA('');
    setOptionB('');
    setOptionC('');
    setOptionD('');
    setCorrectAnswer(null);
    setExplanation('');
    if (exams.length > 0) setSelectedExamId(exams[0].id);
  };

  const handleSave = async () => {
    if (!user) return;
    if (!questionText.trim()) { Alert.alert('Validation', 'Please enter the question text.'); return; }
    if (!optionA.trim() || !optionB.trim() || !optionC.trim() || !optionD.trim()) {
      Alert.alert('Validation', 'Please fill in all four options.'); return;
    }
    if (!correctAnswer) { Alert.alert('Validation', 'Please select the correct answer.'); return; }
    if (!selectedExamId) { Alert.alert('Validation', 'Please select an exam to attach this question to.'); return; }

    setSaving(true);
    try {
      const { error } = await supabase.from('questions').insert({
        exam_id: selectedExamId,
        question_text: questionText.trim(),
        option_a: optionA.trim(),
        option_b: optionB.trim(),
        option_c: optionC.trim(),
        option_d: optionD.trim(),
        correct_option: correctAnswer,
        explanation: explanation.trim() || null,
        difficulty,
      });
      if (error) throw error;
      Alert.alert('Success', 'Question saved!');
      resetForm();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save question.';
      Alert.alert('Error', msg);
    } finally {
      setSaving(false);
    }
  };

  if (examsLoading) return <LoadingSpinner message="Loading exams…" />;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.screenTitle, { color: theme.text }]}>Upload Question</Text>

      {/* Exam Picker */}
      <Text style={[styles.label, { color: theme.text }]}>Select Exam *</Text>
      {exams.length === 0 ? (
        <View style={[styles.infoBox, { backgroundColor: theme.backgroundElement }]}>
          <Text style={[styles.infoText, { color: theme.textSecondary }]}>
            No exams found. Create an exam first before adding questions.
          </Text>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {exams.map((exam) => {
            const selected = exam.id === selectedExamId;
            return (
              <Pressable
                key={exam.id}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={() => setSelectedExamId(exam.id)}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {exam.title}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {/* Question Text */}
      <Text style={[styles.label, { color: theme.text }]}>Question *</Text>
      <TextInput
        style={[styles.input, styles.textArea, { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.backgroundSelected }]}
        value={questionText}
        onChangeText={setQuestionText}
        placeholder="Enter the question…"
        placeholderTextColor={theme.textSecondary}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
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

      {/* Difficulty */}
      <Text style={[styles.label, { color: theme.text }]}>Difficulty *</Text>
      <View style={styles.chipRow}>
        {DIFFICULTIES.map(({ label, value, color }) => {
          const selected = value === difficulty;
          return (
            <Pressable
              key={value}
              style={[styles.chip, selected && { backgroundColor: color, borderColor: color }]}
              onPress={() => setDifficulty(value)}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Exam Topic Label */}
      <Text style={[styles.label, { color: theme.text }]}>Topic / Label</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.backgroundSelected }]}
        value={examLabel}
        onChangeText={setExamLabel}
        placeholder="e.g. Algebra, Grammar, Ecology…"
        placeholderTextColor={theme.textSecondary}
      />

      {/* Options */}
      <Text style={[styles.label, { color: theme.text }]}>Options *</Text>
      {(['a', 'b', 'c', 'd'] as CorrectOption[]).map((opt) => {
        const values = { a: optionA, b: optionB, c: optionC, d: optionD };
        const setters = { a: setOptionA, b: setOptionB, c: setOptionC, d: setOptionD };
        return (
          <View key={opt} style={styles.optionRow}>
            <View style={[styles.optionLabel, { backgroundColor: theme.backgroundElement }]}>
              <Text style={[styles.optionLabelText, { color: theme.text }]}>
                {opt.toUpperCase()}
              </Text>
            </View>
            <TextInput
              style={[styles.optionInput, { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.backgroundSelected }]}
              value={values[opt]}
              onChangeText={setters[opt]}
              placeholder={`Option ${opt.toUpperCase()}`}
              placeholderTextColor={theme.textSecondary}
            />
          </View>
        );
      })}

      {/* Correct Answer */}
      <Text style={[styles.label, { color: theme.text }]}>Correct Answer *</Text>
      <View style={styles.chipRow}>
        {OPTIONS.map(({ label, value }) => {
          const selected = value === correctAnswer;
          return (
            <Pressable
              key={value}
              style={[styles.chip, styles.answerChip, selected && styles.chipSelected]}
              onPress={() => setCorrectAnswer(value)}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Explanation */}
      <Text style={[styles.label, { color: theme.text }]}>Explanation (optional)</Text>
      <TextInput
        style={[styles.input, styles.textArea, { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.backgroundSelected }]}
        value={explanation}
        onChangeText={setExplanation}
        placeholder="Explain why the correct answer is right…"
        placeholderTextColor={theme.textSecondary}
        multiline
        numberOfLines={3}
        textAlignVertical="top"
      />

      <Button
        title="Save Question"
        onPress={handleSave}
        loading={saving}
        disabled={exams.length === 0}
        style={styles.saveBtn}
      />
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
  },
  chipSelected: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  chipText: { fontSize: 13, color: '#6B7280' },
  chipTextSelected: { color: '#fff', fontWeight: '600' },

  answerChip: { minWidth: 48, alignItems: 'center' },

  optionRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, marginBottom: Spacing.one },
  optionLabel: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLabelText: { fontWeight: '700', fontSize: 14 },
  optionInput: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    fontSize: 14,
  },

  saveBtn: { marginTop: Spacing.three },
  infoBox: { borderRadius: 8, padding: Spacing.two, marginBottom: Spacing.two },
  infoText: { fontSize: 13, lineHeight: 18 },
});
