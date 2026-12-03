import type { BookingMode, BookingStatus, UserRole } from '@home-clean/shared';

export interface UserRecord {
  id: string;
  phone: string;
  name: string;
  email?: string;
  whatsappOptIn: boolean;
  preferredPartnerId?: string;
  role: UserRole;
  createdAt: string;
}

export interface AddressRecord {
  id: string;
  userId: string;
  label: string;
  fullAddress: string;
  landmark?: string;
  apartmentGateNote?: string;
  lat: number;
  lng: number;
}

export interface ZoneRecord {
  id: string;
  city: string;
  name: string;
  centerLat: number;
  centerLng: number;
  radiusKm: number;
  isInstantEnabled: boolean;
  surgeMultiplier: number;
  isActive: boolean;
}

export interface HubRecord {
  id: string;
  zoneId: string;
  name: string;
  lat: number;
  lng: number;
}

export interface ServiceRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: 'cleaning' | 'kitchen' | 'laundry' | 'hourly' | 'deep_clean';
  basePricePaise: number;
  estDurationMin: number;
  iconName: string;
  isActive: boolean;
  sortOrder: number;
}

export interface PartnerProfileRecord {
  userId: string;
  name: string;
  phone: string;
  hubId: string;
  hubName?: string;
  kycStatus: 'pending' | 'verified' | 'rejected';
  gender: 'female' | 'male';
  skills: string[];
  ratingAvg: number;
  completedJobs: number;
  isOnline: boolean;
  currentLat: number;
  currentLng: number;
}

export interface BookingEventRecord {
  id: string;
  bookingId: string;
  fromStatus?: string;
  toStatus: string;
  actorId: string;
  note?: string;
  createdAt: string;
}

export interface BookingRecord {
  id: string;
  idempotencyKey: string;
  customerId: string;
  customerName: string;
  partnerId?: string;
  partnerName?: string;
  partnerPhone?: string;
  partnerRatingAvg?: number;
  partnerCompletedJobs?: number;
  zoneId: string;
  address: AddressRecord;
  mode: BookingMode;
  status: BookingStatus;
  scheduledStart: string;
  scheduledSlotLabel?: string;
  estimatedDurationMin: number;
  items: Array<{ serviceId: string; serviceName: string; quantity: number; unitPricePaise: number }>;
  subtotalPaise: number;
  instantFeePaise: number;
  discountPaise: number;
  gstPaise: number;
  totalPaise: number;
  partnerPayoutPaise: number;
  paymentMethod: 'upi' | 'pay_after_service';
  startOtp: string;
  endOtp: string;
  instructions?: string;
  etaMinutes?: number;
  ratingStars?: number;
  tipPaise?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessageRecord {
  id: string;
  bookingId: string;
  senderId: string;
  senderRole: UserRole;
  body: string;
  createdAt: string;
}

export interface SubscriptionRecord {
  id: string;
  customerId: string;
  preferredPartnerId?: string;
  zoneId: string;
  addressId: string;
  items: Array<{ serviceId: string; quantity: number }>;
  cadence: 'daily' | 'alternate_days' | 'weekly';
  repeatDays: string[];
  preferredTimeSlot: string;
  status: 'active' | 'paused' | 'cancelled';
  nextRunAt: string;
}

export interface SosAlertRecord {
  id: string;
  partnerId: string;
  reporterRole: UserRole;
  partnerName?: string;
  bookingId?: string;
  lat: number;
  lng: number;
  note?: string;
  status: 'open' | 'acknowledged' | 'resolved';
  createdAt: string;
}

export interface CreateBookingInput {
  customer: UserRecord;
  idempotencyKey: string;
  mode: BookingMode;
  zoneId: string;
  address: AddressRecord;
  items: Array<{ serviceId: string; quantity: number }>;
  scheduledStartIso?: string;
  scheduledSlotLabel?: string;
  paymentMethod: 'upi' | 'pay_after_service';
  preferredPartnerId?: string;
  genderPreference: 'any' | 'female' | 'male';
  instructions?: string;
  promoCode?: string;
}

export interface PlatformStore {
  saveOtpChallenge(phone: string, role: UserRole, code: string, ttlSec?: number): Promise<void>;
  verifyOtpChallenge(phone: string, role: UserRole, code: string): Promise<boolean>;
  findOrCreateUser(phone: string, role: UserRole, name?: string): Promise<UserRecord>;
  getUserById(id: string): Promise<UserRecord | null>;
  updateUserProfile(
    userId: string,
    patch: {
      name?: string;
      email?: string;
      whatsappOptIn?: boolean;
      preferredPartnerId?: string | null;
    }
  ): Promise<UserRecord | null>;

