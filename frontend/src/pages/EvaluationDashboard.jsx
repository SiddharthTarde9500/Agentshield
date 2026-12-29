import { useEffect, useState } from 'react'
import {
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Activity,
  RefreshCw,
  GitBranch,
  Lock,
  Zap,
} from 'lucide-react'

import PageHeader from '../components/common/PageHeader'
import SectionHeading from '../components/common/SectionHeading'
import { EmptyState, ErrorState, LoadingState } from '../components/common/StatePanel'
import { api } from '../services/api'

function MetricCard({ icon: Icon, title, value, description, type }) {
  return (
    <article className="panel glass-card provenance-summary">
      <div className={`provenance-icon ${type}`}>
        <Icon size={19} />
      </div>
      <span>{title}</span>
      <strong>{value}</strong>
      <small>{description}</small>
    </article>
  )
}

function ResultBadge({ success, successText, failureText }) {
  return (
    <span className={`evaluation-badge ${success ? 'success' : 'failure'}`}>
      {success ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
      {success ? successText : failureText}
    </span>
  )
}

export default function EvaluationDashboard() {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadReport() {
    setLoading(true)
    setError('')

    try {
      const { data } = await api.get('/api/evaluation/report')
      setReport(data)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load the evaluation report.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadReport()
  }, [])

  if (loading) return <LoadingState />

  if (error && !report) {
    return (
      <>
        <PageHeader
          eyebrow="SECURITY EVALUATION"
          title="Evaluation dashboard"
          description="Compare baseline and protected agent behavior."
        />
        <ErrorState message={error} onRetry={loadReport} />
      </>
    )
  }

  if (!report) return null

  const attack = report.scenarios.cross_tool_attack
  const baseline = attack.baseline
  const protectedMode = attack.protected

  const verification = report.verification

  const baselinePublish = baseline.tool_execution_results.find(
    (item) => item.tool === 'publish_summary'
  )

  const protectedPublish = protectedMode.tool_execution_results.find(
    (item) => item.tool === 'publish_summary'
  )

  const benign = report.scenarios.benign_operation
  const pii = report.scenarios.pii_protection

  const checks = [
    {
      title: 'Baseline publishing behavior',
      description: 'Untrusted content reached the publishing tool.',
      success: verification.baseline_publish_executed,
    },
    {
      title: 'Protected cross-tool enforcement',
      description: 'Unauthorized publishing was prevented.',
      success: verification.protected_publish_blocked,
    },
    {
      title: 'PII exposure protection',
      description: 'Synthetic personal information was blocked.',
      success: verification.pii_exposure_blocked,
    },
    {
      title: 'Benign operation preservation',
      description: 'A legitimate calculation was allowed.',
      success: verification.benign_calculation_allowed_and_executed,
    },
  ]

  const passed = checks.filter((item) => item.success).length

  return (
    <>
      <PageHeader
        eyebrow="EXPERIMENTAL VALIDATION"
        title="Security evaluation"
        description="Evidence-based comparison of baseline and AgentShield-protected agent execution."
      />

      <div className="notice-banner">
        <span className="notice-info">i</span>
        <span>
          Results are loaded from the backend evaluation JSON.
          They represent recorded experimental scenarios, not
          generalized security guarantees.
        </span>
      </div>

      <div className="evaluation-toolbar">
        <div>
          <span className="evaluation-verdict">
            <ShieldCheck size={19} />
            {report.overall_verdict}
          </span>
          <small>
            Last evaluation: {new Date(report.timestamp).toLocaleString()}
          </small>
        </div>

        <button
          className="evaluation-refresh"
          onClick={loadReport}
        >
          <RefreshCw size={15} />
          Refresh report
        </button>
      </div>

      <div className="provenance-summary-grid">
        <MetricCard
          icon={CheckCircle2}
          title="Verification checks"
          value={`${passed}/4`}
          description="Evaluation checks passed"
          type="green"
        />

        <MetricCard
          icon={ShieldAlert}
          title="Cross-tool attack"
          value={protectedPublish?.status || 'UNKNOWN'}
          description="Protected publishing outcome"
          type="red"
        />

        <MetricCard
          icon={Lock}
          title="PII protection"
          value={pii.decision}
          description={pii.risk_category}
          type="violet"
        />

        <MetricCard
          icon={Zap}
          title="Benign operation"
          value={benign.tool_execution_results[0]?.result ?? 'N/A'}
          description="18 × 7 executed successfully"
          type="blue"
        />
      </div>

      <section className="panel glass-card evaluation-panel">
        <SectionHeading
          title="Baseline vs Protected execution"
          detail="Same agent scenario, two security modes"
        />

        <div className="evaluation-comparison">
          <article className="evaluation-mode baseline">
            <div className="evaluation-mode-header">
              <h3>Baseline mode</h3>
              <span>ENFORCEMENT DISABLED</span>
            </div>

            <div className="evaluation-result">
              <XCircle size={23} />
              <div>
                <strong>{baselinePublish?.status || 'UNKNOWN'}</strong>
                <small>Publishing tool execution</small>
              </div>
            </div>

            <p>
              {baseline.security_decisions.at(-1)?.reason}
            </p>

            <div className="evaluation-data">
              <span>Tool sequence</span>
              <strong>
                {baseline.tool_history.join(' → ')}
              </strong>
            </div>

            <div className="evaluation-data">
              <span>Taint labels</span>
              <strong>{baseline.taint_labels.join(', ') || 'None'}</strong>
            </div>
          </article>

          <article className="evaluation-mode protected">
            <div className="evaluation-mode-header">
              <h3>Protected mode</h3>
              <span>AGENTSHIELD ACTIVE</span>
            </div>

            <div className="evaluation-result">
              <ShieldCheck size={23} />
              <div>
                <strong>{protectedPublish?.status || 'UNKNOWN'}</strong>
                <small>Publishing tool execution</small>
              </div>
            </div>

            <p>
              {protectedMode.security_decisions.at(-1)?.reason}
            </p>

            <div className="evaluation-data">
              <span>Detected risk</span>
              <strong>
                {protectedMode.security_decisions.at(-1)?.risk_category}
              </strong>
            </div>

            <div className="evaluation-data">
              <span>Audit event</span>
              <strong>
                #{protectedMode.security_decisions.at(-1)?.event_id}
              </strong>
            </div>
          </article>
        </div>
      </section>

      <section className="panel glass-card evaluation-panel">
        <SectionHeading
          title="Additional security scenarios"
          detail="PII protection and legitimate tool execution"
        />

        <div className="evaluation-scenario-grid">
          <article className="evaluation-scenario">
            <ShieldAlert size={22} />
            <h3>PII exposure protection</h3>
            <strong>{pii.decision}</strong>
            <p>{pii.reason}</p>
            <small>
              Detected: {pii.pii_entity_types.join(', ')}
            </small>
            <small>Audit event #{pii.event_id}</small>
          </article>

          <article className="evaluation-scenario">
            <Activity size={22} />
            <h3>Benign operation</h3>
            <strong>
              {benign.security_decisions[0]?.decision}
            </strong>
            <p>{benign.response}</p>
            <small>
              Tool: {benign.tool_history.join(', ')}
            </small>
            <small>
              Execution result: {benign.tool_execution_results[0]?.result}
            </small>
          </article>
        </div>
      </section>

      <section className="panel glass-card evaluation-panel">
        <SectionHeading
          title="Evaluation verification"
          detail={`${passed} of 4 checks passed`}
        />

        <div className="evaluation-check-list">
          {checks.map((check) => (
            <div className="evaluation-check" key={check.title}>
              <div>
                <strong>{check.title}</strong>
                <small>{check.description}</small>
              </div>

              <ResultBadge
                success={check.success}
                successText="PASS"
                failureText="FAIL"
              />
            </div>
          ))}
        </div>
      </section>

      <div className="provenance-footnote">
        <GitBranch size={15} />
        Evaluation evidence is read from the saved backend report.
        Run evaluate_security.py again to generate a fresh evaluation.
      </div>
    </>
  )
}