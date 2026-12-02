import { distanceKm } from '../lib/geo.ts';

export interface PlaceSuggestion {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
}

export interface PlaceLocation {
  placeId: string;
  formattedAddress: string;
  lat: number;
  lng: number;
}

export interface RouteEta {
  distanceMeters: number;
  durationMinutes: number;
  source: 'google' | 'haversine';
}

export async function searchIndianPlaces(
  query: string,
  apiKey?: string
): Promise<PlaceSuggestion[]> {
  if (!apiKey || query.trim().length < 2) {
    return [
      {
        placeId: 'mock_velachery',
        description: `${query}, Velachery, Chennai, Tamil Nadu`,
        mainText: query,
        secondaryText: 'Velachery, Chennai, Tamil Nadu',
      },
      {
        placeId: 'mock_annanagar',
        description: `${query}, Anna Nagar, Chennai, Tamil Nadu`,
        mainText: query,
        secondaryText: 'Anna Nagar, Chennai, Tamil Nadu',
      },
    ];
  }

  const url = new URL('https://maps.googleapis.com/maps/api/place/autocomplete/json');
  url.searchParams.set('input', query);
  url.searchParams.set('components', 'country:in');
  url.searchParams.set('location', '12.9756,80.2207');
  url.searchParams.set('radius', '50000');
  url.searchParams.set('key', apiKey);

  const res = await fetch(url.toString());
  if (!res.ok) return fallbackSuggestions(query);
  const data = (await res.json()) as {
    status?: string;
    predictions?: Array<{
      place_id: string;
      description: string;
      structured_formatting?: { main_text?: string; secondary_text?: string };
    }>;
  };

  if (!data.predictions || data.predictions.length === 0) {
    return fallbackSuggestions(query);
  }

  return data.predictions.map((p) => ({
    placeId: p.place_id,
    description: p.description,
    mainText: p.structured_formatting?.main_text ?? p.description,
    secondaryText: p.structured_formatting?.secondary_text ?? 'Tamil Nadu',
  }));
}

function fallbackSuggestions(query: string): PlaceSuggestion[] {
  return [
    {
      placeId: 'mock_velachery',
      description: `${query}, Velachery, Chennai, Tamil Nadu`,
      mainText: query,
      secondaryText: 'Velachery, Chennai, Tamil Nadu',
    },
    {
      placeId: 'mock_annanagar',
      description: `${query}, Anna Nagar, Chennai, Tamil Nadu`,
      mainText: query,
      secondaryText: 'Anna Nagar, Chennai, Tamil Nadu',
    },
  ];
}

export async function getPlaceCoordinates(
  placeId: string,
  apiKey?: string
): Promise<PlaceLocation | null> {
  if (!apiKey || placeId.startsWith('mock_')) {
    const isAnna = placeId === 'mock_annanagar';
    return {
      placeId,
      formattedAddress: isAnna
        ? '2nd Avenue, Anna Nagar, Chennai, Tamil Nadu'
        : 'Velachery Main Road, Velachery, Chennai, Tamil Nadu',
      lat: isAnna ? 13.085 : 12.9756,
      lng: isAnna ? 80.2101 : 80.2207,
    };
  }

  const url = new URL('https://maps.googleapis.com/maps/api/place/details/json');
  url.searchParams.set('place_id', placeId);
  url.searchParams.set('fields', 'formatted_address,geometry/location');
  url.searchParams.set('key', apiKey);

  const res = await fetch(url.toString());
  if (!res.ok) return null;
  const data = (await res.json()) as {
    result?: {
      formatted_address?: string;
      geometry?: { location?: { lat: number; lng: number } };
    };
  };
  const loc = data.result?.geometry?.location;
  if (!loc) return null;
  return {
    placeId,
    formattedAddress: data.result?.formatted_address ?? '',
    lat: loc.lat,
    lng: loc.lng,
  };
}

export async function getDrivingEta(params: {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  apiKey?: string;
}): Promise<RouteEta> {
  const fallbackDistKm = distanceKm(params.originLat, params.originLng, params.destLat, params.destLng);
  const fallback: RouteEta = {
    distanceMeters: Math.round(fallbackDistKm * 1000),
    durationMinutes: Math.max(4, Math.round((fallbackDistKm / 18) * 60) + 3),
    source: 'haversine',
  };

  if (!params.apiKey) return fallback;

  try {
    const url = new URL('https://maps.googleapis.com/maps/api/directions/json');
    url.searchParams.set('origin', `${params.originLat},${params.originLng}`);
    url.searchParams.set('destination', `${params.destLat},${params.destLng}`);
    url.searchParams.set('mode', 'driving');
    url.searchParams.set('key', params.apiKey);

    const res = await fetch(url.toString());
    if (!res.ok) return fallback;
    const json = (await res.json()) as {
      routes?: Array<{
        legs?: Array<{
          distance?: { value: number };
          duration?: { value: number };
        }>;
      }>;
    };
    const leg = json.routes?.[0]?.legs?.[0];
    if (!leg?.distance || !leg?.duration) return fallback;
    return {
      distanceMeters: leg.distance.value,
      durationMinutes: Math.max(2, Math.round(leg.duration.value / 60)),
      source: 'google',
    };
  } catch {
    return fallback;
  }
}
