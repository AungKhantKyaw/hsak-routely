import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth/server";
import { db } from "@/db/index";
import { tripMembers } from "@/db/schema";
import { hasRoleEnough, type TripRole } from "@/lib/roles";
import { connection } from "next/server";

export type { TripRole };

/** Current signed-in user from the Neon Auth session cookie, or null. Server-only. */
export async function getCurrentUser() {
  await connection(); // request-time only: skip during prerender
  const { data: session } = await auth.getSession();
  return session?.user ?? null;
}

export type TripPermission = {
  allowed: boolean;
  user: Awaited<ReturnType<typeof getCurrentUser>>;
  role: TripRole | null;
};

/**
 * Check the signed-in user's role on a trip. Never trusts client-supplied IDs:
 * the membership row is looked up by (tripId, session userId) in the database.
 */
export async function checkTripPermission(
  tripId: string,
  requiredRole: TripRole = "viewer",
): Promise<TripPermission> {
  const user = await getCurrentUser();
  if (!user) return { allowed: false, user: null, role: null };

  const membership = await db.query.tripMembers.findFirst({
    where: and(eq(tripMembers.tripId, tripId), eq(tripMembers.userId, user.id)),
  });

  if (!membership) return { allowed: false, user, role: null };

  return {
    allowed: hasRoleEnough(membership.role, requiredRole),
    user,
    role: membership.role,
  };
}

/** Throwing variant for server actions: returns the user or throws a readable Error. */
export async function requireTripPermission(
  tripId: string,
  requiredRole: TripRole = "viewer",
) {
  const { allowed, user, role } = await checkTripPermission(tripId, requiredRole);
  if (!user) throw new Error("Not authenticated");
  if (!allowed) throw new Error("Not authorized for this trip");
  return { user, role: role as TripRole };
}
