/**
 * Haversine distance in kilometers between two WGS84 coordinates.
 */
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface DispatchCandidate {
  userId: string;
  name: string;
  lat: number;
  lng: number;
  ratingAvg: number;
  gender: string;
  isOnline: boolean;
  kycStatus: string;
  skills: string[];
}

export interface ScoredPartner {
  candidate: DispatchCandidate;
  distanceKm: number;
  etaMinutes: number;
  score: number;
}

/**
 * Weighted ranking algorithm matching customer location + preferences
 * against verified online Pros within maxRadiusKm.
 */
export function rankDispatchCandidates(params: {
  targetLat: number;
  targetLng: number;
  candidates: DispatchCandidate[];
  requiredCategories: string[];
  preferredPartnerId?: string;
  genderPreference?: 'any' | 'female' | 'male';
  maxRadiusKm?: number;
}): ScoredPartner[] {
  const maxRadius = params.maxRadiusKm ?? 6;
  const scored: ScoredPartner[] = [];

  for (const candidate of params.candidates) {
    if (!candidate.isOnline || candidate.kycStatus !== 'verified') continue;
    if (
      params.genderPreference &&
      params.genderPreference !== 'any' &&
      candidate.gender !== params.genderPreference
    ) {
      continue;
    }

    const hasSkills = params.requiredCategories.every((cat) => candidate.skills.includes(cat));
    if (!hasSkills) continue;

    const dist = distanceKm(params.targetLat, params.targetLng, candidate.lat, candidate.lng);
    if (dist > maxRadius) continue;

    const distanceScore = Math.max(0, 1 - dist / maxRadius) * 45;
    const ratingScore = (candidate.ratingAvg / 5) * 30;
    const preferredBoost = params.preferredPartnerId === candidate.userId ? 25 : 0;
    const etaMinutes = Math.max(5, Math.round((dist / 18) * 60) + 3);

    scored.push({
      candidate,
      distanceKm: Number(dist.toFixed(2)),
      etaMinutes,
      score: Number((distanceScore + ratingScore + preferredBoost).toFixed(2)),
    });
  }

  return scored.sort((a, b) => b.score - a.score);
}

const IN_FIELD_STATUSES = new Set(['EN_ROUTE', 'ARRIVED', 'IN_PROGRESS']);
const WINDOW_MS = 90 * 60_000;
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function findBusyPartnerIds(params: {
  bookings: Array<{
    id: string;
    partnerId?: string | null;
    mode: string;
    status: string;
    scheduledStart: Date | string;
  }>;
  targetStartMs: number;
  excludeBookingId?: string;
}): Set<string> {
  const busy = new Set<string>();
  for (const b of params.bookings) {
    if (!b.partnerId || b.id === params.excludeBookingId) continue;
    if (IN_FIELD_STATUSES.has(b.status)) {
      busy.add(b.partnerId);
      continue;
    }
    if (b.status === 'ASSIGNED') {
      if (b.mode === 'instant') {
        busy.add(b.partnerId);
        continue;
      }
      const startMs =
        b.scheduledStart instanceof Date ? b.scheduledStart.getTime() : new Date(b.scheduledStart).getTime();
      if (Number.isFinite(startMs) && Math.abs(startMs - params.targetStartMs) <= WINDOW_MS) {
        busy.add(b.partnerId);
      }
    }
  }
  return busy;
}

export function computeNextSubscriptionRun(
  cadence: 'daily' | 'alternate_days' | 'weekly',
  repeatDays: string[],
  fromDate: Date = new Date()
): Date {
  if (cadence === 'daily') {
    return new Date(fromDate.getTime() + 86_400_000);
  }
  if (cadence === 'alternate_days') {
    return new Date(fromDate.getTime() + 2 * 86_400_000);
  }
  if (repeatDays.length > 0) {
    for (let offset = 1; offset <= 7; offset++) {
      const candidate = new Date(fromDate.getTime() + offset * 86_400_000);
      const dayLabel = DAY_SHORT[candidate.getDay()];
      if (dayLabel && repeatDays.includes(dayLabel)) {
        return candidate;
      }
    }
  }
  return new Date(fromDate.getTime() + 7 * 86_400_000);
}
