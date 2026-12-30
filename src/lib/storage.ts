import { createSampleState } from './sampleData'
import { trackerStateSchema, type TrackerState } from './schemas'

export const STORAGE_KEY = 'digtracker.v1'
type Store = Pick<Storage, 'getItem' | 'setItem'>
type Saved = { kind: 'ok'; state: TrackerState } | { kind: 'empty' } | { kind: 'unreadable' }

export function readSaved(store: Store): Saved {
  try {
    const text = store.getItem(STORAGE_KEY)
    if (text === null) return { kind: 'empty' }
    const parsed = trackerStateSchema.safeParse(JSON.parse(text))
    return parsed.success ? { kind: 'ok', state: parsed.data } : { kind: 'unreadable' }
  } catch {
    return { kind: 'unreadable' } // broken JSON, or the browser blocks storage
  }
}

/** Returns false when the browser refuses to save, so the app can say so. */
export function save(store: Store, state: TrackerState): boolean {
  try {
    // Keep a copy of data we couldn't read instead of writing over it.
    const old = store.getItem(STORAGE_KEY)
    if (old !== null && readSaved(store).kind === 'unreadable') store.setItem(`${STORAGE_KEY}.unreadable`, old)
    store.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

/**
 * The state to use right now. Saved data wins over what this tab has in memory, so a second tab
 * can't overwrite the first one's changes. Sample data nobody has touched is rebuilt each day, so
 * the demo's dates stay current.
 */
export function currentState(store: Store, inMemory: TrackerState | null, today: string): TrackerState {
  const saved = readSaved(store)
  const state = saved.kind === 'ok' ? saved.state : inMemory
  if (state === null) return createSampleState(today)
  const isUntouchedSample = state.audit.length === 0
  return isUntouchedSample && state.seededOn !== today ? createSampleState(today) : state
}
