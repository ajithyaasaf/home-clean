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
  const lat = address.lat || 12.976;
  const lng = address.lng || 80.221;
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>CUSTOMER DESTINATION</Text>
        </View>
        <Text style={styles.coordText}>
          {lat.toFixed(4)}°N, {lng.toFixed(4)}°E
        </Text>
      </View>

      <View style={styles.visualMap}>
        <View style={styles.gridLineH} />
        <View style={styles.gridLineV} />
        <View style={styles.custPin}>
          <Text style={styles.pinIcon}>📍</Text>
          <Text style={styles.pinLabel}>{customerName}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.navMapsBtn}
        onPress={() => void Linking.openURL(mapsUrl)}
      >
        <Text style={styles.navMapsText}>Open Google Maps Turn-by-Turn</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: C.bgSurface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    marginTop: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    backgroundColor: C.brandPrimarySoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: C.brandPrimary,
  },
  coordText: {
    fontSize: 11,
    color: C.textSecondary,
    fontFamily: 'monospace',
  },
  visualMap: {
    height: 100,
    backgroundColor: '#E6F4EA',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CEEAD6',
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#C5E1CD',
    top: '50%',
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: '#C5E1CD',
    left: '50%',
  },
  custPin: {
    alignItems: 'center',
    position: 'absolute',
    top: '25%',
    left: '40%',
  },
  pinIcon: {
    fontSize: 20,
  },
  pinLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: C.textPrimary,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  navMapsBtn: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: C.brandPrimary,
    borderRadius: 8,
    paddingVertical: 8,
    backgroundColor: C.brandPrimarySoft,
    alignItems: 'center',
  },
  navMapsText: {
    color: C.brandPrimary,
    fontWeight: '700',
    fontSize: 12,
  },
});
