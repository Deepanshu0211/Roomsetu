<p align="center">
  <img src="docs/brand/roomsetu-icon.png" width="112" alt="Roomsetu logo">
</p>

<h1 align="center">Roomsetu</h1>

<p align="center">
  <b>Find your room. Find your people.</b><br>
  A security-hardened, full-stack room & flatmate matching platform built for India — across Web and Mobile.
</p>

<p align="center">
  <a href="#quick-start"><img src="https://img.shields.io/badge/Next.js-16.0.7-111827?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16"></a>
  <a href="#quick-start"><img src="https://img.shields.io/badge/React-19-111827?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"></a>
  <a href="#mobile-app"><img src="https://img.shields.io/badge/Expo-58-111827?style=for-the-badge&logo=expo&logoColor=white" alt="Expo 58"></a>
  <a href="#security-architecture"><img src="https://img.shields.io/badge/Auth-OTP_%2B_HMAC-87C334?style=for-the-badge&labelColor=111827" alt="OTP and HMAC Auth"></a>
  <a href="#tests--verification"><img src="https://img.shields.io/badge/Tests-14%2F14_Passing-87C334?style=for-the-badge&labelColor=111827" alt="14 of 14 tests passing"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-111827?style=for-the-badge" alt="MIT license"></a>
</p>

<p align="center">
  <img src="docs/brand/roomsetu-preview.svg" width="900" alt="Roomsetu web room listings and mobile flatmate swipe card preview">
</p>

<p align="center">
  <a href="#why-roomsetu">Why Roomsetu</a> &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#vibe-matching-engine">Vibe Matching</a> &nbsp;·&nbsp;
  <a href="#security-architecture">Security</a> &nbsp;·&nbsp;
  <a href="#api-reference">API</a> &nbsp;·&nbsp;
  <a href="#quick-start">Quick Start</a> &nbsp;·&nbsp;
  <a href="#mobile-app">Mobile</a>
</p>

---

## Why Roomsetu?

Finding accommodation in India is rarely just about rent and square footage — it's about whether you actually want to live with the person on the other side of the wall. Students and young professionals juggle budget ranges, move-in dates, locality preferences, *and* day-to-day habits like sleep schedules, cleanliness, food preferences, and guest rules.

**Roomsetu** brings practical search filters and explainable lifestyle compatibility into one cross-platform app — backed by a shared TypeScript matching engine, server-verified validation, and hardened OTP/session authentication.

---

## Feature Showcase

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>India-Wide Room & PG Discovery</h3>
      <ul>
        <li>Search across all <b>Indian states & UTs</b>, cities, localities, and budget caps.</li>
        <li>Filter by property type: <b>Room</b>, <b>Flat</b>, <b>PG</b>, or <b>Hostel</b>.</li>
        <li>Inspect rent, deposit, furnishing, availability date, and roommate preferences.</li>
        <li>Publish public vacancies and flag suspicious listings for review.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>Explainable Vibe Matching</h3>
      <ul>
        <li>10 lifestyle questions covering sleep, food, kitchen rules, cleanliness, guests, smoking, drinking, work hours, social mood, and noise.</li>
        <li>Optional <b>dealbreaker toggles</b> enforced strictly on the server.</li>
        <li>Every card surfaces a <b>0–100% score</b>, up to <b>3 match reasons</b>, and the biggest <b>heads-up difference</b>.</li>
        <li>Swipe/save/pass deck with instant <b>undo</b> for both rooms and flatmates.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Cross-Platform Web & Mobile</h3>
      <ul>
        <li><b>Web app</b> built with Next.js 16 (App Router), React 19, Tailwind CSS 4, and Zustand.</li>
        <li><b>Mobile app</b> built with Expo 58, React Native 0.88, and Expo Router.</li>
        <li><b>Single source of truth</b>: locations, quiz schema, URL validators, and matching logic live in <code>shared/</code>.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>Security-First Foundation</h3>
      <ul>
        <li>CSPRNG 6-digit OTPs with 5-minute TTL, single-use consumption, hourly rate limits, and brute-force lockout.</li>
        <li>HMAC-SHA256 signed sessions via <code>HttpOnly</code> cookie or Bearer token — every data API route is auth-guarded.</li>
        <li>AES-GCM encrypted web persistence with masked phones; no message content written to mobile storage.</li>
      </ul>
    </td>
  </tr>
