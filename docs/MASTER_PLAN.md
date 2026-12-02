# Home-Clean Platform — End-to-End Product, System Design & Zero-Cost Tech Blueprint (Tamil Nadu)

> **Vision:** Build a neat, clean, ultra-simple on-demand home cleaning & house-help platform starting in Tamil Nadu (Chennai, Coimbatore, Madurai, Trichy, Salem) that combines **Pronto's task granularity**, **Snabbit's 3-tap speed**, and **SweepSouth's recurring trust**—engineered on a **₹0/month commercial-safe infrastructure stack** that scales to hundreds of thousands of users without rewriting.

---

## 1. Competitive Market Research (India & Global Benchmarks)

### A. Indian On-Demand & Instant House-Help Apps

| App | Core Model | Speed & Booking Style | Key UX & Product Strengths | Lessons / Gaps for Tamil Nadu |
| :--- | :--- | :--- | :--- | :--- |
| **Pronto** | Instant + Scheduled + Recurring micro-chores | **15-min instant**, scheduled, or recurring; **30 min – 3 hr** bundles | **Task-stacking across 20+ chores** (utensils, bathroom, kitchen prep, fridge, wardrobe, party clean); flat transparent pricing; trained "Pronto Pros"; opt-in safety verification | Great UX clarity; **gap:** lacks deep regional language (Tamil) personalization & hyperlocal TN apartment/hub density |
| **Snabbit** | 10-min quick-dispatch house help | **10-min arrival**; duration-led (**1–4 hr** blocks) | Minimal taps ("Uber for house help"); OTP to start job; quick rescheduling up to 30 min before; hub-and-spoke standby teams | **Lesson:** Duration-first reduces checkout friction during emergencies, though customers sometimes want clearer chore checklists |
| **Urban Company (InstaHelp)** | Quick-dispatch arm of UC marketplace | Short-notice daily upkeep (sweeping, swabbing, utensils) | Massive trust, standardized training, strong brand recall & dense logistics | Higher pricing tier & heavy corporate structure; slower to customize for Tier-2 TN cities |
| **Pync** *(Consolidated)* | 15-min multi-category help (cleaning, cooking, gardening, car wash) | 15-min proximity dispatch | Simple consumer pitch ("help in 15 min"); founders later moved to Snabbit | **Critical warning:** Unsustainable cash burn & ₹1–₹25 promo wars kill unit economics; never scale discounts without neighborhood density |
| **Broomees / BookMyBai** | Monthly/long-term vetted maids, cooks, nannies | Monthly placement & replacements | Solves permanent domestic help need with background verification & replacement guarantees | **Future expansion opportunity** once daily/instant trust is established |
| **NoBroker / HomeTriangle / Housejoy** | Scheduled deep cleaning & home services | Slot-based deep clean packages (1BHK/2BHK/3BHK) | High Average Order Value (AOV) packages (sofa, bathroom deep-clean, pest control) | Great **Phase 2 high-margin add-on** alongside quick daily chores |

### B. Global UX Benchmarks

* **SweepSouth:** Gold standard for **3-tap progressive booking** (home size -> date/time -> extras), live Uber-style status milestones (*En route -> Arrived -> In Progress -> Done*), and **"Preferred Cleaner"** one-tap rebooking.
* **Helpling:** Best-in-class **dual-app ergonomics**—the Partner app uses high-contrast UI, oversized touch targets, and offline-friendly states for basements/elevators where mobile signal drops.
* **TaskRabbit:** Clear **trust signals** (verified badges, ratings, completed job counts) and transparent itemized checkout breakdowns.

