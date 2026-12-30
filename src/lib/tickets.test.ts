import { describe, expect, it } from 'vitest'
import { addDays, earliestDigOn } from './dates'
import { makeTicket } from './testData'
import { expiresOn, getRenewalStatus, getTicketProblems, renewBy, ticketDay } from './tickets'

const ticket = makeTicket()

describe('ticket days', () => {
  it.each([
    [16, '2026-10-20', 'due soon', true],
    [17, '2026-10-21', 'due today', true],
    [18, '2026-10-22', 'overdue', true],
    [20, '2026-10-24', 'overdue', true],
    [21, '2026-10-25', 'expired', false],
  ])('day %i (%s): renewal is %s, usable is %s', (day, date, status, usable) => {
    expect(ticketDay(ticket, date)).toBe(day)
    expect(getRenewalStatus(ticket, date)).toBe(status)
    expect(getTicketProblems(ticket, date).length === 0).toBe(usable)
  })

  it('counts from the start date, not the request date', () => {
    expect(ticketDay(ticket, ticket.startOn)).toBe(1)
    expect(expiresOn(ticket)).toBe('2026-10-24')
  })

  it('says nothing about renewal early on', () => {
    expect(getRenewalStatus(ticket, '2026-10-18')).toBe('none')
    expect(getRenewalStatus(ticket, '2026-10-19')).toBe('due soon')
  })
})

describe('renewBy', () => {
  it('is day 17 when the new ticket can take over in time', () => {
    expect(renewBy(ticket)).toBe('2026-10-21')
  })
  it('moves earlier when a weekend would leave a gap', () => {
    expect(renewBy(makeTicket({ startOn: '2026-10-06' }))).toBe('2026-10-21') // day 17 is Thu
    expect(renewBy(makeTicket({ startOn: '2026-10-07' }))).toBe('2026-10-22') // day 17 is Fri
  })
  it('never leaves a gap and is never after day 17, for any start date in a year', () => {
    for (let i = 0; i < 366; i++) {
      const t = makeTicket({ startOn: addDays('2026-10-01', i) })
      expect(ticketDay(t, renewBy(t))).toBeLessThanOrEqual(17)
      expect(earliestDigOn(renewBy(t)) <= addDays(expiresOn(t), 1)).toBe(true)
    }
  })
})
