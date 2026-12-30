import { describe, expect, it } from 'vitest'
import { newAreaSchema } from './newArea'
import { createSampleState } from './sampleData'
import type { TrackerState } from './schemas'
import { currentState, readSaved, save, STORAGE_KEY } from './storage'
import { applyAction, type Action } from './store'
import { makeArea, makeNotice, makeResponse, makeTicket } from './testData'

const NOON = new Date('2026-10-08T17:00:00Z')
const stateOf = (area = makeArea()): TrackerState => ({ seededOn: '2026-10-08', areas: [area], audit: [] })

function apply(state: TrackerState, action: Action, now = NOON): TrackerState {
  const result = applyAction(state, action, now)
  if (!result.ok) throw new Error(result.error)
  return result.state
}

describe('startWork', () => {
  it('starts a ready area and records it', () => {
    const next = apply(stateOf(), { type: 'startWork', areaId: 'a1' })
    expect(next.areas[0].status).toBe('In Progress')
    expect(next.audit).toEqual([
      {
        id: 'audit-1',
        digAreaId: 'a1',
        field: 'Status',
        oldValue: 'Planned',
        newValue: 'In Progress',
        changedAt: '2026-10-08T17:00:00.000Z',
      },
    ])
  })
  it('refuses every sample area that is not ready, whatever the UI shows', () => {
    const state = createSampleState('2026-10-08')
    const started = state.areas
      .filter((area) => applyAction(state, { type: 'startWork', areaId: area.id }, NOON).ok)
      .map((area) => area.id)
    expect(started).toEqual(['ready'])
  })
  it('uses the date at the moment of the click, not when the page was opened', () => {
    const result = applyAction(stateOf(), { type: 'startWork', areaId: 'a1' }, new Date('2026-10-25T17:00:00Z'))
    expect(result).toEqual({ ok: false, error: expect.stringContaining('expired') })
  })
})

describe('other actions', () => {
  it('records exactly one audit entry for every kind of change', () => {
    const ticket = makeTicket({ responses: [makeResponse({ result: 'Pending', respondedOn: null })] })
    let state = stateOf(makeArea({ tickets: [ticket], notices: [] }))
    const steps: Action[] = [
      { type: 'addNotice', areaId: 'a1', noticeType: 'Text' },
      { type: 'editNotice', areaId: 'a1', noticeId: 'a1-n1', body: 'New text' },
      { type: 'approveNotice', areaId: 'a1', noticeId: 'a1-n1' },
      { type: 'deliverNotice', areaId: 'a1', noticeId: 'a1-n1' },
      { type: 'recordResponse', areaId: 'a1', ticketId: 't1', utility: 'Gas', result: 'Marked' },
    ]
    for (const step of steps) {
      const before = state.audit
      state = apply(state, step)
      expect(state.audit).toHaveLength(before.length + 1)
      expect(state.audit.slice(0, -1)).toEqual(before)
    }
    expect(state.areas[0].notices[0]).toMatchObject({ status: 'Delivered', deliveredOn: '2026-10-08', body: 'New text' })
    expect(state.areas[0].tickets[0].responses[0]).toMatchObject({ result: 'Marked', respondedOn: '2026-10-08' })
    // Residents were told today, so work still can't start for three days.
    expect(applyAction(state, { type: 'startWork', areaId: 'a1' }, NOON).ok).toBe(false)
    state = apply(state, { type: 'startWork', areaId: 'a1' }, new Date('2026-10-11T17:00:00Z'))
    state = apply(state, { type: 'finishWork', areaId: 'a1' }, new Date('2026-10-11T18:00:00Z'))
    expect(state.areas[0].status).toBe('Done')
    expect(state.audit).toHaveLength(7)
  })
  it('clears the response date when a response goes back to Pending', () => {
    const next = apply(stateOf(), {
      type: 'recordResponse',
      areaId: 'a1',
      ticketId: 't1',
      utility: 'Gas',
      result: 'Pending',
    })
    expect(next.areas[0].tickets[0].responses[0].respondedOn).toBeNull()
  })
  it('renews with every response Pending and keeps the old ticket', () => {
    const next = apply(stateOf(), { type: 'renewTicket', areaId: 'a1' }, new Date('2026-10-21T17:00:00Z'))
    const [old, renewed] = next.areas[0].tickets
    expect(old).toEqual(makeTicket())
    expect(renewed).toMatchObject({ number: 'A-1-R1', requestedOn: '2026-10-21', startOn: '2026-10-24' })
    expect(renewed.responses.map((r) => r.result)).toEqual(['Pending', 'Pending'])
  })
  it.each<[string, Action, TrackerState]>([
    ['renewing too early', { type: 'renewTicket', areaId: 'a1' }, stateOf()],
    ['delivering a draft', { type: 'deliverNotice', areaId: 'a1', noticeId: 'n1' }, stateOf(makeArea({ notices: [makeNotice({ status: 'Draft', deliveredOn: null })] }))],
    ['editing a delivered notice', { type: 'editNotice', areaId: 'a1', noticeId: 'n1', body: 'x' }, stateOf()],
    ['finishing work that never started', { type: 'finishWork', areaId: 'a1' }, stateOf()],
    ['changing a finished job', { type: 'recordResponse', areaId: 'a1', ticketId: 't1', utility: 'Gas', result: 'Clear' }, stateOf(makeArea({ status: 'Done' }))],
  ])('refuses %s', (_name, action, state) => {
    expect(applyAction(state, action, NOON).ok).toBe(false)
  })
})

