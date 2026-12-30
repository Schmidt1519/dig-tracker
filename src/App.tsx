import { useState } from 'react'
import { AddAreaForm } from './components/AddAreaForm'
import { AreaPage } from './components/AreaPage'
import { Dashboard } from './components/Dashboard'
import { formatDate } from './lib/dates'
import { useTracker } from './useTracker'

type View = { name: 'dashboard' } | { name: 'add' } | { name: 'area'; areaId: string }

function App() {
  const { state, today, message, update, reset, dismiss } = useTracker()
  const [view, setView] = useState<View>({ name: 'dashboard' })
  const [hasNavigated, setHasNavigated] = useState(false)

  function go(next: View) {
    dismiss()
    setHasNavigated(true)
    setView(next)
  }

  const area = view.name === 'area' ? state.areas.find(({ id }) => id === view.areaId) : undefined
  const showDashboard = view.name !== 'add' && area === undefined

  return (
    <>
      <header>
        <h1>Dig Ticket and Resident Notice Tracker</h1>
        <p>Today is {formatDate(today)}</p>
      </header>
      <p className="notice-811">
        <strong>This demo does not replace calling 811.</strong> Always contact Kansas 811 before you dig.
      </p>

      <main>
        <div role="alert">
          {message !== null && (
            <p className="banner stop">
              {message}{' '}
              <button type="button" className="link" onClick={dismiss}>
                Dismiss
              </button>
            </p>
          )}
        </div>

        {view.name === 'add' && (
          <AddAreaForm
            today={today}
            onSave={(input) => {
              if (update({ type: 'addArea', input })) go({ name: 'dashboard' })
            }}
            onCancel={() => go({ name: 'dashboard' })}
          />
        )}
        {area !== undefined && (
          <AreaPage
            key={area.id}
            area={area}
            audit={state.audit.filter((entry) => entry.digAreaId === area.id)}
            today={today}
            onAction={update}
            onBack={() => go({ name: 'dashboard' })}
          />
        )}
        {showDashboard && (
          <Dashboard
            areas={state.areas}
            today={today}
            focusHeading={hasNavigated}
            onOpen={(areaId) => go({ name: 'area', areaId })}
            onAdd={() => go({ name: 'add' })}
          />
        )}
      </main>

      <footer>
        <p>
          Unofficial demo built from public information. Not affiliated with any internet provider. All areas, crews and
          tickets are invented. Changes are saved only in this browser.
        </p>
        <button
          type="button"
          onClick={() => {
            if (window.confirm('Reset to sample data? Your changes and the audit log will be erased.')) {
              reset()
              go({ name: 'dashboard' })
            }
          }}
        >
          Reset to sample data
        </button>
      </footer>
    </>
  )
}

export default App
