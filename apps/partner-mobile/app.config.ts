import type { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'HomeClean Partner',
  slug: 'home-clean-partner',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  scheme: 'homecleanpartner',
  runtimeVersion: {
    policy: 'appVersion',
  },
  updates: {
    enabled: true,
    checkAutomatically: 'ON_LOAD',
    fallbackToCacheTimeout: 3000,
    url: process.env.EXPO_PUBLIC_EAS_PROJECT_ID
      ? `https://u.expo.dev/${process.env.EXPO_PUBLIC_EAS_PROJECT_ID}`
      : undefined,
  },
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.godivatech.homeclean.partner',
    config: {
      googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
    },
  },
  android: {
    package: 'com.godivatech.homeclean.partner',
    config: {
      googleMaps: {
        apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
      },
    },
  },
  plugins: ['expo-updates'],
});
