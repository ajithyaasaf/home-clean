import React from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
    <View style={styles.mapContainer}>
      <View style={[styles.road, styles.roadH]} />
      <View style={[styles.road, styles.roadV]} />

      <View style={styles.pinWrap}>
        <View style={styles.pinDot}>
          <Text style={styles.pinIcon}>📍</Text>
        </View>
        <Text style={styles.pinLabel}>{customerName}</Text>
      </View>

      <View style={styles.footerBar}>
        <Text style={styles.coordsText}>
          {lat.toFixed(4)}, {lng.toFixed(4)}
        </Text>
        <TouchableOpacity style={styles.navBtn} onPress={openDirections} activeOpacity={0.85}>
          <Text style={styles.navBtnText}>Navigate in Maps</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mapContainer: {
    height: 150,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.border,
    marginTop: 12,
    backgroundColor: '#EEF4F8',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  road: { position: 'absolute', backgroundColor: '#FFFFFF' },
  roadH: { top: '46%', left: -10, right: -10, height: 12, transform: [{ rotate: '-3deg' }] },
  roadV: { top: -10, bottom: -10, left: '36%', width: 12, transform: [{ rotate: '6deg' }] },
  pinWrap: { alignItems: 'center', marginBottom: 22 },
  pinDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.brandPrimary,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  pinIcon: { fontSize: 15 },
  pinLabel: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: '800',
    color: C.textPrimary,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  footerBar: {
    position: 'absolute',
    bottom: 8,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  coordsText: {
    fontSize: 10,
    fontWeight: '700',
    color: C.textSecondary,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  navBtn: {
    backgroundColor: C.brandPrimary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  navBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
});
