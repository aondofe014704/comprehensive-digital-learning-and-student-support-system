import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Button } from './Button';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSubscribe: () => void;
  contentTitle: string;
  price: string;
};

export function PaywallModal({ visible, onClose, onSubscribe, contentTitle, price }: Props) {
  const theme = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: theme.background }]}>
          <View style={styles.handle} />

          <Text style={styles.lockIcon}>🔒</Text>

          <Text style={[styles.heading, { color: theme.text }]}>Premium Content</Text>

          <Text style={[styles.contentTitle, { color: theme.textSecondary }]}>
            {contentTitle}
          </Text>

          <Text style={[styles.priceLabel, { color: theme.text }]}>
            Unlock for{' '}
            <Text style={styles.price}>{price}</Text>
          </Text>

          <Text style={[styles.description, { color: theme.textSecondary }]}>
            Get unlimited access to this content and more with a premium subscription.
          </Text>

          <Button
            title="Subscribe / Pay"
            onPress={onSubscribe}
            variant="primary"
            size="lg"
            style={styles.cta}
          />

          <Pressable onPress={onClose} style={styles.cancelWrapper}>
            <Text style={[styles.cancel, { color: theme.textSecondary }]}>Not now</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: Spacing.four,
    alignItems: 'center',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    marginBottom: Spacing.three,
  },
  lockIcon: {
    fontSize: 40,
    marginBottom: Spacing.two,
  },
  heading: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: Spacing.one,
  },
  contentTitle: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: Spacing.two,
  },
  priceLabel: {
    fontSize: 16,
    marginBottom: Spacing.two,
  },
  price: {
    color: '#4F46E5',
    fontWeight: '700',
  },
  description: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: Spacing.three,
  },
  cta: {
    width: '100%',
    marginBottom: Spacing.two,
  },
  cancelWrapper: {
    paddingVertical: Spacing.two,
  },
  cancel: {
    fontSize: 14,
  },
});
