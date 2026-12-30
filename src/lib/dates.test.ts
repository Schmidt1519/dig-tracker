import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, earliestDigOn, isWorkingDay, kansasToday } from './dates'

describe('date math', () => {
  it('crosses month, year and daylight saving boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2026-03-07', 2)).toBe('2026-03-09')
    expect(daysBetween('2026-10-31', '2026-11-02')).toBe(2)
    expect(daysBetween('2026-11-02', '2026-10-31')).toBe(-2)
  })
})

describe('kansasToday', () => {
  it('uses the Kansas date in the evening, when UTC is already tomorrow', () => {
    expect(kansasToday(new Date('2026-12-31T02:00:00Z'))).toBe('2026-12-30')
  })
  it('handles daylight saving time', () => {
    expect(kansasToday(new Date('2026-07-01T04:59:00Z'))).toBe('2026-06-30')
    expect(kansasToday(new Date('2026-07-01T05:00:00Z'))).toBe('2026-07-01')
  })
})

describe('isWorkingDay', () => {
  it('skips weekends', () => {
    expect(isWorkingDay('2026-10-02')).toBe(true)
    expect(isWorkingDay('2026-10-03')).toBe(false)
    expect(isWorkingDay('2026-10-04')).toBe(false)
  })
  it.each([
    ['New Year', '2027-01-01'],
    ['Memorial Day', '2026-05-25'],
    ['Independence Day', '2028-07-04'],
    ['Labor Day', '2026-09-07'],
    ['Thanksgiving', '2026-11-26'],
    ['day after Thanksgiving', '2026-11-27'],
    ['Christmas', '2026-12-25'],
  ])('skips %s', (_name, date) => {
    expect(isWorkingDay(date)).toBe(false)
  })
  it('also skips the weekday next to a holiday that falls on a weekend', () => {
    expect(isWorkingDay('2026-07-03')).toBe(false) // July 4, 2026 is a Saturday
    expect(isWorkingDay('2027-07-05')).toBe(false) // July 4, 2027 is a Sunday
    expect(isWorkingDay('2027-12-31')).toBe(false) // January 1, 2028 is a Saturday
  })
  it('treats Columbus Day as a working day, because the statute does not list it', () => {
    expect(isWorkingDay('2026-10-12')).toBe(true)
  })
})

describe('earliestDigOn', () => {
  it('waits two full working days, not counting the request day', () => {
    expect(earliestDigOn('2026-10-05')).toBe('2026-10-08') // Mon: Tue and Wed pass, dig Thu
  })
  it('does not count a weekend', () => {
    expect(earliestDigOn('2026-10-01')).toBe('2026-10-06') // Thu: Fri and Mon pass, dig Tue
    expect(earliestDigOn('2026-10-02')).toBe('2026-10-07') // Fri: Mon and Tue pass, dig Wed
  })
  it('does not count New Year or the weekend after it', () => {
    expect(earliestDigOn('2026-12-30')).toBe('2027-01-05')
  })
})
