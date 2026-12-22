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
import type { Hostel } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

function formatPrice(price: number | null): string {
  if (price == null) return 'Price N/A';
  return `₦${price.toLocaleString()}/yr`;
}

export default function HostelDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();

  const [hostel, setHostel] = useState<Hostel | null>(null);
  const [loading, setLoading] = useState(true);

  const loadHostel = useCallback(async () => {
    if (!id) return;
    try {
      const data = await api.getHostel(id);
      setHostel(data);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to load hostel');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadHostel();
  }, [loadHostel]);

  if (loading) return <LoadingSpinner message="Loading hostel…" />;

  if (!hostel) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>Hostel not found.</Text>
      </View>
    );
  }

  const images = hostel.images ?? [];
  const amenities = hostel.amenities ?? [];

  const handleCall = () => {
    if (hostel.contact_phone) {
      Linking.openURL(`tel:${hostel.contact_phone}`);
    }
  };

  const handleWhatsApp = () => {
    if (hostel.contact_whatsapp) {
      const number = hostel.contact_whatsapp.replace(/[^0-9]/g, '');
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
        <View style={[styles.imagePlaceholder, { backgroundColor: '#FEF3C7' }]}>
          <Text style={styles.imagePlaceholderIcon}>🏠</Text>
        </View>
      )}

      {/* Details */}
      <View style={styles.section}>
        <View style={styles.nameRow}>
          <Text style={[styles.name, { color: theme.text }]}>{hostel.name}</Text>
          <Badge
            label={hostel.is_available ? 'Available' : 'Full'}
            variant={hostel.is_available ? 'success' : 'danger'}
          />
        </View>

        <Text style={[styles.price, { color: PRIMARY }]}>{formatPrice(hostel.price_per_year)}</Text>

        {hostel.address ? (
          <Text style={[styles.meta, { color: theme.textSecondary }]}>
            📍 {hostel.address}
          </Text>
        ) : null}
        {hostel.state ? (
          <Text style={[styles.meta, { color: theme.textSecondary }]}>
            🗺️ {hostel.state}
          </Text>
        ) : null}

        {/* description field not in Hostel type — omit */}

        {/* Amenities */}
        {amenities.length > 0 ? (
          <View style={styles.amenitiesSection}>
            <Text style={[styles.amenitiesTitle, { color: theme.text }]}>Amenities</Text>
            <View style={styles.amenitiesGrid}>
              {amenities.map((amenity, index) => (
                <View
                  key={index}
                  style={[styles.amenityChip, { backgroundColor: theme.backgroundElement }]}
                >
                  <Text style={[styles.amenityText, { color: theme.text }]}>{amenity}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </View>

      {/* Contact buttons */}
      <View style={styles.contactSection}>
        {hostel.contact_phone ? (
          <Button
            title="📞 Call Landlord"
            onPress={handleCall}
            variant="outline"
            size="lg"
            style={styles.contactBtn}
          />
        ) : null}

        {hostel.contact_whatsapp ? (
          <Button
            title="💬 WhatsApp"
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
  imageGallery: { height: 240 },
  galleryImage: { width: 400, height: 240 },
  imagePlaceholder: { height: 200, alignItems: 'center', justifyContent: 'center' },
  imagePlaceholderIcon: { fontSize: 60 },
  section: { padding: Spacing.three, gap: Spacing.two },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  name: { flex: 1, fontSize: 20, fontWeight: '700' },
  price: { fontSize: 20, fontWeight: '800' },
  meta: { fontSize: 14 },  description: { fontSize: 14, lineHeight: 22 },
  amenitiesSection: { marginTop: Spacing.one },
  amenitiesTitle: { fontSize: 15, fontWeight: '700', marginBottom: Spacing.two },
  amenitiesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  amenityChip: { paddingHorizontal: Spacing.two, paddingVertical: 4, borderRadius: 99 },
  amenityText: { fontSize: 12, fontWeight: '500' },
  contactSection: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: Spacing.two,
  },
  contactBtn: { width: '100%' },
});
