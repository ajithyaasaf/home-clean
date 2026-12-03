import React from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from './AppIcon';
import { designTokens } from '@home-clean/shared';

const C = designTokens.colors;

export interface LiveMapTrackerProps {
  currentAddress: {
    lat: number;
    lng: number;
    label?: string;
    fullAddress?: string;
  };
  proCoords?: {
    lat: number;
    lng: number;
  } | null;
  partnerName?: string;
  etaMinutes?: number;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function LiveMapTracker({
  currentAddress,
  proCoords,
  partnerName,
  etaMinutes = 11,
}: LiveMapTrackerProps) {
  const safeHomeLat = Number.isFinite(Number(currentAddress?.lat)) ? Number(currentAddress.lat) : 12.976;
  const safeHomeLng = Number.isFinite(Number(currentAddress?.lng)) ? Number(currentAddress.lng) : 80.221;
  const proLat = Number.isFinite(Number(proCoords?.lat)) ? Number(proCoords?.lat) : safeHomeLat + 0.004;
  const proLng = Number.isFinite(Number(proCoords?.lng)) ? Number(proCoords?.lng) : safeHomeLng + 0.005;

  const topPct = clamp(34 - (proLat - safeHomeLat) * 2800, 18, 68);
  const leftPct = clamp(26 + (proLng - safeHomeLng) * 2800, 16, 76);

  const mapsUrl = proCoords
    ? `https://www.google.com/maps/dir/?api=1&origin=${proLat},${proLng}&destination=${safeHomeLat},${safeHomeLng}`
    : `https://www.google.com/maps/search/?api=1&query=${safeHomeLat},${safeHomeLng}`;

  return (
    <View style={styles.mapCard}>
      <View style={styles.roadH1} />
      <View style={styles.roadH2} />
      <View style={styles.roadV1} />
      <View style={styles.roadV2} />
      <View style={styles.parkBlock} />

      <View style={styles.homePinWrap}>
        <View style={styles.homePinCircle}>
          <Ionicons name="home" size={16} color="#FFFFFF" />
        </View>
      </View>

      <View style={[styles.proPinWrap, { top: `${topPct}%`, left: `${leftPct}%` }]}>
        <View style={styles.proPinBadge}>
          <Ionicons name="bicycle" size={18} color="#FFFFFF" />
        </View>
        <View style={styles.etaPill}>
          <Text style={styles.etaLabel}>Arriving in</Text>
          <Text style={styles.etaValue}>~ {etaMinutes} min</Text>
        </View>
      </View>

      <View style={styles.liveTag}>
        <View style={styles.liveDot} />
        <Text style={styles.liveTagText}>
          {partnerName ?? 'Matching Pro'} • Live ({proLat.toFixed(3)}, {proLng.toFixed(3)})
        </Text>
      </View>

      <TouchableOpacity
        style={styles.recenterBtn}
        onPress={() => void Linking.openURL(mapsUrl)}
        activeOpacity={0.85}
      >
        <Ionicons name="locate" size={18} color={C.brandPrimary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  mapCard: {
    height: 210,
    backgroundColor: '#EDF2F7',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
    position: 'relative',
    marginTop: 10,
  },
  roadH1: {
    position: 'absolute',
    top: 56,
    left: 0,
    right: 0,
    height: 12,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '-6deg' }],
  },
  roadH2: {
    position: 'absolute',
    bottom: 44,
    left: 0,
    right: 0,
    height: 10,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '4deg' }],
  },
  roadV1: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '26%',
    width: 11,
    backgroundColor: '#FFFFFF',
  },
  roadV2: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: '24%',
    width: 11,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '8deg' }],
  },
  parkBlock: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 82,
    height: 46,
    borderRadius: 10,
    backgroundColor: '#DCFCE7',
    opacity: 0.7,
  },
  homePinWrap: {
    position: 'absolute',
    top: '30%',
    left: '22%',
    alignItems: 'center',
  },
  homePinCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.brandPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOpacity: 0.16,
    shadowRadius: 6,
  },
  proPinWrap: {
    position: 'absolute',
    alignItems: 'center',
  },
  proPinBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.brandPrimaryHover,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    marginBottom: 6,
  },
  etaPill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  etaLabel: { fontSize: 10, color: C.textSecondary, fontWeight: '600' },
  etaValue: { fontSize: 13, color: C.textPrimary, fontWeight: '800' },
  liveTag: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: C.success,
  },
  liveTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: C.textPrimary,
  },
  recenterBtn: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
});
