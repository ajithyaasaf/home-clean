import React, { useMemo } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '../components/AppIcon';
import { designTokens, formatINR, type BookingMode } from '@home-clean/shared';
import { getServiceImage } from '../assets';
import type { AddressItem, ServiceItem, ZoneItem } from '../types';

const C = designTokens.colors;

const MORNING_SLOTS = ['8:00 AM', '9:00 AM', '10:00 AM'];
const AFTERNOON_SLOTS = ['1:00 PM', '2:00 PM', '3:00 PM'];
const EVENING_SLOTS = ['5:00 PM', '6:00 PM', '7:00 PM'];
const REPEAT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const COUPONS = [
  { code: 'CLEAN50', label: '₹50 OFF' },
  { code: 'FIRST20', label: '20% OFF' },
];

export function computeScheduledSlot(selectedDateIdx: number, selectedSlot: string): {
  scheduledStartIso: string;
  scheduledSlotLabel: string;
} {
  const base = new Date();
  const day = new Date(base.getFullYear(), base.getMonth(), base.getDate() + selectedDateIdx);
  const match = selectedSlot.match(/^(\d+):(\d+)\s*(AM|PM)$/i);
  if (match) {
    let hour = Number(match[1]);
    const min = Number(match[2]);
    const period = match[3]!.toUpperCase();
    if (period === 'PM' && hour < 12) hour += 12;
    if (period === 'AM' && hour === 12) hour = 0;
    day.setHours(hour, min, 0, 0);
  }
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dateTag = selectedDateIdx === 0 ? 'Today' : selectedDateIdx === 1 ? 'Tomorrow' : `${dayNames[day.getDay()]} ${day.getDate()}`;
  return {
    scheduledStartIso: day.toISOString(),
    scheduledSlotLabel: `${dateTag}, ${selectedSlot}`,
  };
}

interface ScheduleCheckoutScreenProps {
  mode: BookingMode;
  onChangeMode: (m: BookingMode) => void;
  selectedDateIdx: number;
  onSelectDateIdx: (idx: number) => void;
  selectedSlot: string;
  onSelectSlot: (slot: string) => void;
  repeatDays: string[];
  onToggleRepeatDay: (day: string) => void;
  promoCode: string;
  onChangePromoCode: (code: string) => void;
  instructions: string;
  onChangeInstructions: (txt: string) => void;
  paymentMethod: 'upi' | 'pay_after_service';
  onChangePaymentMethod: (m: 'upi' | 'pay_after_service') => void;
  currentAddress: AddressItem;
  activeZone: ZoneItem | null;
  onChangeAddress: () => void;
  primaryService: ServiceItem | null;
  itemCount: number;
  quote: {
    subtotalPaise: number;
    instantFeePaise: number;
    discountPaise: number;
    gstPaise: number;
    totalPaise: number;
    estimatedDurationMin: number;
  };
  busy: boolean;
  errorMsg: string | null;
  onBack: () => void;
  onConfirmBooking: () => void;
}

