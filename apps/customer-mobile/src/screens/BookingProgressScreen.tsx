import React, { useState } from 'react';
import {
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '../components/AppIcon';
import { designTokens, formatINR } from '@home-clean/shared';
import { APP_IMAGES } from '../assets';
import { LiveMapTracker } from '../components/LiveMapTracker';
import type { ActiveBooking, AddressItem, ChatMessage } from '../types';

const C = designTokens.colors;

interface BookingProgressScreenProps {
  booking: ActiveBooking;
  currentAddress: AddressItem;
  proCoords: { lat: number; lng: number } | null;
  liveEtaMin: number | null;
  messages: ChatMessage[];
  chatText: string;
  sosFeedback?: string | null;
  onChangeChatText: (t: string) => void;
  onSendMessage: () => void;
  onTriggerSos: () => void;
  onCancelBooking: () => void;
  stars: number;
  onChangeStars: (s: number) => void;
  tipRupees: number;
  onChangeTipRupees: (t: number) => void;
  onSubmitRating: () => void;
  onBack: () => void;
}

export function BookingProgressScreen({
  booking,
  currentAddress,
  proCoords,
  liveEtaMin,
  messages,
  chatText,
  sosFeedback,
  onChangeChatText,
  onSendMessage,
  onTriggerSos,
  onCancelBooking,
  stars,
  onChangeStars,
  tipRupees,
  onChangeTipRupees,
  onSubmitRating,
  onBack,
}: BookingProgressScreenProps) {
  const [showDetails, setShowDetails] = useState(false);
  const [showChat, setShowChat] = useState(false);

  const rawOtp = booking.status === 'IN_PROGRESS' ? booking.endOtp : booking.startOtp;
  const otpToDisplay = String(rawOtp ?? '----');
  const otpDigits = otpToDisplay.padEnd(4, '-').slice(0, 4).split('');

  const partnerAssigned = Boolean(booking.partnerName);
  const ratingText =
    typeof booking.partnerRatingAvg === 'number'
      ? `${booking.partnerRatingAvg.toFixed(1)} (${booking.partnerCompletedJobs ?? 0} jobs)`
      : partnerAssigned
        ? 'Verified Pro'
        : 'Assigning Pro...';

  const canCallPartner = Boolean(booking.partnerPhone);
  const isTerminal =
    booking.status === 'COMPLETED' ||
    booking.status === 'RATED' ||
    booking.status === 'CANCELLED' ||
    booking.status === 'NO_PRO_FOUND';

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={C.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Booking in Progress</Text>
        <TouchableOpacity onPress={onTriggerSos} style={styles.sosBtn} activeOpacity={0.8}>
          <Ionicons name="warning" size={14} color={C.danger} />
          <Text style={styles.sosText}>SOS</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {sosFeedback ? (
          <View style={styles.sosBanner}>
            <Ionicons name="shield-checkmark" size={16} color={C.danger} />
            <Text style={styles.sosBannerText}>{sosFeedback}</Text>
          </View>
        ) : null}

        <LiveMapTracker
          currentAddress={booking.address ?? currentAddress}
          proCoords={proCoords}
          partnerName={booking.partnerName}
          etaMinutes={liveEtaMin ?? booking.etaMinutes ?? 8}
        />

        {/* Assigned Pro Card */}
        <View style={styles.proCard}>
          <Image source={APP_IMAGES.proLakshmi} style={styles.proAvatar} />
          <View style={{ flex: 1 }}>
            <Text style={styles.proName}>{booking.partnerName ?? 'Matching Nearest Pro...'}</Text>
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={14} color={C.instantAccent} />
              <Text style={styles.ratingText}>{ratingText}</Text>
              <Text style={styles.statusPill}>{booking.status}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.actionCircle, !canCallPartner && { opacity: 0.4 }]}
            disabled={!canCallPartner}
            onPress={() => {
              if (booking.partnerPhone) void Linking.openURL(`tel:+91${booking.partnerPhone}`);
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="call" size={18} color={C.brandPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCircle, { backgroundColor: C.brandPrimary }]}
            onPress={() => setShowChat((p) => !p)}
            activeOpacity={0.8}
          >
            <Ionicons name="chatbubble-ellipses" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* OTP / Rate / Rated / Cancelled Cards */}
        {booking.status === 'RATED' ? (
          <View style={styles.otpCard}>
            <Ionicons name="checkmark-circle" size={32} color={C.success} />
            <Text style={[styles.otpHeading, { marginTop: 8, marginBottom: 4, color: C.textPrimary }]}>
              Rated ★ {booking.ratingStars ?? stars}/5
            </Text>
            <Text style={styles.otpSub}>
              Thank you for reviewing {booking.partnerName ?? 'your Pro'}!
              {(booking.tipPaise ?? 0) > 0 ? ` Tip sent: ${formatINR(booking.tipPaise ?? 0)}` : ''}
            </Text>
          </View>
        ) : booking.status === 'CANCELLED' || booking.status === 'NO_PRO_FOUND' ? (
          <View style={styles.otpCard}>
            <Ionicons name="close-circle" size={30} color={C.danger} />
            <Text style={[styles.otpHeading, { marginTop: 8, marginBottom: 4, color: C.danger }]}>
              {booking.status === 'CANCELLED' ? 'Booking Cancelled' : 'No Available Pro Found'}
            </Text>
            <Text style={styles.otpSub}>Please place a new request anytime.</Text>
          </View>
        ) : booking.status === 'COMPLETED' ? (
          <View style={styles.otpCard}>
            <Text style={styles.otpHeading}>Service Completed! Rate {booking.partnerName ?? 'Pro'}</Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((s) => (
                <TouchableOpacity key={s} onPress={() => onChangeStars(s)}>
                  <Ionicons name={s <= stars ? 'star' : 'star-outline'} size={30} color={C.instantAccent} />
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.tipLabel}>100% Tip to Helper (Optional)</Text>
            <View style={styles.tipRow}>
              {[0, 20, 50, 100].map((amt) => (
                <TouchableOpacity
                  key={amt}
                  style={[styles.tipChip, tipRupees === amt && styles.tipChipActive]}
                  onPress={() => onChangeTipRupees(amt)}
                >
                  <Text style={[styles.tipChipText, tipRupees === amt && { color: '#FFFFFF' }]}>
                    {amt === 0 ? 'No tip' : `₹${amt}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={styles.submitRateBtn} onPress={onSubmitRating}>
              <Text style={styles.submitRateText}>Submit Rating & Save Favorite Pro</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.otpCard}>
            <Text style={styles.otpHeading}>
              {booking.status === 'IN_PROGRESS'
                ? 'Share Finish OTP once cleaning is done'
                : 'Share this OTP with your helper'}
            </Text>
            <View style={styles.otpBoxesRow}>
              {otpDigits.map((digit, i) => (
                <View key={i} style={styles.otpBox}>
                  <Text style={styles.otpDigit}>{digit}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.otpSub}>
              {booking.status === 'IN_PROGRESS'
                ? 'Inspect rooms before sharing finish code'
                : 'Share only when they arrive at your doorstep'}
            </Text>
          </View>
        )}

        {/* Inline Chat Drawer */}
        {showChat ? (
          <View style={styles.chatBox}>
            <Text style={styles.chatTitle}>Chat with {booking.partnerName ?? 'Pro'}</Text>
            {messages.length === 0 ? (
              <Text style={styles.chatEmpty}>No messages yet. Share gate or floor details here.</Text>
            ) : (
              messages.map((m) => (
                <View
                  key={m.id}
                  style={[styles.chatBubble, m.senderRole === 'customer' ? styles.chatMine : styles.chatTheirs]}
                >
                  <Text style={styles.chatBody}>{m.body}</Text>
                </View>
              ))
            )}
            <View style={styles.chatInputRow}>
              <TextInput
                style={styles.chatInput}
                value={chatText}
                onChangeText={onChangeChatText}
                placeholder="Type message..."
              />
              <TouchableOpacity style={styles.chatSendBtn} onPress={onSendMessage}>
                <Ionicons name="send" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* Booking Details Expandable Row */}
        <TouchableOpacity style={styles.detailsRow} onPress={() => setShowDetails((p) => !p)} activeOpacity={0.8}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name="receipt-outline" size={20} color={C.brandPrimary} />
            <Text style={styles.detailsTitle}>Booking Details</Text>
          </View>
          <Ionicons name={showDetails ? 'chevron-down' : 'chevron-forward'} size={18} color={C.textMuted} />
        </TouchableOpacity>

        {showDetails ? (
          <View style={styles.detailsBody}>
            <Text style={styles.detailLine}>Booking ID: {booking.id}</Text>
            <Text style={styles.detailLine}>
              Mode: {(booking.mode ?? 'scheduled').toUpperCase()}
              {booking.scheduledSlotLabel ? ` • ${booking.scheduledSlotLabel}` : ''}
            </Text>
            <Text style={styles.detailLine}>Total: {formatINR(booking.totalPaise ?? 0)}</Text>
            <Text style={styles.detailLine}>Address: {(booking.address ?? currentAddress).fullAddress}</Text>
            {!isTerminal && booking.status !== 'IN_PROGRESS' ? (
              <TouchableOpacity style={styles.cancelBtn} onPress={onCancelBooking}>
                <Text style={styles.cancelBtnText}>Cancel Booking</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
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
  sosBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.dangerSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  sosText: { fontSize: 11, fontWeight: '800', color: C.danger },
  scrollContent: { padding: 16, paddingBottom: 40 },
  sosBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.dangerSoft,
    padding: 10,
    borderRadius: 12,
    marginBottom: 8,
  },
  sosBannerText: { fontSize: 12, fontWeight: '700', color: C.danger, flex: 1 },
  proCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.bgCanvas,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 16,
    padding: 14,
    marginTop: 14,
  },
  proAvatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.bgSurface },
  proName: { fontSize: 16, fontWeight: '800', color: C.textPrimary },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3, flexWrap: 'wrap' },
  ratingText: { fontSize: 12, fontWeight: '600', color: C.textSecondary },
  statusPill: {
    fontSize: 10,
    fontWeight: '800',
    color: C.brandPrimary,
    backgroundColor: C.brandPrimarySoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    marginLeft: 4,
  },
  actionCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.brandPrimarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpCard: {
    backgroundColor: C.bgSurface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    alignItems: 'center',
  },
  otpHeading: { fontSize: 13, fontWeight: '700', color: C.textSecondary, marginBottom: 12 },
  otpBoxesRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  otpBox: {
    width: 52,
    height: 56,
    borderRadius: 12,
    backgroundColor: C.bgCanvas,
    borderWidth: 1.5,
    borderColor: C.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpDigit: { fontSize: 24, fontWeight: '800', color: C.textPrimary },
  otpSub: { fontSize: 12, color: C.textMuted, textAlign: 'center' },
  starsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  tipLabel: { fontSize: 12, fontWeight: '700', color: C.textSecondary, marginBottom: 8 },
  tipRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  tipChip: {
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bgCanvas,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  tipChipActive: { backgroundColor: C.brandPrimary, borderColor: C.brandPrimary },
  tipChipText: { fontSize: 12, fontWeight: '700', color: C.textPrimary },
  submitRateBtn: {
    backgroundColor: C.brandPrimary,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  submitRateText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  chatBox: {
    backgroundColor: C.bgSurface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 12,
    marginTop: 12,
  },
  chatTitle: { fontSize: 13, fontWeight: '800', color: C.textPrimary, marginBottom: 8 },
  chatEmpty: { fontSize: 12, color: C.textMuted, marginBottom: 8 },
  chatBubble: { padding: 9, borderRadius: 10, marginBottom: 6, maxWidth: '82%' },
  chatMine: { alignSelf: 'flex-end', backgroundColor: C.brandPrimarySoft },
  chatTheirs: { alignSelf: 'flex-start', backgroundColor: C.bgCanvas, borderWidth: 1, borderColor: C.border },
  chatBody: { fontSize: 13, color: C.textPrimary },
  chatInputRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  chatInput: {
    flex: 1,
    backgroundColor: C.bgCanvas,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
  chatSendBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: C.brandPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.bgCanvas,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 14,
    marginTop: 12,
  },
  detailsTitle: { fontSize: 14, fontWeight: '700', color: C.textPrimary },
  detailsBody: {
    backgroundColor: C.bgSurface,
    borderWidth: 1,
    borderColor: C.border,
    borderTopWidth: 0,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    padding: 14,
    gap: 5,
  },
  detailLine: { fontSize: 12, color: C.textSecondary },
  cancelBtn: {
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: C.dangerSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  cancelBtnText: { fontSize: 12, fontWeight: '700', color: C.danger },
});
