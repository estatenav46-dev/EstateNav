import type { Property } from './data/types';
import { haversineKm, TECH_PARKS } from './techParks';

// "Near me": the visitor's location, asked for only when they tap Near me. It is rounded to about
// a kilometre and kept in this browser tab (sessionStorage): never put in the URL, sent to the
// server or tracked. The URL only says near=me.

export type Coords = { lat: number; lng: number };
const KEY = 'estatenav:near';
const round = (n: number) => Math.round(n * 100) / 100;

export function readNear(): Coords | null {
  try {
    const raw = JSON.parse(window.sessionStorage.getItem(KEY) ?? 'null');
    return raw && Number.isFinite(raw.lat) && Number.isFinite(raw.lng) ? { lat: raw.lat, lng: raw.lng } : null;
  } catch {
    return null;
  }
}

/** Asks the browser for the location (it shows its own permission prompt) and keeps it for this tab. */
export function locate(): Promise<Coords> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('unsupported'));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: round(pos.coords.latitude), lng: round(pos.coords.longitude) };
        try {
          window.sessionStorage.setItem(KEY, JSON.stringify(coords));
        } catch {
          /* storage unavailable: still usable for this page */
        }
        resolve(coords);
      },
      (error) => reject(error),
      { enableHighAccuracy: false, timeout: 12_000, maximumAge: 10 * 60_000 },
    );
  });
}

export type Distance = { km: number; exact: boolean };

/**
 * Straight-line distance from the visitor. From the listing's map pin when it has one; otherwise
 * from its area (a known tech park in the same area), marked as an estimate. Null if neither.
 */
export function distanceFrom(coords: Coords, property: Property): Distance | null {
  if (property.geo) return { km: haversineKm(coords, property.geo), exact: true };
  const anchor = TECH_PARKS.find((p) => p.corridors.includes(property.corridorId));
  return anchor ? { km: haversineKm(coords, anchor.geo), exact: false } : null;
}

export function kmLabel({ km, exact }: Distance): string {
  const n = km < 10 ? km.toFixed(1) : String(Math.round(km));
  if (exact) return km < 1 ? 'Under 1 km from you' : `${n} km from you`;
  return `≈ ${km < 2 ? 2 : n} km from you`;
}

/** Why location failed, in words a visitor can act on. */
export function locateError(error: unknown): string {
  const code = (error as GeolocationPositionError)?.code;
  if (code === 1) return 'Location is blocked. Allow it for this site in your browser settings, or pick a region.';
  if (code === 3) return 'Finding your location took too long. Try again, or pick a region.';
  return 'Your location is not available right now. Pick a region instead.';
}
