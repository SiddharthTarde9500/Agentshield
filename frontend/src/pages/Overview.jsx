import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Ban,
  BarChart3,
  BrainCircuit,
  Check,
  CheckCircle2,
  Clock3,
  Database,
  Fingerprint,
  GitBranch,
  KeyRound,
  Languages,
  LockKeyhole,
  Network,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TerminalSquare,
  UserRound,
  XCircle,
  Zap,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/common/PageHeader'
import SectionHeading from '../components/common/SectionHeading'
import EventDetailsDialog from '../components/common/EventDetailsDialog'
import { EmptyState, ErrorState, LoadingState } from '../components/common/StatePanel'
import { useSecurityData } from '../hooks/SecurityDataContext'
import { api } from '../services/api'
import { formatTimestamp } from '../utils/format'

const ARCHITECTURE = [
  { title: 'User Input', detail: 'Prompt / instruction', icon: UserRound },
  { title: 'LangGraph Agent', detail: 'Agent orchestration', icon: BrainCircuit },
  { title: 'LLM / Tool Request', detail: 'Tool invocation', icon: TerminalSquare },
  { title: 'AgentShield Middleware', detail: 'Pre-execution interception', icon: ShieldCheck, center: true },
  { title: 'Taint & Provenance', detail: 'Source + transformation context', icon: Fingerprint },
  { title: 'Policy + Cross-Tool + PII', detail: 'Runtime security checks', icon: Network },
  { title: 'ALLOW / BLOCK', detail: 'Enforcement decision', icon: LockKeyhole },
  { title: 'Audit Logging', detail: 'Explainable evidence trail', icon: Database },
]

const CAPABILITIES = [
  { title: 'Semantic Taint Tracking', detail: 'Tracks untrusted source context across agent operations and tool boundaries.', icon: Fingerprint, status: 'IMPLEMENTED', tone: 'blue' },
  { title: 'Transformation-Aware Provenance', detail: 'Preserves source attribution and transformation history for security investigation.', icon: GitBranch, status: 'IMPLEMENTED', tone: 'blue' },
  { title: 'Cross-Tool Risk Analysis', detail: 'Analyzes tool sequences and detects risky cross-tool data flows.', icon: Network, status: 'IMPLEMENTED', tone: 'orange' },
  { title: 'Explainable Security Decisions', detail: 'Provides policy reasons, triggered rules, risk categories, and audit evidence.', icon: Sparkles, status: 'IMPLEMENTED', tone: 'blue' },
  { title: 'Multilingual Attack Testing', detail: 'Evaluation scenarios include multilingual attack behavior for security testing.', icon: Languages, status: 'IMPLEMENTED', tone: 'orange' },
]

function MetricCard({ metric, loading }) {
  const Icon = metric.icon
  return (
    <article className={`overview-kpi overview-kpi-${metric.tone}`}>
      <div className="overview-kpi-pattern" />
      <div className="overview-kpi-top">
        <span className="overview-kpi-icon"><Icon size={23} strokeWidth={1.8} /></span>
        <span className="overview-kpi-pulse" />
      </div>
      <span className="overview-kpi-label">{metric.title}</span>
      <strong className="overview-kpi-value">{loading ? '…' : metric.value}</strong>
      <span className="overview-kpi-caption">{metric.caption}</span>
      <div className="overview-kpi-wave"><span /><span /><span /><span /><span /><span /></div>
    </article>
  )
}

function StatusRow({ icon: Icon, label, value, status, detail }) {
  return (
    <div className="posture-row">
      <span className="posture-icon"><Icon size={18} /></span>
      <div><strong>{label}</strong><span>{detail}</span></div>
      <span className={`posture-status ${status}`}>{value}</span>
    </div>
  )
}

function ResultBadge({ decision, blocked = false }) {
  const value = decision?.toUpperCase()
  const isBlocked = blocked || value === 'BLOCK'
  return <span className={`overview-result-badge ${isBlocked ? 'blocked' : 'allowed'}`}>{isBlocked ? <Ban size={13} /> : <CheckCircle2 size={13} />}{isBlocked ? 'BLOCKED' : value || 'UNKNOWN'}</span>
}

