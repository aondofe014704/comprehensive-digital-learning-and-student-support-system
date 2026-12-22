import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { Badge, Button, LoadingSpinner } from '@/components/ui';
import * as api from '@/lib/api';
import type { MarketplaceProduct } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

function formatPrice(price: number): string {
  return `₦${price.toLocaleString()}`;
}

export default function MarketplaceProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();

  const [product, setProduct] = useState<MarketplaceProduct | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProduct = useCallback(async () => {
    if (!id) return;
    try {
      const data = await api.getProduct(id);
      setProduct(data);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to load product');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  if (loading) return <LoadingSpinner message="Loading product…" />;

  if (!product) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>Product not found.</Text>
      </View>
    );
  }

  const images = product.images ?? [];

  const handleCall = () => {
    if (product.contact_phone) {
      Linking.openURL(`tel:${product.contact_phone}`);
    }
  };

  const handleWhatsApp = () => {
    if (product.contact_whatsapp) {
      const number = product.contact_whatsapp.replace(/[^0-9]/g, '');
      Linking.openURL(`https://wa.me/${number}`);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Image gallery */}
      {images.length > 0 ? (
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          style={styles.imageGallery}
        >
          {images.map((uri, index) => (
            <Image
              key={index}
              source={{ uri }}
              style={styles.galleryImage}
              resizeMode="cover"
            />
          ))}
        </ScrollView>
      ) : (
        <View style={[styles.imagePlaceholder, { backgroundColor: '#E0E7FF' }]}>
          <Text style={styles.imagePlaceholderIcon}>🛍️</Text>
        </View>
      )}

      {/* Product details */}
      <View style={styles.section}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: theme.text }]}>{product.title}</Text>
          <Badge
            label={product.is_available ? 'Available' : 'Sold'}
            variant={product.is_available ? 'success' : 'danger'}
          />
        </View>

        <Text style={[styles.price, { color: PRIMARY }]}>{formatPrice(product.price)}</Text>

        {product.category ? (
          <View style={[styles.categoryChip, { backgroundColor: '#E0E7FF' }]}>
            <Text style={[styles.categoryText, { color: PRIMARY }]}>{product.category}</Text>
          </View>
        ) : null}

        {product.description ? (
          <Text style={[styles.description, { color: theme.textSecondary }]}>
            {product.description}
          </Text>
        ) : null}
      </View>

      {/* Contact buttons */}
      <View style={styles.contactSection}>
        {product.contact_phone ? (
          <Button
            title="📞 Call Seller"
            onPress={handleCall}
            variant="outline"
            size="lg"
            style={styles.contactBtn}
          />
        ) : null}

        {product.contact_whatsapp ? (
          <Button
            title="💬 WhatsApp Seller"
            onPress={handleWhatsApp}
            variant="primary"
            size="lg"
            style={styles.contactBtn}
          />
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 40 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  imageGallery: { height: 260 },
  galleryImage: { width: 400, height: 260 },
  imagePlaceholder: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderIcon: { fontSize: 60 },
  section: { padding: Spacing.three, gap: Spacing.two },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  title: { flex: 1, fontSize: 20, fontWeight: '700' },
  price: { fontSize: 22, fontWeight: '800' },
  categoryChip: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
    borderRadius: 99,
    alignSelf: 'flex-start',
  },
  categoryText: { fontSize: 12, fontWeight: '600' },
  description: { fontSize: 14, lineHeight: 22 },
  contactSection: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: Spacing.two,
  },
  contactBtn: { width: '100%' },
});
