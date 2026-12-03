import type { BookingMode } from '@home-clean/shared';

export type LanguageCode = 'en' | 'ta';

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  category: string;
  basePricePaise: number;
  estDurationMin: number;
}

export interface ZoneItem {
  id: string;
  city: string;
  name: string;
  centerLat: number;
  centerLng: number;
  radiusKm: number;
  isInstantEnabled: boolean;
  surgeMultiplier: number;
}

export interface AddressItem {
  id: string;
  label: string;
  fullAddress: string;
  apartmentGateNote?: string;
  lat: number;
  lng: number;
  zoneId?: string;
  unsaved?: boolean;
}

export interface ActiveBooking {
  id: string;
  status: string;
  mode: BookingMode | string;
  zoneId?: string;
  partnerId?: string;
  partnerName?: string;
  partnerPhone?: string;
  partnerRatingAvg?: number;
  partnerCompletedJobs?: number;
  etaMinutes?: number;
  startOtp: string;
  endOtp: string;
  totalPaise: number;
  scheduledStart?: string;
  scheduledSlotLabel?: string;
  ratingStars?: number;
  tipPaise?: number;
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
  preferredPartnerId?: string;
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
