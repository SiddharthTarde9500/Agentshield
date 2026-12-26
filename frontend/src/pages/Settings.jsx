import { CheckCircle2, ExternalLink, HeartPulse, Settings2, XCircle } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import SectionHeading from '../components/common/SectionHeading'
import { API_BASE_URL } from '../services/api'
import { useSecurityData } from '../hooks/SecurityDataContext'

export default function Settings() {
  const { health, healthError, isHealthy, refreshHealth } = useSecurityData()

  return (
    <>
      <PageHeader eyebrow="WORKSPACE PREFERENCES" title="Settings" description="Application and backend connection information for this workspace." />
      <div className="settings-grid">
        <section className="panel glass-card settings-panel">
          <SectionHeading title="Backend connection" detail="Connection details are configured for this frontend build." />
          <div className="setting-row"><div className="setting-icon"><ExternalLink size={17} /></div><div className="setting-copy"><strong>Backend URL</strong><span>Vite environment variable · VITE_API_BASE_URL</span></div><code className="url-value">{API_BASE_URL}</code></div>
          <div className="setting-row"><div className="setting-icon"><HeartPulse size={17} /></div><div className="setting-copy"><strong>API health</strong><span>{health ? `${health.service || 'Backend'} · ${health.status}` : healthError || 'No health response received yet.'}</span></div><span className={`health-result ${isHealthy ? 'healthy' : 'unhealthy'}`}>{isHealthy ? <><CheckCircle2 size={15} /> Healthy</> : <><XCircle size={15} /> Unavailable</>}</span></div>
          <div className="settings-actions"><button className="button button-secondary" onClick={() => void refreshHealth()} type="button"><HeartPulse size={15} /> Check connection</button></div>
        </section>
        <section className="panel glass-card settings-panel">
          <SectionHeading title="Application information" detail="Current workspace build" />
          <div className="setting-row"><div className="setting-icon"><Settings2 size={17} /></div><div className="setting-copy"><strong>Application</strong><span>AgentShield runtime security console</span></div></div>
          <div className="setting-row"><div className="setting-icon"><HeartPulse size={17} /></div><div className="setting-copy"><strong>Version</strong><span>Frontend 1.0 · API 1.0</span></div></div>
          <p className="settings-note">No credentials or sensitive environment variables are displayed here.</p>
        </section>
      </div>
    </>
  )
}
