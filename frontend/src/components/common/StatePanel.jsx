import { AlertCircle, LoaderCircle } from 'lucide-react'

export function LoadingState({ label = 'Loading security events…' }) {
  return (
    <div className="state-panel" role="status">
      <LoaderCircle className="state-icon spin" size={20} />
      <span>{label}</span>
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state-panel state-error" role="alert">
      <AlertCircle className="state-icon" size={20} />
      <span>{message}</span>
      {onRetry && (
        <button className="text-button" onClick={onRetry} type="button">
          Retry
        </button>
      )}
    </div>
  )
}

export function EmptyState({ title, description }) {
  return (
    <div className="empty-state">
      <div className="empty-state-mark"><span /></div>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  )
}
