import type { AreaState } from '../lib/summary'

const CLASS_NAMES: Record<AreaState, string> = {
  'Stop digging': 'bad',
  Blocked: 'warn',
  'Ready to start': 'good',
  Digging: 'good',
  Done: 'quiet',
}

export function StateBadge({ state }: { state: AreaState }) {
  return <span className={`badge ${CLASS_NAMES[state]}`}>{state}</span>
}
