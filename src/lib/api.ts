import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { SITE_URL } from './config';
import { supabase } from './supabase';
import type { GarageVehicle, HistoryItem, Reminders, Report, Station } from './types';

const ANONYMOUS_KEY = 'anonymous_session_id';
// The first fuel search after a deploy waits for the server to fetch every UK station.
const TIMEOUT_MS = 45_000;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

let anonymousId: Promise<string> | null = null;

/**
 * This phone's ID for searches made without an account, the counterpart of the
 * website's cookie. Whoever has it can open those searches, so it is stored securely.
 */
function getAnonymousId() {
  anonymousId ??= (async () => {
    if (Platform.OS === 'web') return '00000000-0000-4000-8000-000000000000';
    const saved = await SecureStore.getItemAsync(ANONYMOUS_KEY);
    if (saved) return saved;
    const id = Crypto.randomUUID();
    await SecureStore.setItemAsync(ANONYMOUS_KEY, id);
    return id;
  })();
  anonymousId.catch(() => {
    anonymousId = null;
  });
  return anonymousId;
}

async function identity(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  return data.session
    ? { Authorization: `Bearer ${data.session.access_token}` }
    : { 'x-anonymous-session': await getAnonymousId() };
}

async function send(path: string, method = 'GET', body?: unknown) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${SITE_URL}${path}`, {
      method,
      credentials: 'omit',
      signal: controller.signal,
      headers: {
        ...(await identity()),
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.ok) return response;

    const problem = await response.json().catch(() => null);
    if (response.status === 401 && method !== 'DELETE') {
      // The login was revoked or has expired for good.
      await supabase.auth.signOut({ scope: 'local' });
    }
    throw new ApiError(problem?.error ?? 'Something went wrong. Please try again.', response.status);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("We couldn't reach Vehiclepedia. Check your connection and try again.", 0);
  } finally {
    clearTimeout(timer);
  }
}

const json = async <T>(path: string, method?: string, body?: unknown): Promise<T> =>
  (await send(path, method, body)).json();

const query = (params: Record<string, string | number>) =>
  Object.entries(params)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');

const getSavedReport = (registration: string) =>
  json<Report>(`/api/mobile/vehicle?${query({ regnumber: registration })}`);

export const api = {
  /** Checks a vehicle. If that fails, opens the report saved by an earlier search, if there is one. */
  search: async (registration: string) => {
    try {
      return await json<Report>('/api/mobile/search', 'POST', { registration });
    } catch (error) {
      // 502: the server couldn't fetch or save the details. 429: today's searches are used up.
      const { status } = error as ApiError;
      if (status !== 502 && status !== 429) throw error;
      return await getSavedReport(registration).catch(() => {
        throw error;
      });
    }
  },

  report: getSavedReport,

  history: (offset = 0) =>
    json<{ searches: HistoryItem[]; hasMore: boolean }>(`/api/mobile/history?${query({ offset })}`),

  garage: async () => (await json<{ vehicles: GarageVehicle[] }>('/api/mobile/garage')).vehicles,

  addToGarage: (registration: string) => send('/api/mobile/garage', 'POST', { registration }),

  saveReminders: (id: string, reminders: Reminders) => send(`/api/mobile/garage/${id}`, 'PATCH', reminders),

  removeFromGarage: (id: string) => send(`/api/mobile/garage/${id}`, 'DELETE'),

  addPushToken: (token: string) => send('/api/mobile/push-token', 'POST', { token }),

  removePushToken: (token: string) => send('/api/mobile/push-token', 'DELETE', { token }),

  /** The Stripe page to pay on. `source` brings the buyer back to the app. */
  /** The website's report for this registration, for this account or anonymous session. */
  upgradeUrl: async (registration: string) =>
    (await json<{ url: string }>('/api/mobile/upgrade-link', 'POST', { registration })).url,

  pdf: async (registration: string, premium: boolean) =>
    (
      await send(
        `/api/pdf/download?${query({ regnumber: registration, type: premium ? 'premium' : 'free' })}`,
      )
    ).arrayBuffer(),

  findPlace: (text: string) =>
    json<{ lat: number; lng: number; label: string }>(`/api/fuel-finder/geocode?${query({ q: text })}`),

  stations: (bounds: { south: number; west: number; north: number; east: number }) =>
    json<{
      stations: Station[];
      meta: { fuelTypes: string[]; pricesSyncedAt: number; truncated: boolean };
    }>(`/api/fuel-finder/stations?${query(bounds)}`),
};
