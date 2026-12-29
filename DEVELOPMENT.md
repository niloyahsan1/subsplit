# Development Guide — SubSplit

This guide explains how to clone, run, modify, test, and sync **SubSplit** locally on another PC.

---

## 1. Prerequisites

- **Node.js** `20+` (developed on Node `v23.6.1`, npm `10.9+`)
- **Git**
- **Recommended VS Code Extensions:**
  - *Tailwind CSS IntelliSense* (`bradlc.vscode-tailwindcss`)
  - *ESLint* / built-in TypeScript support
  - *Prettier* (optional; note the codebase uses single quotes and 2-space indentation)

---

## 2. Setup on Another PC

```bash
# 1. Clone the repository
git clone https://github.com/niloyahsan1/subsplit.git
cd subsplit

# 2. Install dependencies
npm install

# 3. Verify tests & build work on this machine
npm test
npx tsc --noEmit
npm run build

# 4. Start the dev server
npm run dev
```

> **Note:** No `.env` file or API keys are required—SubSplit is 100% client-side.

### Syncing Work Between PCs

```bash
# Before starting work on a PC
git pull origin main

# After finishing changes & verifying tests/build
git status
git add .
git commit -m "feat: describe your change"
git push origin main
```

---

## 3. Repository Structure

```text
subsplit/
├── index.html                        # App shell, fonts, PWA links, no-flash dark-mode script
├── package.json                      # Scripts & dependencies
├── tsconfig.json                     # Strict TypeScript configuration
├── vite.config.ts                    # Vite + React + Tailwind v4 plugin config
├── public/
│   ├── icon.svg                      # App icon / favicon
│   └── manifest.webmanifest          # PWA manifest
└── src/
    ├── main.tsx                      # React root mount
    ├── index.css                     # Tailwind v4 entry + @custom-variant dark + utilities
    ├── types.ts                      # All TypeScript interfaces & union types
    ├── App.tsx                       # State management, layout grid, modals, hash routing
    ├── components/
    │   ├── Header.tsx                # Sticky header, inline USD rate editor, theme toggle
    │   ├── DashboardSummary.tsx      # DashboardKpis & UpcomingRenewalsPanel (sticky sidebar)
    │   ├── SubscriptionCard.tsx      # Card UI: progress bar, member toggles, nudges, actions
    │   ├── SubscriptionModal.tsx     # Add/Edit subscription modal with live math preview
    │   ├── SettingsModal.tsx         # Rate, payment info, reminder templates, JSON backup
    │   ├── BroadcastModal.tsx        # Group WhatsApp/Messenger summary preview modal
    │   ├── HistoryView.tsx           # History tab grid (HistoryView) & HistoryModal
    │   ├── ReadOnlyShareView.tsx     # Read-only view rendered when URL has #view=...
    │   ├── IconBadge.tsx             # Subscription icon & accent color registry
    │   ├── ConfirmDialog.tsx         # Reusable confirmation modal
    │   └── Toast.tsx                 # Bottom toast notification banner
    └── utils/
        ├── dates.ts                  # Local-calendar date helpers & rollover clamping
        ├── math.ts                   # Currency conversion, fees, rounding, dashboard stats
        ├── reminders.ts              # Phone normalization, templates, WhatsApp URLs
        ├── ics.ts                    # RFC 5545 recurring .ics calendar reminder generator
        ├── shareLink.ts              # UTF-8 safe Base64URL #view= encoder/decoder
        ├── storage.ts                # localStorage persistence, seed data, JSON import/export
        └── __tests__/
            └── core.test.ts          # Vitest unit tests for all core utilities
```

---

## 4. Key Conventions & Gotchas

1. **Tailwind CSS v4 Manual Dark Mode**
   - `src/index.css` defines `@custom-variant dark (&:where(.dark, .dark *));`.
   - Do **not** remove this line—without it, Tailwind v4 falls back to OS `prefers-color-scheme` and breaks the manual Light/Dark toggle button.
   - `index.html` runs a tiny inline script before paint reading `localStorage.getItem('subsplit_theme')` (defaulting to `'dark'`).

