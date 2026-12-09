# Routely (HSAK Routely)

Collaborative travel itinerary planner — plan trips day by day with friends and
family: days, activities, drag-and-drop ordering, a map of your stops, budget
totals per currency, and read-only share links.

Built with Next.js (App Router), TypeScript, Tailwind + shadcn/ui, Neon Postgres,
Drizzle ORM, Better Auth, Zod, dnd-kit, and Leaflet/OpenStreetMap. Everything is
free and open source; hosted on Vercel Hobby.

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a free [Neon](https://neon.tech) Postgres database, then copy
   `.env.example` to `.env.local` and fill in the values:

   ```bash
   cp .env.example .env.local
   # DATABASE_URL=postgresql://... (Neon connection string)
   # BETTER_AUTH_SECRET=... (openssl rand -base64 32)
   # BETTER_AUTH_URL=http://localhost:3000
   ```

3. Create the tables:

   ```bash
   npx drizzle-kit migrate
   ```

4. Run the dev server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000), sign up, and create your
   first trip. Invite collaborators by email from the trip page (they need a
   Routely account first), or share the read-only link under
   **Sharing & settings**.

## Commands

- `npm run dev` — start the dev server
- `npm run build` — production build
- `npm run lint` / `npm run typecheck`
- `npm test` — Vitest unit tests (roles/permissions, budget totals, validators)
- `npx drizzle-kit generate` / `npx drizzle-kit migrate` — schema migrations
- `npm run db:seed` — create the demo account + "Summer in Kyoto (Demo)" trip (idempotent)

## Features

- Email/password auth via Neon Managed Auth (Better Auth under the hood)
- Trips with owner/editor/viewer roles; every server action re-checks permissions
- Days & activities with drag-and-drop reordering (single-transaction updates)
- Activity places are geocoded with Nominatim (≤1 req/s, cached) and shown on a
  Leaflet/OpenStreetMap map
- Budget totals per currency
- Public read-only share pages at `/s/<shareToken>` (regenerable link)
- Mobile-first, dark-mode aware, loading and empty states throughout

## Deployment (Vercel)

1. Push the repo to GitHub. CI (`.github/workflows/ci.yml`) runs typecheck, lint,
   tests, and a production build on every push/PR.
2. Import the repo in [Vercel](https://vercel.com) — framework detection picks
   Next.js automatically; no build overrides needed.
3. Add the same environment variables as `.env.local` (Settings → Environment
   Variables): `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`.
   Generate the cookie secret with `openssl rand -base64 32`.
4. Apply the database migrations to the production database (once, and after
   future schema changes):

   ```bash
   DATABASE_URL="<production connection string>" npx drizzle-kit migrate
   ```

5. (Optional) Seed the demo trip so the deployed app doesn't open empty:

   ```bash
   npm run db:seed   # uses .env.local — point DATABASE_URL at production first
   ```

   This creates a demo account and a public "Summer in Kyoto (Demo)" trip,
   and prints its read-only share link (`/s/<token>`).

## Project layout

- `src/app` — routes (home/dashboard, `/login`, `/sign-up`, `/trips/[id]`, `/s/[shareToken]`)
- `src/components` — UI components (shadcn/ui primitives in `src/components/ui`)
- `src/db` — Drizzle schema and client
- `src/lib` — auth, validators, permission helpers, pure helpers (roles, budget)
- `src/server/actions` — server actions (trips CRUD, members, days, activities)
- `scripts` — `seed-demo.ts` (demo account + trip; run with `npm run db:seed`)
