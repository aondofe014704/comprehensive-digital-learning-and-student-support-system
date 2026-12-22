import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';

import { useAuth } from '@/context/AuthContext';
import { usePayment } from '@/hooks/usePayment';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { Badge, Button, Card, EmptyState, LoadingSpinner } from '@/components/ui';
import * as api from '@/lib/api';
import type { Payment } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

type PaymentStatus = Payment['status'];

const STATUS_BADGE: Record<PaymentStatus, { label: string; variant: 'success' | 'warning' | 'danger' }> = {
  success: { label: 'Success', variant: 'success' },
  pending: { label: 'Pending', variant: 'warning' },
  failed: { label: 'Failed', variant: 'danger' },
};

function formatPrice(amount: number): string {
  return `₦${amount.toLocaleString()}`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function PaymentRow({ item }: { item: Payment }) {
  const theme = useTheme();
  const badge = STATUS_BADGE[item.status];

  return (
    <View
      style={[
        styles.paymentRow,
        { backgroundColor: theme.backgroundElement, borderBottomColor: theme.backgroundSelected },
      ]}
    >
      <View style={styles.paymentLeft}>
        <Text style={[styles.paymentType, { color: theme.text }]}>
          {item.item_type ?? 'Payment'}
        </Text>
        <Text style={[styles.paymentDate, { color: theme.textSecondary }]}>
          {formatDate(item.created_at)}
        </Text>
      </View>
      <View style={styles.paymentRight}>
        <Text style={[styles.paymentAmount, { color: theme.text }]}>
          {formatPrice(item.amount)}
        </Text>
        <Badge label={badge.label} variant={badge.variant} />
      </View>
    </View>
  );
}

function SubscriptionCard({
  onSubscribe,
  loading,
}: {
  onSubscribe: () => void;
  loading: boolean;
}) {
  const theme = useTheme();

  const benefits = [
    '✅ Access all premium courses',
    '✅ Unlimited exam attempts',
    '✅ AI Assistant (unlimited)',
    '✅ Priority support',
  ];

  return (
    <Card style={[styles.subCard, { borderColor: PRIMARY }]}>
      <View style={styles.subCardHeader}>
        <Text style={[styles.subTitle, { color: theme.text }]}>EduConnect Premium</Text>
        <Badge label="Recommended" variant="premium" />
      </View>
      <Text style={[styles.subPrice, { color: PRIMARY }]}>
        ₦2,999<Text style={[styles.subPricePer, { color: theme.textSecondary }]}>/month</Text>
      </Text>
      {benefits.map((b, i) => (
        <Text key={i} style={[styles.benefit, { color: theme.textSecondary }]}>
          {b}
        </Text>
      ))}
      <Button
        title="Subscribe Now"
        onPress={onSubscribe}
        variant="primary"
        size="lg"
        loading={loading}
        style={styles.subBtn}
      />
    </Card>
  );
}

export default function PaymentsScreen() {
  const theme = useTheme();
  const { user } = useAuth();
  const { initiatePayment, loading: paymentLoading } = usePayment();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasPremium, setHasPremium] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const [paymentsData, premiumAccess] = await Promise.all([
        api.getPayments(user.id),
        api.checkAccess(user.id, 'platform', 'premium'),
      ]);
      setPayments(paymentsData);
      setHasPremium(premiumAccess);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubscribe = useCallback(async () => {
    if (!user?.email) return;
    try {
      // initiatePayment logs the checkout URL; we intercept it via a patched version.
      // For now, build the URL ourselves consistent with usePayment's logic.
      const { PAYSTACK_PUBLIC_KEY } = await import('@/hooks/usePayment');
      const reference = `edu_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const amount = 2999 * 100; // kobo
      const params = new URLSearchParams({
        key: PAYSTACK_PUBLIC_KEY,
        email: user.email,
        amount: String(amount),
        ref: reference,
        metadata: JSON.stringify({ type: 'platform', id: 'premium' }),
      });
      const url = `https://checkout.paystack.com/pay/${reference}?${params.toString()}`;

      await initiatePayment(2999, user.email, { type: 'platform', id: 'premium' });
      setCheckoutUrl(url);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Payment failed');
    }
  }, [user, initiatePayment]);

  if (loading) return <LoadingSpinner message="Loading payments…" />;

  // Show Paystack WebView
  if (checkoutUrl) {
    return (
      <View style={{ flex: 1 }}>
        <View style={[styles.webviewHeader, { backgroundColor: theme.backgroundElement }]}>
          <Text
            style={[styles.webviewBack, { color: PRIMARY }]}
            onPress={() => setCheckoutUrl(null)}
          >
            ← Cancel
          </Text>
          <Text style={[styles.webviewTitle, { color: theme.text }]}>
            Secure Payment
          </Text>
          <View style={{ width: 60 }} />
        </View>
        <WebView
          source={{ uri: checkoutUrl }}
          style={{ flex: 1 }}
          onNavigationStateChange={(navState) => {
            // Paystack redirects to a callback URL after payment
            if (navState.url.includes('callback') || navState.url.includes('success')) {
              setCheckoutUrl(null);
              loadData();
            }
          }}
        />
      </View>
    );
  }

  return (
    <FlatList
      data={payments}
      keyExtractor={(item) => item.id}
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.list,
        payments.length === 0 && styles.emptyContainer,
      ]}
      ListHeaderComponent={
        <View>
          <Text style={[styles.heading, { color: theme.text }]}>Payments</Text>
          {!hasPremium ? (
            <SubscriptionCard onSubscribe={handleSubscribe} loading={paymentLoading} />
          ) : null}
          {payments.length > 0 ? (
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              Payment History
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        hasPremium ? (
          <EmptyState title="No payment history" description="Your transactions will appear here." />
        ) : undefined
      }
      renderItem={({ item }) => <PaymentRow item={item} />}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.three, paddingTop: Spacing.four },
  emptyContainer: { flex: 1 },
  heading: { fontSize: 22, fontWeight: '700', marginBottom: Spacing.three },
  subCard: { borderWidth: 1.5, marginBottom: Spacing.three, gap: 8 },
  subCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  subTitle: { fontSize: 17, fontWeight: '700', flex: 1, marginRight: Spacing.two },
  subPrice: { fontSize: 24, fontWeight: '800' },
  subPricePer: { fontSize: 14, fontWeight: '400' },
  benefit: { fontSize: 13 },
  subBtn: { marginTop: Spacing.one },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.two,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.two,
    borderRadius: 10,
    marginBottom: Spacing.one,
  },
  paymentLeft: { gap: 2 },
  paymentType: { fontSize: 14, fontWeight: '600', textTransform: 'capitalize' },
  paymentDate: { fontSize: 12 },
  paymentRight: { alignItems: 'flex-end', gap: 4 },
  paymentAmount: { fontSize: 15, fontWeight: '700' },
  webviewHeader: {
    paddingTop: 52,
    paddingBottom: 12,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  webviewBack: { fontSize: 15, fontWeight: '600', width: 60 },
  webviewTitle: { fontSize: 16, fontWeight: '700' },
});
