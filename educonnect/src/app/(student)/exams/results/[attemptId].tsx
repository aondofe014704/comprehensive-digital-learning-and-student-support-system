import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { LoadingSpinner } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '@/lib/supabase';
import type { AttemptAnswer, ExamAttempt, Question } from '@/lib/database.types';

const PRIMARY = '#4F46E5';
const GREEN = '#059669';
const RED = '#DC2626';
const AMBER = '#F59E0B';

type EnrichedAnswer = AttemptAnswer & {
  question: Question;
};

type ResultData = {
  attempt: ExamAttempt;
  enrichedAnswers: EnrichedAnswer[];
  examTitle: string;
  examId: string;
};

export default function ExamResultsScreen() {
  const { attemptId } = useLocalSearchParams<{ attemptId: string }>();
  const theme = useTheme();

  const [data, setData] = useState<ResultData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadResults = useCallback(async () => {
    if (!attemptId) return;
    try {
      // Fetch attempt
      const { data: attempt, error: aErr } = await supabase
        .from('exam_attempts')
        .select('*')
        .eq('id', attemptId)
        .single();
      if (aErr) throw aErr;

      // Fetch attempt answers
      const { data: answers, error: ansErr } = await supabase
        .from('attempt_answers')
        .select('*')
        .eq('attempt_id', attemptId);
      if (ansErr) throw ansErr;

      // Fetch questions for this exam
      const { data: questions, error: qErr } = await supabase
        .from('questions')
        .select('*')
        .eq('exam_id', attempt.exam_id);
      if (qErr) throw qErr;

      // Fetch exam title
      const { data: examRow, error: eErr } = await supabase
        .from('exams')
        .select('title, id')
        .eq('id', attempt.exam_id)
        .single();
      if (eErr) throw eErr;

      const questionMap = new Map<string, Question>(
        (questions ?? []).map((q: Question) => [q.id, q]),
      );

      const enriched: EnrichedAnswer[] = (answers ?? [])
        .map((a: AttemptAnswer) => {
          const q = questionMap.get(a.question_id);
          if (!q) return null;
          return { ...a, question: q };
        })
        .filter((x): x is EnrichedAnswer => x !== null);

      setData({
        attempt,
        enrichedAnswers: enriched,
        examTitle: examRow.title,
        examId: examRow.id,
      });
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to load results');
    } finally {
      setLoading(false);
    }
  }, [attemptId]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  if (loading) return <LoadingSpinner message="Loading results…" />;

  if (!data) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>Results not found.</Text>
        <Pressable style={styles.linkBtn} onPress={() => router.back()}>
          <Text style={{ color: PRIMARY }}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const { attempt, enrichedAnswers, examTitle, examId } = data;

  const totalQuestions = attempt.total_questions;
  const correctCount = enrichedAnswers.filter((a) => a.is_correct).length;
  const wrongCount = enrichedAnswers.filter((a) => !a.is_correct && a.selected_option !== null).length;
  const unansweredCount = enrichedAnswers.filter((a) => a.selected_option === null).length;
  const scorePercent =
    totalQuestions > 0 ? Math.round(((attempt.score ?? 0) / totalQuestions) * 100) : 0;
  const passed = attempt.passed ?? false;

  const getOptionText = (q: Question, opt: 'a' | 'b' | 'c' | 'd' | null): string => {
    if (!opt) return '—';
    const map: Record<'a' | 'b' | 'c' | 'd', string> = {
      a: q.option_a,
      b: q.option_b,
      c: q.option_c,
      d: q.option_d,
    };
    return map[opt];
  };

  const getOptionLabel = (opt: 'a' | 'b' | 'c' | 'd' | null): string =>
    opt ? opt.toUpperCase() : '—';

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.background }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
          Results
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Score card */}
        <View
          style={[
            styles.scoreCard,
            { backgroundColor: passed ? '#ECFDF5' : '#FEF2F2' },
          ]}
        >
          <Text style={[styles.examTitleText, { color: theme.text }]}>{examTitle}</Text>

          <Text style={[styles.scorePercent, { color: passed ? GREEN : RED }]}>
            {scorePercent}%
          </Text>

          <View
            style={[
              styles.passBadge,
              { backgroundColor: passed ? GREEN : RED },
            ]}
          >
            <Ionicons
              name={passed ? 'checkmark-circle' : 'close-circle'}
              size={16}
              color="#fff"
            />
            <Text style={styles.passBadgeText}>{passed ? 'PASSED' : 'FAILED'}</Text>
          </View>

          {/* Breakdown */}
          <View style={styles.breakdown}>
            <BreakdownItem
              icon="checkmark-circle"
              color={GREEN}
              label="Correct"
              value={correctCount}
            />
            <BreakdownItem
              icon="close-circle"
              color={RED}
              label="Wrong"
              value={wrongCount}
            />
            <BreakdownItem
              icon="remove-circle"
              color={AMBER}
              label="Skipped"
              value={unansweredCount}
            />
          </View>
        </View>

        {/* Action buttons */}
        <View style={styles.actionRow}>
          <Pressable
            style={[styles.actionBtn, { backgroundColor: PRIMARY }]}
            onPress={() => router.replace(`/(student)/exams/${examId}` as never)}
          >
            <Ionicons name="refresh" size={16} color="#fff" />
            <Text style={styles.actionBtnText}>Retake Exam</Text>
          </Pressable>
          <Pressable
            style={[styles.actionBtn, { backgroundColor: theme.backgroundElement }]}
            onPress={() => router.replace('/(student)/exams' as never)}
          >
            <Ionicons name="list" size={16} color={theme.text} />
            <Text style={[styles.actionBtnText, { color: theme.text }]}>Back to Exams</Text>
          </Pressable>
        </View>

        {/* Question review */}
        <Text style={[styles.reviewHeading, { color: theme.text }]}>Question Review</Text>

        {enrichedAnswers.map((item, index) => {
          const isCorrect = item.is_correct;
          const skipped = item.selected_option === null;

          const borderColor = isCorrect ? GREEN : skipped ? AMBER : RED;

          return (
            <View
              key={item.id}
              style={[
                styles.reviewCard,
                { backgroundColor: theme.backgroundElement, borderLeftColor: borderColor },
              ]}
            >
              <View style={styles.reviewTop}>
                <Text style={[styles.reviewNum, { color: theme.textSecondary }]}>
                  Q{index + 1}
                </Text>
                <Ionicons
                  name={isCorrect ? 'checkmark-circle' : skipped ? 'remove-circle' : 'close-circle'}
                  size={18}
                  color={borderColor}
                />
              </View>

              <Text style={[styles.reviewQuestion, { color: theme.text }]}>
                {item.question.question_text}
              </Text>

              <View style={styles.reviewAnswerRow}>
                <AnswerChip
                  label={`Your answer: ${getOptionLabel(item.selected_option)}`}
                  detail={getOptionText(item.question, item.selected_option)}
                  color={isCorrect ? GREEN : skipped ? AMBER : RED}
                />
              </View>

              {!isCorrect && (
                <View style={styles.reviewAnswerRow}>
                  <AnswerChip
                    label={`Correct: ${getOptionLabel(item.question.correct_option)}`}
                    detail={getOptionText(item.question, item.question.correct_option)}
                    color={GREEN}
                  />
                </View>
              )}

              {item.question.explanation ? (
                <View style={[styles.explanationBox, { backgroundColor: '#EEF2FF' }]}>
                  <Ionicons name="bulb-outline" size={14} color={PRIMARY} />
                  <Text style={[styles.explanationText, { color: PRIMARY }]}>
                    {item.question.explanation}
                  </Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

function BreakdownItem({
  icon,
  color,
  label,
  value,
}: {
  icon: string;
  color: string;
  label: string;
  value: number;
}) {
  return (
    <View style={styles.breakdownItem}>
      <Ionicons name={icon as never} size={20} color={color} />
      <Text style={[styles.breakdownValue, { color }]}>{value}</Text>
      <Text style={styles.breakdownLabel}>{label}</Text>
    </View>
  );
}

function AnswerChip({
  label,
  detail,
  color,
}: {
  label: string;
  detail: string;
  color: string;
}) {
  return (
    <View style={[styles.answerChip, { borderColor: color }]}>
      <Text style={[styles.answerChipLabel, { color }]}>{label}</Text>
      <Text style={styles.answerChipDetail}>{detail}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  linkBtn: { paddingVertical: Spacing.two },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 52,
    paddingBottom: Spacing.two,
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  backBtn: { padding: 4 },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '700' },

  scroll: { paddingHorizontal: Spacing.three, paddingBottom: 40, gap: Spacing.three },

  scoreCard: {
    borderRadius: 16,
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.two,
  },
  examTitleText: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  scorePercent: { fontSize: 56, fontWeight: '800', lineHeight: 64 },
  passBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
    borderRadius: 99,
  },
  passBadgeText: { color: '#fff', fontSize: 13, fontWeight: '700', letterSpacing: 0.5 },

  breakdown: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: Spacing.two,
  },
  breakdownItem: { alignItems: 'center', gap: 4 },
  breakdownValue: { fontSize: 20, fontWeight: '700' },
  breakdownLabel: { fontSize: 12, color: '#6B7280' },

  actionRow: { flexDirection: 'row', gap: Spacing.two },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.two,
    borderRadius: 10,
  },
  actionBtnText: { fontSize: 14, fontWeight: '600', color: '#fff' },

  reviewHeading: { fontSize: 17, fontWeight: '700', marginTop: Spacing.two },

  reviewCard: {
    borderRadius: 12,
    padding: Spacing.three,
    gap: Spacing.two,
    borderLeftWidth: 4,
  },
  reviewTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reviewNum: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase' },
  reviewQuestion: { fontSize: 14, fontWeight: '500', lineHeight: 21 },
  reviewAnswerRow: {},

  answerChip: {
    borderWidth: 1,
    borderRadius: 8,
    padding: Spacing.two,
    gap: 2,
  },
  answerChipLabel: { fontSize: 12, fontWeight: '700' },
  answerChipDetail: { fontSize: 13, color: '#374151' },

  explanationBox: {
    flexDirection: 'row',
    gap: 6,
    padding: Spacing.two,
    borderRadius: 8,
    alignItems: 'flex-start',
  },
  explanationText: { flex: 1, fontSize: 13, lineHeight: 18 },
});
