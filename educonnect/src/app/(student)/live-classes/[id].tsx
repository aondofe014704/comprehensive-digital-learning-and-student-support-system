import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { WebView } from 'react-native-webview';

import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { Button, LoadingSpinner } from '@/components/ui';
import * as api from '@/lib/api';
import { supabase } from '@/lib/supabase';
import type { LiveClass, LiveClassQuestion } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-NG', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function LiveClassDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { user } = useAuth();

  const [liveClass, setLiveClass] = useState<LiveClass | null>(null);
  const [loading, setLoading] = useState(true);
  const [showWebView, setShowWebView] = useState(false);

  const [questions, setQuestions] = useState<LiveClassQuestion[]>([]);
  const [questionText, setQuestionText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      const [classData, questionsData] = await Promise.all([
        api.getLiveClass(id),
        api.getLiveClassQuestions(id),
      ]);
      setLiveClass(classData);
      setQuestions(questionsData);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Realtime subscription
  useEffect(() => {
    if (!id) return;

    const channel = supabase
      .channel(`class-qa-${id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'live_class_questions',
          filter: `class_id=eq.${id}`,
        },
        (payload) => {
          setQuestions((prev) => [...prev, payload.new as LiveClassQuestion]);
        },
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  const handleSubmitQuestion = async () => {
    if (!questionText.trim() || !user || !id) return;
    setSubmitting(true);
    try {
      await api.submitClassQuestion({
        class_id: id,
        student_id: user.id,
        question_text: questionText.trim(),
      });
      setQuestionText('');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to submit question');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading class…" />;

  if (!liveClass) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>Class not found.</Text>
      </View>
    );
  }

  if (showWebView) {
    return (
      <View style={{ flex: 1 }}>
        <Pressable
          style={[styles.exitBar, { backgroundColor: theme.backgroundElement }]}
          onPress={() => setShowWebView(false)}
        >
          <Text style={[styles.exitText, { color: PRIMARY }]}>← Exit Class</Text>
        </Pressable>
        <WebView
          source={{ uri: `https://meet.jit.si/educonnect-${liveClass.id}` }}
          style={{ flex: 1 }}
          allowsFullscreenVideo
          mediaPlaybackRequiresUserAction={false}
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={80}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Class details */}
        <Text style={[styles.title, { color: theme.text }]}>{liveClass.title}</Text>

        {liveClass.subject ? (
          <Text style={[styles.subject, { color: PRIMARY }]}>{liveClass.subject}</Text>
        ) : null}

        <View style={[styles.infoRow, { backgroundColor: theme.backgroundElement }]}>
          <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Scheduled</Text>
          <Text style={[styles.infoValue, { color: theme.text }]}>
            {formatDateTime(liveClass.scheduled_at)}
          </Text>
        </View>

        <View style={[styles.infoRow, { backgroundColor: theme.backgroundElement }]}>
          <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Duration</Text>
          <Text style={[styles.infoValue, { color: theme.text }]}>
            {liveClass.duration_minutes} minutes
          </Text>
        </View>

        <View style={[styles.infoRow, { backgroundColor: theme.backgroundElement }]}>
          <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Status</Text>
          <Text style={[styles.infoValue, { color: theme.text, textTransform: 'capitalize' }]}>
            {liveClass.status}
          </Text>
        </View>

        {liveClass.description ? (
          <Text style={[styles.description, { color: theme.textSecondary }]}>
            {liveClass.description}
          </Text>
        ) : null}

        {(liveClass.status === 'scheduled' || liveClass.status === 'live') && (
          <Button
            title={liveClass.status === 'live' ? '🔴 Join Live Class' : '📹 Join Live Class'}
            onPress={() => setShowWebView(true)}
            variant="primary"
            size="lg"
            style={styles.joinBtn}
          />
        )}

        {/* Q&A Section */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Q&A ({questions.length})
        </Text>

        {questions.length === 0 ? (
          <Text style={[styles.empty, { color: theme.textSecondary }]}>
            No questions yet. Be the first to ask!
          </Text>
        ) : (
          questions.map((q) => (
            <View
              key={q.id}
              style={[styles.questionCard, { backgroundColor: theme.backgroundElement }]}
            >
              <Text style={[styles.questionText, { color: theme.text }]}>{q.question_text}</Text>
              <Text style={[styles.questionMeta, { color: theme.textSecondary }]}>
                {new Date(q.created_at).toLocaleTimeString('en-NG', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
                {q.answered ? ' · ✅ Answered' : ''}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      {/* Ask question input */}
      <View style={[styles.inputBar, { backgroundColor: theme.backgroundElement, borderTopColor: theme.backgroundSelected }]}>
        <TextInput
          style={[styles.input, { color: theme.text }]}
          placeholder="Ask a question…"
          placeholderTextColor={theme.textSecondary}
          value={questionText}
          onChangeText={setQuestionText}
          multiline
          returnKeyType="send"
        />
        <Pressable
          style={[styles.sendBtn, { opacity: questionText.trim() ? 1 : 0.4 }]}
          onPress={handleSubmitQuestion}
          disabled={submitting || !questionText.trim()}
        >
          <Text style={styles.sendIcon}>{submitting ? '…' : '➤'}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: Spacing.three, paddingBottom: Spacing.six },
  title: { fontSize: 22, fontWeight: '700', marginBottom: Spacing.one },
  subject: { fontSize: 14, fontWeight: '600', marginBottom: Spacing.two },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: Spacing.two,
    borderRadius: 8,
    marginBottom: Spacing.one,
  },
  infoLabel: { fontSize: 13 },
  infoValue: { fontSize: 13, fontWeight: '600' },
  description: { fontSize: 14, lineHeight: 22, marginTop: Spacing.two, marginBottom: Spacing.two },
  joinBtn: { marginVertical: Spacing.three },
  sectionTitle: { fontSize: 17, fontWeight: '700', marginBottom: Spacing.two },
  empty: { fontSize: 14, fontStyle: 'italic', marginBottom: Spacing.two },
  questionCard: { borderRadius: 10, padding: Spacing.two, marginBottom: Spacing.one },
  questionText: { fontSize: 14, lineHeight: 20 },
  questionMeta: { fontSize: 11, marginTop: 4 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: Spacing.two,
    borderTopWidth: 1,
    gap: Spacing.one,
  },
  input: { flex: 1, fontSize: 14, maxHeight: 100, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 20 },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendIcon: { color: '#fff', fontSize: 16 },
  exitBar: { paddingTop: 48, paddingBottom: 12, paddingHorizontal: Spacing.three },
  exitText: { fontSize: 15, fontWeight: '600' },
});
