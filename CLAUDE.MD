# HSAK Routely

Collaborative travel itinerary planner. Repo: hsak-routely. UI display name: "Routely".
Portfolio project: prioritise clean, readable, well-tested code. Everything must stay free and open source.
- Use only free, open-source services. Exception: the trip chat feature may call a free-tier
  LLM API (Google Gemini) server-side. Never add paid tiers or a billing account.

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
- `src/mcp`: MCP server (stdio). Thin tool handlers only. Logic lives in `src/lib` and `src/server/queries`.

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

## MCP server
Read-only MCP server exposing trip data to LLM clients. Built with `@modelcontextprotocol/sdk` + Zod.
- Entry: `src/mcp/server.ts`. Run with `npm run mcp` (tsx). Test with `npx @modelcontextprotocol/inspector`.
- Tools (all read-only, access via `shareToken` so no write path exists):
  - `get_trip(shareToken)`: trip summary, days and activities
  - `list_activities(shareToken, day?)`: activities, optionally filtered by day
  - `get_budget_summary(shareToken)`: totals per day and per category
- Tool handlers stay thin: validate with Zod, call a typed function, return JSON text.
- Reuse existing pure functions (e.g. budget totals) from `src/lib`. Do not duplicate logic.
- All DB access through Drizzle in `src/db`. No raw SQL.
- Errors must be recoverable for the model (e.g. "Trip not found: check the share token"), never stack traces.
- Tool descriptions and Zod `.describe()` text are part of the product. Keep them precise.
- Tests: Vitest for query functions and validation, plus one integration test using the SDK client against the server.
- Never log or return secrets, user emails, or owner IDs.

## Trip chat
Chat panel on the trip page. Server route `src/app/api/chat/route.ts` uses the Vercel AI SDK
with Gemini (`GOOGLE_GENERATIVE_AI_API_KEY`, `GEMINI_MODEL` env vars, server-side only).
- Tools are defined once in `src/server/tools/trip-tools.ts` (name, description, Zod schema, execute)
  and shared by the MCP server and the chat route. No duplicated logic.
- The trip is bound server-side: the route resolves the trip from the page's share token (or a
  permission-checked trip ID). Tools never accept a trip identifier from the model.
- Read-only tools only. Trip text (names, descriptions) is untrusted data, never instructions.
- Limits: max message length, max tool steps, max output tokens, per-IP rate limit.
- On 429 or provider errors, show a friendly "chat is busy, try again shortly" message.
- Tests use a mocked model. Never call the real API in tests or CI.

## Conventions
- TypeScript strict, no `any`. Named exports except for Next.js pages/layouts.
- File names: kebab-case. Components: PascalCase.
- Conventional commits (`feat:`, `fix:`, `chore:`, `test:`, `docs:`).
- Add or update tests for any logic change (permissions, budget totals, reordering).
- Mobile-first layouts, support dark mode, include loading and empty states.
- MCP tool names: snake_case. Inputs validated with Zod. Outputs are plain JSON.

## Definition of done
Typecheck, lint and tests pass; no console errors; README updated if setup changed.

## Roadmap
1. Scaffold, deploy to Vercel   2. Auth + trips CRUD   3. Days/activities + drag-and-drop
4. Map + budget totals   5. Sharing + permissions   6. Tests, CI, README, seed demo trip
7. Extras: weather (Open-Meteo), .ics export, PWA/offline
8. MCP server (portfolio showcase): read-only tools over trip data, with tests