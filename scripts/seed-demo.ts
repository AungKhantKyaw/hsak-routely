/**
 * Seed a demo account + trip so the deployed app never opens on an empty screen.
 *
 * Usage:  npm run db:seed   (reads DATABASE_URL / NEON_AUTH_BASE_URL from .env.local)
 * Idempotent: re-running signs in as the demo user and replaces their demo trip.
 */
import { existsSync, readFileSync } from "node:fs";
import { and, eq } from "drizzle-orm";
import * as schema from "../src/db/schema";

const DEMO_EMAIL = "demo@routely.app";
const DEMO_PASSWORD = "demo-trip-2026";
const DEMO_NAME = "Demo Traveller";
const DEMO_TRIP_NAME = "Summer in Kyoto (Demo)";

type DemoActivity = {
  name: string;
  description: string;
  locationName: string;
  latitude: string;
  longitude: string;
  startTime?: string;
  cost?: string;
};

const DEMO_DAYS: Array<{ date: string; activities: DemoActivity[] }> = [
  {
    date: "2026-07-10",
    activities: [
      {
        name: "Fushimi Inari Taisha",
        description: "Walk the famous tunnel of vermilion torii gates up Mt. Inari. Go early to beat the crowds.",
        locationName: "Fushimi Inari Taisha, Kyoto",
        latitude: "34.9671",
        longitude: "135.7727",
        startTime: "2026-07-10T09:00:00Z",
      },
      {
        name: "Nishiki Market food walk",
        description: "Graze your way through Kyoto's kitchen — yuba doughnuts, tamagoyaki, matcha everything.",
        locationName: "Nishiki Market, Kyoto",
        latitude: "35.0049",
        longitude: "135.7633",
        startTime: "2026-07-10T13:00:00Z",
        cost: "3000",
      },
      {
        name: "Gion evening stroll",
        description: "Lantern-lit lanes, wooden machiya houses, and maybe a glimpse of a geiko on Hanamikoji street.",
        locationName: "Gion, Kyoto",
        latitude: "35.0037",
        longitude: "135.7748",
        startTime: "2026-07-10T18:00:00Z",
      },
    ],
  },
  {
    date: "2026-07-11",
    activities: [
      {
        name: "Arashiyama Bamboo Grove",
        description: "The rustling bamboo forest first thing in the morning, then coffee by the river.",
        locationName: "Arashiyama Bamboo Grove, Kyoto",
        latitude: "35.0094",
        longitude: "135.6722",
        startTime: "2026-07-11T07:30:00Z",
      },
      {
        name: "Tenryu-ji Temple",
        description: "UNESCO Zen garden right by the bamboo grove — worth the small entry fee.",
        locationName: "Tenryu-ji, Kyoto",
        latitude: "35.0156",
        longitude: "135.6737",
        startTime: "2026-07-11T10:30:00Z",
        cost: "500",
      },
      {
        name: "Kinkaku-ji (Golden Pavilion)",
        description: "The gold-leaf temple floating on Mirror Pond. Yes, it's really that shiny.",
        locationName: "Kinkaku-ji, Kyoto",
        latitude: "35.0394",
        longitude: "135.7292",
        startTime: "2026-07-11T15:00:00Z",
        cost: "400",
      },
    ],
  },
  {
    date: "2026-07-12",
    activities: [
      {
        name: "Kiyomizu-dera",
        description: "Sunrise at the wooden stage overlooking Kyoto, then the preserved lanes of Sannenzaka.",
        locationName: "Kiyomizu-dera, Kyoto",
        latitude: "34.9949",
        longitude: "135.7850",
        startTime: "2026-07-12T09:00:00Z",
        cost: "400",
      },
      {
        name: "Train to Osaka",
        description: "Shinkansen from Kyoto Station — pick up ekiben for the ride.",
        locationName: "Kyoto Station",
        latitude: "34.9855",
        longitude: "135.7585",
        startTime: "2026-07-12T14:00:00Z",
        cost: "1500",
      },
    ],
  },
];

function loadEnvLocal() {
  if (!existsSync(".env.local")) return;
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    const key = match?.[1];
    if (!key) continue;
    let value = match[2] ?? "";
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] ??= value;
  }
}

