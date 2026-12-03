import React, { useState } from 'react';
import {
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '../components/AppIcon';
import { designTokens } from '@home-clean/shared';
import type { AddressItem, PlaceSuggestion } from '../types';

const C = designTokens.colors;

export function HelpScreen({
  onTriggerSos,
  sosFeedback,
}: {
  onTriggerSos: () => void;
  sosFeedback?: string | null;
}) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const faqs = [
    {
      q: 'Do I need to provide cleaning supplies?',
      a: 'Yes. Your HomeClean Pro uses your home supplies—please keep a broom, mop, and floor/bathroom cleaner ready.',
    },
    {
      q: 'Are HomeClean Pros background-verified?',
      a: 'Every Pro undergoes Aadhaar & police verification, in-person training, and hygiene checks before onboarding.',
    },
    {
      q: 'How does the 4-digit Start & Finish OTP work?',
      a: 'Share the Start OTP only when the Pro arrives at your doorstep, and share the Finish OTP once you inspect the completed work.',
    },
  ];

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <Text style={styles.heading}>Help & Safety</Text>

      <View style={styles.sosBanner}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sosTitle}>24×7 Safety & Support</Text>
          <Text style={styles.sosSub}>
            Need urgent help during an active visit? Alert our Chennai ops team immediately.
          </Text>
        </View>
        <TouchableOpacity style={styles.sosCta} onPress={onTriggerSos}>
          <Ionicons name="warning" size={16} color="#FFFFFF" />
          <Text style={styles.sosCtaText}>SOS</Text>
        </TouchableOpacity>
      </View>

      {sosFeedback ? (
        <View style={[styles.card, { borderColor: C.danger, backgroundColor: C.dangerSoft }]}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: C.danger }}>{sosFeedback}</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <TouchableOpacity
          style={styles.contactRow}
          onPress={() => void Linking.openURL('tel:+914440001234')}
        >
          <Ionicons name="call-outline" size={20} color={C.brandPrimary} />
          <Text style={styles.contactText}>Call Support (+91 44 4000 1234)</Text>
          <Ionicons name="chevron-forward" size={18} color={C.textMuted} />
        </TouchableOpacity>
      </View>

      <Text style={styles.subHeading}>Frequently Asked Questions</Text>
      {faqs.map((item, idx) => {
        const open = openFaq === idx;
        return (
          <TouchableOpacity
            key={item.q}
            style={styles.faqCard}
            onPress={() => setOpenFaq(open ? null : idx)}
            activeOpacity={0.8}
          >
            <View style={styles.faqHeader}>
              <Text style={styles.faqQ}>{item.q}</Text>
              <Ionicons
                name={open ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={C.textSecondary}
              />
            </View>
            {open ? <Text style={styles.faqA}>{item.a}</Text> : null}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export { ProfileScreen } from './ProfileScreen';

interface OtpLoginModalProps {
  visible: boolean;
  phone: string;
  otp: string;
  authError: string | null;
  busy: boolean;
  onChangePhone: (p: string) => void;
  onChangeOtp: (o: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function OtpLoginModal({
  visible,
  phone,
  otp,
  authError,
  busy,
  onChangePhone,
  onChangeOtp,
  onSubmit,
  onClose,
}: OtpLoginModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Sign in to Continue</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={C.textPrimary} />
            </TouchableOpacity>
          </View>
          <Text style={styles.modalSub}>
            Enter your mobile number to confirm your booking and receive your 4-digit Start OTP.
          </Text>

          <TextInput
            style={styles.modalInput}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={onChangePhone}
            placeholder="10-digit mobile number"
            maxLength={10}
          />
          <TextInput
            style={styles.modalInput}
            keyboardType="number-pad"
            value={otp}
            onChangeText={onChangeOtp}
            placeholder="OTP (dev: 123456)"
            maxLength={6}
          />
          {authError ? <Text style={styles.modalErr}>{authError}</Text> : null}

          <TouchableOpacity style={styles.modalCta} onPress={onSubmit} disabled={busy}>
            <Text style={styles.modalCtaText}>
              {busy ? 'Verifying...' : 'Verify & Continue'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 16, paddingBottom: 100 },
  heading: { fontSize: 22, fontWeight: '800', color: C.textPrimary, marginBottom: 14 },
  subHeading: { fontSize: 15, fontWeight: '800', color: C.textPrimary, marginTop: 8, marginBottom: 10 },
  sosBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.dangerSoft,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  sosTitle: { fontSize: 14, fontWeight: '800', color: C.danger },
  sosSub: { fontSize: 12, color: C.textPrimary, marginTop: 2 },
  sosCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.danger,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  sosCtaText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  card: {
    backgroundColor: C.bgCanvas,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  contactText: { flex: 1, fontSize: 14, fontWeight: '700', color: C.textPrimary },
  faqCard: {
    backgroundColor: C.bgCanvas,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
  },
  faqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  faqQ: { fontSize: 14, fontWeight: '700', color: C.textPrimary, flex: 1 },
  faqA: { fontSize: 13, color: C.textSecondary, marginTop: 8, lineHeight: 19 },
  accountRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: C.brandPrimarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountTitle: { fontSize: 16, fontWeight: '800', color: C.textPrimary },
  accountSub: { fontSize: 12, color: C.textSecondary, marginTop: 2 },
  loginBtn: {
    backgroundColor: C.brandPrimary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  loginBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  logoutBtn: {
    backgroundColor: C.bgSurface,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  logoutText: { color: C.textPrimary, fontWeight: '700', fontSize: 12 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.bgSurface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: C.textPrimary },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  suggMain: { fontSize: 13, fontWeight: '700', color: C.textPrimary },
  suggSub: { fontSize: 11, color: C.textSecondary },
  activeAddrCard: { borderColor: C.brandPrimary, borderWidth: 1.5 },
  addrLabel: { fontSize: 14, fontWeight: '800', color: C.textPrimary },
  addrFull: { fontSize: 12, color: C.textSecondary, marginTop: 2 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: C.bgCanvas,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    gap: 10,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 18, fontWeight: '800', color: C.textPrimary },
  modalSub: { fontSize: 13, color: C.textSecondary, marginBottom: 4 },
  modalInput: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    backgroundColor: C.bgSurface,
  },
  modalErr: { fontSize: 12, color: C.danger, fontWeight: '600' },
  modalCta: {
    backgroundColor: C.brandPrimary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  modalCtaText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
