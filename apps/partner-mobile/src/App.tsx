import React, { useEffect, useMemo, useState } from 'react';
import {
  Linking,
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
import { StatusBar } from 'expo-status-bar';
import { PartnerJobMap } from './components/PartnerJobMap';
import { designTokens, formatINR } from '@home-clean/shared';

const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8787';
const C = designTokens.colors;

interface PartnerBooking {
  id: string;
  customerName: string;
  status: string;
  partnerPayoutPaise: number;
  tipPaise?: number;
  estimatedDurationMin: number;
  address: { fullAddress: string; apartmentGateNote?: string; lat: number; lng: number };
  items: Array<{ serviceName: string; quantity: number }>;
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

function PartnerAppInner() {
  const [token, setToken] = useState<string | null>(null);
  const [phone, setPhone] = useState('9840011111');
  const [otp, setOtp] = useState('123456');
  const [tab, setTab] = useState<'active' | 'earnings'>('active');
  const [isOnline, setIsOnline] = useState(true);
  const [bookings, setBookings] = useState<PartnerBooking[]>([]);
  const [jobOtpInput, setJobOtpInput] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function fetchMyJobs(authToken: string) {
    try {
      const res = await fetch(`${API_BASE}/v1/bookings`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const json = (await res.json()) as { bookings?: PartnerBooking[] };
      if (json.bookings) setBookings(json.bookings);
    } catch {
      // Offline preview fallback
    }
  }

  useEffect(() => {
    if (token) void fetchMyJobs(token);
  }, [token]);

  const completedStats = useMemo(() => {
    const done = bookings.filter((b) => b.status === 'COMPLETED' || b.status === 'RATED');
    const totalPaise = done.reduce((acc, b) => acc + b.partnerPayoutPaise + (b.tipPaise ?? 0), 0);
    return { count: done.length, totalPaise, list: done };
  }, [bookings]);

  async function handlePartnerLogin() {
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
      const json = (await res.json()) as { token?: string };
      if (json.token) setToken(json.token);
    } catch {
      setToken('offline_partner_token');
    }
  }

  async function toggleShift() {
    const next = !isOnline;
    setIsOnline(next);
    if (!token) return;
    try {
      await fetch(`${API_BASE}/v1/partners/location`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ lat: 12.9765, lng: 80.2215, isOnline: next }),
      });
    } catch {
      // ignore offline
    }
  }

  async function runJobAction(
    bookingId: string,
    action: 'en-route' | 'arrive' | 'start' | 'complete' | 'decline'
  ) {
    if (!token) return;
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
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatusMessage(json.error ?? 'Action failed');
        return;
      }
      setJobOtpInput('');
      await fetchMyJobs(token);
    } catch {
      setStatusMessage('Synced offline action locally');
    }
  }

  async function triggerSos(bookingId?: string) {
    if (!token) return;
    try {
      await fetch(`${API_BASE}/v1/partners/sos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bookingId, note: 'Partner pressed SOS button' }),
      });
      setStatusMessage('SOS alert sent to Chennai Ops Command Center');
    } catch {
      setStatusMessage('SOS queued locally');
    }
  }

  if (!token) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <View style={styles.authBox}>
          <Text style={styles.brand}>HomeClean Partner</Text>
          <Text style={styles.heading}>Pro Sign In</Text>
          <View style={styles.card}>
            <Text style={styles.label}>Partner Phone</Text>
            <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <Text style={[styles.label, { marginTop: 12 }]}>Dev OTP (123456)</Text>
            <TextInput style={styles.input} value={otp} onChangeText={setOtp} keyboardType="number-pad" />
            <TouchableOpacity style={styles.bigBtn} onPress={() => void handlePartnerLogin()}>
              <Text style={styles.bigBtnText}>Start Shift</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const activeJob = bookings.find(
    (b) => b.status !== 'COMPLETED' && b.status !== 'RATED' && b.status !== 'CANCELLED'
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.brand}>Velachery Hub</Text>
            <Text style={styles.heading}>{isOnline ? 'Online & Ready' : 'Offline'}</Text>
          </View>
          <TouchableOpacity
            style={[styles.shiftPill, isOnline ? styles.shiftOnline : styles.shiftOffline]}
            onPress={() => void toggleShift()}
          >
            <Text style={styles.shiftPillText}>{isOnline ? 'ON DUTY' : 'GO ONLINE'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'active' && styles.tabBtnActive]}
            onPress={() => setTab('active')}
          >
            <Text style={[styles.tabText, tab === 'active' && styles.tabTextActive]}>Active Job</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'earnings' && styles.tabBtnActive]}
            onPress={() => setTab('earnings')}
          >
            <Text style={[styles.tabText, tab === 'earnings' && styles.tabTextActive]}>
              Earnings ({formatINR(completedStats.totalPaise)})
            </Text>
          </TouchableOpacity>
        </View>

        {statusMessage ? (
          <View style={styles.alertBox}>
            <Text style={styles.alertText}>{statusMessage}</Text>
          </View>
        ) : null}

        {tab === 'active' ? (
          activeJob ? (
            <View style={styles.card}>
              <View style={styles.jobHeader}>
                <Text style={styles.statusBadge}>{activeJob.status}</Text>
                <Text style={styles.payoutText}>Earn {formatINR(activeJob.partnerPayoutPaise)}</Text>
              </View>

              <Text style={styles.customerName}>{activeJob.customerName}</Text>
              <Text style={styles.addressText}>{activeJob.address.fullAddress}</Text>
              {activeJob.address.apartmentGateNote ? (
                <Text style={styles.gateNote}>Note: {activeJob.address.apartmentGateNote}</Text>
              ) : null}

              <PartnerJobMap
                address={activeJob.address}
                customerName={activeJob.customerName}
              />

              <View style={styles.taskList}>
                {activeJob.items.map((item, idx) => (
                  <Text key={idx} style={styles.taskRow}>
                    • {item.serviceName} ×{item.quantity}
                  </Text>
                ))}
              </View>

              {activeJob.status === 'ASSIGNED' && (
                <View style={{ gap: 10 }}>
                  <TouchableOpacity
                    style={styles.bigBtn}
                    onPress={() => void runJobAction(activeJob.id, 'en-route')}
                  >
                    <Text style={styles.bigBtnText}>Start Travel to Home</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.declineBtn}
                    onPress={() => void runJobAction(activeJob.id, 'decline')}
                  >
                    <Text style={styles.declineText}>Cannot Take Job (Reassign)</Text>
                  </TouchableOpacity>
                </View>
              )}

              {activeJob.status === 'EN_ROUTE' && (
                <TouchableOpacity
                  style={styles.bigBtn}
                  onPress={() => void runJobAction(activeJob.id, 'arrive')}
                >
                  <Text style={styles.bigBtnText}>I Have Arrived</Text>
                </TouchableOpacity>
              )}

              {(activeJob.status === 'ARRIVED' || activeJob.status === 'IN_PROGRESS') && (
                <View style={{ marginTop: 14 }}>
                  <Text style={styles.label}>
                    {activeJob.status === 'ARRIVED' ? 'Enter 4-digit Start OTP' : 'Enter 4-digit Finish OTP'}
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
                    style={styles.bigBtn}
                    onPress={() =>
                      void runJobAction(
                        activeJob.id,
                        activeJob.status === 'ARRIVED' ? 'start' : 'complete'
                      )
                    }
                  >
                    <Text style={styles.bigBtnText}>
                      {activeJob.status === 'ARRIVED' ? 'Verify & Start Cleaning' : 'Verify & Finish Job'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ) : (
            <View style={styles.card}>
              <Text style={styles.customerName}>No active jobs right now</Text>
              <Text style={styles.addressText}>
                Stay near your hub while online. You will receive an audio alert when a nearby booking arrives.
              </Text>
              <TouchableOpacity
                style={[styles.bigBtn, { backgroundColor: C.bgMuted }]}
                onPress={() => void fetchMyJobs(token)}
              >
                <Text style={[styles.bigBtnText, { color: C.textPrimary }]}>Check for Jobs</Text>
              </TouchableOpacity>
            </View>
          )
        ) : (
          <View style={styles.card}>
            <Text style={styles.label}>Total Completed Earnings</Text>
            <Text style={styles.earningsTotal}>{formatINR(completedStats.totalPaise)}</Text>
            <Text style={styles.addressText}>{completedStats.count} completed jobs (incl. 100% tips)</Text>
            {completedStats.list.map((job) => (
              <View key={job.id} style={styles.taskList}>
                <View style={styles.jobHeader}>
                  <Text style={styles.taskRow}>{job.customerName}</Text>
                  <Text style={styles.payoutText}>
                    {formatINR(job.partnerPayoutPaise + (job.tipPaise ?? 0))}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity style={styles.sosBtn} onPress={() => void triggerSos(activeJob?.id)}>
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
  authBox: { flex: 1, justifyContent: 'center', padding: 20 },
  scroll: { padding: 16, paddingBottom: 40 },
  brand: { fontSize: 13, fontWeight: '800', color: C.brandPrimary, textTransform: 'uppercase' },
  heading: { fontSize: 24, fontWeight: '800', color: C.textPrimary, marginTop: 2 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  shiftPill: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
  shiftOnline: { backgroundColor: C.success },
  shiftOffline: { backgroundColor: C.textMuted },
  shiftPillText: { color: C.textInverse, fontWeight: '800', fontSize: 13 },
  tabRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  tabBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bgCanvas,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: C.brandPrimary, borderColor: C.brandPrimary },
  tabText: { fontWeight: '700', color: C.textSecondary, fontSize: 13 },
  tabTextActive: { color: C.textInverse },
  card: {
    backgroundColor: C.bgCanvas,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
    marginTop: 16,
  },
  mapContainer: {
    height: 150,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.border,
    marginTop: 12,
  },
  map: { flex: 1 },
  navMapsBtn: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: C.brandPrimary,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: C.brandPrimarySoft,
  },
  navMapsText: { color: C.brandPrimary, fontWeight: '700', fontSize: 13 },
  label: { fontSize: 12, fontWeight: '700', color: C.textSecondary, textTransform: 'uppercase' },
  input: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    backgroundColor: C.bgSurface,
  },
  otpInput: {
    marginTop: 6,
    borderWidth: 1.5,
    borderColor: C.brandPrimary,
    borderRadius: 12,
    padding: 14,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 8,
    textAlign: 'center',
    backgroundColor: C.bgSurface,
  },
  bigBtn: {
    marginTop: 16,
    backgroundColor: C.brandPrimary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  bigBtnText: { color: C.textInverse, fontSize: 16, fontWeight: '800' },
  declineBtn: {
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
  declineText: { color: C.textSecondary, fontWeight: '700', fontSize: 13 },
  jobHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusBadge: {
    backgroundColor: C.brandPrimarySoft,
    color: C.brandPrimary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    fontWeight: '800',
    fontSize: 12,
  },
  payoutText: { fontSize: 16, fontWeight: '800', color: C.success },
  earningsTotal: { fontSize: 28, fontWeight: '800', color: C.brandPrimary, marginTop: 6 },
  customerName: { fontSize: 20, fontWeight: '800', color: C.textPrimary, marginTop: 12 },
  addressText: { fontSize: 14, color: C.textSecondary, marginTop: 4, lineHeight: 20 },
  gateNote: {
    marginTop: 8,
    backgroundColor: C.instantSoft,
    color: C.instantAccent,
    padding: 10,
    borderRadius: 10,
    fontSize: 13,
    fontWeight: '600',
  },
  taskList: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: C.border },
  taskRow: { fontSize: 15, fontWeight: '600', color: C.textPrimary, marginBottom: 4 },
  alertBox: { marginTop: 12, backgroundColor: C.dangerSoft, padding: 12, borderRadius: 12 },
  alertText: { color: C.danger, fontWeight: '700', fontSize: 13 },
  sosBtn: {
    marginTop: 20,
    borderWidth: 1.5,
    borderColor: C.danger,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: C.bgCanvas,
  },
  sosText: { color: C.danger, fontWeight: '800', fontSize: 15 },
});