### C. Our Winning Strategy for Tamil Nadu
1. **Hybrid "Pronto + Snabbit" UX:** Support **both** *Quick Task Stacking* (pick exact chores like Utensils + Bathroom + Sweeping) AND *Simple Hourly Helper* (book 1 hr / 2 hr flexible help) in **3 taps**.
2. **Bilingual First (தமிழ் + English):** Instant language toggle in **Customer App**, **Partner App**, and **Voice-Note Instructions** (elders or busy parents can record a 10-second Tamil voice note instead of typing instructions).
3. **Sustainable Unit Economics (Avoid the Pync/Discount-War Trap):**
   * Launch **one dense cluster at a time** (e.g., Velachery / OMR / Anna Nagar in Chennai, or RS Puram / Peelamedu in Coimbatore) using micro-hubs so travel time stays under 10–15 minutes.
   * Push **Weekly & Monthly Recurring Packs** (e.g., *3x/week morning clean* or *Daily utensil + floor pack*) from Day 1 to lock in predictable partner utilization.
   * Combine high-frequency daily chores (retention driver) with high-margin deep cleaning (profit driver).

---

## 2. End-to-End Product & UX Blueprint ("Neat, Clean, Simple")

### App 1: Customer Mobile App (iOS & Android)
* **Onboarding (Under 20 Seconds):**
  * Auto-detect GPS + apartment/gate name -> Login -> Land straight on clean Home screen.
  * If user is outside active TN zones: show a **Waitlist + Notify Me** pin drop instead of a dead-end error.
* **Clean Home Screen:**
  * Saved address bar at top (*Home • Velachery*) + **தமிழ் / EN** toggle.
  * **3 Mode Pills:** `⚡ Instant (15–30 min)` | `📅 Schedule` | `🔁 Repeat Plan`.
  * Clean visual grid of micro-services (icon + flat price + est. time) + `Flexible Hourly Help` banner.
* **3-Tap Checkout:**
  1. Tap services / hours -> Live transparent breakdown (Base + Add-ons + GST, zero hidden fees).
  2. Pick slot + optional **Preferred Partner** / **Female Pro Preference** + optional text/voice note.
  3. Pay via **UPI Intent (GPay/PhonePe/Paytm)**, Wallet, or Pay-on-Completion.
* **Live Job & Trust Loop:**
  * Real-time status bar + live map ETA -> **4-digit Start OTP** (customer gives OTP only when Pro reaches doorstep) -> Live timer & checklist -> **4-digit Completion OTP** -> 1-tap Star Rating + Preset Tags (*Punctual, Neat, Polite*) + **"Save as Preferred Pro"**.

### App 2: Partner / Pro Mobile App (iOS & Android)
* **Built for Field Reality:** Large buttons, high-contrast colors, **Tamil & English** audio/visual alerts, works smoothly on ₹7,000 Android phones and weak basement networks (offline action queue).
* **Core Partner Flow:**
  1. **Geo-fenced Shift Check-in:** Pro checks in at assigned neighborhood micro-hub -> marked `ONLINE_IDLE`.
  2. **Job Offer Ring:** Loud ring + 30-second countdown showing distance, pay, chore list, and customer location preview.
  3. **Navigate & Arrive:** 1-tap launch Google Maps / OSM navigation -> Tap *Arrived* (geofenced within 150m) -> Enter Customer's **Start OTP**.
  4. **Task Checklist & Quality Proof:** Check off chores; optional quick before/after photo for deep-clean/bathroom jobs -> Enter **Completion OTP**.
  5. **Earnings & Trust:** Instant transparent earnings ledger (base + incentives + 100% tips), weekly payout tracker, leave request, and a **1-tap SOS Emergency Button** (alerts Ops + shares live GPS).