</table>

<p align="center">
  <img src="webapp/frontend/public/modern-flat-living-room.jpg" width="380" alt="Furnished living room from sample catalogue">
  <img src="webapp/frontend/public/flat-bedroom.jpg" width="380" alt="Shared flat bedroom from sample catalogue">
</p>
<p align="center"><sub>Sample listing imagery bundled in <code>webapp/frontend/public/</code>.</sub></p>

---

## Architecture

Both the web app and Expo mobile app talk to the same Next.js Route Handlers backed by a persistent SQLite database (`node:sqlite`), sharing pure TypeScript modules for matching, locations, quiz definitions, and URL security.

```mermaid
flowchart LR
    subgraph Clients["Clients"]
        Web["Web App<br/>(Next.js 16 · React 19 · Zustand)"]
        Mobile["Mobile App<br/>(Expo 58 · React Native 0.88)"]
    end

    subgraph Shared["shared/ (Single Source of Truth)"]
        Match["matching/<br/>score.ts · config.ts · types.ts"]
        India["india/<br/>locations.ts · quiz.ts · types.ts"]
        Sec["security/<br/>url.ts · security.test.mjs"]
    end

    subgraph Server["webapp/backend/ (Node.js Runtime)"]
        Auth["india/auth.ts<br/>CSPRNG OTP · Rate Limit · HMAC Sessions"]
        Routes["routes/<br/>/api/auth/* · /api/rooms/* · /api/matches · /api/roommates/*"]
        Val["india/roommate-validation.ts<br/>Zod Schemas + Server Bounds"]
        DB[("SQLite<br/>.roomsetu-data/rooms.sqlite")]
    end

    Web -->|"HttpOnly Cookie + CSP"| Routes
    Mobile -->|"HTTPS + Bearer Token"| Routes
    Routes --> Auth
    Routes --> Val
    Routes --> Match
    Routes --> DB
    Web -.-> Shared
    Mobile -.-> Shared
    Val -.-> India
    Val -.-> Sec
```

---

## Vibe Matching Engine

The standalone pure scoring module (`shared/matching/score.ts`) runs deterministically on the server so scores, budgets, and dealbreakers can never be forged by a client.

### 1. Hard Eligibility Gate (Server-Enforced)
Before any pair is scored, `validateMatchConstraints()` rejects:
- Hidden, self, or blocked profiles
- Incompatible roles (`host` / `roommate_finder` ↔ `seeker`, or `find_flat_together` ↔ `find_flat_together`)
- Mutual gender preference mismatches
- City or area mismatches (normalized)
- Non-overlapping or invalid budget intervals (`minRent < 0`, `minRent > maxRent`, `maxRent > 1,000,000`)
- Move-in date gaps beyond **`dateWindowDays` (30 days)**
- Any conflicting answer marked as a **dealbreaker** by either person

### 2. Weighted Similarity Scoring (`0–100%`)
Eligible pairs are scored across shared answers only (skipped questions never penalize a score; zero shared answers returns `null` rather than a misleading `0%`):

| Dimension | Weight | Scoring Method |
| --- | :---: | --- |
| Sleep schedule | **15** | Symmetric compatibility matrix |
| Cleanliness (1–5) | **15** | Linear ordinal distance |
| Social mood | **15** | Symmetric compatibility matrix |
| Food preference | **10** | Symmetric compatibility matrix |
| Guests | **10** | Symmetric compatibility matrix |
| Work / study hours | **10** | Symmetric compatibility matrix |
| Noise tolerance (1–5) | **10** | Linear ordinal distance |
| Smoking | **8** | Symmetric compatibility matrix |
| Drinking | **7** | Symmetric compatibility matrix |
| Non-veg cooking in kitchen | **Gate** | Dealbreaker-capable (no score weight) |

**Total weight: 100 points** · Configured in [shared/matching/config.ts](shared/matching/config.ts).  
Deep dive: [docs/03-matching.md](docs/03-matching.md).

