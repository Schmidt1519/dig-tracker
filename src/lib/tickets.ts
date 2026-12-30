import { LAST_UPDATE_DAY, RENEW_WARNING_DAYS, TICKET_LIFE_DAYS } from './constants'
import { addDays, daysBetween, earliestDigOn, formatDate } from './dates'
import type { DigArea, Ticket, UtilityResponse } from './schemas'

/** Which day of its life the ticket is on. The start date is day 1. */
export function ticketDay(ticket: Ticket, today: string): number {
  return daysBetween(ticket.startOn, today) + 1
}

/** The last day the ticket can be used. */
export function expiresOn(ticket: Ticket): string {
  return addDays(ticket.startOn, TICKET_LIFE_DAYS - 1)
}

export function isExpired(ticket: Ticket, today: string): boolean {
  return today > expiresOn(ticket)
}

/** The ticket that lasts longest, or undefined if there are none. */
export function latestTicket(area: DigArea): Ticket | undefined {
  return area.tickets.toSorted((a, b) => expiresOn(b).localeCompare(expiresOn(a)))[0]
}

/**
 * The last day to request a renewal. Normally this is day 17. When day 17 is close to a weekend
 * or holiday, the new ticket's two working days would end after this ticket expires and the crew
 * would have to stop, so we step back to the last day that leaves no gap.
 */
export function renewBy(ticket: Ticket): string {
  const firstUncoveredDay = addDays(expiresOn(ticket), 1)
  let day = addDays(ticket.startOn, LAST_UPDATE_DAY - 1)
  while (earliestDigOn(day) > firstUncoveredDay) day = addDays(day, -1)
  return day
}

export type RenewalStatus = 'none' | 'due soon' | 'due today' | 'overdue' | 'expired'

export function getRenewalStatus(ticket: Ticket, today: string): RenewalStatus {
  const deadline = renewBy(ticket)
  if (isExpired(ticket, today)) return 'expired'
  if (today > deadline) return 'overdue'
  if (today === deadline) return 'due today'
  if (today >= addDays(deadline, -RENEW_WARNING_DAYS)) return 'due soon'
  return 'none'
}

/**
 * Why one utility's response does not clear the ticket, or null if it does.
 * Only a dated Marked or Clear passes. Anything else is treated as not clear.
 */
function getResponseProblem(ticket: Ticket, response: UtilityResponse, today: string): string | null {
  const { utility, result, respondedOn } = response
  const prefix = `Ticket ${ticket.number}: `
  if (result === 'Conflict') return `${prefix}${utility} reported a conflict.`
  if (result === 'Pending') return `${prefix}waiting on ${utility} to respond.`
  if (respondedOn === null) return `${prefix}${utility} is recorded as ${result} with no response date.`
  if (respondedOn > today) return `${prefix}${utility}'s response is dated in the future.`
  if (respondedOn < ticket.requestedOn) return `${prefix}${utility}'s response is dated before the ticket.`
  return null
}

/** Conflicts reported on this ticket, in plain English. */
export function getConflicts(ticket: Ticket, today: string): string[] {
  return ticket.responses
    .filter((response) => response.result === 'Conflict')
    .map((response) => getResponseProblem(ticket, response, today))
    .filter((problem) => problem !== null)
}

/** Every reason this ticket can't be dug on today. An empty list means it is clear. */
export function getTicketProblems(ticket: Ticket, today: string): string[] {
  const name = `Ticket ${ticket.number}`
  // Nothing else about an expired ticket matters: it needs replacing.
  if (isExpired(ticket, today)) return [`${name} expired after ${formatDate(expiresOn(ticket))}.`]

  const problems: string[] = []
  const waitEndsOn = earliestDigOn(ticket.requestedOn)

  if (ticket.requestedOn > today) {
    problems.push(`${name} has a request date in the future.`)
  }
  if (today < waitEndsOn && waitEndsOn > ticket.startOn) {
    problems.push(
      `${name}: two full working days have not passed since the request. Digging can start ${formatDate(waitEndsOn)}.`,
    )
  } else if (today < ticket.startOn) {
    problems.push(`${name} does not allow digging until ${formatDate(ticket.startOn)}.`)
  }

  // Checked on its own because `every` and `some` say "fine" for an empty list.
  if (ticket.responses.length === 0) {
    problems.push(`${name} lists no utilities, so nothing is confirmed clear.`)
  }
  for (const response of ticket.responses) {
    const problem = getResponseProblem(ticket, response, today)
    if (problem !== null) problems.push(problem)
  }
  return problems
}
