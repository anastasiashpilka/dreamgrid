# DreamGrid — AI Vision Board & Life Planner

A React Native mobile app for building AI-powered vision boards, tracking goals, and visualizing life balance. Built with Expo, Supabase, and AI image generation.

## Features

- **AI Vision Boards** — Generate images with FLUX.1-schnell via HuggingFace Inference API and arrange them in a customizable grid
- **Goal Trackers** — Financial targets, checklists, and notes linked directly to board slots
- **Balance Wheel** — Radar chart visualizing progress across life categories
- **Weekly Activity** — 7-day activity overview
- **Achievement Cards** — Celebrate milestones with animated completion overlays
- **Template Gallery** — Starter board templates for quick setup
- **Dark / Light theme** — Manual toggle, persisted across sessions
- **Offline-first** — SQLite local storage synced to Supabase in the background
- **Auth** — Email/password, magic link via Supabase Auth

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Expo SDK 54 + React Native 0.81.5 |
| Navigation | Expo Router v6 (file-based) |
| Backend | Supabase (PostgreSQL + Auth + Storage) |
| Local DB | expo-sqlite (offline-first) |
| AI Images | HuggingFace Inference API — FLUX.1-schnell (black-forest-labs) |
| AI Features | Google Gemini (via `@google/genai`) |
| Animations | react-native-reanimated v4 |
| Bottom Sheet | @gorhom/bottom-sheet v5 |
| Gradients | expo-linear-gradient |
| Language | TypeScript |

## Getting Started

### Prerequisites

- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator / Android Emulator or Expo Go on device
- A [Supabase](https://supabase.com) project

### Installation

```bash
git clone https://github.com/anastasiashpilka/dreamgrid.git
cd dreamgrid
npm install
```

### Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
EXPO_PUBLIC_HF_TOKEN=your_huggingface_token  # required for AI image generation
EXPO_PUBLIC_AISTUDIO_API_KEY=your_gemini_key # optional
```

### Database Setup

Run the schema in your Supabase SQL Editor:

1. Open your Supabase project → SQL Editor
2. Paste and run the contents of [`supabase-schema.sql`](./supabase-schema.sql)
3. If you see a `PGRST205` error later: Dashboard → API → Schema cache → Reload

### Run

```bash
# Start the dev server
npx expo start

# iOS
npx expo start --ios

# Android
npx expo start --android
```

### Type Check

```bash
npx tsc --noEmit
```

## Project Structure

```
app/
  _layout.tsx          # Root: GestureHandlerRootView + ThemeProvider + AuthProvider
  (auth)/              # Login / Sign-up screens
  (tabs)/              # Bottom tabs: Visions · Trackers · Stats · Account
  board/[id].tsx       # Board detail (slides over tabs)

components/
  AIModal.tsx          # Image generation modal (HuggingFace FLUX.1-schnell, 2 variants)
  BalanceWheel.tsx     # Radar chart (pure RN, trig-based)
  SlotBottomSheet.tsx  # Slot interaction sheet (gorhom)
  TrackerCard.tsx      # Financial / checklist / notes tracker
  BoardListCard.tsx    # Hero card for Visions list
  SuccessOverlay.tsx   # Animated gold checkmark at 100% completion
  WeeklyActivity.tsx   # 7-day activity dots
  ui/                  # Button, Card, Input, ProgressBar (Reanimated)

context/
  AuthContext.tsx      # Sign up / in / magic link / sign out
  ThemeContext.tsx     # Dark/light toggle, AsyncStorage

hooks/
  useVisions.ts        # VisionBoard[] CRUD + optimistic updates
  useTrackers.ts       # GoalTracker[] CRUD

lib/
  supabase.ts          # Supabase client
  types.ts             # Shared TypeScript types

constants/
  Theme.ts             # Palette, Spacing, Radius, FontSize, getColors()
```

## Key Design Decisions

- **Offline-first**: SQLite is the source of truth on device; Supabase syncs in background without blocking the UI
- **Optimistic updates**: mutations update local state immediately before hitting the server
- **AI image generation**: HuggingFace Inference API with FLUX.1-schnell model — generates 2 variants per prompt, saved locally via expo-file-system; requires `EXPO_PUBLIC_HF_TOKEN`
- **Typed routes**: `experiments.typedRoutes: true` — use `router.push('/board/id' as Href)` for new routes not yet in the generated union

## License

MIT
