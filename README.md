# Roomsetu

Roomsetu is an India-wide room and flatmate discovery MVP for students and young professionals. It combines location and budget filters with lifestyle compatibility scores.

## Features

- Browse and publish rooms, flats, PGs and hostels across India.
- Search by state, city, neighbourhood and budget.
- Answer lifestyle questions and mark dealbreakers to rank compatible rooms.
- Publish a flatmate profile and find people looking for a flat together.
- Save or pass on room cards and report listings.
- Use the responsive web app or the separate Expo mobile preview.

## Technology

- Next.js, React, TypeScript and Tailwind CSS for the web app
- Next.js route handlers and SQLite for the shared preview API
- React Native and Expo Router for the mobile app
- A shared, unit-tested TypeScript matching module

## Run the web app

Install Node.js 24, then run from the repository root

```powershell
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Page | Path |
| --- | --- |
| Browse rooms | [`/rooms`](http://localhost:3000/rooms) |
| Publish a room | [`/rooms/new`](http://localhost:3000/rooms/new) |
| Find compatible rooms | [`/match`](http://localhost:3000/match) |
| Find flatmates | [`/roommates`](http://localhost:3000/roommates) |

The server creates `.roomsetu-data/rooms.sqlite` on first use and adds fictional sample listings. Set `ROOMSETU_DATA_DIR` to use a different data directory.

## Run the mobile preview

Keep the web server running. In a second terminal, from the repository root

```powershell
Set-Location apps/mobile
npm ci
npm start
```

Open the Expo project in a compatible Expo Go installation or emulator. Choose **Browse live listings across India** on the welcome screen.

For a physical device, create `apps/mobile/.env` with your computer's reachable address

```text
EXPO_PUBLIC_ROOMSETU_API_URL=http://192.168.1.10:3000
```

Replace the example address with your own. Android emulators default to `http://10.0.2.2:3000`.

## Project layout

```text
app/                 Next.js pages and API routes
components/          Web UI components
apps/mobile/         Expo mobile app
lib/india/           Locations, data models and SQLite storage
lib/matching/        Scoring rules and unit tests
supabase/schema.sql  Earlier PostgreSQL schema
docs/                Product and setup notes
```

## Checks

From the repository root

```powershell
npx tsc --noEmit
node --test lib/matching/score.test.mjs
npm run build
```

For mobile checks, run `npx tsc --noEmit` and `npm run lint` inside `apps/mobile`.

## Preview limitations

The shared API uses a single SQLite server. The Supabase schema is not connected to it. Live accounts, phone verification, mutual likes, private chat, push notifications and moderation review remain pending. Published listing and flatmate details are public, so omit private contact information.

See [the India preview guide](docs/05-india-backend.md) for API details.

## License

The project is available under the [MIT License](LICENSE). Third-party components retain their respective licenses.
