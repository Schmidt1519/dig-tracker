// Builders for tests. The defaults describe an area that is ready to dig on TODAY.
import type { DigArea, Notice, Ticket, UtilityResponse } from './schemas'

export const TODAY = '2026-10-08'

export function makeResponse(over: Partial<UtilityResponse> = {}): UtilityResponse {
  return { utility: 'Gas', result: 'Marked', respondedOn: '2026-10-01', ...over }
}

/** Requested Wed, Sep 30. Starts Mon, Oct 5, so day 17 is Wed, Oct 21 and day 20 is Sat, Oct 24. */
export function makeTicket(over: Partial<Ticket> = {}): Ticket {
  return {
    id: 't1',
    number: 'A-1',
    requestedOn: '2026-09-30',
    startOn: '2026-10-05',
    responses: [makeResponse(), makeResponse({ utility: 'Water', result: 'Clear' })],
    ...over,
  }
}

export function makeNotice(over: Partial<Notice> = {}): Notice {
  return {
    id: 'n1',
    type: 'Door hanger',
    body: 'We will be working nearby.',
    status: 'Delivered',
    deliveredOn: '2026-10-05',
    ...over,
  }
}

export function makeArea(over: Partial<DigArea> = {}): DigArea {
  return {
    id: 'a1',
    name: 'Test Area',
    town: 'Testville',
    homesAffected: 10,
    digStartOn: '2026-10-08',
    crew: 'Crew 1',
    status: 'Planned',
    tickets: [makeTicket()],
    notices: [makeNotice()],
    ...over,
  }
}
