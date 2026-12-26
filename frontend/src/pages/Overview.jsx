import { useMemo } from 'react'
import { ArrowRight, Ban, Check, Clock3, Shield, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/common/PageHeader'
import SectionHeading from '../components/common/SectionHeading'
import { EmptyState, ErrorState, LoadingState } from '../components/common/StatePanel'
import EventTable from '../components/common/EventTable'
import DecisionChart from '../components/charts/DecisionChart'
import ActivityChart from '../components/charts/ActivityChart'
import { useSecurityData } from '../hooks/SecurityDataContext'

export default function Overview() {
  const { events, reportedTotal, eventsLoading, eventsError, refreshEvents, isHealthy } = useSecurityData()
  const counts = useMemo(() => events.reduce((summary, event) => {
    const decision = event.decision?.toUpperCase()
    if (decision === 'ALLOW') summary.allowed += 1
    if (decision === 'BLOCK') summary.blocked += 1
    return summary
  }, { allowed: 0, blocked: 0 }), [events])
  const blockRate = events.length ? Math.round((counts.blocked / events.length) * 100) : 0
  const metrics = [
    { title: 'Recorded events', value: eventsError && !events.length ? '—' : events.length, caption: `Latest ${reportedTotal} returned by API`, icon: Shield, tone: 'blue' },
    { title: 'Allowed requests', value: eventsError && !events.length ? '—' : counts.allowed, caption: 'ALLOW decisions in loaded records', icon: Check, tone: 'green' },
    { title: 'Blocked requests', value: eventsError && !events.length ? '—' : counts.blocked, caption: 'BLOCK decisions in loaded records', icon: Ban, tone: 'rose' },
    { title: 'Block rate', value: eventsError && !events.length ? '—' : `${blockRate}%`, caption: 'Blocked ÷ loaded events', icon: ShieldAlert, tone: 'violet' },
  ]
  const blockedEvents = events.filter((event) => event.decision?.toUpperCase() === 'BLOCK').slice(0, 4)

  return (
    <>
      <PageHeader
        eyebrow="SECURITY OVERVIEW"
        title="Your runtime, at a glance"
        description="A clear view of decisions recorded by the AgentShield runtime."
        actions={<span className={`health-summary ${isHealthy ? 'healthy' : 'unhealthy'}`}><span />{isHealthy ? 'API operational' : 'API unavailable'}</span>}
      />
      {eventsError && <ErrorState message={eventsError} onRetry={() => void refreshEvents()} />}
      <section className="metric-grid" aria-label="Security event metrics">
        {metrics.map((metric) => (
          <article className="metric-card glass-card" key={metric.title}>
            <div className={`metric-icon ${metric.tone}`}><metric.icon size={19} strokeWidth={1.8} /></div>
            <span className="metric-title">{metric.title}</span>
            <strong className="metric-value">{eventsLoading && !events.length ? '…' : metric.value}</strong>
            <span className="metric-caption">{metric.caption}</span>
          </article>
        ))}
      </section>
      <div className="overview-grid">
        <section className="panel glass-card activity-panel">
          <SectionHeading title="Security activity" detail="Recorded event count · last 7 days" />
          {eventsLoading && !events.length ? <LoadingState /> : <ActivityChart events={events} />}
          <div className="chart-footnote"><Clock3 size={13} /> Events are grouped by day from available audit records only.</div>
        </section>
        <section className="panel glass-card decision-panel">
          <SectionHeading title="Decision distribution" detail="Across loaded audit records" />
          {eventsLoading && !events.length ? <LoadingState /> : <DecisionChart events={events} compact />}
        </section>
      </div>
      <section className="panel glass-card table-panel">
        <SectionHeading
          title="Latest security events"
          detail="Most recent events returned by the audit API"
          action={<Link className="subtle-link" to="/audit">View audit logs <ArrowRight size={14} /></Link>}
        />
        {eventsLoading && !events.length ? <LoadingState /> : eventsError && !events.length ? null : events.length ? (
          <EventTable events={events.slice(0, 6)} compact />
        ) : (
          <EmptyState title="No security events yet" description="Once the runtime evaluates a tool action, its audit record will appear here." />
        )}
      </section>
      <section className="panel glass-card incident-panel">
        <SectionHeading
          title="Latest blocked incidents"
          detail="Blocked decisions in the loaded audit records"
          action={<Link className="subtle-link" to="/incidents">View incidents <ArrowRight size={14} /></Link>}
        />
        {eventsLoading && !events.length ? <LoadingState /> : blockedEvents.length ? (
          <div className="incident-list">
            {blockedEvents.map((event) => (
              <div className="incident-row" key={event.id}>
                <div className="incident-mark"><ShieldAlert size={16} /></div>
                <div className="incident-main"><strong>{event.tool_name}</strong><span>{event.reason}</span></div>
                <span className="incident-id">#{event.id}</span>
              </div>
            ))}
          </div>
        ) : eventsError && !events.length ? null : (
          <EmptyState title="No blocked events in this record set" description="The latest audit records do not contain a blocked decision." />
        )}
      </section>
    </>
  )
}