export function ScheduleCheckoutScreen({
  mode,
  onChangeMode,
  selectedDateIdx,
  onSelectDateIdx,
  selectedSlot,
  onSelectSlot,
  repeatDays,
  onToggleRepeatDay,
  promoCode,
  onChangePromoCode,
  instructions,
  onChangeInstructions,
  paymentMethod,
  onChangePaymentMethod,
  currentAddress,
  activeZone,
  onChangeAddress,
  primaryService,
  itemCount,
  quote,
  busy,
  errorMsg,
  onBack,
  onConfirmBooking,
}: ScheduleCheckoutScreenProps) {
  const dateChips = useMemo(() => {
    const out: Array<{ labelTop: string; labelBottom: string }> = [];
    const now = new Date();
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (let i = 0; i < 4; i++) {
      const d = new Date(now.getTime() + i * 86_400_000);
      out.push({
        labelTop: i === 0 ? 'Today' : dayNames[d.getDay()]!,
        labelBottom: `${d.getDate()} ${monthNames[d.getMonth()]}`,
      });
    }
    return out;
  }, []);

  const thumb = primaryService
    ? getServiceImage(primaryService)
    : { image: undefined, bgColor: C.bgSurface };

  const instantDisabled = activeZone ? !activeZone.isInstantEnabled : false;
  const surge = activeZone?.surgeMultiplier ?? 1;

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={C.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>
          {mode === 'instant' ? 'Confirm Instant Booking' : 'Choose Date & Time'}
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.modeBar}>
          {(
            [
              { id: 'instant', label: 'Instant 15m', icon: 'flash' },
              { id: 'scheduled', label: 'Schedule', icon: 'calendar-outline' },
              { id: 'recurring', label: 'Repeat -15%', icon: 'repeat' },
            ] as const
          ).map((item) => {
            const active = mode === item.id;
            const disabled = item.id === 'instant' && instantDisabled;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.modePill, active && styles.modePillActive, disabled && { opacity: 0.45 }]}
                onPress={() => {
                  if (!disabled) onChangeMode(item.id);
                }}
                disabled={disabled}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={item.icon}
                  size={14}
                  color={active ? '#FFFFFF' : C.textSecondary}
                />
                <Text style={[styles.modePillText, active && styles.modePillTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {instantDisabled ? (
          <View style={styles.surgeWarnBanner}>
            <Ionicons name="information-circle" size={16} color="#B45309" />
            <Text style={styles.surgeWarnText}>
              15-min Instant dispatch is paused in {activeZone?.name}. Please pick a scheduled slot.
            </Text>
          </View>
        ) : null}

        {surge > 1 ? (
          <View style={styles.surgeWarnBanner}>
            <Ionicons name="trending-up" size={16} color="#B45309" />
            <Text style={styles.surgeWarnText}>
              High demand in {activeZone?.name}: {surge}× surge multiplier is included below.
            </Text>
          </View>
        ) : null}

        {mode === 'instant' ? (
          <View style={styles.instantBanner}>
            <View style={styles.instantIconBox}>
              <Ionicons name="flash" size={20} color={C.instantAccent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.instantTitle}>Express 15-Min Dispatch</Text>
              <Text style={styles.instantSub}>
                Nearest available verified Pro in {activeZone?.name ?? currentAddress.label} will start immediately.
              </Text>
            </View>
          </View>
        ) : (
          <>
            <View style={styles.dateRow}>
              {dateChips.map((chip, idx) => {
                const active = selectedDateIdx === idx;
                return (
                  <TouchableOpacity
                    key={chip.labelBottom}
                    style={[styles.dateChip, active && styles.dateChipActive]}
                    onPress={() => onSelectDateIdx(idx)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.dateTop, active && styles.dateTextActive]}>{chip.labelTop}</Text>
                    <Text style={[styles.dateBottom, active && styles.dateTextActive]}>{chip.labelBottom}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {mode === 'recurring' ? (
              <View style={styles.sectionBox}>
                <Text style={styles.sectionHeading}>Repeat Every Week On</Text>
                <View style={styles.daysRow}>
                  {REPEAT_DAYS.map((day) => {
                    const on = repeatDays.includes(day);
                    return (
                      <TouchableOpacity
                        key={day}
                        style={[styles.dayChip, on && styles.dayChipActive]}
                        onPress={() => onToggleRepeatDay(day)}
                      >
                        <Text style={[styles.dayChipText, on && styles.dayChipTextActive]}>{day}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <Text style={styles.slotSectionTitle}>Choose a Time Slot</Text>

            <View style={styles.slotGroupHeader}>
              <Ionicons name="sunny-outline" size={16} color={C.instantAccent} />
              <Text style={styles.slotGroupLabel}>Morning</Text>
            </View>
            <View style={styles.slotRow}>
              {MORNING_SLOTS.map((slot) => {
                const active = selectedSlot === slot;
                return (
                  <TouchableOpacity
                    key={slot}
                    style={[styles.slotChip, active && styles.slotChipActive]}
                    onPress={() => onSelectSlot(slot)}
                  >
                    <Text style={[styles.slotText, active && styles.slotTextActive]}>{slot}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.slotGroupHeader}>
              <Ionicons name="partly-sunny-outline" size={16} color={C.instantAccent} />
              <Text style={styles.slotGroupLabel}>Afternoon</Text>
            </View>
            <View style={styles.slotRow}>
              {AFTERNOON_SLOTS.map((slot) => {
                const active = selectedSlot === slot;
                return (
                  <TouchableOpacity
                    key={slot}
                    style={[styles.slotChip, active && styles.slotChipActive]}
                    onPress={() => onSelectSlot(slot)}
                  >
                    <Text style={[styles.slotText, active && styles.slotTextActive]}>{slot}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.slotGroupHeader}>
              <Ionicons name="moon-outline" size={16} color={C.brandPrimary} />
              <Text style={styles.slotGroupLabel}>Evening</Text>
            </View>
            <View style={styles.slotRow}>
              {EVENING_SLOTS.map((slot) => {
                const active = selectedSlot === slot;
                return (
                  <TouchableOpacity
                    key={slot}
                    style={[styles.slotChip, active && styles.slotChipActive]}
                    onPress={() => onSelectSlot(slot)}
                  >
                    <Text style={[styles.slotText, active && styles.slotTextActive]}>{slot}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        <TouchableOpacity style={styles.detailCard} onPress={onChangeAddress} activeOpacity={0.8}>
          <Ionicons name="location-outline" size={20} color={C.brandPrimary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.detailTitle}>
              {currentAddress.label} • {activeZone?.city ?? 'Tamil Nadu'}
            </Text>
            <Text style={styles.detailSub} numberOfLines={1}>
              {currentAddress.fullAddress}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={C.textMuted} />
        </TouchableOpacity>

        <View style={styles.billCard}>
          <Text style={styles.cardHeading}>Coupons & Gate Instructions</Text>
          <View style={styles.couponChipsRow}>
            {COUPONS.map((c) => {
              const applied = promoCode.toUpperCase() === c.code;
              return (
                <TouchableOpacity
                  key={c.code}
                  style={[styles.couponChip, applied && styles.couponChipActive]}
                  onPress={() => onChangePromoCode(applied ? '' : c.code)}
                >
                  <Ionicons
                    name="pricetag-outline"
                    size={13}
                    color={applied ? '#FFFFFF' : C.brandPrimary}
                  />
                  <Text style={[styles.couponChipText, applied && { color: '#FFFFFF' }]}>
                    {c.code} • {c.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TextInput
            style={styles.input}
            value={promoCode}
            onChangeText={onChangePromoCode}
            placeholder="Or type promo code"
            autoCapitalize="characters"
          />
          <TextInput
            style={[styles.input, { marginTop: 8 }]}
            value={instructions}
            onChangeText={onChangeInstructions}
            placeholder="Gate note / instructions (e.g. Ring bell twice)"
          />
        </View>

        <View style={styles.billCard}>
          <Text style={styles.cardHeading}>Payment Preference</Text>
          <View style={styles.payRow}>
            <TouchableOpacity
              style={[styles.payChip, paymentMethod === 'upi' && styles.payChipActive]}
              onPress={() => onChangePaymentMethod('upi')}
            >
              <Ionicons
                name="qr-code-outline"
                size={16}
                color={paymentMethod === 'upi' ? C.brandPrimary : C.textSecondary}
              />
              <Text style={[styles.payText, paymentMethod === 'upi' && styles.payTextActive]}>
                UPI Intent
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.payChip, paymentMethod === 'pay_after_service' && styles.payChipActive]}
              onPress={() => onChangePaymentMethod('pay_after_service')}
            >
              <Ionicons
                name="cash-outline"
                size={16}
                color={paymentMethod === 'pay_after_service' ? C.brandPrimary : C.textSecondary}
              />
              <Text style={[styles.payText, paymentMethod === 'pay_after_service' && styles.payTextActive]}>
                Pay After Service
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />
          <View style={styles.billLine}>
            <Text style={styles.billLabel}>Service Total{surge > 1 ? ` (${surge}× zone surge)` : ''}</Text>
            <Text style={styles.billVal}>{formatINR(quote.subtotalPaise)}</Text>
          </View>
          {quote.instantFeePaise > 0 ? (
            <View style={styles.billLine}>
              <Text style={styles.billLabel}>15-Min Instant Dispatch</Text>
              <Text style={styles.billVal}>{formatINR(quote.instantFeePaise)}</Text>
            </View>
          ) : null}
          {quote.discountPaise > 0 ? (
            <View style={styles.billLine}>
              <Text style={[styles.billLabel, { color: C.success }]}>Savings & Discount</Text>
              <Text style={[styles.billVal, { color: C.success }]}>-{formatINR(quote.discountPaise)}</Text>
            </View>
          ) : null}
          <View style={styles.billLine}>
            <Text style={styles.billLabel}>Taxes & Hygiene Fee (GST 18%)</Text>
            <Text style={styles.billVal}>{formatINR(quote.gstPaise)}</Text>
          </View>
          <View style={[styles.billLine, { marginTop: 6 }]}>
            <Text style={styles.billTotalLabel}>To Pay</Text>
            <Text style={styles.billTotalVal}>{formatINR(quote.totalPaise)}</Text>
          </View>
        </View>

        {errorMsg ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={C.danger} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.summaryRow}>
          <View style={[styles.summaryThumbBox, { backgroundColor: thumb.bgColor }]}>
            {thumb.image ? <Image source={thumb.image} style={styles.summaryThumb} resizeMode="contain" /> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.summaryTitle} numberOfLines={1}>
              {primaryService?.name ?? 'Home Service'}
              {itemCount > 1 ? ` +${itemCount - 1} more` : ''}
            </Text>
            <Text style={styles.summarySub}>{quote.estimatedDurationMin} min</Text>
          </View>
          <Text style={styles.summaryPrice}>{formatINR(quote.totalPaise)}</Text>
        </View>

        <TouchableOpacity
          style={[styles.confirmBtn, busy && { opacity: 0.7 }]}
          onPress={onConfirmBooking}
          disabled={busy}
          activeOpacity={0.85}
        >
          <Text style={styles.confirmBtnText}>
            {busy ? 'Confirming...' : `Confirm Booking   ${formatINR(quote.totalPaise)}`}
          </Text>
        </TouchableOpacity>
      </View>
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
  },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontSize: 17, fontWeight: '800', color: C.textPrimary },
  scrollContent: { padding: 16, paddingBottom: 150 },
  modeBar: {
    flexDirection: 'row',
    backgroundColor: C.bgSurface,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 14,
    gap: 4,
  },
  modePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 9,
  },
  modePillActive: { backgroundColor: C.brandPrimary },
  modePillText: { fontSize: 12, fontWeight: '700', color: C.textSecondary },
  modePillTextActive: { color: '#FFFFFF' },
  surgeWarnBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  surgeWarnText: { fontSize: 12, fontWeight: '600', color: '#92400E', flex: 1 },
  instantBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.instantSoft,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  instantIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  instantTitle: { fontSize: 14, fontWeight: '800', color: C.textPrimary },
  instantSub: { fontSize: 12, color: C.textSecondary, marginTop: 2 },
  dateRow: { flexDirection: 'row', gap: 8, marginBottom: 16, alignItems: 'center' },
  dateChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: C.bgCanvas,
    borderWidth: 1,
    borderColor: C.border,
  },
  dateChipActive: { backgroundColor: C.brandPrimary, borderColor: C.brandPrimary },
  dateTop: { fontSize: 12, fontWeight: '700', color: C.textPrimary },
  dateBottom: { fontSize: 11, color: C.textSecondary, marginTop: 2 },
  dateTextActive: { color: '#FFFFFF' },
  sectionBox: { marginBottom: 14 },
  sectionHeading: { fontSize: 13, fontWeight: '700', color: C.textPrimary, marginBottom: 8 },
  daysRow: { flexDirection: 'row', gap: 6 },
  dayChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  dayChipActive: { backgroundColor: C.brandPrimarySoft, borderColor: C.brandPrimary },
  dayChipText: { fontSize: 11, fontWeight: '700', color: C.textSecondary },
  dayChipTextActive: { color: C.brandPrimary },
  slotSectionTitle: { fontSize: 17, fontWeight: '800', color: C.textPrimary, marginBottom: 10 },
  slotGroupHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, marginBottom: 8 },
  slotGroupLabel: { fontSize: 13, fontWeight: '700', color: C.textSecondary },
  slotRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  slotChip: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bgCanvas,
    alignItems: 'center',
  },
  slotChipActive: { backgroundColor: C.brandPrimaryHover, borderColor: C.brandPrimaryHover },
  slotText: { fontSize: 13, fontWeight: '700', color: C.textPrimary },
  slotTextActive: { color: '#FFFFFF' },
  detailCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: C.bgSurface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
  },
  detailTitle: { fontSize: 14, fontWeight: '700', color: C.textPrimary },
  detailSub: { fontSize: 12, color: C.textSecondary, marginTop: 1 },
  billCard: {
    backgroundColor: C.bgCanvas,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 14,
    marginTop: 12,
  },
  cardHeading: { fontSize: 13, fontWeight: '800', color: C.textPrimary, marginBottom: 10 },
  couponChipsRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  couponChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: C.brandPrimary,
    backgroundColor: C.brandPrimarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  couponChipActive: { backgroundColor: C.brandPrimary },
  couponChipText: { fontSize: 11, fontWeight: '700', color: C.brandPrimary },
  input: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    backgroundColor: C.bgSurface,
    color: C.textPrimary,
  },
  payRow: { flexDirection: 'row', gap: 8 },
  payChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bgSurface,
  },
  payChipActive: { borderColor: C.brandPrimary, backgroundColor: C.brandPrimarySoft },
  payText: { fontSize: 12, fontWeight: '700', color: C.textSecondary },
  payTextActive: { color: C.brandPrimary },
  divider: { height: 1, backgroundColor: C.border, marginVertical: 12 },
  billLine: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  billLabel: { fontSize: 13, color: C.textSecondary },
  billVal: { fontSize: 13, fontWeight: '600', color: C.textPrimary },
  billTotalLabel: { fontSize: 15, fontWeight: '800', color: C.textPrimary },
  billTotalVal: { fontSize: 16, fontWeight: '800', color: C.brandPrimary },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.dangerSoft,
    padding: 12,
    borderRadius: 10,
    marginTop: 12,
  },
  errorText: { fontSize: 12, color: C.danger, fontWeight: '600', flex: 1 },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: C.bgCanvas,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  summaryThumbBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
  },
  summaryThumb: { width: 32, height: 32 },
  summaryTitle: { fontSize: 14, fontWeight: '700', color: C.textPrimary },
  summarySub: { fontSize: 12, color: C.textSecondary },
  summaryPrice: { fontSize: 15, fontWeight: '800', color: C.textPrimary },
  confirmBtn: {
    backgroundColor: C.brandPrimary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  confirmBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
