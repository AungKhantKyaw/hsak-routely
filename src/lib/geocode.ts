/**
 * Nominatim geocoding (server-only).
 * Policy: max 1 request/second, cached results, valid User-Agent.
 * See https://operations.osmfoundation.org/policies/nominatim/
 */

export type Place = { lat: number; lon: number; label: string };

const cache = new Map<string, Place | null>();
let lastRequestAt = 0;

async function throttle(): Promise<void> {
  const wait = Math.max(0, 1000 - (Date.now() - lastRequestAt));
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastRequestAt = Date.now();
}

/** Look up coordinates for a free-text place name. Returns null when not found. */
export async function geocodePlace(query: string): Promise<Place | null> {
  const key = query.trim().toLowerCase();
  if (!key) return null;
  if (cache.has(key)) return cache.get(key) ?? null;

  const result = await (async (): Promise<Place | null> => {
    try {
      await throttle();
      const url = new URL("https://nominatim.openstreetmap.org/search");
      url.searchParams.set("q", query);
      url.searchParams.set("format", "jsonv2");
      url.searchParams.set("limit", "1");
      const res = await fetch(url, {
        headers: { "User-Agent": "hsak-routely/0.1 (collaborative itinerary planner)" },
      });
      if (!res.ok) return null;
      const rows = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
      const first = rows[0];
      if (!first) return null;
      return { lat: Number(first.lat), lon: Number(first.lon), label: first.display_name };
    } catch {
      return null;
    }
  })();

  cache.set(key, result);
  return result;
}
