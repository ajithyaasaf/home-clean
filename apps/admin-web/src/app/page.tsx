'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { formatINR } from '@home-clean/shared';

interface OverviewResponse {
  storage?: string;
  metrics: {
    totalBookings: number;
    activeBookings: number;
    onlinePartners: number;
    pendingKyc: number;
    openSosAlerts?: number;
    totalRevenuePaise: number;
  };
  sosAlerts?: Array<{
    id: string;
    partnerId: string;
    reporterRole?: string;
    partnerName?: string;
    bookingId?: string;
    lat: number;
    lng: number;
    note?: string;
    status: string;
    createdAt: string;
  }>;
  bookings: Array<{
    id: string;
    customerName: string;
    partnerId?: string;
    partnerName?: string;
    mode: string;
    status: string;
    scheduledSlotLabel?: string;
    totalPaise: number;
    etaMinutes?: number;
    address: { label: string; fullAddress: string };
    items: Array<{ serviceName: string; quantity: number }>;
  }>;
  partners: Array<{
    userId: string;
    name: string;
    phone: string;
    hubId: string;
    hubName?: string;
    kycStatus: 'pending' | 'verified' | 'rejected';
    ratingAvg: number;
    completedJobs: number;
    isOnline: boolean;
  }>;
  zones: Array<{
    id: string;
    city: string;
    name: string;
    radiusKm: number;
    isInstantEnabled: boolean;
    surgeMultiplier: number;
  }>;
  services: Array<{
    id: string;
    slug?: string;
    name: string;
    description?: string;
    category: string;
    basePricePaise: number;
    estDurationMin: number;
    isActive: boolean;
  }>;
}

interface BookingDetailsPayload {
  booking: {
    id: string;
    customerName: string;
    partnerName?: string;
    status: string;
    startOtp: string;
    endOtp: string;
    instructions?: string;
    scheduledSlotLabel?: string;
    scheduledStart: string;
    address: { fullAddress: string };
  };
  events: Array<{
    id: string;
    fromStatus?: string;
    toStatus: string;
    actorId: string;
    note?: string;
    createdAt: string;
  }>;
  messages: Array<{
    id: string;
    senderRole: string;
    body: string;
    createdAt: string;
  }>;
}

const TOKEN_STORAGE_KEY = 'hc_admin_token_v1';

function getApiBase(): string {
  if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
  if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    return 'http://localhost:8787';
  }
  return 'https://home-clean-api.ajithkannan-ga.workers.dev';
}

type TabKey = 'dispatch' | 'partners' | 'services' | 'zones' | 'sos';
type BookingFilter = 'all' | 'active' | 'completed' | 'cancelled';
type PartnerFilter = 'all' | 'pending' | 'verified' | 'online';

const ACTIVE_STATUSES = ['MATCHING', 'ASSIGNED', 'REASSIGNING', 'EN_ROUTE', 'ARRIVED', 'IN_PROGRESS'];

