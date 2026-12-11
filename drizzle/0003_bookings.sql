CREATE TYPE "public"."booking_kind" AS ENUM('flight', 'hotel', 'train', 'car', 'other');--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trip_id" uuid NOT NULL,
	"kind" "booking_kind" DEFAULT 'other' NOT NULL,
	"title" text NOT NULL,
	"provider" text,
	"confirmation_code" text,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"location_name" text,
	"latitude" text,
	"longitude" text,
	"cost" text,
	"currency" text DEFAULT 'NZD' NOT NULL,
	"notes" text,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_trip_id_trips_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("id") ON DELETE cascade ON UPDATE no action;