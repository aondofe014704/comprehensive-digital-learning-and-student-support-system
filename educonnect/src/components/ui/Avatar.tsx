import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

export type AvatarSize = 'sm' | 'md' | 'lg';

type Props = {
  uri?: string | null;
  name?: string | null;
  size?: AvatarSize;
};

const SIZE_MAP: Record<AvatarSize, number> = {
  sm: 32,
  md: 44,
  lg: 72,
};

const FONT_MAP: Record<AvatarSize, number> = {
  sm: 13,
  md: 17,
  lg: 26,
};

const COLORS = [
  '#4F46E5', '#7C3AED', '#059669', '#D97706',
  '#DC2626', '#0891B2', '#BE185D', '#65A30D',
];

function colorFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % COLORS.length;
  }
  return COLORS[Math.abs(hash) % COLORS.length];
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export function Avatar({ uri, name, size = 'md' }: Props) {
  const dimension = SIZE_MAP[size];
  const fontSize = FONT_MAP[size];

  const containerStyle = {
    width: dimension,
    height: dimension,
    borderRadius: dimension / 2,
    backgroundColor: name ? colorFor(name) : '#6B7280',
    overflow: 'hidden' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };

  if (uri) {
    return (
      <View style={containerStyle}>
        <Image
          source={{ uri }}
          style={{ width: dimension, height: dimension }}
          resizeMode="cover"
        />
      </View>
    );
  }

  return (
    <View style={containerStyle}>
      <Text style={[styles.initials, { fontSize, color: '#ffffff' }]}>
        {name ? initials(name) : '?'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  initials: {
    fontWeight: '600',
  },
});
