# HomeClean — Run Commands & Testing Guide

This guide explains how to run the **Backend API (connected to Neon Postgres)**, the **Admin Web Dashboard**, and both the **Customer Mobile App** and **Partner Mobile App** on your laptop.

---

## 🚀 Quick Overview: What to Run

For the entire system to talk to each other, you typically open separate terminal windows (PowerShell or Command Prompt) from the project root (`c:\Godivatech\Products\home-clean`).

| Service | Command | URL / Access |
| :--- | :--- | :--- |
| **1. Backend API (Neon)** | `pnpm --filter @home-clean/api dev:node` | `http://localhost:8787` |
| **2. Admin Web Dashboard** | `pnpm dev:admin` | `http://localhost:3000` |
| **3. Customer Mobile App** | `pnpm dev:customer` | Expo Dev Tools / Browser / Phone |
| **4. Partner Mobile App** | `pnpm dev:partner` | Expo Dev Tools / Browser / Phone |

---

## 📋 Step-by-Step Instructions

### Step 1: Start the Backend API (Required First)
The API connects to your live Neon Postgres database and serves catalog, booking, map, and auth endpoints.

Open **Terminal 1** and run:
```bash
cd c:\Godivatech\Products\home-clean
pnpm --filter @home-clean/api dev:node
```
- **Port:** `http://localhost:8787`
- **Health Check:** Open `http://localhost:8787/health` in your browser. You will see:
  ```json
  { "ok": true, "service": "home-clean-api", "storage": "neon-postgres" }
  ```

---

### Step 2: Start the Admin Web Dashboard
The Operations Command Center allows you to manage live bookings, approve Partner KYC, add new chores/services live, and toggle zones.

Open **Terminal 2** and run:
```bash
cd c:\Godivatech\Products\home-clean
pnpm dev:admin
```
- **Access in Browser:** Open `http://localhost:3000`
- You will see the **HomeClean Ops** dashboard connected to your Neon Postgres database.

---

### Step 3: Run the Customer Mobile App (Expo)
Allows you to book chores, view live Google Map tracking, chat with helpers, and test OTPs.

Open **Terminal 3** and run:
```bash
cd c:\Godivatech\Products\home-clean
pnpm dev:customer
```

#### How to preview the Customer App on your laptop:
1. **On your Physical Phone (Recommended & Easiest):**
   - Install **Expo Go** from Google Play Store (Android) or App Store (iOS).
   - Scan the QR code shown in your terminal with your phone camera or the Expo Go app.
   - *Ensure your phone and laptop are on the same Wi-Fi.*
2. **In Android Emulator or iOS Simulator (on your laptop):**
   - Press `a` in the terminal to launch on an open Android Studio Emulator.
   - Press `i` to launch on iOS Simulator (macOS only).
3. **In Web Browser:**
   - Press `w` in the terminal to open the web version in Chrome.

#### Testing Customer Credentials:
- **Phone Number:** `9840099999`
- **Dev OTP:** `123456`

---

### Step 4: Run the Partner Mobile App (Expo)
Allows pros to go online, accept/decline jobs, see Google Maps turn-by-turn directions, verify Start/Finish OTPs, and track earnings.

Open **Terminal 4** and run:
```bash
cd c:\Godivatech\Products\home-clean
pnpm dev:partner
```

#### Testing Partner Credentials:
- **Phone Number:** `9840011111` (or `9840022222`, `9840033333`)
- **Dev OTP:** `123456`

---

## 🛠️ Testing the End-to-End Flow on your Laptop

1. Open **Admin Dashboard** at `http://localhost:3000` (`Live (neon-postgres)` badge).
2. Open **Customer App**, sign in with `9840099999` and OTP `123456`.
3. Pick chores (e.g. *Sweeping & Mopping* + *Utensil Cleaning*) and tap **Book via UPI**.
4. Switch to **Admin Dashboard**: you will see the booking instantly appear on the **Live Dispatch Queue** assigned to `Lakshmi Devi`.
5. Open **Partner App**, sign in with `9840011111` and OTP `123456`.
6. Tap **Start Travel to Home** -> **I Have Arrived**.
7. Enter the 4-digit **Start OTP** shown on the Customer App's screen to begin the job!
8. Enter the 4-digit **Finish OTP** to complete the job and watch the payout update on the Partner's **Earnings** tab.

---

## 🧪 Verification & Typechecking Commands

To verify that the entire codebase is healthy:

```bash
# Typecheck all 6 workspace packages
pnpm typecheck

# Run automated unit and integration tests
pnpm test

# Build production bundle for Admin Web Dashboard
pnpm --filter @home-clean/admin-web build
```
