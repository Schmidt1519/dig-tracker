// Invented areas, towns, crews and ticket numbers. Every date is relative to `today`.
import { TICKET_LIFE_DAYS } from './constants'
import { addDays, earliestDigOn } from './dates'
import { draftNoticeBody } from './notices'
import type { DigArea, Notice, ResponseResult, Ticket, TrackerState } from './schemas'
import { getRenewalStatus } from './tickets'

/** The latest day a ticket could have been requested and still start on `startOn`. */
function requestDateFor(startOn: string): string {
  let day = addDays(startOn, -3)
  while (earliestDigOn(day) > startOn) day = addDays(day, -1)
  return day
}

function ticket(number: string, startOn: string, results: Record<string, ResponseResult>): Ticket {
  const requestedOn = requestDateFor(startOn)
  return {
    id: number,
    number,
    requestedOn,
    startOn,
    responses: Object.entries(results).map(([utility, result]) => ({
      utility,
      result,
      respondedOn: result === 'Pending' ? null : addDays(requestedOn, 1),
    })),
  }
}

type AreaDetails = Omit<DigArea, 'notices'>

function withNotice(area: AreaDetails, status: Notice['status'], deliveredOn: string | null): DigArea {
  const base: DigArea = { ...area, notices: [] }
  const body = draftNoticeBody(base, 'Door hanger')
  return { ...base, notices: [{ id: `${area.id}-n1`, type: 'Door hanger', body, status, deliveredOn }] }
}

/**
 * A start date that makes the renewal banner show today. "Due soon" is best, but a deadline never
 * falls on some dates (just before Thanksgiving, for example), so no start date may give it. The
 * search covers one ticket's life and falls back to the next best status.
 */
function startDateDueForRenewal(today: string): string {
  const starts = Array.from({ length: TICKET_LIFE_DAYS }, (_, daysAgo) => addDays(today, -daysAgo))
  for (const wanted of ['due soon', 'due today', 'overdue']) {
    const match = starts.find((startOn) => getRenewalStatus(ticket('', startOn, {}), today) === wanted)
    if (match !== undefined) return match
  }
  throw new Error('Unreachable: a ticket on its last day is always overdue.')
}

const CLEAR = { Gas: 'Marked', Electric: 'Marked', Water: 'Clear', Telephone: 'Clear' } as const

export function createSampleState(today: string): TrackerState {
  const day = (offset: number) => addDays(today, offset)
  const renewStart = startDateDueForRenewal(today)

  // Renewed two days ago. The old ticket is on day 18, and one utility hasn't answered the new one.
  const renewal: Ticket = {
    id: 'KS-1085-R1',
    number: 'KS-1085-R1',
    requestedOn: day(-2),
    startOn: earliestDigOn(day(-2)),
    responses: [
      { utility: 'Gas', result: 'Marked', respondedOn: day(-1) },
      { utility: 'Electric', result: 'Clear', respondedOn: day(-1) },
      { utility: 'Water', result: 'Pending', respondedOn: null },
    ],
  }

  const areas: DigArea[] = [
    withNotice(
      {
        id: 'ready',
        name: 'Orchard Lane',
        town: 'Willow Crossing',
        homesAffected: 42,
        digStartOn: today,
        crew: 'Crew 1',
        status: 'Planned',
        tickets: [ticket('KS-1101', day(-2), CLEAR)],
      },
      'Delivered',
      day(-5),
    ),
    withNotice(
      {
        id: 'waiting',
        name: 'Mill Street North',
        town: 'Dry Ridge',
        homesAffected: 28,
        digStartOn: today,
        crew: 'Crew 2',
        status: 'Planned',
        tickets: [ticket('KS-1107', day(-1), { ...CLEAR, Gas: 'Pending' })],
      },
      'Delivered',
      day(-4),
    ),
    withNotice(
      {
        id: 'conflict',
        name: 'Schoolhouse Road',
        town: 'Marlow Springs',
        homesAffected: 61,
        digStartOn: today,
        crew: 'Crew 3',
        status: 'Planned',
        tickets: [ticket('KS-1098', day(-3), { ...CLEAR, Water: 'Conflict' })],
      },
      'Delivered',
      day(-6),
    ),
    withNotice(
      {
        id: 'no-notice',
        name: 'Juniper Court',
        town: 'Willow Crossing',
        homesAffected: 17,
        digStartOn: day(4),
        crew: null,
        status: 'Planned',
        tickets: [ticket('KS-1104', today, CLEAR)],
      },
      'Draft',
      null,
    ),
    withNotice(
      {
        id: 'renew-soon',
        name: 'Fairground Avenue',
        town: 'Stonefield',
        homesAffected: 88,
        digStartOn: renewStart,
        crew: 'Crew 4',
        status: 'In Progress',
        tickets: [ticket('KS-1072', renewStart, CLEAR)],
      },
      'Delivered',
      addDays(renewStart, -4),
    ),
    withNotice(
      {
        id: 'expired',
        name: 'Railroad Alley',
        town: 'Dry Ridge',
        homesAffected: 35,
        digStartOn: day(-21),
        crew: 'Crew 5',
        status: 'In Progress',
        tickets: [ticket('KS-1056', day(-21), CLEAR)],
      },
      'Delivered',
      day(-25),
    ),
    withNotice(
      {
        id: 'renewed',
        name: 'Creekside Loop',
        town: 'Marlow Springs',
        homesAffected: 54,
        digStartOn: day(-17),
        crew: 'Crew 6',
        status: 'In Progress',
        tickets: [ticket('KS-1085', day(-17), { Gas: 'Marked', Electric: 'Clear', Water: 'Clear' }), renewal],
      },
      'Delivered',
      day(-21),
    ),
    withNotice(
      {
        id: 'done',
        name: 'Depot Square',
        town: 'Stonefield',
        homesAffected: 12,
        digStartOn: day(-12),
        crew: 'Crew 1',
        status: 'Done',
        tickets: [ticket('KS-1079', day(-12), CLEAR)],
      },
      'Delivered',
      day(-16),
    ),
  ]
  return { seededOn: today, areas, audit: [] }
}