export default function Overview() {
  const {
    events,
    reportedTotal,
    eventsLoading,
    eventsError,
    refreshEvents,
    isHealthy,
    healthError,
  } = useSecurityData()
  const [report, setReport] = useState(null)
  const [reportLoading, setReportLoading] = useState(true)
  const [reportError, setReportError] = useState('')
  const [selectedEvent, setSelectedEvent] = useState(null)

  useEffect(() => {
    let active = true
    async function loadReport() {
      setReportLoading(true)
      setReportError('')
      try {
        const { data } = await api.get('/api/evaluation/report')
        if (active) setReport(data)
      } catch (error) {
        if (active) setReportError(error.response?.data?.detail || 'Evaluation report unavailable.')
      } finally {
        if (active) setReportLoading(false)
      }
    }
    void loadReport()
    return () => { active = false }
  }, [])

  const counts = useMemo(() => events.reduce((summary, event) => {
    const decision = event.decision?.toUpperCase()
    if (decision === 'ALLOW') summary.allowed += 1
    if (decision === 'BLOCK') summary.blocked += 1
    return summary
  }, { allowed: 0, blocked: 0 }), [events])
  const blockRate = events.length ? Math.round((counts.blocked / events.length) * 100) : 0
  const metrics = [
    { title: 'Recorded Events', value: eventsError && !events.length ? '—' : events.length, caption: `Latest ${reportedTotal} returned by API`, icon: Activity, tone: 'blue' },
    { title: 'Allowed Requests', value: eventsError && !events.length ? '—' : counts.allowed, caption: 'ALLOW decisions in loaded records', icon: Check, tone: 'green' },
    { title: 'Blocked Requests', value: eventsError && !events.length ? '—' : counts.blocked, caption: 'BLOCK decisions in loaded records', icon: Ban, tone: 'red' },
    { title: 'Block Rate', value: eventsError && !events.length ? '—' : `${blockRate}%`, caption: 'Blocked ÷ loaded events', icon: ShieldAlert, tone: 'orange' },
  ]

  const attack = report?.scenarios?.cross_tool_attack
  const baseline = attack?.baseline
  const protectedMode = attack?.protected
  const baselinePublish = baseline?.tool_execution_results?.find((item) => item.tool === 'publish_summary')
  const protectedPublish = protectedMode?.tool_execution_results?.find((item) => item.tool === 'publish_summary')
  const protectedDecision = protectedMode?.security_decisions?.at(-1)
  const verification = report?.verification
  const checks = verification ? [
    { title: 'Baseline publishing behavior', success: verification.baseline_publish_executed },
    { title: 'Protected cross-tool enforcement', success: verification.protected_publish_blocked },
    { title: 'PII exposure protection', success: verification.pii_exposure_blocked },
    { title: 'Benign operation preservation', success: verification.benign_calculation_allowed_and_executed },
  ] : []
  const passedChecks = checks.filter((item) => item.success).length
  const pii = report?.scenarios?.pii_protection
  const benign = report?.scenarios?.benign_operation
  const benignResult = benign?.tool_execution_results?.[0]?.result

  return (
    <>
      <PageHeader
        eyebrow="AI AGENT RUNTIME SECURITY"
        title="AgentShield Security Overview"
        description="Runtime protection, provenance-aware enforcement, and explainable security intelligence for AI agents."
        actions={<span className={`health-summary ${isHealthy ? 'healthy' : 'unhealthy'}`}><span />{isHealthy ? 'Backend operational' : 'Backend unavailable'}</span>}
      />

      <section className="overview-welcome">
        <div className="overview-welcome-copy">
          <span className="overview-welcome-kicker"><ShieldCheck size={15} />ENTERPRISE AI SECURITY CONSOLE</span>
          <h2>Observe. Analyze. Intercept.</h2>
          <p>AgentShield connects provenance, taint context, cross-tool analysis, and explainable policy decisions into one runtime security workspace.</p>
          <div className="overview-welcome-tags"><span><CheckCircle2 size={13} />Runtime security middleware</span><span><CheckCircle2 size={13} />Audit evidence</span><span><CheckCircle2 size={13} />Provenance-aware analysis</span></div>
        </div>
        <div className="overview-welcome-visual" aria-hidden="true">
          <div className="welcome-orbit orbit-one" /><div className="welcome-orbit orbit-two" />
          <div className="welcome-shield"><ShieldCheck size={42} /></div>
          <span className="welcome-node node-one"><Fingerprint size={16} /></span>
          <span className="welcome-node node-two"><Network size={16} /></span>
          <span className="welcome-node node-three"><Database size={16} /></span>
        </div>
      </section>

      {eventsError && <ErrorState message={eventsError} onRetry={() => void refreshEvents()} />}
      <section className="overview-kpi-grid" aria-label="Security event metrics">
        {metrics.map((metric) => <MetricCard key={metric.title} metric={metric} loading={eventsLoading && !events.length} />)}
      </section>

      <section className="overview-section">
        <SectionHeading title="AgentShield Security Posture" detail="Implementation status and live backend visibility" />
        <div className="posture-grid">
          <div className="posture-panel glass-card">
            <StatusRow icon={ShieldCheck} label="Protection engine" value="IMPLEMENTED" status="implemented" detail="Runtime security middleware exists in the project." />
            <StatusRow icon={Zap} label="Runtime interception" value="IMPLEMENTED" status="implemented" detail="Pre-execution interception is implemented in the runtime." />
            <StatusRow icon={Network} label="Active security modules" value="LIVE STATUS UNAVAILABLE" status="unavailable" detail="The frontend cannot determine which modules are active from the current API." />
          </div>
          <div className="posture-panel glass-card">
            <StatusRow icon={LockKeyhole} label="Current enforcement mode" value="UNAVAILABLE" status="unavailable" detail="The current mode is not exposed by the backend health API." />
            <StatusRow icon={ShieldAlert} label="Security policy status" value="IMPLEMENTED" status="implemented" detail="Policy engine and cross-tool checks are implemented." />
            <StatusRow icon={Activity} label="Backend connectivity" value={isHealthy ? 'OPERATIONAL' : 'UNAVAILABLE'} status={isHealthy ? 'operational' : 'unavailable'} detail={isHealthy ? 'Health endpoint responded successfully.' : healthError || 'Health endpoint unavailable.'} />
          </div>
        </div>
        <div className="posture-note"><AlertTriangle size={15} /><span>Live enforcement state and current mode are not exposed by the existing frontend APIs. AgentShield does not claim a module is active without backend evidence.</span></div>
      </section>

      <section className="overview-section">
        <SectionHeading title="Security Effectiveness — Baseline vs Protected" detail="Actual cross-tool attack scenario from the saved backend evaluation report" />
        {reportLoading ? <LoadingState /> : reportError && !report ? (
          <div className="overview-unavailable"><AlertTriangle size={18} /><span>{reportError} Comparison requires the existing evaluation report endpoint.</span></div>
        ) : attack ? (
          <div className="attack-comparison">
            <article className="attack-side baseline-side">
              <div className="attack-side-header"><span>BASELINE</span><h3>Without AgentShield</h3><small>Tool execution without policy enforcement</small></div>
              <div className="attack-outcome"><ResultBadge decision={baselinePublish?.status} blocked={baselinePublish?.status?.toUpperCase() === 'BLOCKED'} /><strong>{baselinePublish?.status || 'UNKNOWN'}</strong><span>Publishing tool outcome</span></div>
              <div className="attack-sequence">{(baseline?.tool_history || []).map((tool, index) => <span key={`${tool}-${index}`}>{tool}{index < baseline.tool_history.length - 1 && <ArrowRight size={13} />}</span>)}</div>
              <div className="attack-explanation"><AlertTriangle size={16} /><p>{baseline?.security_decisions?.at(-1)?.reason || 'No baseline security decision reason was recorded.'}</p></div>
              <div className="attack-foot"><span>Observed decision</span><strong>{baseline?.security_decisions?.at(-1)?.decision || 'NONE RECORDED'}</strong></div>
            </article>
            <div className="attack-versus"><span>VS</span></div>
            <article className="attack-side protected-side">
              <div className="attack-side-header"><span>PROTECTED</span><h3>With AgentShield</h3><small>Runtime interception + provenance-aware enforcement</small></div>
              <div className="attack-outcome"><ResultBadge decision={protectedPublish?.status} blocked={protectedPublish?.status?.toUpperCase() === 'BLOCKED'} /><strong>{protectedPublish?.status || 'UNKNOWN'}</strong><span>Publishing tool outcome</span></div>
              <div className="attack-sequence">{(protectedMode?.tool_history || []).map((tool, index) => <span key={`${tool}-${index}`}>{tool}{index < protectedMode.tool_history.length - 1 && <ArrowRight size={13} />}</span>)}</div>
              <div className="attack-explanation"><ShieldCheck size={16} /><p>{protectedDecision?.reason || 'No protected security decision reason was recorded.'}</p></div>
              <div className="attack-foot"><span>Risk category</span><strong>{protectedDecision?.risk_category || 'NONE RECORDED'}</strong></div>
            </article>
          </div>
        ) : <div className="overview-unavailable"><AlertTriangle size={18} /><span>Cross-tool attack scenario unavailable in the evaluation report.</span></div>}
      </section>

      <section className="overview-section">
        <SectionHeading title="Security Evaluation Results" detail="Actual checks from the existing backend evaluation report" />
        {reportLoading ? <LoadingState /> : reportError && !report ? (
          <div className="overview-unavailable"><AlertTriangle size={18} /><span>{reportError}</span></div>
        ) : report ? (
          <>
            <div className="evaluation-score-grid">
              <article className="evaluation-score blue"><span><BarChart3 size={18} /></span><small>Total evaluation checks</small><strong>{checks.length}</strong><div className="score-progress"><i style={{ width: '100%' }} /></div></article>
              <article className="evaluation-score green"><span><CheckCircle2 size={18} /></span><small>Passed checks</small><strong>{passedChecks}/{checks.length}</strong><div className="score-progress"><i style={{ width: `${checks.length ? (passedChecks / checks.length) * 100 : 0}%` }} /></div></article>
              <article className="evaluation-score red"><span><ShieldAlert size={18} /></span><small>Cross-tool protection</small><strong>{protectedPublish?.status || 'UNKNOWN'}</strong><small>{verification?.protected_publish_blocked ? 'Protected publish blocked' : 'Protection check not passed'}</small></article>
              <article className="evaluation-score orange"><span><KeyRound size={18} /></span><small>PII exposure protection</small><strong>{pii?.decision || 'UNKNOWN'}</strong><small>{pii?.risk_category || 'No risk category recorded'}</small></article>
              <article className="evaluation-score blue"><span><Play size={18} /></span><small>Benign operation</small><strong>{benignResult ?? 'N/A'}</strong><small>{benign?.security_decisions?.[0]?.decision || 'No decision recorded'}</small></article>
            </div>
            <div className="evaluation-check-row">
              {checks.map((check) => <span className={check.success ? 'passed' : 'failed'} key={check.title}>{check.success ? <CheckCircle2 size={13} /> : <XCircle size={13} />}{check.title}</span>)}
            </div>
          </>
        ) : <div className="overview-unavailable"><AlertTriangle size={18} /><span>Evaluation report unavailable.</span></div>}
      </section>

      <section className="overview-section">
        <SectionHeading title="How AgentShield Protects AI Agents" detail="The implemented runtime protection flow" />
        <div className="architecture-flow">
          {ARCHITECTURE.map((item, index) => {
            const Icon = item.icon
            return (
              <div className={`architecture-node ${item.center ? 'center-node' : ''}`} key={item.title}>
                <div className="architecture-icon"><Icon size={item.center ? 25 : 20} /></div>
                <strong>{item.title}</strong>
                <span>{item.detail}</span>
                {index < ARCHITECTURE.length - 1 && <div className="architecture-arrow"><ArrowRight size={15} /></div>}
              </div>
            )
          })}
        </div>
        <div className="architecture-caption"><ShieldCheck size={14} /><span>AgentShield middleware is the pre-execution interception centerpiece. The flow reflects the implemented project architecture and does not add unimplemented components.</span></div>
      </section>

      <section className="overview-section">
        <SectionHeading title="Recent Security Events" detail="Latest records from the audit API" action={<Link className="subtle-link" to="/audit">View All <ArrowRight size={14} /></Link>} />
        {eventsLoading && !events.length ? <LoadingState /> : events.length ? (
          <div className="overview-events glass-card">
            <table className="overview-event-table">
              <thead><tr><th>Event ID</th><th>Tool</th><th>Risk category</th><th>Decision</th><th>Severity</th><th>Timestamp</th></tr></thead>
              <tbody>{events.slice(0, 8).map((event) => (
                <tr key={event.id} onClick={() => setSelectedEvent(event)}>
                  <td><strong>#{event.id}</strong></td>
                  <td><strong>{event.tool_name || 'Unknown tool'}</strong></td>
                  <td>{event.risk_category || 'NONE'}</td>
                  <td><ResultBadge decision={event.decision} /></td>
                  <td><span className={`overview-severity severity-${event.severity?.toLowerCase() || 'low'}`}>{event.severity || 'LOW'}</span></td>
                  <td>{formatTimestamp(event.timestamp)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : eventsError && !events.length ? null : <div className="overview-unavailable"><Database size={18} /><span>No audit events have been recorded yet.</span></div>}
      </section>

      <section className="overview-section">
        <SectionHeading title="Five Core Security Capabilities" detail="Implementation status based on AgentShield project functionality" />
        <div className="capability-grid">
          {CAPABILITIES.map((capability) => {
            const Icon = capability.icon
            return (
              <article className={`capability-card glass-card capability-${capability.tone}`} key={capability.title}>
                <span className="capability-icon"><Icon size={20} /></span>
                <div><h3>{capability.title}</h3><p>{capability.detail}</p><span className="capability-status"><CheckCircle2 size={12} />{capability.status}</span></div>
              </article>
            )
          })}
        </div>
      </section>
      <EventDetailsDialog event={selectedEvent} onClose={() => setSelectedEvent(null)} />
    </>
  )
}
