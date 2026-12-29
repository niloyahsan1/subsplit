# SubSplit — Shared Subscription & Renewal Tracker

A minimalist, zero-backend, dark-mode-first single-page web app (PWA-ready) for tracking **shared subscriptions** (YouTube Premium Family, ChatGPT Go, Gemini AI Pro, Spotify, Netflix, domains/hosting, and more) with staggered monthly or yearly billing dates.

Built for zero friction: no accounts, no servers, no databases. Everything persists locally in your browser's `localStorage` with one-click JSON backup and restore.

---

## Features

- **Dashboard Overview & Sticky Upcoming Renewals**
  - Top KPI strip: **Total Monthly Burn** (split into *Mine* vs. *Others*), **Pending This Cycle**, and **Next Renewal**.
  - **Upcoming Renewals** panel sorted by days left with color-coded status pills:
    - **Green** = Paid / Settled
    - **Amber** = Due within 5 days
    - **Red** = Overdue / Unpaid
- **Smart BDT / USD & Fee Math**
  - Toggle each subscription between **BDT (`৳`)** and **USD (`$`)** with an inline editable global exchange rate in the header.
  - **Equal** or **Custom per-person** splits (with a *Distribute Evenly* helper).
  - Built-in mobile banking fee presets: **bKash (`1.85%`)**, **bKash Priyo / App (`1.395%`)**, **Nagad App (`1.299%`)**, or **Custom %**, plus optional **`+৳5` send-money fee**.
  - Clean rounding to the nearest `৳1`, `৳5`, or `৳10`.
- **Member Checklist & Edge Cases**
  - One-tap **Paid / Unpaid** toggle with payment method tag (`bKash`, `Nagad`, `Cash`, `Bank`, `Other`) and paid date.
  - **Me (Admin)** slot is auto-marked paid, excluded from fees, and excluded from pending-to-collect totals.
  - **Pause / Resume** any member for the current cycle without deleting them.
  - Progress bar per subscription (*e.g., 2 of 4 paid • ৳1,220 collected / ৳2,460 total*).
- **One-Tap Reminders (WhatsApp / Messenger)**
  - **Individual Nudge:** Opens `https://wa.me/{phone}?text=...` (auto-normalizes Bangladeshi `01XXXXXXXXX` numbers to `8801XXXXXXXXX`) or copies a polite message to clipboard.
  - **Group Broadcast:** Generates a clean status summary listing Paid (`✅`), Pending (`⏳`), and Paused (`⏸️`) members with your saved payment details.
  - Editable templates for **Friendly**, **Short**, and **Formal** tones in Settings.
- **Cycle Rollover, History & Calendar Alerts**
  - **Next Cycle** archives the completed cycle (freezing that cycle's USD→BDT rate and member amounts), advances the billing date cleanly across short months (`Jan 31 → Feb 28 → Mar 31` & leap years), and resets non-admin toggles to unpaid.
  - **Calendar `.ics` Export:** Downloads a recurring monthly/yearly RFC 5545 `.ics` reminder placed 2 days before the billing date.
- **Read-Only Share Links & Data Portability**
  - Generate a `#view=...` URL hash snapshot to share a subscription's payment status with friends—**phone numbers are never included**.
  - One-click **Export / Import JSON Backup** in Settings.
  - **Dark / Light mode** toggle (dark-mode-first with no flash of white on load).
- **Pre-Seeded Sample Data**
  - Starts with 3 realistic sample subscriptions (**ChatGPT Go**, **YouTube Premium Family**, and **Gemini AI Pro**)—all editable or deletable.

---

## Tech Stack

- **React 19** + **TypeScript 5**
- **Vite 6**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Lucide React** icons
- **Vitest** unit tests

---

## Quick Start

```bash
git clone https://github.com/niloyahsan1/subsplit.git
cd subsplit
npm install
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

SubSplit has **no backend and no analytics**. All subscription records, member lists, settings, and history live strictly in your browser's `localStorage` (`subsplit_state_v1` and `subsplit_theme`). Clearing browser storage removes local data, so use **Settings → Export JSON Backup** periodically.

---

## Local Development Guide

Planning to modify SubSplit on another PC? See [DEVELOPMENT.md](./DEVELOPMENT.md) for full setup instructions, project architecture, engineering conventions, and customization recipes.
