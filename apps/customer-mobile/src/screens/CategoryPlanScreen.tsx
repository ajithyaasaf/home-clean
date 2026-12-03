import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '../components/AppIcon';
import { designTokens, formatINR } from '@home-clean/shared';
import { APP_IMAGES, getServiceImage } from '../assets';
import type { ServiceCategoryMeta, ServiceItem } from '../types';

const C = designTokens.colors;

interface CategoryPlanScreenProps {
  category: ServiceCategoryMeta | null;
  services: ServiceItem[];
  cart: Record<string, number>;
  totalCount: number;
  totalPaise: number;
  onUpdateQty: (serviceId: string, delta: number) => void;
  onBack: () => void;
  onContinue: () => void;
}

export function CategoryPlanScreen({
  category,
  services,
  cart,
  totalCount,
  totalPaise,
  onUpdateQty,
  onBack,
  onContinue,
}: CategoryPlanScreenProps) {
  const [showScope, setShowScope] = useState(false);

  const title = category?.title ?? 'All Home Services';
  const subtitle = category?.subtitle ?? 'Professional cleaning for a fresh & hygienic home';

  // Put matching category services first so the user sees relevant plans immediately
  const orderedServices = [...services].sort((a, b) => {
    if (!category) return 0;
    const aMatch = category.matchCategories.includes(a.category) ? 0 : 1;
    const bMatch = category.matchCategories.includes(b.category) ? 0 : 1;
    return aMatch - bMatch;
  });

  return (
    <View style={styles.root}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={C.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>{title}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Hero Room Photo */}
        <Image source={APP_IMAGES.heroHomeCleaning} style={styles.heroPhoto} resizeMode="cover" />

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        {/* 3 Trust Chips */}
        <View style={styles.trustRow}>
          <View style={styles.trustChip}>
            <Ionicons name="person-circle-outline" size={16} color={C.brandPrimary} />
            <Text style={styles.trustChipText}>Trained Pros</Text>
          </View>
          <View style={styles.trustChip}>
            <Ionicons name="sparkles-outline" size={16} color={C.brandPrimary} />
            <Text style={styles.trustChipText}>Safe Products</Text>
          </View>
          <View style={styles.trustChip}>
            <Ionicons name="checkmark-circle-outline" size={16} color={C.brandPrimary} />
            <Text style={styles.trustChipText}>Quality Assured</Text>
          </View>
        </View>

        {/* Choose a Plan — 2-Column Grid */}
        <Text style={styles.sectionTitle}>Choose a Plan</Text>

        <View style={styles.planGrid}>
          {orderedServices.map((svc) => {
            const qty = cart[svc.id] ?? 0;
            const { image, bgColor } = getServiceImage(svc);
            const selected = qty > 0;
            return (
              <View
                key={svc.id}
                style={[styles.planCard, selected && styles.planCardSelected]}
              >
                <View>
                  <View style={[styles.planThumbBox, { backgroundColor: bgColor }]}>
                    <Image source={image} style={styles.planThumb} resizeMode="contain" />
                    <View style={styles.durationPill}>
                      <Ionicons name="time-outline" size={11} color={C.brandPrimary} />
                      <Text style={styles.durationText}>{svc.estDurationMin}m</Text>
                    </View>
                  </View>

                  <Text style={styles.planName} numberOfLines={2}>
                    {svc.name}
                  </Text>
                  <Text style={styles.planDesc} numberOfLines={2}>
                    {svc.description}
                  </Text>
                </View>

                <View style={styles.planFooter}>
                  <Text style={styles.planPrice}>{formatINR(svc.basePricePaise)}</Text>
                  {qty === 0 ? (
                    <TouchableOpacity
                      style={styles.addBtn}
                      onPress={() => onUpdateQty(svc.id, 1)}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.addBtnText}>Add</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.stepper}>
                      <TouchableOpacity style={styles.stepBtn} onPress={() => onUpdateQty(svc.id, -1)}>
                        <Ionicons name="remove" size={13} color={C.brandPrimary} />
                      </TouchableOpacity>
                      <Text style={styles.stepVal}>{qty}</Text>
                      <TouchableOpacity style={styles.stepBtn} onPress={() => onUpdateQty(svc.id, 1)}>
                        <Ionicons name="add" size={13} color={C.brandPrimary} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </View>

        {/* Included & Excluded Scope Accordion (Pronto best practice) */}
        <TouchableOpacity
          style={styles.scopeHeader}
          onPress={() => setShowScope((p) => !p)}
          activeOpacity={0.8}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="information-circle-outline" size={18} color={C.brandPrimary} />
            <Text style={styles.scopeTitle}>What's Included & Excluded</Text>
          </View>
          <Ionicons name={showScope ? 'chevron-up' : 'chevron-down'} size={18} color={C.textSecondary} />
        </TouchableOpacity>

        {showScope ? (
          <View style={styles.scopeBox}>
            <Text style={styles.scopeSubheading}>Included in service</Text>
            <View style={styles.scopeRow}>
              <Ionicons name="checkmark-circle" size={15} color={C.success} />
              <Text style={styles.scopeText}>Sweeping, mopping, dusting & kitchen/bathroom tidy</Text>
            </View>
            <View style={styles.scopeRow}>
              <Ionicons name="checkmark-circle" size={15} color={C.success} />
              <Text style={styles.scopeText}>Utensils, laundry load & crisp folding</Text>
            </View>
            <Text style={[styles.scopeSubheading, { marginTop: 10 }]}>Excluded</Text>
            <View style={styles.scopeRow}>
              <Ionicons name="close-circle" size={15} color={C.danger} />
              <Text style={styles.scopeText}>Ironing, chandeliers, high-ceiling glass & construction debris</Text>
            </View>
            <View style={styles.scopeRow}>
              <Ionicons name="close-circle" size={15} color={C.danger} />
              <Text style={styles.scopeText}>Supplies: Please keep broom, mop & detergent ready at home</Text>
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* Sticky Bottom Cart Bar */}
      {totalCount > 0 ? (
        <View style={styles.bottomBar}>
          <View>
            <Text style={styles.bottomCount}>
              {totalCount} {totalCount === 1 ? 'Service' : 'Services'}
            </Text>
            <Text style={styles.bottomPrice}>{formatINR(totalPaise)}</Text>
          </View>
          <TouchableOpacity style={styles.continueBtn} onPress={onContinue} activeOpacity={0.85}>
            <Text style={styles.continueText}>Continue</Text>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bgCanvas },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    backgroundColor: C.bgCanvas,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { fontSize: 17, fontWeight: '800', color: C.textPrimary },
  scrollContent: { padding: 16, paddingBottom: 110 },
  heroPhoto: {
    width: '100%',
    height: 150,
    borderRadius: 16,
    marginBottom: 14,
  },
  title: { fontSize: 22, fontWeight: '800', color: C.textPrimary },
  subtitle: { fontSize: 13, color: C.textSecondary, marginTop: 4, marginBottom: 12 },
  trustRow: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  trustChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: C.bgSurface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  trustChipText: { fontSize: 11, fontWeight: '700', color: C.textPrimary },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: C.textPrimary, marginBottom: 12 },
  planGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  planCard: {
    width: '48.3%',
    backgroundColor: C.bgCanvas,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 16,
    padding: 10,
    marginBottom: 12,
    justifyContent: 'space-between',
    shadowColor: '#0F172A',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  planCardSelected: {
    borderColor: C.brandPrimary,
    backgroundColor: '#F0F9FF',
  },
  planThumbBox: {
    width: '100%',
    height: 82,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    position: 'relative',
  },
  planThumb: { width: 54, height: 54 },
  durationPill: {
    position: 'absolute',
    top: 6,
    right: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  durationText: { fontSize: 10, fontWeight: '700', color: C.brandPrimary },
  planName: { fontSize: 14, fontWeight: '800', color: C.textPrimary, lineHeight: 18 },
  planDesc: { fontSize: 11.5, color: C.textSecondary, marginTop: 3, lineHeight: 15 },
  planFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(15, 23, 42, 0.06)',
  },
  planPrice: { fontSize: 15, fontWeight: '800', color: C.textPrimary },
  addBtn: {
    backgroundColor: C.brandPrimary,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.brandPrimary,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 3,
    gap: 6,
  },
  stepBtn: { padding: 2 },
  stepVal: { fontSize: 12, fontWeight: '800', color: C.brandPrimary },
  scopeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.bgSurface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    padding: 12,
    marginTop: 6,
  },
  scopeTitle: { fontSize: 13, fontWeight: '700', color: C.textPrimary },
  scopeBox: {
    backgroundColor: C.bgSurface,
    borderWidth: 1,
    borderColor: C.border,
    borderTopWidth: 0,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    padding: 12,
    gap: 6,
  },
  scopeSubheading: { fontSize: 12, fontWeight: '800', color: C.textPrimary, marginBottom: 2 },
  scopeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  scopeText: { fontSize: 12, color: C.textSecondary, flex: 1 },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.bgCanvas,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  bottomCount: { fontSize: 12, color: C.textSecondary, fontWeight: '600' },
  bottomPrice: { fontSize: 18, color: C.textPrimary, fontWeight: '800' },
  continueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.brandPrimary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  continueText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
});
