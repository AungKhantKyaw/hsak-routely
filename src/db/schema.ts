import { pgSchema, pgTable, uuid, text, timestamp, integer, boolean, pgEnum, uniqueIndex } from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"

export const roleEnum = pgEnum("role", ["owner", "editor", "viewer"])

export const bookingKindEnum = pgEnum("booking_kind", ["flight", "hotel", "train", "car", "other"])

// Neon Managed Better Auth user table (managed in neon_auth schema)
export const neonAuthSchema = pgSchema("neon_auth")

export const users = neonAuthSchema.table("user", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  emailVerified: boolean("emailVerified").default(false),
  image: text("image"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
})

// Trip tables
export const trips = pgTable("trips", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  startDate: timestamp("start_date", { withTimezone: true }),
  endDate: timestamp("end_date", { withTimezone: true }),
  shareToken: text("share_token").unique(),
  isPublic: boolean("is_public").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
})

export const tripMembers = pgTable("trip_members", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: roleEnum("role").default("viewer").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("trip_members_trip_user_idx").on(table.tripId, table.userId),
])

export const tripInvites = pgTable("trip_invites", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  // Only editor/viewer can be invited (enforced by the server actions/Zod).
  role: roleEnum("role").default("viewer").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdById: uuid("created_by_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
})

export const days = pgTable("days", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  date: timestamp("date", { withTimezone: true }).notNull(),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
})

export const activities = pgTable("activities", {
  id: uuid("id").primaryKey().defaultRandom(),
  dayId: uuid("day_id").notNull().references(() => days.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  locationName: text("location_name"),
  latitude: text("latitude"),
  longitude: text("longitude"),
  startTime: timestamp("start_time", { withTimezone: true }),
  endTime: timestamp("end_time", { withTimezone: true }),
  cost: text("cost"),
  currency: text("currency").default("NZD").notNull(),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
})

export const bookings = pgTable("bookings", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  kind: bookingKindEnum("kind").default("other").notNull(),
  title: text("title").notNull(),
  provider: text("provider"),
  confirmationCode: text("confirmation_code"),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  locationName: text("location_name"),
  latitude: text("latitude"),
  longitude: text("longitude"),
  cost: text("cost"),
  currency: text("currency").default("NZD").notNull(),
  notes: text("notes"),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
})

export const chatRateLimits = pgTable("chat_rate_limits", {
  ip: text("ip").notNull(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("chat_rate_limits_ip_window_idx").on(table.ip, table.windowStart),
])

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  tripMembers: many(tripMembers),
  createdInvites: many(tripInvites),
}))

export const tripsRelations = relations(trips, ({ many }) => ({
  members: many(tripMembers),
  days: many(days),
  invites: many(tripInvites),
  bookings: many(bookings),
}))

export const tripMembersRelations = relations(tripMembers, ({ one }) => ({
  trip: one(trips, { fields: [tripMembers.tripId], references: [trips.id] }),
  user: one(users, { fields: [tripMembers.userId], references: [users.id] }),
}))

export const tripInvitesRelations = relations(tripInvites, ({ one }) => ({
  trip: one(trips, { fields: [tripInvites.tripId], references: [trips.id] }),
  createdBy: one(users, { fields: [tripInvites.createdById], references: [users.id] }),
}))

export const daysRelations = relations(days, ({ one, many }) => ({
  trip: one(trips, { fields: [days.tripId], references: [trips.id] }),
  activities: many(activities),
}))

export const activitiesRelations = relations(activities, ({ one }) => ({
  day: one(days, { fields: [activities.dayId], references: [days.id] }),
}))

export const bookingsRelations = relations(bookings, ({ one }) => ({
  trip: one(trips, { fields: [bookings.tripId], references: [trips.id] }),
}))

// Types
export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
export type Trip = typeof trips.$inferSelect
export type NewTrip = typeof trips.$inferInsert
export type TripMember = typeof tripMembers.$inferSelect
export type NewTripMember = typeof tripMembers.$inferInsert
export type TripInvite = typeof tripInvites.$inferSelect
export type NewTripInvite = typeof tripInvites.$inferInsert
export type Day = typeof days.$inferSelect
export type NewDay = typeof days.$inferInsert
export type Activity = typeof activities.$inferSelect
export type NewActivity = typeof activities.$inferInsert
export type Booking = typeof bookings.$inferSelect
export type NewBooking = typeof bookings.$inferInsert
