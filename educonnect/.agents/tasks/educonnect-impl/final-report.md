# EduConnect Implementation Report

## Overview

EduConnect is a cross-platform mobile education application built with Expo (React Native). It connects students, teachers, and administrators on a single platform, offering course streaming, live classes, AI-assisted tutoring, exam management, hostel listings, a peer marketplace, university search, payment processing, and push notifications. The backend is powered by Supabase (PostgreSQL + Auth + Storage) and the app targets Android and iOS via Expo Go or native builds.

---

## Files Created

### Infrastructure & Config

| File | Description |
|------|-------------|
| `app.json` | Expo project configuration — app name, slug, icons, and plugin declarations. |
| `package.json` | NPM manifest listing all runtime and dev dependencies. |
| `tsconfig.json` | TypeScript compiler options scoped to the Expo/React Native environment. |
| `eslint.config.js` | ESLint flat-config extending the Expo recommended rule set. |
| `expo-env.d.ts` | Ambient TypeScript declarations for Expo's auto-generated environment types. |
| `.gitignore` | Git ignore rules covering node_modules, .expo, build artefacts, and secrets. |
| `.vscode/extensions.json` | Recommended VS Code extensions for the project. |
| `.vscode/settings.json` | Workspace-level VS Code settings (formatter, TypeScript SDK path). |
| `src/global.css` | Global CSS loaded by Expo's NativeWind/web integration. |
| `src/constants/theme.ts` | Centralised colour palette, font sizes, spacing, and border radii. |
| `src/lib/supabase.ts` | Supabase client initialisation — holds the project URL and anon key constants. |
| `src/lib/supabase-schema.sql` | Full PostgreSQL schema (tables, RLS policies, storage buckets) to run in Supabase SQL Editor. |
| `src/lib/database.types.ts` | Auto-generated TypeScript types that mirror the Supabase database schema. |
| `src/lib/api.ts` | Thin API helpers that wrap common Supabase queries for reuse across screens. |
| `src/types/vendor.d.ts` | Third-party module declarations for packages that lack official type definitions. |
| `scripts/reset-project.js` | Utility script to wipe Expo cache and reset the project to a clean state. |
| `AGENTS.md` | Agent workflow documentation used by the Kiro agentic system. |
| `README.md` | Project README with setup and run instructions. |
| `src/app/_layout.tsx` | Root Expo Router layout — wraps the app in `AuthProvider` and `NotificationProvider`. |
| `src/app/index.tsx` | Entry-point screen that redirects to login or the appropriate portal based on role. |

### Auth Screens

| File | Description |
|------|-------------|
| `src/app/(auth)/_layout.tsx` | Stack navigator layout for the authentication flow. |
| `src/app/(auth)/login.tsx` | Email/password login screen with Supabase Auth sign-in. |
| `src/app/(auth)/register.tsx` | Registration screen that creates a Supabase user and inserts a profile row. |
| `src/app/(auth)/forgot-password.tsx` | Password-reset screen that sends a Supabase magic-link/reset email. |

### Shared Components

| File | Description |
|------|-------------|
| `src/components/ui/Button.tsx` | Reusable themed button with loading and disabled states. |
| `src/components/ui/Input.tsx` | Styled text input with label, error message, and secure-text support. |
| `src/components/ui/Card.tsx` | Surface card component with consistent shadow and border radius. |
| `src/components/ui/Badge.tsx` | Small label pill for status tags and category indicators. |
| `src/components/ui/Avatar.tsx` | Circular avatar image with fallback initials. |
| `src/components/ui/SearchBar.tsx` | Debounced search input wired to the `useSearch` hook. |
| `src/components/ui/LoadingSpinner.tsx` | Full-screen and inline activity indicator. |
| `src/components/ui/EmptyState.tsx` | Illustrated empty-state placeholder with optional action button. |
| `src/components/ui/ErrorBoundary.tsx` | React error boundary that catches render errors and shows a fallback UI. |
| `src/components/ui/VideoPlayer.tsx` | Expo AV-based video player with play/pause and progress controls. |
| `src/components/ui/AudioPlayer.tsx` | Expo AV-based audio player for lesson audio files. |
| `src/components/ui/PaywallModal.tsx` | Modal shown when a student tries to access paid content without a subscription. |
| `src/components/ui/collapsible.tsx` | Animated collapsible section used in course outlines and FAQs. |
| `src/components/ui/index.ts` | Barrel export for all UI components. |
| `src/components/app-tabs.tsx` | Bottom tab bar component with role-based tab configuration (native). |
| `src/components/app-tabs.web.tsx` | Web-specific tab bar variant. |
| `src/components/animated-icon.tsx` | Animated icon wrapper using Reanimated (native). |
| `src/components/animated-icon.web.tsx` | Web variant of the animated icon. |
| `src/components/animated-icon.module.css` | CSS module for the web animated-icon variant. |
| `src/components/external-link.tsx` | Pressable that opens URLs in the system browser via `expo-linking`. |
| `src/components/hint-row.tsx` | Icon + text hint row used in onboarding and empty states. |
| `src/components/themed-text.tsx` | Text component that automatically applies the current theme colour. |
| `src/components/themed-view.tsx` | View component that applies themed background colour. |
| `src/components/web-badge.tsx` | "Open in browser" badge shown on web platform. |
| `src/context/AuthContext.tsx` | React context that exposes the current user, role, and auth actions app-wide. |
| `src/context/NotificationContext.tsx` | React context managing push-notification state and unread counts. |