describe('adding an area', () => {
  const form = {
    name: 'New Area',
    town: 'Testville',
    homesAffected: '12',
    crew: '',
    ticketNumber: 'KS-1',
    requestedOn: '2026-10-08',
    startOn: '2026-10-13',
    utilities: 'Gas, Water, Gas',
  }
  const schema = newAreaSchema('2026-10-08')

  it('starts blocked, with each utility pending', () => {
    const next = apply(stateOf(), { type: 'addArea', input: schema.parse(form) })
    const added = next.areas[1]
    expect(added).toMatchObject({ homesAffected: 12, crew: null, status: 'Planned', notices: [] })
    expect(added.tickets[0].responses.map((r) => [r.utility, r.result])).toEqual([['Gas', 'Pending'], ['Water', 'Pending']])
    expect(applyAction(next, { type: 'startWork', areaId: added.id }, NOON).ok).toBe(false)
  })
  it.each([
    ['a start inside the waiting period', { startOn: '2026-10-12' }],
    ['a start more than 20 days ahead', { startOn: '2026-10-29' }],
    ['a future request', { requestedOn: '2026-10-09', startOn: '2026-10-20' }],
    ['no utilities', { utilities: ' , ' }],
    ['a blank home count', { homesAffected: '' }],
    ['a missing date', { requestedOn: '' }],
  ])('rejects %s', (_name, over) => {
    expect(schema.safeParse({ ...form, ...over }).success).toBe(false)
  })
})

describe('storage', () => {
  function memoryStore(text: string | null = null) {
    const data = new Map(text === null ? [] : [[STORAGE_KEY, text]])
    return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
  }
  it('saves and reads back', () => {
    const store = memoryStore()
    expect(save(store, stateOf())).toBe(true)
    expect(readSaved(store)).toEqual({ kind: 'ok', state: stateOf() })
  })
  it.each([['{'], ['{}'], ['{"seededOn":"2026-02-30","areas":[],"audit":[]}']])('rejects bad data: %s', (text) => {
    expect(readSaved(memoryStore(text)).kind).toBe('unreadable')
  })
  it('keeps a copy of unreadable data instead of writing over it', () => {
    const store = memoryStore('{broken')
    save(store, stateOf())
    expect(store.getItem(`${STORAGE_KEY}.unreadable`)).toBe('{broken')
    expect(readSaved(store).kind).toBe('ok')
  })
  it('rebuilds untouched sample data on a new day, but keeps changed data', () => {
    const store = memoryStore()
    save(store, createSampleState('2026-10-08'))
    expect(currentState(store, null, '2026-10-09').seededOn).toBe('2026-10-09')
    const changed = apply(createSampleState('2026-10-08'), { type: 'startWork', areaId: 'ready' })
    save(store, changed)
    expect(currentState(store, null, '2026-10-09')).toEqual(changed)
  })
  it("prefers another tab's saved changes over this tab's memory", () => {
    const store = memoryStore()
    const other = apply(stateOf(), { type: 'startWork', areaId: 'a1' })
    save(store, other)
    expect(currentState(store, stateOf(), '2026-10-08')).toEqual(other)
  })
})
