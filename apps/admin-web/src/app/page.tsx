'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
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
    partnerName?: string;
    mode: string;
    status: string;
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
    name: string;
    category: string;
    basePricePaise: number;
    estDurationMin: number;
    isActive: boolean;
  }>;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8787';

const FALLBACK_DATA: OverviewResponse = {
  metrics: {
    totalBookings: 2,
    activeBookings: 2,
    onlinePartners: 3,
    pendingKyc: 1,
    totalRevenuePaise: 52300,
  },
  bookings: [
    {
      id: 'bk_demo_101',
      customerName: 'Karthik S',
      partnerName: 'Lakshmi Devi',
      mode: 'instant',
      status: 'EN_ROUTE',
      totalPaise: 29264,
      etaMinutes: 9,
      address: { label: 'Home', fullAddress: 'Ceebros Park, Velachery, Chennai' },
      items: [
        { serviceName: 'Sweeping & Mopping', quantity: 1 },
        { serviceName: 'Utensil Cleaning', quantity: 1 },
      ],
    },
  ],
  partners: [
    {
      userId: 'usr_pro_1',
      name: 'Lakshmi Devi',
      phone: '9840011111',
      hubId: 'hub_velachery_1',
      kycStatus: 'verified',
      ratingAvg: 4.9,
      completedJobs: 142,
      isOnline: true,
    },
    {
      userId: 'usr_pro_4',
      name: 'Meena K',
      phone: '9840044444',
      hubId: 'hub_velachery_1',
      kycStatus: 'pending',
      ratingAvg: 4.7,
      completedJobs: 0,
      isOnline: false,
    },
  ],
  zones: [
    {
      id: 'zone_chn_velachery',
      city: 'Chennai',
      name: 'Velachery & Taramani',
      radiusKm: 4.5,
      isInstantEnabled: true,
      surgeMultiplier: 1.0,
    },
    {
      id: 'zone_cbe_rspuram',
      city: 'Coimbatore',
      name: 'RS Puram & Race Course',
      radiusKm: 4.5,
      isInstantEnabled: true,
      surgeMultiplier: 1.0,
    },
  ],
  services: [
    {
      id: 'svc_sweep_mop',
      name: 'Sweeping & Mopping',
      category: 'cleaning',
      basePricePaise: 14900,
      estDurationMin: 45,
      isActive: true,
    },
    {
      id: 'svc_utensils',
      name: 'Utensil Cleaning',
      category: 'kitchen',
      basePricePaise: 9900,
      estDurationMin: 30,
      isActive: true,
    },
  ],
};

type TabKey = 'dispatch' | 'partners' | 'services' | 'zones';

