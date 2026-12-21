# Roomsetu project structure

The repository currently contains a Next.js prototype, the PostgreSQL schema and the standalone matching module. The mobile app layout below is proposed for the implementation step.

```text
Roomsetu_Reimagined/
├── app/                         # Existing Next.js prototype routes
├── components/                  # Existing web components
├── lib/
│   ├── matching/                # Existing scoring, types, config and tests
│   └── ...                      # Existing prototype helpers
├── apps/
│   └── mobile/                  # Planned Expo React Native app
│       ├── app/                 # Expo Router screens
│       │   ├── _layout.tsx      # App navigation and providers
│       │   ├── (onboarding)/
│       │   │   ├── sign-in.tsx
│       │   │   ├── role.tsx
│       │   │   ├── profile.tsx
│       │   │   ├── quiz.tsx
│       │   │   └── setup.tsx
│       │   ├── (tabs)/
│       │   │   ├── _layout.tsx
│       │   │   ├── discover.tsx
│       │   │   ├── matches.tsx
│       │   │   └── settings.tsx
│       │   └── chat/[matchId].tsx
│       ├── components/          # Cards, buttons and quiz controls
│       ├── features/            # Screen state and data operations
│       ├── lib/                 # Backend client and app helpers
│       ├── constants/           # Theme and city area options
│       └── package.json
├── supabase/
│   └── schema.sql              # Existing PostgreSQL schema
└── docs/                       # Product spec, matching and setup notes
```

## Organization decisions

- Keep the web prototype under `webapp/frontend` and the separate Expo app under `mobile-app`.
- Share the matching module with the mobile app. If package resolution requires it, move it into a workspace package and update the existing imports and tests together.
- Keep Kanpur area options in a city configuration so additional cities can be added later.
- Keep screen components focused on presentation and place data operations in feature modules.
- Add seed data and the run guide in their requested steps.

## Implementation order

1. Create the Expo app and onboarding screens, beginning with sign-in.
2. Build the quiz and listing or preference setup.
3. Connect discovery to the matching module and add swipe actions.
4. Add matches, chat, settings and trust features.
