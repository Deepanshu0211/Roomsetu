<p align="center">
  <img src="docs/brand/roomsetu-icon.png" width="112" alt="Roomsetu logo">
</p>

<h1 align="center">Roomsetu</h1>

<p align="center">
  <b>Find your room. Find your people.</b><br>
  A web and mobile MVP for discovering rooms, flats and compatible flatmates across India.
</p>

<p align="center">
  <a href="#run-locally"><img src="https://img.shields.io/badge/Run_locally-87C334?style=for-the-badge&labelColor=111827&color=87C334" alt="Run locally"></a>
  <a href="#technology"><img src="https://img.shields.io/badge/Next.js-Web-111827?style=for-the-badge" alt="Next.js web"></a>
  <a href="#mobile-app"><img src="https://img.shields.io/badge/Expo-Mobile-111827?style=for-the-badge" alt="Expo mobile"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-111827?style=for-the-badge" alt="MIT license"></a>
</p>

<p align="center">
  <img src="docs/brand/roomsetu-preview.svg" width="900" alt="Illustration of Roomsetu room listings and a mobile flatmate swipe card">
</p>

<p align="center">
  <a href="#features">Features</a> &nbsp;·&nbsp;
  <a href="#run-locally">Run locally</a> &nbsp;·&nbsp;
  <a href="#mobile-app">Mobile</a> &nbsp;·&nbsp;
  <a href="#project-layout">Project layout</a>
</p>

<p align="center"><sub>India-wide search · Vibe-based matching · Web and mobile previews</sub></p>

## Why Roomsetu?

Students and young professionals often need to compare rent, location and move-in dates alongside everyday habits. Roomsetu brings those preferences together so people can browse listings and explore compatible flatmates.

## Features

### Browse rooms and flats
- **Explore across India** with state, city, area and budget filters.
- **Choose a property type** from rooms, flats, PGs and hostels.
- **Open listing cards** to see photos, rent, deposit, furnishing and availability.
- **Publish a vacancy** with its location, description and preferences.

<p align="center">
  <img src="webapp/frontend/public/modern-flat-living-room.jpg" width="380" alt="Living room photo used in the listing preview">
  <img src="webapp/frontend/public/flat-bedroom.jpg" width="380" alt="Bedroom photo used in the listing preview">
</p>
<p align="center"><sub>Example imagery from the listing catalogue.</sub></p>

### Match by lifestyle
- **Answer vibe questions** about sleep, food, cleanliness, guests, smoking, drinking, work hours, social mood and noise.
- **Set dealbreakers** to filter incompatible answers.
- **Compare scores and reasons** on ranked cards, including daytime and nighttime party preferences.
- **Swipe flatmate profiles** to save or pass, with an undo option.

### Web and mobile
- **Web app** built with Next.js and responsive layouts.
- **Mobile app** built with Expo Router and React Native.
- **Shared matching rules** with unit tests and a SQLite-backed preview API.

## Run locally

Install Node.js 24, then run from the repository root

```powershell
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Explore | Page |
| --- | --- |
| Browse listings | [Rooms](http://localhost:3000/rooms) |
| Publish a listing | [List a room](http://localhost:3000/rooms/new) |
| Rank rooms by vibe | [Match](http://localhost:3000/match) |
| Swipe flatmate profiles | [Flatmates](http://localhost:3000/roommates) |

The server creates `.roomsetu-data/rooms.sqlite` and adds fictional sample listings and profiles on first use. Set `ROOMSETU_DATA_DIR` to choose another data directory.

## Mobile app

Keep the web server running. In a second terminal, from the repository root

```powershell
Set-Location mobile-app
npm ci
npm start
```

For a running Android emulator, use

```powershell
npm run android
```

For a browser preview, use `npm run web`. Android emulators connect to the local API at `http://10.0.2.2:3000`. For a physical device, create `mobile-app/.env` with your computer's reachable address

```text
EXPO_PUBLIC_ROOMSETU_API_URL=http://192.168.1.10:3000
```

## Technology

| Layer | Tools |
| --- | --- |
| Web | Next.js, React, Tailwind CSS |
| Mobile | Expo, React Native, Expo Router |
| Backend | Next.js route adapters, TypeScript, SQLite |
| Matching | Shared TypeScript scoring module |

## Project layout

```text
webapp/
  frontend/          Web pages, components and public assets
    app/api/         HTTP route adapters
  backend/           API handlers, validation and SQLite storage
mobile-app/          Expo app and assets
shared/
  india/             Locations, quiz and data models
  matching/          Scoring rules and tests
supabase/            Earlier PostgreSQL schema
docs/                Product and setup notes
```

## Checks

```powershell
npx tsc --noEmit
node --test shared/matching/score.test.mjs
npm run build
```

For mobile checks, run `npx tsc --noEmit` and `npm run lint` inside `mobile-app`.

## Preview limitations

The API uses a local SQLite database. The PostgreSQL schema is not connected. Flatmate swipe saves last for the current search. Live accounts, phone verification, mutual likes, private chat, push notifications and moderation review remain planned work. Published details are public, so leave out private contact information.

See the [India preview guide](docs/05-india-backend.md) for API details.

## Roadmap

- Connect production authentication and persistent matches.
- Add private messaging, notifications and moderation workflows.
- Connect the PostgreSQL schema and expand listing management.

## License

[MIT](LICENSE) · Third-party components retain their respective licenses.
