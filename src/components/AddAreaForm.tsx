import { useEffect, useRef, useState, type FormEvent } from 'react'
import { z } from 'zod'
import { earliestDigOn } from '../lib/dates'
import { newAreaSchema, type NewArea } from '../lib/newArea'

interface Props {
  today: string
  onSave: (input: NewArea) => void
  onCancel: () => void
}

interface Field {
  name: keyof NewArea
  label: string
  type?: string
  value?: string
  hint?: string
}

export function AddAreaForm({ today, onSave, onCancel }: Props) {
  const [errors, setErrors] = useState<Partial<Record<string, string[]>>>({})
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  const fields: Field[] = [
    { name: 'name', label: 'Area name' },
    { name: 'town', label: 'Town' },
    { name: 'homesAffected', label: 'Homes affected', type: 'number' },
    { name: 'crew', label: 'Crew (optional)' },
    { name: 'ticketNumber', label: '811 ticket number' },
    { name: 'requestedOn', label: 'Ticket requested on', type: 'date', value: today },
    {
      name: 'startOn',
      label: 'Excavation start date',
      type: 'date',
      value: earliestDigOn(today),
      hint: 'The start date on the ticket. Two full working days must pass after the request.',
    },
    {
      name: 'utilities',
      label: 'Utilities on the ticket',
      value: 'Gas, Electric, Water, Telephone',
      hint: 'Separate them with commas. Each one starts as Pending.',
    },
  ]

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const parsed = newAreaSchema(today).safeParse(Object.fromEntries(new FormData(form)))
    if (parsed.success) {
      onSave(parsed.data)
      return
    }
    const found: Partial<Record<string, string[]>> = z.flattenError(parsed.error).fieldErrors
    setErrors(found)
    const first = fields.find((field) => found[field.name] !== undefined)
    if (first) form.querySelector<HTMLInputElement>(`[name="${first.name}"]`)?.focus()
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h2 ref={heading} tabIndex={-1}>
        Add a dig area
      </h2>
      {fields.map(({ name, label, type = 'text', value, hint }) => {
        const error = errors[name]?.[0]
        return (
          <div className="field" key={name}>
            <label htmlFor={name}>{label}</label>
            <input
              id={name}
              name={name}
              type={type}
              defaultValue={value}
              aria-invalid={error !== undefined}
              aria-describedby={`${name}-help`}
            />
            <span id={`${name}-help`} className={error ? 'error' : 'soft'}>
              {error ?? hint}
            </span>
          </div>
        )
      })}
      <div className="actions">
        <button type="submit" className="primary">
          Add dig area
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
