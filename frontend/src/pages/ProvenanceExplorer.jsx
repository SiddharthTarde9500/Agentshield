import { Boxes, CircleHelp, GitBranch, ShieldCheck } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import SectionHeading from '../components/common/SectionHeading'
import { EmptyState, ErrorState } from '../components/common/StatePanel'
import TaintLabels from '../components/common/TaintLabels'
import { useSecurityData } from '../hooks/SecurityDataContext'

export default function ProvenanceExplorer() {
  const { events, eventsError, refreshEvents } = useSecurityData()
  const withLabels = events.filter((event) => event.taint_labels.length || event.taint_labels_invalid)

  return (
    <>
      <PageHeader eyebrow="DATA CONTEXT" title="Provenance explorer" description="Inspect the provenance signals currently included with recorded tool events." />
      <div className="notice-banner"><span className="notice-info">i</span><span>Full source attribution and end-to-end lineage are not available through the current backend API. This view does not infer a source or trust status.</span></div>
      {eventsError && <ErrorState message={eventsError} onRetry={() => void refreshEvents()} />}
      <div className="provenance-summary-grid">
        <article className="panel glass-card provenance-summary"><div className="provenance-icon blue"><Boxes size={18} /></div><span>Information source</span><strong>Not provided by API</strong><small>Source attribution is unavailable in current audit records.</small></article>
        <article className="panel glass-card provenance-summary"><div className="provenance-icon violet"><ShieldCheck size={18} /></div><span>Trust classification</span><strong>Not provided by API</strong><small>No trusted / untrusted status is exposed for these records.</small></article>
        <article className="panel glass-card provenance-summary"><div className="provenance-icon green"><GitBranch size={18} /></div><span>Data flow</span><strong>Development status</strong><small>Complete provenance lineage is not currently exposed.</small></article>
      </div>
      <section className="panel glass-card table-panel">
        <SectionHeading title="Recorded taint labels" detail={`${withLabels.length} events include taint label data`} />
        {withLabels.length ? <div className="provenance-list">{withLabels.slice(0, 30).map((event) => <div className="provenance-row" key={event.id}><div className="provenance-event"><strong>{event.tool_name}</strong><span>Event #{event.id}</span></div><TaintLabels labels={event.taint_labels} invalid={event.taint_labels_invalid} /></div>)}</div> : (
          <EmptyState title="No taint labels in available records" description="The audit events currently returned by the backend do not include recorded taint labels." />
        )}
      </section>
      <div className="provenance-footnote"><CircleHelp size={15} /> Labels are displayed as recorded; no source trust or data-flow conclusion is inferred from them.</div>
    </>
  )
}
