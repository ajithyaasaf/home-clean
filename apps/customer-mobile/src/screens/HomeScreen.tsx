import React from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '../components/AppIcon';
import { designTokens } from '@home-clean/shared';
import { APP_IMAGES, SERVICE_CATEGORIES } from '../assets';
import type { AddressItem, ServiceCategoryMeta } from '../types';

const C = designTokens.colors;

interface HomeScreenProps {
  currentAddress: AddressItem;
  onPressAddress: () => void;
  onSelectCategory: (cat: ServiceCategoryMeta) => void;
  onSeeAll: () => void;
  onPressNotifications: () => void;
}

export function HomeScreen({
  currentAddress,
  onPressAddress,
  onSelectCategory,
  onSeeAll,
  onPressNotifications,
}: HomeScreenProps) {
  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {/* Top Location Header + Notification Bell */}
      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.locationBtn} onPress={onPressAddress} activeOpacity={0.75}>
          <Ionicons name="location" size={22} color={C.brandPrimary} style={{ marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <View style={styles.locationTitleRow}>
              <Text style={styles.locationLabel}>{currentAddress.label}</Text>
              <Ionicons name="chevron-down" size={16} color={C.textPrimary} />
            </View>
            <Text style={styles.locationSub} numberOfLines={1}>
              {currentAddress.fullAddress}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.bellBtn} onPress={onPressNotifications} activeOpacity={0.75}>
          <Ionicons name="notifications-outline" size={22} color={C.textPrimary} />
          <View style={styles.bellDot} />
        </TouchableOpacity>
      </View>

      {/* Hero Banner */}
      <View style={styles.heroBannerWrap}>
        <Image source={APP_IMAGES.heroHome} style={styles.heroImage} resizeMode="cover" />
        <View style={styles.heroOverlay}>
          <View style={styles.heroBadge}>
            <Ionicons name="flash" size={12} color="#FFFFFF" />
            <Text style={styles.heroBadgeText}>15-MIN INSTANT & SCHEDULED</Text>
          </View>
          <Text style={styles.heroTitle}>
            Professional{'\n'}Home Services{'\n'}at Your Doorstep
          </Text>
        </View>
      </View>

      {/* Carousel Pagination Dots */}
      <View style={styles.dotsRow}>
        <View style={[styles.dot, styles.dotActive]} />
        <View style={styles.dot} />
        <View style={styles.dot} />
        <View style={styles.dot} />
      </View>

      {/* 3 Trust Badges */}
      <View style={styles.trustRow}>
        <View style={styles.trustCard}>
          <View style={styles.trustIconCircle}>
            <Ionicons name="shield-checkmark" size={18} color={C.brandPrimary} />
          </View>
          <Text style={styles.trustLabel}>Verified Pros</Text>
        </View>
        <View style={styles.trustCard}>
          <View style={styles.trustIconCircle}>
            <Ionicons name="time" size={18} color={C.brandPrimary} />
          </View>
          <Text style={styles.trustLabel}>On-time Service</Text>
        </View>
        <View style={styles.trustCard}>
          <View style={styles.trustIconCircle}>
            <Ionicons name="lock-closed" size={18} color={C.brandPrimary} />
          </View>
          <Text style={styles.trustLabel}>Safe & Secure</Text>
        </View>
      </View>

      {/* Book a Service Grid Header */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Book a Service</Text>
        <TouchableOpacity onPress={onSeeAll} style={styles.seeAllBtn}>
          <Text style={styles.seeAllText}>See All</Text>
          <Ionicons name="arrow-forward" size={14} color={C.brandPrimary} />
        </TouchableOpacity>
      </View>

      {/* 3x2 Pastel Service Category Grid */}
      <View style={styles.grid}>
        {SERVICE_CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            style={[styles.gridCard, { backgroundColor: cat.bgColor }]}
            onPress={() => onSelectCategory(cat)}
            activeOpacity={0.85}
          >
            <Image source={cat.image} style={styles.gridImage} resizeMode="contain" />
            <Text style={styles.gridTitle} numberOfLines={2}>
              {cat.title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 16, paddingBottom: 100 },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    flex: 1,
    paddingRight: 12,
  },
  locationTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locationLabel: { fontSize: 16, fontWeight: '800', color: C.textPrimary },
  locationSub: { fontSize: 12, color: C.textSecondary, marginTop: 1 },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.bgSurface,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.danger,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  heroBannerWrap: {
    height: 156,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: C.brandPrimaryHover,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: '66%',
    padding: 16,
    justifyContent: 'center',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 8,
  },
  heroBadgeText: { fontSize: 9, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.4 },
  heroTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 23,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    marginBottom: 14,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.borderStrong },
  dotActive: { width: 14, backgroundColor: C.brandPrimary },
  trustRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  trustCard: {
    flex: 1,
    backgroundColor: C.bgCanvas,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  trustIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.brandPrimarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  trustLabel: { fontSize: 11, fontWeight: '700', color: C.textPrimary, textAlign: 'center' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: C.textPrimary },
  seeAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  seeAllText: { fontSize: 13, fontWeight: '700', color: C.brandPrimary },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  gridCard: {
    width: '31.2%',
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.05)',
  },
  gridImage: {
    width: 68,
    height: 68,
    borderRadius: 10,
    marginBottom: 8,
  },
  gridTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: C.textPrimary,
    textAlign: 'center',
    lineHeight: 16,
  },
});
