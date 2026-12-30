# AI notes

One entry per useful mistake: what was asked, what was wrong, how it was caught, the fix.
## Sample data froze on some dates
- **Asked for:** sample data relative to today, including a ticket that is due for renewal soon.
- **What was wrong:** Claude wrote a loop that moved the ticket's start date forward until its status was "due soon". Renewal deadlines move around weekends and holidays, so on some dates no start date gives that status and the loop never ended. It would have frozen the page on 14 dates over two years, including the day it was written, December 30, 2026.
- **How it was caught:** a test builds the sample data for every day of two years. It hung instead of finishing.
- **Fix:** the search now covers one ticket's life (20 days) and falls back to "due today" or "overdue".

## A blank date crashed the add-area form
- **Asked for:** a form that rejects bad dates.
- **What was wrong:** Claude assumed Zod skips a form-wide check when one field is already invalid. It doesn't for a blank date, so the waiting-period math ran on an empty string and threw an error.
- **How it was caught:** a test that submits the form with a missing date.
- **Fix:** the form-wide check stops early unless both dates are valid.
