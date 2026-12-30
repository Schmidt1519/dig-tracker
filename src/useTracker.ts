import { useCallback, useEffect, useRef, useState } from 'react'
import { kansasToday } from './lib/dates'
import { createSampleState } from './lib/sampleData'
import { currentState, readSaved, save } from './lib/storage'
import { applyAction, type Action } from './lib/store'

// Reads window.localStorage on each call, because just touching it throws if the browser blocks it.
const store = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) => window.localStorage.setItem(key, value),
}
const CANT_SAVE = 'This browser is not saving changes. They will be lost when you close the page.'
const UNREADABLE = 'The saved data could not be read, so the sample data is shown instead.'

export function useTracker() {
  const [today, setToday] = useState(() => kansasToday())
  const [state, setState] = useState(() => currentState(store, null, kansasToday()))
  const [message, setMessage] = useState(() => (readSaved(store).kind === 'unreadable' ? UNREADABLE : null))
  // The newest state, for callbacks that run between renders.
  const latest = useRef(state)

  const show = useCallback((next: typeof state) => {
    latest.current = next
    setState(next)
    setToday(kansasToday())
  }, [])

  // Keep the date and other tabs' changes fresh. Without this, a page left open overnight would
  // still show yesterday's answer.
  useEffect(() => {
    const refresh = () => show(currentState(store, latest.current, kansasToday()))
    const timer = setInterval(refresh, 60_000)
    window.addEventListener('focus', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [show])

  /** Applies a change to the newest saved data. Returns false, with a message, if it is refused. */
  function update(action: Action): boolean {
    const now = new Date()
    const base = currentState(store, latest.current, kansasToday(now))
    const result = applyAction(base, action, now)
    show(result.ok ? result.state : base)
    if (!result.ok) setMessage(result.error)
    else setMessage(save(store, result.state) ? null : CANT_SAVE)
    return result.ok
  }

  function reset() {
    const sample = createSampleState(kansasToday())
    show(sample)
    setMessage(save(store, sample) ? null : CANT_SAVE)
  }

  return { state, today, message, update, reset, dismiss: () => setMessage(null) }
}
