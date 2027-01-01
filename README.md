# SubSplit — Shared Subscription & Renewal Tracker

A minimalist, mobile-first, dark-mode-first single-page web app (PWA-ready) for tracking **shared subscriptions** (YouTube Premium Family, ChatGPT Go, Gemini AI Pro, Spotify, Netflix, domains/hosting, and more) with staggered monthly or yearly billing dates.

Powered by **Firebase Authentication (Email & Password)** and **Cloud Firestore** for real-time cross-device sync, with one-click JSON backup and restore retained as a portable safety net.

---

## Features

- **Clean Dashboard & Navbar**
  - Side-by-side **Pending This Cycle** and **Next Renewal** KPI cards on both mobile and desktop.
  - Responsive 3-column subscription grid ordered by upcoming renewal date.
  - Compact navbar with Dark/Light theme toggle, Settings, emerald **+ Add** button, and a profile avatar menu with **Sign out**.
- **Email & Password Auth with Real-Time Sync**
  - Built-in **Sign In**, **Create Account**, and **Forgot password?** reset flow via Firebase Authentication.
  - Real-time `onSnapshot` sync across devices under `users/{uid}/subscriptions` and `users/{uid}` settings.
  - Graceful loading skeletons, retryable network error banner, and async modal saves that preserve form input on failure.
- **Flexible BDT Splits**
  - Direct BDT (`৳`) pricing per subscription with monthly or yearly billing cycles.
  - **Equal** or **Custom per-person** splits (with a *Distribute Evenly* helper).
- **Member Checklist & Edge Cases**
  - One-tap **Paid / Unpaid** toggle with payment method tag (`bKash`, `Nagad`, `Cash`, `Bank`, `Other`) and paid date.
  - **Me (Admin)** slot is auto-marked paid and excluded from pending-to-collect totals.
  - **Pause / Resume** any member for the current cycle without deleting them.
  - Progress bar per subscription (*e.g., 2 of 4 paid • ৳1,220 collected / ৳2,440 total*).
- **One-Tap Reminders (WhatsApp / Messenger)**
  - **Individual Nudge:** Opens `https://wa.me/{phone}?text=...` (auto-normalizes Bangladeshi `01XXXXXXXXX` numbers to `8801XXXXXXXXX`) or copies a polite message to clipboard.
  - **Group Broadcast:** Generates a clean status summary listing Paid (`✅`), Pending (`⏳`), and Paused (`⏸️`) members with your saved payment details.
  - Editable templates for **Friendly**, **Short**, and **Formal** tones in Settings.
- **Cycle Rollover, History & Calendar Alerts**
  - **Next Cycle** archives the completed cycle, advances the billing date cleanly across short months (`Jan 31 → Feb 28 → Mar 31` & leap years), and resets non-admin toggles to unpaid.
  - **Calendar `.ics` Export:** Downloads a recurring monthly/yearly RFC 5545 `.ics` reminder placed 2 days before the billing date.
- **Read-Only Share Links & JSON Backup**
  - Generate a `#view=...` URL hash snapshot to share a subscription's payment status with friends—accessible without signing in, and **phone numbers are never included**.
  - One-click **Export / Import JSON Backup** in Settings, plus **Reset Sample Data** to load 3 starter plans (**ChatGPT Go**, **YouTube Premium Family**, and **Gemini AI Pro**).
  - **Dark / Light mode** toggle (dark-mode-first with no flash of white on load).

---

## Tech Stack

- **React 19** + **TypeScript 5**
- **Vite 6**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Firebase** (Authentication & Cloud Firestore, modular SDK)
- **Lucide React** icons
- **Vitest** unit tests

---

## Quick Start

```bash
git clone https://github.com/niloyahsan1/subsplit.git
cd subsplit
npm install
cp .env.example .env.local
```

### Firebase Setup

1. Create a Firebase project and register a Web app.
2. Fill in the environment variables in `.env.local` (see [.env.example](./.env.example)):
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_MEASUREMENT_ID` *(optional)*
3. In **Firebase Console → Authentication → Sign-in method**, enable **Email/Password**.
4. In **Firebase Console → Firestore Database → Rules**, restrict data to each signed-in user:

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

5. Start the dev server:

```bash
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Vite development server with HMR |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run the Vitest unit test suite |
| `npx tsc --noEmit` | Run strict TypeScript typechecking |

---

## Privacy & Storage

Each signed-in account's subscriptions, member lists, history, and settings are stored privately in **Cloud Firestore** under `users/{uid}` and `users/{uid}/subscriptions`. Stale legacy `localStorage` data (`subsplit_state_v1`) is cleared on sign-in so cloud data is always the single source of truth; only the theme preference (`subsplit_theme`) stays in `localStorage` to prevent a flash on load.

You can download a portable offline copy anytime via **Settings → Export JSON Backup**.

---

## Local Development Guide

Planning to modify SubSplit on another PC? See [DEVELOPMENT.md](./DEVELOPMENT.md) for architecture notes, engineering conventions, and customization recipes.