export default function AdminDashboardPage() {
  const [data, setData] = useState<OverviewResponse>(FALLBACK_DATA);
  const [activeTab, setActiveTab] = useState<TabKey>('dispatch');
  const [connected, setConnected] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcPriceRupees, setNewSvcPriceRupees] = useState('149');
  const [newSvcMinutes, setNewSvcMinutes] = useState('45');

  async function refreshOverview() {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/v1/admin/overview`, { cache: 'no-store' });
      if (!res.ok) throw new Error('API unavailable');
      const json = (await res.json()) as OverviewResponse;
      setData(json);
      setConnected(true);
    } catch {
      setConnected(false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshOverview();
  }, []);

  async function handleKycUpdate(userId: string, kycStatus: 'verified' | 'rejected') {
    try {
      await fetch(`${API_BASE}/v1/admin/partners/${userId}/kyc`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kycStatus }),
      });
      await refreshOverview();
    } catch {
      // ignore in preview mode
    }
  }

  async function handleToggleZoneInstant(zoneId: string, current: boolean) {
    try {
      await fetch(`${API_BASE}/v1/admin/zones/${zoneId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isInstantEnabled: !current }),
      });
      await refreshOverview();
    } catch {
      // ignore in preview mode
    }
  }

  async function handleReassignBooking(bookingId: string, partnerId: string) {
    if (!partnerId) return;
    try {
      await fetch(`${API_BASE}/v1/admin/bookings/${bookingId}/reassign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ partnerId }),
      });
      await refreshOverview();
    } catch {
      // ignore in preview mode
    }
  }

  async function handleResolveSos(alertId: string) {
    try {
      await fetch(`${API_BASE}/v1/admin/sos/${alertId}/resolve`, { method: 'PATCH' });
      await refreshOverview();
    } catch {
      // ignore in preview mode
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
      await fetch(`${API_BASE}/v1/admin/services`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          name: newSvcName.trim(),
          description: 'Added live from Ops Dashboard',
          category: 'cleaning',
          basePricePaise: Math.max(1000, Math.round(Number(newSvcPriceRupees || 149) * 100)),
          estDurationMin: Math.max(15, Number(newSvcMinutes || 45)),
          iconName: 'sparkles',
          isActive: true,
        }),
      });
      setNewSvcName('');
      await refreshOverview();
    } catch {
      // ignore in preview mode
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F9F8]">
      {/* Clean Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F766E] text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#0F172A]">HomeClean Ops</h1>
              <p className="text-xs text-[#64748B]">Tamil Nadu Operations & Live Dispatch</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                connected
                  ? 'bg-[#DCFCE7] text-[#16A34A]'
                  : 'bg-[#FEF3C7] text-[#D97706]'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${connected ? 'bg-[#16A34A]' : 'bg-[#D97706]'}`} />
              {connected ? `Live (${data.storage ?? 'API'})` : 'Demo Preview Mode'}
            </span>
            <button
              onClick={() => void refreshOverview()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm font-medium text-[#0F172A] transition hover:bg-[#F7F9F8]"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-6">
        {/* Active SOS Safety Alerts */}
        {(data.sosAlerts ?? []).filter((a) => a.status === 'open').length > 0 && (
          <section className="mb-6 rounded-2xl border border-[#FCA5A5] bg-[#FEE2E2] p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#DC2626]">
              <AlertTriangle className="h-4 w-4" />
              Active Partner SOS Emergency Alerts
            </div>
            <div className="mt-3 space-y-2">
              {(data.sosAlerts ?? [])
                .filter((a) => a.status === 'open')
                .map((alert) => (
                  <div
                    key={alert.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3"
                  >
                    <div className="text-xs text-[#0F172A]">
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
              <Activity className="h-4 w-4 text-[#0F766E]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F172A]">{data.metrics.activeBookings}</p>
            <p className="mt-1 text-xs text-[#64748B]">{data.metrics.totalBookings} total today</p>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-center justify-between text-[#475569]">
              <span className="text-sm font-medium">Verified Pros Online</span>
              <Users className="h-4 w-4 text-[#0F766E]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F172A]">{data.metrics.onlinePartners}</p>
            <p className="mt-1 text-xs text-[#64748B]">Ready across TN micro-hubs</p>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-center justify-between text-[#475569]">
              <span className="text-sm font-medium">Pending KYC Review</span>
              <ShieldCheck className="h-4 w-4 text-[#D97706]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F172A]">{data.metrics.pendingKyc}</p>
            <p className="mt-1 text-xs text-[#64748B]">Aadhaar & police verification</p>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-center justify-between text-[#475569]">
              <span className="text-sm font-medium">Gross Revenue</span>
              <Zap className="h-4 w-4 text-[#16A34A]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F172A]">
              {formatINR(data.metrics.totalRevenuePaise)}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">Zero-MDR UPI + Pay-after-service</p>
          </div>
        </section>

        {/* Clean Section Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
          {(
            [
              { id: 'dispatch', label: 'Live Dispatch Queue' },
              { id: 'partners', label: 'Partners & KYC' },
              { id: 'services', label: 'Service Catalog' },
              { id: 'zones', label: 'TN Zones & Hubs' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-white text-[#475569] border border-[#E2E8F0] hover:bg-[#EEF3F1]'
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
              <h2 className="text-base font-bold text-[#0F172A]">Live Bookings & Dispatch</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#64748B]">
                      <th className="py-3 pr-4">Booking</th>
                      <th className="py-3 pr-4">Customer & Address</th>
                      <th className="py-3 pr-4">Chores</th>
                      <th className="py-3 pr-4">Assigned Pro</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {data.bookings.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[#64748B]">
                          No bookings yet. Create one from the Customer App to see live dispatch here.
                        </td>
                      </tr>
                    ) : (
                      data.bookings.map((bk) => (
                        <tr key={bk.id}>
                          <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-[#0F172A]">
                            {bk.id}
                            <div className="mt-1 inline-flex items-center gap-1 rounded-md bg-[#FEF3C7] px-2 py-0.5 font-sans text-[11px] font-medium text-[#D97706]">
                              {bk.mode}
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
                            <div className="mt-1">
                              <select
                                aria-label="Reassign partner"
                                defaultValue=""
                                onChange={(e) => void handleReassignBooking(bk.id, e.target.value)}
                                className="rounded-lg border border-[#E2E8F0] bg-[#F7F9F8] px-2 py-1 text-xs text-[#475569]"
                              >
                                <option value="">Reassign Pro...</option>
                                {data.partners
                                  .filter((p) => p.kycStatus === 'verified')
                                  .map((p) => (
                                    <option key={p.userId} value={p.userId}>
                                      {p.name}
                                    </option>
                                  ))}
                              </select>
                            </div>
                          </td>
                          <td className="py-3.5 pr-4">
                            <span className="inline-flex rounded-full bg-[#CCFBF1] px-2.5 py-1 text-xs font-semibold text-[#0F766E]">
                              {bk.status}
                            </span>
                          </td>
                          <td className="py-3.5 text-right font-semibold text-[#0F172A]">
                            {formatINR(bk.totalPaise)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'partners' && (
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Partner Roster & KYC Queue</h2>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {data.partners.map((p) => (
                  <div
                    key={p.userId}
                    className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#0F172A]">{p.name}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            p.kycStatus === 'verified'
                              ? 'bg-[#DCFCE7] text-[#16A34A]'
                              : 'bg-[#FEF3C7] text-[#D97706]'
                          }`}
                        >
                          {p.kycStatus}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#64748B]">
                        +91 {p.phone} • ★ {p.ratingAvg} • {p.completedJobs} jobs
                      </p>
                    </div>
                    {p.kycStatus === 'pending' ? (
                      <button
                        onClick={() => void handleKycUpdate(p.userId, 'verified')}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#0F766E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0D5E58]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve KYC
                      </button>
                    ) : (
                      <span className="text-xs font-medium text-[#0F766E]">
                        {p.isOnline ? 'Online' : 'Offline'}
                      </span>
                    )}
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
                    className="rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] px-3 py-1.5 text-sm text-[#0F172A]"
                  />
                  <input
                    type="number"
                    value={newSvcPriceRupees}
                    onChange={(e) => setNewSvcPriceRupees(e.target.value)}
                    placeholder="₹ Price"
                    className="w-24 rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] px-3 py-1.5 text-sm text-[#0F172A]"
                  />
                  <input
                    type="number"
                    value={newSvcMinutes}
                    onChange={(e) => setNewSvcMinutes(e.target.value)}
                    placeholder="Mins"
                    className="w-20 rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] px-3 py-1.5 text-sm text-[#0F172A]"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#0F766E] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#0D5E58]"
                  >
                    + Add Live
                  </button>
                </form>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.services.map((svc) => (
                  <div
                    key={svc.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#0F172A]">{svc.name}</span>
                      <span className="text-sm font-bold text-[#0F766E]">
                        {formatINR(svc.basePricePaise)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-xs text-[#64748B]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {svc.estDurationMin} min
                      </span>
                      <span className="rounded bg-white px-2 py-0.5 border border-[#E2E8F0]">
                        {svc.category}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'zones' && (
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Tamil Nadu Service Zones</h2>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                {data.zones.map((z) => (
                  <div
                    key={z.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] p-4"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
                      <MapPin className="h-3.5 w-3.5" /> {z.city}
                    </div>
                    <h3 className="mt-1 font-bold text-[#0F172A]">{z.name}</h3>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Radius: {z.radiusKm} km • Surge: {z.surgeMultiplier}×
                    </p>
                    <button
                      onClick={() => void handleToggleZoneInstant(z.id, z.isInstantEnabled)}
                      className={`mt-3 w-full rounded-xl px-3 py-2 text-xs font-semibold transition ${
                        z.isInstantEnabled
                          ? 'bg-[#CCFBF1] text-[#0F766E]'
                          : 'bg-white border border-[#E2E8F0] text-[#475569]'
                      }`}
                    >
                      {z.isInstantEnabled ? '⚡ Instant 15-min ON' : 'Scheduled Only'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