### App 3: Admin & Operations Web Dashboard
* **Live Ops Command Center:** Real-time map of active Pros (idle, en-route, working), unassigned orders, and **SLA Breach Alerts** (e.g., Pro stuck >5 min or ETA missed).
* **Geo-Zone & Micro-Hub Manager:** Draw PostGIS service polygons per city/neighborhood, set hub capacity, and toggle Instant mode per zone based on live supply/demand.
* **Catalog, Pricing & Subscription Engine:** Create/edit tasks, duration bundles, city-wise pricing, promo codes, and recurring subscription plans without app updates.
* **Partner KYC & Quality Pipeline:** Aadhaar/ID/Police verification document review (private encrypted storage), training batch sign-off, kit issuance, rating thresholds, and auto-suspension rules.
* **Finance, GST & Payouts:** Razorpay/Cashfree webhook reconciliation, automated Pro payout batching, GST invoice PDFs, and refund/dispute handling.

---

## 3. System Design & Edge-Case Architecture

### High-Level System Architecture

```mermaid
flowchart LR
    subgraph Clients["Client Applications"]
        C["Customer App (Expo iOS/Android)"]
        P["Partner App (Expo iOS/Android)"]
        W["Admin & Ops Dashboard (Next.js)"]
    end

    subgraph Edge["Edge API & CDN Layer (Cloudflare)"]
        API["Hono TypeScript API (Cloudflare Workers)"]
        PAGES["Cloudflare Pages (Admin Web)"]
    end

    subgraph Data["Data, Geo & Storage"]
        DB["Neon Postgres + PostGIS (Primary DB)"]
        REDIS["Upstash Redis (Geo Index, Locks, Cache)"]
        R2["Cloudflare R2 (KYC Docs, Job Photos)"]
    end

    subgraph External["Integrations (India-Optimized)"]
        PG["Razorpay / Cashfree (UPI Zero-MDR)"]
        PUSH["Expo Push / FCM (Alerts)"]
        OTP["WhatsApp Cloud / MSG91 (OTP)"]
        MAPS["MapLibre + Protomaps/Photon/OSRM"]
    end

    C <--> API
    P <--> API
    W <--> PAGES
    W <--> API
    API <--> DB
    API <--> REDIS
    API <--> R2
    API --> PG
    API --> PUSH
    API --> OTP
    C --> MAPS
    P --> MAPS
```

### Booking Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT: User selects tasks/slot
    DRAFT --> PAYMENT_PENDING: Checkout initiated
    PAYMENT_PENDING --> CONFIRMED: Payment/COD verified (Idempotent)
    PAYMENT_PENDING --> CANCELLED: Payment timeout / abandoned

    CONFIRMED --> MATCHING: Instant job OR T-30m for Scheduled
    MATCHING --> ASSIGNED: Pro accepts (Redis distributed lock)
    MATCHING --> REASSIGNING: Offer timeout (30s) or Pro declines
    REASSIGNING --> ASSIGNED: Next nearest Pro accepts
    REASSIGNING --> NO_PRO_FOUND: Max retries exhausted -> Auto-refund + SLA credit

    ASSIGNED --> EN_ROUTE: Pro taps Start Travel
    EN_ROUTE --> REASSIGNING: Pro cancels or SLA late > 7m
    EN_ROUTE --> ARRIVED: Pro within 150m geofence
    ARRIVED --> IN_PROGRESS: Start OTP verified

    IN_PROGRESS --> COMPLETED: Completion OTP verified
    COMPLETED --> RATED: Customer submits rating/tip

    CONFIRMED --> CANCELLED: Customer cancels before cutoff
    ASSIGNED --> CANCELLED: Customer cancels (fee check)
