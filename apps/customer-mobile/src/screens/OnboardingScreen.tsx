import React, { useState } from 'react';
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
import { APP_IMAGES } from '../assets';
import { designTokens } from '@home-clean/shared';

const C = designTokens.colors;

interface OnboardingScreenProps {
  onSelectZone: (zone: { id: string; name: string; city: string; address: string; lat: number; lng: number }) => void;
  onSkip?: () => void;
}

const SERVICEABLE_HUBS = [
  {
    id: 'zone_chn_velachery',
    name: 'Velachery Hub',
    city: 'Chennai',
    address: 'Ceebros Park, Velachery Main Rd, Chennai',
    tag: '⚡ 15-min Instant',
    lat: 12.976,
    lng: 80.221,
  },
  {
    id: 'zone_chn_omr',
    name: 'OMR - Thoraipakkam Hub',
    city: 'Chennai',
    address: 'PTC Quarters, OMR IT Expressway, Chennai',
    tag: '⚡ 15-min Instant',
    lat: 12.935,
    lng: 80.231,
  },
  {
    id: 'zone_chn_anna_nagar',
    name: 'Anna Nagar Hub',
    city: 'Chennai',
    address: '2nd Avenue, Anna Nagar West, Chennai',
    tag: '⚡ 15-min Instant',
    lat: 13.085,
    lng: 80.21,
  },
  {
    id: 'zone_cbe_rs_puram',
    name: 'RS Puram Hub',
    city: 'Coimbatore',
    address: 'DB Road, RS Puram, Coimbatore',
    tag: '⚡ 15-min Instant',
    lat: 11.008,
    lng: 76.953,
  },
  {
    id: 'zone_cbe_gandhipuram',
    name: 'Gandhipuram Hub',
    city: 'Coimbatore',
    address: 'Cross Cut Rd, Gandhipuram, Coimbatore',
    tag: '⚡ 15-min Instant',
    lat: 11.018,
    lng: 76.967,
  },
];

export function OnboardingScreen({ onSelectZone, onSkip }: OnboardingScreenProps) {
  const [showManualSearch, setShowManualSearch] = useState(false);
  const [query, setQuery] = useState('');
  const [detectingGps, setDetectingGps] = useState(false);

  function handleUseCurrentLocation() {
    setDetectingGps(true);
    setTimeout(() => {
      setDetectingGps(false);
      // Automatically snap to closest verified hub (Velachery)
      onSelectZone(SERVICEABLE_HUBS[0]!);
    }, 900);
  }

  const filteredHubs = SERVICEABLE_HUBS.filter(
    (h) =>
      h.name.toLowerCase().includes(query.toLowerCase()) ||
      h.city.toLowerCase().includes(query.toLowerCase()) ||
      h.address.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Top Bar with Skip */}
      <View style={styles.topBar}>
        <View style={styles.hubBadge}>
          <View style={styles.radarDot} />
          <Text style={styles.hubBadgeText}>Active in Chennai & Coimbatore</Text>
        </View>
        {onSkip ? (
          <TouchableOpacity onPress={onSkip} style={styles.skipBtn}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* 3D Isometric City Illustration */}
      <View style={styles.illustrationBox}>
        <Image
          source={APP_IMAGES.onboardingCity}
          style={styles.cityImage}
          resizeMode="contain"
        />
      </View>

      {/* Main Copy */}
      <View style={styles.copyBox}>
        <Text style={styles.title}>What's your location?</Text>
        <Text style={styles.subtitle}>
          We need your location to show you our 15-minute instant & scheduled home service hubs.
        </Text>
      </View>

      {/* Primary Action Buttons */}
      <View style={styles.actionCol}>
        <TouchableOpacity
          style={[styles.primaryBtn, detectingGps && { opacity: 0.8 }]}
          onPress={handleUseCurrentLocation}
          activeOpacity={0.88}
        >
          <Ionicons
            name={detectingGps ? 'hourglass-outline' : 'navigate'}
            size={18}
            color="#FFFFFF"
          />
          <Text style={styles.primaryBtnText}>
            {detectingGps ? 'Detecting Location...' : 'Use current location'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => setShowManualSearch((p) => !p)}
          activeOpacity={0.85}
        >
          <Ionicons name="search" size={17} color={C.brandPrimary} />
          <Text style={styles.secondaryBtnText}>
            {showManualSearch ? 'Hide location list' : 'Enter location manually'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Manual Hub Search / Selection Tray */}
      {showManualSearch ? (
        <View style={styles.hubSection}>
          <View style={styles.searchBar}>
            <Ionicons name="search-outline" size={16} color={C.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search Velachery, OMR, Anna Nagar, RS Puram..."
              value={query}
              onChangeText={setQuery}
              autoFocus
            />
            {query ? (
              <TouchableOpacity onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={16} color={C.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          <Text style={styles.hubHeader}>Serviceable Areas in Tamil Nadu</Text>
          {filteredHubs.map((hub) => (
            <TouchableOpacity
              key={hub.id}
              style={styles.hubRow}
              onPress={() => onSelectZone(hub)}
              activeOpacity={0.75}
            >
              <View style={styles.hubIconBox}>
                <Ionicons name="location" size={18} color={C.brandPrimary} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.hubName}>{hub.name}</Text>
                  <Text style={styles.hubTag}>{hub.tag}</Text>
                </View>
                <Text style={styles.hubAddress} numberOfLines={1}>
                  {hub.address}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={C.textMuted} />
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        /* Trust Badges Strip */
        <View style={styles.trustRow}>
          <View style={styles.trustItem}>
            <Ionicons name="flash-outline" size={16} color={C.brandPrimary} />
            <Text style={styles.trustText}>15-Min Instant</Text>
          </View>
          <View style={styles.trustDivider} />
          <View style={styles.trustItem}>
            <Ionicons name="shield-checkmark-outline" size={16} color={C.brandPrimary} />
            <Text style={styles.trustText}>Police Verified</Text>
          </View>
          <View style={styles.trustDivider} />
          <View style={styles.trustItem}>
            <Ionicons name="key-outline" size={16} color={C.brandPrimary} />
            <Text style={styles.trustText}>4-Digit Secure OTP</Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: C.bgCanvas,
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    marginBottom: 8,
  },
  hubBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.brandPrimarySoft,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 20,
  },
  radarDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  hubBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.brandPrimary,
  },
  skipBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
    color: C.textSecondary,
  },
  illustrationBox: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  cityImage: {
    width: '100%',
    height: 250,
  },
  copyBox: {
    alignItems: 'center',
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: C.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: C.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
  },
  actionCol: {
    gap: 12,
    marginBottom: 16,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: C.brandPrimary,
    paddingVertical: 15,
    borderRadius: 14,
    shadowColor: C.brandPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.bgSurface,
    borderWidth: 1.5,
    borderColor: C.brandPrimarySoft,
    paddingVertical: 14,
    borderRadius: 14,
  },
  secondaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: C.brandPrimary,
  },
  hubSection: {
    backgroundColor: C.bgSurface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
    marginTop: 4,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.bgCanvas,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: C.textPrimary,
  },
  hubHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: C.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  hubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  hubIconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.brandPrimarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubName: {
    fontSize: 14,
    fontWeight: '700',
    color: C.textPrimary,
  },
  hubTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  hubAddress: {
    fontSize: 12,
    color: C.textSecondary,
    marginTop: 1,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: C.bgSurface,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    marginTop: 6,
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  trustText: {
    fontSize: 11,
    fontWeight: '700',
    color: C.textPrimary,
  },
  trustDivider: {
    width: 1,
    height: 16,
    backgroundColor: C.border,
  },
});