---

## Security Architecture

Every layer of the application has been hardened for production readiness:

| Area | Protection Implemented | Key File |
| --- | --- | --- |
| **OTP Generation** | CSPRNG 6-digit codes (`crypto.randomInt`), HMAC-SHA256 hashed at rest, 5-minute TTL, constant-time compare (`timingSafeEqual`), single-use consumption. **Zero hardcoded OTP bypasses.** | `webapp/backend/india/auth.ts` |
| **Rate Limiting & Lockout** | Max **3 OTP sends/hour** per phone hash; max **3 invalid verify attempts** before a **5-minute cooldown** (doubling exponentially on repeated streaks) with HTTP `429` + `Retry-After`. | `webapp/backend/india/auth.ts` |
| **API Auth Guards** | Every `/api/rooms*`, `/api/matches`, and `/api/roommates*` handler enforces `requireAuth()` and returns **`401 Unauthorized`** without a valid signed session cookie or Bearer token. | `webapp/backend/routes/**` |
| **Session Lifecycle** | 24h default / 30d "Remember me" HMAC-SHA256 sessions with inactivity timeout, `POST /api/auth/refresh`, and a 5-minute pre-expiry warning banner (`SessionGuard`). | `webapp/frontend/components/session-guard.tsx` |
| **PII & Storage Hygiene** | Web persists auth state encrypted via Web Crypto **AES-GCM 256-bit** (key kept in `sessionStorage`, never next to ciphertext) with masked phones (`+91••••••3210`) + SHA-256 `phoneHash`. Mobile strips phone fields, **never persists chat messages**, and applies v2 schema versioning + TTL cleanup. | `webapp/frontend/lib/secure-storage.ts`, `mobile-app/src/lib/store.tsx` |
| **Transport Security** | Mobile enforces **`https://`** on `EXPO_PUBLIC_ROOMSETU_API_URL`; `http://` is restricted strictly to `__DEV__` loopback (`127.0.0.1`, `localhost`, `10.0.2.2`). iOS ATS keeps `NSAllowsArbitraryLoads: false`. | `mobile-app/src/lib/india-api.ts`, `mobile-app/app.json` |
| **HTTP Security Headers** | Strict CSP (`'unsafe-eval'` disabled in production), `HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`. | `webapp/frontend/next.config.mjs` |
| **Server Match Validation** | Budgets, integer bounds, dates, and dealbreaker flags are re-validated server-side on every match request; client-only filters are never trusted. | `shared/matching/score.ts`, `webapp/backend/routes/matches/route.ts` |
| **Image URL Validation** | Shared validator blocks `javascript:`, `data:`, `vbscript:`, `file:`, `blob:`, `about:`, `//` protocol-relative URLs, path traversal, and embedded credentials across web cards, mobile cards, and backend schemas. | `shared/security/url.ts` |
| **Resilience** | React & React Native Error Boundaries plus Next.js App Router `error.tsx` and `global-error.tsx` with clean retry flows and zero noisy production console logs. | `webapp/frontend/components/error-boundary.tsx`, `mobile-app/src/components/error-boundary.tsx` |

> **Demo mode note:** Outside production (`NODE_ENV !== 'production'`), `POST /api/auth/otp/send` returns the freshly generated `demoOtp` so you can sign in locally without an SMS gateway. It is **never** returned when `NODE_ENV === 'production'`.

---

## API Reference

All routes except `/api/auth/otp/send`, `/api/auth/otp/verify`, and `/api/auth/logout` require authentication via `HttpOnly` cookie (`roomsetu_session`) or `Authorization: Bearer <token>`.

### Authentication
| Method | Endpoint | Auth | Description |
| --- | --- | :---: | --- |
| `POST` | `/api/auth/otp/send` | Public | Validate phone, enforce rate limits, generate 6-digit OTP (5m TTL) |
| `POST` | `/api/auth/otp/verify` | Public | Verify OTP (single-use + lockout), issue signed session cookie & token |
| `GET` | `/api/auth/session` | Required | Inspect active session metadata & expiry timestamp |
| `POST` | `/api/auth/refresh` | Required | Rotate/extend an active session token |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |

