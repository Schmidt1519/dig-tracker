// What the dashboard and area page say about an area. The decisions come from blockers.ts and
// tickets.ts. This file only turns them into labels.
import { getStartBlockers, getStopReasons } from './blockers'
import { daysBetween, formatDate } from './dates'
import type { DigArea } from './schemas'
import { expiresOn, getRenewalStatus, getTicketProblems, latestTicket, renewBy } from './tickets'

export type AreaState = 'Stop digging' | 'Blocked' | 'Ready to start' | 'Digging' | 'Done'

export interface AreaSummary {
  state: AreaState
  /** Reasons work can't start, or reasons a working crew must stop. */
  reasons: string[]
  daysLeft: string
  expiresOn: string | null
  /** The "Renew" banner text, or null when nothing is due. */
  renewal: string | null
}

export function summarizeArea(area: DigArea, today: string): AreaSummary {
  if (area.status === 'Done') {
    return { state: 'Done', reasons: [], daysLeft: '', expiresOn: null, renewal: null }
  }
  // Count down the ticket that is actually protecting the crew. A pending renewal lasts longer,
  // but showing its days would hide that the clear ticket is about to run out.
  const clear = area.tickets.filter((ticket) => getTicketProblems(ticket, today).length === 0)
  const shown = latestTicket({ ...area, tickets: clear }) ?? latestTicket(area)
  const timing = {
    daysLeft: shown ? describeDaysLeft(shown.startOn, expiresOn(shown), today) : 'No ticket',
    expiresOn: shown ? expiresOn(shown) : null,
    renewal: describeRenewal(area, today),
  }

  if (area.status === 'In Progress') {
    const reasons = getStopReasons(area, today)
    return { state: reasons.length > 0 ? 'Stop digging' : 'Digging', reasons, ...timing }
  }
  const reasons = getStartBlockers(area, today)
  return { state: reasons.length > 0 ? 'Blocked' : 'Ready to start', reasons, ...timing }
}

function describeDaysLeft(startOn: string, lastDay: string, today: string): string {
  const left = daysBetween(today, lastDay)
  if (left < 0) return 'Expired'
  if (today < startOn) return `Starts ${formatDate(startOn)}`
  if (left === 0) return 'Last day'
  return left === 1 ? '1 day left' : `${left} days left`
}

/** Only the latest ticket can need renewing. Older ones have already been renewed. */
function describeRenewal(area: DigArea, today: string): string | null {
  const ticket = latestTicket(area)
  if (ticket === undefined) return null
  const deadline = formatDate(renewBy(ticket))
  switch (getRenewalStatus(ticket, today)) {
    case 'none':
      return null
    case 'due soon':
      return `Renew ticket ${ticket.number} by ${deadline}.`
    case 'due today':
      return `Renew ticket ${ticket.number} today.`
    case 'overdue':
      return `The deadline to renew ticket ${ticket.number} was ${deadline}. It expires after ${formatDate(expiresOn(ticket))}, and digging may have to stop until a new ticket is clear.`
    case 'expired':
      return `Ticket ${ticket.number} has expired. Request a new one.`
  }
}

/** Soonest expiry first. Finished areas go last. */
export function sortByExpiry(areas: DigArea[], today: string): DigArea[] {
  const key = (area: DigArea) => summarizeArea(area, today).expiresOn ?? '9999-12-31'
  return areas.toSorted((a, b) => key(a).localeCompare(key(b)))
}
