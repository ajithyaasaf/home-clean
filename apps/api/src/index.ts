import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import {
  BookingQuoteRequestSchema,
  CreateAddressSchema,
  CreateBookingSchema,
  CreateSosAlertSchema,
  CreateSubscriptionSchema,
  PartnerLocationPingSchema,
  RateBookingSchema,
  SendOtpSchema,
  UpdateProfileSchema,
  UpsertServiceSchema,
  VerifyJobOtpSchema,
  VerifyOtpSchema,
  calculateBookingQuote,
  type UserRole,
} from '@home-clean/shared';
import { getDrivingEta, getPlaceCoordinates, searchIndianPlaces } from './adapters/google-maps.ts';
import { createOtpProvider } from './adapters/otp.ts';
import { createRazorpayOrder, verifyRazorpaySignature } from './adapters/razorpay.ts';
import { UpstashRedisClient } from './adapters/redis.ts';
import { computeNextSubscriptionRun } from './lib/geo.ts';
import { signAccessToken } from './lib/jwt.ts';
import { requireAuth, type AppBindings, type AppVariables } from './middleware/auth.ts';
import { defaultStore } from './store/memory-store.ts';
import { PostgresPlatformStore } from './store/postgres-store.ts';
import type { BookingRecord, PlatformStore } from './store/types.ts';

const pgStoreCache = new Map<string, PostgresPlatformStore>();

function resolveStore(explicitStore?: PlatformStore, databaseUrl?: string): PlatformStore {
  if (explicitStore) return explicitStore;
  const dbUrl = databaseUrl ?? process.env.DATABASE_URL;
  if (!dbUrl) return defaultStore;
  let cached = pgStoreCache.get(dbUrl);
  if (!cached) {
    cached = new PostgresPlatformStore(dbUrl);
    pgStoreCache.set(dbUrl, cached);
  }
  return cached;
}

function canAccessBooking(booking: BookingRecord, auth: { sub: string; role: UserRole }): boolean {
  if (auth.role === 'admin') return true;
  if (booking.customerId === auth.sub) return true;
  if (auth.role === 'partner' && booking.partnerId === auth.sub) return true;
  return false;
}

