import { expect, it } from 'vitest'
import { getStartBlockers, getStopReasons } from './blockers'
import { addDays } from './dates'
import { createSampleState } from './sampleData'
import { trackerStateSchema } from './schemas'
import { sortByExpiry, summarizeArea } from './summary'

it('shows each intended case on every day for two years', () => {
  for (let i = 0; i < 731; i++) {
    const today = addDays('2026-12-01', i)
    const state = createSampleState(today)
    expect(trackerStateSchema.parse(state)).toEqual(state)

    const find = (id: string) => {
      const area = state.areas.find((candidate) => candidate.id === id)
      if (area === undefined) throw new Error(`No sample area ${id}`)
      return { area, ...summarizeArea(area, today) }
    }
    const actual = Object.fromEntries(
      state.areas.map(({ id }) => [id, `${find(id).state}, ${find(id).reasons.length}, ${find(id).renewal !== null}`]),
    )
    // state, number of reasons, whether a renewal is due
    expect(actual, today).toEqual({
      ready: 'Ready to start, 0, false',
      waiting: 'Blocked, 1, false',
      conflict: 'Blocked, 1, false',
      'no-notice': 'Blocked, 1, false',
      'renew-soon': 'Digging, 0, true',
      expired: 'Stop digging, 1, true',
      renewed: 'Digging, 0, false',
      done: 'Done, 0, false',
    })
    expect(getStartBlockers(find('waiting').area, today)[0]).toMatch(/waiting on Gas/)
    expect(getStartBlockers(find('conflict').area, today)[0]).toMatch(/conflict/)
    expect(getStartBlockers(find('no-notice').area, today)[0]).toMatch(/notice/)
    expect(getStopReasons(find('expired').area, today)[0]).toMatch(/expired/)
    expect(find('renewed').daysLeft).toBe('2 days left')

    const order = sortByExpiry(state.areas, today).map((area) => area.id)
    expect(order[0]).toBe('expired')
    expect(order.at(-1)).toBe('done')
  }
})
