import { Suspense } from "react";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { getCurrentUser } from "@/lib/permissions";
import { listMyTrips } from "@/server/actions/trips";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CreateTripForm } from "@/components/create-trip-form";
import { cn } from "@/lib/utils";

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
      <section className="flex flex-col items-center gap-6 py-16 text-center">
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight">
          Plan trips together, day by day
        </h1>
        <p className="max-w-xl text-muted-foreground">
          Routely is a collaborative itinerary planner: build day-by-day plans with activities,
          costs and map pins — then share a read-only link with anyone.
        </p>
        <div className="flex gap-3">
          <Link href="/sign-up" className={cn(buttonVariants({ size: "lg" }))}>
            Get started — it&apos;s free
          </Link>
          <Link href="/login" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
            Log in
          </Link>
        </div>
      </section>
    );
  }

  const result = await listMyTrips();
  const trips = result.ok ? result.data : [];

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold">Your trips</h1>

      {trips.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">
          No trips yet. Create your first one below — invite friends to plan it with you.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {trips.map(({ trip, role }) => (
            <li key={trip.id}>
              <Link href={`/trips/${trip.id}`} className="block">
                <Card className="transition-colors hover:bg-muted/50">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CalendarDays className="size-4 shrink-0" aria-hidden />
                      <span className="truncate">{trip.name}</span>
                    </CardTitle>
                    <CardDescription>
                      {trip.startDate ? trip.startDate.toISOString().slice(0, 10) : "No dates yet"}
                      {" · "}
                      <span className="capitalize">{role}</span>
                      {trip.isPublic ? " · public" : ""}
                    </CardDescription>
                  </CardHeader>
                  {trip.description && <CardContent>{trip.description}</CardContent>}
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <CreateTripForm />
    </div>
  );
}
