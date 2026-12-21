# India-wide Roomsetu preview

The web app and the Expo India screens share a Next.js API and a persistent SQLite database. The older web routes remain available for reference.

## Start the web app

Use Node.js 24 from the repository root.

```powershell
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Browse at `/rooms`, publish at `/rooms/new`, find ranked rooms at `/match`, and search or publish flatmate profiles at `/roommates`.

The database is created on first use in `.roomsetu-data/rooms.sqlite`. Set `ROOMSETU_DATA_DIR` to use another directory. Twenty fictional listings are inserted once and marked Sample.

## Connect the mobile preview

Run the web server first. In `apps/mobile`, create a local `.env` with the reachable address of the web server, for example

```text
EXPO_PUBLIC_ROOMSETU_API_URL=http://192.168.1.10:3000
```

Replace the example address with your computer's address. Android emulators default to `http://10.0.2.2:3000`; other local simulators default to `http://localhost:3000`. Then run `npm ci` and `npm start` in `apps/mobile`. Open **Browse live listings across India** on the welcome screen.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/rooms` | Search by state, city, area and maximum rent; use `offset` for more results |
| POST | `/api/rooms` | Publish a listing |
| GET | `/api/rooms/:id` | Read a listing |
| POST | `/api/rooms/:id/flag` | Save a listing report |
| POST | `/api/matches` | Rank eligible listings using budget, location, date, preferences and vibe |
| GET / POST | `/api/roommates` | Read or publish flatmate search profiles |
| POST | `/api/roommates/match` | Rank people looking for a flat together |

All states and union territories are selectable. City and area fields accept any locality, including smaller towns. Matching considers up to 5,000 recent listings per city. Saved searches and swipes are stored on the current device.

## Scope and limitations

This is a single-server preview using SQLite. The earlier Supabase SQL file is not connected to this API. Live accounts, phone verification, mutual likes, private chat, push notifications and a moderation dashboard remain unimplemented. Reports are stored for later review. Listings and submitted household vibe answers are public, so omit private information.

A nationwide public launch requires those remaining features and infrastructure that supports the expected traffic. The current preview is intended for local testing.