### Rooms, Matching & Flatmates
| Method | Endpoint | Auth | Description |
| --- | --- | :---: | --- |
| `GET` | `/api/rooms` | Required | Search rooms by `state`, `city`, `area`, `type`, `maxRent`, and `offset` |
| `POST` | `/api/rooms` | Required | Validate & publish a new room/flat/PG/hostel listing |
| `GET` | `/api/rooms/[id]` | Required | Fetch details for a single listing |
| `POST` | `/api/rooms/[id]/flag` | Required | Flag a listing with a moderation reason |
| `POST` | `/api/matches` | Required | Server-validated budget/dealbreaker check + ranked vibe matches |
| `GET` | `/api/roommates` | Required | List flatmate profiles filtered by `state` and `city` |
| `POST` | `/api/roommates` | Required | Publish a public flatmate profile |
| `POST` | `/api/roommates/match` | Required | Server-validated ranking of compatible `find_flat_together` profiles |

---

## Quick Start

### Prerequisites
- **Node.js 24+** (uses built-in `node:sqlite` and native TypeScript test stripping)
- **npm** (or compatible package manager)

### 1. Start the Web App & API Server

```bash
npm ci
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.

On first request, the server automatically creates `.roomsetu-data/rooms.sqlite` and seeds fictional sample listings and flatmate profiles across India.

| Route | Purpose |
| --- | --- |
| `/login` | Dynamic OTP sign-in (with "Remember me" 30-day option & demo account quick-fill) |
| `/register` | Student or landlord onboarding with OTP verification |
| `/rooms` | Filterable nationwide browser for rooms, flats, PGs, and hostels |
| `/rooms/new` | Publish a new listing with optional household vibe & dealbreakers |
| `/match` | Step-by-step vibe quiz + swipeable ranked room deck |
| `/roommates` | Search, publish, and swipe compatible flatmate profiles |
| `/profile` | Manage profile & landlord listings |

---

## Mobile App

Keep the web/API server running in one terminal, then in a second terminal:

```bash
cd mobile-app
npm ci
npm start
```

| Command | Target |
| --- | --- |
| `npm run android` | Android emulator (defaults to `http://10.0.2.2:3000` in `__DEV__`) |
| `npm run ios` | iOS simulator (defaults to `http://127.0.0.1:3000` in `__DEV__`) |
| `npm run web` | Browser preview via Expo Web |
| `npm run lint` | Run ESLint with `eslint-config-expo` |

For production or remote servers, configure `mobile-app/.env` with an **HTTPS** endpoint:

```env
EXPO_PUBLIC_ROOMSETU_API_URL=https://api.your-domain.com
```

> Non-HTTPS URLs are rejected outside `__DEV__` loopback hosts.

---

## Environment Variables

| Variable | Where | Default | Purpose |
| --- | --- | --- | --- |
| `ROOMSETU_SESSION_SECRET` | Web/Backend | Ephemeral per-process CSPRNG key | HMAC-SHA256 signing secret (**required in production, ≥ 32 chars**) |
| `ROOMSETU_DATA_DIR` | Web/Backend | `<repo>/.roomsetu-data` | Custom directory for `rooms.sqlite` |
| `EXPO_PUBLIC_ROOMSETU_API_URL` | Mobile | Dev loopback / `https://roomsetu.app` | HTTPS API base URL for mobile client |

---

## Project Layout

