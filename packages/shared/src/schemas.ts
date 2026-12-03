import { z } from 'zod';

export const UserRoleSchema = z.enum(['customer', 'partner', 'admin']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const BookingModeSchema = z.enum(['instant', 'scheduled', 'recurring']);
export type BookingMode = z.infer<typeof BookingModeSchema>;

export const BookingStatusSchema = z.enum([
  'DRAFT',
  'PAYMENT_PENDING',
  'CONFIRMED',
  'MATCHING',
  'ASSIGNED',
  'REASSIGNING',
  'EN_ROUTE',
  'ARRIVED',
  'IN_PROGRESS',
  'COMPLETED',
  'RATED',
  'CANCELLED',
  'NO_PRO_FOUND',
]);
export type BookingStatus = z.infer<typeof BookingStatusSchema>;

export const SendOtpSchema = z.object({
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  role: UserRoleSchema.default('customer'),
});

export const VerifyOtpSchema = z.object({
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  otp: z.string().length(6, 'OTP must be 6 digits'),
  role: UserRoleSchema.default('customer'),
  name: z.string().min(2).max(80).optional(),
});

export const CreateAddressSchema = z.object({
  label: z.string().min(1).max(32),
  fullAddress: z.string().min(5).max(300),
  landmark: z.string().max(120).optional(),
  apartmentGateNote: z.string().max(160).optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const QuoteItemSchema = z.object({
  serviceId: z.string().min(1),
  quantity: z.number().int().min(1).max(10),
});

export const BookingQuoteRequestSchema = z.object({
  mode: BookingModeSchema,
  items: z.array(QuoteItemSchema).min(1, 'Select at least one service'),
  zoneId: z.string().min(1),
  promoCode: z.string().trim().max(24).optional(),
  recurringPerWeek: z.number().int().min(1).max(7).optional(),
});

export const CreateBookingSchema = z.object({
  idempotencyKey: z.string().min(8).max(128),
  mode: BookingModeSchema,
  zoneId: z.string().min(1),
  addressId: z.string().min(1),
  items: z.array(QuoteItemSchema).min(1),
  scheduledStartIso: z.string().datetime().optional(),
  scheduledSlotLabel: z.string().max(64).optional(),
  paymentMethod: z.enum(['upi', 'pay_after_service']).default('upi'),
  preferredPartnerId: z.string().optional(),
  genderPreference: z.enum(['any', 'female', 'male']).default('any'),
  instructions: z.string().max(300).optional(),
  promoCode: z.string().trim().max(24).optional(),
});

export const UpdateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  email: z.string().email().max(120).or(z.literal('')).optional(),
  whatsappOptIn: z.boolean().optional(),
  preferredPartnerId: z.string().nullable().optional(),
});

export const CreateSubscriptionSchema = z.object({
  zoneId: z.string().min(1),
  addressId: z.string().min(1),
  items: z.array(QuoteItemSchema).min(1),
  cadence: z.enum(['daily', 'alternate_days', 'weekly']),
  repeatDays: z.array(z.string().max(10)).max(7).default([]),
  preferredTimeSlot: z.string().min(2).max(32),
  preferredPartnerId: z.string().optional(),
});

export const CreateSosAlertSchema = z.object({
  bookingId: z.string().optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  note: z.string().max(300).optional(),
});

export const VerifyJobOtpSchema = z.object({
  otp: z.string().regex(/^\d{4}$/, 'Job OTP must be 4 digits'),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

export const RateBookingSchema = z.object({
  stars: z.number().int().min(1).max(5),
  tags: z.array(z.string().max(32)).max(5).default([]),
  comment: z.string().max(300).optional(),
  tipPaise: z.number().int().min(0).max(200_000).default(0),
  savePreferredPartner: z.boolean().default(false),
});

export const PartnerLocationPingSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  isOnline: z.boolean(),
  isMockLocation: z.boolean().optional(),
});

export const UpsertServiceSchema = z.object({
  slug: z.string().min(2).max(64),
  name: z.string().min(2).max(80),
  description: z.string().min(4).max(200),
  category: z.enum(['cleaning', 'kitchen', 'laundry', 'hourly', 'deep_clean']),
  basePricePaise: z.number().int().min(1000).max(1_000_000),
  estDurationMin: z.number().int().min(15).max(480),
  iconName: z.string().min(1).max(40),
  isActive: z.boolean().default(true),
});