### Hooks

| File | Description |
|------|-------------|
| `src/hooks/useAuth.ts` | Convenience hook to consume `AuthContext` values. |
| `src/hooks/useCourses.ts` | Fetches, filters, and manages course and lesson data via Supabase. |
| `src/hooks/useExams.ts` | Loads exam questions, submits answers, and returns scored results. |
| `src/hooks/useLiveClasses.ts` | Retrieves scheduled live classes and handles join/leave actions. |
| `src/hooks/useNotifications.ts` | Registers push tokens and fetches in-app notification records. |
| `src/hooks/usePayment.ts` | Initiates Paystack WebView checkout and records payment rows in Supabase. |
| `src/hooks/useSearch.ts` | Debounced full-text search hook used by the global search screen. |
| `src/hooks/use-color-scheme.ts` | Returns the device colour scheme (light/dark) for native. |
| `src/hooks/use-color-scheme.web.ts` | Web variant of the colour-scheme hook. |
| `src/hooks/use-theme.ts` | Returns the full theme token set for the active colour scheme. |

### Student Portal

| File | Description |
|------|-------------|
| `src/app/(student)/_layout.tsx` | Tab navigator layout for the student portal with bottom tabs. |
| `src/app/(student)/dashboard.tsx` | Student home screen showing enrolled courses, upcoming classes, and announcements. |
| `src/app/(student)/courses.tsx` | Browse and filter all available courses with enrolment CTA. |
| `src/app/(student)/courses/[id].tsx` | Course detail page showing description, lessons list, and enrolment status. |
| `src/app/(student)/courses/[id]/lessons/[lessonId].tsx` | Individual lesson viewer — renders video, audio, or PDF content. |
| `src/app/(student)/exams.tsx` | Lists available exams for the student's enrolled courses. |
| `src/app/(student)/exams/[id].tsx` | Timed exam screen with MCQ/short-answer questions and answer submission. |
| `src/app/(student)/exams/results/[attemptId].tsx` | Exam result screen showing score, correct answers, and explanations. |
| `src/app/(student)/live-classes/index.tsx` | Upcoming and ongoing live class listings for the student. |
| `src/app/(student)/live-classes/[id].tsx` | Live class detail and join screen (links to meeting URL). |
| `src/app/(student)/ai-assistant.tsx` | Conversational AI tutor screen backed by OpenAI Chat Completions API. |
| `src/app/(student)/marketplace.tsx` | Peer marketplace listing books, notes, and second-hand items for sale. |
| `src/app/(student)/marketplace/[id].tsx` | Marketplace item detail with seller contact and purchase flow. |
| `src/app/(student)/hostels.tsx` | Hostel listings with filtering by location and price range. |
| `src/app/(student)/hostels/[id].tsx` | Hostel detail screen with photos, amenities, and booking form. |
| `src/app/(student)/native-languages.tsx` | Browse courses and content available in Nigerian native languages. |
| `src/app/(student)/native-languages/[id].tsx` | Individual native-language course or content viewer. |
| `src/app/(student)/university-search.tsx` | Search and explore Nigerian universities with key facts. |
| `src/app/(student)/university-search/[id].tsx` | University detail page with departments, entry requirements, and links. |
| `src/app/(student)/search.tsx` | Global search screen across courses, users, and marketplace items. |
| `src/app/(student)/notifications.tsx` | Student in-app notification inbox with read/unread state. |
| `src/app/(student)/payments.tsx` | Payment history and subscription management for the student. |
| `src/app/(student)/profile.tsx` | Student profile editor — avatar, bio, and account settings. |
| `src/app/explore.tsx` | Public explore page (accessible before login) showing featured content. |

### Teacher Portal

