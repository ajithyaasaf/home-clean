import type { BookingMode } from '@home-clean/shared';

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  category: string;
  basePricePaise: number;
  estDurationMin: number;
}

export interface AddressItem {
  id: string;
  label: string;
  fullAddress: string;
  apartmentGateNote?: string;
  lat: number;
  lng: number;
}

export interface ActiveBooking {
  id: string;
  status: string;
  mode: BookingMode | string;
  partnerName?: string;
  etaMinutes?: number;
  startOtp: string;
  endOtp: string;
  totalPaise: number;
  scheduledSlot?: string;
  address?: AddressItem;
  items?: Array<{ serviceId: string; serviceName?: string; quantity: number }>;
}

export interface ChatMessage {
  id: string;
  senderRole: string;
  body: string;
  createdAt: string;
}

export interface PlaceSuggestion {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
}

export type MainTab = 'home' | 'bookings' | 'help' | 'profile';
export type SubScreen = 'none' | 'category' | 'schedule' | 'tracking' | 'onboarding' | 'wallet';

export interface UserProfile {
  name: string;
  phone: string;
  email?: string;
  whatsappOptIn: boolean;
  walletBalancePaise: number;
}

export interface ServiceCategoryMeta {
  id: string;
  title: string;
  subtitle: string;
  bgColor: string;
  image: number;
  matchCategories: string[];
}
