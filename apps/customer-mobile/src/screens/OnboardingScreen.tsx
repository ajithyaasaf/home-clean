import React, { useMemo, useState } from 'react';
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
import type { ZoneItem } from '../types';

const C = designTokens.colors;

interface SelectedZonePayload {
  id: string;
  name: string;
  city: string;
  address: string;
  lat: number;
  lng: number;
}

interface OnboardingScreenProps {
  zones: ZoneItem[];
  onDetectGpsZone?: (coords: { lat: number; lng: number }) => Promise<ZoneItem | null>;
  onSelectZone: (zone: SelectedZonePayload) => void;
  onSkip?: () => void;
}

export function OnboardingScreen({ zones, onDetectGpsZone, onSelectZone, onSkip }: OnboardingScreenProps) {
  const [showManualSearch, setShowManualSearch] = useState(false);
  const [query, setQuery] = useState('');
  const [detectingGps, setDetectingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const hubOptions = useMemo(
    () =>
      zones.map((z) => ({
        id: z.id,
        name: z.name,
        city: z.city,
        address: `${z.name}, ${z.city}, Tamil Nadu`,
        tag: z.isInstantEnabled ? '⚡ 15-min Instant' : 'Scheduled Only',
        lat: z.centerLat,
        lng: z.centerLng,
      })),
    [zones]
  );

  function selectMatchedZone(z: ZoneItem, lat: number, lng: number) {
    onSelectZone({
      id: z.id,
      name: z.name,
      city: z.city,
      address: `${z.name}, ${z.city}, Tamil Nadu`,
      lat,
      lng,
    });
  }

  function handleUseCurrentLocation() {
    setGpsError(null);
    const nav = (
      globalThis as {
        navigator?: {
          geolocation?: {
            getCurrentPosition: (
              cb: (pos: { coords: { latitude: number; longitude: number } }) => void,
              err: () => void,
              opts?: { enableHighAccuracy?: boolean; timeout?: number }
            ) => void;
          };
        };
      }
    ).navigator;
    const geo = nav?.geolocation;
    if (!geo) {
      setGpsError('Location permission unavailable on this device. Please select a hub below.');
      setShowManualSearch(true);
      return;
    }

    setDetectingGps(true);
    geo.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const matched = onDetectGpsZone ? await onDetectGpsZone({ lat: latitude, lng: longitude }) : null;
          setDetectingGps(false);
          if (matched) {
            selectMatchedZone(matched, latitude, longitude);
          } else {
            setGpsError('Your current GPS location is outside our Chennai & Coimbatore hubs. Choose an active area below.');
            setShowManualSearch(true);
          }
        } catch {
          setDetectingGps(false);
          setGpsError('Could not resolve your area from server. Choose an area below.');
          setShowManualSearch(true);
        }
      },
      () => {
        setDetectingGps(false);
        setGpsError('Location access denied. Select a Chennai or Coimbatore hub below.');
        setShowManualSearch(true);
      },
      { enableHighAccuracy: false, timeout: 7000 }
    );
  }

  const filteredHubs = hubOptions.filter(
    (h) =>
      h.name.toLowerCase().includes(query.toLowerCase()) ||
      h.city.toLowerCase().includes(query.toLowerCase()) ||
      h.address.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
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

      <View style={styles.illustrationBox}>
        <Image source={APP_IMAGES.onboardingCity} style={styles.cityImage} resizeMode="contain" />
      </View>

      <View style={styles.copyBox}>
        <Text style={styles.title}>What's your location?</Text>
        <Text style={styles.subtitle}>
          We need your location to show you our 15-minute instant & scheduled home service hubs.
        </Text>
      </View>

      {gpsError ? (
        <View style={styles.gpsErrBox}>
          <Ionicons name="alert-circle" size={16} color={C.danger} />
          <Text style={styles.gpsErrText}>{gpsError}</Text>
        </View>
      ) : null}

      <View style={styles.actionCol}>
        <TouchableOpacity
          style={[styles.primaryBtn, detectingGps && { opacity: 0.8 }]}
          onPress={handleUseCurrentLocation}
          disabled={detectingGps}
          activeOpacity={0.88}
        >
          <Ionicons name={detectingGps ? 'hourglass-outline' : 'navigate'} size={18} color="#FFFFFF" />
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
            {showManualSearch ? 'Hide location list' : 'Select service area'}
          </Text>
        </TouchableOpacity>
      </View>

      {showManualSearch ? (
        <View style={styles.hubSection}>
          <View style={styles.searchBar}>
            <Ionicons name="search-outline" size={16} color={C.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search Velachery, Anna Nagar, RS Puram..."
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
  radarDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10B981' },
  hubBadgeText: { fontSize: 12, fontWeight: '700', color: C.brandPrimary },
  skipBtn: { paddingVertical: 4, paddingHorizontal: 8 },
  skipText: { fontSize: 14, fontWeight: '600', color: C.textSecondary },
  illustrationBox: { alignItems: 'center', justifyContent: 'center', marginVertical: 10 },
  cityImage: { width: '100%', height: 240 },
  copyBox: { alignItems: 'center', paddingHorizontal: 12, marginBottom: 16 },
  title: { fontSize: 26, fontWeight: '800', color: C.textPrimary, textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 14, color: C.textSecondary, textAlign: 'center', lineHeight: 21 },
  gpsErrBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.dangerSoft,
    padding: 10,
    borderRadius: 12,
    marginBottom: 12,
  },
  gpsErrText: { fontSize: 12, color: C.danger, fontWeight: '600', flex: 1 },
  actionCol: { gap: 12, marginBottom: 16 },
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
  primaryBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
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
  secondaryBtnText: { fontSize: 15, fontWeight: '700', color: C.brandPrimary },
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
  searchInput: { flex: 1, fontSize: 13, color: C.textPrimary },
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
  hubName: { fontSize: 14, fontWeight: '700', color: C.textPrimary },
  hubTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  hubAddress: { fontSize: 12, color: C.textSecondary, marginTop: 1 },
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
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  trustText: { fontSize: 11, fontWeight: '700', color: C.textPrimary },
  trustDivider: { width: 1, height: 16, backgroundColor: C.border },
});
