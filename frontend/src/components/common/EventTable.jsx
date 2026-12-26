import { ArrowUpRight } from 'lucide-react'
import { formatTimestamp } from '../../utils/format'
import StatusBadge from './StatusBadge'
import TaintLabels from './TaintLabels'

export default function EventTable({ events, onSelect, compact = false }) {
  return (
    <div className="table-scroll">
      <table className="event-table">
        <thead>
          <tr>
            <th>Tool / event</th>
            <th>Decision</th>
            <th>Timestamp</th>
            {!compact && <th>Recorded taint labels</th>}
            <th aria-label="View details" />
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id} onClick={() => onSelect?.(event)}>
              <td>
                <span className="event-tool">{event.tool_name}</span>
                <span className="event-id">Event #{event.id}</span>
              </td>
              <td><StatusBadge decision={event.decision} /></td>
              <td className="timestamp-cell">{formatTimestamp(event.timestamp)}</td>
              {!compact && <td><TaintLabels labels={event.taint_labels} compact invalid={event.taint_labels_invalid} /></td>}
              <td>
                {onSelect && (
                  <button
                    className="icon-button row-open"
                    aria-label={`View event ${event.id}`}
                    onClick={(clickEvent) => {
                      clickEvent.stopPropagation()
                      onSelect(event)
                    }}
                    type="button"
                  >
                    <ArrowUpRight size={16} />
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
