import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import SectionHeading from '../components/common/SectionHeading'
import { EmptyState, ErrorState, LoadingState } from '../components/common/StatePanel'
import EventTable from '../components/common/EventTable'
import EventDetailsDialog from '../components/common/EventDetailsDialog'
import { useSecurityData } from '../hooks/SecurityDataContext'

export default function IncidentHistory() {
  const { events, eventsLoading, eventsError, refreshEvents } = useSecurityData()
  const [search, setSearch] = useState('')
  const [tool, setTool] = useState('all')
  const [selectedEvent, setSelectedEvent] = useState(null)
  const blocked = useMemo(() => events.filter((event) => event.decision?.toUpperCase() === 'BLOCK'), [events])
  const tools = [...new Set(blocked.map((event) => event.tool_name))].sort()
  const visible = blocked.filter((event) => {
    const searchable = `${event.id} ${event.tool_name} ${event.reason} ${event.taint_labels.join(' ')}`.toLowerCase()
    return searchable.includes(search.toLowerCase()) && (tool === 'all' || tool === event.tool_name)
  })

  return (
    <>
      <PageHeader eyebrow="REVIEW & INVESTIGATE" title="Incident history" description="Review blocked tool actions recorded in the audit log. No records are inferred or generated." />
      {eventsError && <ErrorState message={eventsError} onRetry={() => void refreshEvents()} />}
      <section className="panel glass-card table-panel full-table-panel">
        <SectionHeading title="Blocked events" detail={`${visible.length} matching · ${blocked.length} blocked in loaded records`} />
        <div className="filter-toolbar">
          <label className="search-field"><Search size={16} /><input aria-label="Search incidents" onChange={(event) => setSearch(event.target.value)} placeholder="Search tool, reason, label or event ID" value={search} /></label>
          <label className="select-field"><SlidersHorizontal size={15} /><select aria-label="Filter by tool" onChange={(event) => setTool(event.target.value)} value={tool}><option value="all">All tools</option>{tools.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
        </div>
        {eventsLoading && !events.length ? <LoadingState /> : eventsError && !events.length ? null : visible.length ? (
          <EventTable events={visible} onSelect={setSelectedEvent} />
        ) : (
          <EmptyState title={blocked.length ? 'No matching incidents' : 'No blocked events recorded'} description={blocked.length ? 'Try adjusting your search or tool filter.' : 'Blocked decisions will appear here when the runtime records them.'} />
        )}
      </section>
      <EventDetailsDialog event={selectedEvent} onClose={() => setSelectedEvent(null)} />
    </>
  )
}
