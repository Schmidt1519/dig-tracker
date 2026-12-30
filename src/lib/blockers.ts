// The one place that decides whether digging is allowed. The UI shows these reasons and never
// repeats the checks.
import { RESIDENT_NOTICE_DAYS } from './constants'
import { addDays, formatDate } from './dates'
import type { DigArea } from './schemas'
import { expiresOn, getConflicts, getTicketProblems, isExpired } from './tickets'

/**
 * Every ticket reason the area can't be dug on today.
 * One clear ticket is enough, so an old ticket still counts while its renewal is pending. The
 * exception is a conflict on any ticket that hasn't expired: that is new information about what
 * is in the ground, so it blocks work even if another ticket is clear.
 */
export function getDigBlockers(area: DigArea, today: string): string[] {
  if (area.tickets.length === 0) return ['There is no 811 ticket for this area.']

  const live = area.tickets.filter((ticket) => !isExpired(ticket, today))
  if (live.length === 0) {
    const latest = area.tickets.reduce((a, b) => (expiresOn(b) > expiresOn(a) ? b : a))
    return getTicketProblems(latest, today)
  }

  const hasClearTicket = live.some((ticket) => getTicketProblems(ticket, today).length === 0)
  return live.flatMap((ticket) =>
    hasClearTicket ? getConflicts(ticket, today) : getTicketProblems(ticket, today),
  )
}

/** Why residents have not had enough notice, or null if they have. */
function getNoticeBlocker(area: DigArea, today: string): string | null {
  const delivered = area.notices.filter((notice) => notice.status === 'Delivered')
  if (delivered.length === 0) return 'No notice has been delivered to residents.'

  const dates = delivered
    .map((notice) => notice.deliveredOn)
    .filter((date) => date !== null)
    .filter((date) => date <= today)
    .sort()
  if (dates.length === 0) return 'The resident notice has no valid delivery date.'

  const allowedOn = addDays(dates[0], RESIDENT_NOTICE_DAYS)
  if (today >= allowedOn) return null
  return `Residents need ${RESIDENT_NOTICE_DAYS} days' notice. They were told ${formatDate(dates[0])}, so work can start ${formatDate(allowedOn)}.`
}

/** Every reason work can't start today. An empty list is the only thing that unlocks "Start work". */
export function getStartBlockers(area: DigArea, today: string): string[] {
  const blockers: string[] = []
  if (area.status === 'In Progress') blockers.push('Work is already in progress.')
  if (area.status === 'Done') blockers.push('Work is already finished.')
  blockers.push(...getDigBlockers(area, today))
  const noticeBlocker = getNoticeBlocker(area, today)
  if (noticeBlocker !== null) blockers.push(noticeBlocker)
  return blockers
}

/** Why a crew that is already working must stop digging. */
export function getStopReasons(area: DigArea, today: string): string[] {
  return area.status === 'In Progress' ? getDigBlockers(area, today) : []
}
