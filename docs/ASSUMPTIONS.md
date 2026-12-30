# Assumptions

One line each: the question, the choice, and why.

## Ticket timing
- **When do the 20 days start?** On the ticket's excavation start date, not the request date. K.S.A. 66-1804(c) says "valid for 20 calendar days after the excavation start date". The first spec used the request date.
- **Is the start date day 1?** Yes, so the last valid day is the start date plus 19. The statute could be read as one day longer. This is the safe direction.
- **Can a crew dig before the ticket's start date?** No, even if the waiting period is over.
- **When is the renewal deadline?** Day 17, from Kansas 811's operator notice. It is not in the statute. It moves earlier when a weekend or holiday would leave a gap between the old ticket and the new one.
- **When does the renewal banner appear?** Two days before that deadline. My choice.
- **What is a working day?** Monday to Friday except the seven holidays in K.S.A. 66-1802(w). The request day doesn't count.
- **What if a holiday falls on a weekend?** The weekday it is observed on is skipped too. The statute doesn't say. This can only lengthen the wait.
- **Which time zone is "today"?** Central. A few western Kansas counties use Mountain time, so for them the date changes an hour early.

## Clearance
- **Does a renewal replace the old ticket?** No. The old one counts until it expires, and pending responses on the renewal don't block work.
- **What if the renewal has a conflict?** It blocks work even while the old ticket is valid, because it is new information about what is in the ground.
- **What if a ticket lists no utilities, or a response has no date, a future date, or a date before the ticket?** It does not count as clear.
- **How much notice do residents need?** Three days. My assumption, not a legal rule.
- **Can a supervisor override a blocker?** No. It is a real need, but it needs logins to mean anything.
- **Does a missing crew block work?** No. The crew is shown for information only.

## The app
- **When can a ticket be renewed?** Only once the renewal banner shows. K.S.A. 66-1804(e) limits repeated requests.
- **What does "Record renewal request" do?** It records a request already made with Kansas 811. The app contacts nobody.
- **What start date does a renewal get?** The earliest legal day, two full working days after today.
- **What date do responses and deliveries get?** The day they are recorded. There is no way to backdate them.
- **Can a finished job be changed?** No, so its record stays as it was.
- **Can work be finished while "Stop digging" shows?** Yes. Finishing ends digging, so it is always safe.
- **When does the sample data refresh?** Each new day, until someone makes a change. After that, "Reset to sample data" brings the dates back up to date.
- **What if the saved data can't be read?** The app says so, shows sample data, and keeps a copy of the old data in the browser on the next save.
- **Why no `react-hook-form`?** There is one short form, and Zod already checks it.
