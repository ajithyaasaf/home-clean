import React from 'react';
import type { StyleProp, TextStyle } from 'react-native';
import { Ionicons as RawIonicons } from '@expo/vector-icons';

export type IoniconName = keyof typeof RawIonicons.glyphMap;

export const Ionicons = RawIonicons as unknown as React.ComponentType<{
  name: IoniconName;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}>;
