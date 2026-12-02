import type { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const projectId =
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID ??
    (config.extra?.eas?.projectId as string | undefined) ??
    'b9984c48-6268-446c-906c-5efdca7bf5dd';

  return {
    ...config,
    owner: 'godivatech',
    name: 'HomeClean',
    slug: 'home-clean-customer',
    version: '1.0.0',
    orientation: 'portrait',
    userInterfaceStyle: 'light',
    scheme: 'homeclean',
    icon: './assets/icon.png',
    splash: {
      image: './assets/splash-icon.png',
      resizeMode: 'contain',
      backgroundColor: '#0484C3',
    },
    runtimeVersion: {
      policy: 'appVersion',
    },
    updates: {
      enabled: true,
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 3000,
      url: projectId ? `https://u.expo.dev/${projectId}` : undefined,
    },
    extra: {
      ...config.extra,
      ...(projectId ? { eas: { projectId } } : {}),
    },
    ios: {
      supportsTablet: false,
      bundleIdentifier: 'com.godivatech.homeclean',
      config: {
        googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
      },
    },
    android: {
      package: 'com.godivatech.homeclean',
      adaptiveIcon: {
        foregroundImage: './assets/icon.png',
        backgroundColor: '#0484C3',
      },
      config: {
        googleMaps: {
          apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
        },
      },
    },
    plugins: ['expo-updates'],
  };
};
