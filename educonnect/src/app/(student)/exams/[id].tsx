import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/context/AuthContext';
import { LoadingSpinner } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import * as api from '@/lib/api';
import type { Exam, Question } from '@/lib/database.types';

const PRIMARY = '#4F46E5';
const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;
type OptionKey = 'a' | 'b' | 'c' | 'd';

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export default function ExamAttemptScreen() {
  const { id: examId } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { user } = useAuth();

  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [answers, setAnswers] = useState<Map<string, OptionKey | null>>(new Map());
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const submittedRef = useRef(false);

  // Block hardware back during exam
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      Alert.alert(
        'Leave Exam?',
        'Going back will abandon your attempt. Are you sure?',
        [
          { text: 'Stay', style: 'cancel' },
          { text: 'Leave', style: 'destructive', onPress: () => router.back() },
        ],
      );
      return true; // consume the event
    });
    return () => sub.remove();
  }, []);

  const handleSubmit = useCallback(
    async (auto = false) => {
      if (submittedRef.current || !exam || !user) return;
      submittedRef.current = true;

      if (timerRef.current) clearInterval(timerRef.current);

      const proceed = async () => {
        try {
          setSubmitting(true);
          const answerPayload = questions.map((q) => ({
            question_id: q.id,
            selected_option: answers.get(q.id) ?? null,
          }));
          const { attempt } = await api.submitAttempt({
            exam_id: exam.id,
            student_id: user.id,
            answers: answerPayload,
            total_questions: questions.length,
          });
          router.replace(`/(student)/exams/results/${attempt.id}` as never);
        } catch (err) {
          submittedRef.current = false;
          setSubmitting(false);
          Alert.alert('Error', err instanceof Error ? err.message : 'Submission failed');
        }
      };

      if (auto) {
        Alert.alert('Time Up!', 'Your time is up. The exam will be submitted now.', [
          { text: 'OK', onPress: proceed },
        ]);
      } else {
        proceed();
      }
    },
    [exam, user, questions, answers],
  );

  // Load exam data
  useEffect(() => {
    if (!examId) return;
    (async () => {
      try {
        const [examData, questionData] = await Promise.all([
          api.getExam(examId),
          api.getQuestions(examId),
        ]);
        setExam(examData);
        const shuffled = shuffleArray(questionData);
        setQuestions(shuffled);
        if (examData) {
          setTimeLeft(examData.duration_minutes * 60);
        }
      } catch (err) {
        Alert.alert('Error', err instanceof Error ? err.message : 'Failed to load exam');
      } finally {
        setLoading(false);
      }
    })();
  }, [examId]);

  // Countdown timer
  useEffect(() => {
    if (timeLeft <= 0 || loading) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          handleSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [loading, handleSubmit]); // timeLeft intentionally excluded — interval manages it

  const answeredCount = useMemo(
    () => Array.from(answers.values()).filter((v) => v !== null && v !== undefined).length,
    [answers],
  );

  const progress = questions.length > 0 ? answeredCount / questions.length : 0;

  const selectAnswer = (questionId: string, option: OptionKey) => {
    setAnswers((prev) => new Map(prev).set(questionId, option));
  };

  const confirmSubmit = () => {
    const unanswered = questions.length - answeredCount;
    const msg =
      unanswered > 0
        ? `You have ${unanswered} unanswered question${unanswered > 1 ? 's' : ''}. Submit anyway?`
        : 'Submit the exam now?';
    Alert.alert('Submit Exam', msg, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Submit', style: 'default', onPress: () => handleSubmit(false) },
    ]);
  };

  if (loading) return <LoadingSpinner message="Loading exam…" />;
  if (submitting) return <LoadingSpinner message="Submitting…" />;

  if (!exam || questions.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>Exam not available.</Text>
      </View>
    );
  }

  const timerColor = timeLeft < 60 ? '#EF4444' : timeLeft < 300 ? '#F59E0B' : theme.text;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Sticky header */}
      <View style={[styles.topBar, { backgroundColor: theme.background }]}>
        <View style={styles.topBarInner}>
          <Text style={[styles.examTitle, { color: theme.text }]} numberOfLines={1}>
            {exam.title}
          </Text>
          <View style={styles.timerBox}>
            <Ionicons name="time-outline" size={16} color={timerColor} />
            <Text style={[styles.timerText, { color: timerColor }]}>
              {formatTime(timeLeft)}
            </Text>
          </View>
        </View>

        {/* Progress bar */}
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { flex: progress, backgroundColor: PRIMARY }]} />
          <View style={{ flex: 1 - progress }} />
        </View>
        <Text style={[styles.progressLabel, { color: theme.textSecondary }]}>
          {answeredCount} / {questions.length} answered
        </Text>
      </View>

      {/* All questions scrollable */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.questionList}
      >
        {questions.map((question, index) => {
          const selected = answers.get(question.id);
          const options: { key: OptionKey; text: string }[] = [
            { key: 'a', text: question.option_a },
            { key: 'b', text: question.option_b },
            { key: 'c', text: question.option_c },
            { key: 'd', text: question.option_d },
          ];

          return (
            <View
              key={question.id}
              style={[styles.questionCard, { backgroundColor: theme.backgroundElement }]}
            >
              <Text style={[styles.questionNumber, { color: theme.textSecondary }]}>
                Question {index + 1}
              </Text>
              <Text style={[styles.questionText, { color: theme.text }]}>
                {question.question_text}
              </Text>

              {options.map((opt, i) => {
                const isSelected = selected === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    style={[
                      styles.optionRow,
                      {
                        borderColor: isSelected ? PRIMARY : theme.backgroundElement,
                        backgroundColor: isSelected ? '#EEF2FF' : theme.background,
                      },
                    ]}
                    onPress={() => selectAnswer(question.id, opt.key)}
                  >
                    <View
                      style={[
                        styles.optionBadge,
                        { backgroundColor: isSelected ? PRIMARY : theme.backgroundElement },
                      ]}
                    >
                      <Text style={[styles.optionLetter, { color: isSelected ? '#fff' : theme.text }]}>
                        {OPTION_LABELS[i]}
                      </Text>
                    </View>
                    <Text style={[styles.optionText, { color: theme.text }]}>{opt.text}</Text>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={18} color={PRIMARY} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          );
        })}

        {/* Submit button */}
        <Pressable
          style={[styles.submitBtn, { backgroundColor: PRIMARY }]}
          onPress={confirmSubmit}
        >
          <Text style={styles.submitBtnText}>Submit Exam</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  topBar: {
    paddingTop: 52,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  topBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.two,
  },
  examTitle: { fontSize: 16, fontWeight: '600', flex: 1, marginRight: Spacing.two },
  timerBox: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  timerText: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },

  progressTrack: {
    flexDirection: 'row',
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: { borderRadius: 3 },
  progressLabel: { fontSize: 12, textAlign: 'right' },

  questionList: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: 48,
    gap: Spacing.three,
  },

  questionCard: {
    borderRadius: 12,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  questionNumber: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  questionText: { fontSize: 15, fontWeight: '500', lineHeight: 22 },

  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: 8,
    borderWidth: 1.5,
  },
  optionBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLetter: { fontSize: 13, fontWeight: '700' },
  optionText: { flex: 1, fontSize: 14, lineHeight: 20 },

  submitBtn: {
    marginTop: Spacing.two,
    padding: Spacing.three,
    borderRadius: 10,
    alignItems: 'center',
  },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
