import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, {
  Marker,
  PROVIDER_GOOGLE,
  Polyline,
  type MapMarkerProps,
  type MapPolylineProps,
  type MapViewProps,
} from 'react-native-maps';
import { Ionicons } from './AppIcon';
import { designTokens } from '@home-clean/shared';

const C = designTokens.colors;
const GoogleMapView = MapView as unknown as React.ComponentType<MapViewProps>;
const GoogleMapMarker = Marker as unknown as React.ComponentType<MapMarkerProps>;
const GoogleMapPolyline = Polyline as unknown as React.ComponentType<MapPolylineProps>;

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

export function LiveMapTracker({
  currentAddress,
  proCoords,
  partnerName,
  etaMinutes = 11,
}: LiveMapTrackerProps) {
  const proLat = proCoords?.lat ?? currentAddress.lat + 0.004;
  const proLng = proCoords?.lng ?? currentAddress.lng + 0.005;

  return (
    <View style={styles.mapContainer}>
      <GoogleMapView
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: (currentAddress.lat + proLat) / 2,
          longitude: (currentAddress.lng + proLng) / 2,
          latitudeDelta: 0.014,
          longitudeDelta: 0.014,
        }}
      >
        <GoogleMapPolyline
          coordinates={[
            { latitude: proLat, longitude: proLng },
            { latitude: currentAddress.lat, longitude: currentAddress.lng },
          ]}
          strokeColor={C.brandPrimary}
          strokeWidth={4}
        />
        <GoogleMapMarker
          coordinate={{ latitude: currentAddress.lat, longitude: currentAddress.lng }}
          title="Your Home"
          pinColor={C.brandPrimary}
        />
        <GoogleMapMarker
          coordinate={{ latitude: proLat, longitude: proLng }}
          title={partnerName ?? 'HomeClean Pro'}
          pinColor={C.instantAccent}
        />
      </GoogleMapView>

      <View style={styles.etaPill}>
        <Text style={styles.etaLabel}>Arriving in</Text>
        <Text style={styles.etaValue}>~ {etaMinutes} min</Text>
      </View>

      <TouchableOpacity style={styles.recenterBtn} activeOpacity={0.85}>
        <Ionicons name="locate" size={18} color={C.brandPrimary} />
      </TouchableOpacity>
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
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  etaPill: {
    position: 'absolute',
    bottom: 14,
    alignSelf: 'center',
    backgroundColor: C.bgCanvas,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  etaLabel: { fontSize: 11, color: C.textSecondary, fontWeight: '600' },
  etaValue: { fontSize: 14, color: C.textPrimary, fontWeight: '800' },
  recenterBtn: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.bgCanvas,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
    elevation: 3,
  },
});
