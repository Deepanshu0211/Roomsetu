# Roomsetu mobile preview

This Expo app lives separately from the existing Next.js prototype. It uses the shared matching module in `lib/matching` at the repository root.

## Run locally

From the repository root, run

```powershell
Set-Location apps/mobile
npm ci
npm start
```

Open the project with a compatible Expo Go installation or an Android emulator. On macOS, you can also use an iOS simulator. The starter uses Expo SDK 58.

## Try the flow

1. Choose **Get started** and consent to the local demo.
2. Pick a role, enter fictional profile details and complete or skip the quiz.
3. Set your room details or search preferences, then browse and swipe.
4. Like a demo candidate who has already liked you to open a scripted match. Read the safety tips before entering chat.
5. Use Profile to edit details, pause visibility, export or delete local data.

## Preview limitations

The preview stores data on the device. Demo candidates, mutual likes and chat greetings are fictional. Phone OTP, Google sign-in, live Supabase persistence, real-time messaging and push notifications are not connected. Do not enter real personal information.

## Checks

```powershell
npx tsc --noEmit
npm run lint
```
