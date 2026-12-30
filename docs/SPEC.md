# Spec: Dig Ticket and Resident Notice Tracker (3-hour build)

Question it answers: is this crew cleared to dig today, and do the neighbors know?

## Build order
| Time | Slice | Done when |
|---|---|---|
| 0:00-0:15 | Plan mode | Plan approved |
| 0:15-1:00 | Types, date rules, `getStartBlockers()`, tests | Every rule below has a test |
| 1:00-1:40 | Sample data, saved state, dashboard list | Countdown and blockers show for each area |
| 1:40-2:30 | Area page: responses, notices, start and finish | "Start work" unlocks only when it should |
| 2:30-2:45 | Audit log, renew action | Every change is recorded |
| 2:45-3:00 | Click through, fix, commit | No way to start a blocked job |

**At 2:30 with the area page unfinished:** drop the add-area form and rely on the sample data. Never drop the tests.

## Must have
1. Dashboard of dig areas: status, days left on the ticket, blocker count, soonest expiry first
2. "Renew now" and "Stop digging" banners
3. Area page: record utility responses, move notices along, start and finish work
4. "Start work" locked, with every reason listed
5. Audit log per area
6. Simple form to add a dig area and its ticket
7. Sample data of 6 to 8 invented areas, covering: ready, waiting on a utility, conflict, no notice, renew soon, expired mid-job, done. Dates are relative to today so the demo never goes stale

## Data model
Dates are `YYYY-MM-DD` strings. `null` means no value.
- **DigArea**: id, name, town, homesAffected, digStartOn, crew | null, status (Planned, In Progress, Done), tickets[], notices[]
- **Ticket**: id, number, requestedOn, startOn (the excavation start date), responses[] of { utility, result (Pending, Marked, Clear, Conflict), respondedOn | null }
- **Notice**: id, type (Door hanger, Text), body, status (Draft, Approved, Delivered), deliveredOn | null
- **AuditEntry**: id, digAreaId, field, oldValue, newValue, changedAt (UTC timestamp)

## Rules
- A ticket is valid for 20 calendar days from its excavation start date (K.S.A. 66-1804(c)). No digging before that date
- An update must be requested by the 17th calendar day (Kansas 811 operator notice, https://ks.qcweb.occinc.com/), or earlier if a weekend or holiday would leave a gap
- Two full working days must pass between the request and digging (K.S.A. 66-1804(a)). Skip weekends and the holidays in K.S.A. 66-1802(w). The start date can be at most 20 days after the request
- An area is cleared when at least one ticket is unexpired, past its waiting period, and has every response Marked or Clear. A ticket with no responses listed is not cleared
- A Conflict on any unexpired ticket blocks work, even if another ticket is cleared
- "Start work" also needs a notice delivered at least 3 days earlier
- Renewing adds a new ticket with all responses Pending. The old one still counts until it expires
- In Progress with no cleared ticket: show "Stop digging"
- Every area shows a reminder that damage must be reported to the utility owner and to Kansas 811

New notices start from a built-in door hanger or text template filled from the area's own fields. No live AI calls.

## Decisions already made: tell me if one looks wrong
- **The ticket's start date is day 1.** The statute could be read as one day longer. This choice expires tickets sooner, which is the safe direction.
- **Three days' notice to residents** is my assumption, kept as a named constant.
- **No override button.** A supervisor override is a real need, but it needs logins to mean anything.

Copy these into `docs/ASSUMPTIONS.md`.

## Tests that matter most
- Ticket days 16, 17, 18, 20 and 21
- Each blocker alone, and several together
- Expired mid-job; renewed with responses still pending; renewed and cleared
- A waiting period that crosses a weekend

## Later, not in this build
AI-drafted notices (needs a server function and key), Spanish, drop bury queue, supervisor override, On Hold status, maps
