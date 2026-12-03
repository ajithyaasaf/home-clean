import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  doublePrecision,
  jsonb,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  phone: text('phone').notNull().unique(),
  name: text('name').notNull(),
  email: text('email'),
  whatsappOptIn: boolean('whatsapp_opt_in').notNull().default(true),
  preferredPartnerId: text('preferred_partner_id'),
  role: text('role').notNull(), // 'customer' | 'partner' | 'admin'
  status: text('status').notNull().default('active'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const otpChallenges = pgTable('otp_challenges', {
  id: text('id').primaryKey(),
  phone: text('phone').notNull(),
  role: text('role').notNull(),
  codeHash: text('code_hash').notNull(),
  attempts: integer('attempts').notNull().default(0),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const zones = pgTable('zones', {
  id: text('id').primaryKey(),
  city: text('city').notNull(),
  name: text('name').notNull(),
  centerLat: doublePrecision('center_lat').notNull(),
  centerLng: doublePrecision('center_lng').notNull(),
  radiusKm: doublePrecision('radius_km').notNull().default(4),
  isInstantEnabled: boolean('is_instant_enabled').notNull().default(true),
  surgeMultiplier: doublePrecision('surge_multiplier').notNull().default(1.0),
  isActive: boolean('is_active').notNull().default(true),
});

export const hubs = pgTable('hubs', {
  id: text('id').primaryKey(),
  zoneId: text('zone_id')
    .notNull()
    .references(() => zones.id),
  name: text('name').notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
});

export const addresses = pgTable('addresses', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id),
  label: text('label').notNull(),
  fullAddress: text('full_address').notNull(),
  landmark: text('landmark'),
  apartmentGateNote: text('apartment_gate_note'),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const partnerProfiles = pgTable('partner_profiles', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id),
  hubId: text('hub_id').references(() => hubs.id),
  kycStatus: text('kyc_status').notNull().default('pending'), // 'pending' | 'verified' | 'rejected'
  gender: text('gender').notNull().default('female'),
  skills: jsonb('skills').$type<string[]>().notNull().default([]),
  ratingAvg: doublePrecision('rating_avg').notNull().default(4.9),
  completedJobs: integer('completed_jobs').notNull().default(0),
  isOnline: boolean('is_online').notNull().default(false),
  currentLat: doublePrecision('current_lat'),
  currentLng: doublePrecision('current_lng'),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
});

export const services = pgTable('services', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull(), // 'cleaning' | 'kitchen' | 'laundry' | 'hourly' | 'deep_clean'
  basePricePaise: integer('base_price_paise').notNull(),
  estDurationMin: integer('est_duration_min').notNull(),
  iconName: text('icon_name').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const bookings = pgTable(
  'bookings',
  {
    id: text('id').primaryKey(),
    idempotencyKey: text('idempotency_key').notNull(),
    customerId: text('customer_id')
      .notNull()
      .references(() => users.id),
    partnerId: text('partner_id').references(() => users.id),
    zoneId: text('zone_id')
      .notNull()
      .references(() => zones.id),
    addressId: text('address_id')
      .notNull()
      .references(() => addresses.id),
    mode: text('mode').notNull(), // 'instant' | 'scheduled' | 'recurring'
    status: text('status').notNull(),
    scheduledStart: timestamp('scheduled_start', { withTimezone: true }).notNull(),
    scheduledSlotLabel: text('scheduled_slot_label'),
    estimatedDurationMin: integer('estimated_duration_min').notNull(),
    subtotalPaise: integer('subtotal_paise').notNull(),
    instantFeePaise: integer('instant_fee_paise').notNull().default(0),
    discountPaise: integer('discount_paise').notNull().default(0),
    gstPaise: integer('gst_paise').notNull().default(0),
    totalPaise: integer('total_paise').notNull(),
    partnerPayoutPaise: integer('partner_payout_paise').notNull(),
    paymentMethod: text('payment_method').notNull().default('upi'),
    startOtp: text('start_otp').notNull(),
    endOtp: text('end_otp').notNull(),
    instructions: text('instructions'),
    genderPreference: text('gender_preference').notNull().default('any'),
    declinedPartnerIds: jsonb('declined_partner_ids').$type<string[]>().notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('bookings_customer_idempotency_idx').on(table.customerId, table.idempotencyKey),
    index('bookings_status_idx').on(table.status),
    index('bookings_partner_idx').on(table.partnerId),
  ]
);

export const bookingItems = pgTable('booking_items', {
  id: text('id').primaryKey(),
  bookingId: text('booking_id')
    .notNull()
    .references(() => bookings.id),
  serviceId: text('service_id')
    .notNull()
    .references(() => services.id),
  serviceName: text('service_name').notNull(),
  quantity: integer('quantity').notNull(),
  unitPricePaise: integer('unit_price_paise').notNull(),
});

export const bookingEvents = pgTable('booking_events', {
  id: text('id').primaryKey(),
  bookingId: text('booking_id')
    .notNull()
    .references(() => bookings.id),
  fromStatus: text('from_status'),
  toStatus: text('to_status').notNull(),
  actorId: text('actor_id').notNull(),
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const paymentsLedger = pgTable('payments_ledger', {
  id: text('id').primaryKey(),
  bookingId: text('booking_id')
    .notNull()
    .references(() => bookings.id),
  gatewayEventId: text('gateway_event_id').unique(),
  gatewayOrderId: text('gateway_order_id'),
  amountPaise: integer('amount_paise').notNull(),
  type: text('type').notNull(), // 'charge' | 'refund' | 'partner_payout' | 'tip'
  status: text('status').notNull(), // 'pending' | 'captured' | 'failed'
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const reviews = pgTable('reviews', {
  id: text('id').primaryKey(),
  bookingId: text('booking_id')
    .notNull()
    .unique()
    .references(() => bookings.id),
  customerId: text('customer_id')
    .notNull()
    .references(() => users.id),
  partnerId: text('partner_id')
    .notNull()
    .references(() => users.id),
  stars: integer('stars').notNull(),
  tags: jsonb('tags').$type<string[]>().notNull().default([]),
  comment: text('comment'),
  tipPaise: integer('tip_paise').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const bookingMessages = pgTable('booking_messages', {
  id: text('id').primaryKey(),
  bookingId: text('booking_id')
    .notNull()
    .references(() => bookings.id),
  senderId: text('sender_id')
    .notNull()
    .references(() => users.id),
  senderRole: text('sender_role').notNull(), // 'customer' | 'partner' | 'admin'
  body: text('body').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const subscriptions = pgTable('subscriptions', {
  id: text('id').primaryKey(),
  customerId: text('customer_id')
    .notNull()
    .references(() => users.id),
  preferredPartnerId: text('preferred_partner_id').references(() => users.id),
  zoneId: text('zone_id')
    .notNull()
    .references(() => zones.id),
  addressId: text('address_id')
    .notNull()
    .references(() => addresses.id),
  items: jsonb('items').$type<Array<{ serviceId: string; quantity: number }>>().notNull(),
  cadence: text('cadence').notNull(), // 'daily' | 'alternate_days' | 'weekly'
  repeatDays: jsonb('repeat_days').$type<string[]>().notNull().default([]),
  preferredTimeSlot: text('preferred_time_slot').notNull(),
  status: text('status').notNull().default('active'), // 'active' | 'paused' | 'cancelled'
  nextRunAt: timestamp('next_run_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const sosAlerts = pgTable('sos_alerts', {
  id: text('id').primaryKey(),
  partnerId: text('partner_id')
    .notNull()
    .references(() => users.id),
  reporterRole: text('reporter_role').notNull().default('partner'),
  bookingId: text('booking_id').references(() => bookings.id),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  note: text('note'),
  status: text('status').notNull().default('open'), // 'open' | 'acknowledged' | 'resolved'
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
