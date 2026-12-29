import { api } from './api'

export const AUDIT_EVENT_LIMIT = 500

export function parseTaintLabels(value) {
  if (Array.isArray(value)) {
    return value.every((label) => typeof label === 'string')
      ? value
      : null
  }

  if (value == null || value === '') return []

  if (typeof value !== 'string') return null

  try {
    const parsed = JSON.parse(value)

    return Array.isArray(parsed) &&
      parsed.every((label) => typeof label === 'string')
      ? parsed
      : null
  } catch {
    return null
  }
}

function parseArray(value) {
  if (Array.isArray(value)) return value
  if (!value) return []

  try {
    const parsed = typeof value === 'string'
      ? JSON.parse(value)
      : value

    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function parseObject(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value
  }

  if (!value) return {}

  try {
    const parsed = typeof value === 'string'
      ? JSON.parse(value)
      : value

    return parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed)
      ? parsed
      : {}
  } catch {
    return {}
  }
}

function normalizeEvent(event) {
  if (!event || typeof event !== 'object') {
    throw new Error('Audit API returned an invalid event.')
  }

  const taintLabels = parseTaintLabels(event.taint_labels)
  const explanation = parseObject(event.explanation)

  return {
    id: event.id,
    timestamp: event.timestamp,
    tool_name: event.tool_name,
    decision: event.decision,
    reason: event.reason,

    taint_labels: taintLabels || [],
    taint_labels_invalid: taintLabels === null,

    risk_category: event.risk_category || explanation.risk_category || 'NONE',
    severity: event.severity || explanation.severity || 'LOW',

    source_ids: parseArray(event.source_ids),
    transformation_history: parseArray(event.transformation_history),

    explanation,

    pii_detected: Boolean(
      explanation.pii_detected
    ),

    pii_entity_types: parseArray(
      explanation.pii_entity_types
    ),

    pii_entities: parseArray(
      explanation.pii_entities
    ),

    triggered_rules: parseArray(
      explanation.triggered_rules
    ),

    observed_tool_sequence: parseArray(
      explanation.observed_tool_sequence
    ),
  }
}

export async function getAuditEvents({
  limit = AUDIT_EVENT_LIMIT,
  signal,
} = {}) {
  const { data } = await api.get('/api/audit/events', {
    params: { limit },
    signal,
  })

  if (
    !data ||
    !Array.isArray(data.events) ||
    typeof data.total !== 'number'
  ) {
    throw new Error('Audit API response was not in the expected format.')
  }

  return {
    total: data.total,
    events: data.events.map(normalizeEvent),
  }
}