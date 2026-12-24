import {
  addresses,
  and,
  bookingEvents,
  bookingItems,
  bookingMessages,
  bookings,
  createDb,
  desc,
  eq,
  hubs,
  inArray,
  otpChallenges,
  partnerProfiles,
  paymentsLedger,
  reviews,
  services,
  sosAlerts,
  subscriptions,
  users,
  zones,
  type HomeCleanDb,
} from '@home-clean/db';
import {
  assertBookingTransition,
  calculateBookingQuote,
  type BookingMode,
  type BookingStatus,
  type UserRole,
} from '@home-clean/shared';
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

function mapUserRow(u: typeof users.$inferSelect): UserRecord {
  return {
    id: u.id,
    phone: u.phone,
    name: u.name,
    email: u.email ?? undefined,
    whatsappOptIn: u.whatsappOptIn,
    preferredPartnerId: u.preferredPartnerId ?? undefined,
    role: u.role as UserRole,
    createdAt: u.createdAt.toISOString(),
  };
}

export class PostgresPlatformStore implements PlatformStore {
  private readonly db: HomeCleanDb;

  constructor(databaseUrl: string) {
    this.db = createDb(databaseUrl);
  }

  async saveOtpChallenge(phone: string, role: UserRole, code: string, ttlSec = 300) {
    await this.db.insert(otpChallenges).values({
      id: `otp_${crypto.randomUUID().slice(0, 10)}`,
      phone,
      role,
      codeHash: code,
      expiresAt: new Date(Date.now() + ttlSec * 1000),
    });
  }

  async verifyOtpChallenge(phone: string, role: UserRole, code: string): Promise<boolean> {
    const rows = await this.db
      .select()
      .from(otpChallenges)
      .where(and(eq(otpChallenges.phone, phone), eq(otpChallenges.role, role)))
      .orderBy(desc(otpChallenges.createdAt))
      .limit(1);

    const latest = rows[0];
    if (!latest || latest.expiresAt.getTime() <= Date.now() || latest.codeHash !== code) {
      return false;
    }
    await this.db.delete(otpChallenges).where(eq(otpChallenges.id, latest.id));
    return true;
  }

