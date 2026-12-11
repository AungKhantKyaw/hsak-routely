# Routely (HSAK Routely)

Collaborative travel itinerary planner: plan trips day by day with friends and
family. Days, activities, drag-and-drop ordering, a map of your stops, budget
totals per currency, and read-only share links.

**Live demo: [hsak-routely.vercel.app](https://hsak-routely.vercel.app/)**

Built with Next.js (App Router), TypeScript, Tailwind + shadcn/ui, Neon Postgres,
Drizzle ORM, Neon Auth (Better Auth under the hood), Zod, dnd-kit, and
Leaflet/OpenStreetMap. Everything is free and open source; hosted on Vercel Hobby.

## Try it

You can sign up with your own account, or use the shared demo account:

| | |
|---|---|
| URL | https://hsak-routely.vercel.app/ |
| Email | `demo@routely.app` |
| Password | `demo-trip-2026` |

The demo account comes with a public **"Summer in Kyoto (Demo)"** trip. It is a
shared account, so please don't store personal information in it. Its data may
be reset at any time.

![Trip view](docs/screenshots/trip.png)

![Trip view](docs/screenshots/trip2.png)

![Trip view](docs/screenshots/trip3.png)
## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a free [Neon](https://neon.tech) Postgres project with **Neon Auth**
   enabled, then copy `.env.example` to `.env.local` and fill in the values:

   ```bash
   cp .env.example .env.local
   # DATABASE_URL=postgresql://...        (Neon connection string)
   # NEON_AUTH_BASE_URL=https://...       (from the Neon Auth settings)
   # NEON_AUTH_COOKIE_SECRET=...          (openssl rand -base64 32)
   ```

   In the Neon console, open **Auth** settings and add `http://localhost:3000`
   to the trusted domains.

3. Create the tables:

   ```bash
   npx drizzle-kit migrate
   ```

4. (Optional) Seed the demo account and trip:

   ```bash
   npm run db:seed
   ```

5. Run the dev server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000), sign up, and create your
   first trip. Invite collaborators by email from the trip page (they need a
   Routely account first), or share the read-only link under
   **Sharing & settings**.

## Commands

- `npm run dev`: start the dev server
- `npm run build`: production build
- `npm run lint` / `npm run typecheck`
- `npm test`: Vitest unit tests (roles/permissions, budget totals, validators)
- `npx drizzle-kit generate` / `npx drizzle-kit migrate`: schema migrations
- `npm run db:seed`: create the demo account and "Summer in Kyoto (Demo)" trip (idempotent)

## Features

- Email/password auth via Neon Auth (Better Auth under the hood)
- Trips with owner/editor/viewer roles; every server action re-checks permissions
- Days and activities with drag-and-drop reordering (single-transaction updates)
- Bookings section for flights, hotels and confirmation codes (members-only — never on public share pages)
- Activity places are geocoded with Nominatim (max 1 req/s, cached) and shown on a
  Leaflet/OpenStreetMap map
- Budget totals per currency
- Public read-only share pages at `/s/<shareToken>` (regenerable link)
- Mobile-first, dark-mode aware, loading and empty states throughout

## Deployment (Vercel)

1. Push the repo to GitHub. CI (`.github/workflows/ci.yml`) runs typecheck, lint,
   tests, and a production build on every push and pull request.
2. Import the repo in [Vercel](https://vercel.com). Framework detection picks
   Next.js automatically; no build overrides needed. Use Node 22.x.
3. Add the same environment variables as `.env.local` (Settings → Environment
   Variables): `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`.
   Generate a new cookie secret for production with `openssl rand -base64 32`.
4. In the Neon console (**Auth** settings), add your Vercel URL
   (e.g. `https://hsak-routely.vercel.app`) to the trusted domains. Without
   this, sign-up and login fail with `INVALID_ORIGIN`.
5. Apply the database migrations to the production database (once, and after
   future schema changes):

   ```bash
   DATABASE_URL="<production connection string>" npx drizzle-kit migrate
   ```

6. (Optional) Seed the demo trip so the deployed app doesn't open empty:

   ```bash
   npm run db:seed   # uses .env.local; point DATABASE_URL at production first
   ```

   This creates the demo account and a public "Summer in Kyoto (Demo)" trip,
   and prints its read-only share link (`/s/<token>`).

Redeploy after changing environment variables; they only apply to new deployments.

## Project layout

- `src/app`: routes (home/dashboard, `/login`, `/sign-up`, `/trips/[id]`, `/s/[shareToken]`)
- `src/components`: UI components (shadcn/ui primitives in `src/components/ui`)
- `src/db`: Drizzle schema and client
- `src/lib`: auth, validators, permission helpers, pure helpers (roles, budget)
- `src/server/actions`: server actions (trips CRUD, members, days, activities)
- `scripts`: `seed-demo.ts` (demo account and trip; run with `npm run db:seed`)