```text
Roomsetu_Reimagined/
├── webapp/
│   ├── backend/
│   │   ├── india/
│   │   │   ├── auth.ts                  # CSPRNG OTP, rate limit, lockout, HMAC sessions
│   │   │   ├── server.ts                # SQLite DB, seeding, Zod schemas, CRUD helpers
│   │   │   └── roommate-validation.ts   # Shared Zod validation for flatmate routes
│   │   └── routes/                      # Canonical handlers for /api/auth, /rooms, /matches, /roommates
│   └── frontend/
│       ├── app/                         # Next.js 16 App Router pages, error.tsx, global-error.tsx
│       │   └── api/                     # Thin route adapters re-exporting webapp/backend/routes
│       ├── components/                  # UI, india/ screens, ErrorBoundary, SessionGuard
│       ├── lib/
│       │   ├── auth-store.ts            # Zustand auth store with encrypted storage & expiry
│       │   ├── secure-storage.ts        # Web Crypto AES-GCM wrapper & phone masking/hashing
│       │   ├── data.ts                  # Backward-compatible barrel export
│       │   └── data/                    # Modularized: types, users, cities, amenities, listings
│       ├── public/                      # Listing photos & app icons
│       └── next.config.mjs              # CSP + HSTS + security headers
├── mobile-app/
│   ├── src/
│   │   ├── app/                         # Expo Router screens (onboarding, tabs, india/, chat/)
│   │   ├── components/                  # Cards, navigation, UI primitives, ErrorBoundary
│   │   └── lib/                         # india-api.ts (HTTPS + Bearer), store.tsx (TTL, no msgs)
│   └── app.json                         # Expo config + iOS ATS loopback-only exceptions
├── shared/
│   ├── india/                           # Indian states, vibe quiz config, shared TS types
│   ├── matching/                        # Pure scoring engine, weights config & unit tests
│   └── security/                        # Safe image URL validator & security unit tests
├── supabase/
│   └── schema.sql                       # Planned PostgreSQL schema (not yet connected)
└── docs/                                # Product spec, mobile setup, matching & backend notes
```

---

## Tests & Verification

Run all checks from the repository root:

```bash
# Unit tests: matching algorithm (7) + auth, rate limits, URL & match validation (7)
node --test shared/matching/score.test.mjs shared/security/security.test.mjs

# Type-check web & backend
npx tsc --noEmit

# Type-check mobile app
npx tsc --noEmit -p mobile-app/tsconfig.json

# Production Next.js build
npm run build
```

| Suite | Result |
| --- | :---: |
| Matching engine (`shared/matching/score.test.mjs`) | **7 / 7 passed** |
| Security & validation (`shared/security/security.test.mjs`) | **7 / 7 passed** |
| Web & backend TypeScript (`tsc --noEmit`) | **0 errors** |
| Mobile TypeScript (`tsc --noEmit -p mobile-app/tsconfig.json`) | **0 errors** |
| Next.js production build (`npm run build`) | **Exit 0** |

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Web Frontend** | Next.js 16.0.7 (App Router, Turbopack), React 19.2, Tailwind CSS 4, Radix UI, Zustand, Zod, GSAP |
| **Mobile App** | Expo 58, React Native 0.88, Expo Router, AsyncStorage, TypeScript 6 |
| **Backend & Storage** | Next.js Route Handlers (Node.js), `node:sqlite`, `node:crypto`, Zod |
| **Shared Core** | Pure TypeScript matching engine, URL security sanitizer, India locations & quiz definitions |

---

## Preview Limitations & Roadmap

This repository is a feature-rich, security-hardened MVP backed by a single-node SQLite database. For a multi-region production launch:

- [ ] **External SMS gateway**: Wire MSG91 / Twilio / AWS SNS into `/api/auth/otp/send` (replacing dev-only `demoOtp`).
- [ ] **Distributed OTP & rate-limit store**: Move the in-memory `globalThis` Maps in `webapp/backend/india/auth.ts` to Redis / Upstash or Postgres.
- [ ] **PostgreSQL migration**: Connect the existing `supabase/schema.sql` schema for persistent multi-instance storage.
- [ ] **Realtime chat & mutual likes**: Replace local demo matches/messages with authenticated server-backed conversations and push notifications.
- [ ] **Moderation console**: Build an admin review queue for `/api/rooms/[id]/flag` reports and verification badges.
- [ ] **Strict build-time TS checks**: Remove `typescript.ignoreBuildErrors: true` in `webapp/frontend/next.config.mjs`.

---

## Documentation

- [Product specification](docs/01-product-spec.md)
- [Mobile setup guide](docs/02-mobile-setup.md)
- [Matching algorithm guide](docs/03-matching.md)
- [Project structure notes](docs/04-project-structure.md)
- [India preview backend guide](docs/05-india-backend.md)

---

## License

Released under the [MIT License](LICENSE). Third-party libraries and UI components retain their respective licenses.
