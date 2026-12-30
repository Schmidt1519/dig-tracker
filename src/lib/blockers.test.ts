import { describe, expect, it } from 'vitest'
import { getDigBlockers, getStartBlockers, getStopReasons } from './blockers'
import { digAreaSchema } from './schemas'
import { makeArea, makeNotice, makeResponse, makeTicket, TODAY } from './testData'

const withResponse = (over: Parameters<typeof makeResponse>[0]) =>
  makeArea({ tickets: [makeTicket({ responses: [makeResponse(), makeResponse({ utility: 'Water', ...over })] })] })

/** The only blocker, so each test also proves nothing else was reported. */
function onlyBlocker(area: ReturnType<typeof makeArea>, today = TODAY): string {
  const blockers = getStartBlockers(area, today)
  expect(blockers).toHaveLength(1)
  return blockers[0]
}

describe('getStartBlockers: ready', () => {
  it('returns nothing when the ticket is clear and residents were told', () => {
    expect(getStartBlockers(makeArea(), TODAY)).toEqual([])
  })
  it('accepts test data that matches the saved-data schema', () => {
    expect(digAreaSchema.parse(makeArea())).toEqual(makeArea())
  })
})

describe('getStartBlockers: each blocker alone', () => {
  it('no ticket', () => {
    expect(onlyBlocker(makeArea({ tickets: [] }))).toMatch(/no 811 ticket/i)
  })
  it('expired ticket', () => {
    expect(onlyBlocker(makeArea(), '2026-10-25')).toBe('Ticket A-1 expired after Sat, Oct 24.')
  })
  it('ticket start date not reached, even though the waiting period is over', () => {
    const area = makeArea({ tickets: [makeTicket({ startOn: '2026-10-09' })] })
    expect(onlyBlocker(area)).toBe('Ticket A-1 does not allow digging until Fri, Oct 9.')
    expect(getStartBlockers(area, '2026-10-09')).toEqual([])
  })
  it('waiting period not over, even though the ticket start date has arrived', () => {
    // Requested Thu, Oct 1. The wait crosses a weekend and ends Tue, Oct 6.
    const area = makeArea({
      tickets: [makeTicket({ requestedOn: '2026-10-01', startOn: '2026-10-05' })],
      notices: [makeNotice({ deliveredOn: '2026-10-01' })],
    })
    expect(onlyBlocker(area, '2026-10-05')).toMatch(/two full working days.*Tue, Oct 6/i)
    expect(getStartBlockers(area, '2026-10-06')).toEqual([])
  })
  it('ticket request date in the future', () => {
    const area = makeArea({ tickets: [makeTicket({ requestedOn: '2026-10-09', responses: [] })] })
    expect(getStartBlockers(area, TODAY).join(' ')).toMatch(/request date in the future/i)
  })
  it('no utilities listed', () => {
    expect(onlyBlocker(makeArea({ tickets: [makeTicket({ responses: [] })] }))).toMatch(/lists no utilities/i)
  })
  it('pending response', () => {
    expect(onlyBlocker(withResponse({ result: 'Pending', respondedOn: null }))).toMatch(/waiting on Water/i)
  })
  it('conflict', () => {
    expect(onlyBlocker(withResponse({ result: 'Conflict' }))).toMatch(/Water reported a conflict/i)
  })
  it.each(['Marked', 'Clear'] as const)('%s with no response date', (result) => {
    expect(onlyBlocker(withResponse({ result, respondedOn: null }))).toMatch(/Water.*no response date/i)
  })
  it('response dated in the future', () => {
    expect(onlyBlocker(withResponse({ respondedOn: '2026-10-09' }))).toMatch(/Water.*in the future/i)
  })
  it('response dated before the ticket was requested', () => {
    expect(onlyBlocker(withResponse({ respondedOn: '2026-09-29' }))).toMatch(/Water.*before the ticket/i)
  })
  it.each([
    ['none', []],
    ['only a draft', [makeNotice({ status: 'Draft', deliveredOn: null })]],
    ['approved but not delivered', [makeNotice({ status: 'Approved', deliveredOn: null })]],
  ])('no notice delivered: %s', (_name, notices) => {
    expect(onlyBlocker(makeArea({ notices }))).toMatch(/no notice has been delivered/i)
  })
  it('notice delivered less than 3 days ago', () => {
    const area = makeArea({ notices: [makeNotice({ deliveredOn: '2026-10-06' })] })
    expect(onlyBlocker(area)).toMatch(/Fri, Oct 9/)
    expect(getStartBlockers(area, '2026-10-09')).toEqual([])
  })
  it.each([[null], ['2026-10-09']])('notice marked delivered with date %s', (deliveredOn) => {
    expect(onlyBlocker(makeArea({ notices: [makeNotice({ deliveredOn })] }))).toMatch(/no valid delivery date/i)
  })
  it.each(['In Progress', 'Done'] as const)('work already %s', (status) => {
    expect(onlyBlocker(makeArea({ status }))).toMatch(/already/i)
  })
})

