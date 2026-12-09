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

## Features

- Email/password auth (Better Auth on Drizzle/Postgres)
- Trips with owner/editor/viewer roles; every server action re-checks permissions
- Days & activities with drag-and-drop reordering (single-transaction updates)
- Activity places are geocoded with Nominatim (≤1 req/s, cached) and shown on a
  Leaflet/OpenStreetMap map
- Budget totals per currency
- Public read-only share pages at `/s/<shareToken>` (regenerable link)
- Mobile-first, dark-mode aware, loading and empty states throughout

## Project layout

- `src/app` — routes (home/dashboard, `/login`, `/sign-up`, `/trips/[id]`, `/s/[shareToken]`)
- `src/components` — UI components (shadcn/ui primitives in `src/components/ui`)
- `src/db` — Drizzle schema and client
- `src/lib` — auth, validators, permission helpers, pure helpers (roles, budget)
- `src/server/actions` — server actions (trips CRUD, members, days, activities)
