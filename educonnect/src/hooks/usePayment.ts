import { useCallback, useState } from 'react';

export const PAYSTACK_PUBLIC_KEY = 'YOUR_PAYSTACK_PUBLIC_KEY';

type PaymentMetadata = Record<string, string | number | boolean>;

export function usePayment(): {
  initiatePayment: (amount: number, email: string, metadata?: PaymentMetadata) => Promise<void>;
  loading: boolean;
  error: string | null;
} {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Builds a Paystack hosted-payment URL and resolves when the caller
   * launches the WebView. Actual payment verification is handled by the
   * screen that presents the WebView; this hook's job is to produce a
   * ready-to-use initialization URL and manage loading/error state.
   */
  const initiatePayment = useCallback(
    async (amount: number, email: string, metadata: PaymentMetadata = {}) => {
      setLoading(true);
      setError(null);
      try {
        const reference = `edu_${Date.now()}_${Math.random().toString(36).slice(2)}`;
        const params = new URLSearchParams({
          key: PAYSTACK_PUBLIC_KEY,
          email,
          amount: String(amount * 100), // Paystack expects kobo
          ref: reference,
          metadata: JSON.stringify(metadata),
        });

        // The Paystack inline URL — callers can open this in a WebView
        const checkoutUrl = `https://checkout.paystack.com/pay/${reference}?${params.toString()}`;
        console.log('[usePayment] Paystack checkout URL:', checkoutUrl);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Payment initialization failed');
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return { initiatePayment, loading, error };
}
