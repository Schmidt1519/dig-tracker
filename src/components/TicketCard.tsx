import { formatDate } from '../lib/dates'
import { responseResultSchema, type Ticket } from '../lib/schemas'
import { expiresOn, getTicketProblems, isExpired } from '../lib/tickets'
import type { Action } from '../lib/store'

interface Props {
  areaId: string
  ticket: Ticket
  today: string
  locked: boolean
  onAction: (action: Action) => void
}

export function TicketCard({ areaId, ticket, today, locked, onAction }: Props) {
  const expired = isExpired(ticket, today)
  const status = expired ? 'Expired' : getTicketProblems(ticket, today).length === 0 ? 'Clear' : 'Not clear'

  return (
    <article className="card">
      <h4>
        Ticket {ticket.number}: {status}
      </h4>
      <p>
        Requested {formatDate(ticket.requestedOn)}. Digging allowed from {formatDate(ticket.startOn)} through{' '}
        {formatDate(expiresOn(ticket))}, once every utility is clear.
      </p>
      <ul className="responses">
        {ticket.responses.map((response) => {
          const id = `${ticket.id}-${response.utility}`
          return (
            <li key={response.utility}>
              <label htmlFor={id}>{response.utility}</label>
              <select
                id={id}
                value={response.result}
                disabled={locked || expired}
                onChange={(event) =>
                  onAction({
                    type: 'recordResponse',
                    areaId,
                    ticketId: ticket.id,
                    utility: response.utility,
                    result: responseResultSchema.parse(event.target.value),
                  })
                }
              >
                {responseResultSchema.options.map((result) => (
                  <option key={result}>{result}</option>
                ))}
              </select>
              <span className="soft">
                {response.respondedOn === null ? 'No response yet' : formatDate(response.respondedOn)}
              </span>
            </li>
          )
        })}
      </ul>
    </article>
  )
}
