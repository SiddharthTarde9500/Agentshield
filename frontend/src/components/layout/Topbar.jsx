import { ChevronRight, RefreshCw, ShieldCheck } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useSecurityData } from '../../hooks/SecurityDataContext'
import { formatRelativeTime } from '../../utils/format'

const pageNames = {
  '/': 'Overview',
  '/demo': 'Live attack simulator',
  '/monitoring': 'Live monitoring',
  '/incidents': 'Incident history',
  '/analytics': 'Threat analytics',
  '/provenance': 'Provenance explorer',
  '/audit': 'Audit logs',
  '/settings': 'Settings',
  '/evaluation': 'Security evaluation',
}

export default function Topbar() {
  const location = useLocation()
  const {
    isHealthy, healthError, lastUpdated, refreshAll, eventsLoading,
  } = useSecurityData()
  const pageName = pageNames[location.pathname] || 'Overview'

  return (
    <header className="topbar">
      <div className="topbar-title">
        <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>{pageName}</strong></div>
        <h1>{pageName}</h1>
      </div>
      <div className="topbar-actions">
        <span className="updated-note">
          <span className="updated-label">Updated</span>
          <strong>{formatRelativeTime(lastUpdated)}</strong>
        </span>
        <button
          className="icon-button refresh-button"
          aria-label="Refresh backend data"
          disabled={eventsLoading}
          onClick={() => void refreshAll()}
          type="button"
        >
          <RefreshCw className={eventsLoading ? 'spin' : ''} size={16} />
        </button>
        <span className={`connection-pill ${isHealthy ? 'connected' : 'disconnected'}`} title={healthError || (isHealthy ? healthError || 'Health endpoint is healthy' : 'Health endpoint unavailable')}>
          <span className="connection-dot" />
          <span>{isHealthy ? 'Backend connected' : 'Backend offline'}</span>
        </span>
        <div className="profile-avatar" aria-label="AgentShield workspace" title="AgentShield workspace">
          <ShieldCheck size={17} />
        </div>
      </div>
    </header>
  )
}
