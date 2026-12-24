import React, { useEffect, useMemo, useState } from 'react';
import {
  AppState,
  Image,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from './components/AppIcon';
import { PartnerJobMap } from './components/PartnerJobMap';
import { designTokens, formatINR } from '@home-clean/shared';

const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8787';
const SESSION_KEY = 'hc_partner_session_v1';
const C = designTokens.colors;

const PARTNER_IMAGES = {
  signinKit: require('../assets/partner-signin-kit.png') as number,
  earningsCoins: require('../assets/partner-earnings-coins.png') as number,
  noJobs: require('../assets/partner-no-jobs.png') as number,
};

interface PartnerBooking {
  id: string;
  customerName: string;
  status: string;
  partnerPayoutPaise: number;
  tipPaise?: number;
  ratingStars?: number;
  scheduledSlotLabel?: string;
  estimatedDurationMin: number;
  address: { fullAddress: string; apartmentGateNote?: string; lat: number; lng: number };
  items: Array<{ serviceName: string; quantity: number }>;
}

interface PartnerProfileInfo {
  userId: string;
  name: string;
  phone: string;
  hubId: string;
  hubName?: string;
  kycStatus: 'pending' | 'verified' | 'rejected';
  ratingAvg: number;
  completedJobs: number;
  isOnline: boolean;
  currentLat: number;
  currentLng: number;
}

interface ChatMessage {
  id: string;
  senderRole: string;
  body: string;
  createdAt: string;
}

export default function App() {
  return (
    <PartnerErrorBoundary>
      <PartnerAppInner />
    </PartnerErrorBoundary>
  );
}

class PartnerErrorBoundary extends React.Component<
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
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.errorCenter}>
            <Text style={styles.errorTitle}>Something went wrong</Text>
            <Text style={styles.errorSub}>{this.state.message}</Text>
            <TouchableOpacity
              onPress={() => this.setState({ hasError: false, message: '' })}
              style={styles.reloadBtn}
            >
              <Text style={styles.reloadBtnText}>Reload Screen</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

interface GeoPosition {
  coords: { latitude: number; longitude: number };
}

interface GeoProvider {
  getCurrentPosition(
    success: (pos: GeoPosition) => void,
    error: () => void,
    options?: { enableHighAccuracy?: boolean; timeout?: number }
  ): void;
}

function getDeviceCoordinates(fallback: { lat: number; lng: number }): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve) => {
    const nav = (globalThis as { navigator?: { geolocation?: GeoProvider } }).navigator;
    const geo = nav?.geolocation;
    if (!geo) {
      resolve(fallback);
      return;
    }
    geo.getCurrentPosition(
      (pos: GeoPosition) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(fallback),
      { enableHighAccuracy: false, timeout: 4000 }
    );
  });
}

