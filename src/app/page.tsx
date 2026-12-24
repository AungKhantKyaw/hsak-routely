import { Suspense } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CalendarRange,
  Camera,
  Compass,
  Landmark,
  MapPin,
  Mountain,
  Plane,
  Sparkles,
  Users,
  Waves,
} from "lucide-react";
import { getCurrentUser } from "@/lib/permissions";
import { listMyTrips } from "@/server/actions/trips";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CreateTripForm } from "@/components/create-trip-form";
import { cn } from "@/lib/utils";
import { tripCountdown } from "@/lib/trip-dates";
import type { Trip } from "@/db/schema";

const COVER_GRADIENTS = [
  "from-emerald-500 to-teal-500",
  "from-sky-500 to-indigo-500",
  "from-amber-500 to-orange-500",
  "from-rose-500 to-pink-500",
  "from-violet-500 to-purple-500",
];

function coverGradient(id: string): string {
  const seed = [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return COVER_GRADIENTS[seed % COVER_GRADIENTS.length] ?? COVER_GRADIENTS[0];
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-NZ", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function CountdownChip({ start, end }: { start: Date | null; end: Date | null }) {
  const countdown = tripCountdown(start, end);
  if (!countdown || countdown.kind !== "upcoming") return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
      <Plane className="size-3" aria-hidden />
      {countdown.label}
    </span>
  );
}

function TripCard({ trip, role }: { trip: Trip; role: string }) {
  const countdown = tripCountdown(trip.startDate, trip.endDate);
  const completed = countdown?.kind === "completed";
  return (
    <li>
      <Link href={`/trips/${trip.id}`} className="block">
        <Card
          className={`h-full shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
            completed ? "opacity-90" : ""
          }`}
        >
          <div aria-hidden className={`h-1.5 bg-gradient-to-r ${coverGradient(trip.id)}`} />
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{trip.name}</span>
            </CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-1.5">
              <span>
                {trip.startDate ? formatDate(trip.startDate) : "No dates yet"}
                {trip.startDate && trip.endDate ? ` → ${formatDate(trip.endDate)}` : ""}
              </span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium capitalize text-foreground">
                {role}
              </span>
              {trip.isPublic && (
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                  Public
                </span>
              )}
              {completed && (
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  Completed
                </span>
              )}
              <CountdownChip start={trip.startDate} end={trip.endDate} />
            </CardDescription>
          </CardHeader>
          {trip.description && (
            <CardContent>
              <p className="line-clamp-2 text-muted-foreground">{trip.description}</p>
            </CardContent>
          )}
        </Card>
      </Link>
    </li>
  );
}

const DESTINATIONS = [
  { name: "Japan", icon: Landmark, rotate: "-rotate-2" },
  { name: "Mt. Cook", icon: Mountain, rotate: "rotate-1" },
  { name: "Bali", icon: Waves, rotate: "-rotate-1" },
  { name: "Queenstown", icon: Camera, rotate: "rotate-2" },
];

const FEATURES = [
  {
    icon: CalendarRange,
    title: "Day-by-day itineraries",
    text: "Plan each day hour by hour, and drag activities between days as your plans change.",
  },
  {
    icon: MapPin,
    title: "Map & budget",
    text: "See every stop on the map and track the total budget across currencies.",
  },
  {
    icon: Users,
    title: "Plan together",
    text: "Invite friends as owners, editors or viewers — or share a read-only link with anyone.",
  },
];

export default function HomePage() {
  return (
    <Suspense fallback={<p className="py-16 text-center text-muted-foreground">Loading…</p>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <section className="flex flex-col items-center gap-10 py-14 text-center sm:py-20">
        <div className="flex flex-col items-center gap-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground">
            <Sparkles className="size-3.5" aria-hidden />
            Free &amp; open source
          </span>
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
            Plan trips together,{" "}
            <span className="bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
              day by day
            </span>
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Routely is a collaborative itinerary planner: build day-by-day plans with activities,
            costs and map pins — then share a read-only link with anyone.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/sign-up" className={cn(buttonVariants({ size: "lg" }), "shadow-sm")}>
              Get started — it&apos;s free
            </Link>
            <Link
              href="/login"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
            >
              Log in
            </Link>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-1" aria-hidden>
            {DESTINATIONS.map(({ name, icon: Icon, rotate }) => (
              <span
                key={name}
                className={`inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-sm font-medium shadow-sm transition-transform hover:rotate-0 ${rotate}`}
              >
                <Icon className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                {name}
              </span>
            ))}
          </div>
        </div>

        <ul className="grid w-full max-w-3xl gap-4 text-left sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-2xl border bg-card p-5 shadow-sm">
              <span className="mb-3 flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
                <Icon className="size-5" aria-hidden />
              </span>
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const result = await listMyTrips();
  const trips = result.ok ? result.data : [];
  const activeTrips = trips.filter(
    ({ trip }) => tripCountdown(trip.startDate, trip.endDate)?.kind !== "completed",
  );
  const pastTrips = trips.filter(
    ({ trip }) => tripCountdown(trip.startDate, trip.endDate)?.kind === "completed",
  );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold sm:text-3xl">Your trips</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick up where you left off, or start planning something new.
        </p>
      </div>

      {trips.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          <Compass className="size-8" aria-hidden />
          <p>No trips yet. Create your first one below — invite friends to plan it with you.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {activeTrips.length > 0 && (
            <section className="flex flex-col gap-3">
              {pastTrips.length > 0 && <h2 className="text-lg font-semibold">Upcoming &amp; planning</h2>}
              <ul className="grid gap-4 sm:grid-cols-2">
                {activeTrips.map(({ trip, role }) => (
                  <TripCard key={trip.id} trip={trip} role={role} />
                ))}
              </ul>
            </section>
          )}

          {pastTrips.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold">Past trips</h2>
              <ul className="grid gap-4 sm:grid-cols-2">
                {pastTrips.map(({ trip, role }) => (
                  <TripCard key={trip.id} trip={trip} role={role} />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <CreateTripForm />
    </div>
  );
}
