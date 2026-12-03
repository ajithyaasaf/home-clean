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

export function computeMarkerPosition(
  homeLat: number,
  homeLng: number,
  proLat: number,
  proLng: number
): { topPct: number; leftPct: number } {
  // Center home pin near (top 34%, left 26%), offset pro marker dynamically by coordinate delta
  const dLat = (proLat - homeLat) * 2800;
  const dLng = (proLng - homeLng) * 2800;
  const topPct = clamp(34 - dLat, 18, 68);
  const leftPct = clamp(26 + dLng, 16, 76);
  return { topPct, leftPct };
}

export function LiveMapTracker({
  currentAddress,
  proCoords,
  partnerName,
  etaMinutes = 4,
}: LiveMapTrackerProps) {
  const safeHomeLat = Number.isFinite(Number(currentAddress?.lat)) ? Number(currentAddress.lat) : 12.976;
  const safeHomeLng = Number.isFinite(Number(currentAddress?.lng)) ? Number(currentAddress.lng) : 80.221;
  const proLat = Number.isFinite(Number(proCoords?.lat)) ? Number(proCoords?.lat) : safeHomeLat + 0.004;
  const proLng = Number.isFinite(Number(proCoords?.lng)) ? Number(proCoords?.lng) : safeHomeLng + 0.005;
  const proPos = computeMarkerPosition(safeHomeLat, safeHomeLng, proLat, proLng);

  const mapsUrl = proCoords
    ? `https://www.google.com/maps/dir/?api=1&origin=${proLat},${proLng}&destination=${safeHomeLat},${safeHomeLng}`
    : `https://www.google.com/maps/search/?api=1&query=${safeHomeLat},${safeHomeLng}`;

  return (
    <View style={styles.mapContainer}>
      <View style={styles.mapSurface}>
        <View style={[styles.road, styles.roadH1]} />
        <View style={[styles.road, styles.roadH2]} />
        <View style={[styles.road, styles.roadV1]} />
        <View style={[styles.road, styles.roadV2]} />
        <View style={styles.parkBlock} />

        <View style={styles.homePinWrap}>
          <View style={styles.homePinCircle}>
            <Ionicons name="home" size={16} color="#FFFFFF" />
          </View>
        </View>

        <View
          style={[
            styles.proMarkerWrap,
            { top: `${proPos.topPct}%`, left: `${proPos.leftPct}%` },
          ]}
        >
          <View style={styles.proPinCircle}>
            <Ionicons name="bicycle" size={18} color="#FFFFFF" />
          </View>
          <View style={styles.etaCallout}>
            <Text style={styles.etaCalloutLabel}>Arriving in</Text>
            <Text style={styles.etaCalloutValue}>~ {etaMinutes} min</Text>
          </View>
        </View>

        <View style={styles.liveTag}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>
            {partnerName ?? 'Matching Pro'} • Live ({proLat.toFixed(3)}, {proLng.toFixed(3)})
          </Text>
        </View>

        <TouchableOpacity
          style={styles.recenterBtn}
          onPress={() => void Linking.openURL(mapsUrl)}
          activeOpacity={0.85}
        >
          <Ionicons name="locate" size={17} color={C.brandPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mapContainer: {
    height: 210,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.border,
    marginTop: 10,
    backgroundColor: '#EEF4F8',
  },
  mapSurface: {
    flex: 1,
    backgroundColor: '#EEF4F8',
    position: 'relative',
  },
  road: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
  },
  roadH1: { top: '28%', left: -20, right: -20, height: 14, transform: [{ rotate: '-4deg' }] },
  roadH2: { top: '68%', left: -20, right: -20, height: 10, transform: [{ rotate: '3deg' }] },
  roadV1: { top: -20, bottom: -20, left: '26%', width: 12, transform: [{ rotate: '-6deg' }] },
  roadV2: { top: -20, bottom: -20, right: '24%', width: 14, transform: [{ rotate: '8deg' }] },
  parkBlock: {
    position: 'absolute',
    top: '12%',
    right: '6%',
    width: 68,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#DCFCE7',
    opacity: 0.85,
  },
  homePinWrap: {
    position: 'absolute',
    top: '30%',
    left: '22%',
    alignItems: 'center',
  },
  homePinCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.brandPrimary,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  proMarkerWrap: {
    position: 'absolute',
    alignItems: 'center',
  },
  proPinCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.brandPrimaryHover,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  etaCallout: {
    marginTop: 5,
    backgroundColor: C.bgCanvas,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    elevation: 3,
  },
  etaCalloutLabel: { fontSize: 10, color: C.textSecondary, fontWeight: '600' },
  etaCalloutValue: { fontSize: 13, color: C.textPrimary, fontWeight: '800' },
  liveTag: {
    position: 'absolute',
    top: 10,
    left: 10,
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
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.success },
  liveText: { fontSize: 11, fontWeight: '700', color: C.textPrimary },
  recenterBtn: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.bgCanvas,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
});
