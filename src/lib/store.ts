// Every change to saved data goes through applyAction(). It returns the new state with its audit
// entry already added, so a change can't be saved without being recorded.
import { getStartBlockers } from './blockers'
import { earliestDigOn, kansasToday } from './dates'
import type { NewArea } from './newArea'
import { draftNoticeBody } from './notices'
import type { DigArea, Notice, ResponseResult, TrackerState } from './schemas'
import { getRenewalStatus, latestTicket } from './tickets'

export type Action =
  | { type: 'addArea'; input: NewArea }
  | { type: 'recordResponse'; areaId: string; ticketId: string; utility: string; result: ResponseResult }
  | { type: 'renewTicket'; areaId: string }
  | { type: 'addNotice'; areaId: string; noticeType: Notice['type'] }
  | { type: 'editNotice'; areaId: string; noticeId: string; body: string }
  | { type: 'approveNotice'; areaId: string; noticeId: string }
  | { type: 'deliverNotice'; areaId: string; noticeId: string }
  | { type: 'startWork'; areaId: string }
  | { type: 'finishWork'; areaId: string }

export type Result = { ok: true; state: TrackerState } | { ok: false; error: string }

/** One field that changed, before it is stamped with an id and a time. */
interface Change {
  field: string
  oldValue: string | null
  newValue: string | null
}
type AreaResult = { area: DigArea; change: Change } | { error: string }

/**
 * Applies one change. `now` is passed in so tests control the clock. Today's date is worked out
 * from it here, so a page left open overnight can't start work using yesterday's date.
 */
export function applyAction(state: TrackerState, action: Action, now: Date): Result {
  const today = kansasToday(now)
  if (action.type === 'addArea') {
    // The audit log only ever grows, so its length makes a unique id.
    const area = buildArea(`area-${state.audit.length + 1}`, action.input)
    const change = { field: 'Dig area', oldValue: null, newValue: area.name }
    return { ok: true, state: record({ ...state, areas: [...state.areas, area] }, area.id, change, now) }
  }

  const area = state.areas.find((candidate) => candidate.id === action.areaId)
  if (area === undefined) return { ok: false, error: 'That dig area no longer exists.' }
  if (area.status === 'Done') return { ok: false, error: 'This job is finished, so it can no longer be changed.' }

  const result = changeArea(area, action, today)
  if ('error' in result) return { ok: false, error: result.error }
  const areas = state.areas.map((other) => (other.id === area.id ? result.area : other))
  return { ok: true, state: record({ ...state, areas }, area.id, result.change, now) }
}

function record(state: TrackerState, digAreaId: string, change: Change, now: Date): TrackerState {
  const entry = { id: `audit-${state.audit.length + 1}`, digAreaId, ...change, changedAt: now.toISOString() }
  return { ...state, audit: [...state.audit, entry] }
}

function changeArea(area: DigArea, action: Exclude<Action, { type: 'addArea' }>, today: string): AreaResult {
  switch (action.type) {
    case 'startWork': {
      // Checked here as well as shown in the UI, so no button or bug can skip it.
      const blockers = getStartBlockers(area, today)
      if (blockers.length > 0) return { error: `Work can't start. ${blockers.join(' ')}` }
      return setStatus(area, 'In Progress')
    }
    case 'finishWork':
      if (area.status !== 'In Progress') return { error: "Work hasn't started, so it can't be finished." }
      return setStatus(area, 'Done')
    case 'recordResponse':
      return recordResponse(area, action, today)
    case 'renewTicket':
      return renewTicket(area, today)
    case 'addNotice': {
      const notice: Notice = {
        id: `${area.id}-n${area.notices.length + 1}`,
        type: action.noticeType,
        body: draftNoticeBody(area, action.noticeType),
        status: 'Draft',
        deliveredOn: null,
      }
      return {
        area: { ...area, notices: [...area.notices, notice] },
        change: { field: noticeName(area, notice), oldValue: null, newValue: 'Draft' },
      }
    }
    case 'editNotice':
    case 'approveNotice':
    case 'deliverNotice':
      return changeNotice(area, action, today)
  }
}

