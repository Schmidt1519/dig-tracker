import { useEffect, useRef } from 'react'
import { formatDate } from '../lib/dates'
import type { DigArea } from '../lib/schemas'
import { sortByExpiry, summarizeArea } from '../lib/summary'
import { StateBadge } from './StateBadge'

interface Props {
  areas: DigArea[]
  today: string
  focusHeading: boolean
  onOpen: (areaId: string) => void
  onAdd: () => void
}

export function Dashboard({ areas, today, focusHeading, onOpen, onAdd }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focusHeading) heading.current?.focus()
  }, [focusHeading])

  const rows = sortByExpiry(areas, today).map((area) => ({ area, summary: summarizeArea(area, today) }))
  const stops = rows.filter(({ summary }) => summary.state === 'Stop digging')
  const renewals = rows.filter(({ summary }) => summary.renewal !== null)

  return (
    <>
      <div className="title-row">
        <h2 ref={heading} tabIndex={-1}>
          Dig areas
        </h2>
        <button type="button" onClick={onAdd}>
          Add dig area
        </button>
      </div>

      {stops.length > 0 && (
        <section className="banner stop" aria-label="Stop digging">
          <h3>Stop digging</h3>
          <ul>
            {stops.map(({ area, summary }) => (
              <li key={area.id}>
                <button type="button" className="link" onClick={() => onOpen(area.id)}>
                  {area.name}
                </button>
                : {summary.reasons.join(' ')}
              </li>
            ))}
          </ul>
        </section>
      )}
      {renewals.length > 0 && (
        <section className="banner renew" aria-label="Renew now">
          <h3>Renew now</h3>
          <ul>
            {renewals.map(({ area, summary }) => (
              <li key={area.id}>
                <button type="button" className="link" onClick={() => onOpen(area.id)}>
                  {area.name}
                </button>
                : {summary.renewal}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="table-wrap">
        <table>
          <caption>Soonest ticket expiry first. Finished areas are last.</caption>
          <thead>
            <tr>
              <th scope="col">Area</th>
              <th scope="col">Status</th>
              <th scope="col">Ticket</th>
              <th scope="col">Blockers</th>
              <th scope="col">Crew</th>
              <th scope="col">Homes</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ area, summary }) => (
              <tr key={area.id}>
                <th scope="row">
                  <button type="button" className="link" onClick={() => onOpen(area.id)}>
                    {area.name}
                  </button>
                  <span className="soft">{area.town}</span>
                </th>
                <td>
                  <StateBadge state={summary.state} />
                </td>
                <td>
                  {summary.daysLeft || 'Not needed'}
                  {summary.expiresOn !== null && (
                    <span className="soft">Last day {formatDate(summary.expiresOn)}</span>
                  )}
                </td>
                <td>
                  {summary.reasons.length}
                  {summary.reasons.length > 0 && <span className="soft">{summary.reasons[0]}</span>}
                </td>
                <td>{area.crew ?? 'Not assigned'}</td>
                <td>{area.homesAffected}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