function PartnerAppInner() {
  const [token, setToken] = useState<string | null>(null);
  const [phone, setPhone] = useState('9840011111');
  const [otp, setOtp] = useState('123456');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [partnerProfile, setPartnerProfile] = useState<PartnerProfileInfo | null>(null);
  const [tab, setTab] = useState<'active' | 'earnings'>('active');
  const [isOnline, setIsOnline] = useState(true);
  const [bookings, setBookings] = useState<PartnerBooking[]>([]);
  const [jobOtpInput, setJobOtpInput] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusIsSuccess, setStatusIsSuccess] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const [showChat, setShowChat] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatText, setChatText] = useState('');
  const [isAppActive, setIsAppActive] = useState(AppState.currentState === 'active');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      setIsAppActive(nextState === 'active');
    });
    return () => sub.remove();
  }, []);

  async function handleLogout() {
    setToken(null);
    setPartnerProfile(null);
    setBookings([]);
    setMessages([]);
    await AsyncStorage.removeItem(SESSION_KEY);
  }

  async function fetchPartnerState(authToken: string) {
    try {
      const [meRes, bkRes] = await Promise.all([
        fetch(`${API_BASE}/v1/me`, { headers: { Authorization: `Bearer ${authToken}` } }),
        fetch(`${API_BASE}/v1/bookings`, { headers: { Authorization: `Bearer ${authToken}` } }),
      ]);

      if (meRes.status === 401 || bkRes.status === 401) {
        await handleLogout();
        return;
      }

      if (meRes.ok) {
        const meJson = (await meRes.json()) as { partnerProfile?: PartnerProfileInfo | null };
        if (meJson.partnerProfile) {
          setPartnerProfile(meJson.partnerProfile);
          setIsOnline(meJson.partnerProfile.isOnline);
        }
      }

      if (bkRes.ok) {
        const bkJson = (await bkRes.json()) as { bookings?: PartnerBooking[] };
        if (bkJson.bookings) setBookings(bkJson.bookings);
      }
    } catch {
      // network retry on next tick
    }
  }

  // Restore saved session on mount
  useEffect(() => {
    AsyncStorage.getItem(SESSION_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as { token?: string; phone?: string };
        if (parsed.phone) setPhone(parsed.phone);
        if (parsed.token) {
          setToken(parsed.token);
          void fetchPartnerState(parsed.token);
        }
      })
      .catch(() => {});
  }, []);

  // Poll jobs & profile ONLY while app is foregrounded (allows serverless DB to sleep when idle)
  useEffect(() => {
    if (!token || !isAppActive) return;
    void fetchPartnerState(token);
    const timer = setInterval(() => void fetchPartnerState(token), 12000);
    return () => clearInterval(timer);
  }, [token, isAppActive]);

  const activeJob = bookings.find(
    (b) =>
      b.status !== 'COMPLETED' &&
      b.status !== 'RATED' &&
      b.status !== 'CANCELLED' &&
      b.status !== 'NO_PRO_FOUND'
  );

  // Poll customer messages only while app is active & job exists (faster when chat drawer is open)
  useEffect(() => {
    if (!token || !activeJob || !isAppActive) {
      if (!activeJob) setMessages([]);
      return;
    }
    const fetchMsgs = () => {
      fetch(`${API_BASE}/v1/bookings/${activeJob.id}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(async (r) => (r.ok ? r.json() : null))
        .then((d: { messages?: ChatMessage[] } | null) => {
          if (d?.messages) setMessages(d.messages);
        })
        .catch(() => {});
    };
    fetchMsgs();
    const intervalMs = showChat ? 8000 : 25000;
    const timer = setInterval(fetchMsgs, intervalMs);
    return () => clearInterval(timer);
  }, [token, activeJob?.id, isAppActive, showChat]);

  // Periodically send location ping only while foregrounded & ON DUTY
  useEffect(() => {
    if (!token || !isOnline || !isAppActive) return;
    const sendPing = async () => {
      const coords = await getDeviceCoordinates({
        lat: partnerProfile?.currentLat ?? 12.9765,
        lng: partnerProfile?.currentLng ?? 80.2215,
      });
      try {
        await fetch(`${API_BASE}/v1/partners/location`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ lat: coords.lat, lng: coords.lng, isOnline: true }),
        });
      } catch {
        // ignore transient network error
      }
    };
    const pingMs = activeJob?.status === 'EN_ROUTE' ? 20000 : 60000;
    const interval = setInterval(() => void sendPing(), pingMs);
    return () => clearInterval(interval);
  }, [token, isOnline, isAppActive, activeJob?.status, partnerProfile?.currentLat, partnerProfile?.currentLng]);

  const completedStats = useMemo(() => {
    const done = bookings.filter((b) => b.status === 'COMPLETED' || b.status === 'RATED');
    const totalPaise = done.reduce((acc, b) => acc + b.partnerPayoutPaise + (b.tipPaise ?? 0), 0);
    return { count: done.length, totalPaise, list: done };
  }, [bookings]);

  async function handlePartnerLogin() {
    setSigningIn(true);
    setAuthError(null);
    try {
      await fetch(`${API_BASE}/v1/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, role: 'partner' }),
      });
      const res = await fetch(`${API_BASE}/v1/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp, role: 'partner' }),
      });
      const json = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !json.token) {
        setAuthError(json.error ?? 'Invalid partner login or OTP.');
        return;
      }
      setToken(json.token);
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ token: json.token, phone }));
      await fetchPartnerState(json.token);
    } catch {
      setAuthError(`Cannot reach API at ${API_BASE}. Check connection.`);
    } finally {
      setSigningIn(false);
    }
  }

  async function toggleShift() {
    const next = !isOnline;
    setIsOnline(next);
    if (!token) return;
    try {
      const coords = await getDeviceCoordinates({
        lat: partnerProfile?.currentLat ?? 12.9765,
        lng: partnerProfile?.currentLng ?? 80.2215,
      });
      const res = await fetch(`${API_BASE}/v1/partners/location`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ lat: coords.lat, lng: coords.lng, isOnline: next }),
      });
      if (res.ok) {
        const json = (await res.json()) as { partner?: PartnerProfileInfo };
        if (json.partner) setPartnerProfile(json.partner);
      }
    } catch {
      setStatusIsSuccess(false);
      setStatusMessage('Failed to update shift status on server');
    }
  }

  async function runJobAction(
    bookingId: string,
    action: 'en-route' | 'arrive' | 'start' | 'complete' | 'decline'
  ) {
    if (!token || busyAction) return;
    setBusyAction(true);
    setStatusMessage(null);
    try {
      const needsOtp = action === 'start' || action === 'complete';
      const res = await fetch(`${API_BASE}/v1/partners/bookings/${bookingId}/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: needsOtp ? JSON.stringify({ otp: jobOtpInput }) : undefined,
      });
      const json = (await res.json()) as { booking?: PartnerBooking; error?: string };
      if (!res.ok) {
        setStatusIsSuccess(false);
        setStatusMessage(json.error ?? 'Action failed');
        await fetchPartnerState(token);
        return;
      }
      if (json.booking) {
        setBookings((prev) => prev.map((b) => (b.id === bookingId ? json.booking! : b)));
      }
      setJobOtpInput('');
      if (action === 'start') {
        setStatusIsSuccess(true);
        setStatusMessage('Start OTP verified! Cleaning job is now IN PROGRESS.');
      } else if (action === 'complete') {
        setStatusIsSuccess(true);
        setStatusMessage('Job completed! Payout added to your Earnings.');
      }
      await fetchPartnerState(token);
    } catch {
      setStatusIsSuccess(false);
      setStatusMessage('Network error — please retry action');
    } finally {
      setBusyAction(false);
    }
  }

  async function handleSendChat() {
    if (!token || !activeJob || !chatText.trim()) return;
    const body = chatText.trim();
    setChatText('');
    try {
      const res = await fetch(`${API_BASE}/v1/bookings/${activeJob.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ body }),
      });
      const json = (await res.json()) as { message?: ChatMessage };
      if (json.message) setMessages((prev) => [...prev, json.message!]);
    } catch {
      setStatusIsSuccess(false);
      setStatusMessage('Could not send chat message');
    }
  }

  async function triggerSos(bookingId?: string) {
    if (!token) return;
    try {
      const coords = await getDeviceCoordinates({
        lat: partnerProfile?.currentLat ?? 12.976,
        lng: partnerProfile?.currentLng ?? 80.221,
      });
      const res = await fetch(`${API_BASE}/v1/partners/sos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bookingId,
          lat: coords.lat,
          lng: coords.lng,
          note: 'Partner pressed SOS button',
        }),
      });
      setStatusIsSuccess(res.ok);
      setStatusMessage(
        res.ok
          ? 'SOS alert dispatched to Ops Command Center!'
          : 'SOS request failed — call Ops Emergency helpline'
      );
    } catch {
      setStatusIsSuccess(false);
      setStatusMessage('Network error sending SOS — call Ops Emergency helpline');
    }
  }

  if (!token) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <View style={styles.signinShell}>
          <View style={styles.signinAccentBlob} />

          <View style={styles.signinHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.brand}>HOMECLEAN PARTNER</Text>
              <Text style={styles.signinHeading}>Pro Sign In</Text>
            </View>
            <Image source={PARTNER_IMAGES.signinKit} style={styles.signinKitImg} resizeMode="contain" />
          </View>

          <View style={styles.signinCard}>
            <View style={styles.inputRow}>
              <View style={styles.inputIconBox}>
                <Ionicons name="call-outline" size={18} color={C.brandPrimary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>PARTNER PHONE</Text>
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="9840011111"
                />
              </View>
            </View>

            <View style={[styles.inputRow, { marginTop: 14 }]}>
              <View style={styles.inputIconBox}>
                <Ionicons name="keypad-outline" size={18} color={C.brandPrimary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>DEV OTP (123456)</Text>
                <TextInput
                  style={styles.input}
                  value={otp}
                  onChangeText={setOtp}
                  keyboardType="number-pad"
                  placeholder="123456"
                />
              </View>
            </View>

            {authError ? (
              <View style={[styles.alertBox, { marginTop: 14 }]}>
                <Ionicons name="alert-circle" size={16} color={C.danger} />
                <Text style={styles.alertText}>{authError}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[styles.bigBtn, signingIn && { opacity: 0.7 }]}
              onPress={() => void handlePartnerLogin()}
              disabled={signingIn}
              activeOpacity={0.88}
            >
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
              <Text style={styles.bigBtnText}>{signingIn ? 'Signing In...' : 'Start Shift'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const hubLabel = (partnerProfile?.hubName ?? partnerProfile?.hubId ?? 'MICRO HUB').toUpperCase();
  const activeTabLabel = activeJob?.status === 'EN_ROUTE' ? 'En Route' : 'Active Job';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={styles.brand}>{hubLabel}</Text>
            <Text style={styles.heading}>{isOnline ? 'Online & Ready' : 'Offline'}</Text>
            {partnerProfile ? (
              <Text style={styles.proMeta}>
                {partnerProfile.name} • ★ {partnerProfile.ratingAvg.toFixed(1)} • KYC{' '}
                {partnerProfile.kycStatus}
              </Text>
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity
              style={[styles.shiftPill, isOnline ? styles.shiftOnline : styles.shiftOffline]}
              onPress={() => void toggleShift()}
              activeOpacity={0.85}
            >
              <View style={styles.dutyDot} />
              <Text style={styles.shiftPillText}>{isOnline ? 'ON DUTY' : 'GO ONLINE'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.logoutIconBtn} onPress={() => void handleLogout()}>
              <Ionicons name="log-out-outline" size={16} color={C.danger} />
            </TouchableOpacity>
          </View>
        </View>

        {partnerProfile && partnerProfile.kycStatus !== 'verified' ? (
          <View style={styles.kycWarnBox}>
            <Ionicons name="shield-half" size={16} color="#B45309" />
            <Text style={styles.kycWarnText}>
              KYC Status: {partnerProfile.kycStatus.toUpperCase()} — Ops approval required before receiving instant jobs.
            </Text>
          </View>
        ) : null}

        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'active' && styles.tabBtnActive]}
            onPress={() => setTab('active')}
            activeOpacity={0.85}
          >
            <Text style={[styles.tabText, tab === 'active' && styles.tabTextActive]}>
              {activeTabLabel}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'earnings' && styles.tabBtnActive]}
            onPress={() => setTab('earnings')}
            activeOpacity={0.85}
          >
            <Text style={[styles.tabText, tab === 'earnings' && styles.tabTextActive]}>
              Earnings ({formatINR(completedStats.totalPaise)})
            </Text>
          </TouchableOpacity>
        </View>

        {statusMessage ? (
          <View style={[styles.alertBox, statusIsSuccess && styles.successBox]}>
            <Ionicons
              name={statusIsSuccess ? 'checkmark-circle' : 'alert-circle'}
              size={16}
              color={statusIsSuccess ? C.success : C.danger}
            />
            <Text style={[styles.alertText, statusIsSuccess && { color: '#065F46' }]}>
              {statusMessage}
            </Text>
          </View>
        ) : null}

        {tab === 'active' ? (
          activeJob ? (
            <View style={styles.card}>
              <View style={styles.jobHeader}>
                <View style={styles.statusBadgePill}>
                  <Text style={styles.statusBadge}>{activeJob.status}</Text>
                </View>
                <Text style={styles.payoutText}>
                  Earn {formatINR(activeJob.partnerPayoutPaise)}
                </Text>
              </View>

              <Text style={styles.customerName}>{activeJob.customerName}</Text>
              <View style={styles.addressRow}>
                <Ionicons name="location" size={15} color={C.brandPrimary} style={{ marginTop: 2 }} />
                <Text style={styles.addressText}>{activeJob.address.fullAddress}</Text>
              </View>

              {activeJob.address.apartmentGateNote ? (
                <View style={styles.gateBanner}>
                  <Ionicons name="shield-checkmark" size={15} color="#B45309" />
                  <Text style={styles.gateNote}>Note: {activeJob.address.apartmentGateNote}</Text>
                </View>
              ) : null}

              <PartnerJobMap address={activeJob.address} customerName={activeJob.customerName} />

              <View style={styles.taskList}>
                {activeJob.items.map((item, idx) => (
                  <View key={idx} style={styles.taskItemRow}>
                    <Ionicons name="sparkles" size={16} color={C.instantAccent} />
                    <Text style={styles.taskRow}>
                      {item.serviceName} ×{item.quantity}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Customer Chat Toggle & Drawer */}
              <TouchableOpacity
                style={styles.chatToggleBtn}
                onPress={() => setShowChat((p) => !p)}
                activeOpacity={0.8}
              >
                <Ionicons name="chatbubble-ellipses-outline" size={16} color={C.brandPrimary} />
                <Text style={styles.chatToggleText}>
                  {showChat ? 'Hide Customer Chat' : `Chat with Customer (${messages.length})`}
                </Text>
              </TouchableOpacity>

              {showChat ? (
                <View style={styles.chatBox}>
                  {messages.length === 0 ? (
                    <Text style={styles.chatEmpty}>No messages yet from {activeJob.customerName}.</Text>
                  ) : (
                    messages.map((m) => (
                      <View
                        key={m.id}
                        style={[
                          styles.chatBubble,
                          m.senderRole === 'partner' ? styles.chatMine : styles.chatTheirs,
                        ]}
                      >
                        <Text style={styles.chatBody}>{m.body}</Text>
                      </View>
                    ))
                  )}
                  <View style={styles.chatInputRow}>
                    <TextInput
                      style={styles.chatInput}
                      value={chatText}
                      onChangeText={setChatText}
                      placeholder="Reply to customer..."
                    />
                    <TouchableOpacity style={styles.chatSendBtn} onPress={() => void handleSendChat()}>
                      <Ionicons name="send" size={15} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>
              ) : null}

              {activeJob.status === 'ASSIGNED' && (
                <View style={{ gap: 10 }}>
                  <TouchableOpacity
                    style={[styles.bigBtn, busyAction && { opacity: 0.7 }]}
                    onPress={() => void runJobAction(activeJob.id, 'en-route')}
                    disabled={busyAction}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="paper-plane-outline" size={17} color="#FFFFFF" />
                    <Text style={styles.bigBtnText}>
                      {busyAction ? 'Updating...' : 'Start Travel to Home'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.declineBtn}
                    onPress={() => void runJobAction(activeJob.id, 'decline')}
                    disabled={busyAction}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="refresh-outline" size={15} color={C.textSecondary} />
                    <Text style={styles.declineText}>Cannot Take Job (Reassign)</Text>
                  </TouchableOpacity>
                </View>
              )}

              {activeJob.status === 'EN_ROUTE' && (
                <TouchableOpacity
                  style={[styles.bigBtn, busyAction && { opacity: 0.7 }]}
                  onPress={() => void runJobAction(activeJob.id, 'arrive')}
                  disabled={busyAction}
                  activeOpacity={0.85}
                >
                  <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.bigBtnText}>
                    {busyAction ? 'Updating...' : 'I Have Arrived'}
                  </Text>
                </TouchableOpacity>
              )}

              {activeJob.status === 'ARRIVED' && (
                <View style={styles.otpStageCard}>
                  <Text style={styles.label}>STEP 1 • ENTER 4-DIGIT START OTP</Text>
                  <Text style={styles.stageHint}>
                    Ask {activeJob.customerName} for their 4-digit Start OTP to begin work.
                  </Text>
                  <TextInput
                    style={styles.otpInput}
                    value={jobOtpInput}
                    onChangeText={setJobOtpInput}
                    keyboardType="number-pad"
                    maxLength={4}
                    placeholder="0000"
                  />
                  <TouchableOpacity
                    style={[styles.bigBtn, { marginTop: 4 }, busyAction && { opacity: 0.7 }]}
                    onPress={() => void runJobAction(activeJob.id, 'start')}
                    disabled={busyAction}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="play-circle-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.bigBtnText}>
                      {busyAction ? 'Verifying...' : 'Verify OTP & Start Job'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {activeJob.status === 'IN_PROGRESS' && (
                <View style={styles.inProgressCard}>
                  <View style={styles.inProgressHeader}>
                    <View style={styles.liveProgressDot} />
                    <Text style={styles.inProgressTitle}>
                      Cleaning in Progress • Est. {activeJob.estimatedDurationMin} min
                    </Text>
                  </View>
                  <Text style={styles.stageHint}>
                    Once you finish all chores, ask {activeJob.customerName} for the 4-digit Finish OTP to complete and claim your payout.
                  </Text>
                  <Text style={[styles.label, { marginTop: 12, color: '#065F46' }]}>
                    STEP 2 • ENTER 4-DIGIT FINISH OTP
                  </Text>
                  <TextInput
                    style={[styles.otpInput, { borderColor: '#16A34A', backgroundColor: '#FFFFFF' }]}
                    value={jobOtpInput}
                    onChangeText={setJobOtpInput}
                    keyboardType="number-pad"
                    maxLength={4}
                    placeholder="0000"
                  />
                  <TouchableOpacity
                    style={[
                      styles.bigBtn,
                      { marginTop: 4, backgroundColor: '#16A34A' },
                      busyAction && { opacity: 0.7 },
                    ]}
                    onPress={() => void runJobAction(activeJob.id, 'complete')}
                    disabled={busyAction}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="checkmark-done-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.bigBtnText}>
                      {busyAction ? 'Verifying...' : 'Verify Finish OTP & Complete Job'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <Image source={PARTNER_IMAGES.noJobs} style={styles.emptyJobsImg} resizeMode="contain" />
              <Text style={styles.customerName}>No active jobs right now</Text>
              <Text style={styles.emptySubText}>
                Stay online at {partnerProfile?.hubName ?? 'your hub'} to receive instant 15-minute dispatches.
              </Text>
            </View>
          )
        ) : (
          <View>
            <View style={styles.earningsCard}>
              <View style={styles.walletBadge}>
                <Ionicons name="wallet" size={22} color={C.brandPrimary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.earningsLabel}>TOTAL COMPLETED EARNINGS</Text>
                <Text style={styles.earningsTotal}>{formatINR(completedStats.totalPaise)}</Text>
                <Text style={styles.earningsSub}>
                  {completedStats.count} completed {completedStats.count === 1 ? 'job' : 'jobs'} (incl. 100% tips)
                </Text>
              </View>
              <Image
                source={PARTNER_IMAGES.earningsCoins}
                style={styles.earningsCoinsImg}
                resizeMode="contain"
              />
            </View>

            {completedStats.list.map((job) => (
              <View key={job.id} style={styles.historyCard}>
                <View style={styles.jobHeader}>
                  <Text style={{ fontWeight: '700', color: C.textPrimary, fontSize: 15 }}>
                    {job.customerName}
                  </Text>
                  <Text style={styles.payoutText}>
                    {formatINR(job.partnerPayoutPaise + (job.tipPaise ?? 0))}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, color: C.textSecondary, marginTop: 4 }}>
                  {job.items.map((i) => `${i.serviceName} ×${i.quantity}`).join(', ')}
                  {(job.tipPaise ?? 0) > 0 ? ` • +${formatINR(job.tipPaise ?? 0)} tip` : ''}
                  {typeof job.ratingStars === 'number' ? ` • ★ ${job.ratingStars}/5` : ''}
                </Text>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity
          style={styles.sosBtn}
          onPress={() => void triggerSos(activeJob?.id)}
          activeOpacity={0.85}
        >
          <Ionicons name="call" size={16} color={C.danger} />
          <Text style={styles.sosText}>SOS Emergency Support</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bgSurface,
    paddingTop: Platform.OS === 'android' ? Math.max(RNStatusBar.currentHeight ?? 32, 32) : 0,
    paddingBottom: Platform.OS === 'android' ? 12 : 0,
  },
  errorCenter: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  errorTitle: { fontSize: 18, fontWeight: '800', color: C.textPrimary, marginBottom: 8 },
  errorSub: { fontSize: 13, color: C.textSecondary, textAlign: 'center', marginBottom: 16 },
  reloadBtn: { backgroundColor: C.brandPrimary, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  reloadBtnText: { color: '#FFFFFF', fontWeight: '700' },

  signinShell: { flex: 1, justifyContent: 'center', padding: 20, position: 'relative' },
  signinAccentBlob: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: '#E0F2FE',
    opacity: 0.7,
  },
  signinHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 16 },
  signinHeading: { fontSize: 28, fontWeight: '800', color: C.textPrimary, marginTop: 4 },
  signinKitImg: { width: 112, height: 112 },
  signinCard: {
    backgroundColor: C.bgCanvas,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  inputIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.brandPrimarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },

  scroll: { padding: 16, paddingBottom: 40 },
  brand: { fontSize: 12, fontWeight: '800', color: C.brandPrimary, letterSpacing: 0.5 },
  heading: { fontSize: 24, fontWeight: '800', color: C.textPrimary, marginTop: 2 },
  proMeta: { fontSize: 11, color: C.textSecondary, fontWeight: '600', marginTop: 2 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  shiftPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  shiftOnline: { backgroundColor: '#16A34A' },
  shiftOffline: { backgroundColor: C.textMuted },
  dutyDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#FFFFFF' },
  shiftPillText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  logoutIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kycWarnBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 10,
  },
  kycWarnText: { fontSize: 12, fontWeight: '700', color: '#92400E', flex: 1 },

  tabRow: {
    flexDirection: 'row',
    backgroundColor: C.bgCanvas,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: C.border,
    marginTop: 14,
  },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  tabBtnActive: { backgroundColor: C.brandPrimary },
  tabText: { fontWeight: '700', color: C.textSecondary, fontSize: 13 },
  tabTextActive: { color: '#FFFFFF' },

  alertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 12,
    borderRadius: 12,
  },
  successBox: { backgroundColor: '#D1FAE5', borderColor: '#A7F3D0' },
  alertText: { color: C.danger, fontWeight: '700', fontSize: 12, flex: 1 },

  card: {
    backgroundColor: C.bgCanvas,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    marginTop: 14,
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  jobHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusBadgePill: {
    backgroundColor: C.brandPrimarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadge: { color: C.brandPrimary, fontWeight: '800', fontSize: 11 },
  payoutText: { fontSize: 16, fontWeight: '800', color: '#16A34A' },
  customerName: { fontSize: 20, fontWeight: '800', color: C.textPrimary, marginTop: 10 },
  addressRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 4 },
  addressText: { fontSize: 13, color: C.textSecondary, flex: 1, lineHeight: 19 },
  gateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    backgroundColor: '#FEF3C7',
    padding: 10,
    borderRadius: 10,
  },
  gateNote: { color: '#B45309', fontSize: 12, fontWeight: '700', flex: 1 },
  taskList: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderColor: C.border, marginBottom: 10 },
  taskItemRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  taskRow: { fontSize: 14, fontWeight: '700', color: C.textPrimary },

  chatToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.brandPrimarySoft,
    borderRadius: 10,
    paddingVertical: 9,
  },
  chatToggleText: { fontSize: 12, fontWeight: '700', color: C.brandPrimary },
  chatBox: {
    marginTop: 10,
    backgroundColor: C.bgSurface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    padding: 10,
  },
  chatEmpty: { fontSize: 12, color: C.textMuted, marginBottom: 8 },
  chatBubble: { padding: 8, borderRadius: 10, marginBottom: 6, maxWidth: '82%' },
  chatMine: { alignSelf: 'flex-end', backgroundColor: C.brandPrimarySoft },
  chatTheirs: { alignSelf: 'flex-start', backgroundColor: C.bgCanvas, borderWidth: 1, borderColor: C.border },
  chatBody: { fontSize: 12, color: C.textPrimary },
  chatInputRow: { flexDirection: 'row', gap: 6, marginTop: 4 },
  chatInput: {
    flex: 1,
    backgroundColor: C.bgCanvas,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12,
  },
  chatSendBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: C.brandPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  otpStageCard: {
    marginTop: 14,
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 14,
    padding: 14,
  },
  inProgressCard: {
    marginTop: 14,
    backgroundColor: '#ECFDF5',
    borderWidth: 1.5,
    borderColor: '#86EFAC',
    borderRadius: 14,
    padding: 14,
  },
  inProgressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  liveProgressDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#16A34A',
  },
  inProgressTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#065F46',
  },
  stageHint: {
    fontSize: 12,
    color: C.textSecondary,
    marginTop: 4,
    lineHeight: 17,
  },
  label: { fontSize: 11, fontWeight: '700', color: C.textSecondary, letterSpacing: 0.4 },
  input: {
    marginTop: 4,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '600',
    color: C.textPrimary,
    backgroundColor: C.bgSurface,
  },
  otpInput: {
    marginTop: 8,
    borderWidth: 1.5,
    borderColor: C.brandPrimary,
    borderRadius: 12,
    padding: 12,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 8,
    textAlign: 'center',
    backgroundColor: C.bgSurface,
    marginBottom: 12,
  },
  bigBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
    backgroundColor: C.brandPrimary,
    borderRadius: 12,
    paddingVertical: 14,
  },
  bigBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  declineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bgCanvas,
  },
  declineText: { color: C.textPrimary, fontWeight: '700', fontSize: 13 },

  emptyCard: {
    backgroundColor: C.bgCanvas,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 24,
    marginTop: 14,
    alignItems: 'center',
  },
  emptyJobsImg: { width: 120, height: 120, marginBottom: 8 },
  emptySubText: { fontSize: 13, color: C.textSecondary, textAlign: 'center', marginTop: 6, lineHeight: 19 },

  earningsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.bgCanvas,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    marginTop: 14,
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  walletBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: C.brandPrimarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  earningsLabel: { fontSize: 10, fontWeight: '800', color: C.textSecondary, letterSpacing: 0.4 },
  earningsTotal: { fontSize: 28, fontWeight: '800', color: C.brandPrimary, marginTop: 2 },
  earningsSub: { fontSize: 11, color: C.textSecondary, marginTop: 2 },
  earningsCoinsImg: { width: 72, height: 72 },
  historyCard: {
    backgroundColor: C.bgCanvas,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    marginTop: 10,
  },

  sosBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    borderRadius: 14,
    paddingVertical: 14,
    backgroundColor: C.bgCanvas,
  },
  sosText: { color: C.danger, fontWeight: '800', fontSize: 14 },
});