export default function AdminDashboardPage() {
  const apiBase = useMemo(() => getApiBase(), []);
  const [token, setToken] = useState<string | null>(null);
  const [authPhone, setAuthPhone] = useState('9000000000');
  const [authOtp, setAuthOtp] = useState('123456');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [data, setData] = useState<OverviewResponse | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('dispatch');
  const [apiError, setApiError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingFilter, setBookingFilter] = useState<BookingFilter>('all');
  const [inspectedBooking, setInspectedBooking] = useState<BookingDetailsPayload | null>(null);

  const [partnerFilter, setPartnerFilter] = useState<PartnerFilter>('all');

  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcCategory, setNewSvcCategory] = useState('cleaning');
  const [newSvcPriceRupees, setNewSvcPriceRupees] = useState('149');
  const [newSvcMinutes, setNewSvcMinutes] = useState('45');
  const [editingSvcId, setEditingSvcId] = useState<string | null>(null);
  const [editPriceRupees, setEditPriceRupees] = useState('');
  const [editMinutes, setEditMinutes] = useState('');
  const [editDescription, setEditDescription] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (saved) setToken(saved);
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  }

  function handleSignOut() {
    setToken(null);
    setData(null);
    setInspectedBooking(null);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }

  async function adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const res = await fetch(`${apiBase}${path}`, { ...init, headers, cache: 'no-store' });
    if (res.status === 401 || res.status === 403) {
      handleSignOut();
      setAuthError('Admin session expired or insufficient permissions. Please sign in.');
    }
    return res;
  }

  async function refreshOverview(silent = false) {
    if (!token) return;
    if (!silent) setLoading(true);
    try {
      const res = await adminFetch('/v1/admin/overview');
      if (!res.ok) {
        setApiError(`API error (${res.status}) at ${apiBase}`);
        return;
      }
      const json = (await res.json()) as OverviewResponse;
      setData(json);
      setApiError(null);
    } catch {
      setApiError(`Cannot reach API at ${apiBase}`);
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    if (!token) return;
    void refreshOverview();
  }, [token, apiBase]);

  useEffect(() => {
    if (!token || !autoRefresh) return;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void refreshOverview(true);
    }, 30000);
    return () => clearInterval(timer);
  }, [token, autoRefresh, apiBase]);

  async function handleAdminSignIn(e: React.FormEvent) {
    e.preventDefault();
    setSigningIn(true);
    setAuthError(null);
    try {
      await fetch(`${apiBase}/v1/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: authPhone, role: 'admin' }),
      });
      const res = await fetch(`${apiBase}/v1/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: authPhone, otp: authOtp, role: 'admin' }),
      });
      const json = (await res.json()) as { token?: string; user?: { role: string }; error?: string };
      if (!res.ok || !json.token) {
        setAuthError(json.error ?? 'Invalid Admin login');
        return;
      }
      if (json.user?.role !== 'admin') {
        setAuthError('This phone is not an admin account.');
        return;
      }
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, json.token);
      }
      setToken(json.token);
    } catch {
      setAuthError(`Cannot connect to API at ${apiBase}`);
    } finally {
      setSigningIn(false);
    }
  }

  async function handleInspectBooking(bookingId: string) {
    try {
      const res = await adminFetch(`/v1/admin/bookings/${bookingId}/details`);
      if (!res.ok) return;
      const json = (await res.json()) as BookingDetailsPayload;
      setInspectedBooking(json);
    } catch {
      showToast('Failed to load booking timeline');
    }
  }

  async function handleKycUpdate(userId: string, kycStatus: 'verified' | 'rejected') {
    try {
      const res = await adminFetch(`/v1/admin/partners/${userId}/kyc`, {
        method: 'PATCH',
        body: JSON.stringify({ kycStatus }),
      });
      if (res.ok) showToast(`Partner KYC marked as ${kycStatus}`);
      await refreshOverview();
    } catch {
      showToast('Failed to update partner KYC');
    }
  }

  async function handleUpdateZone(
    zoneId: string,
    patch: { isInstantEnabled?: boolean; surgeMultiplier?: number }
  ) {
    try {
      const res = await adminFetch(`/v1/admin/zones/${zoneId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (res.ok) showToast('Zone configuration updated');
      await refreshOverview();
    } catch {
      showToast('Failed to update zone');
    }
  }

  async function handleReassignBooking(bookingId: string, partnerId: string) {
    if (!partnerId) return;
    try {
      const res = await adminFetch(`/v1/admin/bookings/${bookingId}/reassign`, {
        method: 'POST',
        body: JSON.stringify({ partnerId }),
      });
      if (res.ok) showToast(`Booking ${bookingId} reassigned`);
      await refreshOverview();
    } catch {
      showToast('Failed to reassign booking');
    }
  }

  async function handleCancelBooking(bookingId: string) {
    try {
      const res = await adminFetch(`/v1/admin/bookings/${bookingId}/cancel`, {
        method: 'POST',
      });
      if (res.ok) showToast(`Booking ${bookingId} cancelled`);
      await refreshOverview();
    } catch {
      showToast('Failed to cancel booking');
    }
  }

  async function handleResolveSos(alertId: string) {
    try {
      const res = await adminFetch(`/v1/admin/sos/${alertId}/resolve`, { method: 'PATCH' });
      if (res.ok) showToast('SOS alert resolved');
      await refreshOverview();
    } catch {
      showToast('Failed to resolve SOS');
    }
  }

  async function handleRunSweep() {
    try {
      const res = await adminFetch('/v1/admin/sweep', { method: 'POST' });
      if (!res.ok) return;
      const json = (await res.json()) as { timedOutBookings: number; generatedSubscriptions: number };
      showToast(
        `Sweep: ${json.timedOutBookings} timed out, ${json.generatedSubscriptions} repeat jobs`
      );
      await refreshOverview();
    } catch {
      showToast('Sweep failed');
    }
  }

  async function handleAddService(e: React.FormEvent) {
    e.preventDefault();
    if (!newSvcName.trim()) return;
    const slug = newSvcName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    try {
      const res = await adminFetch('/v1/admin/services', {
        method: 'POST',
        body: JSON.stringify({
          slug,
          name: newSvcName.trim(),
          description: 'Added live from Ops Dashboard',
          category: newSvcCategory,
          basePricePaise: Math.max(1000, Math.round(Number(newSvcPriceRupees || 149) * 100)),
          estDurationMin: Math.max(15, Number(newSvcMinutes || 45)),
          iconName: 'sparkles',
          isActive: true,
        }),
      });
      if (res.ok) showToast(`Added service "${newSvcName.trim()}"`);
      setNewSvcName('');
      await refreshOverview();
    } catch {
      showToast('Failed to add service');
    }
  }

  async function upsertExistingService(
    svc: OverviewResponse['services'][number],
    patch: Partial<{ basePricePaise: number; estDurationMin: number; description: string; isActive: boolean }>
  ) {
    const slug = svc.slug ?? svc.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    try {
      const res = await adminFetch('/v1/admin/services', {
        method: 'POST',
        body: JSON.stringify({
          slug,
          name: svc.name,
          description: patch.description ?? svc.description ?? 'Updated from Ops Dashboard',
          category: svc.category,
          basePricePaise: patch.basePricePaise ?? svc.basePricePaise,
          estDurationMin: patch.estDurationMin ?? svc.estDurationMin,
          iconName: 'sparkles',
          isActive: patch.isActive ?? svc.isActive,
        }),
      });
      if (res.ok) showToast(`Updated ${svc.name}`);
      setEditingSvcId(null);
      await refreshOverview();
    } catch {
      showToast('Failed to update service');
    }
  }

  const filteredBookings = useMemo(() => {
    if (!data) return [];
    const q = bookingSearch.trim().toLowerCase();
    return data.bookings.filter((b) => {
      const matchesFilter =
        bookingFilter === 'all'
          ? true
          : bookingFilter === 'active'
            ? ACTIVE_STATUSES.includes(b.status)
            : bookingFilter === 'completed'
              ? b.status === 'COMPLETED' || b.status === 'RATED'
              : b.status === 'CANCELLED' || b.status === 'NO_PRO_FOUND';
      if (!matchesFilter) return false;
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        (b.partnerName ?? '').toLowerCase().includes(q) ||
        b.address.fullAddress.toLowerCase().includes(q)
      );
    });
  }, [data, bookingFilter, bookingSearch]);

  const filteredPartners = useMemo(() => {
    if (!data) return [];
    return data.partners.filter((p) => {
      if (partnerFilter === 'pending') return p.kycStatus === 'pending';
      if (partnerFilter === 'verified') return p.kycStatus === 'verified';
      if (partnerFilter === 'online') return p.isOnline;
      return true;
    });
  }, [data, partnerFilter]);

  // Authenticated Admin Login Gate
  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
        <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-7 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0284C7] text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#0F172A]">HomeClean Ops Sign In</h1>
              <p className="text-xs text-[#64748B]">Authenticated Tamil Nadu Command Center</p>
            </div>
          </div>

          <form onSubmit={(e) => void handleAdminSignIn(e)} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Admin Mobile Number
              </label>
              <input
                value={authPhone}
                onChange={(e) => setAuthPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#0F172A]"
                placeholder="9000000000"
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                OTP (Dev: 123456)
              </label>
              <input
                value={authOtp}
                onChange={(e) => setAuthOtp(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#0F172A]"
                placeholder="123456"
              />
            </div>

            {authError && (
              <div className="rounded-xl bg-[#FEE2E2] px-3 py-2 text-xs font-semibold text-[#DC2626]">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="w-full rounded-xl bg-[#0284C7] py-2.5 text-sm font-semibold text-white transition hover:bg-[#0369A1] disabled:opacity-60"
            >
              {signingIn ? 'Signing In...' : 'Sign In to Command Center'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0284C7] text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#0F172A]">HomeClean Ops</h1>
              <p className="text-xs text-[#64748B]">Tamil Nadu Operations & Live Dispatch</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {toast && (
              <span className="rounded-xl bg-[#E0F2FE] px-3 py-1.5 text-xs font-semibold text-[#0369A1]">
                {toast}
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                apiError ? 'bg-[#FEE2E2] text-[#DC2626]' : 'bg-[#DCFCE7] text-[#16A34A]'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${apiError ? 'bg-[#DC2626]' : 'bg-[#16A34A]'}`} />
              {apiError ? 'API Error' : `Live (${data?.storage ?? 'loading'})`}
            </span>
            <button
              onClick={() => setAutoRefresh((p) => !p)}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                autoRefresh
                  ? 'border-[#BAE6FD] bg-[#E0F2FE] text-[#0369A1]'
                  : 'border-[#E2E8F0] bg-white text-[#64748B]'
              }`}
            >
              {autoRefresh ? 'Auto-Sync: 30s' : 'Auto-Sync: Manual'}
            </button>
            <button
              onClick={() => void handleRunSweep()}
              className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
            >
              Run SLA Sweep
            </button>
            <button
              onClick={() => void refreshOverview()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={handleSignOut}
              title="Sign Out"
              className="inline-flex items-center gap-1 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#DC2626]"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-6">
        {apiError && (
          <div className="mb-4 rounded-xl border border-[#FCA5A5] bg-[#FEE2E2] px-4 py-3 text-sm font-semibold text-[#DC2626]">
            {apiError}
          </div>
        )}

        {/* Active SOS Banner */}
        {(data?.sosAlerts ?? []).filter((a) => a.status === 'open').length > 0 && (
          <section className="mb-6 rounded-2xl border border-[#FCA5A5] bg-[#FEE2E2] p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#DC2626]">
              <AlertTriangle className="h-4 w-4" />
              Active SOS Emergency Alerts
            </div>
            <div className="mt-3 space-y-2">
              {(data?.sosAlerts ?? [])
                .filter((a) => a.status === 'open')
                .map((alert) => (
                  <div
                    key={alert.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3"
                  >
                    <div className="text-xs text-[#0F172A]">
                      <span className="mr-1.5 rounded bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#DC2626]">
                        {alert.reporterRole ?? 'partner'}
                      </span>
                      <span className="font-bold">{alert.partnerName ?? alert.partnerId}</span> •{' '}
                      {alert.note ?? 'SOS triggered'} ({alert.lat.toFixed(4)}, {alert.lng.toFixed(4)})
                    </div>
                    <button
                      onClick={() => void handleResolveSos(alert.id)}
                      className="rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Mark Resolved
                    </button>
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-center justify-between text-[#475569]">
              <span className="text-sm font-medium">Active Jobs</span>
              <Activity className="h-4 w-4 text-[#0284C7]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F172A]">{data?.metrics.activeBookings ?? 0}</p>
            <p className="mt-1 text-xs text-[#64748B]">{data?.metrics.totalBookings ?? 0} total recorded</p>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-center justify-between text-[#475569]">
              <span className="text-sm font-medium">Verified Pros Online</span>
              <Users className="h-4 w-4 text-[#0284C7]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F172A]">{data?.metrics.onlinePartners ?? 0}</p>
            <p className="mt-1 text-xs text-[#64748B]">Ready across TN micro-hubs</p>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-center justify-between text-[#475569]">
              <span className="text-sm font-medium">Pending KYC Review</span>
              <ShieldCheck className="h-4 w-4 text-[#D97706]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F172A]">{data?.metrics.pendingKyc ?? 0}</p>
            <p className="mt-1 text-xs text-[#64748B]">Aadhaar & police verification</p>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-center justify-between text-[#475569]">
              <span className="text-sm font-medium">Gross Revenue</span>
              <Zap className="h-4 w-4 text-[#16A34A]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F172A]">
              {formatINR(data?.metrics.totalRevenuePaise ?? 0)}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">Zero-MDR UPI + Pay-after-service</p>
          </div>
        </section>

        {/* Section Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
          {(
            [
              { id: 'dispatch', label: `Live Dispatch Queue (${data?.bookings.length ?? 0})` },
              { id: 'partners', label: `Partners & KYC (${data?.partners.length ?? 0})` },
              { id: 'services', label: `Service Catalog (${data?.services.length ?? 0})` },
              { id: 'zones', label: `TN Zones & Hubs (${data?.zones.length ?? 0})` },
              { id: 'sos', label: `SOS Safety Log (${data?.sosAlerts?.length ?? 0})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-[#0284C7] text-white shadow-sm'
                  : 'border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F1F5F9]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Panels */}
        <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-6">
          {activeTab === 'dispatch' && (
            <div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-base font-bold text-[#0F172A]">Live Bookings & Dispatch</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#94A3B8]" />
                    <input
                      value={bookingSearch}
                      onChange={(e) => setBookingSearch(e.target.value)}
                      placeholder="Search booking, customer, address..."
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pl-8 pr-3 text-xs text-[#0F172A]"
                    />
                  </div>
                  {(['all', 'active', 'completed', 'cancelled'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setBookingFilter(f)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold capitalize ${
                        bookingFilter === f
                          ? 'bg-[#E0F2FE] text-[#0284C7]'
                          : 'bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#64748B]">
                      <th className="py-3 pr-4">Booking</th>
                      <th className="py-3 pr-4">Customer & Address</th>
                      <th className="py-3 pr-4">Chores</th>
                      <th className="py-3 pr-4">Assigned Pro</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 pr-4 text-right">Amount</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-[#64748B]">
                          No bookings match your current filter.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((bk) => {
                        const isActive = ACTIVE_STATUSES.includes(bk.status);
                        return (
                          <tr key={bk.id}>
                            <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-[#0F172A]">
                              {bk.id}
                              <div className="mt-1 flex flex-wrap items-center gap-1">
                                <span className="rounded-md bg-[#FEF3C7] px-2 py-0.5 font-sans text-[11px] font-medium text-[#D97706]">
                                  {bk.mode}
                                </span>
                                {bk.scheduledSlotLabel && (
                                  <span className="font-sans text-[10px] text-[#64748B]">
                                    {bk.scheduledSlotLabel}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 pr-4">
                              <div className="font-medium text-[#0F172A]">{bk.customerName}</div>
                              <div className="text-xs text-[#64748B]">{bk.address.fullAddress}</div>
                            </td>
                            <td className="py-3.5 pr-4 text-xs text-[#475569]">
                              {bk.items.map((i) => `${i.serviceName} ×${i.quantity}`).join(', ')}
                            </td>
                            <td className="py-3.5 pr-4">
                              {bk.partnerName ? (
                                <span className="font-medium text-[#0F172A]">{bk.partnerName}</span>
                              ) : (
                                <span className="text-xs font-medium text-[#D97706]">Matching...</span>
                              )}
                              {isActive && (
                                <div className="mt-1">
                                  <select
                                    aria-label="Reassign partner"
                                    defaultValue=""
                                    onChange={(e) => void handleReassignBooking(bk.id, e.target.value)}
                                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-xs text-[#475569]"
                                  >
                                    <option value="">Reassign Pro...</option>
                                    {(data?.partners ?? [])
                                      .filter((p) => p.kycStatus === 'verified')
                                      .map((p) => (
                                        <option key={p.userId} value={p.userId}>
                                          {p.name} ({p.isOnline ? 'ONLINE' : 'OFFLINE'})
                                        </option>
                                      ))}
                                  </select>
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 pr-4">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  bk.status === 'CANCELLED' || bk.status === 'NO_PRO_FOUND'
                                    ? 'bg-[#FEE2E2] text-[#DC2626]'
                                    : bk.status === 'COMPLETED' || bk.status === 'RATED'
                                      ? 'bg-[#DCFCE7] text-[#16A34A]'
                                      : 'bg-[#E0F2FE] text-[#0284C7]'
                                }`}
                              >
                                {bk.status}
                              </span>
                            </td>
                            <td className="py-3.5 pr-4 text-right font-semibold text-[#0F172A]">
                              {formatINR(bk.totalPaise)}
                            </td>
                            <td className="py-3.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  onClick={() => void handleInspectBooking(bk.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#0F172A] hover:bg-[#E0F2FE]"
                                >
                                  <Eye className="h-3.5 w-3.5" /> Inspect
                                </button>
                                {isActive && (
                                  <button
                                    onClick={() => void handleCancelBooking(bk.id)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2]"
                                  >
                                    <XCircle className="h-3.5 w-3.5" /> Cancel
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'partners' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-[#0F172A]">Partner Roster & KYC Queue</h2>
                <div className="flex gap-1.5">
                  {(['all', 'pending', 'verified', 'online'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setPartnerFilter(f)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold capitalize ${
                        partnerFilter === f
                          ? 'bg-[#E0F2FE] text-[#0284C7]'
                          : 'bg-[#F8FAFC] text-[#64748B]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredPartners.map((p) => (
                  <div
                    key={p.userId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#0F172A]">{p.name}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            p.kycStatus === 'verified'
                              ? 'bg-[#DCFCE7] text-[#16A34A]'
                              : p.kycStatus === 'rejected'
                                ? 'bg-[#FEE2E2] text-[#DC2626]'
                                : 'bg-[#FEF3C7] text-[#D97706]'
                          }`}
                        >
                          {p.kycStatus}
                        </span>
                        {p.isOnline && (
                          <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#16A34A]">
                            LIVE
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#64748B]">
                        +91 {p.phone} • ★ {p.ratingAvg} • {p.completedJobs} jobs • {p.hubName ?? p.hubId}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {p.kycStatus !== 'verified' && (
                        <button
                          onClick={() => void handleKycUpdate(p.userId, 'verified')}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#0284C7] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve KYC
                        </button>
                      )}
                      {p.kycStatus === 'pending' && (
                        <button
                          onClick={() => void handleKycUpdate(p.userId, 'rejected')}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#FECACA] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2]"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'services' && (
            <div>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-base font-bold text-[#0F172A]">Service Catalog & Flat Pricing</h2>
                <form onSubmit={(e) => void handleAddService(e)} className="flex flex-wrap gap-2">
                  <input
                    value={newSvcName}
                    onChange={(e) => setNewSvcName(e.target.value)}
                    placeholder="New chore (e.g. Sofa Vacuum)"
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-sm text-[#0F172A]"
                  />
                  <select
                    aria-label="Category"
                    value={newSvcCategory}
                    onChange={(e) => setNewSvcCategory(e.target.value)}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-sm text-[#0F172A]"
                  >
                    <option value="cleaning">cleaning</option>
                    <option value="kitchen">kitchen</option>
                    <option value="laundry">laundry</option>
                    <option value="hourly">hourly</option>
                    <option value="deep_clean">deep_clean</option>
                  </select>
                  <input
                    type="number"
                    value={newSvcPriceRupees}
                    onChange={(e) => setNewSvcPriceRupees(e.target.value)}
                    placeholder="₹ Price"
                    className="w-24 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-sm text-[#0F172A]"
                  />
                  <input
                    type="number"
                    value={newSvcMinutes}
                    onChange={(e) => setNewSvcMinutes(e.target.value)}
                    placeholder="Mins"
                    className="w-20 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-sm text-[#0F172A]"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#0284C7] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#0369A1]"
                  >
                    + Add Live
                  </button>
                </form>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(data?.services ?? []).map((svc) => {
                  const isEditing = editingSvcId === svc.id;
                  return (
                    <div
                      key={svc.id}
                      className={`rounded-xl border p-4 ${
                        svc.isActive ? 'border-[#E2E8F0] bg-[#F8FAFC]' : 'border-[#E2E8F0] bg-[#F1F5F9] opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#0F172A]">{svc.name}</span>
                        {!isEditing && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-[#0284C7]">
                              {formatINR(svc.basePricePaise)}
                            </span>
                            <button
                              onClick={() => {
                                setEditingSvcId(svc.id);
                                setEditPriceRupees(String(Math.round(svc.basePricePaise / 100)));
                                setEditMinutes(String(svc.estDurationMin));
                                setEditDescription(svc.description ?? '');
                              }}
                              className="rounded-lg border border-[#E2E8F0] bg-white p-1 text-[#64748B] hover:text-[#0284C7]"
                              title="Edit service"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => void upsertExistingService(svc, { isActive: !svc.isActive })}
                              className="rounded-lg border border-[#E2E8F0] bg-white p-1 text-[#64748B] hover:text-[#0F172A]"
                              title={svc.isActive ? 'Hide service' : 'Activate service'}
                            >
                              {svc.isActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                            </button>
                          </div>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="mt-3 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="number"
                              value={editPriceRupees}
                              onChange={(e) => setEditPriceRupees(e.target.value)}
                              className="w-20 rounded-lg border border-[#BAE6FD] bg-white px-2 py-1 text-xs font-semibold"
                              placeholder="₹"
                            />
                            <input
                              type="number"
                              value={editMinutes}
                              onChange={(e) => setEditMinutes(e.target.value)}
                              className="w-16 rounded-lg border border-[#BAE6FD] bg-white px-2 py-1 text-xs font-semibold"
                              placeholder="Min"
                            />
                            <button
                              onClick={() =>
                                void upsertExistingService(svc, {
                                  basePricePaise: Math.max(1000, Math.round(Number(editPriceRupees || 149) * 100)),
                                  estDurationMin: Math.max(15, Number(editMinutes || 45)),
                                  description: editDescription,
                                })
                              }
                              className="rounded-lg bg-[#0284C7] px-2.5 py-1 text-xs font-semibold text-white"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditingSvcId(null)}
                              className="rounded-lg border border-[#E2E8F0] bg-white p-1 text-[#64748B]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <input
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            className="w-full rounded-lg border border-[#BAE6FD] bg-white px-2 py-1 text-xs text-[#475569]"
                            placeholder="Description"
                          />
                        </div>
                      ) : (
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" /> {svc.estDurationMin} min
                          </span>
                          <span className="rounded border border-[#E2E8F0] bg-white px-2 py-0.5">
                            {svc.category}
                          </span>
                          {!svc.isActive && (
                            <span className="rounded bg-[#FEE2E2] px-2 py-0.5 text-[10px] font-bold text-[#DC2626]">
                              Hidden
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'zones' && (
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Tamil Nadu Service Zones & Surge</h2>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                {(data?.zones ?? []).map((z) => (
                  <div key={z.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#0284C7]">
                      <MapPin className="h-3.5 w-3.5" /> {z.city}
                    </div>
                    <h3 className="mt-1 font-bold text-[#0F172A]">{z.name}</h3>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Radius: {z.radiusKm} km • Surge: {z.surgeMultiplier}×
                    </p>

                    <div className="mt-3 flex items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-[#64748B]">Surge:</span>
                      {[1.0, 1.2, 1.5, 2.0].map((mult) => (
                        <button
                          key={mult}
                          onClick={() => void handleUpdateZone(z.id, { surgeMultiplier: mult })}
                          className={`rounded-lg px-2 py-1 text-xs font-semibold ${
                            z.surgeMultiplier === mult
                              ? 'bg-[#0284C7] text-white'
                              : 'border border-[#E2E8F0] bg-white text-[#475569]'
                          }`}
                        >
                          {mult}×
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => void handleUpdateZone(z.id, { isInstantEnabled: !z.isInstantEnabled })}
                      className={`mt-3 w-full rounded-xl px-3 py-2 text-xs font-semibold transition ${
                        z.isInstantEnabled
                          ? 'bg-[#E0F2FE] text-[#0369A1]'
                          : 'border border-[#E2E8F0] bg-white text-[#475569]'
                      }`}
                    >
                      {z.isInstantEnabled ? '⚡ Instant 15-min ON' : 'Scheduled Only'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'sos' && (
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">SOS Safety & Audit History</h2>
              <div className="mt-4 space-y-2.5">
                {(data?.sosAlerts ?? []).length === 0 ? (
                  <p className="py-6 text-center text-sm text-[#64748B]">No SOS alerts recorded.</p>
                ) : (
                  (data?.sosAlerts ?? []).map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                    >
                      <div>
                        <div className="flex items-center gap-2 text-xs">
                          <span
                            className={`rounded-full px-2 py-0.5 font-bold uppercase ${
                              a.status === 'open'
                                ? 'bg-[#FEE2E2] text-[#DC2626]'
                                : 'bg-[#DCFCE7] text-[#16A34A]'
                            }`}
                          >
                            {a.status}
                          </span>
                          <span className="font-semibold text-[#0F172A]">
                            {a.partnerName ?? a.partnerId} ({a.reporterRole ?? 'partner'})
                          </span>
                          {a.bookingId && <span className="font-mono text-[#64748B]">{a.bookingId}</span>}
                        </div>
                        <p className="mt-1 text-xs text-[#64748B]">
                          {a.note} • ({a.lat.toFixed(4)}, {a.lng.toFixed(4)}) •{' '}
                          {new Date(a.createdAt).toLocaleString()}
                        </p>
                      </div>
                      {a.status === 'open' && (
                        <button
                          onClick={() => void handleResolveSos(a.id)}
                          className="rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Booking Audit Timeline & Chat Inspection Modal */}
      {inspectedBooking && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F172A]/40 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h3 className="font-mono text-sm font-bold text-[#0F172A]">
                  Booking {inspectedBooking.booking.id}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {inspectedBooking.booking.customerName} • {inspectedBooking.booking.address.fullAddress}
                </p>
              </div>
              <button
                onClick={() => setInspectedBooking(null)}
                className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#F8FAFC] p-3">
                <span className="font-semibold text-[#64748B]">Start / End OTPs</span>
                <p className="mt-1 font-mono font-bold text-[#0F172A]">
                  {inspectedBooking.booking.startOtp} / {inspectedBooking.booking.endOtp}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] p-3">
                <span className="font-semibold text-[#64748B]">Gate Instructions</span>
                <p className="mt-1 text-[#0F172A]">
                  {inspectedBooking.booking.instructions || 'None'}
                </p>
              </div>
            </div>

            <h4 className="mt-5 text-xs font-bold uppercase tracking-wide text-[#475569]">
              Lifecycle Timeline
            </h4>
            <div className="mt-2 space-y-2">
              {inspectedBooking.events.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#0284C7]">{ev.toStatus}</span>
                    {ev.note && <span className="ml-2 text-[#475569]">{ev.note}</span>}
                  </div>
                  <span className="text-[#94A3B8]">{new Date(ev.createdAt).toLocaleTimeString()}</span>
                </div>
              ))}
            </div>

            <h4 className="mt-5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#475569]">
              <MessageSquare className="h-3.5 w-3.5" /> Chat Log ({inspectedBooking.messages.length})
            </h4>
            <div className="mt-2 space-y-1.5">
              {inspectedBooking.messages.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">No chat messages exchanged.</p>
              ) : (
                inspectedBooking.messages.map((m) => (
                  <div key={m.id} className="rounded-lg bg-[#F8FAFC] px-3 py-2 text-xs">
                    <span className="font-bold uppercase text-[#0284C7]">{m.senderRole}: </span>
                    <span className="text-[#0F172A]">{m.body}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
