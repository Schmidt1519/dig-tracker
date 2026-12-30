import { z } from 'zod'

// z.iso.date() rejects impossible dates such as 2026-02-30, not just badly shaped ones.
const dateString = z.iso.date()

export const responseResultSchema = z.enum(['Pending', 'Marked', 'Clear', 'Conflict'])

export const utilityResponseSchema = z.object({
  utility: z.string().trim().min(1),
  result: responseResultSchema,
  respondedOn: dateString.nullable(),
})

export const ticketSchema = z.object({
  id: z.string().min(1),
  number: z.string().trim().min(1),
  requestedOn: dateString,
  /** The excavation start date on the ticket. Digging before it is not allowed. */
  startOn: dateString,
  responses: z.array(utilityResponseSchema),
})

export const noticeSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['Door hanger', 'Text']),
  body: z.string(),
  status: z.enum(['Draft', 'Approved', 'Delivered']),
  deliveredOn: dateString.nullable(),
})

export const digAreaSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  town: z.string().trim().min(1),
  homesAffected: z.number().int().nonnegative(),
  digStartOn: dateString,
  crew: z.string().nullable(),
  status: z.enum(['Planned', 'In Progress', 'Done']),
  tickets: z.array(ticketSchema),
  notices: z.array(noticeSchema),
})

export const auditEntrySchema = z.object({
  id: z.string().min(1),
  digAreaId: z.string().min(1),
  field: z.string().min(1),
  oldValue: z.string().nullable(),
  newValue: z.string().nullable(),
  changedAt: z.iso.datetime(),
})

export type ResponseResult = z.infer<typeof responseResultSchema>
export type UtilityResponse = z.infer<typeof utilityResponseSchema>
export type Ticket = z.infer<typeof ticketSchema>
export type Notice = z.infer<typeof noticeSchema>
export type DigArea = z.infer<typeof digAreaSchema>
export type AuditEntry = z.infer<typeof auditEntrySchema>

/** Everything saved in the browser. */
export const trackerStateSchema = z.object({
  /** The day the sample data was built for. */
  seededOn: dateString,
  areas: z.array(digAreaSchema),
  audit: z.array(auditEntrySchema),
})
export type TrackerState = z.infer<typeof trackerStateSchema>
