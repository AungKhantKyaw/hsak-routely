"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

export type MapPoint = { lat: number; lon: number; label: string };

/**
 * Leaflet map (client-only). Leaflet touches `window`, so it is loaded with a
 * dynamic import inside useEffect rather than at module scope.
 */
export function TripMap({ points }: { points: MapPoint[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointsKey = JSON.stringify(points);

  useEffect(() => {
    let cancelled = false;
    let map: { remove: () => void } | null = null;

    void (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      const parsed = JSON.parse(pointsKey) as MapPoint[];
      const instance = L.map(containerRef.current).setView([20, 0], 2);
      map = instance;
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(instance);

      const latLngs: Array<[number, number]> = [];
      for (const point of parsed) {
        latLngs.push([point.lat, point.lon]);
        const icon = L.divIcon({
          className: "",
          html: '<div style="width:14px;height:14px;border-radius:9999px;background:#2563eb;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>',
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });
        L.marker([point.lat, point.lon], { icon }).addTo(instance).bindPopup(point.label);
      }
      if (latLngs.length > 1) instance.fitBounds(latLngs, { padding: [32, 32] });
      else if (latLngs.length === 1) instance.setView(latLngs[0], 12);
    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [pointsKey]);

  if (points.length === 0) return null;
  return (
    <div
      ref={containerRef}
      className="h-72 w-full overflow-hidden rounded-2xl border shadow-sm print:hidden"
      aria-label="Trip map"
    />
  );
}
