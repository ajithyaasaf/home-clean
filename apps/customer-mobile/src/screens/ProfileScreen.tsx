import React, { useEffect, useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '../components/AppIcon';
import { APP_IMAGES } from '../assets';
import { designTokens } from '@home-clean/shared';
import type { AddressItem, LanguageCode, PlaceSuggestion, UserProfile, ZoneItem } from '../types';

const C = designTokens.colors;

interface ProfileScreenProps {
  token: string | null;
  phone: string;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  activeZone: ZoneItem | null;
  profile: UserProfile;
  completedBookingsCount: number;
  onSaveProfile: (updated: Partial<UserProfile>) => Promise<boolean>;
  addresses: AddressItem[];
  selectedAddressId: string;
  onSelectAddress: (id: string) => void;
  placeQuery: string;
  suggestions: PlaceSuggestion[];
  onPlaceSearch: (text: string) => void;
  onSelectPlace: (place: PlaceSuggestion) => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export function ProfileScreen({
  token,
  phone,
  language,
  onChangeLanguage,
  activeZone,
  profile,
  completedBookingsCount,
  onSaveProfile,
  addresses,
  selectedAddressId,
  onSelectAddress,
  placeQuery,
  suggestions,
  onPlaceSearch,
  onSelectPlace,
  onOpenLogin,
  onLogout,
}: ProfileScreenProps) {
  const [infoModal, setInfoModal] = useState<'safety' | 'terms' | null>(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [firstName, setFirstName] = useState(profile.name.split(' ')[0] || 'Customer');
  const [lastName, setLastName] = useState(profile.name.split(' ').slice(1).join(' ') || '');
  const [email, setEmail] = useState(profile.email || '');
  const [saveToast, setSaveToast] = useState<string | null>(null);

  useEffect(() => {
    setFirstName(profile.name.split(' ')[0] || 'Customer');
    setLastName(profile.name.split(' ').slice(1).join(' ') || '');
    setEmail(profile.email || '');
  }, [profile.name, profile.email]);

  const isTa = language === 'ta';

  async function handleSaveProfileDetails() {
    if (!token) {
      onOpenLogin();
      return;
    }
    const ok = await onSaveProfile({
      name: `${firstName.trim()} ${lastName.trim()}`.trim(),
      email: email.trim(),
    });
    setIsEditingName(false);
    setSaveToast(ok ? 'Saved to account' : 'Could not save to server');
    setTimeout(() => setSaveToast(null), 2500);
  }

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.topHeader}>
        <Text style={styles.pageTitle}>{isTa ? 'என் சுயவிவரம்' : 'My Profile'}</Text>
        <TouchableOpacity
          style={styles.langPill}
          onPress={() => onChangeLanguage(language === 'en' ? 'ta' : 'en')}
          activeOpacity={0.8}
        >
          <Ionicons name="globe-outline" size={14} color={C.brandPrimary} />
          <Text style={styles.langPillText}>{language === 'en' ? 'தமிழ்' : 'English'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.userCard}>
        <View style={styles.avatarWrap}>
          <Image source={APP_IMAGES.userAvatarDefault} style={styles.avatarImg} resizeMode="cover" />
          <View style={styles.verifiedBadge}>
            <Ionicons name="checkmark" size={11} color="#FFFFFF" />
          </View>
        </View>

        <View style={styles.userInfo}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={styles.userName}>{token ? profile.name : 'Guest Customer'}</Text>
            {token ? (
              <TouchableOpacity onPress={() => setIsEditingName((p) => !p)}>
                <Ionicons name="create-outline" size={16} color={C.brandPrimary} />
              </TouchableOpacity>
            ) : null}
          </View>

          <Text style={styles.userPhone}>
            {token ? `+91 ${phone}` : 'Sign in to sync addresses & bookings'}
          </Text>

          <View style={styles.userMetaRow}>
            <View style={styles.ratingBadge}>
              <Ionicons name="checkmark-done" size={11} color="#D97706" />
              <Text style={styles.ratingText}>{completedBookingsCount} completed visits</Text>
            </View>
            <Text style={styles.hubCityText}>• {activeZone?.name ?? 'Tamil Nadu Hub'}</Text>
          </View>
        </View>

        {token ? (
          <TouchableOpacity style={styles.signOutBtn} onPress={onLogout}>
            <Ionicons name="log-out-outline" size={16} color={C.danger} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.signInBtn} onPress={onOpenLogin}>
            <Text style={styles.signInBtnText}>Sign In</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Account Details Form */}
      <View style={styles.sectionBox}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>{isTa ? 'உங்கள் விவரங்கள்' : 'Account Details'}</Text>
          {isEditingName ? (
            <TouchableOpacity onPress={() => void handleSaveProfileDetails()}>
              <Text style={styles.saveActionText}>Save</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => {
                if (!token) onOpenLogin();
                else setIsEditingName(true);
              }}
            >
              <Text style={styles.editActionText}>{isTa ? 'திருத்து' : 'Edit'}</Text>
            </TouchableOpacity>
          )}
        </View>

        {isEditingName ? (
          <View style={styles.editForm}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>First Name</Text>
              <TextInput
                style={styles.textInput}
                value={firstName}
                onChangeText={setFirstName}
                placeholder="Enter first name"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Last Name (Optional)</Text>
              <TextInput
                style={styles.textInput}
                value={lastName}
                onChangeText={setLastName}
                placeholder="Enter last name"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email for GST & Invoices (Optional)</Text>
              <TextInput
                style={styles.textInput}
                value={email}
                onChangeText={setEmail}
                placeholder="name@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>
        ) : (
          <View style={styles.detailsList}>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Full Name</Text>
              <Text style={styles.detailVal}>{token ? profile.name : 'Guest Customer'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Registered Mobile</Text>
              <Text style={styles.detailVal}>{token ? `+91 ${phone}` : 'Not signed in'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Invoice Email</Text>
              <Text style={styles.detailVal}>{profile.email || 'Not set'}</Text>
            </View>
          </View>
        )}

        <View style={styles.whatsappRow}>
          <View style={styles.whatsappIconCircle}>
            <Ionicons name="logo-whatsapp" size={18} color="#16A34A" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.whatsappTitle}>Booking & Arrival Alerts</Text>
            <Text style={styles.whatsappSub}>Receive helper arrival alerts and job updates</Text>
          </View>
          <Switch
            value={profile.whatsappOptIn}
            onValueChange={(val) => {
              if (!token) {
                onOpenLogin();
                return;
              }
              void onSaveProfile({ whatsappOptIn: val });
            }}
            trackColor={{ false: '#E2E8F0', true: C.brandPrimary }}
            thumbColor="#FFFFFF"
          />
        </View>

        {saveToast ? (
          <View style={styles.saveToast}>
            <Ionicons name="checkmark-circle" size={14} color="#059669" />
            <Text style={styles.saveToastText}>{saveToast}</Text>
          </View>
        ) : null}
      </View>

      {/* Saved Addresses Section */}
      <View style={styles.sectionBox}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>{isTa ? 'சேமித்த முகவரிகள்' : 'Saved Addresses'}</Text>
          <Text style={styles.addrCountBadge}>{addresses.length} Saved</Text>
        </View>

        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color={C.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search apartment, street or gate..."
            value={placeQuery}
            onChangeText={onPlaceSearch}
          />
        </View>

        {suggestions.map((s) => (
          <TouchableOpacity key={s.placeId} style={styles.suggestionRow} onPress={() => onSelectPlace(s)}>
            <Ionicons name="location" size={16} color={C.brandPrimary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.suggMain}>{s.mainText}</Text>
              <Text style={styles.suggSub}>{s.secondaryText}</Text>
            </View>
          </TouchableOpacity>
        ))}

        {addresses.map((addr) => {
          const isSelected = selectedAddressId === addr.id;
          return (
            <TouchableOpacity
              key={addr.id}
              style={[styles.addrCard, isSelected && styles.addrCardActive]}
              onPress={() => onSelectAddress(addr.id)}
              activeOpacity={0.8}
            >
              <View style={styles.addrIconBox}>
                <Ionicons
                  name={addr.label.toLowerCase() === 'home' ? 'home' : 'business'}
                  size={16}
                  color={isSelected ? C.brandPrimary : C.textSecondary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.addrLabel}>{addr.label}</Text>
                  {isSelected ? (
                    <View style={styles.defaultPill}>
                      <Text style={styles.defaultPillText}>Selected</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.addrFull}>{addr.fullAddress}</Text>
                {addr.apartmentGateNote ? (
                  <Text style={styles.addrNote}>Note: {addr.apartmentGateNote}</Text>
                ) : null}
              </View>
              <Ionicons
                name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                size={18}
                color={isSelected ? C.brandPrimary : C.textMuted}
              />
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Safety & Preferences */}
      <View style={styles.sectionBox}>
        <Text style={styles.sectionTitle}>{isTa ? 'பாதுகாப்பு & ஆதரவு' : 'Safety & Preferences'}</Text>
        <TouchableOpacity style={styles.prefRow} onPress={() => setInfoModal('safety')}>
          <Ionicons name="shield-checkmark-outline" size={18} color={C.brandPrimary} />
          <Text style={styles.prefText}>Safety & Background Verification Policy</Text>
          <Ionicons name="chevron-forward" size={16} color={C.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.prefRow} onPress={() => setInfoModal('terms')}>
          <Ionicons name="document-text-outline" size={18} color={C.brandPrimary} />
          <Text style={styles.prefText}>Terms of Service & Privacy Policy</Text>
          <Ionicons name="chevron-forward" size={16} color={C.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.prefRow} onPress={() => void Linking.openURL('tel:+914440001234')}>
          <Ionicons name="help-buoy-outline" size={18} color={C.brandPrimary} />
          <Text style={styles.prefText}>24×7 Operations Support (+91 44 4000 1234)</Text>
          <Ionicons name="chevron-forward" size={16} color={C.textMuted} />
        </TouchableOpacity>
      </View>

      <Text style={styles.versionFooter}>HomeClean v1.2.0 • Tamil Nadu Edition</Text>

      <Modal visible={infoModal !== null} transparent animationType="slide" onRequestClose={() => setInfoModal(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {infoModal === 'safety' ? 'Safety & KYC Verification' : 'Terms & Privacy'}
              </Text>
              <TouchableOpacity onPress={() => setInfoModal(null)}>
                <Ionicons name="close" size={20} color={C.textPrimary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalBodyText}>
              {infoModal === 'safety'
                ? 'Every HomeClean Pro completes government Aadhaar KYC, police background verification, and in-person hygiene training before going online. All visits require your 4-digit Start and Finish OTPs and feature 24×7 live SOS monitoring.'
                : 'Bookings follow flat per-chore pricing in Chennai and Coimbatore micro-hubs. Customer addresses and visit messages are used strictly for dispatching and completing home cleaning bookings.'}
            </Text>
            <TouchableOpacity style={styles.modalCta} onPress={() => setInfoModal(null)}>
              <Text style={styles.modalCtaText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 110, backgroundColor: C.bgCanvas },
  topHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: C.textPrimary },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.brandPrimarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  langPillText: { fontSize: 12, fontWeight: '700', color: C.brandPrimary },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.bgSurface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 14,
  },
  avatarWrap: {
    position: 'relative',
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: C.brandPrimarySoft,
  },
  avatarImg: { width: '100%', height: '100%', borderRadius: 30 },
  verifiedBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  userInfo: { flex: 1 },
  userName: { fontSize: 17, fontWeight: '800', color: C.textPrimary },
  userPhone: { fontSize: 12, color: C.textSecondary, marginTop: 2 },
  userMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, flexWrap: 'wrap' },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  ratingText: { fontSize: 10, fontWeight: '700', color: '#92400E' },
  hubCityText: { fontSize: 11, color: C.textMuted },
  signOutBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInBtn: { backgroundColor: C.brandPrimary, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  signInBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  sectionBox: {
    backgroundColor: C.bgSurface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 14,
  },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: C.textPrimary },
  editActionText: { fontSize: 13, fontWeight: '700', color: C.brandPrimary },
  saveActionText: { fontSize: 13, fontWeight: '800', color: '#059669' },
  editForm: { gap: 10 },
  inputGroup: { gap: 4 },
  inputLabel: { fontSize: 11, fontWeight: '700', color: C.textSecondary, textTransform: 'uppercase' },
  textInput: {
    backgroundColor: C.bgCanvas,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: C.textPrimary,
  },
  detailsList: { gap: 8 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  detailKey: { fontSize: 12, color: C.textSecondary },
  detailVal: { fontSize: 13, fontWeight: '700', color: C.textPrimary },
  whatsappRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F0FDF4',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginTop: 10,
  },
  whatsappIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whatsappTitle: { fontSize: 12, fontWeight: '700', color: '#15803D' },
  whatsappSub: { fontSize: 10, color: '#166534', marginTop: 1 },
  saveToast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#D1FAE5',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginTop: 8,
  },
  saveToastText: { fontSize: 11, fontWeight: '700', color: '#065F46' },
  addrCountBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: C.textSecondary,
    backgroundColor: C.bgCanvas,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.bgCanvas,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 10,
  },
  searchInput: { flex: 1, fontSize: 12, color: C.textPrimary },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  suggMain: { fontSize: 13, fontWeight: '700', color: C.textPrimary },
  suggSub: { fontSize: 11, color: C.textSecondary },
  addrCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: C.bgCanvas,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    padding: 10,
    marginTop: 8,
  },
  addrCardActive: { borderColor: C.brandPrimary, backgroundColor: '#F0F9FF' },
  addrIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: C.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addrLabel: { fontSize: 13, fontWeight: '800', color: C.textPrimary },
  defaultPill: { backgroundColor: C.brandPrimarySoft, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6 },
  defaultPillText: { fontSize: 10, fontWeight: '800', color: C.brandPrimary },
  addrFull: { fontSize: 12, color: C.textSecondary, marginTop: 2 },
  addrNote: { fontSize: 11, color: '#B45309', marginTop: 2 },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  prefText: { flex: 1, fontSize: 13, fontWeight: '600', color: C.textPrimary },
  versionFooter: { textAlign: 'center', fontSize: 11, color: C.textMuted, marginTop: 6 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: C.bgCanvas,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    gap: 12,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 18, fontWeight: '800', color: C.textPrimary },
  modalBodyText: { fontSize: 13, color: C.textSecondary, lineHeight: 20 },
  modalCta: {
    backgroundColor: C.brandPrimary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  modalCtaText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
