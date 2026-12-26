import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import SectionHeading from '../components/common/SectionHeading'
import { EmptyState, ErrorState, LoadingState } from '../components/common/StatePanel'
import EventTable from '../components/common/EventTable'
import EventDetailsDialog from '../components/common/EventDetailsDialog'
import { useSecurityData } from '../hooks/SecurityDataContext'

const PAGE_SIZE = 25

export default function AuditLogs() {
  const { events, reportedTotal, eventsLoading, eventsError, refreshEvents } = useSecurityData()
  const [search, setSearch] = useState('')
  const [decision, setDecision] = useState('all')
  const [page, setPage] = useState(1)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const filtered = useMemo(() => events.filter((event) => {
    const query = search.toLowerCase()
    const searchMatch = `${event.id} ${event.timestamp} ${event.tool_name} ${event.reason} ${event.taint_labels.join(' ')}`.toLowerCase().includes(query)
    return searchMatch && (decision === 'all' || event.decision?.toUpperCase() === decision)
  }), [events, search, decision])
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageEvents = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  function changeSearch(value) { setSearch(value); setPage(1) }
  function changeDecision(value) { setDecision(value); setPage(1) }

  return (
    <>
      <PageHeader
        eyebrow="AUDIT TRAIL"
        title="Audit logs"
        description="Search and inspect the event records returned by the backend audit endpoint."
        actions={<button className="button button-secondary" disabled={eventsLoading} onClick={() => void refreshEvents()} type="button">Refresh logs</button>}
      />
      {eventsError && <ErrorState message={eventsError} onRetry={() => void refreshEvents()} />}
      <section className="panel glass-card table-panel full-table-panel">
        <SectionHeading title="Security event log" detail={`${filtered.length} matching · ${reportedTotal} returned by API`} />
        <div className="filter-toolbar">
          <label className="search-field"><Search size={16} /><input aria-label="Search audit logs" onChange={(event) => changeSearch(event.target.value)} placeholder="Search by tool, reason, labels or ID" value={search} /></label>
          <label className="select-field"><select aria-label="Filter by decision" onChange={(event) => changeDecision(event.target.value)} value={decision}><option value="all">All decisions</option><option value="ALLOW">Allowed</option><option value="BLOCK">Blocked</option></select></label>
        </div>
        {eventsLoading && !events.length ? <LoadingState /> : eventsError && !events.length ? null : pageEvents.length ? (
          <>
            <EventTable events={pageEvents} onSelect={setSelectedEvent} />
            <div className="pagination">
              <span>Showing {filtered.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}</span>
              <div>
                <button aria-label="Previous page" className="icon-button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} type="button"><ChevronLeft size={17} /></button>
                <span className="page-count">{currentPage} / {pageCount}</span>
                <button aria-label="Next page" className="icon-button" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)} type="button"><ChevronRight size={17} /></button>
              </div>
            </div>
          </>
        ) : (
          <EmptyState title={events.length ? 'No matching audit records' : 'No audit events recorded'} description={events.length ? 'Try another search term or decision filter.' : 'Newly recorded tool decisions will appear here.'} />
        )}
      </section>
      <EventDetailsDialog event={selectedEvent} onClose={() => setSelectedEvent(null)} />
    </>
  )
}