export function createApp(explicitStore?: PlatformStore) {
  const app = new Hono<{ Bindings: AppBindings; Variables: AppVariables }>();

  app.use('*', cors());
  app.use('*', secureHeaders());

  app.onError((err, c) => {
    console.error('[API Error]', err instanceof Error ? err.message : err);
    return c.json({ error: err.message || 'Internal Server Error' }, 400);
  });

  const getStore = (c: { env?: AppBindings }) => resolveStore(explicitStore, c.env?.DATABASE_URL);
  const getMapsKey = (c: { env?: AppBindings }) =>
    c.env?.GOOGLE_MAPS_API_KEY ?? process.env.GOOGLE_MAPS_API_KEY ?? process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

  app.get('/health', (c) =>
    c.json({
      ok: true,
      service: 'home-clean-api',
      storage: (c.env?.DATABASE_URL ?? process.env.DATABASE_URL) ? 'neon-postgres' : 'memory',
      mapsConfigured: Boolean(getMapsKey(c)),
      otpMode: c.env?.OTP_PROVIDER ?? process.env.OTP_PROVIDER ?? 'mock',
      timestamp: new Date().toISOString(),
    })
  );

  // ---------------- AUTH (Mock OTP in dev, pluggable MSG91/WhatsApp) ----------------
  app.post('/v1/auth/send-otp', async (c) => {
    const store = getStore(c);
    const body = SendOtpSchema.parse(await c.req.json());
    const otpMode = c.env?.OTP_PROVIDER ?? process.env.OTP_PROVIDER ?? 'mock';
    const fixedMockOtp = c.env?.MOCK_OTP_CODE ?? process.env.MOCK_OTP_CODE ?? '123456';
    const code = otpMode === 'mock' ? fixedMockOtp : String(Math.floor(100000 + Math.random() * 900000));

    await store.saveOtpChallenge(body.phone, body.role, code, 300);
    const provider = createOtpProvider(otpMode, c.env?.MSG91_AUTH_KEY);
    const result = await provider.sendOtp(body.phone, code);
    return c.json({
      ok: true,
      provider: result.provider,
      devOtpPreview: result.devOtpPreview,
      expiresInSec: 300,
    });
  });

  app.post('/v1/auth/verify-otp', async (c) => {
    const store = getStore(c);
    const body = VerifyOtpSchema.parse(await c.req.json());
    const otpMode = c.env?.OTP_PROVIDER ?? process.env.OTP_PROVIDER ?? 'mock';
    const fixedMockOtp = c.env?.MOCK_OTP_CODE ?? process.env.MOCK_OTP_CODE ?? '123456';

    const isValidMock = otpMode === 'mock' && body.otp === fixedMockOtp;
    const isValidStored = isValidMock ? true : await store.verifyOtpChallenge(body.phone, body.role, body.otp);

    if (!isValidStored) {
      return c.json({ error: 'Invalid or expired OTP' }, 401);
    }

    const user = await store.findOrCreateUser(body.phone, body.role, body.name);
    const token = await signAccessToken(
      { sub: user.id, phone: user.phone, role: user.role, name: user.name },
      c.env?.JWT_SECRET ?? process.env.JWT_SECRET
    );
    return c.json({ token, user });
  });

  // ---------------- PROFILE & SESSION SELF-SERVICE ----------------
  app.get('/v1/me', requireAuth(), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const [user, userAddresses, partnerProfile] = await Promise.all([
      store.getUserById(auth.sub),
      store.listAddresses(auth.sub),
      auth.role === 'partner' ? store.getPartner(auth.sub) : Promise.resolve(null),
    ]);
    return c.json({
      user: user ?? {
        id: auth.sub,
        phone: auth.phone,
        name: auth.name,
        whatsappOptIn: true,
        role: auth.role,
        createdAt: new Date().toISOString(),
      },
      addresses: userAddresses,
      partnerProfile,
    });
  });

  app.patch('/v1/me', requireAuth(), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const body = UpdateProfileSchema.parse(await c.req.json());
    const updated = await store.updateUserProfile(auth.sub, body);
    if (!updated) return c.json({ error: 'User not found' }, 404);
    return c.json({ user: updated });
  });

  // ---------------- GOOGLE MAPS (PLACES & LIVE DRIVING ETA) ----------------
  app.get('/v1/maps/autocomplete', async (c) => {
    const input = c.req.query('input') ?? '';
    const suggestions = await searchIndianPlaces(input, getMapsKey(c));
    return c.json({ suggestions });
  });

  app.get('/v1/maps/place-details', async (c) => {
    const placeId = c.req.query('placeId') ?? '';
    const location = await getPlaceCoordinates(placeId, getMapsKey(c));
    if (!location) return c.json({ error: 'Place not found' }, 404);
    return c.json({ location });
  });

  app.get('/v1/maps/directions', async (c) => {
    const originLat = Number(c.req.query('originLat'));
    const originLng = Number(c.req.query('originLng'));
    const destLat = Number(c.req.query('destLat'));
    const destLng = Number(c.req.query('destLng'));
    if (![originLat, originLng, destLat, destLng].every(Number.isFinite)) {
      return c.json({ error: 'Invalid coordinates' }, 400);
    }
    const eta = await getDrivingEta({
      originLat,
      originLng,
      destLat,
      destLng,
      apiKey: getMapsKey(c),
    });
    return c.json({ eta });
  });

  // ---------------- CATALOG & QUOTES ----------------
  app.get('/v1/catalog/zones', async (c) => {
    const store = getStore(c);
    const lat = Number(c.req.query('lat'));
    const lng = Number(c.req.query('lng'));
    const [zones, hubs, matchedZone] = await Promise.all([
      store.listActiveZones(),
      store.listHubs(),
      Number.isFinite(lat) && Number.isFinite(lng) ? store.resolveZone(lat, lng) : Promise.resolve(null),
    ]);

    return c.json({
      zones,
      hubs,
      matchedZone,
      serviceable: Boolean(matchedZone),
    });
  });

  app.get('/v1/catalog/services', async (c) => {
    const store = getStore(c);
    const services = await store.listActiveServices();
    return c.json({ services });
  });

  app.post('/v1/catalog/quote', async (c) => {
    const store = getStore(c);
    const body = BookingQuoteRequestSchema.parse(await c.req.json());
    const zones = await store.listActiveZones();
    const zone = zones.find((z) => z.id === body.zoneId);
    if (!zone) return c.json({ error: 'Zone not found' }, 404);

    const services = await store.listActiveServices();
    const items = body.items.map((item) => {
      const svc = services.find((s) => s.id === item.serviceId);
      if (!svc) throw new Error(`Service ${item.serviceId} unavailable`);
      return { service: svc, quantity: item.quantity };
    });

    const quote = calculateBookingQuote({
      mode: body.mode,
      items,
      surgeMultiplier: zone.surgeMultiplier,
      promoCode: body.promoCode,
    });
    return c.json({ quote });
  });

  // ---------------- CUSTOMER ADDRESSES, BOOKINGS, SUBSCRIPTIONS, SOS & CHAT ----------------
  app.get('/v1/addresses', requireAuth(['customer', 'admin']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const addresses = await store.listAddresses(auth.sub);
    return c.json({ addresses });
  });

  app.post('/v1/addresses', requireAuth(['customer', 'admin']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const body = CreateAddressSchema.parse(await c.req.json());
    const address = await store.createAddress(auth.sub, body);
    return c.json({ address }, 201);
  });

  app.get('/v1/bookings', requireAuth(['customer', 'partner', 'admin']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const bookings = await store.listBookingsForActor(auth.sub, auth.role);
    return c.json({ bookings });
  });

  app.get('/v1/bookings/:id/live', requireAuth(['customer', 'partner', 'admin']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const booking = await store.getBookingById(c.req.param('id'));
    if (!booking) return c.json({ error: 'Booking not found' }, 404);
    if (!canAccessBooking(booking, auth)) return c.json({ error: 'Forbidden' }, 403);

    const [partner, events] = await Promise.all([
      booking.partnerId ? store.getPartner(booking.partnerId) : Promise.resolve(null),
      store.listBookingEvents(booking.id),
    ]);
    const eta = partner
      ? await getDrivingEta({
          originLat: partner.currentLat,
          originLng: partner.currentLng,
          destLat: booking.address.lat,
          destLng: booking.address.lng,
          apiKey: getMapsKey(c),
        })
      : null;

    return c.json({
      booking,
      events,
      partnerLocation: partner
        ? { lat: partner.currentLat, lng: partner.currentLng, name: partner.name }
        : null,
      eta,
    });
  });

  app.post('/v1/bookings', requireAuth(['customer', 'admin']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const body = CreateBookingSchema.parse(await c.req.json());
    const user = (await store.getUserById(auth.sub)) ?? {
      id: auth.sub,
      phone: auth.phone,
      name: auth.name,
      whatsappOptIn: true,
      role: auth.role,
      createdAt: new Date().toISOString(),
    };
    const address = await store.getAddressById(body.addressId);
    if (!address) return c.json({ error: 'Address not found' }, 404);
    if (auth.role !== 'admin' && address.userId !== auth.sub) {
      return c.json({ error: 'Forbidden: address belongs to another user' }, 403);
    }

    const { booking, deduplicated } = await store.createBooking({
      customer: user,
      idempotencyKey: body.idempotencyKey,
      mode: body.mode,
      zoneId: body.zoneId,
      address,
      items: body.items,
      scheduledStartIso: body.scheduledStartIso,
      scheduledSlotLabel: body.scheduledSlotLabel,
      paymentMethod: body.paymentMethod,
      preferredPartnerId: body.preferredPartnerId,
      genderPreference: body.genderPreference,
      instructions: body.instructions,
      promoCode: body.promoCode,
    });

    return c.json({ booking, deduplicated }, deduplicated ? 200 : 201);
  });

  app.post('/v1/bookings/:id/cancel', requireAuth(['customer', 'admin']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const existing = await store.getBookingById(c.req.param('id'));
    if (!existing) return c.json({ error: 'Booking not found' }, 404);
    if (!canAccessBooking(existing, auth)) return c.json({ error: 'Forbidden' }, 403);
    const booking = await store.transitionBooking(existing.id, 'CANCELLED', auth.role, auth.sub);
    return c.json({ booking });
  });

  app.post('/v1/bookings/:id/rate', requireAuth(['customer']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const body = RateBookingSchema.parse(await c.req.json());
    const existing = await store.getBookingById(c.req.param('id'));
    if (!existing) return c.json({ error: 'Booking not found' }, 404);
    if (existing.customerId !== auth.sub) return c.json({ error: 'Forbidden' }, 403);

    const updated = await store.rateBooking(
      existing.id,
      auth.sub,
      body.stars,
      body.tags,
      body.comment,
      body.tipPaise,
      body.savePreferredPartner
    );
    return c.json({ booking: updated });
  });

  app.get('/v1/bookings/:id/messages', requireAuth(['customer', 'partner', 'admin']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const booking = await store.getBookingById(c.req.param('id'));
    if (!booking) return c.json({ error: 'Booking not found' }, 404);
    if (!canAccessBooking(booking, auth)) return c.json({ error: 'Forbidden' }, 403);
    const messages = await store.listMessages(booking.id);
    return c.json({ messages });
  });

  app.post('/v1/bookings/:id/messages', requireAuth(['customer', 'partner', 'admin']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const booking = await store.getBookingById(c.req.param('id'));
    if (!booking) return c.json({ error: 'Booking not found' }, 404);
    if (!canAccessBooking(booking, auth)) return c.json({ error: 'Forbidden' }, 403);
    const { body } = (await c.req.json()) as { body: string };
    if (!body?.trim()) return c.json({ error: 'Message cannot be empty' }, 400);
    const message = await store.addMessage(booking.id, auth.sub, auth.role, body.trim());
    return c.json({ message }, 201);
  });

  app.get('/v1/subscriptions', requireAuth(['customer']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const subscriptions = await store.listSubscriptions(auth.sub);
    return c.json({ subscriptions });
  });

  app.post('/v1/subscriptions', requireAuth(['customer']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const body = CreateSubscriptionSchema.parse(await c.req.json());
    const address = await store.getAddressById(body.addressId);
    if (!address || address.userId !== auth.sub) {
      return c.json({ error: 'Address not found' }, 404);
    }
    const nextRun = computeNextSubscriptionRun(body.cadence, body.repeatDays, new Date());
    const sub = await store.createSubscription({
      customerId: auth.sub,
      zoneId: body.zoneId,
      addressId: body.addressId,
      items: body.items,
      cadence: body.cadence,
      repeatDays: body.repeatDays,
      preferredTimeSlot: body.preferredTimeSlot,
      preferredPartnerId: body.preferredPartnerId,
      nextRunAt: nextRun.toISOString(),
    });
    return c.json({ subscription: sub }, 201);
  });

  app.post('/v1/sos', requireAuth(['customer', 'partner', 'admin']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const body = CreateSosAlertSchema.parse(await c.req.json());
    const booking = body.bookingId ? await store.getBookingById(body.bookingId) : null;
    if (booking && !canAccessBooking(booking, auth)) {
      return c.json({ error: 'Forbidden' }, 403);
    }
    const partner = auth.role === 'partner' ? await store.getPartner(auth.sub) : null;
    const customerAddresses = auth.role === 'customer' ? await store.listAddresses(auth.sub) : [];
    const lat = body.lat ?? booking?.address.lat ?? partner?.currentLat ?? customerAddresses[0]?.lat ?? 12.976;
    const lng = body.lng ?? booking?.address.lng ?? partner?.currentLng ?? customerAddresses[0]?.lng ?? 80.221;
    const alert = await store.createSosAlert({
      partnerId: auth.sub,
      reporterRole: auth.role,
      bookingId: body.bookingId,
      lat,
      lng,
      note: body.note ?? `${auth.role.toUpperCase()} triggered SOS emergency button`,
    });
    return c.json({ alert }, 201);
  });

  // ---------------- PARTNER APP ENDPOINTS ----------------
  app.post('/v1/partners/location', requireAuth(['partner']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const body = PartnerLocationPingSchema.parse(await c.req.json());
    if (body.isMockLocation) {
      return c.json({ error: 'Mock GPS location detected' }, 400);
    }
    const partner = await store.updatePartnerLocation(auth.sub, body.lat, body.lng, body.isOnline);
    if (!partner) return c.json({ error: 'Partner profile not found' }, 404);
    return c.json({ partner });
  });

  app.post('/v1/partners/bookings/:id/decline', requireAuth(['partner']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const existing = await store.getBookingById(c.req.param('id'));
    if (!existing) return c.json({ error: 'Booking not found' }, 404);
    if (existing.partnerId !== auth.sub) return c.json({ error: 'Forbidden: booking assigned to another Pro' }, 403);
    const booking = await store.declineAndCascadeBooking(existing.id, auth.sub);
    return c.json({ booking });
  });

  app.post('/v1/partners/bookings/:id/en-route', requireAuth(['partner']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const existing = await store.getBookingById(c.req.param('id'));
    if (!existing) return c.json({ error: 'Booking not found' }, 404);
    if (existing.partnerId !== auth.sub) return c.json({ error: 'Forbidden: booking assigned to another Pro' }, 403);
    const booking = await store.transitionBooking(existing.id, 'EN_ROUTE', 'partner', auth.sub);
    return c.json({ booking });
  });

  app.post('/v1/partners/bookings/:id/arrive', requireAuth(['partner']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const existing = await store.getBookingById(c.req.param('id'));
    if (!existing) return c.json({ error: 'Booking not found' }, 404);
    if (existing.partnerId !== auth.sub) return c.json({ error: 'Forbidden: booking assigned to another Pro' }, 403);
    const booking = await store.transitionBooking(existing.id, 'ARRIVED', 'partner', auth.sub);
    return c.json({ booking });
  });

  app.post('/v1/partners/bookings/:id/start', requireAuth(['partner']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const body = VerifyJobOtpSchema.parse(await c.req.json());
    const booking = await store.getBookingById(c.req.param('id'));
    if (!booking) return c.json({ error: 'Booking not found' }, 404);
    if (booking.partnerId !== auth.sub) return c.json({ error: 'Forbidden: booking assigned to another Pro' }, 403);
    if (booking.startOtp !== body.otp) {
      return c.json({ error: 'Invalid Start OTP' }, 400);
    }
    const updated = await store.transitionBooking(booking.id, 'IN_PROGRESS', 'partner', auth.sub);
    return c.json({ booking: updated });
  });

  app.post('/v1/partners/bookings/:id/complete', requireAuth(['partner']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const body = VerifyJobOtpSchema.parse(await c.req.json());
    const booking = await store.getBookingById(c.req.param('id'));
    if (!booking) return c.json({ error: 'Booking not found' }, 404);
    if (booking.partnerId !== auth.sub) return c.json({ error: 'Forbidden: booking assigned to another Pro' }, 403);
    if (booking.endOtp !== body.otp) {
      return c.json({ error: 'Invalid Completion OTP' }, 400);
    }
    const updated = await store.transitionBooking(booking.id, 'COMPLETED', 'partner', auth.sub);
    return c.json({ booking: updated });
  });

  app.post('/v1/partners/sos', requireAuth(['partner']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const body = CreateSosAlertSchema.parse(await c.req.json());
    const partner = await store.getPartner(auth.sub);
    const alert = await store.createSosAlert({
      partnerId: auth.sub,
      reporterRole: 'partner',
      bookingId: body.bookingId,
      lat: body.lat ?? partner?.currentLat ?? 12.976,
      lng: body.lng ?? partner?.currentLng ?? 80.221,
      note: body.note ?? 'Partner triggered SOS emergency button',
    });
    return c.json({ alert }, 201);
  });

  // ---------------- ADMIN OPS DASHBOARD ENDPOINTS (Authenticated Admin) ----------------
  app.use('/v1/admin/*', requireAuth(['admin']));

  app.get('/v1/admin/overview', async (c) => {
    const store = getStore(c);
    const [bookings, partners, zones, hubs, services, sosAlerts] = await Promise.all([
      store.listBookingsForActor('usr_admin_1', 'admin'),
      store.listPartners(),
      store.listActiveZones(),
      store.listHubs(),
      store.listAllServices(),
      store.listSosAlerts(),
    ]);

    const totalRevenuePaise = bookings
      .filter((b) => b.status !== 'CANCELLED' && b.status !== 'NO_PRO_FOUND')
      .reduce((acc, b) => acc + b.totalPaise, 0);

    return c.json({
      storage: (c.env?.DATABASE_URL ?? process.env.DATABASE_URL) ? 'neon-postgres' : 'memory',
      metrics: {
        totalBookings: bookings.length,
        activeBookings: bookings.filter((b) =>
          ['MATCHING', 'ASSIGNED', 'EN_ROUTE', 'ARRIVED', 'IN_PROGRESS'].includes(b.status)
        ).length,
        onlinePartners: partners.filter((p) => p.isOnline && p.kycStatus === 'verified').length,
        pendingKyc: partners.filter((p) => p.kycStatus === 'pending').length,
        openSosAlerts: sosAlerts.filter((a) => a.status === 'open').length,
        totalRevenuePaise,
      },
      bookings,
      partners,
      zones,
      hubs,
      services,
      sosAlerts,
    });
  });

  app.get('/v1/admin/bookings/:id/details', async (c) => {
    const store = getStore(c);
    const bookingId = c.req.param('id');
    const [booking, events, messages] = await Promise.all([
      store.getBookingById(bookingId),
      store.listBookingEvents(bookingId),
      store.listMessages(bookingId),
    ]);
    if (!booking) return c.json({ error: 'Booking not found' }, 404);
    return c.json({ booking, events, messages });
  });

  app.post('/v1/admin/services', async (c) => {
    const store = getStore(c);
    const body = UpsertServiceSchema.parse(await c.req.json());
    const { service, created } = await store.upsertService(body);
    return c.json({ service }, created ? 201 : 200);
  });

  app.patch('/v1/admin/partners/:id/kyc', async (c) => {
    const store = getStore(c);
    const { kycStatus } = (await c.req.json()) as { kycStatus: 'verified' | 'rejected' | 'pending' };
    const partner = await store.updatePartnerKyc(c.req.param('id'), kycStatus);
    if (!partner) return c.json({ error: 'Partner not found' }, 404);
    return c.json({ partner });
  });

  app.patch('/v1/admin/zones/:id', async (c) => {
    const store = getStore(c);
    const body = (await c.req.json()) as { isInstantEnabled?: boolean; surgeMultiplier?: number };
    const zone = await store.updateZone(c.req.param('id'), body);
    if (!zone) return c.json({ error: 'Zone not found' }, 404);
    return c.json({ zone });
  });

  app.post('/v1/admin/bookings/:id/reassign', async (c) => {
    const store = getStore(c);
    const { partnerId } = (await c.req.json()) as { partnerId: string };
    const booking = await store.reassignBooking(c.req.param('id'), partnerId);
    return c.json({ booking });
  });

  app.post('/v1/admin/bookings/:id/cancel', async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const booking = await store.transitionBooking(c.req.param('id'), 'CANCELLED', 'admin', auth.sub, 'Cancelled by Ops');
    return c.json({ booking });
  });

  app.patch('/v1/admin/sos/:id/resolve', async (c) => {
    const store = getStore(c);
    const alert = await store.resolveSosAlert(c.req.param('id'));
    if (!alert) return c.json({ error: 'Alert not found' }, 404);
    return c.json({ alert });
  });

  app.post('/v1/admin/sweep', async (c) => {
    const store = getStore(c);
    const summary = await store.runMaintenanceSweep();
    return c.json({ ok: true, ...summary });
  });

  // ---------------- PAYMENTS (RAZORPAY ZERO-MDR UPI & IDEMPOTENT WEBHOOK) ----------------
  app.post('/v1/payments/create-order', requireAuth(['customer', 'admin']), async (c) => {
    const store = getStore(c);
    const auth = c.get('auth');
    const { bookingId } = (await c.req.json()) as { bookingId: string };
    const booking = await store.getBookingById(bookingId);
    if (!booking) return c.json({ error: 'Booking not found' }, 404);
    if (!canAccessBooking(booking, auth)) return c.json({ error: 'Forbidden' }, 403);

    const order = await createRazorpayOrder({
      amountPaise: booking.totalPaise,
      receipt: booking.id,
      keyId: c.env?.RAZORPAY_KEY_ID ?? process.env.RAZORPAY_KEY_ID,
      keySecret: c.env?.RAZORPAY_KEY_SECRET ?? process.env.RAZORPAY_KEY_SECRET,
    });
    return c.json({ order });
  });

  app.post('/v1/payments/webhook', async (c) => {
    const store = getStore(c);
    const rawBody = await c.req.text();
    const signature = c.req.header('x-razorpay-signature') ?? '';
    const webhookSecret = c.env?.RAZORPAY_WEBHOOK_SECRET ?? process.env.RAZORPAY_WEBHOOK_SECRET;

    if (webhookSecret) {
      const valid = await verifyRazorpaySignature({
        payload: rawBody,
        signature,
        secret: webhookSecret,
      });
      if (!valid) {
        return c.json({ error: 'Invalid webhook signature' }, 401);
      }
    }

    const event = JSON.parse(rawBody) as {
      event?: string;
      payload?: { payment?: { entity?: { id?: string } } };
    };
    const eventId = event.payload?.payment?.entity?.id ?? rawBody.slice(0, 32);
    const isNew = await store.recordWebhookEvent(eventId);
    if (!isNew) {
      return c.json({ ok: true, deduplicated: true });
    }

    const redis = new UpstashRedisClient({
      url: c.env?.UPSTASH_REDIS_REST_URL,
      token: c.env?.UPSTASH_REDIS_REST_TOKEN,
    });
    void redis;

    return c.json({ ok: true, deduplicated: false, event: event.event ?? 'payment.captured' });
  });

  return app;
}

const app = createApp();

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledEvent, env: AppBindings, ctx: ExecutionContext) {
    const store = resolveStore(undefined, env?.DATABASE_URL);
    ctx.waitUntil(
      store.runMaintenanceSweep().then((res) => {
        console.log('[Cron] Maintenance sweep complete:', res);
      })
    );
  },
};
