# Vehiclepedia app

Expo SDK 58 app for iOS and Android. It uses the website (Vehiclepedia web) as its API and the same Supabase accounts.

## Run it

Remote notifications and Liquid Glass need a development build, not Expo Go.

```bash
pnpm install
cp .env.example .env     # then fill in the two Supabase values
pnpm expo run:ios        # needs Xcode 26 or later for Liquid Glass
pnpm expo run:android
```

To use Vehiclepedia web running on your Mac, set `EXPO_PUBLIC_API_URL` to its network address, such as
`http://192.XXX.1.20:3000`, and set `SITE_URL` in Vehiclepedia web to the same address so payments return to the app.

## Before notifications work

1. `npx eas-cli@latest init` creates the Expo project and adds its ID to `app.json`.
2. iOS: `npx eas-cli@latest credentials` sets up the push key (needs an Apple Developer account).
3. Android: create a Firebase project, put `google-services.json` in this folder, add
   `"googleServicesFile": "./google-services.json"` under `android` in `app.json`, and upload the FCM V1 key
   with the same `credentials` command.

## Vehiclepedia web changes the app needs

They are in `Vehiclepedia web-mobile.patch`, in the Vehiclepedia web folder.

```bash
git checkout -b mobile-api
git apply Vehiclepedia web-mobile.patch
```

Then run `supabase/sql/push_tokens.sql` in the Supabase SQL editor, and deploy. There are no new required
environment variables.

| Endpoint | Does | Wraps |
| --- | --- | --- |
| `POST /api/mobile/search` | Free search, with or without an account | `getVehicleData`, `saveVehicleSearch`, `saveAnonymousSearch` |
| `GET /api/mobile/vehicle?regnumber=` | A saved report, free or premium | `getVehicleSearchByRegistration`, `getAnonymousSearchByRegistration` |
| `GET /api/mobile/history?offset=` | Recent searches | `getUserSearchHistory`, `getAnonymousSearchHistory` (new) |
| `GET`, `POST /api/mobile/garage` | List and add vehicles | `getGarageVehicles`, `addToGarage` |
| `PATCH`, `DELETE /api/mobile/garage/:id` | Reminder settings, remove | `updateGaragePreferences`, `removeFromGarage` |
| `POST`, `DELETE /api/mobile/push-token` | Link or unlink this phone | `push_tokens` table (new) |

Used as they are: `/api/payment/create-checkout`, `/api/pdf/download`, `/api/fuel-finder/stations` and
`/api/fuel-finder/geocode`. Signed-in requests send the Supabase token as `Authorization: Bearer`; anonymous
ones send an ID made on the phone as `x-anonymous-session`.

## Layout

- `src/app`: screens. `(tabs)` holds the ones in the bottom tab bar.
- `src/components`: shared UI. `ui.tsx` has the building blocks, such as buttons, cards and icons.
- `src/lib`: API client, session, notifications, and how vehicle data is read.
