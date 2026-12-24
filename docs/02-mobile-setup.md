# Mobile MVP setup and product decisions

## Product decisions

- Start discovery in **Kanpur**. Keep cities and areas in shared configuration so they can be added later.
- Use three role choices: **Host**, **Seeker**, and **Find Flat Together**. A Host can list a vacancy and find a roommate for that place. Find Flat Together matches people who want to search for a place together.
- Require a verified phone before a profile appears in discovery. Offer Google sign-in. Never show phone numbers on profiles or in chat.
- Limit the first release to adults aged 18 and over. Treat ID and college email checks as optional verification badges.
- Apply location, area, budget overlap, gender preferences and move-in date window, then dealbreakers, before scoring lifestyle answers.
- Calculate the lifestyle score from the answers both people supplied. Skipped answers do not reduce compatibility. Show no numerical score if there are no shared answers.
- Create a private conversation only after a mutual like. Ask each person to acknowledge safety tips before their first chat.
- Keep payments, multi-city operations and a moderation dashboard outside the first release.

## User flow

1. A person reads the consent prompt, verifies their phone, and creates a profile with their name, age, gender, college or occupation, photo and short bio.
2. They choose Host, Seeker or Find Flat Together.
3. They answer one lifestyle question per screen. They can skip questions, mark dealbreakers, resume saved progress and edit answers later.
4. A Host adds vacancy details, rent, deposit, area, furnishing, photos and availability. A Seeker sets rent range, preferred areas and move-in date. A Find Flat Together user sets the budget, areas and date for a shared search.
5. The app filters unsuitable people or listings, ranks eligible cards by compatibility and shows the score, reasons and largest lifestyle difference when available.
6. People like, pass or undo on cards. A mutual like creates a match and opens in-app chat after the safety tips.
7. From settings, people edit their profile and preferences, pause discovery, export data or request deletion. Reports and blocks are available from profile and chat screens.

## Run the current local preview

Install Node.js 24. In a terminal at the repository root, start the existing web app and local SQLite API:

```powershell
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Keep this terminal running while using the mobile app.

In a second terminal, start Expo:

```powershell
Set-Location mobile-app
npm ci
npm start
```

Start an Android emulator first, then run `npm run android` from `mobile-app`. The current mobile preview reads live listings from the web API. Expo Go can preview the app without a store build.

## Supabase setup for the planned MVP

The current mobile preview uses device-local demo data and the web app's SQLite API. Supabase authentication, Postgres, Storage and Realtime are not connected yet.

When the Supabase integration stage is complete:

1. Create a Supabase project for local development.
2. Configure the supported phone OTP and Google providers in Supabase Auth.
3. Apply the versioned SQL migration and optional demo seed from the repository. Do not run seed data against a production project.
4. Add the project URL and publishable client key to `mobile-app/.env.local` using the variable names documented with that integration. Use placeholders in examples. Keep service role keys on a trusted server and out of the app.
5. Restart Expo after changing environment variables.

Never commit real credentials. The phone verification, provider configuration, migration and seed commands will be documented after they are implemented and checked.
