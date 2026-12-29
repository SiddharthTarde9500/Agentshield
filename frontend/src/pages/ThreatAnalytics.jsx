import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Ban,
  BarChart3,
  CheckCircle2,
  Clock3,
  Database,
  Fingerprint,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Target,
  Zap,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import PageHeader from '../components/common/PageHeader'
import SectionHeading from '../components/common/SectionHeading'
import EventDetailsDialog from '../components/common/EventDetailsDialog'
import { EmptyState, ErrorState, LoadingState } from '../components/common/StatePanel'
import { useSecurityData } from '../hooks/SecurityDataContext'
import { formatTimestamp } from '../utils/format'

const SEVERITY_COLORS = {
  CRITICAL: '#DC2626',
  HIGH: '#F97316',
  MEDIUM: '#F59E0B',
  LOW: '#2563EB',
}

function countValues(values) {
  const counts = new Map()
  values.forEach((value) => {
    if (!value) return
    counts.set(value, (counts.get(value) || 0) + 1)
  })
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
}

function buildTimeline(events) {
  const counts = new Map()
  events.forEach((event) => {
    const date = new Date(event.timestamp)
    if (Number.isNaN(date.getTime())) return
    const key = date.toISOString().slice(0, 10)
    counts.set(key, (counts.get(key) || 0) + 1)
  })
  return [...counts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({
      date,
      label: new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      count,
    }))
}

function chartTooltipStyle() {
  return {
    border: '1px solid rgba(148,163,184,.24)',
    borderRadius: 10,
    background: 'rgba(255,255,255,.96)',
    boxShadow: '0 10px 28px rgba(30,64,175,.10)',
    fontSize: 10,
  }
}

function SeverityBadge({ severity }) {
  const value = severity?.toUpperCase() || 'LOW'
  return <span className={`threat-severity severity-${value.toLowerCase()}`}>{value}</span>
}

function DecisionBadge({ decision }) {
  const blocked = decision?.toUpperCase() === 'BLOCK'
  return <span className={`threat-decision ${blocked ? 'blocked' : 'allowed'}`}>{blocked ? 'BLOCKED' : 'ALLOWED'}</span>
}

function CompactRanking({ title, icon: Icon, rows, empty }) {
  return (
    <article className="intelligence-card glass-card">
      <div className="intelligence-heading"><span><Icon size={17} /></span><h3>{title}</h3></div>
      {rows.length ? (
        <div className="intelligence-list">
          {rows.slice(0, 5).map((row, index) => (
            <div className="intelligence-row" key={row.name}>
              <span className="intelligence-rank">{String(index + 1).padStart(2, '0')}</span>
              <strong>{row.name}</strong>
              <span className="intelligence-count">{row.count}</span>
            </div>
          ))}
        </div>
      ) : <div className="intelligence-empty">{empty}</div>}
    </article>
  )
}

