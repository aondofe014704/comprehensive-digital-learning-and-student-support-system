import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';

// ⚠️ Replace with your actual OpenAI API key — never commit real keys to source control.
const OPENAI_API_KEY = 'YOUR_OPENAI_API_KEY';

const SYSTEM_PROMPT =
  'You are EduConnect AI, an educational assistant helping Nigerian students with their studies and using the EduConnect app.';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
};

function MessageBubble({ message }: { message: Message }) {
  const theme = useTheme();
  const isUser = message.role === 'user';

  return (
    <View style={[styles.bubbleRow, isUser ? styles.rowRight : styles.rowLeft]}>
      <View
        style={[
          styles.bubble,
          isUser
            ? styles.userBubble
            : [styles.aiBubble, { backgroundColor: theme.backgroundElement }],
        ]}
      >
        <Text style={[styles.bubbleText, { color: isUser ? '#ffffff' : theme.text }]}>
          {message.content}
        </Text>
        <Text style={[styles.timestamp, { color: isUser ? 'rgba(255,255,255,0.7)' : theme.textSecondary }]}>
          {message.timestamp.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    </View>
  );
}

function TypingIndicator() {
  const theme = useTheme();
  return (
    <View style={[styles.bubbleRow, styles.rowLeft]}>
      <View style={[styles.bubble, styles.aiBubble, { backgroundColor: theme.backgroundElement }]}>
        <Text style={[styles.bubbleText, { color: theme.textSecondary }]}>AI is typing…</Text>
      </View>
    </View>
  );
}

export default function AIAssistantScreen() {
  const theme = useTheme();
  const listRef = useRef<FlatList<Message>>(null);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'assistant',
      content: 'Hello! I\'m EduConnect AI. How can I help you with your studies today?',
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const appendMessage = useCallback((msg: Message) => {
    setMessages((prev) => [...prev, msg]);
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages, isTyping]);

  const sendMessage = useCallback(async () => {
    const text = inputText.trim();
    if (!text) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date(),
    };

    appendMessage(userMsg);
    setInputText('');
    setIsTyping(true);

    // Build conversation history for the API (excluding the welcome message)
    const history = [...messages, userMsg]
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => ({ role: m.role, content: m.content }));

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...history],
        }),
      });

      if (!response.ok) {
        throw new Error(`API error ${response.status}`);
      }

      const data = await response.json();
      const aiContent: string =
        data?.choices?.[0]?.message?.content ?? 'No response received.';

      appendMessage({
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: aiContent,
        timestamp: new Date(),
      });
    } catch {
      appendMessage({
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: 'Sorry, I could not reach the AI. Please try again.',
        timestamp: new Date(),
      });
    } finally {
      setIsTyping(false);
    }
  }, [inputText, messages, appendMessage]);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={80}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.backgroundElement, borderBottomColor: theme.backgroundSelected }]}>
        <Text style={styles.headerIcon}>🤖</Text>
        <View>
          <Text style={[styles.headerTitle, { color: theme.text }]}>EduConnect AI</Text>
          <Text style={[styles.headerSub, { color: theme.textSecondary }]}>Your study assistant</Text>
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <MessageBubble message={item} />}
        ListFooterComponent={isTyping ? TypingIndicator : undefined}
        showsVerticalScrollIndicator={false}
      />

      {/* Input bar */}
      <View
        style={[
          styles.inputBar,
          {
            backgroundColor: theme.backgroundElement,
            borderTopColor: theme.backgroundSelected,
          },
        ]}
      >
        <TextInput
          style={[styles.input, { color: theme.text, backgroundColor: theme.background }]}
          placeholder="Ask anything…"
          placeholderTextColor={theme.textSecondary}
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={1000}
          returnKeyType="default"
        />
        <Pressable
          style={[styles.sendBtn, { opacity: inputText.trim() ? 1 : 0.4 }]}
          onPress={sendMessage}
          disabled={!inputText.trim() || isTyping}
          accessibilityLabel="Send message"
        >
          {isTyping ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text style={styles.sendIcon}>➤</Text>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 52,
    paddingBottom: 12,
    paddingHorizontal: Spacing.three,
    borderBottomWidth: 1,
    gap: Spacing.two,
  },
  headerIcon: { fontSize: 28 },
  headerTitle: { fontSize: 16, fontWeight: '700' },
  headerSub: { fontSize: 12 },
  list: { padding: Spacing.three, paddingBottom: Spacing.three },
  bubbleRow: { marginBottom: Spacing.two, flexDirection: 'row' },
  rowRight: { justifyContent: 'flex-end' },
  rowLeft: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '80%', borderRadius: 16, padding: Spacing.two },
  userBubble: { backgroundColor: '#4F46E5', borderBottomRightRadius: 4 },
  aiBubble: { borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  timestamp: { fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: Spacing.two,
    borderTopWidth: 1,
    gap: Spacing.one,
  },
  input: {
    flex: 1,
    fontSize: 14,
    maxHeight: 100,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendIcon: { color: '#fff', fontSize: 16 },
});
