import React, { ReactNode, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = TextInputProps & {
  label?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  isPassword?: boolean;
};

export function Input({
  label,
  error,
  leftIcon,
  rightIcon,
  isPassword = false,
  style,
  ...rest
}: Props) {
  const theme = useTheme();
  const [secure, setSecure] = useState(isPassword);

  const borderColor = error ? '#EF4444' : theme.backgroundSelected;

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
      ) : null}

      <View
        style={[
          styles.row,
          { borderColor, backgroundColor: theme.backgroundElement },
        ]}
      >
        {leftIcon ? <View style={styles.iconLeft}>{leftIcon}</View> : null}

        <TextInput
          style={[
            styles.input,
            { color: theme.text },
            leftIcon ? styles.inputWithLeft : undefined,
            (rightIcon || isPassword) ? styles.inputWithRight : undefined,
            style as ViewStyle,
          ]}
          placeholderTextColor={theme.textSecondary}
          secureTextEntry={secure}
          autoCapitalize={isPassword ? 'none' : rest.autoCapitalize}
          {...rest}
        />

        {isPassword ? (
          <Pressable
            onPress={() => setSecure((v) => !v)}
            style={styles.iconRight}
            accessibilityLabel={secure ? 'Show password' : 'Hide password'}
          >
            <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
              {secure ? 'Show' : 'Hide'}
            </Text>
          </Pressable>
        ) : rightIcon ? (
          <View style={styles.iconRight}>{rightIcon}</View>
        ) : null}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.two,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: Spacing.two,
    minHeight: 44,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: Spacing.two,
  },
  inputWithLeft: {
    marginLeft: Spacing.two,
  },
  inputWithRight: {
    marginRight: Spacing.two,
  },
  iconLeft: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconRight: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: Spacing.two,
  },
  error: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: Spacing.one,
  },
});
