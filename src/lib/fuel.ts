import { api } from './api';
import type { Station } from './types';

const LABELS: Record<string, string> = {
  E10: 'Unleaded',
  E5: 'Super',
  B7_STANDARD: 'Diesel',
  B7_PREMIUM: 'Premium diesel',
  B10: 'B10 diesel',
  HVO: 'HVO',
};
const ORDER = Object.keys(LABELS);
export const DEFAULT_FUELS = ORDER.slice(0, 3);

export const fuelLabel = (code: string) => LABELS[code] ?? code.replaceAll('_', ' ');

const rank = (code: string) => ORDER.indexOf(code) + 1 || ORDER.length + 1;
export const sortFuels = (codes: string[]) => [...codes].sort((a, b) => rank(a) - rank(b));

export type Place = { lat: number; lng: number; label: string };

const EARTH_RADIUS_MILES = 3958.8;
const MILES_PER_DEGREE = 69;
/** Tried in turn until there are enough stations to compare. */
const RADII_MILES = [5, 15, 30];
const ENOUGH_STATIONS = 5;

export function distanceMiles(from: { lat: number; lng: number }, to: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((to.lat - from.lat) * rad) / 2) ** 2 +
    Math.cos(from.lat * rad) * Math.cos(to.lat * rad) * Math.sin(((to.lng - from.lng) * rad) / 2) ** 2;
  return EARTH_RADIUS_MILES * 2 * Math.asin(Math.sqrt(a));
}

/** Stations around a place, looking further out where they are sparse. */
export async function findStations(place: Place) {
  let result;
  for (const miles of RADII_MILES) {
    const lat = miles / MILES_PER_DEGREE;
    const lng = lat / Math.cos((place.lat * Math.PI) / 180);
    result = await api.stations({
      south: place.lat - lat,
      north: place.lat + lat,
      west: place.lng - lng,
      east: place.lng + lng,
    });
    if (result.stations.length >= ENOUGH_STATIONS) break;
  }
  return result!;
}

export type PricedStation = Station & {
  price: number;
  updated: string | null;
  distance: number;
  cheapest: boolean;
};

export function priceStations(
  stations: Station[],
  fuel: string,
  place: Place,
  sort: 'price' | 'distance',
): PricedStation[] {
  const priced = stations
    .filter((station) => station.prices[fuel])
    .map((station) => ({
      ...station,
      ...station.prices[fuel],
      distance: distanceMiles(place, station),
    }));
  const lowest = Math.min(...priced.filter((s) => !s.tempClosed).map(({ price }) => price));
  return priced
    .map((station) => ({ ...station, cheapest: !station.tempClosed && station.price === lowest }))
    .sort((a, b) =>
      sort === 'price' ? a.price - b.price || a.distance - b.distance : a.distance - b.distance,
    );
}