describe('getStartBlockers: several together', () => {
  it('lists every reason, not just the first', () => {
    const area = makeArea({
      tickets: [
        makeTicket({
          startOn: '2026-10-12',
          responses: [
            makeResponse({ utility: 'Gas', result: 'Pending', respondedOn: null }),
            makeResponse({ utility: 'Water', result: 'Conflict' }),
          ],
        }),
      ],
      notices: [],
    })
    const text = getStartBlockers(area, TODAY)
    expect(text).toHaveLength(4)
    expect(text.join(' ')).toMatch(/Oct 12.*Gas.*Water.*notice/i)
  })
})

describe('renewals', () => {
  const pending = [makeResponse({ result: 'Pending', respondedOn: null })]
  const renewal = (responses = pending) =>
    makeTicket({ id: 't2', number: 'A-2', requestedOn: '2026-10-21', startOn: '2026-10-24', responses })
  const renewed = (responses = pending) =>
    makeArea({ status: 'In Progress', tickets: [makeTicket(), renewal(responses)] })

  it('keeps counting the old ticket while the renewal is pending', () => {
    expect(getStopReasons(renewed(), '2026-10-24')).toEqual([])
  })
  it('stops work when the old ticket expires and the renewal is still pending', () => {
    expect(getStopReasons(renewed(), '2026-10-25')).toEqual(['Ticket A-2: waiting on Gas to respond.'])
  })
  it('carries on when the renewal is cleared', () => {
    const area = renewed([makeResponse({ respondedOn: '2026-10-22' })])
    expect(getStopReasons(area, '2026-10-25')).toEqual([])
  })
  it('stops work when the renewal has a conflict, even though the old ticket is valid', () => {
    const area = renewed([makeResponse({ result: 'Conflict', respondedOn: '2026-10-22' })])
    expect(getStopReasons(area, '2026-10-22')).toEqual(['Ticket A-2: Gas reported a conflict.'])
  })
  it('ignores a conflict on a ticket that has expired', () => {
    const old = makeTicket({ responses: [makeResponse({ result: 'Conflict' })] })
    const area = makeArea({ tickets: [old, renewal([makeResponse({ respondedOn: '2026-10-22' })])] })
    expect(getDigBlockers(area, '2026-10-25')).toEqual([])
  })
})

describe('getStopReasons', () => {
  it('stops a job whose only ticket expired', () => {
    const area = makeArea({ status: 'In Progress' })
    expect(getStopReasons(area, '2026-10-24')).toEqual([])
    expect(getStopReasons(area, '2026-10-25')).toEqual(['Ticket A-1 expired after Sat, Oct 24.'])
  })
  it.each(['Planned', 'Done'] as const)('says nothing about work that is %s', (status) => {
    expect(getStopReasons(makeArea({ status }), '2026-10-25')).toEqual([])
  })
})
