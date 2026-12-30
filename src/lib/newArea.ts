import { z } from 'zod'
import { MAX_DAYS_AHEAD } from './constants'
import { addDays, earliestDigOn, formatDate } from './dates'

const isDate = (text: string): boolean => z.iso.date().safeParse(text).success

/** The add-area form. One date is used for both the plan and the ticket's start date. */
export function newAreaSchema(today: string) {
  return z
    .object({
      name: z.string().trim().min(1, 'Enter a name.'),
      town: z.string().trim().min(1, 'Enter a town.'),
      homesAffected: z.coerce
        .number('Enter a number.')
        .int('Enter a whole number.')
        .min(1, 'Enter at least 1.'),
      crew: z.string().trim(),
      ticketNumber: z.string().trim().min(1, 'Enter the ticket number.'),
      requestedOn: z.iso.date('Enter a date.').refine((date) => date <= today, {
        error: 'The request date cannot be in the future.',
        abort: true,
      }),
      startOn: z.iso.date('Enter a date.'),
      utilities: z
        .string()
        .transform((text) => [...new Set(text.split(',').map((u) => u.trim()).filter(Boolean))])
        .refine((list) => list.length > 0, 'List at least one utility.'),
    })
    .superRefine(({ requestedOn, startOn }, ctx) => {
      // Zod still runs this when a date is blank or invalid. That field already has its own error.
      if (!isDate(requestedOn) || !isDate(startOn)) return
      const earliest = earliestDigOn(requestedOn)
      const latest = addDays(requestedOn, MAX_DAYS_AHEAD)
      if (startOn < earliest) {
        ctx.addIssue({
          code: 'custom',
          path: ['startOn'],
          message: `Two full working days must pass first. The earliest date is ${formatDate(earliest)}.`,
        })
      }
      if (startOn > latest) {
        ctx.addIssue({
          code: 'custom',
          path: ['startOn'],
          message: `A ticket can start at most ${MAX_DAYS_AHEAD} days after the request. The latest date is ${formatDate(latest)}.`,
        })
      }
    })
}

export type NewArea = z.output<ReturnType<typeof newAreaSchema>>
