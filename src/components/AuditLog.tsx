import type { AuditEntry } from '../lib/schemas'

const timeFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago',
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function AuditLog({ entries }: { entries: AuditEntry[] }) {
  return (
    <section aria-labelledby="audit-heading">
      <h3 id="audit-heading">Audit log</h3>
      {entries.length === 0 ? (
        <p>No changes yet. Sample areas start with an empty log.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">When (Central)</th>
                <th scope="col">What changed</th>
                <th scope="col">From</th>
                <th scope="col">To</th>
              </tr>
            </thead>
            <tbody>
              {entries.toReversed().map((entry) => (
                <tr key={entry.id}>
                  <td>{timeFormat.format(new Date(entry.changedAt))}</td>
                  <td>{entry.field}</td>
                  <td>{entry.oldValue ?? 'None'}</td>
                  <td>{entry.newValue ?? 'None'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
