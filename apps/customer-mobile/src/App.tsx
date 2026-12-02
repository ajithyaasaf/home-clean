import React, { useEffect, useMemo, useState } from 'react';
import {
  Platform,
  SafeAreaView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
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
  MainTab,
  PlaceSuggestion,
  ServiceCategoryMeta,
  ServiceItem,
  SubScreen,
  UserProfile,
} from './types';
import { HomeScreen } from './screens/HomeScreen';
import { CategoryPlanScreen } from './screens/CategoryPlanScreen';
import { ScheduleCheckoutScreen } from './screens/ScheduleCheckoutScreen';
import { BookingProgressScreen } from './screens/BookingProgressScreen';
import { BookingsScreen } from './screens/BookingsScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import {
  HelpScreen,
  OtpLoginModal,
} from './screens/HelpAndProfileScreens';

const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8787';
const C = designTokens.colors;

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
  // Auth state (Guest-first browsing; OTP modal opens when confirming booking or signing in)
  const [token, setToken] = useState<string | null>(null);
  const [phone, setPhone] = useState('9840099999');
  const [otp, setOtp] = useState('123456');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loginModalVisible, setLoginModalVisible] = useState(false);
  const [pendingCheckoutAfterLogin, setPendingCheckoutAfterLogin] = useState(false);

  // Navigation state
  const [tab, setTab] = useState<MainTab>('home');
  const [subScreen, setSubScreen] = useState<SubScreen>('onboarding');
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategoryMeta | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: 'Ajith Kumar',
    phone: '9840099999',
    email: 'ajith@example.com',
    whatsappOptIn: true,
    walletBalancePaise: 25000,
  });

  // Catalog & Cart
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [cart, setCart] = useState<Record<string, number>>({ svc_sweep_mop: 1 });
  const [mode, setMode] = useState<BookingMode>('scheduled');
  const [selectedDateIdx, setSelectedDateIdx] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState('10:00 AM');
  const [repeatDays, setRepeatDays] = useState<string[]>(['Mon', 'Wed', 'Fri']);
  const [promoCode, setPromoCode] = useState('');
  const [instructions, setInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'pay_after_service'>('upi');

  // Addresses
  const [addresses, setAddresses] = useState<AddressItem[]>([
    {
      id: 'addr_demo_1',
      label: 'Home',
      fullAddress: 'Ceebros Park, Velachery, Chennai',
      apartmentGateNote: 'Use Gate 2, tell security HomeClean',
      lat: 12.976,
      lng: 80.221,
    },
  ]);
  const [selectedAddressId, setSelectedAddressId] = useState('addr_demo_1');
  const [placeQuery, setPlaceQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);

  // Bookings & Live Tracking
  const [bookings, setBookings] = useState<ActiveBooking[]>([]);
  const [activeBooking, setActiveBooking] = useState<ActiveBooking | null>(null);
  const [proCoords, setProCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [liveEtaMin, setLiveEtaMin] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatText, setChatText] = useState('');
  const [stars, setStars] = useState(5);
  const [tipRupees, setTipRupees] = useState(20);
  const [busy, setBusy] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const currentAddress = addresses.find((a) => a.id === selectedAddressId) ?? addresses[0]!;

  useEffect(() => {
    fetch(`${API_BASE}/v1/catalog/services`)
      .then((r) => r.json())
      .then((d: { services?: ServiceItem[] }) => {
        if (d.services && d.services.length > 0) setServices(d.services);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!activeBooking || !token) return;
    const poll = () => {
      fetch(`${API_BASE}/v1/bookings/${activeBooking.id}/live`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(async (r) => {
          if (!r.ok) return null;
          return r.json();
        })
        .then(
          (
            d: {
              booking?: ActiveBooking;
              partnerLocation?: { lat: number; lng: number };
              eta?: { durationMinutes: number };
            } | null
          ) => {
            if (!d) return;
            if (d.booking && d.booking.id) setActiveBooking(d.booking);
            if (d.partnerLocation) setProCoords(d.partnerLocation);
            if (d.eta) setLiveEtaMin(d.eta.durationMinutes);
          }
        )
        .catch(() => {});

      fetch(`${API_BASE}/v1/bookings/${activeBooking.id}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(async (r) => {
          if (!r.ok) return null;
          return r.json();
        })
        .then((d: { messages?: ChatMessage[] } | null) => {
          if (d?.messages) setMessages(d.messages);
        })
        .catch(() => {});
    };
    poll();
    const timer = setInterval(poll, 6000);
    return () => clearInterval(timer);
  }, [activeBooking?.id, token]);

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
        ? calculateBookingQuote({ mode, items, promoCode: promoCode || undefined })
        : null;

    return {
      items,
      totalCount,
      primaryService: items[0]?.service ?? null,
      quote,
    };
  }, [cart, mode, promoCode, services]);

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
      await refreshBookings(json.token);

      if (pendingCheckoutAfterLogin) {
        setPendingCheckoutAfterLogin(false);
        await submitBookingWithToken(json.token);
      }
    } catch {
      setAuthError('Cannot reach API at localhost:8787. Start Backend API first.');
    } finally {
      setBusy(false);
    }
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
      if (mode === 'recurring') {
        await fetch(`${API_BASE}/v1/subscriptions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            zoneId: 'zone_chn_velachery',
            addressId: selectedAddressId,
            items,
            cadence: 'weekly',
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
          zoneId: 'zone_chn_velachery',
          addressId: selectedAddressId,
          items,
          paymentMethod,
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

  async function handlePlaceSearch(text: string) {
    setPlaceQuery(text);
    if (text.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    try {
      const res = await fetch(
        `${API_BASE}/v1/maps/autocomplete?input=${encodeURIComponent(text)}`
      );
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
      const loc = detJson.location ?? {
        formattedAddress: place.description,
        lat: 12.976,
        lng: 80.221,
      };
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
      await fetch(`${API_BASE}/v1/sos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bookingId: activeBooking?.id,
          note: 'Customer triggered SOS alert from HomeClean app',
        }),
      });
    } catch {
      // ignore
    }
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

  // Render full-screen sub-views (Onboarding, Category Plan, Date & Time Checkout, Booking in Progress)
  if (subScreen === 'onboarding') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <OnboardingScreen
          onSelectZone={(zone) => {
            const newAddrId = zone.id === 'zone_chn_velachery' ? 'addr_demo_1' : `addr_${zone.id}`;
            const existing = addresses.find((a) => a.id === newAddrId);
            if (!existing) {
              setAddresses((prev) => [
                {
                  id: newAddrId,
                  label: zone.name,
                  fullAddress: zone.address,
                  lat: zone.lat,
                  lng: zone.lng,
                },
                ...prev,
              ]);
            }
            setSelectedAddressId(newAddrId);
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

  // Main 4-tab view (Home, Bookings, Help, Profile)
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      {tab === 'home' ? (
        <HomeScreen
          currentAddress={currentAddress}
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
        <HelpScreen onTriggerSos={() => void handleTriggerSos()} />
      ) : (
        <ProfileScreen
          token={token}
          phone={phone}
          profile={userProfile}
          onUpdateProfile={(patch) => setUserProfile((prev) => ({ ...prev, ...patch }))}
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
          onLogout={() => {
            setToken(null);
            setBookings([]);
          }}
        />
      )}

      {/* 4-Tab Bottom Navigation Bar */}
      <View style={styles.bottomNav}>
        {(
          [
            { id: 'home', label: 'Home', icon: 'home', iconOutline: 'home-outline' },
            { id: 'bookings', label: 'Bookings', icon: 'calendar', iconOutline: 'calendar-outline' },
            { id: 'help', label: 'Help', icon: 'help-circle', iconOutline: 'help-circle-outline' },
            { id: 'profile', label: 'Profile', icon: 'person', iconOutline: 'person-outline' },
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
              <Text style={[styles.navLabel, active && styles.navLabelActive]}>
                {item.label}
              </Text>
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
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  navLabel: { fontSize: 11, fontWeight: '600', color: C.textMuted },
  navLabelActive: { color: C.brandPrimary, fontWeight: '800' },
});
