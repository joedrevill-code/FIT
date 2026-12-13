# Fitness Tracker

Fitness Tracker is a private dashboard for logging health metrics, managing fitness goals, calculating and saving BMI results, following workouts, and organizing in-app reminders. The app uses Next.js App Router, TypeScript, Tailwind CSS, Lucide, Recharts, Framer Motion, Inter, Firebase Authentication, and Cloud Firestore.

## Local development

Install Node.js 22 or newer and run `npm ci`. Install Java 21 or newer to run the Firestore emulator.

### Work locally without a Firebase project

1. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_FIREBASE_EMULATORS=true`.
2. Run `npm run emulators` in one terminal and `npm run dev` in another.
3. Open http://localhost:3000 and create a username and password. You can skip profile setup and return to it later.

The app connects to the Authentication emulator on port 9099 and Firestore emulator on port 8080 in the `demo-fittrack` project. Emulator data is temporary by default. Keep both terminal processes running while using the app. You can export and import emulator data using the [Emulator Suite instructions](https://firebase.google.com/docs/emulator-suite/install_and_configure).

### Connect a Firebase project

1. Create a Firebase project, register a web app, and copy its web configuration.
2. Enable **Email/Password** under **Authentication → Sign-in method**. In **Authentication → Settings**, set the password policy minimum to eight characters and add authorized domains as needed.
3. Create the default Cloud Firestore database in production mode.
4. Set the following in `.env.local` and restart the dev server.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase web app API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Web configuration `authDomain` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase project ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Web configuration `appId` |
| `NEXT_PUBLIC_FIREBASE_EMULATORS` | `false` |

Deploy the included rules before signing up on the live project.

```sh
npx firebase login
npx firebase deploy --project YOUR_FIREBASE_PROJECT_ID --only firestore:rules,firestore:indexes
```

Firebase Auth enforces unique usernames through normalized internal identifiers and manages credentials and session persistence. All profile and feature data are stored under `users/{uid}`, with Firestore rules enforcing ownership and schema validation. Health records use local dates and allow one entry per day. Recurring reminder completions use a separate document per reminder and local occurrence date. Workout durations are stored in minutes. Dashboard stats come from saved records. The app reads small per-user collections and orders/filters them locally, so no composite indexes are currently required. Keep service account credentials out of client code and deployment variables. [Firebase Auth setup](https://firebase.google.com/docs/auth/web/password-auth) · [Firestore setup](https://firebase.google.com/docs/firestore/quickstart) · [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)

## Testing

```sh
npm run lint
npm run typecheck
npm test
npm run test:rules
npx playwright install chromium
npm run test:e2e
npm run build
```

Run the emulator-backed commands with ports 8080 and 9099 available. The rules suite checks authenticated writes, invalid schemas, and isolation across users. The Playwright suite launches the app against local emulators and uses new accounts. Set `PLAYWRIGHT_CHANNEL=chrome` or `msedge` if using a compatible browser already installed on the machine. Browser test screenshots go into `test-results/`.

## Deploy on Vercel

1. Push the project to a Git repository and import it into Vercel using the Next.js preset.
2. Set the four public Firebase web configuration variables, and set emulator mode to `false` in each deployment environment.
3. Deploy the Firestore rules to the matching Firebase project and add the Vercel domain to the project's authorized domains if needed.
4. Deploy, then create a test account and verify that a health record persists after signing out and signing in again. Redeploy after changing build-time environment variables. [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) · [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables)

The exercise guides in `public/images/exercises/` were created with the built-in image generation tool. The prompts specify full-body sports-education illustrations with start and finish positions where helpful, movement-specific posture and equipment, and uncluttered backgrounds. The workout session shows each guide alongside written steps and a rest timer set to 60, 90, or 120 seconds. [NASM Exercise Library](https://www.nasm.org/resource-center/exercise-library)

The BMI calculator uses standard adult screening categories. [CDC adult BMI categories](https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html)

