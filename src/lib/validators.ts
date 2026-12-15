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

// Owner-created invite links: role is editor/viewer only (owners are minted
// by existing owners in the member manager, never via a shareable link).
export const createTripInviteSchema = z.object({
  role: z.enum(["editor", "viewer"]).default("viewer"),
  expiresInDays: z.coerce.number().int().min(1).max(30).default(7),
});

export const acceptTripInviteSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/, "Invalid invite token"),
});

// MCP tool input: the public share token from a trip's share link (/s/<token>).
export const shareTokenSchema = z
  .uuid("Share token must be a UUID — copy the <token> part of the /s/<token> share link")
  .describe(
    "Public share token (UUID) copied from the trip's share link, e.g. the part after /s/",
  );

export const getTripInputSchema = z.object({
  shareToken: shareTokenSchema,
});

// Trip chat API input. Roles are restricted to user/assistant so clients
// cannot inject system messages; part text is length-capped.
export const chatMessageSchema = z.object({
  id: z.string().max(100).optional(),
  role: z.enum(["user", "assistant"]),
  parts: z
    .array(
      z.object({
        type: z.string().min(1).max(100),
        text: z.string().max(4000).optional(),
      }),
    )
    .min(1)
    .max(50),
});

export const chatRequestSchema = z.object({
  shareToken: shareTokenSchema,
  messages: z.array(chatMessageSchema).min(1).max(20),
});

// Bound chat tool takes no arguments — the trip is resolved server-side.
export const boundGetTripInputSchema = z
  .object({})
  .describe("No arguments: the trip is already bound by the server from the page's share token.");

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

const bookingFields = {
  kind: z.enum(["flight", "hotel", "train", "car", "other"]),
  title: z.string().trim().min(1, "Title is required").max(150),
  provider: z.string().trim().max(100).optional(),
  confirmationCode: z.string().trim().max(50).optional(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  locationName: z.string().trim().max(200).optional(),
  cost: z.coerce.number().nonnegative().optional(),
  notes: z.string().max(5000).optional(),
};

export const createBookingSchema = z
  .object({
    ...bookingFields,
    currency: z.string().trim().min(1).max(8).default("NZD"),
  })
  .refine((v) => !v.startsAt || !v.endsAt || Date.parse(v.startsAt) <= Date.parse(v.endsAt), {
    message: "End must be on or after start",
    path: ["endsAt"],
  });

export const updateBookingSchema = z
  .object({
    ...bookingFields,
    startsAt: z.string().nullable().optional(),
    endsAt: z.string().nullable().optional(),
    cost: z.coerce.number().nonnegative().nullable().optional(),
    currency: z.string().trim().min(1).max(8).optional(),
  })
  .partial()
  .refine((v) => !v.startsAt || !v.endsAt || Date.parse(v.startsAt) <= Date.parse(v.endsAt), {
    message: "End must be on or after start",
    path: ["endsAt"],
  });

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
export type CreateTripInviteInput = z.infer<typeof createTripInviteSchema>;
export type AcceptTripInviteInput = z.infer<typeof acceptTripInviteSchema>;
export type GetTripInput = z.infer<typeof getTripInputSchema>;
export type ChatMessageInput = z.infer<typeof chatMessageSchema>;
export type ChatRequestInput = z.infer<typeof chatRequestSchema>;
export type CreateDayInput = z.infer<typeof createDaySchema>;
export type CreateActivityInput = z.infer<typeof createActivitySchema>;
export type UpdateActivityInput = z.infer<typeof updateActivitySchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type UpdateBookingInput = z.infer<typeof updateBookingSchema>;
export type ReorderItemsInput = z.infer<typeof reorderItemsSchema>;
export type ReorderActivitiesAcrossDaysInput = z.infer<typeof reorderActivitiesAcrossDaysSchema>;
