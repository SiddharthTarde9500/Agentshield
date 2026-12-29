import {
  Boxes,
  GitBranch,
  ShieldAlert,
  ShieldCheck,
  ArrowDown,
  CircleHelp,
  Database,
  FileSearch,
  Lock,
  Activity,
} from 'lucide-react'

import PageHeader from '../components/common/PageHeader'
import SectionHeading from '../components/common/SectionHeading'
import { EmptyState, ErrorState } from '../components/common/StatePanel'
import TaintLabels from '../components/common/TaintLabels'
import { useSecurityData } from '../hooks/SecurityDataContext'

function getRiskEvents(events) {
  return events.filter((event) =>
    event.source_ids?.length ||
    event.transformation_history?.length ||
    event.taint_labels?.length ||
    event.observed_tool_sequence?.length
  )
}

function FlowStep({ icon: Icon, title, detail, status }) {
  const blocked = status === 'blocked'

  return (
    <div className="provenance-flow-step">
      <div
        className={`provenance-flow-icon ${
          blocked ? 'blocked' : 'normal'
        }`}
      >
        <Icon size={17} />
      </div>

      <div className="provenance-flow-content">
        <strong>{title}</strong>
        <span>{detail}</span>
      </div>

      {blocked && (
        <span className="provenance-blocked-badge">
          BLOCKED
        </span>
      )}
    </div>
  )
}

