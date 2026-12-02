import React from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, {
  Marker,
  PROVIDER_GOOGLE,
  type MapMarkerProps,
  type MapViewProps,
} from 'react-native-maps';
import { designTokens } from '@home-clean/shared';

const C = designTokens.colors;
const GoogleMapView = MapView as unknown as React.ComponentType<MapViewProps>;
const GoogleMapMarker = Marker as unknown as React.ComponentType<MapMarkerProps>;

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

  return (
    <View style={styles.mapContainer}>
      <GoogleMapView
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: lat,
          longitude: lng,
          latitudeDelta: 0.012,
          longitudeDelta: 0.012,
        }}
      >
        <GoogleMapMarker
          coordinate={{ latitude: lat, longitude: lng }}
          title={customerName}
          pinColor={C.brandPrimary}
        />
      </GoogleMapView>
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
  },
  map: {
    flex: 1,
  },
});