  async findOrCreateUser(phone: string, role: UserRole, name?: string): Promise<UserRecord> {
    const existing = await this.db.select().from(users).where(eq(users.phone, phone)).limit(1);
    if (existing[0]) {
      if (existing[0].role !== role) {
        throw new Error(`This mobile number is already registered as a ${existing[0].role} account.`);
      }
      return mapUserRow(existing[0]);
    }

    const id = `usr_${role}_${crypto.randomUUID().slice(0, 8)}`;
    const userName = name ?? (role === 'partner' ? 'New Partner' : 'Customer');
    const [inserted] = await this.db
      .insert(users)
      .values({ id, phone, name: userName, role, whatsappOptIn: true })
      .returning();

    if (role === 'partner') {
      await this.db.insert(partnerProfiles).values({
        userId: id,
        hubId: 'hub_velachery_1',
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

    return mapUserRow(inserted!);
  }

  async getUserById(id: string): Promise<UserRecord | null> {
    const rows = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return rows[0] ? mapUserRow(rows[0]) : null;
  }

  async updateUserProfile(
    userId: string,
    patch: { name?: string; email?: string; whatsappOptIn?: boolean; preferredPartnerId?: string | null }
  ): Promise<UserRecord | null> {
    const existing = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!existing[0]) return null;

    const values: Partial<typeof users.$inferInsert> = {};
    if (typeof patch.name === 'string' && patch.name.trim()) values.name = patch.name.trim();
    if (typeof patch.email === 'string') values.email = patch.email.trim() || null;
    if (typeof patch.whatsappOptIn === 'boolean') values.whatsappOptIn = patch.whatsappOptIn;
    if (patch.preferredPartnerId !== undefined) values.preferredPartnerId = patch.preferredPartnerId;

    if (Object.keys(values).length === 0) return mapUserRow(existing[0]);

    const [updated] = await this.db
      .update(users)
      .set(values)
      .where(eq(users.id, userId))
      .returning();
    return updated ? mapUserRow(updated) : null;
  }

  async listActiveZones(): Promise<ZoneRecord[]> {
    return this.db.select().from(zones).where(eq(zones.isActive, true));
  }

  async listHubs(): Promise<HubRecord[]> {
    return this.db.select().from(hubs);
  }

  async resolveZone(lat: number, lng: number): Promise<ZoneRecord | null> {
    const active = await this.listActiveZones();
    let best: { zone: ZoneRecord; dist: number } | null = null;
    for (const z of active) {
      const dist = distanceKm(lat, lng, z.centerLat, z.centerLng);
      if (dist <= z.radiusKm && (!best || dist < best.dist)) {
        best = { zone: z, dist };
      }
    }
    return best?.zone ?? null;
  }

  async updateZone(zoneId: string, patch: { isInstantEnabled?: boolean; surgeMultiplier?: number }) {
    const rows = await this.db.select().from(zones).where(eq(zones.id, zoneId)).limit(1);
    if (!rows[0]) return null;
    const [updated] = await this.db
      .update(zones)
      .set({
        ...(typeof patch.isInstantEnabled === 'boolean' ? { isInstantEnabled: patch.isInstantEnabled } : {}),
        ...(typeof patch.surgeMultiplier === 'number' ? { surgeMultiplier: patch.surgeMultiplier } : {}),
      })
      .where(eq(zones.id, zoneId))
      .returning();
    return updated ?? null;
  }

  async listActiveServices(): Promise<ServiceRecord[]> {
    const rows = await this.db.select().from(services).where(eq(services.isActive, true));
    return rows
      .map((s) => ({ ...s, category: s.category as ServiceRecord['category'] }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async listAllServices(): Promise<ServiceRecord[]> {
    const rows = await this.db.select().from(services);
    return rows
      .map((s) => ({ ...s, category: s.category as ServiceRecord['category'] }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async upsertService(input: Omit<ServiceRecord, 'id' | 'sortOrder'>) {
    const existing = await this.db.select().from(services).where(eq(services.slug, input.slug)).limit(1);
    if (existing[0]) {
      const [updated] = await this.db
        .update(services)
        .set(input)
        .where(eq(services.id, existing[0].id))
        .returning();
      return {
        service: { ...updated!, category: updated!.category as ServiceRecord['category'] },
        created: false,
      };
    }

    const all = await this.db.select().from(services);
    const id = `svc_${crypto.randomUUID().slice(0, 8)}`;
    const [created] = await this.db
      .insert(services)
      .values({ id, ...input, sortOrder: all.length + 1 })
      .returning();
    return {
      service: { ...created!, category: created!.category as ServiceRecord['category'] },
      created: true,
    };
  }

  async listAddresses(userId: string): Promise<AddressRecord[]> {
    const rows = await this.db.select().from(addresses).where(eq(addresses.userId, userId));
    return rows.map((a) => ({
      id: a.id,
      userId: a.userId,
      label: a.label,
      fullAddress: a.fullAddress,
      landmark: a.landmark ?? undefined,
      apartmentGateNote: a.apartmentGateNote ?? undefined,
      lat: a.lat,
      lng: a.lng,
    }));
  }

  async getAddressById(id: string): Promise<AddressRecord | null> {
    const rows = await this.db.select().from(addresses).where(eq(addresses.id, id)).limit(1);
    const a = rows[0];
    if (!a) return null;
    return {
      id: a.id,
      userId: a.userId,
      label: a.label,
      fullAddress: a.fullAddress,
      landmark: a.landmark ?? undefined,
      apartmentGateNote: a.apartmentGateNote ?? undefined,
      lat: a.lat,
      lng: a.lng,
    };
  }

  async createAddress(userId: string, input: Omit<AddressRecord, 'id' | 'userId'>): Promise<AddressRecord> {
    const id = `addr_${crypto.randomUUID().slice(0, 8)}`;
    await this.db.insert(addresses).values({ id, userId, ...input });
    return { id, userId, ...input };
  }

  async listPartners(): Promise<PartnerProfileRecord[]> {
    const [profiles, allUsers, allHubs] = await Promise.all([
      this.db.select().from(partnerProfiles),
      this.db.select().from(users).where(eq(users.role, 'partner')),
      this.db.select().from(hubs),
    ]);
    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const hubMap = new Map(allHubs.map((h) => [h.id, h.name]));
    return profiles.map((p) => {
      const u = userMap.get(p.userId);
      const hubId = p.hubId ?? 'hub_velachery_1';
      return {
        userId: p.userId,
        name: u?.name ?? 'Partner',
        phone: u?.phone ?? '',
        hubId,
        hubName: hubMap.get(hubId),
        kycStatus: p.kycStatus as PartnerProfileRecord['kycStatus'],
        gender: (p.gender as 'female' | 'male') ?? 'female',
        skills: p.skills ?? [],
        ratingAvg: p.ratingAvg,
        completedJobs: p.completedJobs,
        isOnline: p.isOnline,
        currentLat: p.currentLat ?? 12.976,
        currentLng: p.currentLng ?? 80.221,
      };
    });
  }

  async getPartner(userId: string): Promise<PartnerProfileRecord | null> {
    const list = await this.listPartners();
    return list.find((p) => p.userId === userId) ?? null;
  }

  async updatePartnerLocation(userId: string, lat: number, lng: number, isOnline: boolean) {
    await this.db
      .update(partnerProfiles)
      .set({ currentLat: lat, currentLng: lng, isOnline, lastSeenAt: new Date() })
      .where(eq(partnerProfiles.userId, userId));
    return this.getPartner(userId);
  }

  async updatePartnerKyc(userId: string, kycStatus: 'pending' | 'verified' | 'rejected') {
    await this.db
      .update(partnerProfiles)
      .set({ kycStatus })
      .where(eq(partnerProfiles.userId, userId));
    return this.getPartner(userId);
  }

  private async hydrateBookings(rows: Array<typeof bookings.$inferSelect>): Promise<BookingRecord[]> {
    if (rows.length === 0) return [];
    const bookingIds = Array.from(new Set(rows.map((r) => r.id)));
    const userIds = Array.from(
      new Set(rows.flatMap((r) => (r.partnerId ? [r.customerId, r.partnerId] : [r.customerId])))
    );
    const addressIds = Array.from(new Set(rows.map((r) => r.addressId)));
    const partnerIds = Array.from(
      new Set(rows.map((r) => r.partnerId).filter((id): id is string => Boolean(id)))
    );

    const [allItems, allUsers, allAddrs, allReviews, allPartners] = await Promise.all([
      this.db.select().from(bookingItems).where(inArray(bookingItems.bookingId, bookingIds)),
      this.db.select().from(users).where(inArray(users.id, userIds)),
      this.db.select().from(addresses).where(inArray(addresses.id, addressIds)),
      this.db.select().from(reviews).where(inArray(reviews.bookingId, bookingIds)),
      partnerIds.length > 0
        ? this.db.select().from(partnerProfiles).where(inArray(partnerProfiles.userId, partnerIds))
        : Promise.resolve([]),
    ]);
    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const addrMap = new Map(allAddrs.map((a) => [a.id, a]));
    const reviewMap = new Map(allReviews.map((r) => [r.bookingId, r]));
    const partnerMap = new Map(allPartners.map((p) => [p.userId, p]));

    return rows.map((b) => {
      const cust = userMap.get(b.customerId);
      const partUser = b.partnerId ? userMap.get(b.partnerId) : undefined;
      const partProfile = b.partnerId ? partnerMap.get(b.partnerId) : undefined;
      const addr = addrMap.get(b.addressId);
      const rev = reviewMap.get(b.id);
      const items = allItems
        .filter((i) => i.bookingId === b.id)
        .map((i) => ({
          serviceId: i.serviceId,
          serviceName: i.serviceName,
          quantity: i.quantity,
          unitPricePaise: i.unitPricePaise,
        }));

      return {
        id: b.id,
        idempotencyKey: b.idempotencyKey,
        customerId: b.customerId,
        customerName: cust?.name ?? 'Customer',
        partnerId: b.partnerId ?? undefined,
        partnerName: partUser?.name,
        partnerPhone: partUser?.phone,
        partnerRatingAvg: partProfile?.ratingAvg,
        partnerCompletedJobs: partProfile?.completedJobs,
        zoneId: b.zoneId,
        address: addr
          ? {
              id: addr.id,
              userId: addr.userId,
              label: addr.label,
              fullAddress: addr.fullAddress,
              landmark: addr.landmark ?? undefined,
              apartmentGateNote: addr.apartmentGateNote ?? undefined,
              lat: addr.lat,
              lng: addr.lng,
            }
          : {
              id: b.addressId,
              userId: b.customerId,
              label: 'Home',
              fullAddress: 'Chennai',
              lat: 12.976,
              lng: 80.221,
            },
        mode: b.mode as BookingMode,
        status: b.status as BookingStatus,
        scheduledStart: b.scheduledStart.toISOString(),
        scheduledSlotLabel: b.scheduledSlotLabel ?? undefined,
        estimatedDurationMin: b.estimatedDurationMin,
        items,
        subtotalPaise: b.subtotalPaise,
        instantFeePaise: b.instantFeePaise,
        discountPaise: b.discountPaise,
        gstPaise: b.gstPaise,
        totalPaise: b.totalPaise,
        partnerPayoutPaise: b.partnerPayoutPaise,
        paymentMethod: b.paymentMethod as 'upi' | 'pay_after_service',
        startOtp: b.startOtp,
        endOtp: b.endOtp,
        instructions: b.instructions ?? undefined,
        ratingStars: rev?.stars,
        tipPaise: rev?.tipPaise,
        createdAt: b.createdAt.toISOString(),
        updatedAt: b.updatedAt.toISOString(),
      };
    });
  }

  async listBookingsForActor(actorId: string, role: UserRole): Promise<BookingRecord[]> {
    const rows =
      role === 'admin'
        ? await this.db.select().from(bookings).orderBy(desc(bookings.createdAt))
        : role === 'partner'
          ? await this.db.select().from(bookings).where(eq(bookings.partnerId, actorId)).orderBy(desc(bookings.createdAt))
          : await this.db.select().from(bookings).where(eq(bookings.customerId, actorId)).orderBy(desc(bookings.createdAt));

    return this.hydrateBookings(rows);
  }

  async getBookingById(id: string): Promise<BookingRecord | null> {
    const rows = await this.db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
    const hydrated = await this.hydrateBookings(rows);
    return hydrated[0] ?? null;
  }

  async listBookingEvents(bookingId: string): Promise<BookingEventRecord[]> {
    const rows = await this.db
      .select()
      .from(bookingEvents)
      .where(eq(bookingEvents.bookingId, bookingId))
      .orderBy(bookingEvents.createdAt);
    return rows.map((e) => ({
      id: e.id,
      bookingId: e.bookingId,
      fromStatus: e.fromStatus ?? undefined,
      toStatus: e.toStatus,
      actorId: e.actorId,
      note: e.note ?? undefined,
      createdAt: e.createdAt.toISOString(),
    }));
  }

  private async getBusyPartnersSet(targetStartMs: number, excludeBookingId?: string): Promise<Set<string>> {
    const activeRows = await this.db
      .select({
        id: bookings.id,
        partnerId: bookings.partnerId,
        mode: bookings.mode,
        status: bookings.status,
        scheduledStart: bookings.scheduledStart,
      })
      .from(bookings)
      .where(inArray(bookings.status, ['ASSIGNED', 'EN_ROUTE', 'ARRIVED', 'IN_PROGRESS']));

    return findBusyPartnerIds({ bookings: activeRows, targetStartMs, excludeBookingId });
  }

  async createBooking(params: CreateBookingInput): Promise<{ booking: BookingRecord; deduplicated: boolean }> {
    const existing = await this.db
      .select()
      .from(bookings)
      .where(and(eq(bookings.customerId, params.customer.id), eq(bookings.idempotencyKey, params.idempotencyKey)))
      .limit(1);

    if (existing[0]) {
      const hydrated = await this.hydrateBookings([existing[0]]);
      return { booking: hydrated[0]!, deduplicated: true };
    }

    const [zoneRows, activeServices, partners] = await Promise.all([
      this.db.select().from(zones).where(eq(zones.id, params.zoneId)).limit(1),
      this.listActiveServices(),
      this.listPartners(),
    ]);
    const zone = zoneRows[0];
    if (!zone || !zone.isActive) throw new Error('Selected zone is not active');
    if (params.mode === 'instant' && !zone.isInstantEnabled) {
      throw new Error(`15-min instant dispatch is currently paused in ${zone.name}`);
    }

    const resolvedItems = params.items.map((item) => {
      const svc = activeServices.find((s) => s.id === item.serviceId);
      if (!svc) throw new Error(`Service ${item.serviceId} not found or inactive`);
      return { service: svc, quantity: item.quantity };
    });

    const quote = calculateBookingQuote({
      mode: params.mode,
      items: resolvedItems,
      surgeMultiplier: zone.surgeMultiplier,
      promoCode: params.promoCode,
    });

    const scheduledStartDate = params.scheduledStartIso ? new Date(params.scheduledStartIso) : new Date();
    const busyPartnerIds = await this.getBusyPartnersSet(scheduledStartDate.getTime());

    const requiredCategories = Array.from(new Set(resolvedItems.map((r) => r.service.category)));
    const candidates: DispatchCandidate[] = partners
      .filter((p) => !busyPartnerIds.has(p.userId))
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

    const winner = rankDispatchCandidates({
      targetLat: params.address.lat,
      targetLng: params.address.lng,
      candidates,
      requiredCategories,
      preferredPartnerId: params.preferredPartnerId ?? params.customer.preferredPartnerId,
      genderPreference: params.genderPreference,
    })[0];

    const bookingId = `bk_${crypto.randomUUID().slice(0, 8)}`;
    const status: BookingStatus = winner ? 'ASSIGNED' : params.mode === 'instant' ? 'MATCHING' : 'CONFIRMED';

    await this.db.insert(bookings).values({
      id: bookingId,
      idempotencyKey: params.idempotencyKey,
      customerId: params.customer.id,
      partnerId: winner?.candidate.userId ?? null,
      zoneId: zone.id,
      addressId: params.address.id,
      mode: params.mode,
      status,
      scheduledStart: scheduledStartDate,
      scheduledSlotLabel: params.scheduledSlotLabel ?? null,
      estimatedDurationMin: quote.estimatedDurationMin,
      subtotalPaise: quote.subtotalPaise,
      instantFeePaise: quote.instantFeePaise,
      discountPaise: quote.discountPaise,
      gstPaise: quote.gstPaise,
      totalPaise: quote.totalPaise,
      partnerPayoutPaise: quote.partnerPayoutPaise,
      paymentMethod: params.paymentMethod,
      startOtp: randomFourDigitOtp(),
      endOtp: randomFourDigitOtp(),
      instructions: params.instructions ?? null,
      genderPreference: params.genderPreference,
      declinedPartnerIds: [],
    });

    for (const r of resolvedItems) {
      await this.db.insert(bookingItems).values({
        id: `bi_${crypto.randomUUID().slice(0, 8)}`,
        bookingId,
        serviceId: r.service.id,
        serviceName: r.service.name,
        quantity: r.quantity,
        unitPricePaise: r.service.basePricePaise,
      });
    }

    await this.db.insert(bookingEvents).values({
      id: `be_${crypto.randomUUID().slice(0, 8)}`,
      bookingId,
      fromStatus: null,
      toStatus: status,
      actorId: params.customer.id,
      note: winner ? `Matched partner ${winner.candidate.name}` : 'Awaiting partner match',
    });

    const created = await this.getBookingById(bookingId);
    if (created && winner) created.etaMinutes = winner.etaMinutes;
    return { booking: created!, deduplicated: false };
  }

  async transitionBooking(
    bookingId: string,
    toStatus: BookingStatus,
    actorRole: UserRole,
    actorId = 'system',
    note?: string
  ) {
    const existing = await this.getBookingById(bookingId);
    if (!existing) throw new Error('Booking not found');
    assertBookingTransition(existing.status, toStatus, actorRole);

    await this.db
      .update(bookings)
      .set({ status: toStatus, updatedAt: new Date() })
      .where(eq(bookings.id, bookingId));

    await this.db.insert(bookingEvents).values({
      id: `be_${crypto.randomUUID().slice(0, 8)}`,
      bookingId,
      fromStatus: existing.status,
      toStatus,
      actorId,
      note: note ?? null,
    });

    if (toStatus === 'COMPLETED' && existing.partnerId) {
      const partner = await this.getPartner(existing.partnerId);
      if (partner) {
        await this.db
          .update(partnerProfiles)
          .set({ completedJobs: partner.completedJobs + 1 })
          .where(eq(partnerProfiles.userId, partner.userId));
      }
    }

    return (await this.getBookingById(bookingId))!;
  }

  async declineAndCascadeBooking(bookingId: string, partnerId: string): Promise<BookingRecord> {
    const rawRows = await this.db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    const raw = rawRows[0];
    if (!raw) throw new Error('Booking not found');
    const existing = (await this.hydrateBookings([raw]))[0]!;

    const declined = new Set<string>(raw.declinedPartnerIds ?? []);
    declined.add(partnerId);

    const [partners, activeServices, busyPartnerIds] = await Promise.all([
      this.listPartners(),
      this.listActiveServices(),
      this.getBusyPartnersSet(raw.scheduledStart.getTime(), bookingId),
    ]);

    const requiredCategories = Array.from(
      new Set(
        existing.items
          .map((i) => activeServices.find((s) => s.id === i.serviceId)?.category)
          .filter((c): c is ServiceRecord['category'] => Boolean(c))
      )
    );

    const nextWinner = rankDispatchCandidates({
      targetLat: existing.address.lat,
      targetLng: existing.address.lng,
      candidates: partners
        .filter((p) => !declined.has(p.userId) && !busyPartnerIds.has(p.userId))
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
        })),
      requiredCategories,
    })[0];

    const nextStatus: BookingStatus = nextWinner ? 'ASSIGNED' : 'NO_PRO_FOUND';
    await this.db
      .update(bookings)
      .set({
        partnerId: nextWinner?.candidate.userId ?? null,
        status: nextStatus,
        declinedPartnerIds: Array.from(declined),
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingId));

    await this.db.insert(bookingEvents).values({
      id: `be_${crypto.randomUUID().slice(0, 8)}`,
      bookingId,
      fromStatus: raw.status,
      toStatus: nextStatus,
      actorId: partnerId,
      note: nextWinner ? `Cascaded to ${nextWinner.candidate.name}` : 'All nearby pros declined or busy',
    });

    const updated = (await this.getBookingById(bookingId))!;
    if (nextWinner) updated.etaMinutes = nextWinner.etaMinutes;
    return updated;
  }

  async reassignBooking(bookingId: string, partnerId: string): Promise<BookingRecord> {
    const [partner, existing] = await Promise.all([this.getPartner(partnerId), this.getBookingById(bookingId)]);
    if (!partner) throw new Error('Partner not found');
    if (!existing) throw new Error('Booking not found');
    await this.db
      .update(bookings)
      .set({ partnerId, status: 'ASSIGNED', updatedAt: new Date() })
      .where(eq(bookings.id, bookingId));
    await this.db.insert(bookingEvents).values({
      id: `be_${crypto.randomUUID().slice(0, 8)}`,
      bookingId,
      fromStatus: existing.status,
      toStatus: 'ASSIGNED',
      actorId: 'usr_admin_1',
      note: `Ops reassigned to ${partner.name}`,
    });
    return (await this.getBookingById(bookingId))!;
  }

  async rateBooking(
    bookingId: string,
    customerId: string,
    stars: number,
    tags: string[],
    comment?: string,
    tipPaise = 0,
    savePreferredPartner = false
  ) {
    const booking = await this.transitionBooking(bookingId, 'RATED', 'customer', customerId);
    if (booking.partnerId) {
      await this.db
        .insert(reviews)
        .values({
          id: `rev_${crypto.randomUUID().slice(0, 8)}`,
          bookingId,
          customerId,
          partnerId: booking.partnerId,
          stars,
          tags,
          comment: comment ?? null,
          tipPaise,
        })
        .onConflictDoNothing();

      const partnerReviews = await this.db
        .select({ stars: reviews.stars })
        .from(reviews)
        .where(eq(reviews.partnerId, booking.partnerId));
      if (partnerReviews.length > 0) {
        const sum = partnerReviews.reduce((acc, r) => acc + r.stars, 0);
        const avg = Number((sum / partnerReviews.length).toFixed(2));
        await this.db
          .update(partnerProfiles)
          .set({ ratingAvg: avg })
          .where(eq(partnerProfiles.userId, booking.partnerId));
      }

      if (savePreferredPartner) {
        await this.updateUserProfile(customerId, { preferredPartnerId: booking.partnerId });
      }
    }
    return (await this.getBookingById(bookingId))!;
  }

  async listMessages(bookingId: string): Promise<ChatMessageRecord[]> {
    const rows = await this.db
      .select()
      .from(bookingMessages)
      .where(eq(bookingMessages.bookingId, bookingId))
      .orderBy(bookingMessages.createdAt);
    return rows.map((m) => ({
      id: m.id,
      bookingId: m.bookingId,
      senderId: m.senderId,
      senderRole: m.senderRole as UserRole,
      body: m.body,
      createdAt: m.createdAt.toISOString(),
    }));
  }

  async addMessage(bookingId: string, senderId: string, senderRole: UserRole, body: string) {
    const id = `msg_${crypto.randomUUID().slice(0, 8)}`;
    const [row] = await this.db
      .insert(bookingMessages)
      .values({ id, bookingId, senderId, senderRole, body })
      .returning();
    return {
      id: row!.id,
      bookingId: row!.bookingId,
      senderId: row!.senderId,
      senderRole: row!.senderRole as UserRole,
      body: row!.body,
      createdAt: row!.createdAt.toISOString(),
    };
  }

  async listSubscriptions(customerId: string): Promise<SubscriptionRecord[]> {
    const rows = await this.db.select().from(subscriptions).where(eq(subscriptions.customerId, customerId));
    return rows.map((s) => ({
      id: s.id,
      customerId: s.customerId,
      preferredPartnerId: s.preferredPartnerId ?? undefined,
      zoneId: s.zoneId,
      addressId: s.addressId,
      items: s.items,
      cadence: s.cadence as SubscriptionRecord['cadence'],
      repeatDays: s.repeatDays ?? [],
      preferredTimeSlot: s.preferredTimeSlot,
      status: s.status as SubscriptionRecord['status'],
      nextRunAt: s.nextRunAt.toISOString(),
    }));
  }

  async createSubscription(input: Omit<SubscriptionRecord, 'id' | 'status'>) {
    const id = `sub_${crypto.randomUUID().slice(0, 8)}`;
    await this.db.insert(subscriptions).values({
      id,
      customerId: input.customerId,
      preferredPartnerId: input.preferredPartnerId ?? null,
      zoneId: input.zoneId,
      addressId: input.addressId,
      items: input.items,
      cadence: input.cadence,
      repeatDays: input.repeatDays,
      preferredTimeSlot: input.preferredTimeSlot,
      nextRunAt: new Date(input.nextRunAt),
    });
    return { id, status: 'active' as const, ...input };
  }

  async listSosAlerts(): Promise<SosAlertRecord[]> {
    const [alerts, allUsers] = await Promise.all([
      this.db.select().from(sosAlerts).orderBy(desc(sosAlerts.createdAt)),
      this.db.select().from(users),
    ]);
    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    return alerts.map((a) => ({
      id: a.id,
      partnerId: a.partnerId,
      reporterRole: (a.reporterRole as UserRole) ?? 'partner',
      partnerName: userMap.get(a.partnerId)?.name,
      bookingId: a.bookingId ?? undefined,
      lat: a.lat,
      lng: a.lng,
      note: a.note ?? undefined,
      status: a.status as SosAlertRecord['status'],
      createdAt: a.createdAt.toISOString(),
    }));
  }

  async createSosAlert(input: {
    partnerId: string;
    reporterRole?: UserRole;
    bookingId?: string;
    lat: number;
    lng: number;
    note?: string;
  }) {
    const id = `sos_${crypto.randomUUID().slice(0, 8)}`;
    const reporter = await this.getUserById(input.partnerId);
    const reporterRole = input.reporterRole ?? reporter?.role ?? 'partner';
    await this.db.insert(sosAlerts).values({
      id,
      partnerId: input.partnerId,
      reporterRole,
      bookingId: input.bookingId ?? null,
      lat: input.lat,
      lng: input.lng,
      note: input.note ?? null,
    });
    return {
      id,
      partnerId: input.partnerId,
      reporterRole,
      partnerName: reporter?.name,
      bookingId: input.bookingId,
      lat: input.lat,
      lng: input.lng,
      note: input.note,
      status: 'open' as const,
      createdAt: new Date().toISOString(),
    };
  }

  async resolveSosAlert(id: string): Promise<SosAlertRecord | null> {
    await this.db.update(sosAlerts).set({ status: 'resolved' }).where(eq(sosAlerts.id, id));
    const list = await this.listSosAlerts();
    return list.find((a) => a.id === id) ?? null;
  }

  async runMaintenanceSweep(): Promise<{ timedOutBookings: number; generatedSubscriptions: number }> {
    const now = Date.now();
    let timedOutBookings = 0;
    let generatedSubscriptions = 0;

    const matchingRows = await this.db
      .select()
      .from(bookings)
      .where(eq(bookings.status, 'MATCHING'));

    for (const bk of matchingRows) {
      if (now - bk.createdAt.getTime() > 15 * 60_000) {
        await this.transitionBooking(bk.id, 'NO_PRO_FOUND', 'admin', 'system_cron', 'Matching SLA timeout');
        timedOutBookings += 1;
      }
    }

    const activeSubs = await this.db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.status, 'active'));

    for (const sub of activeSubs) {
      if (sub.nextRunAt.getTime() <= now) {
        const [customer, address] = await Promise.all([
          this.getUserById(sub.customerId),
          this.getAddressById(sub.addressId),
        ]);
        if (customer && address) {
          await this.createBooking({
            customer,
            idempotencyKey: `sub_${sub.id}_${sub.nextRunAt.toISOString()}`,
            mode: 'recurring',
            zoneId: sub.zoneId,
            address,
            items: sub.items,
            scheduledStartIso: sub.nextRunAt.toISOString(),
            scheduledSlotLabel: `Repeat (${sub.preferredTimeSlot})`,
            paymentMethod: 'pay_after_service',
            preferredPartnerId: sub.preferredPartnerId ?? undefined,
            genderPreference: 'any',
          });
          const nextDate = computeNextSubscriptionRun(
            sub.cadence as SubscriptionRecord['cadence'],
            sub.repeatDays ?? [],
            new Date(now)
          );
          await this.db
            .update(subscriptions)
            .set({ nextRunAt: nextDate })
            .where(eq(subscriptions.id, sub.id));
          generatedSubscriptions += 1;
        }
      }
    }

    return { timedOutBookings, generatedSubscriptions };
  }

  async recordWebhookEvent(eventId: string): Promise<boolean> {
    const existing = await this.db
      .select()
      .from(paymentsLedger)
      .where(eq(paymentsLedger.gatewayEventId, eventId))
      .limit(1);
    if (existing[0]) return false;
    return true;
  }
}
