# HSAK Routely

Collaborative travel itinerary planner. Repo: hsak-routely. UI display name: "Routely" (footer: "by HSAK").
Portfolio project: prioritise clean, readable, well-tested code. Everything must stay free and open source.

## Stack
Next.js (App Router) + TypeScript (strict) + Tailwind + shadcn/ui, Neon Postgres, Drizzle ORM,
Better Auth, Zod, dnd-kit, Leaflet + OpenStreetMap, Nominatim (geocoding), Open-Meteo (weather),
Vitest, Playwright. Hosted on Vercel Hobby.

## Commands
- `npm run dev`: start dev server
- `npm run build`: production build
- `npm run lint` / `npm run typecheck`
- `npm test`: Vitest unit tests
- `npx playwright test`: end-to-end tests
- `npx drizzle-kit generate` / `npx drizzle-kit migrate`: create and apply migrations

## Structure
- `src/app`: routes. `src/components`: UI. `src/db`: Drizzle schema and client.
- `src/lib`: auth, Zod validators, permission helpers. `src/server/actions`: server actions.

## Rules
- All DB access goes through Drizzle in `src/db`. No raw SQL strings with user input.
- Validate every server action and API input with Zod schemas from `src/lib/validators.ts`.
- Every action that reads or writes a trip MUST check permissions via `src/lib/permissions.ts`
  (owner / editor / viewer). Never trust IDs from the client.
- Public share pages use `shareToken` and are strictly read-only.
- Never expose secrets client-side. Only `NEXT_PUBLIC_*` vars may reach the browser.
- Use server components by default; add "use client" only when needed (drag-and-drop, map).
- Leaflet must be loaded client-side only (dynamic import, `ssr: false`).
- Nominatim: max 1 request/second, debounce input, cache results, send a valid User-Agent.
- Use only free, open-source services. Do not add paid APIs or SDKs.
- Prefer small, typed, pure functions in `src/lib` so they are easy to unit test.
- Reordering uses integer `position`; update positions in a single transaction.

## Conventions
- TypeScript strict, no `any`. Named exports except for Next.js pages/layouts.
- File names: kebab-case. Components: PascalCase.
- Conventional commits (`feat:`, `fix:`, `chore:`, `test:`, `docs:`).
- Add or update tests for any logic change (permissions, budget totals, reordering).
- Mobile-first layouts, support dark mode, include loading and empty states.

## Definition of done
Typecheck, lint and tests pass; no console errors; README updated if setup changed.

## Roadmap
1. Scaffold, deploy to Vercel   2. Auth + trips CRUD   3. Days/activities + drag-and-drop
4. Map + budget totals   5. Sharing + permissions   6. Tests, CI, README, seed demo trip
7. Extras: weather (Open-Meteo), .ics export, PWA/offline