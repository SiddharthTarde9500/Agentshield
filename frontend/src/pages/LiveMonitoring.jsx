import { useMemo, useState } from 'react'
import { Activity, Radio, RefreshCw } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import SectionHeading from '../components/common/SectionHeading'
import { EmptyState, ErrorState, LoadingState } from '../components/common/StatePanel'
import EventTable from '../components/common/EventTable'
import EventDetailsDialog from '../components/common/EventDetailsDialog'
import { useSecurityData } from '../hooks/SecurityDataContext'

export default function LiveMonitoring() {
  const { events, eventsLoading, eventsError, lastUpdated, refreshEvents } = useSecurityData()
  const [selectedEvent, setSelectedEvent] = useState(null)
  const recentEvents = useMemo(() => events.slice(0, 100), [events])

  return (
    <>
      <PageHeader
        eyebrow="RUNTIME ACTIVITY"
        title="Live monitoring"
        description="Recent audit events refresh automatically every 5 seconds while this page is open."
        actions={
          <button className="button button-secondary" disabled={eventsLoading} onClick={() => void refreshEvents()} type="button">
            <RefreshCw size={15} className={eventsLoading ? 'spin' : ''} /> Refresh now
          </button>
        }
      />
      <div className="monitoring-note"><Radio size={16} /><span><strong>Periodic updates</strong> · This view polls the audit API; it is not a streaming connection.</span><span className="monitoring-updated">{lastUpdated ? `Last fetch ${lastUpdated.toLocaleTimeString()}` : 'Waiting for first fetch'}</span></div>
      {eventsError && <ErrorState message={eventsError} onRetry={() => void refreshEvents()} />}
      <section className="panel glass-card table-panel full-table-panel">
        <SectionHeading title="Latest security events" detail={`Showing up to ${recentEvents.length} newest records`} />
        {eventsLoading && !events.length ? <LoadingState /> : eventsError && !events.length ? null : recentEvents.length ? (
          <EventTable events={recentEvents} onSelect={setSelectedEvent} />
        ) : (
          <EmptyState title="Monitoring is ready" description="No security events have been recorded yet. Events will appear here after a tool call is evaluated." />
        )}
      </section>
      <EventDetailsDialog event={selectedEvent} onClose={() => setSelectedEvent(null)} />
    </>
  )
}