```

### Critical Edge Cases & How the System Handles Them

1. **Double-Booking & Concurrent Dispatch Race Conditions:**
   * **Protection:** Use an **Idempotency Key** (`booking_request_id`) on checkout + **Upstash Redis distributed lock** (`lock:pro:{pro_id}:slot`) + PostgreSQL `SELECT ... FOR UPDATE SKIP LOCKED` when assigning a Pro so two customers can never lock the same Pro simultaneously.
2. **Instant Matching & Auto-Reassignment:**
   * **Scoring Formula:** Query Pros in the active PostGIS zone within radius `R` (e.g., 3 km) via Redis `GEOSEARCH` -> rank by `Distance (40%) + Idle Time (20%) + Rating (20%) + Preferred-Pro Match (20%)`.
   * **Fallback:** Offer sent via high-priority FCM push for **30 seconds**. If declined/ignored, automatically cascade to the next candidate. If Pro doesn't move toward customer within 5 minutes of accepting, Ops dashboard raises an alert and triggers silent reassignment.
3. **Payment Webhook Delays, Drop-offs & Double Charges:**
   * **Protection:** Always verify Razorpay/Cashfree HMAC signatures server-side. Store an append-only `payment_events` ledger keyed by gateway `event_id` so duplicate webhooks are strictly idempotent. Reconcile stuck `PAYMENT_PENDING` orders via a scheduled cron check against the gateway Status API.
4. **Mid-Job Overtime or Task Add-on:**
   * Customer or Pro can request a `+30 min` extension inside the active job screen; system checks Pro's next slot for conflicts in Postgres before confirming and generating an incremental UPI collect link.
5. **Poor Network / Basement Signal Loss (Partner App):**
   * Partner app persists state transitions (`ARRIVED`, `CHECKLIST_DONE`, `START_OTP`) in local SQLite/MMKV with client timestamps and automatically syncs via idempotent API endpoints once connectivity returns.
6. **Safety, Privacy & Fraud Prevention:**
   * **Number Masking:** Customer and Pro never see each other's raw phone numbers initially (use in-app chat + optional masked bridge call later).
   * **GPS Spoofing Guard:** Verify Pro mock-location flags on Android + require physical **4-digit Start & Completion OTP** from the customer's device to unlock payout credit.
   * **KYC Security:** Aadhaar/Police docs are stored in private Cloudflare R2 buckets accessible only via short-lived signed URLs for verified Admin roles.

### Core Database Schema (Neon Postgres + PostGIS)

* `users` (`id`, `phone`, `role` [customer/partner/admin], `preferred_lang` [ta/en], `status`, `created_at`)
* `addresses` (`id`, `user_id`, `label`, `full_address`, `landmark`, `location` `GEOGRAPHY(Point, 4326)`, `voice_note_url`)
* `zones` (`id`, `city`, `name`, `polygon` `GEOGRAPHY(Polygon, 4326)`, `is_instant_enabled`, `surge_multiplier`)
* `hubs` (`id`, `zone_id`, `name`, `location` `GEOGRAPHY(Point, 4326)`)
* `partner_profiles` (`user_id`, `hub_id`, `kyc_status`, `skills_json`, `gender`, `rating_avg`, `is_online`, `current_location` `GEOGRAPHY(Point, 4326)`)
* `services` (`id`, `slug`, `name_en`, `name_ta`, `category`, `base_price_paise`, `est_duration_min`, `is_active`)
* `bookings` (`id`, `customer_id`, `partner_id`, `zone_id`, `address_id`, `mode` [instant/scheduled/recurring], `status`, `scheduled_start`, `start_otp_hash`, `end_otp_hash`, `total_paise`, `idempotency_key`)
* `booking_items` (`id`, `booking_id`, `service_id`, `qty`, `unit_price_paise`)
* `subscriptions` (`id`, `customer_id`, `preferred_partner_id`, `rrule`, `address_id`, `status`)
* `payments_ledger` (`id`, `booking_id`, `gateway_order_id`, `gateway_payment_id`, `amount_paise`, `type` [charge/refund/payout], `status`, `created_at`)

---

## 4. ₹0/Month Initial Tech Stack (Commercial-Safe & Future-Proof)

> **Why this specific stack?** Many "free tier" guides recommend traps that either **ban commercial apps** (Vercel Hobby ToS prohibits commercial products), **pause your database** (Supabase Free pauses after 7 days of no DB queries), or **charge ₹3.50–₹4+ per OTP** in India (Firebase Phone Auth). Every layer below is **100% legal for commercial launch at ₹0/month** and has a clean upgrade path.

| Layer | Selected Technology | Why It Wins | Free Tier Limits (Verified) | Scale-Up Path (Zero Rewrite) |
| :--- | :--- | :--- | :--- | :--- |
| **Mobile Apps (iOS & Android)** | **React Native + Expo** (Expo Router + NativeWind) | Single TypeScript codebase for Customer & Partner apps; shares types/pricing logic with backend | Open-source ₹0; **Expo Build/Update Free:** 15 Android + 15 iOS builds/mo, 1,000 MAU OTA updates, unlimited local builds *(Note: Apple $99/yr & Play Store $25 one-time fees apply only on public store release)* | Expo Production plan ($19–$99/mo) or self-hosted GitHub Actions builds |
| **Admin Web Dashboard** | **Next.js (App Router) + Tailwind + shadcn/ui** | Fast, responsive ops portal with live map & tables | **Cloudflare Pages Free:** **Commercial use allowed**, unlimited static bandwidth, auto Git deploys | Seamlessly stays on Cloudflare Pages / Workers Paid ($5/mo) |
| **Backend API & Cron** | **Hono (TypeScript) on Cloudflare Workers** | Ultra-low latency edge API (Chennai/Mumbai PoPs), zero cold starts, 100% portable standard JS/TS | **100,000 requests/day**, 10ms CPU/req, 5 cron triggers free, commercial use allowed | Cloudflare Workers Paid ($5/mo for 10M reqs) or deploy Hono unchanged on Node/Fly.io/AWS |
| **Primary Database + Geo** | **Neon Postgres + PostGIS + Drizzle ORM** | Full SQL + PostGIS spatial queries (`ST_Contains`, `ST_DWithin`); **never pauses** on free tier | **1 GB storage**, **100 CU-hours/mo**, scales to zero after 5m idle, 10 branches, PostGIS included | Neon Launch/Scale (~$19/mo) or `pg_dump` to AWS RDS / self-hosted Postgres |
| **Geo Index, Locks & Cache** | **Upstash Redis** | Sub-millisecond `GEOADD`/`GEOSEARCH` for live Pro locations, distributed dispatch locks, rate limiting | **500,000 commands/mo**, 256 MB storage, 10 GB bandwidth | Upstash Pay-as-you-go ($0.20 per 100k commands) |
| **File & KYC Storage** | **Cloudflare R2** | S3-compatible storage for Aadhaar KYC docs, profile photos, before/after photos, voice notes | **10 GB storage/mo**, 1M writes, 10M reads, **₹0 egress fees** | $0.015/GB/mo beyond 10 GB (zero bandwidth shock) |
| **Maps, Geocoding & Routing** | **MapLibre GL + Protomaps (PMTiles) + Photon/OSRM** | Avoids Google Maps API bill shock ($200 credit drops quickly with autocomplete + distance matrix) | Self-hosted India OSM tiles on R2 (₹0) or Stadia/Geoapify free tiers; **public OSM demo servers are dev-only**, so host India extract on R2/Oracle Free VM | Self-host Photon + OSRM on ₹0 Oracle Cloud Always Free ARM VM or ₹500/mo Indian VPS |
| **Push Notifications** | **Expo Push Service + FCM (Android) / APNs (iOS)** | Reliable background job alerts & live status notifications | **₹0 unlimited** via FCM; Expo Push wrapper **₹0** up to 600 notifications/sec | No cost at scale |
| **OTP & Auth** | **WhatsApp Business Cloud API / MSG91 (SMS fallback)** + **Google/Passkey** | **Avoids Firebase Phone Auth (~₹3.50–₹4/OTP in India)**. Local SMS is ~₹0.18–₹0.25/SMS with DLT; WhatsApp Auth is cheaper & higher delivery | Meta WhatsApp Cloud API has ₹0 platform fee (pay only per conversation/auth message); use Email/Google OAuth during beta for ₹0 | Prepay ₹1,000 MSG91/WhatsApp credits only at public launch |
| **Payments (India)** | **Razorpay or Cashfree** | Native UPI Intent (GPay/PhonePe), split payouts/RazorpayX for Pros, webhooks | **₹0 setup fee, ₹0 AMC**; standard ~1.95%–2.0% + GST (new-merchant zero-fee promos often available) | Negotiate lower UPI/MDR rates at volume |

---

## 5. Monorepo Architecture (Clean Modularity for Future Features)

```text
home-clean/
├── apps/
│   ├── customer-mobile/   # Expo React Native (Customer iOS & Android)
│   ├── partner-mobile/    # Expo React Native (Partner/Pro iOS & Android)
│   ├── admin-web/         # Next.js Ops & Admin Dashboard
│   └── api/               # Hono TypeScript REST + Cron Workers
├── packages/
│   ├── db/                # Drizzle ORM schema, PostGIS helpers, migrations
│   ├── shared/            # Zod schemas, pricing engine, booking state machine, i18n (ta/en)
│   └── ui/                # Shared design tokens & reusable UI primitives
└── package.json           # pnpm + Turborepo workspace config
```

* **Why a Monorepo?** When you add a new service (e.g., *Appliance Repair*, *Monthly Maid Placement*, or *Subscription Wallet*) in the future, you define the Zod schema, pricing rules, and Tamil/English copy **once** in `packages/shared`, and it immediately works across API, Customer App, Partner App, and Admin Dashboard.

---

## 6. Phased Development Roadmap

### Phase 1: Foundation & Core Booking MVP (Weeks 1–3)
* Initialize `pnpm` + Turborepo monorepo (`api`, `db`, `shared`, `admin-web`, `customer-mobile`, `partner-mobile`).
* Set up Neon Postgres + PostGIS schema, Drizzle migrations, and Cloudflare Workers Hono API with JWT + RBAC auth.
* Build Admin Web Dashboard basics: Zone polygon setup, Service Catalog (Tamil + English), Partner onboarding & KYC approval.
* Build clean 3-tap **Customer App** (Scheduled booking first) + **Partner App** (View assigned jobs, Start/End OTP, Tamil/English toggle).

### Phase 2: Instant Dispatch, Live Tracking & Payments (Weeks 4–6)
* Integrate **Upstash Redis** `GEOSEARCH` + distributed locking + 30-second Partner job-offer ring & auto-reassignment engine.
* Add **MapLibre** live map & ETA tracking + **Expo Push / FCM** high-priority alerts.
* Integrate **Razorpay / Cashfree** UPI Intent checkout + idempotent webhook ledger + automated Pro payout calculation.
* Add **Cloudflare R2** signed uploads for KYC docs, before/after photos, and customer Tamil voice notes.

### Phase 3: Retention, Subscriptions & Tamil Nadu Launch Prep (Weeks 7–8)
* Launch **Recurring Plans** (Daily / Alternate-day / Weekly packs) + **Preferred Partner** favorite & rebook flow.
* Add in-app chat + SOS safety button + SLA breach alerts on Admin Dashboard.
* Load-test matching & webhook idempotency; run closed beta in **1 dense neighborhood cluster** (e.g., 1 Chennai or Coimbatore zone) with 10–15 trained Pros before city-wide rollout.

### Phase 4: Growth & Scale Expansion (Post-Launch)
* Multi-city rollout across Tamil Nadu (Chennai -> Coimbatore -> Madurai -> Trichy).
* Add **Deep Cleaning Packages** (high-margin) and **Broomees-style Monthly Maid/Cook Placements**.
* Upgrade individual bottlenecks seamlessly (e.g., Workers Paid $5/mo, Neon Launch $19/mo, self-hosted OSRM/Photon for sub-50ms routing) **with zero code rewrite**.
