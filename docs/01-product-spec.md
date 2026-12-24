# RoomSetu — MVP product spec

## Goal

Help students and young professionals in Kanpur find a room or a compatible person to search for a flat with. The mobile-first experience uses swipe cards and explains each compatibility score.

## Roles

- **Host** lists a room or flat vacancy and describes its practical requirements and household lifestyle.
- **Seeker** searches for a room using a budget, preferred areas and move-in date.
- **Find flat together** lets a seeker discover other seekers with compatible plans and lifestyles.

## User flow

1. Sign in with phone OTP or Google. Phone verification is required before discovery. Provide consent, name, age, gender, occupation or college, photo and a short bio. Choose a role.
2. Complete the lifestyle quiz one card at a time. Show progress, allow skips and save answers. Each question offers an optional dealbreaker toggle. Food also asks whether non-vegetarian cooking is acceptable in the shared kitchen.
3. Set up a listing or search preferences. Hosts enter rent, deposit, area, furnishing, photos and availability date. Seekers enter a budget range, preferred areas and move-in date.
4. Browse ranked cards. Each shows a photo, compatibility score, rent or budget, area, two or three reasons for a match and the largest lifestyle difference when available. Swipe or tap to like or pass, undo the last swipe, and adjust filters.
5. A mutual like creates a match. Open the safety tips before the first chat, then exchange messages in the app. Send push notifications for new matches and messages. Do not display phone numbers in discovery or chat.
6. Edit profile, quiz and listing or preferences in settings. Pause visibility, export personal data or delete the account. Report and block from profiles and chats. Listings can be flagged for moderation. Optional ID or college-email verification can display a Verified badge.

## Matching behavior

Use city, area, budget overlap, date window, gender preferences and dealbreakers as eligibility checks. Respect women-only preferences. Rank eligible candidates by weighted lifestyle similarity on a 0–100 scale. Use ordinal distance for scales and a compatibility matrix for categories. Skipped answers do not contribute to the score; show limited information when too few answers are available.

## Visual direction

Use warm cream backgrounds, terracotta accents, dark readable text, rounded photo cards and large touch targets. Keep the quiz focused on one question per screen. Provide visible like, pass and undo buttons alongside gestures.

## MVP scope

Start with a Kanpur area dropdown and keep city and area data configurable. Use Expo with React Native and Supabase for the planned mobile implementation. Keep the existing Next.js prototype intact. Payments and a full moderation console are later additions.

## Assumptions

- RoomSetu is the working name because the requested name was a placeholder and the existing project uses it.
- Expo and Supabase are selected from the offered options for a TypeScript-based mobile app with a relational data model.
- Adults aged 18 and above are the initial audience for roommate discovery.
- A host can specify household lifestyle preferences for matching; seeker-to-seeker matching uses both profiles.
- The date tolerance and initial Kanpur area list will be configurable defaults.
