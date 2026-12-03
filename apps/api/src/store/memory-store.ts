import {
  assertBookingTransition,
  calculateBookingQuote,
  type BookingStatus,
  type UserRole,
} from '@home-clean/shared';
import { SEED_HUBS, SEED_SERVICES, SEED_ZONES } from '@home-clean/db/seed';
import {
  computeNextSubscriptionRun,
  distanceKm,
  findBusyPartnerIds,
  rankDispatchCandidates,
  type DispatchCandidate,
} from '../lib/geo.ts';
import type {
  AddressRecord,
  BookingEventRecord,
  BookingRecord,
  ChatMessageRecord,
  CreateBookingInput,
  HubRecord,
  PartnerProfileRecord,
  PlatformStore,
  ServiceRecord,
  SosAlertRecord,
  SubscriptionRecord,
  UserRecord,
  ZoneRecord,
} from './types.ts';

function randomFourDigitOtp(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export class MemoryPlatformStore implements PlatformStore {
  users = new Map<string, UserRecord>();
  otpCodes = new Map<string, { code: string; expiresAtMs: number; role: UserRole }>();
  zones: ZoneRecord[] = SEED_ZONES.map((z) => ({ ...z }));
  hubs: HubRecord[] = SEED_HUBS.map((h) => ({ ...h }));
  services: ServiceRecord[] = SEED_SERVICES.map((s) => ({
    ...s,
    category: s.category as ServiceRecord['category'],
  }));
  addresses = new Map<string, AddressRecord>();
  partners = new Map<string, PartnerProfileRecord>();
  bookings = new Map<string, BookingRecord>();
  events = new Map<string, BookingEventRecord[]>();
  messages = new Map<string, ChatMessageRecord[]>();
  subscriptions = new Map<string, SubscriptionRecord>();
  sosAlerts = new Map<string, SosAlertRecord>();
  private webhookEvents = new Set<string>();
  private idempotencyIndex = new Map<string, string>();
  private declinedByBooking = new Map<string, Set<string>>();

  constructor() {
    this.seedDefaults();
  }

  private seedDefaults() {
    const admin: UserRecord = {
      id: 'usr_admin_1',
      phone: '9000000000',
      name: 'Ops Admin',
      whatsappOptIn: true,
      role: 'admin',
      createdAt: new Date().toISOString(),
    };
    const demoCustomer: UserRecord = {
      id: 'usr_cust_1',
      phone: '9840099999',
      name: 'Karthik S',
      email: 'karthik@homeclean.in',
      whatsappOptIn: true,
      role: 'customer',
      createdAt: new Date().toISOString(),
    };
    this.users.set(admin.id, admin);
    this.users.set(demoCustomer.id, demoCustomer);

    this.addresses.set('addr_demo_1', {
      id: 'addr_demo_1',
      userId: demoCustomer.id,
      label: 'Home',
      fullAddress: 'Flat 3B, Ceebros Park, Velachery Main Rd, Chennai',
      landmark: 'Near Phoenix MarketCity',
      apartmentGateNote: 'Use Gate 2, tell security HomeClean',
      lat: 12.976,
      lng: 80.221,
    });

    const hubMap = new Map(this.hubs.map((h) => [h.id, h.name]));
    const seedPartners: PartnerProfileRecord[] = [
      {
        userId: 'usr_pro_1',
        name: 'Lakshmi Devi',
        phone: '9840011111',
        hubId: 'hub_velachery_1',
        hubName: hubMap.get('hub_velachery_1'),
        kycStatus: 'verified',
        gender: 'female',
        skills: ['cleaning', 'kitchen', 'laundry', 'hourly', 'deep_clean'],
        ratingAvg: 4.9,
        completedJobs: 142,
        isOnline: true,
        currentLat: 12.9765,
        currentLng: 80.2215,
      },
      {
        userId: 'usr_pro_2',
        name: 'Kavitha M',
        phone: '9840022222',
        hubId: 'hub_annanagar_1',
        hubName: hubMap.get('hub_annanagar_1'),
        kycStatus: 'verified',
        gender: 'female',
        skills: ['cleaning', 'kitchen', 'laundry', 'hourly'],
        ratingAvg: 4.8,
        completedJobs: 96,
        isOnline: true,
        currentLat: 13.0858,
        currentLng: 80.2108,
      },
      {
        userId: 'usr_pro_3',
        name: 'Selvi R',
        phone: '9840033333',
        hubId: 'hub_cbe_1',
        hubName: hubMap.get('hub_cbe_1'),
        kycStatus: 'verified',
        gender: 'female',
        skills: ['cleaning', 'kitchen', 'hourly'],
        ratingAvg: 4.95,
        completedJobs: 210,
        isOnline: true,
        currentLat: 11.0094,
        currentLng: 76.9508,
      },
      {
        userId: 'usr_pro_4',
        name: 'Meena K',
        phone: '9840044444',
        hubId: 'hub_velachery_1',
        hubName: hubMap.get('hub_velachery_1'),
        kycStatus: 'pending',
        gender: 'female',
        skills: ['cleaning', 'laundry'],
        ratingAvg: 4.7,
        completedJobs: 0,
        isOnline: false,
        currentLat: 12.978,
        currentLng: 80.219,
      },
    ];

    for (const p of seedPartners) {
      this.users.set(p.userId, {
        id: p.userId,
        phone: p.phone,
        name: p.name,
        whatsappOptIn: true,
        role: 'partner',
        createdAt: new Date().toISOString(),
      });
      this.partners.set(p.userId, p);
    }
  }

  private pushEvent(bookingId: string, toStatus: string, actorId: string, fromStatus?: string, note?: string) {
    const list = this.events.get(bookingId) ?? [];
    list.push({
      id: `be_${crypto.randomUUID().slice(0, 8)}`,
      bookingId,
      fromStatus,
      toStatus,
      actorId,
      note,
      createdAt: new Date().toISOString(),
    });
    this.events.set(bookingId, list);
  }

  async saveOtpChallenge(phone: string, role: UserRole, code: string, ttlSec = 300) {
    this.otpCodes.set(`${role}:${phone}`, { code, role, expiresAtMs: Date.now() + ttlSec * 1000 });
  }

  async verifyOtpChallenge(phone: string, role: UserRole, code: string): Promise<boolean> {
    const key = `${role}:${phone}`;
    const record = this.otpCodes.get(key);
    if (!record || record.expiresAtMs <= Date.now() || record.code !== code) return false;
    this.otpCodes.delete(key);
    return true;
  }

  async findOrCreateUser(phone: string, role: UserRole, name?: string): Promise<UserRecord> {
    for (const user of this.users.values()) {
      if (user.phone === phone) {
        if (user.role !== role) {
          throw new Error(`This mobile number is already registered as a ${user.role} account.`);
        }
        return user;
      }
    }
    const id = `usr_${role}_${crypto.randomUUID().slice(0, 8)}`;
    const user: UserRecord = {
      id,
      phone,
      name: name ?? (role === 'partner' ? 'New Partner' : 'Customer'),
      whatsappOptIn: true,
      role,
      createdAt: new Date().toISOString(),
    };
    this.users.set(id, user);
    if (role === 'partner') {
      const hub = this.hubs[0];
      this.partners.set(id, {
        userId: id,
        name: user.name,
        phone,
        hubId: hub?.id ?? 'hub_velachery_1',
        hubName: hub?.name ?? 'Velachery Bypass Hub',
        kycStatus: 'pending',
        gender: 'female',
        skills: ['cleaning', 'kitchen', 'hourly'],
        ratingAvg: 5.0,
        completedJobs: 0,
        isOnline: false,
        currentLat: 12.976,
        currentLng: 80.221,
      });
    }
    return user;
  }

  async getUserById(id: string): Promise<UserRecord | null> {
    return this.users.get(id) ?? null;
  }

  async updateUserProfile(
    userId: string,
    patch: { name?: string; email?: string; whatsappOptIn?: boolean; preferredPartnerId?: string | null }
  ): Promise<UserRecord | null> {
    const user = this.users.get(userId);
    if (!user) return null;
    if (typeof patch.name === 'string' && patch.name.trim()) user.name = patch.name.trim();
    if (typeof patch.email === 'string') user.email = patch.email.trim() || undefined;
    if (typeof patch.whatsappOptIn === 'boolean') user.whatsappOptIn = patch.whatsappOptIn;
    if (patch.preferredPartnerId !== undefined) {
      user.preferredPartnerId = patch.preferredPartnerId ?? undefined;
    }
    return user;
  }

  async listActiveZones(): Promise<ZoneRecord[]> {
    return this.zones.filter((z) => z.isActive);
  }

  async listHubs(): Promise<HubRecord[]> {
    return this.hubs;
  }

  async resolveZone(lat: number, lng: number): Promise<ZoneRecord | null> {
    let best: { zone: ZoneRecord; dist: number } | null = null;
    for (const z of this.zones) {
      if (!z.isActive) continue;
      const dist = distanceKm(lat, lng, z.centerLat, z.centerLng);
      if (dist <= z.radiusKm && (!best || dist < best.dist)) {
        best = { zone: z, dist };
      }
    }
    return best?.zone ?? null;
  }

  async updateZone(zoneId: string, patch: { isInstantEnabled?: boolean; surgeMultiplier?: number }) {
    const zone = this.zones.find((z) => z.id === zoneId);
    if (!zone) return null;
    if (typeof patch.isInstantEnabled === 'boolean') zone.isInstantEnabled = patch.isInstantEnabled;
    if (typeof patch.surgeMultiplier === 'number') zone.surgeMultiplier = patch.surgeMultiplier;
    return zone;
  }

  async listActiveServices(): Promise<ServiceRecord[]> {
    return this.services.filter((s) => s.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async listAllServices(): Promise<ServiceRecord[]> {
    return [...this.services].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async upsertService(input: Omit<ServiceRecord, 'id' | 'sortOrder'>) {
    const existing = this.services.find((s) => s.slug === input.slug);
    if (existing) {
      Object.assign(existing, input);
      return { service: existing, created: false };
    }
    const service: ServiceRecord = {
      id: `svc_${crypto.randomUUID().slice(0, 8)}`,
      ...input,
      sortOrder: this.services.length + 1,
    };
    this.services.push(service);
    return { service, created: true };
  }

  async listAddresses(userId: string): Promise<AddressRecord[]> {
    return Array.from(this.addresses.values()).filter((a) => a.userId === userId);
  }

  async getAddressById(id: string): Promise<AddressRecord | null> {
    return this.addresses.get(id) ?? null;
  }

  async createAddress(userId: string, input: Omit<AddressRecord, 'id' | 'userId'>): Promise<AddressRecord> {
    const addr: AddressRecord = { id: `addr_${crypto.randomUUID().slice(0, 8)}`, userId, ...input };
    this.addresses.set(addr.id, addr);
    return addr;
  }

  async listPartners(): Promise<PartnerProfileRecord[]> {
    return Array.from(this.partners.values());
  }

  async getPartner(userId: string): Promise<PartnerProfileRecord | null> {
    return this.partners.get(userId) ?? null;
  }

  async updatePartnerLocation(userId: string, lat: number, lng: number, isOnline: boolean) {
    const partner = this.partners.get(userId);
    if (!partner) return null;
    partner.currentLat = lat;
    partner.currentLng = lng;
    partner.isOnline = isOnline;
    return partner;
  }

  async updatePartnerKyc(userId: string, kycStatus: 'pending' | 'verified' | 'rejected') {
    const partner = this.partners.get(userId);
    if (!partner) return null;
    partner.kycStatus = kycStatus;
    return partner;
  }

  async listBookingsForActor(actorId: string, role: UserRole): Promise<BookingRecord[]> {
    const all = Array.from(this.bookings.values());
    const filtered =
      role === 'admin'
        ? all
        : role === 'partner'
          ? all.filter((b) => b.partnerId === actorId)
          : all.filter((b) => b.customerId === actorId);
    return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getBookingById(id: string): Promise<BookingRecord | null> {
    return this.bookings.get(id) ?? null;
  }

  async listBookingEvents(bookingId: string): Promise<BookingEventRecord[]> {
    return this.events.get(bookingId) ?? [];
  }

  private matchBestPartner(
    booking: BookingRecord,
    requiredCategories: string[],
    excludedPartnerIds: Set<string>,
    preferredPartnerId?: string,
    genderPreference?: 'any' | 'female' | 'male'
  ) {
    const targetStartMs = new Date(booking.scheduledStart).getTime();
    const busyPartnerIds = findBusyPartnerIds({
      bookings: Array.from(this.bookings.values()),
      targetStartMs: Number.isFinite(targetStartMs) ? targetStartMs : Date.now(),
      excludeBookingId: booking.id,
    });

    const candidates: DispatchCandidate[] = Array.from(this.partners.values())
      .filter((p) => !busyPartnerIds.has(p.userId) && !excludedPartnerIds.has(p.userId))
      .map((p) => ({
        userId: p.userId,
        name: p.name,
        lat: p.currentLat,
        lng: p.currentLng,
        ratingAvg: p.ratingAvg,
        gender: p.gender,
        isOnline: p.isOnline,
        kycStatus: p.kycStatus,
        skills: p.skills,
      }));

    return rankDispatchCandidates({
      targetLat: booking.address.lat,
      targetLng: booking.address.lng,
      candidates,
      requiredCategories,
      preferredPartnerId,
      genderPreference,
    })[0];
  }

  async createBooking(params: CreateBookingInput): Promise<{ booking: BookingRecord; deduplicated: boolean }> {
    const idemLookup = `${params.customer.id}:${params.idempotencyKey}`;
    const existingId = this.idempotencyIndex.get(idemLookup);
    if (existingId) {
      const existing = this.bookings.get(existingId);
      if (existing) return { booking: existing, deduplicated: true };
    }

    const zone = this.zones.find((z) => z.id === params.zoneId);
    if (!zone || !zone.isActive) throw new Error('Selected zone is not active');
    if (params.mode === 'instant' && !zone.isInstantEnabled) {
      throw new Error(`15-min instant dispatch is currently paused in ${zone.name}`);
    }

    const resolvedItems = params.items.map((item) => {
      const svc = this.services.find((s) => s.id === item.serviceId && s.isActive);
      if (!svc) throw new Error(`Service ${item.serviceId} not found or inactive`);
      return { service: svc, quantity: item.quantity };
    });

    const quote = calculateBookingQuote({
      mode: params.mode,
      items: resolvedItems,
      surgeMultiplier: zone.surgeMultiplier,
      promoCode: params.promoCode,
    });

    const bookingId = `bk_${crypto.randomUUID().slice(0, 8)}`;
    const nowIso = new Date().toISOString();

    const booking: BookingRecord = {
      id: bookingId,
      idempotencyKey: params.idempotencyKey,
      customerId: params.customer.id,
      customerName: params.customer.name,
      zoneId: zone.id,
      address: params.address,
      mode: params.mode,
      status: params.mode === 'instant' ? 'MATCHING' : 'CONFIRMED',
      scheduledStart: params.scheduledStartIso ?? nowIso,
      scheduledSlotLabel: params.scheduledSlotLabel,
      estimatedDurationMin: quote.estimatedDurationMin,
      items: resolvedItems.map((r) => ({
        serviceId: r.service.id,
        serviceName: r.service.name,
        quantity: r.quantity,
        unitPricePaise: r.service.basePricePaise,
      })),
      subtotalPaise: quote.subtotalPaise,
      instantFeePaise: quote.instantFeePaise,
      discountPaise: quote.discountPaise,
      gstPaise: quote.gstPaise,
      totalPaise: quote.totalPaise,
      partnerPayoutPaise: quote.partnerPayoutPaise,
      paymentMethod: params.paymentMethod,
      startOtp: randomFourDigitOtp(),
      endOtp: randomFourDigitOtp(),
      instructions: params.instructions,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const requiredCategories = Array.from(new Set(resolvedItems.map((r) => r.service.category)));
    const winner = this.matchBestPartner(
      booking,
      requiredCategories,
      new Set(),
      params.preferredPartnerId ?? params.customer.preferredPartnerId,
      params.genderPreference
    );
    if (winner) {
      const partner = this.partners.get(winner.candidate.userId);
      booking.partnerId = winner.candidate.userId;
      booking.partnerName = winner.candidate.name;
      booking.partnerPhone = partner?.phone;
      booking.partnerRatingAvg = partner?.ratingAvg;
      booking.partnerCompletedJobs = partner?.completedJobs;
      booking.etaMinutes = winner.etaMinutes;
      booking.status = 'ASSIGNED';
    }

    this.bookings.set(booking.id, booking);
    this.idempotencyIndex.set(idemLookup, booking.id);
    this.pushEvent(
      booking.id,
      booking.status,
      params.customer.id,
      undefined,
      winner ? `Matched partner ${winner.candidate.name}` : 'Awaiting partner match'
    );
    return { booking, deduplicated: false };
  }

  async transitionBooking(
    bookingId: string,
    toStatus: BookingStatus,
    actorRole: UserRole,
    actorId = 'system',
    note?: string
  ): Promise<BookingRecord> {
    const booking = this.bookings.get(bookingId);
    if (!booking) throw new Error('Booking not found');
    const prev = booking.status;
    assertBookingTransition(prev, toStatus, actorRole);
    booking.status = toStatus;
    booking.updatedAt = new Date().toISOString();
    this.pushEvent(bookingId, toStatus, actorId, prev, note);

    if (toStatus === 'COMPLETED' && booking.partnerId) {
      const partner = this.partners.get(booking.partnerId);
      if (partner) {
        partner.completedJobs += 1;
        booking.partnerCompletedJobs = partner.completedJobs;
      }
    }
    return booking;
  }

  async declineAndCascadeBooking(bookingId: string, partnerId: string): Promise<BookingRecord> {
    const booking = this.bookings.get(bookingId);
    if (!booking) throw new Error('Booking not found');
    const declined = this.declinedByBooking.get(bookingId) ?? new Set<string>();
    declined.add(partnerId);
    this.declinedByBooking.set(bookingId, declined);

    const requiredCategories = Array.from(
      new Set(
        booking.items
          .map((i) => this.services.find((s) => s.id === i.serviceId)?.category)
          .filter((c): c is ServiceRecord['category'] => Boolean(c))
      )
    );

    const nextWinner = this.matchBestPartner(booking, requiredCategories, declined);
    if (nextWinner) {
      const partner = this.partners.get(nextWinner.candidate.userId);
      booking.partnerId = nextWinner.candidate.userId;
      booking.partnerName = nextWinner.candidate.name;
      booking.partnerPhone = partner?.phone;
      booking.partnerRatingAvg = partner?.ratingAvg;
      booking.partnerCompletedJobs = partner?.completedJobs;
      booking.etaMinutes = nextWinner.etaMinutes;
      booking.status = 'ASSIGNED';
      this.pushEvent(bookingId, 'ASSIGNED', partnerId, booking.status, `Cascaded to ${nextWinner.candidate.name}`);
    } else {
      booking.partnerId = undefined;
      booking.partnerName = undefined;
      booking.partnerPhone = undefined;
      booking.status = 'NO_PRO_FOUND';
      this.pushEvent(bookingId, 'NO_PRO_FOUND', partnerId, booking.status, 'All nearby pros declined or busy');
    }
    booking.updatedAt = new Date().toISOString();
    return booking;
  }

  async reassignBooking(bookingId: string, partnerId: string): Promise<BookingRecord> {
    const booking = this.bookings.get(bookingId);
    const partner = this.partners.get(partnerId);
    if (!booking) throw new Error('Booking not found');
    if (!partner) throw new Error('Partner not found');
    const prev = booking.status;
    booking.partnerId = partner.userId;
    booking.partnerName = partner.name;
    booking.partnerPhone = partner.phone;
    booking.partnerRatingAvg = partner.ratingAvg;
    booking.partnerCompletedJobs = partner.completedJobs;
    booking.status = 'ASSIGNED';
    booking.updatedAt = new Date().toISOString();
    this.pushEvent(bookingId, 'ASSIGNED', 'usr_admin_1', prev, `Ops reassigned to ${partner.name}`);
    return booking;
  }

  async rateBooking(
    bookingId: string,
    customerId: string,
    stars: number,
    tags: string[],
    _comment?: string,
    tipPaise = 0,
    savePreferredPartner = false
  ) {
    const updated = await this.transitionBooking(bookingId, 'RATED', 'customer', customerId);
    updated.ratingStars = stars;
    updated.tipPaise = tipPaise;
    if (updated.partnerId) {
      const partner = this.partners.get(updated.partnerId);
      if (partner) {
        const ratedCount = Array.from(this.bookings.values()).filter(
          (b) => b.partnerId === partner.userId && typeof b.ratingStars === 'number'
        ).length;
        const avg = (partner.ratingAvg * Math.max(1, ratedCount - 1) + stars) / Math.max(1, ratedCount);
        partner.ratingAvg = Number(avg.toFixed(2));
        updated.partnerRatingAvg = partner.ratingAvg;
      }
      if (savePreferredPartner) {
        await this.updateUserProfile(customerId, { preferredPartnerId: updated.partnerId });
      }
    }
    return updated;
  }

  async listMessages(bookingId: string): Promise<ChatMessageRecord[]> {
    return this.messages.get(bookingId) ?? [];
  }

  async addMessage(bookingId: string, senderId: string, senderRole: UserRole, body: string) {
    const msg: ChatMessageRecord = {
      id: `msg_${crypto.randomUUID().slice(0, 8)}`,
      bookingId,
      senderId,
      senderRole,
      body,
      createdAt: new Date().toISOString(),
    };
    const list = this.messages.get(bookingId) ?? [];
    list.push(msg);
    this.messages.set(bookingId, list);
    return msg;
  }

  async listSubscriptions(customerId: string): Promise<SubscriptionRecord[]> {
    return Array.from(this.subscriptions.values()).filter((s) => s.customerId === customerId);
  }

  async createSubscription(input: Omit<SubscriptionRecord, 'id' | 'status'>) {
    const sub: SubscriptionRecord = {
      id: `sub_${crypto.randomUUID().slice(0, 8)}`,
      status: 'active',
      ...input,
    };
    this.subscriptions.set(sub.id, sub);
    return sub;
  }

  async listSosAlerts(): Promise<SosAlertRecord[]> {
    return Array.from(this.sosAlerts.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createSosAlert(input: {
    partnerId: string;
    reporterRole?: UserRole;
    bookingId?: string;
    lat: number;
    lng: number;
    note?: string;
  }) {
    const user = this.users.get(input.partnerId);
    const alert: SosAlertRecord = {
      id: `sos_${crypto.randomUUID().slice(0, 8)}`,
      partnerId: input.partnerId,
      reporterRole: input.reporterRole ?? user?.role ?? 'partner',
      partnerName: user?.name,
      bookingId: input.bookingId,
      lat: input.lat,
      lng: input.lng,
      note: input.note,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    this.sosAlerts.set(alert.id, alert);
    return alert;
  }

  async resolveSosAlert(id: string): Promise<SosAlertRecord | null> {
    const alert = this.sosAlerts.get(id);
    if (!alert) return null;
    alert.status = 'resolved';
    return alert;
  }

  async runMaintenanceSweep(): Promise<{ timedOutBookings: number; generatedSubscriptions: number }> {
    const now = Date.now();
    let timedOutBookings = 0;
    let generatedSubscriptions = 0;

    for (const bk of this.bookings.values()) {
      if (bk.status === 'MATCHING' && now - new Date(bk.createdAt).getTime() > 15 * 60_000) {
        await this.transitionBooking(bk.id, 'NO_PRO_FOUND', 'admin', 'system_cron', 'Matching SLA timeout');
        timedOutBookings += 1;
      }
    }

    for (const sub of this.subscriptions.values()) {
      if (sub.status !== 'active') continue;
      if (new Date(sub.nextRunAt).getTime() <= now) {
        const customer = this.users.get(sub.customerId);
        const address = this.addresses.get(sub.addressId);
        if (customer && address) {
          await this.createBooking({
            customer,
            idempotencyKey: `sub_${sub.id}_${sub.nextRunAt}`,
            mode: 'recurring',
            zoneId: sub.zoneId,
            address,
            items: sub.items,
            scheduledStartIso: sub.nextRunAt,
            scheduledSlotLabel: `Repeat (${sub.preferredTimeSlot})`,
            paymentMethod: 'pay_after_service',
            preferredPartnerId: sub.preferredPartnerId,
            genderPreference: 'any',
          });
          sub.nextRunAt = computeNextSubscriptionRun(sub.cadence, sub.repeatDays, new Date(now)).toISOString();
          generatedSubscriptions += 1;
        }
      }
    }

    return { timedOutBookings, generatedSubscriptions };
  }

  async recordWebhookEvent(eventId: string): Promise<boolean> {
    if (this.webhookEvents.has(eventId)) return false;
    this.webhookEvents.add(eventId);
    return true;
  }
}

export const defaultStore = new MemoryPlatformStore();
