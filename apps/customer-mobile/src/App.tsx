import React, { useEffect, useMemo, useState } from 'react';
import {
  AppState,
  Platform,
  SafeAreaView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from './components/AppIcon';
import {
  calculateBookingQuote,
  designTokens,
  type BookingMode,
} from '@home-clean/shared';
import type {
  ActiveBooking,
  AddressItem,
  ChatMessage,
  LanguageCode,
  MainTab,
  PlaceSuggestion,
  ServiceCategoryMeta,
  ServiceItem,
  SubScreen,
  UserProfile,
  ZoneItem,
} from './types';
import { HomeScreen } from './screens/HomeScreen';
import { CategoryPlanScreen } from './screens/CategoryPlanScreen';
import {
  ScheduleCheckoutScreen,
  computeScheduledSlot,
} from './screens/ScheduleCheckoutScreen';
import { BookingProgressScreen } from './screens/BookingProgressScreen';
import { BookingsScreen } from './screens/BookingsScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import {
  HelpScreen,
  OtpLoginModal,
} from './screens/HelpAndProfileScreens';

const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8787';
const SESSION_KEY = 'hc_customer_session_v1';
const C = designTokens.colors;

const DEFAULT_ZONES: ZoneItem[] = [
  {
    id: 'zone_chn_velachery',
    city: 'Chennai',
    name: 'Velachery & Taramani',
    centerLat: 12.9756,
    centerLng: 80.2207,
    radiusKm: 4.5,
    isInstantEnabled: true,
    surgeMultiplier: 1.0,
  },
  {
    id: 'zone_chn_annanagar',
    city: 'Chennai',
    name: 'Anna Nagar & Kilpauk',
    centerLat: 13.085,
    centerLng: 80.2101,
    radiusKm: 4.5,
    isInstantEnabled: true,
    surgeMultiplier: 1.0,
  },
  {
    id: 'zone_cbe_rspuram',
    city: 'Coimbatore',
    name: 'RS Puram & Race Course',
    centerLat: 11.0086,
    centerLng: 76.9502,
    radiusKm: 4.5,
    isInstantEnabled: true,
    surgeMultiplier: 1.0,
  },
];

const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'svc_sweep_mop',
    name: 'Sweeping & Mopping',
    description: 'Thorough floor sweeping & disinfectant mopping for up to 2 rooms & hall.',
    category: 'cleaning',
    basePricePaise: 14900,
    estDurationMin: 45,
  },
  {
    id: 'svc_utensils',
    name: 'Utensil Cleaning',
    description: 'Dishwashing, sink scrub & kitchen counter wipe-down.',
    category: 'kitchen',
    basePricePaise: 9900,
    estDurationMin: 30,
  },
  {
    id: 'svc_bathroom',
    name: 'Bathroom Cleaning',
    description: 'Deep cleaning & descaling for 1 bathroom.',
    category: 'cleaning',
    basePricePaise: 17900,
    estDurationMin: 40,
  },
  {
    id: 'svc_kitchen_prep',
    name: 'Kitchen Prep',
    description: 'Vegetable chopping, peeling, grating & stove platform cleanup.',
    category: 'kitchen',
    basePricePaise: 12900,
    estDurationMin: 35,
  },
  {
    id: 'svc_laundry',
    name: 'Laundry & Wardrobe Fold',
    description: 'Washing machine load, drying & crisp cupboard neatening.',
    category: 'laundry',
    basePricePaise: 11900,
    estDurationMin: 35,
  },
  {
    id: 'svc_hourly_1h',
    name: '1-Hour Flexible Help',
    description: 'Trained pro for multiple light chores in 60 minutes.',
    category: 'hourly',
    basePricePaise: 19900,
    estDurationMin: 60,
  },
];

function approxDistSq(lat1: number, lng1: number, lat2: number, lng2: number) {
  return (lat1 - lat2) ** 2 + (lng1 - lng2) ** 2;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message ?? 'Unexpected error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={styles.container}>
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: C.textPrimary, marginBottom: 8 }}>
              Something went wrong
            </Text>
            <Text style={{ fontSize: 13, color: C.textSecondary, textAlign: 'center', marginBottom: 16 }}>
              {this.state.message}
            </Text>
            <TouchableOpacity
              onPress={() => this.setState({ hasError: false, message: '' })}
              style={{ backgroundColor: C.brandPrimary, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Reload Screen</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppInner />
    </AppErrorBoundary>
  );
}

