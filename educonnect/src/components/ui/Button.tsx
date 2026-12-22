import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
  TextStyle,
  StyleProp,
} from 'react-native';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

type Props = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

const PRIMARY_COLOR = '#4F46E5';
const SECONDARY_COLOR = '#6B7280';
const DANGER_COLOR = '#EF4444';

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
}: Props) {
  const theme = useTheme();

  const containerStyle = [
    styles.base,
    sizeStyles[size],
    variantContainer(variant, theme),
    (disabled || loading) && styles.disabled,
    style,
  ];

  const labelStyle = [
    styles.label,
    sizeLabelStyles[size],
    variantLabel(variant),
    textStyle,
  ];

  return (
    <Pressable
      style={({ pressed }) => [containerStyle, pressed && !disabled && !loading && styles.pressed]}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'outline' ? PRIMARY_COLOR : '#ffffff'}
        />
      ) : (
        <Text style={labelStyle}>{title}</Text>
      )}
    </Pressable>
  );
}

type AnyTheme = { text: string; background: string; backgroundElement: string; backgroundSelected: string; textSecondary: string };

function variantContainer(variant: ButtonVariant, _theme: AnyTheme): ViewStyle {
  switch (variant) {
    case 'primary':
      return { backgroundColor: PRIMARY_COLOR };
    case 'secondary':
      return { backgroundColor: SECONDARY_COLOR };
    case 'outline':
      return { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: PRIMARY_COLOR };
    case 'danger':
      return { backgroundColor: DANGER_COLOR };
  }
}

function variantLabel(variant: ButtonVariant): TextStyle {
  if (variant === 'outline') return { color: PRIMARY_COLOR };
  return { color: '#ffffff' };
}

const sizeStyles: Record<ButtonSize, ViewStyle> = {
  sm: { paddingVertical: Spacing.one, paddingHorizontal: Spacing.two, borderRadius: 6 },
  md: { paddingVertical: Spacing.two, paddingHorizontal: Spacing.three, borderRadius: 8 },
  lg: { paddingVertical: Spacing.three, paddingHorizontal: Spacing.four, borderRadius: 10 },
};

const sizeLabelStyles: Record<ButtonSize, TextStyle> = {
  sm: { fontSize: 13 },
  md: { fontSize: 15 },
  lg: { fontSize: 17 },
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.75,
  },
});
