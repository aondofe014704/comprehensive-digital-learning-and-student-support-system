import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  message?: string;
  size?: 'small' | 'large';
};

export function LoadingSpinner({ message, size = 'large' }: Props) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <ActivityIndicator size={size} color="#4F46E5" />
      {message ? (
        <Text style={[styles.message, { color: theme.textSecondary }]}>{message}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  message: {
    marginTop: Spacing.two,
    fontSize: 14,
    textAlign: 'center',
  },
});