function setStatus(area: DigArea, status: DigArea['status']): AreaResult {
  return { area: { ...area, status }, change: { field: 'Status', oldValue: area.status, newValue: status } }
}

function recordResponse(
  area: DigArea,
  action: Extract<Action, { type: 'recordResponse' }>,
  today: string,
): AreaResult {
  const ticket = area.tickets.find((candidate) => candidate.id === action.ticketId)
  const old = ticket?.responses.find((response) => response.utility === action.utility)
  if (ticket === undefined || old === undefined) return { error: 'That utility is not on this ticket.' }

  const updated = {
    ...old,
    result: action.result,
    respondedOn: action.result === 'Pending' ? null : today,
  }
  const responses = ticket.responses.map((response) => (response === old ? updated : response))
  const tickets = area.tickets.map((other) => (other === ticket ? { ...ticket, responses } : other))
  return {
    area: { ...area, tickets },
    change: { field: `Ticket ${ticket.number}: ${old.utility}`, oldValue: old.result, newValue: action.result },
  }
}

/** Adds a new ticket with every response Pending. The old one stays and counts until it expires. */
function renewTicket(area: DigArea, today: string): AreaResult {
  const old = latestTicket(area)
  if (old === undefined) return { error: 'There is no ticket to renew.' }
  // K.S.A. 66-1804(e) limits repeated requests, so renewing is only offered when one is due.
  if (getRenewalStatus(old, today) === 'none') return { error: `Ticket ${old.number} isn't due for renewal yet.` }

  const number = `${old.number.replace(/-R\d+$/, '')}-R${area.tickets.length}`
  const ticket = {
    id: `${area.id}-t${area.tickets.length + 1}`,
    number,
    requestedOn: today,
    startOn: earliestDigOn(today),
    responses: old.responses.map(({ utility }) => ({ utility, result: 'Pending' as const, respondedOn: null })),
  }
  return {
    area: { ...area, tickets: [...area.tickets, ticket] },
    change: { field: 'Ticket renewed', oldValue: old.number, newValue: number },
  }
}

function changeNotice(
  area: DigArea,
  action: Extract<Action, { type: 'editNotice' | 'approveNotice' | 'deliverNotice' }>,
  today: string,
): AreaResult {
  const old = area.notices.find((notice) => notice.id === action.noticeId)
  if (old === undefined) return { error: 'That notice no longer exists.' }
  const name = noticeName(area, old)
  const save = (notice: Notice, change: Change): AreaResult => ({
    area: { ...area, notices: area.notices.map((other) => (other === old ? notice : other)) },
    change,
  })

  if (action.type === 'deliverNotice') {
    if (old.status !== 'Approved') return { error: 'Only an approved notice can be delivered.' }
    return save(
      { ...old, status: 'Delivered', deliveredOn: today },
      { field: name, oldValue: old.status, newValue: 'Delivered' },
    )
  }
  if (old.status !== 'Draft') return { error: 'Only a draft can be edited or approved.' }
  if (action.type === 'editNotice') {
    return save({ ...old, body: action.body }, { field: `${name} text`, oldValue: old.body, newValue: action.body })
  }
  if (old.body.trim() === '') return { error: 'Write the notice before approving it.' }
  return save({ ...old, status: 'Approved' }, { field: name, oldValue: old.status, newValue: 'Approved' })
}

/** For example "Door hanger 1", so two notices of the same type can be told apart in the log. */
function noticeName(area: DigArea, notice: Notice): string {
  const index = area.notices.findIndex((other) => other.id === notice.id)
  return `${notice.type} ${(index === -1 ? area.notices.length : index) + 1}`
}

function buildArea(id: string, input: NewArea): DigArea {
  return {
    id,
    name: input.name,
    town: input.town,
    homesAffected: input.homesAffected,
    digStartOn: input.startOn,
    crew: input.crew === '' ? null : input.crew,
    status: 'Planned',
    tickets: [
      {
        id: `${id}-t1`,
        number: input.ticketNumber,
        requestedOn: input.requestedOn,
        startOn: input.startOn,
        responses: input.utilities.map((utility) => ({ utility, result: 'Pending', respondedOn: null })),
      },
    ],
    notices: [],
  }
}
