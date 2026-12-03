import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '../components/AppIcon';
import { designTokens, formatINR } from '@home-clean/shared';
import { APP_IMAGES } from '../assets';
import type { ActiveBooking } from '../types';

const C = designTokens.colors;

type BookingFilter = 'upcoming' | 'completed' | 'cancelled';

const COMPLETED_STATUSES = new Set(['COMPLETED', 'RATED']);
const CANCELLED_STATUSES = new Set(['CANCELLED', 'NO_PRO_FOUND']);

interface BookingsScreenProps {
  bookings: ActiveBooking[];
  onSelectBooking: (booking: ActiveBooking) => void;
  onBookNow: () => void;
}

function formatSlotMeta(b: ActiveBooking): string {
  if (b.scheduledSlotLabel) return b.scheduledSlotLabel;
  if (b.mode === 'instant') return 'Instant 15-min';
  if (b.scheduledStart) {
    const dt = new Date(b.scheduledStart);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    }
  }
  return 'Scheduled';
}

export function BookingsScreen({ bookings, onSelectBooking, onBookNow }: BookingsScreenProps) {
  const [filter, setFilter] = useState<BookingFilter>('upcoming');

  const upcomingList = bookings.filter(
    (b) => !COMPLETED_STATUSES.has(b.status) && !CANCELLED_STATUSES.has(b.status)
  );
  const completedList = bookings.filter((b) => COMPLETED_STATUSES.has(b.status));
  const cancelledList = bookings.filter((b) => CANCELLED_STATUSES.has(b.status));

  const activeList =
    filter === 'upcoming' ? upcomingList : filter === 'completed' ? completedList : cancelledList;

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <Text style={styles.heading}>My Bookings</Text>

      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterPill, filter === 'upcoming' && styles.filterPillActive]}
          onPress={() => setFilter('upcoming')}
        >
          <Text style={[styles.filterText, filter === 'upcoming' && styles.filterTextActive]}>
            Upcoming
          </Text>
          {upcomingList.length > 0 ? (
            <View style={[styles.countBadge, filter === 'upcoming' && styles.countBadgeActive]}>
              <Text style={[styles.countText, filter === 'upcoming' && { color: C.brandPrimary }]}>
                {upcomingList.length}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterPill, filter === 'completed' && styles.filterPillActive]}
          onPress={() => setFilter('completed')}
        >
          <Text style={[styles.filterText, filter === 'completed' && styles.filterTextActive]}>
            Completed
          </Text>
          {completedList.length > 0 ? (
            <View style={[styles.countBadge, filter === 'completed' && styles.countBadgeActive]}>
              <Text style={[styles.countText, filter === 'completed' && { color: C.brandPrimary }]}>
                {completedList.length}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterPill, filter === 'cancelled' && styles.filterPillActive]}
          onPress={() => setFilter('cancelled')}
        >
          <Text style={[styles.filterText, filter === 'cancelled' && styles.filterTextActive]}>
            Cancelled
          </Text>
        </TouchableOpacity>
      </View>

      {activeList.length === 0 ? (
        <View style={styles.emptyCard}>
          <Image source={APP_IMAGES.emptyBookings} style={styles.emptyImage} resizeMode="contain" />
          <Text style={styles.emptyTitle}>No {filter} bookings</Text>
          <Text style={styles.emptySub}>
            Book a verified helper in 15 mins or schedule for later.
          </Text>
          <TouchableOpacity style={styles.emptyCta} onPress={onBookNow} activeOpacity={0.85}>
            <Text style={styles.emptyCtaText}>Explore Services</Text>
          </TouchableOpacity>
        </View>
      ) : (
        activeList.map((b) => {
          const isDone = COMPLETED_STATUSES.has(b.status);
          const isCancelled = CANCELLED_STATUSES.has(b.status);
          const badgeBg = isCancelled ? C.dangerSoft : isDone ? C.successSoft : C.brandPrimarySoft;
          const badgeColor = isCancelled ? C.danger : isDone ? C.success : C.brandPrimary;

          return (
            <TouchableOpacity
              key={b.id}
              style={styles.bookingCard}
              onPress={() => onSelectBooking(b)}
              activeOpacity={0.8}
            >
              <View style={styles.thumbBox}>
                <Image source={APP_IMAGES.svcHomeCleaning} style={styles.thumbImg} resizeMode="contain" />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{b.items?.[0]?.serviceName ?? 'Home Cleaning'}</Text>
                <Text style={styles.cardMeta}>
                  {formatSlotMeta(b)} • {formatINR(b.totalPaise)}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
                  <View style={[styles.statusBadge, { backgroundColor: badgeBg, marginTop: 0 }]}>
                    <Text style={[styles.statusText, { color: badgeColor }]}>{b.status}</Text>
                  </View>
                  {typeof b.ratingStars === 'number' ? (
                    <View style={styles.ratedPill}>
                      <Ionicons name="star" size={11} color="#D97706" />
                      <Text style={styles.ratedPillText}>{b.ratingStars}/5</Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <Ionicons name="chevron-forward" size={18} color={C.textMuted} />
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 16, paddingBottom: 100 },
  heading: { fontSize: 22, fontWeight: '800', color: C.textPrimary, marginBottom: 14 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bgCanvas,
  },
  filterPillActive: { backgroundColor: C.brandPrimary, borderColor: C.brandPrimary },
  filterText: { fontSize: 13, fontWeight: '700', color: C.textSecondary },
  filterTextActive: { color: '#FFFFFF' },
  countBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: C.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  countBadgeActive: { backgroundColor: '#FFFFFF' },
  countText: { fontSize: 11, fontWeight: '800', color: C.textPrimary },
  emptyCard: {
    alignItems: 'center',
    backgroundColor: C.bgCanvas,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 18,
    padding: 28,
    marginTop: 8,
  },
  emptyImage: { width: 120, height: 120, marginBottom: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: C.textPrimary },
  emptySub: { fontSize: 13, color: C.textSecondary, textAlign: 'center', marginTop: 4 },
  emptyCta: {
    marginTop: 16,
    backgroundColor: C.brandPrimary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  emptyCtaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  bookingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.bgCanvas,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
  },
  thumbBox: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: '#FEF9C3',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  thumbImg: { width: 44, height: 44 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: C.textPrimary },
  cardMeta: { fontSize: 12, color: C.textSecondary, marginTop: 2 },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusText: { fontSize: 10, fontWeight: '800' },
  ratedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  ratedPillText: { fontSize: 10, fontWeight: '800', color: '#92400E' },
});