function ProvenanceEvent({ event }) {
  const sequence = event.observed_tool_sequence || []
  const sources = event.source_ids || []
  const transformations = event.transformation_history || []
  const blocked = event.decision === 'BLOCK'

  return (
    <article className="panel glass-card provenance-event-card">

      <div className="provenance-event-header">
        <div>
          <span className="provenance-event-id">
            SECURITY EVENT #{event.id}
          </span>

          <h3>{event.tool_name}</h3>

          <small>
            {event.timestamp
              ? new Date(event.timestamp).toLocaleString()
              : 'Timestamp unavailable'}
          </small>
        </div>

        <span className={`status-badge ${blocked ? 'blocked' : 'allowed'}`}>
          {event.decision}
        </span>
      </div>

      <div className="provenance-risk">
        <div>
          <span>Risk category</span>
          <strong>{event.risk_category || 'NONE'}</strong>
        </div>

        <div>
          <span>Severity</span>
          <strong>{event.severity || 'LOW'}</strong>
        </div>
      </div>

      <div className="provenance-flow">
        <FlowStep
          icon={FileSearch}
          title="Original source"
          detail={sources.length ? sources.join(', ') : 'No source recorded'}
        />

        <div className="provenance-flow-connector">
          <ArrowDown size={16} />
        </div>

        <FlowStep
          icon={Database}
          title="Data ingestion"
          detail={
            transformations.includes('DATA_INGESTION')
              ? 'DATA_INGESTION recorded'
              : 'No ingestion step recorded'
          }
        />

        <div className="provenance-flow-connector">
          <ArrowDown size={16} />
        </div>

        <FlowStep
          icon={GitBranch}
          title="Transformations"
          detail={
            transformations.length
              ? transformations.join(' → ')
              : 'No transformation recorded'
          }
        />

        <div className="provenance-flow-connector">
          <ArrowDown size={16} />
        </div>

        <FlowStep
          icon={blocked ? ShieldAlert : ShieldCheck}
          title="Security decision"
          detail={event.reason || 'No explanation recorded'}
          status={blocked ? 'blocked' : 'normal'}
        />
      </div>

      {sequence.length > 0 && (
        <div className="provenance-evidence">
          <strong>Cross-tool sequence detected</strong>

          <div className="provenance-sequence">
            {sequence.map((tool, index) => (
              <span key={`${tool}-${index}`}>
                {tool}
                {index < sequence.length - 1 && ' → '}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="provenance-evidence">
        <strong>Taint labels</strong>

        <TaintLabels
          labels={event.taint_labels}
          invalid={event.taint_labels_invalid}
        />
      </div>

      {event.triggered_rules?.length > 0 && (
        <div className="provenance-evidence">
          <strong>Triggered security rules</strong>

          <div className="provenance-rule-list">
            {event.triggered_rules.map((rule) => (
              <span key={rule}>{rule}</span>
            ))}
          </div>
        </div>
      )}

      {event.pii_detected && (
        <div className="provenance-pii-alert">
          <ShieldAlert size={17} />

          <div>
            <strong>PII exposure detected</strong>
            <span>
              Detected entity types: {
                event.pii_entity_types.join(', ')
              }
            </span>
          </div>
        </div>
      )}

      <div className="provenance-footer">
        <span>
          <Lock size={13} />
          Audit event #{event.id}
        </span>

        <span>
          {blocked ? 'Execution prevented' : 'Request allowed'}
        </span>
      </div>

    </article>
  )
}

export default function ProvenanceExplorer() {
  const {
    events,
    eventsError,
    eventsLoading,
    refreshEvents,
  } = useSecurityData()

  const provenanceEvents = getRiskEvents(events)

  const taintedEvents = events.filter(
    (event) => event.taint_labels?.length > 0
  )

  const blockedEvents = provenanceEvents.filter(
    (event) => event.decision === 'BLOCK'
  )

  const piiEvents = events.filter(
    (event) => event.pii_detected
  )

  return (
    <>
      <PageHeader
        eyebrow="DATA CONTEXT"
        title="Provenance explorer"
        description="Trace untrusted information across agent operations and inspect the security decisions that control its flow."
      />

      {eventsError && (
        <ErrorState
          message={eventsError}
          onRetry={() => void refreshEvents()}
        />
      )}

      <div className="provenance-summary-grid">

        <article className="panel glass-card provenance-summary">
          <div className="provenance-icon blue">
            <Boxes size={18} />
          </div>

          <span>Tracked provenance events</span>
          <strong>{provenanceEvents.length}</strong>
          <small>Events containing lineage or taint evidence.</small>
        </article>

        <article className="panel glass-card provenance-summary">
          <div className="provenance-icon violet">
            <Activity size={18} />
          </div>

          <span>Tainted events</span>
          <strong>{taintedEvents.length}</strong>
          <small>Events carrying untrusted source labels.</small>
        </article>

        <article className="panel glass-card provenance-summary">
          <div className="provenance-icon green">
            <ShieldCheck size={18} />
          </div>

          <span>Blocked provenance events</span>
          <strong>{blockedEvents.length}</strong>
          <small>Recorded security decisions that blocked execution.</small>
        </article>

        <article className="panel glass-card provenance-summary">
          <div className="provenance-icon red">
            <ShieldAlert size={18} />
          </div>

          <span>PII incidents</span>
          <strong>{piiEvents.length}</strong>
          <small>Events with detected personal information.</small>
        </article>

      </div>

      <section className="panel glass-card table-panel">
        <SectionHeading
          title="Transformation-aware data lineage"
          detail={`${provenanceEvents.length} matching events in the currently loaded audit records`}
        />

        {eventsLoading && events.length === 0 ? (
          <EmptyState
            title="Loading provenance records"
            description="Retrieving security evidence from the AgentShield backend."
          />
        ) : provenanceEvents.length > 0 ? (
          <div className="provenance-event-list">
            {provenanceEvents.map((event) => (
              <ProvenanceEvent
                key={event.id}
                event={event}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No provenance evidence available"
            description="Run the AgentShield attack evaluation to generate events containing source attribution and transformation history."
          />
        )}
      </section>

      <div className="provenance-footnote">
        <CircleHelp size={15} />

        <span>
          Lineage is reconstructed from recorded audit fields.
          Semantic similarity scores are not currently exposed
          through the audit API. This view does not claim to
          independently verify semantic equivalence.
        </span>
      </div>
    </>
  )
}