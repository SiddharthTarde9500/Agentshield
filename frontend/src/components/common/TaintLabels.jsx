import { parseTaintLabels } from '../../services/auditService'

export default function TaintLabels({ labels, compact = false, invalid = false }) {
  if (invalid) return <span className="muted-copy">Unable to parse labels</span>
  const parsedLabels = parseTaintLabels(labels)
  if (!parsedLabels.length) return <span className="muted-copy">None recorded</span>

  const shown = compact ? parsedLabels.slice(0, 2) : parsedLabels
  return (
    <div className="label-list">
      {shown.map((label, index) => (
        <span className="taint-chip" key={`${label}-${index}`}>{label}</span>
      ))}
      {compact && parsedLabels.length > shown.length && (
        <span className="taint-chip chip-more">+{parsedLabels.length - shown.length}</span>
      )}
    </div>
  )
}
