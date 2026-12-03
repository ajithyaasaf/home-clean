import type { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const projectId =
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID ??
    (config.extra?.eas?.projectId as string | undefined) ??
    '5c73193c-5a79-495a-9b50-99910bbb4884';

  return {
    ...config,
    owner: 'godivatech',
    name: 'HomeClean Partner',
    slug: 'home-clean-partner',
    version: '1.0.0',
    orientation: 'portrait',
    userInterfaceStyle: 'light',
    scheme: 'homecleanpartner',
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
      bundleIdentifier: 'com.godivatech.homeclean.partner',
      config: {
        googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
      },
    },
    android: {
      package: 'com.godivatech.homeclean.partner',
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
