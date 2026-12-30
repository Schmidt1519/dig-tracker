import { useState } from 'react'
import { formatDate } from '../lib/dates'
import type { Notice } from '../lib/schemas'
import type { Action } from '../lib/store'

interface Props {
  areaId: string
  notice: Notice
  locked: boolean
  onAction: (action: Action) => void
}

export function NoticeCard({ areaId, notice, locked, onAction }: Props) {
  const [text, setText] = useState(notice.body)
  const target = { areaId, noticeId: notice.id }
  const unsaved = text !== notice.body
  const canEdit = notice.status === 'Draft' && !locked

  return (
    <article className="card">
      <h4>
        {notice.type}: {notice.status}
        {notice.deliveredOn !== null && ` ${formatDate(notice.deliveredOn)}`}
      </h4>
      {canEdit ? (
        <>
          <label htmlFor={`${notice.id}-body`}>Notice text</label>
          <textarea
            id={`${notice.id}-body`}
            rows={notice.type === 'Text' ? 3 : 9}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <div className="actions">
            <button type="button" disabled={!unsaved} onClick={() => onAction({ type: 'editNotice', ...target, body: text })}>
              Save text
            </button>
            {/* Approving only works on saved text, so the approved words are always the ones on screen. */}
            <button type="button" disabled={unsaved} onClick={() => onAction({ type: 'approveNotice', ...target })}>
              Approve
            </button>
            {unsaved && <span className="soft">Save the text before approving it.</span>}
          </div>
        </>
      ) : (
        <p className="notice-body">{notice.body}</p>
      )}
      {notice.status === 'Approved' && !locked && (
        <button type="button" onClick={() => onAction({ type: 'deliverNotice', ...target })}>
          Record as delivered today
        </button>
      )}
    </article>
  )
}
