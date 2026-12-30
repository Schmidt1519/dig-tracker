// Dates are plain `YYYY-MM-DD` strings. That format sorts correctly as text, so `<` and `>` work.
// All math runs in UTC, where every day is 24 hours, so daylight saving can't shift a result.
import { WAITING_WORKING_DAYS } from './constants'

const MS_PER_DAY = 86_400_000
const SUNDAY = 0
const MONDAY = 1
const THURSDAY = 4
const SATURDAY = 6

const toMs = (date: string): number => Date.parse(`${date}T00:00:00Z`)
const toDate = (ms: number): string => new Date(ms).toISOString().slice(0, 10)
const weekday = (date: string): number => new Date(toMs(date)).getUTCDay()

// Built once, because creating a formatter is slow.
const kansasFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const labelFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  weekday: 'short',
  month: 'short',
  day: 'numeric',
})

export function addDays(date: string, days: number): string {
  return toDate(toMs(date) + days * MS_PER_DAY)
}

/** Days from `from` to `to`. Negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((toMs(to) - toMs(from)) / MS_PER_DAY)
}

/**
 * Today's date in Kansas. `new Date().toISOString()` would give the UTC date, which is already
 * tomorrow during a Kansas evening, and could unlock a job a day early.
 */
export function kansasToday(now: Date = new Date()): string {
  const parts = kansasFormat.formatToParts(now)
  const part = (type: string) => parts.find((p) => p.type === type)?.value
  return `${part('year')}-${part('month')}-${part('day')}`
}

/** For example "Tue, Jan 5". */
export function formatDate(date: string): string {
  return labelFormat.format(toMs(date))
}

/** The nth Monday, Thursday and so on of a month. */
function nthWeekday(year: number, month: string, day: number, nth: number): string {
  const first = `${year}-${month}-01`
  return addDays(first, ((day - weekday(first) + 7) % 7) + (nth - 1) * 7)
}

function lastMondayOfMay(year: number): string {
  const lastDay = `${year}-05-31`
  return addDays(lastDay, -((weekday(lastDay) - MONDAY + 7) % 7))
}

/**
 * The seven holidays in K.S.A. 66-1802(w). They are calculated rather than listed, so the app
 * can't run past the end of a list and quietly treat a holiday as a working day.
 * https://ksrevisor.gov/statutes/chapters/ch66/066_018_0002.html
 */
function holidays(year: number): string[] {
  const thanksgiving = nthWeekday(year, '11', THURSDAY, 4)
  return [
    `${year}-01-01`,
    lastMondayOfMay(year),
    `${year}-07-04`,
    nthWeekday(year, '09', MONDAY, 1),
    thanksgiving,
    addDays(thanksgiving, 1),
    `${year}-12-25`,
  ]
}

/**
 * A holiday on a Saturday is often observed on Friday, and one on a Sunday on Monday. The statute
 * doesn't say, so we skip that weekday too. The wait can only get longer, which is the safe side.
 */
function observedOn(holiday: string): string {
  if (weekday(holiday) === SATURDAY) return addDays(holiday, -1)
  if (weekday(holiday) === SUNDAY) return addDays(holiday, 1)
  return holiday
}

const observedByYear = new Map<number, Set<string>>()

/** The days a year's holidays are observed on. Kept after the first call, since they never change. */
function observedHolidays(year: number): Set<string> {
  const known = observedByYear.get(year)
  if (known !== undefined) return known
  const observed = new Set(holidays(year).map(observedOn))
  observedByYear.set(year, observed)
  return observed
}

export function isWorkingDay(date: string): boolean {
  const day = weekday(date)
  if (day === SATURDAY || day === SUNDAY) return false
  const year = Number(date.slice(0, 4))
  // Next year is included because its New Year's Day can be observed on December 31.
  return !observedHolidays(year).has(date) && !observedHolidays(year + 1).has(date)
}

/**
 * The first day digging is allowed after a request: the day after two full working days have
 * passed. The request day itself does not count.
 */
export function earliestDigOn(requestedOn: string): string {
  let day = requestedOn
  let workingDays = 0
  while (workingDays < WAITING_WORKING_DAYS) {
    day = addDays(day, 1)
    if (isWorkingDay(day)) workingDays++
  }
  return addDays(day, 1)
}
