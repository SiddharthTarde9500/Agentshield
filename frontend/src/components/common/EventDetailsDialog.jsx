import { useEffect } from 'react'
import { X } from 'lucide-react'
import { formatTimestamp } from '../../utils/format'
import StatusBadge from './StatusBadge'
import TaintLabels from './TaintLabels'

export default function EventDetailsDialog({ event, onClose }) {
  useEffect(() => {
    if (!event) return undefined
    function onKeyDown(keyEvent) {
      if (keyEvent.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [event, onClose])

  if (!event) return null
  return (
    <div className="dialog-backdrop" onMouseDown={onClose}>
      <section
        aria-labelledby="event-dialog-title"
        aria-modal="true"
        className="event-dialog glass-card"
        onMouseDown={(mouseEvent) => mouseEvent.stopPropagation()}
        role="dialog"
      >
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">AUDIT EVENT · #{event.id}</p>
            <h2 id="event-dialog-title">{event.tool_name}</h2>
          </div>
          <button className="icon-button" aria-label="Close event details" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>
        <div className="detail-grid">
          <div className="detail-item"><span>Decision</span><StatusBadge decision={event.decision} /></div>
          <div className="detail-item"><span>Recorded at</span><strong>{formatTimestamp(event.timestamp)}</strong></div>
          <div className="detail-item detail-full"><span>Security reason</span><strong>{event.reason || 'No reason recorded'}</strong></div>
          <div className="detail-item detail-full"><span>Taint labels</span><TaintLabels labels={event.taint_labels} invalid={event.taint_labels_invalid} /></div>
        </div>
      </section>
    </div>
  )
}
