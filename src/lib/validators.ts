import { z } from "zod";

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");
const roleSchema = z.enum(["owner", "editor", "viewer"]);

// Trip validation schemas
export const createTripSchema = z.object({
  name: z.string().trim().min(1, "Trip name is required").max(100),
  description: z.string().max(2000).optional(),
  startDate: dateString.optional(),
  endDate: dateString.optional(),
  isPublic: z.boolean().default(false),
});

export const updateTripSchema = createTripSchema
  .partial()
  .extend({
    // null clears the date in the edit form; omitted leaves it unchanged.
    startDate: dateString.nullable().optional(),
    endDate: dateString.nullable().optional(),
  })
  .refine((v) => !v.startDate || !v.endDate || v.startDate <= v.endDate, {
    message: "Start date must be on or before end date",
    path: ["endDate"],
  });

export const createTripMemberSchema = z.object({
  userId: z.uuid("Invalid user ID"),
  role: roleSchema.default("viewer"),
});

// Invite an existing user to a trip by their account email.
export const addTripMemberByEmailSchema = z.object({
  email: z.email("Invalid email address"),
  role: roleSchema.default("viewer"),
});

export const updateTripMemberRoleSchema = z.object({
  memberId: z.uuid("Invalid member ID"),
  role: roleSchema,
});

export const createDaySchema = z.object({
  date: dateString,
});

const activityFields = {
  name: z.string().trim().min(1, "Activity name is required").max(100),
  description: z.string().max(5000).optional(),
  locationName: z.string().max(200).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  cost: z.coerce.number().nonnegative().optional(),
};

export const createActivitySchema = z.object({
  ...activityFields,
  currency: z.string().trim().min(1).max(8).default("NZD"),
});

export const updateActivitySchema = z
  .object({
    ...activityFields,
    cost: z.coerce.number().nonnegative().nullable().optional(),
    currency: z.string().trim().min(1).max(8).optional(),
  })
  .partial();

export const reorderItemsSchema = z.object({
  // Ordered ids; final order becomes positions 0..n-1, applied in one transaction.
  orderedIds: z.array(z.uuid()).min(1),
});

// Cross-day drag-and-drop: each entry lists a day's activities in their final
// order; the action assigns dayId + position for every listed activity.
export const reorderActivitiesAcrossDaysSchema = z.object({
  days: z
    .array(
      z.object({
        dayId: z.uuid(),
        orderedIds: z.array(z.uuid()),
      }),
    )
    .min(1)
    .max(366),
});

export type CreateTripInput = z.infer<typeof createTripSchema>;
export type UpdateTripInput = z.infer<typeof updateTripSchema>;
export type CreateTripMemberInput = z.infer<typeof createTripMemberSchema>;
export type AddTripMemberByEmailInput = z.infer<typeof addTripMemberByEmailSchema>;
export type UpdateTripMemberRoleInput = z.infer<typeof updateTripMemberRoleSchema>;
export type CreateDayInput = z.infer<typeof createDaySchema>;
export type CreateActivityInput = z.infer<typeof createActivitySchema>;
export type UpdateActivityInput = z.infer<typeof updateActivitySchema>;
export type ReorderItemsInput = z.infer<typeof reorderItemsSchema>;
export type ReorderActivitiesAcrossDaysInput = z.infer<typeof reorderActivitiesAcrossDaysSchema>;
