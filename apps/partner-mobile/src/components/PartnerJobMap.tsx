import React from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from './AppIcon';
import { designTokens } from '@home-clean/shared';

const C = designTokens.colors;

export interface PartnerJobMapProps {
  address: {
    lat: number;
    lng: number;
    fullAddress?: string;
  };
  customerName: string;
}

export function PartnerJobMap({ address, customerName }: PartnerJobMapProps) {
  const lat = Number.isFinite(Number(address?.lat)) ? Number(address.lat) : 12.976;
  const lng = Number.isFinite(Number(address?.lng)) ? Number(address.lng) : 80.221;

  function openDirections() {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    void Linking.openURL(url);
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <Text style={styles.destLabel}>CUSTOMER DESTINATION</Text>
        <Text style={styles.coordsText}>
          {lat.toFixed(4)}°N, {lng.toFixed(4)}°E
        </Text>
      </View>

      <View style={styles.mapCanvas}>
        {/* Stylized neighborhood map tiles */}
        <View style={[styles.parkPatch, { top: 8, left: 10, width: 68, height: 34 }]} />
        <View style={[styles.parkPatch, { bottom: 10, right: 14, width: 82, height: 36 }]} />
        <View style={[styles.road, styles.roadH]} />
        <View style={[styles.road, styles.roadV]} />

        <View style={styles.pinWrap}>
          <Ionicons name="location" size={28} color="#E11D48" />
          <View style={styles.pinPill}>
            <Text style={styles.pinLabel}>{customerName}</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity style={styles.navBtn} onPress={openDirections} activeOpacity={0.85}>
        <Ionicons name="location-outline" size={16} color={C.brandPrimary} />
        <Text style={styles.navBtnText}>Open Google Maps, Turn by Turn</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bgSurface,
    padding: 10,
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  destLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: C.brandPrimary,
    letterSpacing: 0.4,
  },
  coordsText: {
    fontSize: 10,
    fontWeight: '700',
    color: C.textSecondary,
  },
  mapCanvas: {
    height: 112,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#E6F0EC',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DCE8E2',
  },
  parkPatch: {
    position: 'absolute',
    borderRadius: 8,
    backgroundColor: '#D1FAE5',
    opacity: 0.75,
  },
  road: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
  },
  roadH: {
    top: '52%',
    left: -12,
    right: -12,
    height: 10,
    transform: [{ rotate: '-2deg' }],
  },
  roadV: {
    top: -12,
    bottom: -12,
    left: '34%',
    width: 10,
    transform: [{ rotate: '6deg' }],
  },
  pinWrap: {
    alignItems: 'center',
  },
  pinPill: {
    marginTop: 1,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: C.border,
  },
  pinLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: C.textPrimary,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.bgCanvas,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingVertical: 9,
  },
  navBtnText: {
    color: C.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
});