2. **No `xs:` Breakpoint in Tailwind v4**
   - Standard breakpoints are `sm`, `md`, `lg`, `xl`, `2xl`. Do not use `xs:` classes unless you explicitly define `--breakpoint-xs` in `@theme`.

3. **Local Calendar Dates Only (`src/utils/dates.ts`)**
   - Always use `parseIsoDate("YYYY-MM-DD")` and `toIsoDate(date)` instead of `new Date("YYYY-MM-DD")` (which parses as UTC and can shift dates by ±1 day depending on timezone).
   - `advanceBillingDate(currentIso, billingDay, cycle)` keeps the original `billingDay` so `Jan 31 → Feb 28 → Mar 31` snaps back accurately.

4. **Pricing, Fee & Archive Integrity (`src/utils/math.ts` & `src/utils/storage.ts`)**
   - Changing the global USD→BDT rate updates all active USD subscriptions instantaneously.
   - Archived cycles (`CycleArchive`) store frozen `totalBdt`, `collectedBdt`, `usdRateUsed`, and per-member `amountBdt` snapshots so later exchange-rate changes never rewrite past history.
   - **Admin slots** (`isAdmin: true`) are auto-marked paid, charged no cash-out fee, and excluded from `pendingToCollectBdt`.
   - **Paused members** (`isPaused: true`) are excluded from equal splits and pending totals.

5. **Share Links Strip Sensitive Fields (`src/utils/shareLink.ts`)**
   - Always use `TextEncoder`/`TextDecoder` for Base64URL encoding so Unicode symbols like `৳` and emojis round-trip safely.
   - Keep `ShareSnapshot` strictly free of member phone numbers.

6. **Layout Architecture (`src/App.tsx`)**
   - Desktop uses a wide `max-w-[1440px]` container with a 12-column workspace:
     - `xl:col-span-9`: Tabs, filters, and a 2-column subscription/history grid (`md:grid-cols-2`).
     - `xl:col-span-3`: Sticky `UpcomingRenewalsPanel` sidebar (`xl:sticky xl:top-[72px]`).
   - On narrower screens (`< xl`), the renewals panel adapts into a compact multi-column strip above the cards.

---

## 5. Common Customization Recipes

- **Add a new mobile banking fee preset:**
  1. Add the union key to `FeePreset` in `src/types.ts`.
  2. Register its metadata in `FEE_PRESETS` and `FEE_PRESET_LIST` inside `src/utils/math.ts`.
  3. Update `getFeeShortLabel` / `getFeeNoteText` in `src/utils/math.ts` if it needs custom wording.
  4. Add a unit test in `src/utils/__tests__/core.test.ts`.
- **Add a new subscription icon or accent color:**
  - Update `SubscriptionIcon` or `AccentColor` in `src/types.ts`.
  - Add the icon component and label in `src/components/IconBadge.tsx`.
- **Change default sample subscriptions (first load):**
  - Edit `createSeedState()` in `src/utils/storage.ts`.
  - To see updated seed data in your browser, either clear `subsplit_state_v1` in DevTools → Application → Local Storage or click **Settings → Reset Sample Data**.
- **Add a new reminder template placeholder (e.g., `{notes}`):**
  - Replace the token in `buildIndividualReminder()` in `src/utils/reminders.ts`.
  - Add its preview replacement and hint text in `src/components/SettingsModal.tsx`.

---

## 6. Verification Checklist

Run these before pushing changes:

```bash
npm test
npx tsc --noEmit
npm run build
```

On Windows PowerShell 5.1 (without `&&`):

```powershell
npm test; if ($LASTEXITCODE -eq 0) { npx tsc --noEmit }; if ($LASTEXITCODE -eq 0) { npm run build }
```

To test the production bundle locally:

```bash
npm run preview
```

---

## 7. Deploying as a Static Site

Since SubSplit builds to static assets in `dist/`, it deploys with zero backend configuration on:

- **Vercel:** Build command `npm run build`, Output directory `dist`
- **Netlify:** Build command `npm run build`, Publish directory `dist`
- **Cloudflare Pages:** Build command `npm run build`, Build output directory `dist`
