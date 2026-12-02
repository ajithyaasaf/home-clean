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
