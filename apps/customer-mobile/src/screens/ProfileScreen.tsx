import React, { useState } from 'react';
import {
  Image,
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
import { designTokens, formatINR } from '@home-clean/shared';
import type { AddressItem, PlaceSuggestion, UserProfile } from '../types';

const C = designTokens.colors;

interface ProfileScreenProps {
  token: string | null;
  phone: string;
  profile: UserProfile;
  onUpdateProfile: (updated: Partial<UserProfile>) => void;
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
  profile,
  onUpdateProfile,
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
  const [walletModalVisible, setWalletModalVisible] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('250');
  const [language, setLanguage] = useState<'en' | 'ta'>('en');
  const [isEditingName, setIsEditingName] = useState(false);
  const [firstName, setFirstName] = useState(profile.name.split(' ')[0] || 'Ajith');
  const [lastName, setLastName] = useState(profile.name.split(' ')[1] || 'Kumar');
  const [email, setEmail] = useState(profile.email || 'ajith@example.com');
  const [saveToast, setSaveToast] = useState(false);

  function handleAddMoney(amountRupees: number) {
    const additionalPaise = amountRupees * 100;
    // 5% cashback bonus
    const bonusPaise = Math.round(additionalPaise * 0.05);
    onUpdateProfile({
      walletBalancePaise: profile.walletBalancePaise + additionalPaise + bonusPaise,
    });
    setWalletModalVisible(false);
  }

  function handleSaveProfileDetails() {
    onUpdateProfile({
      name: `${firstName.trim()} ${lastName.trim()}`.trim(),
      email: email.trim(),
    });
    setIsEditingName(false);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);
  }

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Top Header */}
      <View style={styles.topHeader}>
        <Text style={styles.pageTitle}>My Profile</Text>
        <TouchableOpacity
          style={styles.langPill}
          onPress={() => setLanguage((prev) => (prev === 'en' ? 'ta' : 'en'))}
          activeOpacity={0.8}
        >
          <Ionicons name="globe-outline" size={14} color={C.brandPrimary} />
          <Text style={styles.langPillText}>{language === 'en' ? 'தமிழ்' : 'English'}</Text>
        </TouchableOpacity>
      </View>

      {/* User Info Card with 3D Avatar */}
      <View style={styles.userCard}>
        <View style={styles.avatarWrap}>
          <Image
            source={APP_IMAGES.userAvatarDefault}
            style={styles.avatarImg}
            resizeMode="cover"
          />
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
            {token ? `+91 ${phone}` : 'Sign in to access addresses & wallet'}
          </Text>

          <View style={styles.userMetaRow}>
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={11} color="#D97706" />
              <Text style={styles.ratingText}>4.9 (18 visits)</Text>
            </View>
            <Text style={styles.hubCityText}>• Chennai Velachery Hub</Text>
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

      {/* HomeClean Money / Digital Wallet Card (Direct Pronto Match) */}
      <View style={styles.walletCard}>
        <View style={styles.walletHeader}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.walletLabel}>HomeClean Money</Text>
              <View style={styles.cashbackBadge}>
                <Text style={styles.cashbackBadgeText}>5% Extra</Text>
              </View>
            </View>
            <Text style={styles.walletBalance}>
              {formatINR(profile.walletBalancePaise)}
            </Text>
            <Text style={styles.walletSub}>
              Enjoy 1-tap checkout & coin cashback on all services
            </Text>
          </View>

          <Image
            source={APP_IMAGES.badgeWalletCoins}
            style={styles.walletBadgeImg}
            resizeMode="contain"
          />
        </View>

        {/* Quick Top-up Chips */}
        <View style={styles.rechargeRow}>
          {[250, 500, 1000].map((amt) => (
            <TouchableOpacity
              key={amt}
              style={styles.rechargeChip}
              onPress={() => handleAddMoney(amt)}
              activeOpacity={0.8}
            >
              <Text style={styles.chipAmt}>₹{amt}</Text>
              <Text style={styles.chipBonus}>+₹{amt * 0.05}</Text>
            </TouchableOpacity>
          ))}

          <TouchableOpacity
            style={styles.addMoneyCta}
            onPress={() => setWalletModalVisible(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={16} color="#FFFFFF" />
            <Text style={styles.addMoneyText}>Top Up</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* "Help Us Know You Better" Form (Pronto Exact Match) */}
      <View style={styles.sectionBox}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Help Us Know You Better</Text>
          {isEditingName ? (
            <TouchableOpacity onPress={handleSaveProfileDetails}>
              <Text style={styles.saveActionText}>Save</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => setIsEditingName(true)}>
              <Text style={styles.editActionText}>Edit</Text>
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
              <Text style={styles.detailVal}>{profile.name || 'Not set'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Registered Mobile</Text>
              <Text style={styles.detailVal}>+91 {phone}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Invoice Email</Text>
              <Text style={styles.detailVal}>{profile.email || 'Not set'}</Text>
            </View>
          </View>
        )}

        {/* WhatsApp Updates Toggle */}
        <View style={styles.whatsappRow}>
          <View style={styles.whatsappIconCircle}>
            <Ionicons name="logo-whatsapp" size={18} color="#16A34A" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.whatsappTitle}>Get updates on WhatsApp</Text>
            <Text style={styles.whatsappSub}>
              Receive helper arrival alerts and job receipts instantly
            </Text>
          </View>
          <Switch
            value={profile.whatsappOptIn}
            onValueChange={(val) => onUpdateProfile({ whatsappOptIn: val })}
            trackColor={{ false: '#E2E8F0', true: C.brandPrimary }}
            thumbColor="#FFFFFF"
          />
        </View>

        {saveToast ? (
          <View style={styles.saveToast}>
            <Ionicons name="checkmark-circle" size={14} color="#059669" />
            <Text style={styles.saveToastText}>Profile updated successfully</Text>
          </View>
        ) : null}
      </View>

      {/* Saved Addresses Section */}
      <View style={styles.sectionBox}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Saved Addresses</Text>
          <Text style={styles.addrCountBadge}>{addresses.length} Saved</Text>
        </View>

        {/* Address Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color={C.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search apartment, street or gate in Chennai..."
            value={placeQuery}
            onChangeText={onPlaceSearch}
          />
        </View>

        {suggestions.map((s) => (
          <TouchableOpacity
            key={s.placeId}
            style={styles.suggestionRow}
            onPress={() => onSelectPlace(s)}
          >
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

      {/* Safety, Emergency SOS & Legal */}
      <View style={styles.sectionBox}>
        <Text style={styles.sectionTitle}>Safety & Preferences</Text>
        <TouchableOpacity style={styles.prefRow}>
          <Ionicons name="shield-checkmark-outline" size={18} color={C.brandPrimary} />
          <Text style={styles.prefText}>Safety & Background Verification Policy</Text>
          <Ionicons name="chevron-forward" size={16} color={C.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.prefRow}>
          <Ionicons name="document-text-outline" size={18} color={C.brandPrimary} />
          <Text style={styles.prefText}>Terms of Service & Privacy Policy</Text>
          <Ionicons name="chevron-forward" size={16} color={C.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.prefRow}>
          <Ionicons name="help-buoy-outline" size={18} color={C.brandPrimary} />
          <Text style={styles.prefText}>24×7 Operations Support (+91 44 4000 1234)</Text>
          <Ionicons name="chevron-forward" size={16} color={C.textMuted} />
        </TouchableOpacity>
      </View>

      <Text style={styles.versionFooter}>HomeClean v1.2.0 • Tamil Nadu Edition</Text>

      {/* Wallet Top-Up Modal */}
      <Modal visible={walletModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Money to Wallet</Text>
              <TouchableOpacity onPress={() => setWalletModalVisible(false)}>
                <Ionicons name="close" size={20} color={C.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.bonusBanner}>
              <Ionicons name="gift" size={16} color="#059669" />
              <Text style={styles.bonusBannerText}>Get 5% instant cashback on ₹250 or more!</Text>
            </View>

            <Text style={styles.inputLabel}>Enter Amount</Text>
            <View style={styles.amountInputRow}>
              <Text style={styles.rupeeSymbol}>₹</Text>
              <TextInput
                style={styles.amountInput}
                value={topUpAmount}
                onChangeText={setTopUpAmount}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.quickAmtRow}>
              {[250, 500, 1000, 2000].map((amt) => (
                <TouchableOpacity
                  key={amt}
                  style={[
                    styles.quickAmtChip,
                    topUpAmount === String(amt) && styles.quickAmtChipActive,
                  ]}
                  onPress={() => setTopUpAmount(String(amt))}
                >
                  <Text
                    style={[
                      styles.quickAmtText,
                      topUpAmount === String(amt) && styles.quickAmtTextActive,
                    ]}
                  >
                    ₹{amt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.modalCta}
              onPress={() => handleAddMoney(Number(topUpAmount) || 250)}
              activeOpacity={0.88}
            >
              <Text style={styles.modalCtaText}>
                Pay ₹{topUpAmount || '0'} via UPI
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 110,
    backgroundColor: C.bgCanvas,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: C.textPrimary,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.brandPrimarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  langPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.brandPrimary,
  },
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
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
  },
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
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 17,
    fontWeight: '800',
    color: C.textPrimary,
  },
  userPhone: {
    fontSize: 12,
    color: C.textSecondary,
    marginTop: 2,
  },
  userMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  ratingText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#92400E',
  },
  hubCityText: {
    fontSize: 11,
    color: C.textMuted,
  },
  signOutBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInBtn: {
    backgroundColor: C.brandPrimary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  signInBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  walletCard: {
    backgroundColor: '#0F172A',
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  walletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  walletLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cashbackBadge: {
    backgroundColor: '#065F46',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  cashbackBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#34D399',
  },
  walletBalance: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 4,
  },
  walletSub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 3,
    lineHeight: 15,
  },
  walletBadgeImg: {
    width: 72,
    height: 72,
  },
  rechargeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  rechargeChip: {
    flex: 1,
    backgroundColor: '#1E293B',
    paddingVertical: 7,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#475569',
  },
  chipAmt: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  chipBonus: {
    fontSize: 10,
    fontWeight: '700',
    color: '#38BDF8',
  },
  addMoneyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.brandPrimary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addMoneyText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sectionBox: {
    backgroundColor: C.bgSurface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: C.textPrimary,
  },
  editActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: C.brandPrimary,
  },
  saveActionText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#059669',
  },
  editForm: {
    gap: 10,
  },
  inputGroup: {
    gap: 4,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: C.textSecondary,
    textTransform: 'uppercase',
  },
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
  detailsList: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  detailKey: {
    fontSize: 12,
    color: C.textSecondary,
  },
  detailVal: {
    fontSize: 13,
    fontWeight: '700',
    color: C.textPrimary,
  },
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
  whatsappTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D',
  },
  whatsappSub: {
    fontSize: 10,
    color: '#166534',
    marginTop: 1,
  },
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
  saveToastText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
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
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: C.textPrimary,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  suggMain: {
    fontSize: 13,
    fontWeight: '700',
    color: C.textPrimary,
  },
  suggSub: {
    fontSize: 11,
    color: C.textSecondary,
  },
  addrCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: C.bgCanvas,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 8,
  },
  addrCardActive: {
    borderColor: C.brandPrimary,
    backgroundColor: C.brandPrimarySoft,
  },
  addrIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addrLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: C.textPrimary,
  },
  defaultPill: {
    backgroundColor: C.brandPrimary,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  defaultPillText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  addrFull: {
    fontSize: 11,
    color: C.textSecondary,
    marginTop: 1,
  },
  addrNote: {
    fontSize: 10,
    fontWeight: '600',
    color: C.brandPrimary,
    marginTop: 2,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  prefText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: C.textPrimary,
  },
  versionFooter: {
    textAlign: 'center',
    fontSize: 11,
    color: C.textMuted,
    marginTop: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: C.bgSurface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 36,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: C.textPrimary,
  },
  bonusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#D1FAE5',
    padding: 10,
    borderRadius: 10,
    marginBottom: 16,
  },
  bonusBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#065F46',
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.bgCanvas,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: C.brandPrimary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 12,
  },
  rupeeSymbol: {
    fontSize: 24,
    fontWeight: '800',
    color: C.brandPrimary,
    marginRight: 6,
  },
  amountInput: {
    fontSize: 24,
    fontWeight: '800',
    color: C.textPrimary,
    flex: 1,
  },
  quickAmtRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  quickAmtChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    backgroundColor: C.bgCanvas,
  },
  quickAmtChipActive: {
    backgroundColor: C.brandPrimarySoft,
    borderColor: C.brandPrimary,
  },
  quickAmtText: {
    fontSize: 13,
    fontWeight: '700',
    color: C.textPrimary,
  },
  quickAmtTextActive: {
    color: C.brandPrimary,
  },
  modalCta: {
    backgroundColor: C.brandPrimary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalCtaText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