function userIdFrom(data: unknown): string | null {
  if (typeof data !== "object" || data === null) return null;
  const user = (data as { user?: unknown }).user;
  if (typeof user === "object" && user !== null) {
    const id = (user as { id?: unknown }).id;
    if (typeof id === "string") return id;
  }
  const id = (data as { id?: unknown }).id;
  return typeof id === "string" ? id : null;
}

async function authPost(path: string, body: Record<string, string>) {
  const baseUrl = process.env.NEON_AUTH_BASE_URL!.replace(/\/$/, "");
  const res = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost:3000" },
    body: JSON.stringify(body),
  });
  const data: unknown = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

/** Sign up the demo user, or sign in if the account already exists. */
async function ensureDemoUser(): Promise<string> {
  const signUp = await authPost("/sign-up/email", {
    name: DEMO_NAME,
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  });
  const signedUpId = userIdFrom(signUp.data);
  if (signUp.ok && signedUpId) return signedUpId;

  const signIn = await authPost("/sign-in/email", {
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  });
  const signedInId = userIdFrom(signIn.data);
  if (signIn.ok && signedInId) return signedInId;

  throw new Error(
    `Could not create/sign in demo user (sign-up ${signUp.status}, sign-in ${signIn.status}). ` +
      `Check NEON_AUTH_BASE_URL in .env.local.`,
  );
}

async function main() {
  loadEnvLocal();
  const missing = ["DATABASE_URL", "NEON_AUTH_BASE_URL"].filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing env vars: ${missing.join(", ")} (expected in .env.local)`);
  }

  const userId = await ensureDemoUser();
  console.log(`Demo user ready: ${DEMO_EMAIL} (${userId})`);

  // Imported after env loading because the DB pool reads DATABASE_URL at creation.
  const { db } = await import("../src/db/index");
  const shareToken = crypto.randomUUID();

  await db.transaction(async (tx) => {
    // Idempotent: remove any previous copy of the demo trip (cascades to days/activities).
    const existing = await tx
      .select({ id: schema.trips.id })
      .from(schema.trips)
      .innerJoin(schema.tripMembers, eq(schema.tripMembers.tripId, schema.trips.id))
      .where(
        and(
          eq(schema.tripMembers.userId, userId),
          eq(schema.trips.name, DEMO_TRIP_NAME),
        ),
      );
    for (const trip of existing) {
      await tx.delete(schema.trips).where(eq(schema.trips.id, trip.id));
    }

    const [trip] = await tx
      .insert(schema.trips)
      .values({
        name: DEMO_TRIP_NAME,
        description: "A relaxing first trip to Japan — temples, food markets and golden pavilions.",
        startDate: new Date("2026-07-10T00:00:00Z"),
        endDate: new Date("2026-07-12T00:00:00Z"),
        isPublic: true,
        shareToken,
      })
      .returning();
    if (!trip) throw new Error("Failed to insert demo trip");

    await tx.insert(schema.tripMembers).values({ tripId: trip.id, userId, role: "owner" });

    for (const [dayIndex, demoDay] of DEMO_DAYS.entries()) {
      const [day] = await tx
        .insert(schema.days)
        .values({
          tripId: trip.id,
          date: new Date(`${demoDay.date}T00:00:00Z`),
          position: dayIndex,
        })
        .returning();
      if (!day) throw new Error("Failed to insert demo day");

      for (const [position, activity] of demoDay.activities.entries()) {
        await tx.insert(schema.activities).values({
          dayId: day.id,
          name: activity.name,
          description: activity.description,
          locationName: activity.locationName,
          latitude: activity.latitude,
          longitude: activity.longitude,
          startTime: activity.startTime ? new Date(activity.startTime) : null,
          cost: activity.cost ?? null,
          currency: "JPY",
          position,
        });
      }
    }
  });

  console.log(`Demo trip seeded: ${DEMO_TRIP_NAME}`);
  console.log(`Log in with: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  console.log(`Public share link path: /s/${shareToken}`);
}

main()
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
