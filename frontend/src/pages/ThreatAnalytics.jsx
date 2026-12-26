import { useMemo } from 'react'
import PageHeader from '../components/common/PageHeader'
import SectionHeading from '../components/common/SectionHeading'
import { EmptyState, ErrorState, LoadingState } from '../components/common/StatePanel'
import DecisionChart from '../components/charts/DecisionChart'
import ActivityChart from '../components/charts/ActivityChart'
import ToolUsageChart from '../components/charts/ToolUsageChart'
import { useSecurityData } from '../hooks/SecurityDataContext'

export default function ThreatAnalytics() {
  const { events, eventsLoading, eventsError, refreshEvents } = useSecurityData()
  const blocked = useMemo(() => events.filter((event) => event.decision?.toUpperCase() === 'BLOCK'), [events])

  return (
    <>
      <PageHeader eyebrow="DESCRIPTIVE ANALYTICS" title="Threat analytics" description="Explore patterns across the security events currently available from the audit API." />
      <div className="notice-banner"><span className="notice-info">i</span><span>These charts describe recorded audit events only. They do not measure attack detection accuracy or establish that a threat was detected.</span></div>
      {eventsError && <ErrorState message={eventsError} onRetry={() => void refreshEvents()} />}
      {eventsLoading && !events.length ? <LoadingState /> : eventsError && !events.length ? null : events.length ? (
        <>
          <div className="analytics-grid">
            <section className="panel glass-card"><SectionHeading title="ALLOW / BLOCK distribution" detail={`${events.length} loaded audit records`} /><DecisionChart events={events} /></section>
            <section className="panel glass-card"><SectionHeading title="Tool usage" detail="Most-used tools in loaded records" /><ToolUsageChart events={events} /></section>
          </div>
          <section className="panel glass-card analytics-timeline"><SectionHeading title="Security event timeline" detail="Recorded events grouped by day · last 7 days" /><ActivityChart events={events} /><p className="chart-footnote">Only days with available recorded events are plotted.</p></section>
          <section className="panel glass-card analytics-timeline"><SectionHeading title="Blocked request trend" detail="Blocked audit decisions grouped by day · last 7 days" />
            {blocked.length ? <ActivityChart events={blocked} /> : <EmptyState title="No blocked events in the loaded records" description="There is no blocked request trend to display." />}
          </section>
        </>
      ) : (
        <section className="panel glass-card"><EmptyState title="Analytics will appear with your audit data" description="Charts use only events returned from the AgentShield audit endpoint." /></section>
      )}
    </>
  )
}
