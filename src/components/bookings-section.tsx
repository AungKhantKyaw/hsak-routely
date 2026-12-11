"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  CalendarDays,
  Car,
  Check,
  Copy,
  Luggage,
  MapPin,
  Pencil,
  Plane,
  Plus,
  TrainFront,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import type { BookingView } from "@/lib/trip-types";
import { createBooking, deleteBooking, updateBooking } from "@/server/actions/trips";
import { RichTextContent } from "@/components/rich-text-content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type BookingKind = BookingView["kind"];

const KIND_META: Record<BookingKind, { label: string; icon: LucideIcon; tile: string }> = {
  flight: {
    label: "Flight",
    icon: Plane,
    tile: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  hotel: {
    label: "Hotel",
    icon: BedDouble,
    tile: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  },
  train: {
    label: "Train",
    icon: TrainFront,
    tile: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  car: {
    label: "Car rental",
    icon: Car,
    tile: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  other: {
    label: "Other",
    icon: Luggage,
    tile: "bg-muted text-muted-foreground",
  },
};

const inputClassName = "focus-visible:border-emerald-500 focus-visible:ring-emerald-500/30";
const selectClassName =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-emerald-500 focus-visible:ring-3 focus-visible:ring-emerald-500/30";

function toDateTimeLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toIso(localValue: string): string | undefined {
  return localValue ? new Date(localValue).toISOString() : undefined;
}

function BookingForm({
  tripId,
  booking,
  onCancel,
  onSaved,
}: {
  tripId: string;
  booking?: BookingView;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const router = useRouter();
  const isEditing = Boolean(booking);
  const [kind, setKind] = useState<BookingKind>(booking?.kind ?? "flight");
  const [title, setTitle] = useState(booking?.title ?? "");
  const [provider, setProvider] = useState(booking?.provider ?? "");
  const [confirmationCode, setConfirmationCode] = useState(booking?.confirmationCode ?? "");
  const [startsAt, setStartsAt] = useState(() => toDateTimeLocalInput(booking?.startsAt ?? null));
  const [endsAt, setEndsAt] = useState(() => toDateTimeLocalInput(booking?.endsAt ?? null));
  const [locationName, setLocationName] = useState(booking?.locationName ?? "");
  const [cost, setCost] = useState(booking?.cost ?? "");
  const [currency, setCurrency] = useState(booking?.currency || "NZD");
  const [notes, setNotes] = useState(booking?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(form: React.FormEvent) {
    form.preventDefault();
    setError(null);
    setPending(true);
    const payload = {
      kind,
      title: title.trim(),
      provider: provider.trim() || undefined,
      confirmationCode: confirmationCode.trim() || undefined,
      startsAt: isEditing ? (toIso(startsAt) ?? null) : toIso(startsAt),
      endsAt: isEditing ? (toIso(endsAt) ?? null) : toIso(endsAt),
      locationName: locationName.trim() || undefined,
      cost: cost === "" ? (isEditing ? null : undefined) : Number(cost),
      currency: currency.trim() || "NZD",
      notes: notes.trim() || undefined,
    };
    const result = booking
      ? await updateBooking(tripId, booking.id, payload)
      : await createBooking(tripId, payload);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
    onSaved();
  }

  const labelClassName = "flex flex-col gap-1.5 text-sm font-medium";

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-3 rounded-xl border bg-background p-4 print:hidden"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className={labelClassName}>
          Type
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as BookingKind)}
            className={selectClassName}
          >
            {Object.entries(KIND_META).map(([value, meta]) => (
              <option key={value} value={value}>
                {meta.label}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClassName}>
          Title
          <Input
            required
            maxLength={150}
            className={inputClassName}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              kind === "flight"
                ? "e.g. NZ123 Auckland → Wellington"
                : kind === "hotel"
                  ? "e.g. Rydges Wellington"
                  : "e.g. Booking name"
            }
          />
        </label>
        <label className={labelClassName}>
          Provider (optional)
          <Input
            className={inputClassName}
            maxLength={100}
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            placeholder={kind === "hotel" ? "Hotel name" : kind === "flight" ? "Airline" : "Provider"}
          />
        </label>
        <label className={labelClassName}>
          Confirmation code (optional)
          <Input
            className={`${inputClassName} font-mono tracking-wide`}
            maxLength={50}
            value={confirmationCode}
            onChange={(e) => setConfirmationCode(e.target.value)}
            placeholder="e.g. XKCD42"
          />
        </label>
        <label className={labelClassName}>
          Starts
          <Input
            type="datetime-local"
            className={inputClassName}
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
          />
        </label>
        <label className={labelClassName}>
          Ends
          <Input
            type="datetime-local"
            className={inputClassName}
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
          />
        </label>
        <label className={labelClassName}>
          Location (optional)
          <Input
            className={inputClassName}
            maxLength={200}
            value={locationName}
            onChange={(e) => setLocationName(e.target.value)}
            placeholder="Place (geocoded automatically)"
          />
        </label>
        <div className="flex gap-2">
          <label className={`${labelClassName} flex-1`}>
            Cost (optional)
            <Input
              type="number"
              min="0"
              step="any"
              className={inputClassName}
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              placeholder="0.00"
            />
          </label>
          <label className={`${labelClassName} w-24`}>
            Currency
            <Input
              className={inputClassName}
              maxLength={8}
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            />
          </label>
        </div>
        <label className={`${labelClassName} sm:col-span-2`}>
          Notes (optional)
          <textarea
            rows={2}
            maxLength={5000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Seat numbers, check-in instructions, cancellation policy…"
            className="w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm font-normal outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-emerald-500 focus-visible:ring-3 focus-visible:ring-emerald-500/30"
          />
        </label>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Saving…" : isEditing ? "Save changes" : "Add booking"}
        </Button>
        <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function BookingsSection({
  tripId,
  bookings,
  canEdit,
}: {
  tripId: string;
  bookings: BookingView[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  function formatDateTime(iso: string): string {
    if (!hydrated) return iso.slice(0, 10);
    return new Date(iso).toLocaleString("en-NZ", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  async function copyCode(id: string, code: string) {
    await navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function remove(booking: BookingView) {
    if (!window.confirm(`Delete booking "${booking.title}"?`)) return;
    const result = await deleteBooking(tripId, booking.id);
    if (result.ok) router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      {bookings.length === 0 && !showAdd && (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          No bookings yet — add flights, hotels and confirmation codes so everything is in one
          place.
        </p>
      )}

      <ul className="flex flex-col gap-2">
        {bookings.map((booking) => {
          if (editingId === booking.id) {
            return (
              <li key={booking.id}>
                <BookingForm
                  tripId={tripId}
                  booking={booking}
                  onCancel={() => setEditingId(null)}
                  onSaved={() => setEditingId(null)}
                />
              </li>
            );
          }
          const meta = KIND_META[booking.kind];
          const Icon = meta.icon;
          const rangeParts = [booking.startsAt, booking.endsAt]
            .filter((v): v is string => Boolean(v))
            .map(formatDateTime);
          return (
            <li
              key={booking.id}
              className="flex break-inside-avoid items-start gap-3 rounded-xl border bg-muted/40 p-3"
            >
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${meta.tile}`}
              >
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{booking.title}</p>
                {booking.provider && (
                  <p className="text-sm text-muted-foreground">{booking.provider}</p>
                )}
                {rangeParts.length > 0 && (
                  <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
                    <CalendarDays className="size-3.5 shrink-0" aria-hidden />
                    {rangeParts.join(" → ")}
                  </p>
                )}
                {booking.locationName && (
                  <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="size-3.5 shrink-0" aria-hidden />
                    {booking.locationName}
                  </p>
                )}
                {booking.notes && <RichTextContent html={booking.notes} className="mt-1" />}
                {booking.cost && (
                  <p className="mt-1.5 inline-flex rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {booking.currency} {Number(booking.cost).toFixed(2)}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                {booking.confirmationCode && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-2.5 py-1">
                    <code className="font-mono text-sm font-semibold tracking-wide">
                      {booking.confirmationCode}
                    </code>
                    <button
                      type="button"
                      onClick={() => copyCode(booking.id, booking.confirmationCode ?? "")}
                      aria-label="Copy confirmation code"
                      className="text-muted-foreground transition-colors hover:text-foreground print:hidden"
                    >
                      {copiedId === booking.id ? (
                        <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden />
                      ) : (
                        <Copy className="size-3.5" aria-hidden />
                      )}
                    </button>
                  </span>
                )}
                {canEdit && (
                  <div className="flex gap-1 print:hidden">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit ${booking.title}`}
                      onClick={() => setEditingId(booking.id)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${booking.title}`}
                      onClick={() => remove(booking)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {canEdit &&
        (showAdd ? (
          <BookingForm tripId={tripId} onCancel={() => setShowAdd(false)} onSaved={() => setShowAdd(false)} />
        ) : (
          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowAdd(true)}
              className="print:hidden"
            >
              <Plus className="size-4" aria-hidden />
              Add booking
            </Button>
          </div>
        ))}
    </div>
  );
}
