import { Suspense } from "react";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/index";
import * as schema from "@/db/schema";
import { TripSummary } from "@/components/trip-summary";

/** Public read-only share page. Access is granted solely by the unguessable shareToken. */
export default function SharePage({ params }: { params: Promise<{ shareToken: string }> }) {
  return (
    <Suspense fallback={<p className="py-16 text-center text-muted-foreground">Loading…</p>}>
      <ShareContent params={params} />
    </Suspense>
  );
}

async function ShareContent({ params }: { params: Promise<{ shareToken: string }> }) {
  const { shareToken } = await params;

  const trip = await db.query.trips.findFirst({
    where: eq(schema.trips.shareToken, shareToken),
    with: {
      days: {
        orderBy: [asc(schema.days.position), asc(schema.days.date)],
        with: { activities: { orderBy: [asc(schema.activities.position)] } },
      },
    },
  });
  if (!trip) notFound();

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-semibold">{trip.name}</h1>
        {(trip.startDate || trip.endDate) && (
          <p className="mt-1 text-sm text-muted-foreground">
            {trip.startDate?.toISOString().slice(0, 10)}
            {trip.endDate ? ` → ${trip.endDate.toISOString().slice(0, 10)}` : ""}
          </p>
        )}
        {trip.description && <p className="mt-2">{trip.description}</p>}
      </header>
      <TripSummary days={trip.days} />
      <p className="text-center text-xs text-muted-foreground">
        Shared read-only with Routely — by HSAK
      </p>
    </div>
  );
}
