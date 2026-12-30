import { useEffect, useRef } from 'react'
import { formatDate } from '../lib/dates'
import type { AuditEntry, DigArea } from '../lib/schemas'
import type { Action } from '../lib/store'
import { summarizeArea } from '../lib/summary'
import { AuditLog } from './AuditLog'
import { NoticeCard } from './NoticeCard'
import { StateBadge } from './StateBadge'
import { TicketCard } from './TicketCard'

interface Props {
  area: DigArea
  audit: AuditEntry[]
  today: string
  onAction: (action: Action) => void
  onBack: () => void
}

export function AreaPage({ area, audit, today, onAction, onBack }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  const summary = summarizeArea(area, today)
  const locked = area.status === 'Done'

  return (
    <>
      <button type="button" className="link" onClick={onBack}>
        Back to all dig areas
      </button>
      <div className="title-row">
        <h2 ref={heading} tabIndex={-1}>
          {area.name}, {area.town}
        </h2>
        <StateBadge state={summary.state} />
      </div>
      <p>
        {area.homesAffected} homes affected. {area.crew ?? 'No crew assigned'}. Planned start{' '}
        {formatDate(area.digStartOn)}.{summary.daysLeft !== '' && ` Ticket: ${summary.daysLeft.toLowerCase()}.`}
      </p>

      {summary.state === 'Stop digging' && (
        <section className="banner stop" role="alert">
          <h3>Stop digging</h3>
          <ul>
            {summary.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </section>
      )}
      {summary.renewal !== null && (
        <section className="banner renew" aria-label="Renew now">
          <h3>Renew now</h3>
          <p>{summary.renewal}</p>
          <button type="button" onClick={() => onAction({ type: 'renewTicket', areaId: area.id })}>
            Record renewal request
          </button>
          <p className="soft">This only records it here. Make the actual request with Kansas 811 first.</p>
        </section>
      )}

      {area.status === 'Planned' && (
        <section className="card" aria-labelledby="start-heading">
          <h3 id="start-heading">Can this crew start today?</h3>
          {summary.reasons.length === 0 ? (
            <p>Yes. The ticket is clear and residents have been told.</p>
          ) : (
            <>
              <p>Not yet. Fix {summary.reasons.length === 1 ? 'this' : 'all of these'} first:</p>
              <ul id="start-blockers">
                {summary.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </>
          )}
          <button
            type="button"
            className="primary"
            disabled={summary.reasons.length > 0}
            aria-describedby={summary.reasons.length > 0 ? 'start-blockers' : undefined}
            onClick={() => onAction({ type: 'startWork', areaId: area.id })}
          >
            Start work
          </button>
        </section>
      )}
      {area.status === 'In Progress' && (
        <button type="button" className="primary" onClick={() => onAction({ type: 'finishWork', areaId: area.id })}>
          Finish work
        </button>
      )}

      <p className="reminder">
        <strong>Hit or damaged a line?</strong> Tell the utility owner and Kansas 811 (call 811) right away. If gas or
        fluid is escaping, or an electric line is damaged, call 911 first.
      </p>

      <section aria-labelledby="tickets-heading">
        <h3 id="tickets-heading">811 tickets and utility responses</h3>
        {area.tickets.toReversed().map((ticket) => (
          <TicketCard
            key={ticket.id}
            areaId={area.id}
            ticket={ticket}
            today={today}
            locked={locked}
            onAction={onAction}
          />
        ))}
      </section>

      <section aria-labelledby="notices-heading">
        <h3 id="notices-heading">Resident notices</h3>
        {area.notices.length === 0 && <p>No notices yet.</p>}
        {area.notices.map((notice) => (
          <NoticeCard key={notice.id} areaId={area.id} notice={notice} locked={locked} onAction={onAction} />
        ))}
        {!locked && (
          <div className="actions">
            <button type="button" onClick={() => onAction({ type: 'addNotice', areaId: area.id, noticeType: 'Door hanger' })}>
              Draft a door hanger
            </button>
            <button type="button" onClick={() => onAction({ type: 'addNotice', areaId: area.id, noticeType: 'Text' })}>
              Draft a text
            </button>
          </div>
        )}
      </section>

      <AuditLog entries={audit} />
    </>
  )
}
