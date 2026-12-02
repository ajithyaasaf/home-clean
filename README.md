# HomeClean Platform (Tamil Nadu)

End-to-end monorepo for an on-demand home cleaning & house-help platform (iOS, Android, Admin Web Dashboard, and Edge API) designed with a **Daylight & Hygiene** UI system and **₹0/month commercial-safe initial infrastructure**.

## Monorepo Structure

```text
home-clean/
├── apps/
│   ├── api/               # Hono TypeScript REST + Cron API (Cloudflare Workers + Node dev)
│   ├── admin-web/         # Next.js Operations & Admin Dashboard (Cloudflare Pages)
│   ├── customer-mobile/   # Expo React Native Customer App (iOS & Android + Expo OTA)
│   └── partner-mobile/    # Expo React Native Partner App (iOS & Android + Expo OTA)
├── packages/
│   ├── db/                # Drizzle ORM Postgres + PostGIS schema & TN seed data
│   └── shared/            # Zod schemas, booking state machine, pricing engine, design tokens
└── docs/
    └── MASTER_PLAN.md     # Full competitive research, UX, system design & scaling roadmap
```

## Quick Start

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Copy environment template:**
   ```bash
   cp .env.example .env
   ```
   *By default, `OTP_PROVIDER=mock` accepts dev OTP `123456` with zero SMS setup.*

3. **Run tests & typecheck across all packages:**
   ```bash
   pnpm typecheck
   pnpm test
   ```

4. **Start local development servers:**
   - **API (Node local server on port 8787):** `pnpm --filter @home-clean/api dev:node`
   - **Admin Web Dashboard (port 3000):** `pnpm dev:admin`
   - **Customer Mobile App:** `pnpm dev:customer`
   - **Partner Mobile App:** `pnpm dev:partner`

## Over-The-Air (OTA) Mobile Updates

Both `customer-mobile` and `partner-mobile` are configured with `expo-updates`:
- Push instant JS/UI/pricing updates without store review:
  ```bash
  pnpm --filter @home-clean/customer-mobile ota:prod "Update chore cards"
  pnpm --filter @home-clean/partner-mobile ota:prod "Update partner checklist"
  ```
- Dynamic service catalog, pricing, and zone settings are also fetched live from `/v1/catalog/*`, so catalog changes made in `admin-web` apply immediately without even pushing an OTA update.