export default function ThreatAnalytics() {
  const { events, eventsLoading, eventsError, lastUpdated, isHealthy, refreshEvents } = useSecurityData()
  const [selectedEvent, setSelectedEvent] = useState(null)

  const analytics = useMemo(() => {
    const blocked = events.filter((event) => event.decision?.toUpperCase() === 'BLOCK')
    const allowed = events.filter((event) => event.decision?.toUpperCase() === 'ALLOW')
    const highRisk = events.filter((event) => ['HIGH', 'CRITICAL'].includes(event.severity?.toUpperCase()))
    const severityCounts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 }
    events.forEach((event) => {
      const severity = event.severity?.toUpperCase()
      if (severityCounts[severity] !== undefined) severityCounts[severity] += 1
    })
    const severityData = Object.entries(severityCounts).map(([name, count]) => ({ name, count, color: SEVERITY_COLORS[name] }))
    const decisionData = [
      { name: 'ALLOW', count: allowed.length, color: '#16A34A' },
      { name: 'BLOCK', count: blocked.length, color: '#DC2626' },
    ]
    const riskCategories = countValues(events.map((event) => event.risk_category).filter((value) => value && value !== 'NONE'))
    const rules = countValues(events.flatMap((event) => event.triggered_rules || []))
    const sequences = countValues(events.map((event) => (event.observed_tool_sequence || []).join(' → ')).filter(Boolean))
    const taintLabels = countValues(events.flatMap((event) => event.taint_labels || []))
    const blockedTools = countValues(blocked.map((event) => event.tool_name))
    const piiEvents = events.filter((event) => event.pii_detected)
    const timeline = buildTimeline(events)
    return {
      blocked,
      allowed,
      highRisk,
      severityData,
      decisionData,
      riskCategories,
      rules,
      sequences,
      taintLabels,
      blockedTools,
      piiEvents,
      timeline,
    }
  }, [events])

  const kpis = [
    { title: 'Total Security Events', value: events.length, label: 'Loaded audit records', icon: Database, tone: 'blue' },
    { title: 'Blocked Threats', value: analytics.blocked.length, label: 'BLOCK decisions', icon: Ban, tone: 'red' },
    { title: 'High-Risk Events', value: analytics.highRisk.length, label: 'HIGH / CRITICAL severity', icon: ShieldAlert, tone: 'orange' },
    { title: 'Allowed Operations', value: analytics.allowed.length, label: 'ALLOW decisions', icon: CheckCircle2, tone: 'green' },
  ]

  return (
    <>
      <PageHeader
        eyebrow="SECURITY INTELLIGENCE"
        title="Threat Analytics"
        description="Security intelligence, threat patterns and runtime risk analysis."
        actions={
          <div className="analytics-header-actions">
            <span className={`analytics-status ${isHealthy ? 'online' : 'offline'}`}><span />{isHealthy ? 'Monitoring active' : 'Backend unavailable'}</span>
            <span className="analytics-updated"><Clock3 size={13} />{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : 'Not updated'}</span>
            <button className="button button-secondary" disabled={eventsLoading} onClick={() => void refreshEvents()} type="button"><RefreshCw className={eventsLoading ? 'spin' : ''} size={15} />Refresh</button>
          </div>
        }
      />

      <div className="analytics-notice"><ShieldCheck size={16} /><span>These analytics describe recorded audit events only. They do not measure detection accuracy or establish that a threat was detected.</span></div>
      {eventsError && <ErrorState message={eventsError} onRetry={() => void refreshEvents()} />}

      {eventsLoading && !events.length ? <LoadingState /> : eventsError && !events.length ? null : events.length ? (
        <>
          <section className="threat-kpi-grid" aria-label="Threat analytics metrics">
            {kpis.map((kpi) => {
              const Icon = kpi.icon
              return (
                <article className={`threat-kpi glass-card tone-${kpi.tone}`} key={kpi.title}>
                  <div className="threat-kpi-top"><span className="threat-kpi-icon"><Icon size={20} /></span><span className="threat-kpi-indicator" /></div>
                  <span className="threat-kpi-title">{kpi.title}</span>
                  <strong>{kpi.value}</strong>
                  <small>{kpi.label}</small>
                </article>
              )
            })}
          </section>

          <div className="threat-chart-grid">
            <section className="threat-chart-card glass-card">
              <SectionHeading title="Security Events Over Time" detail="Recorded events grouped by available audit date" />
              {analytics.timeline.length ? (
                <div className="threat-chart">
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={analytics.timeline} margin={{ top: 12, right: 15, left: -15, bottom: 5 }}>
                      <defs><linearGradient id="threatActivity" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#2563EB" stopOpacity={0.24} /><stop offset="95%" stopColor="#2563EB" stopOpacity={0.01} /></linearGradient></defs>
                      <CartesianGrid stroke="rgba(148,163,184,.16)" vertical={false} />
                      <XAxis axisLine={false} dataKey="label" tickLine={false} tick={{ fill: '#64748B', fontSize: 10 }} />
                      <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 10 }} />
                      <Tooltip contentStyle={chartTooltipStyle()} labelFormatter={(label) => `Date: ${label}`} formatter={(value) => [value, 'Security events']} />
                      <Area dataKey="count" type="monotone" stroke="#2563EB" strokeWidth={2.5} fill="url(#threatActivity)" activeDot={{ r: 4, fill: '#2563EB', stroke: '#fff', strokeWidth: 2 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : <EmptyState title="No timestamped events" description="The loaded audit records do not contain valid timestamps." />}
            </section>

            <section className="threat-chart-card glass-card">
              <SectionHeading title="Threat Severity Distribution" detail="Severity values from loaded audit records" />
              <div className="severity-chart-layout">
                <div className="severity-donut">
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={analytics.severityData} dataKey="count" nameKey="name" innerRadius="64%" outerRadius="88%" paddingAngle={2} stroke="none">
                        {analytics.severityData.map((entry) => <Cell fill={entry.color} key={entry.name} />)}
                      </Pie>
                      <Tooltip contentStyle={chartTooltipStyle()} formatter={(value, name) => [`${value} events`, name]} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="severity-donut-center"><strong>{events.length}</strong><span>events</span></div>
                </div>
                <div className="severity-legend">
                  {analytics.severityData.map((item) => {
                    const percent = events.length ? Math.round((item.count / events.length) * 100) : 0
                    return <div key={item.name}><span style={{ background: item.color }} /><strong>{item.name}</strong><span>{item.count}</span><small>{percent}%</small></div>
                  })}
                </div>
              </div>
            </section>

            <section className="threat-chart-card glass-card">
              <SectionHeading title="Security Decision Distribution" detail="Actual ALLOW and BLOCK counts" />
              <div className="decision-bar-chart">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={analytics.decisionData} layout="vertical" margin={{ top: 15, right: 25, left: 10, bottom: 5 }}>
                    <CartesianGrid stroke="rgba(148,163,184,.16)" horizontal={false} />
                    <XAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 10 }} type="number" />
                    <YAxis axisLine={false} dataKey="name" tickLine={false} tick={{ fill: '#172554', fontSize: 10, fontWeight: 700 }} type="category" width={55} />
                    <Tooltip contentStyle={chartTooltipStyle()} formatter={(value) => [`${value} events`, 'Count']} />
                    <Bar dataKey="count" radius={[0, 7, 7, 0]} barSize={38}>
                      {analytics.decisionData.map((entry) => <Cell fill={entry.color} key={entry.name} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="threat-chart-card glass-card">
              <SectionHeading title="Threat Category Breakdown" detail="Available risk categories from loaded records" />
              {analytics.riskCategories.length ? (
                <div className="risk-category-chart">
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={analytics.riskCategories.slice(0, 8)} layout="vertical" margin={{ top: 8, right: 18, left: 5, bottom: 5 }}>
                      <CartesianGrid stroke="rgba(148,163,184,.16)" horizontal={false} />
                      <XAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 10 }} type="number" />
                      <YAxis axisLine={false} dataKey="name" tickLine={false} tick={{ fill: '#172554', fontSize: 9 }} type="category" width={112} />
                      <Tooltip contentStyle={chartTooltipStyle()} formatter={(value) => [`${value} events`, 'Count']} />
                      <Bar dataKey="count" fill="#2563EB" radius={[0, 7, 7, 0]} barSize={24} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <EmptyState title="No risk categories recorded" description="The loaded audit records do not contain a risk category other than NONE." />}
            </section>
          </div>

          <div className="intelligence-section-heading"><div><span className="eyebrow">RISK INTELLIGENCE</span><h2>Risk Intelligence</h2><p>Patterns derived only from fields present in the loaded audit records.</p></div><Target size={24} /></div>
          <div className="intelligence-grid">
            <CompactRanking title="Most Triggered Security Rules" icon={Zap} rows={analytics.rules} empty="No triggered rules recorded." />
            <CompactRanking title="High-Risk Tool Sequences" icon={ArrowUpRight} rows={analytics.sequences} empty="No observed tool sequences recorded." />
            <CompactRanking title="Common Taint Labels" icon={Fingerprint} rows={analytics.taintLabels} empty="No taint labels recorded." />
            <CompactRanking title="Most Frequently Blocked Tools" icon={Ban} rows={analytics.blockedTools} empty="No blocked tools recorded." />
            <article className="intelligence-card pii-card glass-card">
              <div className="intelligence-heading"><span><AlertTriangle size={17} /></span><h3>PII Exposure Incidents</h3></div>
              <div className="pii-total"><strong>{analytics.piiEvents.length}</strong><span>events with pii_detected</span></div>
              {analytics.piiEvents.length ? (
                <div className="pii-types">
                  {countValues(analytics.piiEvents.flatMap((event) => event.pii_entity_types || [])).slice(0, 5).map((item) => <div key={item.name}><span>{item.name}</span><strong>{item.count}</strong></div>)}
                </div>
              ) : <div className="intelligence-empty">No PII exposure incidents recorded.</div>}
            </article>
          </div>

          <section className="recent-threats glass-card">
            <SectionHeading title="Recent Security Events" detail="Latest loaded records with security context" />
            <div className="threat-table-wrap">
              <table className="threat-table">
                <thead><tr><th>Event ID</th><th>Timestamp</th><th>Tool</th><th>Risk category</th><th>Severity</th><th>Decision</th><th>Triggered rule</th></tr></thead>
                <tbody>
                  {events.slice(0, 12).map((event) => (
                    <tr key={event.id} onClick={() => setSelectedEvent(event)}>
                      <td><strong>#{event.id}</strong></td>
                      <td>{formatTimestamp(event.timestamp)}</td>
                      <td><strong>{event.tool_name || 'Unknown tool'}</strong></td>
                      <td>{event.risk_category || 'NONE'}</td>
                      <td><SeverityBadge severity={event.severity} /></td>
                      <td><DecisionBadge decision={event.decision} /></td>
                      <td>{event.triggered_rules?.[0] || 'None recorded'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <EventDetailsDialog event={selectedEvent} onClose={() => setSelectedEvent(null)} />
        </>
      ) : (
        <section className="panel glass-card"><EmptyState title="Analytics will appear with your audit data" description="Charts use only events returned from the AgentShield audit endpoint." /></section>
      )}
    </>
  )
}
