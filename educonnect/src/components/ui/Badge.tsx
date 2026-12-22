import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Spacing } from '@/constants/theme';

export type BadgeVariant = 'premium' | 'free' | 'live' | 'success' | 'warning' | 'danger' | 'default';

type Props = {
  label: string;
  variant?: BadgeVariant;
};

const VARIANT_STYLES: Record<BadgeVariant, { bg: string; text: string }> = {
  premium: { bg: '#7C3AED', text: '#ffffff' },
  free: { bg: '#10B981', text: '#ffffff' },
  live: { bg: '#EF4444', text: '#ffffff' },
  success: { bg: '#059669', text: '#ffffff' },
  warning: { bg: '#F59E0B', text: '#ffffff' },
  danger: { bg: '#DC2626', text: '#ffffff' },
  default: { bg: '#6B7280', text: '#ffffff' },
};

export function Badge({ label, variant = 'default' }: Props) {
  const colors = VARIANT_STYLES[variant];

  const badgeStyle: ViewStyle = {
    backgroundColor: colors.bg,
    borderRadius: 99,
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  };

  return (
    <View style={badgeStyle}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
});
