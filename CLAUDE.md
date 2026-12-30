# Dig Ticket and Resident Notice Tracker

Shows whether a crew is cleared to dig today, and whether the neighbors have been told.
Spec: @docs/SPEC.md

## Stack
- Vite + React + TypeScript (strict), hosted on Vercel. Data in localStorage under `digtracker.v1`,
  with a "Reset to sample data" button.
- Vitest. Pre-approved: zod, react-hook-form, @hookform/resolvers.
  Ask before adding anything else.

## Commands
- `npm run dev` / `npm test` / `npm run lint` / `npx tsc -b` (type check) / `npm run build`
- Hooks lint each edited .ts/.tsx file and block `git commit` until lint, type check and tests pass.

## Code layout
- Business rules live in pure, tested functions in `src/lib/`. Components in `src/components/` stay thin.
- Validate all external or saved data with Zod before using it.
- Keep the UI plain, readable and keyboard accessible. Working beats pretty.

## Rules that matter here
- This is a 3-hour build, not counting hosting and the README. Follow the build order in the spec, tell me when a
  slice runs over, and don't build anything on the spec's "Later" list unless I ask.
- One function, `getStartBlockers()`, decides if work can start. It returns every reason, in plain English.
  The UI never re-implements that check.
- An unknown or missing response counts as not clear. Never default to safe.
- Legal timing values are named constants in one file, each with its source.
- Every change writes an append-only audit entry in the same state update.
- This demo does not replace calling 811. Say so in the app.
