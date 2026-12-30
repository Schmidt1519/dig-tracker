# Dig Ticket and Resident Notice Tracker

Is this crew cleared to dig today, and do the neighbors know? This app tracks 811 tickets, utility responses and resident notices for each dig area. "Start work" stays locked until everything checks out.

**Unofficial demo built from public information. Not affiliated with any internet provider.** All areas, crews, tickets and notices are invented.

**This demo does not replace calling 811.** Always contact Kansas 811 before you dig.

![The dashboard with eight dig areas. A red banner says one crew must stop digging, and a yellow banner lists tickets to renew.](docs/screenshot.png)

## What it shows

- **Dashboard:** every dig area with its status, days left on the ticket and blockers, soonest expiry first
- **Banners:** crews that must stop digging, and tickets to renew
- **Area page:** record utility responses, renew a ticket, draft and deliver resident notices, and start or finish work
- **Audit log:** what changed, from what, to what, and when

To see it work, open Mill Street North and set Gas to "Marked". "Start work" unlocks. Start the job, then set Water to "Conflict", and the app tells the crew to stop.

## When a crew can start

| Rule | Source |
|---|---|
| Two full working days have passed since the ticket was requested. Weekends and seven holidays don't count | [K.S.A. 66-1804(a)](https://ksrevisor.gov/statutes/chapters/ch66/066_018_0004.html), [66-1802(w)](https://ksrevisor.gov/statutes/chapters/ch66/066_018_0002.html) |
| The ticket's excavation start date has arrived, and its 20 days aren't over | [K.S.A. 66-1804(c)](https://ksrevisor.gov/statutes/chapters/ch66/066_018_0004.html) |
| Every utility on the ticket answered "Marked" or "Clear" | This app's rule |
| No ticket that is still valid has a conflict, including a renewal | This app's rule |
| Residents were told at least 3 days ago | This app's assumption |

If a response is missing, undated or dated in the future, it counts as not clear. The app lists every reason a job is blocked, not just the first.

A crew that is already digging must stop if its ticket expires or a utility reports a conflict.

**Renewals:** Kansas 811 asks for updates by day 17. The app moves that deadline earlier when a weekend or holiday would leave a gap between the old ticket and the new one.

## What it can't do

- It doesn't contact Kansas 811, utilities or residents. It only records what someone enters.
- The rules are one person's reading of public sources, not legal advice.
- Everything is saved in one browser. Crews and the office can't share it, and there are no logins.
- Anyone using that browser can edit its saved data, so the audit log isn't proof of what happened.
- Responses and deliveries get the date they are recorded. They can't be backdated.

A version for real crews would need a shared database, logins, and the same checks on a server.

## Run it

Built and tested with Node 24.

```
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Runs the tests |
| `npm run lint` | Checks code style |
| `npm run build` | Type checks and builds the site |

Sample dates are relative to today. Once you change something they stop moving, and "Reset to sample data" brings them up to date.

## How it's built

Vite, React and TypeScript, with Zod to check saved data and the add-area form. There is no backend and there are no AI calls.

- **`src/lib/blockers.ts`** is the only place that decides whether digging is allowed. The screens show its reasons and never repeat the checks.
- **`src/lib/store.ts`** handles every change. It rechecks the blockers before starting work and writes the audit entry in the same update.
- **`src/lib/constants.ts`** holds each legal or policy number with its source.

More detail:

- [docs/ASSUMPTIONS.md](docs/ASSUMPTIONS.md): each judgment call, and why
- [docs/AI_NOTES.md](docs/AI_NOTES.md): mistakes the AI made while building this, and how they were caught
- [docs/SPEC.md](docs/SPEC.md): the plan