function AppInner() {
  const [token, setToken] = useState<string | null>(null);
  const [phone, setPhone] = useState('9840099999');
  const [otp, setOtp] = useState('123456');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loginModalVisible, setLoginModalVisible] = useState(false);
  const [pendingCheckoutAfterLogin, setPendingCheckoutAfterLogin] = useState(false);

  const [tab, setTab] = useState<MainTab>('home');
  const [subScreen, setSubScreen] = useState<SubScreen>('onboarding');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategoryMeta | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: 'Customer',
    phone: '9840099999',
    email: '',
    whatsappOptIn: true,
    walletBalancePaise: 0,
  });

  const [zones, setZones] = useState<ZoneItem[]>(DEFAULT_ZONES);
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [cart, setCart] = useState<Record<string, number>>({ svc_sweep_mop: 1 });
  const [mode, setMode] = useState<BookingMode>('scheduled');
  const [selectedDateIdx, setSelectedDateIdx] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState('10:00 AM');
  const [repeatDays, setRepeatDays] = useState<string[]>(['Mon', 'Wed', 'Fri']);
  const [promoCode, setPromoCode] = useState('');
  const [instructions, setInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'pay_after_service'>('pay_after_service');

  const [addresses, setAddresses] = useState<AddressItem[]>([
    {
      id: 'addr_demo_1',
      label: 'Velachery',
      fullAddress: 'Flat 3B, Ceebros Park, Velachery Main Rd, Chennai',
      apartmentGateNote: 'Use Gate 2, tell security HomeClean',
      lat: 12.976,
      lng: 80.221,
      zoneId: 'zone_chn_velachery',
    },
  ]);
  const [selectedAddressId, setSelectedAddressId] = useState('addr_demo_1');
  const [placeQuery, setPlaceQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);

  const [bookings, setBookings] = useState<ActiveBooking[]>([]);
  const [activeBooking, setActiveBooking] = useState<ActiveBooking | null>(null);
  const [proCoords, setProCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [liveEtaMin, setLiveEtaMin] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatText, setChatText] = useState('');
  const [sosFeedback, setSosFeedback] = useState<string | null>(null);
  const [stars, setStars] = useState(5);
  const [tipRupees, setTipRupees] = useState(20);
  const [busy, setBusy] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [isAppActive, setIsAppActive] = useState(AppState.currentState === 'active');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      setIsAppActive(nextState === 'active');
    });
    return () => sub.remove();
  }, []);

  const currentAddress = addresses.find((a) => a.id === selectedAddressId) ?? addresses[0]!;

  const activeZone = useMemo(() => {
    if (zones.length === 0) return null;
    if (currentAddress.zoneId) {
      const exact = zones.find((z) => z.id === currentAddress.zoneId);
      if (exact) return exact;
    }
    return [...zones].sort(
      (a, b) =>
        approxDistSq(currentAddress.lat, currentAddress.lng, a.centerLat, a.centerLng) -
        approxDistSq(currentAddress.lat, currentAddress.lng, b.centerLat, b.centerLng)
    )[0] ?? null;
  }, [zones, currentAddress]);

  // If current zone disables instant dispatch, default away from instant
  useEffect(() => {
    if (activeZone && !activeZone.isInstantEnabled && mode === 'instant') {
      setMode('scheduled');
    }
  }, [activeZone, mode]);

  // Bootstrap catalog, zones, and restored session
  useEffect(() => {
    fetch(`${API_BASE}/v1/catalog/services`)
      .then((r) => r.json())
      .then((d: { services?: ServiceItem[] }) => {
        if (d.services && d.services.length > 0) setServices(d.services);
      })
      .catch(() => {});

    fetch(`${API_BASE}/v1/catalog/zones`)
      .then((r) => r.json())
      .then((d: { zones?: ZoneItem[] }) => {
        if (d.zones && d.zones.length > 0) setZones(d.zones);
      })
      .catch(() => {});

    AsyncStorage.getItem(SESSION_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as { token?: string; phone?: string; language?: LanguageCode };
        if (parsed.language) setLanguage(parsed.language);
        if (parsed.phone) setPhone(parsed.phone);
        if (parsed.token) {
          setToken(parsed.token);
          setSubScreen('none');
          void hydrateAuthenticatedState(parsed.token);
        }
      })
      .catch(() => {});
  }, []);

  async function hydrateAuthenticatedState(authToken: string) {
    try {
      const [meRes, bkRes] = await Promise.all([
        fetch(`${API_BASE}/v1/me`, { headers: { Authorization: `Bearer ${authToken}` } }),
        fetch(`${API_BASE}/v1/bookings`, { headers: { Authorization: `Bearer ${authToken}` } }),
      ]);

      if (meRes.status === 401) {
        await handleLogout();
        return;
      }

      if (meRes.ok) {
        const meJson = (await meRes.json()) as {
          user?: { name: string; phone: string; email?: string; whatsappOptIn: boolean; preferredPartnerId?: string };
          addresses?: AddressItem[];
        };
        if (meJson.user) {
          setUserProfile((prev) => ({
            ...prev,
            name: meJson.user!.name,
            phone: meJson.user!.phone,
            email: meJson.user!.email ?? '',
            whatsappOptIn: meJson.user!.whatsappOptIn,
            preferredPartnerId: meJson.user!.preferredPartnerId,
          }));
        }
        if (meJson.addresses && meJson.addresses.length > 0) {
          setAddresses((prev) => {
            const unsavedCustom = prev.filter((a) => a.unsaved);
            return [...unsavedCustom, ...meJson.addresses!];
          });
          setSelectedAddressId((curr) =>
            curr.startsWith('unsaved_') ? curr : meJson.addresses![0]!.id
          );
        }
      }

      if (bkRes.ok) {
        const bkJson = (await bkRes.json()) as { bookings?: ActiveBooking[] };
        if (bkJson.bookings) setBookings(bkJson.bookings);
      }
    } catch {
      // keep existing UI state if offline
    }
  }

  const TERMINAL_BOOKING = new Set(['COMPLETED', 'RATED', 'CANCELLED', 'NO_PRO_FOUND']);

  useEffect(() => {
    if (!activeBooking || !token || subScreen !== 'tracking' || !isAppActive) return;
    const isTerminal = TERMINAL_BOOKING.has(activeBooking.status);
    const poll = () => {
      fetch(`${API_BASE}/v1/bookings/${activeBooking.id}/live`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(async (r) => (r.ok ? r.json() : null))
        .then(
          (
            d: {
              booking?: ActiveBooking;
              partnerLocation?: { lat: number; lng: number };
              eta?: { durationMinutes: number };
            } | null
          ) => {
            if (!d) return;
            if (d.booking?.id) setActiveBooking(d.booking);
            if (d.partnerLocation) setProCoords(d.partnerLocation);
            if (d.eta) setLiveEtaMin(d.eta.durationMinutes);
          }
        )
        .catch(() => {});

      fetch(`${API_BASE}/v1/bookings/${activeBooking.id}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(async (r) => (r.ok ? r.json() : null))
        .then((d: { messages?: ChatMessage[] } | null) => {
          if (d?.messages) setMessages(d.messages);
        })
        .catch(() => {});
    };
    poll();
    if (isTerminal) return;
    const timer = setInterval(poll, 12000);
    return () => clearInterval(timer);
  }, [activeBooking?.id, activeBooking?.status, token, subScreen, isAppActive]);

  async function refreshBookings(authToken: string) {
    try {
      const res = await fetch(`${API_BASE}/v1/bookings`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) return;
      const json = (await res.json()) as { bookings?: ActiveBooking[] };
      if (json.bookings) setBookings(json.bookings);
    } catch {
      // ignore offline
    }
  }

  const cartSummary = useMemo(() => {
    const items = Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([serviceId, quantity]) => {
        const service = services.find((s) => s.id === serviceId);
        return service ? { service, quantity } : null;
      })
      .filter((x): x is { service: ServiceItem; quantity: number } => Boolean(x));

    const totalCount = items.reduce((acc, x) => acc + x.quantity, 0);
    const quote =
      items.length > 0
        ? calculateBookingQuote({
            mode,
            items,
            surgeMultiplier: activeZone?.surgeMultiplier ?? 1,
            promoCode: promoCode || undefined,
          })
        : null;

    return {
      items,
      totalCount,
      primaryService: items[0]?.service ?? null,
      quote,
    };
  }, [cart, mode, promoCode, services, activeZone]);

  function updateQty(serviceId: string, delta: number) {
    setCart((prev) => ({
      ...prev,
      [serviceId]: Math.max(0, (prev[serviceId] ?? 0) + delta),
    }));
  }

  function toggleRepeatDay(day: string) {
    setRepeatDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  }

  async function persistAddressIfUnsaved(authToken: string, addr: AddressItem): Promise<string> {
    if (!addr.unsaved) return addr.id;
    const res = await fetch(`${API_BASE}/v1/addresses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        label: addr.label.slice(0, 32),
        fullAddress: addr.fullAddress,
        apartmentGateNote: addr.apartmentGateNote,
        lat: addr.lat,
        lng: addr.lng,
      }),
    });
    if (!res.ok) return addr.id;
    const json = (await res.json()) as { address?: AddressItem };
    if (!json.address) return addr.id;
    const saved: AddressItem = { ...json.address, zoneId: addr.zoneId, unsaved: false };
    setAddresses((prev) => prev.map((a) => (a.id === addr.id ? saved : a)));
    setSelectedAddressId(saved.id);
    return saved.id;
  }

  async function handleLoginSubmit() {
    setBusy(true);
    setAuthError(null);
    try {
      await fetch(`${API_BASE}/v1/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, role: 'customer' }),
      });
      const res = await fetch(`${API_BASE}/v1/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp, role: 'customer' }),
      });
      const json = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !json.token) {
        setAuthError(json.error ?? 'Invalid OTP. Try 123456.');
        return;
      }
      setToken(json.token);
      setLoginModalVisible(false);
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ token: json.token, phone, language }));
      await hydrateAuthenticatedState(json.token);

      if (pendingCheckoutAfterLogin) {
        setPendingCheckoutAfterLogin(false);
        await submitBookingWithToken(json.token);
      }
    } catch {
      setAuthError(`Cannot reach API at ${API_BASE}. Check connection.`);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setToken(null);
    setBookings([]);
    await AsyncStorage.removeItem(SESSION_KEY);
  }

  async function submitBookingWithToken(authToken: string) {
    if (!cartSummary.quote) return;
    setBusy(true);
    setBookingError(null);

    const items = cartSummary.items.map((x) => ({
      serviceId: x.service.id,
      quantity: x.quantity,
    }));

    try {
      const targetAddressId = await persistAddressIfUnsaved(authToken, currentAddress);
      const targetZoneId = activeZone?.id ?? 'zone_chn_velachery';
      const slotInfo =
        mode === 'instant'
          ? { scheduledStartIso: new Date().toISOString(), scheduledSlotLabel: 'Instant 15-min' }
          : computeScheduledSlot(selectedDateIdx, selectedSlot);

      if (mode === 'recurring') {
        await fetch(`${API_BASE}/v1/subscriptions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            zoneId: targetZoneId,
            addressId: targetAddressId,
            items,
            cadence: 'weekly',
            repeatDays,
            preferredTimeSlot: selectedSlot,
          }),
        });
      }

      const res = await fetch(`${API_BASE}/v1/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          idempotencyKey: `idem_${Date.now()}`,
          mode,
          zoneId: targetZoneId,
          addressId: targetAddressId,
          items,
          scheduledStartIso: slotInfo.scheduledStartIso,
          scheduledSlotLabel: slotInfo.scheduledSlotLabel,
          paymentMethod,
          preferredPartnerId: userProfile.preferredPartnerId,
          instructions: instructions || undefined,
          promoCode: promoCode || undefined,
        }),
      });

      const json = (await res.json()) as { booking?: ActiveBooking; error?: string };
      if (!res.ok || !json.booking) {
        if (res.status === 401) {
          setToken(null);
          setPendingCheckoutAfterLogin(true);
          setLoginModalVisible(true);
          return;
        }
        setBookingError(json.error ?? `Booking failed (${res.status})`);
        return;
      }

      setActiveBooking(json.booking);
      setSubScreen('tracking');
      void refreshBookings(authToken);
    } catch {
      setBookingError('Network error while confirming booking. Check API server.');
    } finally {
      setBusy(false);
    }
  }

  function handleConfirmBookingPress() {
    if (!token) {
      setPendingCheckoutAfterLogin(true);
      setLoginModalVisible(true);
      return;
    }
    void submitBookingWithToken(token);
  }

  async function handleSaveProfile(patch: Partial<UserProfile>): Promise<boolean> {
    if (!token) return false;
    try {
      const res = await fetch(`${API_BASE}/v1/me`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...(patch.name !== undefined ? { name: patch.name } : {}),
          ...(patch.email !== undefined ? { email: patch.email } : {}),
          ...(patch.whatsappOptIn !== undefined ? { whatsappOptIn: patch.whatsappOptIn } : {}),
        }),
      });
      if (!res.ok) return false;
      setUserProfile((prev) => ({ ...prev, ...patch }));
      return true;
    } catch {
      return false;
    }
  }

  async function handlePlaceSearch(text: string) {
    setPlaceQuery(text);
    if (text.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/v1/maps/autocomplete?input=${encodeURIComponent(text)}`);
      const json = (await res.json()) as { suggestions?: PlaceSuggestion[] };
      setSuggestions(json.suggestions ?? []);
    } catch {
      setSuggestions([]);
    }
  }

  async function handleSelectPlace(place: PlaceSuggestion) {
    if (!token) {
      setLoginModalVisible(true);
      return;
    }
    try {
      const detRes = await fetch(
        `${API_BASE}/v1/maps/place-details?placeId=${encodeURIComponent(place.placeId)}`
      );
      const detJson = (await detRes.json()) as {
        location?: { formattedAddress: string; lat: number; lng: number };
      };
      const loc = detJson.location ?? { formattedAddress: place.description, lat: 12.976, lng: 80.221 };
      const saveRes = await fetch(`${API_BASE}/v1/addresses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          label: place.mainText.slice(0, 24) || 'Saved',
          fullAddress: loc.formattedAddress || place.description,
          lat: loc.lat,
          lng: loc.lng,
        }),
      });
      const saveJson = (await saveRes.json()) as { address?: AddressItem };
      if (saveJson.address) {
        setAddresses((prev) => [...prev, saveJson.address!]);
        setSelectedAddressId(saveJson.address.id);
        setPlaceQuery('');
        setSuggestions([]);
        setTab('home');
      }
    } catch {
      // ignore offline
    }
  }

  async function handleSendMessage() {
    if (!activeBooking || !token || !chatText.trim()) return;
    const text = chatText.trim();
    setChatText('');
    try {
      const res = await fetch(`${API_BASE}/v1/bookings/${activeBooking.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ body: text }),
      });
      const json = (await res.json()) as { message?: ChatMessage };
      if (json.message) setMessages((prev) => [...prev, json.message!]);
    } catch {
      // ignore
    }
  }

  async function handleTriggerSos() {
    if (!token) {
      setLoginModalVisible(true);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/v1/sos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bookingId: activeBooking?.id,
          lat: currentAddress.lat,
          lng: currentAddress.lng,
          note: 'Customer triggered SOS alert from HomeClean app',
        }),
      });
      setSosFeedback(
        res.ok
          ? 'SOS alert dispatched to Ops Command Center.'
          : 'Could not reach SOS server — call +91 44 4000 1234 immediately.'
      );
    } catch {
      setSosFeedback('Network error — please call +91 44 4000 1234 directly.');
    }
    setTimeout(() => setSosFeedback(null), 5000);
  }

  async function handleCancelBooking() {
    if (!activeBooking || !token) return;
    try {
      const res = await fetch(`${API_BASE}/v1/bookings/${activeBooking.id}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = (await res.json()) as { booking?: ActiveBooking };
      if (json.booking) setActiveBooking(json.booking);
      void refreshBookings(token);
      setSubScreen('none');
      setTab('bookings');
    } catch {
      // ignore
    }
  }

  async function handleSubmitRating() {
    if (!activeBooking || !token) return;
    try {
      await fetch(`${API_BASE}/v1/bookings/${activeBooking.id}/rate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          stars,
          tags: ['Punctual', 'Hygienic'],
          tipPaise: tipRupees * 100,
          savePreferredPartner: true,
        }),
      });
    } catch {
      // ignore
    }
    setActiveBooking(null);
    setSubScreen('none');
    setTab('bookings');
    void refreshBookings(token);
  }

  const activeBookingsCount = bookings.filter(
    (b) => !['COMPLETED', 'RATED', 'CANCELLED', 'NO_PRO_FOUND'].includes(b.status)
  ).length;
  const completedBookingsCount = bookings.filter(
    (b) => b.status === 'COMPLETED' || b.status === 'RATED'
  ).length;

  if (subScreen === 'onboarding') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <OnboardingScreen
          zones={zones}
          onDetectGpsZone={async ({ lat, lng }) => {
            const res = await fetch(`${API_BASE}/v1/catalog/zones?lat=${lat}&lng=${lng}`);
            const json = (await res.json()) as { matchedZone?: ZoneItem | null };
            return json.matchedZone ?? null;
          }}
          onSelectZone={(zone) => {
            if (zone.id === 'zone_chn_velachery' && addresses.some((a) => a.id === 'addr_demo_1')) {
              setSelectedAddressId('addr_demo_1');
            } else {
              const tempId = `unsaved_${zone.id}`;
              const newAddr: AddressItem = {
                id: tempId,
                label: zone.name.slice(0, 24),
                fullAddress: zone.address,
                lat: zone.lat,
                lng: zone.lng,
                zoneId: zone.id,
                unsaved: true,
              };
              setAddresses((prev) => [newAddr, ...prev.filter((a) => a.id !== tempId)]);
              setSelectedAddressId(tempId);
              if (token) void persistAddressIfUnsaved(token, newAddr);
            }
            setSubScreen('none');
          }}
          onSkip={() => setSubScreen('none')}
        />
      </SafeAreaView>
    );
  }

  if (subScreen === 'tracking' && activeBooking) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <BookingProgressScreen
          booking={activeBooking}
          currentAddress={currentAddress}
          proCoords={proCoords}
          liveEtaMin={liveEtaMin}
          messages={messages}
          chatText={chatText}
          sosFeedback={sosFeedback}
          onChangeChatText={setChatText}
          onSendMessage={() => void handleSendMessage()}
          onTriggerSos={() => void handleTriggerSos()}
          onCancelBooking={() => void handleCancelBooking()}
          stars={stars}
          onChangeStars={setStars}
          tipRupees={tipRupees}
          onChangeTipRupees={setTipRupees}
          onSubmitRating={() => void handleSubmitRating()}
          onBack={() => {
            setSubScreen('none');
            setTab('bookings');
          }}
        />
      </SafeAreaView>
    );
  }

  if (subScreen === 'schedule' && cartSummary.quote) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <ScheduleCheckoutScreen
          mode={mode}
          onChangeMode={setMode}
          selectedDateIdx={selectedDateIdx}
          onSelectDateIdx={setSelectedDateIdx}
          selectedSlot={selectedSlot}
          onSelectSlot={setSelectedSlot}
          repeatDays={repeatDays}
          onToggleRepeatDay={toggleRepeatDay}
          promoCode={promoCode}
          onChangePromoCode={setPromoCode}
          instructions={instructions}
          onChangeInstructions={setInstructions}
          paymentMethod={paymentMethod}
          onChangePaymentMethod={setPaymentMethod}
          currentAddress={currentAddress}
          activeZone={activeZone}
          onChangeAddress={() => {
            setSubScreen('none');
            setTab('profile');
          }}
          primaryService={cartSummary.primaryService}
          itemCount={cartSummary.totalCount}
          quote={cartSummary.quote}
          busy={busy}
          errorMsg={bookingError}
          onBack={() => setSubScreen('category')}
          onConfirmBooking={handleConfirmBookingPress}
        />
        <OtpLoginModal
          visible={loginModalVisible}
          phone={phone}
          otp={otp}
          authError={authError}
          busy={busy}
          onChangePhone={setPhone}
          onChangeOtp={setOtp}
          onSubmit={() => void handleLoginSubmit()}
          onClose={() => {
            setLoginModalVisible(false);
            setPendingCheckoutAfterLogin(false);
          }}
        />
      </SafeAreaView>
    );
  }

  if (subScreen === 'category') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <CategoryPlanScreen
          category={selectedCategory}
          services={services}
          cart={cart}
          totalCount={cartSummary.totalCount}
          totalPaise={cartSummary.quote?.subtotalPaise ?? 0}
          onUpdateQty={updateQty}
          onBack={() => setSubScreen('none')}
          onContinue={() => setSubScreen('schedule')}
        />
      </SafeAreaView>
    );
  }

  const isTa = language === 'ta';
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      {tab === 'home' ? (
        <HomeScreen
          currentAddress={currentAddress}
          language={language}
          activeBookingsCount={activeBookingsCount}
          onPressAddress={() => setSubScreen('onboarding')}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat);
            setSubScreen('category');
          }}
          onSeeAll={() => {
            setSelectedCategory(null);
            setSubScreen('category');
          }}
          onPressNotifications={() => setTab('bookings')}
        />
      ) : tab === 'bookings' ? (
        <BookingsScreen
          bookings={bookings}
          onSelectBooking={(b) => {
            setActiveBooking(b);
            setSubScreen('tracking');
          }}
          onBookNow={() => {
            setSelectedCategory(null);
            setSubScreen('category');
          }}
        />
      ) : tab === 'help' ? (
        <HelpScreen onTriggerSos={() => void handleTriggerSos()} sosFeedback={sosFeedback} />
      ) : (
        <ProfileScreen
          token={token}
          phone={phone}
          language={language}
          onChangeLanguage={(lang) => {
            setLanguage(lang);
            if (token) {
              void AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ token, phone, language: lang }));
            }
          }}
          activeZone={activeZone}
          profile={userProfile}
          completedBookingsCount={completedBookingsCount}
          onSaveProfile={handleSaveProfile}
          addresses={addresses}
          selectedAddressId={selectedAddressId}
          onSelectAddress={(id) => {
            setSelectedAddressId(id);
            setTab('home');
          }}
          placeQuery={placeQuery}
          suggestions={suggestions}
          onPlaceSearch={(t) => void handlePlaceSearch(t)}
          onSelectPlace={(p) => void handleSelectPlace(p)}
          onOpenLogin={() => setLoginModalVisible(true)}
          onLogout={() => void handleLogout()}
        />
      )}

      <View style={styles.bottomNav}>
        {(
          [
            { id: 'home', label: isTa ? 'முகப்பு' : 'Home', icon: 'home', iconOutline: 'home-outline' },
            { id: 'bookings', label: isTa ? 'பதிவுகள்' : 'Bookings', icon: 'calendar', iconOutline: 'calendar-outline' },
            { id: 'help', label: isTa ? 'உதவி' : 'Help', icon: 'help-circle', iconOutline: 'help-circle-outline' },
            { id: 'profile', label: isTa ? 'சுயவிவரம்' : 'Profile', icon: 'person', iconOutline: 'person-outline' },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={styles.navItem}
              onPress={() => setTab(item.id)}
              activeOpacity={0.75}
            >
              <Ionicons
                name={active ? item.icon : item.iconOutline}
                size={22}
                color={active ? C.brandPrimary : C.textMuted}
              />
              <Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <OtpLoginModal
        visible={loginModalVisible}
        phone={phone}
        otp={otp}
        authError={authError}
        busy={busy}
        onChangePhone={setPhone}
        onChangeOtp={setOtp}
        onSubmit={() => void handleLoginSubmit()}
        onClose={() => {
          setLoginModalVisible(false);
          setPendingCheckoutAfterLogin(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bgCanvas,
    paddingTop: Platform.OS === 'android' ? Math.max(RNStatusBar.currentHeight ?? 32, 32) : 0,
    paddingBottom: Platform.OS === 'android' ? 12 : 0,
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: C.bgCanvas,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 8,
    paddingBottom: 10,
  },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  navLabel: { fontSize: 11, fontWeight: '600', color: C.textMuted },
  navLabelActive: { color: C.brandPrimary, fontWeight: '800' },
});