  listActiveZones(): Promise<ZoneRecord[]>;
  listHubs(): Promise<HubRecord[]>;
  resolveZone(lat: number, lng: number): Promise<ZoneRecord | null>;
  updateZone(zoneId: string, patch: { isInstantEnabled?: boolean; surgeMultiplier?: number }): Promise<ZoneRecord | null>;

  listActiveServices(): Promise<ServiceRecord[]>;
  listAllServices(): Promise<ServiceRecord[]>;
  upsertService(input: Omit<ServiceRecord, 'id' | 'sortOrder'>): Promise<{ service: ServiceRecord; created: boolean }>;

  listAddresses(userId: string): Promise<AddressRecord[]>;
  getAddressById(id: string): Promise<AddressRecord | null>;
  createAddress(userId: string, input: Omit<AddressRecord, 'id' | 'userId'>): Promise<AddressRecord>;

  listPartners(): Promise<PartnerProfileRecord[]>;
  getPartner(userId: string): Promise<PartnerProfileRecord | null>;
  updatePartnerLocation(userId: string, lat: number, lng: number, isOnline: boolean): Promise<PartnerProfileRecord | null>;
  updatePartnerKyc(userId: string, kycStatus: 'pending' | 'verified' | 'rejected'): Promise<PartnerProfileRecord | null>;

  listBookingsForActor(actorId: string, role: UserRole): Promise<BookingRecord[]>;
  getBookingById(id: string): Promise<BookingRecord | null>;
  listBookingEvents(bookingId: string): Promise<BookingEventRecord[]>;
  createBooking(input: CreateBookingInput): Promise<{ booking: BookingRecord; deduplicated: boolean }>;
  transitionBooking(bookingId: string, toStatus: BookingStatus, actorRole: UserRole, actorId?: string, note?: string): Promise<BookingRecord>;
  declineAndCascadeBooking(bookingId: string, partnerId: string): Promise<BookingRecord>;
  reassignBooking(bookingId: string, partnerId: string): Promise<BookingRecord>;
  rateBooking(
    bookingId: string,
    customerId: string,
    stars: number,
    tags: string[],
    comment?: string,
    tipPaise?: number,
    savePreferredPartner?: boolean
  ): Promise<BookingRecord>;

  listMessages(bookingId: string): Promise<ChatMessageRecord[]>;
  addMessage(bookingId: string, senderId: string, senderRole: UserRole, body: string): Promise<ChatMessageRecord>;

  listSubscriptions(customerId: string): Promise<SubscriptionRecord[]>;
  createSubscription(input: Omit<SubscriptionRecord, 'id' | 'status'>): Promise<SubscriptionRecord>;

  listSosAlerts(): Promise<SosAlertRecord[]>;
  createSosAlert(input: {
    partnerId: string;
    reporterRole?: UserRole;
    bookingId?: string;
    lat: number;
    lng: number;
    note?: string;
  }): Promise<SosAlertRecord>;
  resolveSosAlert(id: string): Promise<SosAlertRecord | null>;

  runMaintenanceSweep(): Promise<{ timedOutBookings: number; generatedSubscriptions: number }>;
  recordWebhookEvent(eventId: string): Promise<boolean>;
}
