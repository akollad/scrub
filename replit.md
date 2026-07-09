# Scrub: Privacy Guard

A mobile app that strips EXIF/GPS metadata from photos and lets users apply visual blackout regions before sharing. Monetized via RevenueCat with a 3 free cleanings/day free tier.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/scrub-app run dev` — run the Expo mobile app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- Required env: none for local dev; see RevenueCat section below for payments

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Mobile: Expo (React Native), expo-router for file-based routing
- State: React Context + AsyncStorage (no backend DB needed)
- Image processing: expo-image-manipulator (strips EXIF on re-encode)
- Sharing: expo-sharing
- Payments: RevenueCat via react-native-purchases (stubbed — see below)
- Build: esbuild (API server)

## Where things live

- `artifacts/scrub-app/` — Expo mobile app
- `artifacts/scrub-app/app/` — screens (index, editor, paywall)
- `artifacts/scrub-app/context/ScrubContext.tsx` — all core state, EXIF logic, daily counter
- `artifacts/scrub-app/constants/colors.ts` — dark premium palette
- `artifacts/api-server/` — Express API server (minimal, not used by app yet)

## Architecture decisions

- **Frontend-only** — all state lives in React Context + AsyncStorage. No backend DB needed for this tool.
- **EXIF reading** — `expo-image-picker` with `exif: true` reads EXIF from the picked photo directly. No extra native libraries needed.
- **EXIF stripping** — `expo-image-manipulator` re-encodes the JPEG, which discards all metadata. Fast and works in Expo Go.
- **RevenueCat stubbed** — `isPro` is always false, `purchasePro()` shows an alert. Connect RevenueCat integration in Replit to enable real purchases.
- **Visual blackout** — drawn rectangles are stored as state and shown as overlays. In Expo Go, they aren't baked into the exported image (requires a native build for production).

## Product

- Pick a photo → see its embedded metadata highlighted in red/orange
- Hit "Purge All Data" → scan animation plays, EXIF is stripped, metadata turns green
- Optional: "Edit Visual" → draw black rectangles over sensitive areas
- "Share Secure Image" → native share sheet with the cleaned image
- Free tier: 3 cleanings/day. Paywall screen for Pro (RevenueCat-powered when connected).

## RevenueCat Setup

To enable real purchases:
1. Connect RevenueCat in the Replit integrations panel
2. Run `pnpm --filter @workspace/scripts exec tsx src/seedRevenueCat.ts` to create products
3. Set `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY`, `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY`, `EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY` env vars
4. Install `react-native-purchases` in `artifacts/scrub-app/`
5. Wire up `lib/revenuecat.tsx` using the pattern in the RevenueCat skill

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `expo-image-manipulator` and `expo-sharing` must match the Expo SDK version (`~14.0.8` for SDK 54).
- Visual blackout rects don't get baked into the output image in Expo Go — they're UI overlays only. A production native build would need `react-native-view-shot` or a native canvas library.
- `expo-media-library` is NOT used — EXIF data comes from `expo-image-picker` with `exif: true`.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See the `revenuecat` skill for RevenueCat integration setup
