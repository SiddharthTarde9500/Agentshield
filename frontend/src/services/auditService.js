import { api } from './api'

export const AUDIT_EVENT_LIMIT = 500

export function parseTaintLabels(value) {
  if (Array.isArray(value)) {
    return value.every((label) => typeof label === 'string') ? value : null
  }
  if (value == null || value === '') return []
  if (typeof value !== 'string') return null

  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) && parsed.every((label) => typeof label === 'string')
      ? parsed
      : null
  } catch {
    return null
  }
}

function normalizeEvent(event) {
  if (!event || typeof event !== 'object') {
    throw new Error('Audit API returned an invalid event.')
  }
  const taintLabels = parseTaintLabels(event.taint_labels)
  return {
    id: event.id,
    timestamp: event.timestamp,
    tool_name: event.tool_name,
    decision: event.decision,
    reason: event.reason,
    taint_labels: taintLabels || [],
    taint_labels_invalid: taintLabels === null,
  }
}

export async function getAuditEvents({ limit = AUDIT_EVENT_LIMIT, signal } = {}) {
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
