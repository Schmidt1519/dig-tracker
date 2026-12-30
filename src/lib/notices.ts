import { formatDate } from './dates'
import type { DigArea, Notice } from './schemas'

/** First draft of a resident notice. A person edits and approves it before it goes out. */
export function draftNoticeBody(area: DigArea, type: Notice['type']): string {
  const start = formatDate(area.digStartOn)
  if (type === 'Text') {
    return `Fiber construction near ${area.name}, ${area.town} is planned from ${start}. Please leave any paint marks or flags in place. Reply with questions.`
  }
  return [
    'Hello neighbor,',
    `We plan to start underground fiber construction near ${area.name} in ${area.town} on ${start}.`,
    'Before we dig, utility owners mark their buried lines with paint and flags. Please leave the marks in place, and keep pets and vehicles clear of the work area.',
    `${area.crew ?? 'Our crew'} will restore any lawn or driveway we disturb. To ask a question or report a problem, use the contact details on this door hanger.`,
  ].join('\n\n')
}