| File | Description |
|------|-------------|
| `src/app/(teacher)/_layout.tsx` | Tab navigator layout for the teacher portal. |
| `src/app/(teacher)/dashboard.tsx` | Teacher home screen with course stats, enrolment counts, and earnings summary. |
| `src/app/(teacher)/upload-lesson.tsx` | Form to upload a new lesson (title, description, video/audio/PDF) to Supabase Storage. |
| `src/app/(teacher)/upload-question.tsx` | Form to create exam questions (MCQ or short-answer) linked to a course. |
| `src/app/(teacher)/schedule-class.tsx` | Form to schedule a live class with date, time, and meeting-link fields. |
| `src/app/(teacher)/my-content.tsx` | Lists all lessons and questions the teacher has created, with edit/delete actions. |
| `src/app/(teacher)/students.tsx` | Lists students enrolled in the teacher's courses with progress indicators. |

### Admin Portal

| File | Description |
|------|-------------|
| `src/app/(admin)/_layout.tsx` | Drawer/tab navigator layout for the admin portal. |
| `src/app/(admin)/dashboard.tsx` | Admin overview dashboard with platform-wide metrics and recent activity. |
| `src/app/(admin)/users.tsx` | User management screen — view, role-change, and suspend accounts. |
| `src/app/(admin)/courses.tsx` | Course moderation — approve, reject, or remove courses. |
| `src/app/(admin)/exams.tsx` | Platform-wide exam management and result oversight. |
| `src/app/(admin)/live-classes.tsx` | Monitor and manage all scheduled live classes. |
| `src/app/(admin)/payments.tsx` | Payment transaction log with refund and dispute resolution actions. |
| `src/app/(admin)/notifications.tsx` | Compose and broadcast push notifications to user segments. |
| `src/app/(admin)/universities.tsx` | CRUD management for the university directory. |
| `src/app/(admin)/hostels.tsx` | Hostel listing moderation and approval queue. |
| `src/app/(admin)/marketplace.tsx` | Marketplace listing moderation — flag and remove inappropriate posts. |
| `src/app/(admin)/ads.tsx` | Ad campaign management — create, schedule, and track sponsored content. |
| `src/app/(admin)/settings.tsx` | Platform-wide configuration — feature flags, pricing, and policies. |

---

## Credentials Required

### Supabase

- **File:** `src/lib/supabase.ts`
- Replace `YOUR_SUPABASE_URL` with your project URL and `YOUR_SUPABASE_ANON_KEY` with your anon/public key.
- Find both values at **https://app.supabase.com → Project Settings → API**.

### OpenAI

- **File:** `src/app/(student)/ai-assistant.tsx`
- Replace `YOUR_OPENAI_API_KEY` with a key from **https://platform.openai.com/api-keys**.
- ⚠️ **WARNING:** Never commit API keys to source control. For production, proxy all OpenAI calls through a backend service and read the key from a server-side environment variable.

### Paystack

- **File:** `src/hooks/usePayment.ts`
- Replace `YOUR_PAYSTACK_PUBLIC_KEY` with your public key from **https://dashboard.paystack.com/#/settings/developers**.

---

## Database Setup

1. Open **https://app.supabase.com** and select your project.
2. Navigate to **SQL Editor**.
3. Paste the full contents of `src/lib/supabase-schema.sql` into the editor.
4. Click **Run**.

This creates all required tables (users, courses, lessons, exams, questions, attempts, live_classes, notifications, payments, hostels, marketplace_items, universities, ads), enables Row Level Security on each table, and sets up the `lessons` and `avatars` storage buckets.

---

## Running the App

```bash
cd educonnect
npx expo start
```

Scan the QR code with the **Expo Go** app (iOS or Android) for JS-only features.

For full native module support (file picker, push notifications, payments), build a development client:

```bash
npx expo run:android
# or
npx expo run:ios
```

---

## Known Limitations

- **AI Assistant key is client-side.** The OpenAI API key is currently a placeholder called directly from the app. For production, proxy requests through a backend (e.g., a Supabase Edge Function) and keep the key server-side only.
- **Paystack checkout via WebView.** Payments open an in-app WebView to the Paystack hosted page. Always verify payment success server-side via Paystack webhooks before granting access to paid content.
- **Date/time fields use plain TextInput.** Native date/time pickers require additional native modules not available in Expo Go; all date/time inputs accept manual entry in `YYYY-MM-DD HH:MM` format.
- **File uploads go directly to Supabase Storage.** Ensure the `lessons` and `avatars` storage buckets exist in your Supabase project and that their RLS policies allow authenticated uploads. Large file uploads from low-bandwidth connections may time out.
- **Push notifications require a physical device.** Expo push tokens cannot be generated on simulators or emulators; test notification flows on a real device.
