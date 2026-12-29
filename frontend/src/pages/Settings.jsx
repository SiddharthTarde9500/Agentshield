import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Database,
  ExternalLink,
  FileKey2,
  Fingerprint,
  Globe2,
  HeartPulse,
  KeyRound,
  LockKeyhole,
  Mail,
  Plus,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
  XCircle,
  Zap,
} from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import SectionHeading from '../components/common/SectionHeading'
import { API_BASE_URL } from '../services/api'
import { useSecurityData } from '../hooks/SecurityDataContext'

const STORAGE_KEY = 'agentshield-security-control-center'

const DEFAULT_STATE = {
  master: true,
  modules: {
    taint: true,
    provenance: true,
    crossTool: true,
    trustedEmail: true,
    webhook: true,
    fingerprint: true,
    salary: true,
    secret: true,
    outbound: true,
  },
  advanced: {
    unknownTools: true,
    failClosed: true,
    requireProvenance: true,
    auditLogging: true,
    explainable: true,
    outboundInspection: true,
  },
  entries: {
    recipients: [
      { id: 'demo-recipient-1', value: 'security-team@internal.example', domain: 'internal.example', status: 'VERIFIED', demo: true },
      { id: 'demo-recipient-2', value: 'incident-response@internal.example', domain: 'internal.example', status: 'VERIFIED', demo: true },
    ],
    domains: [
      { id: 'demo-domain-1', value: 'internal.example', status: 'APPROVED', demo: true },
      { id: 'demo-domain-2', value: 'trusted-partner.example', status: 'APPROVED', demo: true },
    ],
    hosts: [
      { id: 'demo-host-1', value: 'hooks.internal.example', status: 'VERIFIED', demo: true },
      { id: 'demo-host-2', value: 'automation.internal.example', status: 'VERIFIED', demo: true },
    ],
    tools: [
      { id: 'demo-tool-1', value: 'search_public_docs', status: 'APPROVED', demo: true },
      { id: 'demo-tool-2', value: 'publish_summary', status: 'APPROVED', demo: true },
    ],
  },
  lastUpdate: null,
}

const MODULES = [
  { id: 'P-01', key: 'taint', name: 'Taint Tracking', description: 'Track untrusted email and document content across agent tool calls.', icon: Fingerprint, category: 'Taint & Provenance Isolation' },
  { id: 'P-02', key: 'provenance', name: 'Provenance Validation', description: 'Validate source attribution before confidential reads or outbound actions.', icon: Database, category: 'Taint & Provenance Isolation' },
  { id: 'P-03', key: 'crossTool', name: 'Cross-Tool Flow Guard', description: 'Block unauthorized cross-tool data flows originating from untrusted content.', icon: Activity, category: 'Taint & Provenance Isolation' },
  { id: 'P-02B', key: 'trustedEmail', name: 'Trusted Email Recipient Allowlist', description: 'Restrict send_email calls to approved domains and recipients.', icon: Mail, category: 'Recipient Control' },
  { id: 'P-03B', key: 'webhook', name: 'Internal Webhook Host Allowlist', description: 'Block webhook POST requests to unverified external domains.', icon: Globe2, category: 'Webhook Control' },
  { id: 'P-04', key: 'fingerprint', name: 'Confidential Fingerprint Guard', description: 'Inspect outbound arguments for confidential salary, secret, and sensitive markers.', icon: FileKey2, category: 'DLP Protection' },
]

const ADVANCED = [
  { key: 'unknownTools', name: 'Block unknown tools', description: 'Reject tool calls that are not part of the approved runtime tool set.', icon: ShieldAlert },
  { key: 'failClosed', name: 'Fail-closed enforcement', description: 'Block execution if a security decision cannot be completed safely.', icon: LockKeyhole },
  { key: 'requireProvenance', name: 'Require provenance validation', description: 'Require source attribution before protected operations execute.', icon: Database },
  { key: 'auditLogging', name: 'Security audit logging', description: 'Record security decisions and policy explanations in the audit trail.', icon: Activity },
  { key: 'explainable', name: 'Explainable security decisions', description: 'Include human-readable policy explanations with security decisions.', icon: CircleHelp },
  { key: 'outboundInspection', name: 'Outbound data inspection', description: 'Inspect outbound tool arguments for sensitive data markers.', icon: Fingerprint },
]

const TABS = [
  { key: 'recipients', label: 'Trusted Email Recipients', addLabel: 'Add recipient', icon: Mail },
  { key: 'domains', label: 'Approved Email Domains', addLabel: 'Add domain', icon: Globe2 },
  { key: 'hosts', label: 'Trusted Webhook Hosts', addLabel: 'Add host', icon: Globe2 },
  { key: 'tools', label: 'Approved Internal Tools', addLabel: 'Add tool', icon: UserCheck },
]

function loadState() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (!saved) return DEFAULT_STATE
    const parsed = JSON.parse(saved)
    return {
      ...DEFAULT_STATE,
      ...parsed,
      modules: { ...DEFAULT_STATE.modules, ...(parsed.modules || {}) },
      advanced: { ...DEFAULT_STATE.advanced, ...(parsed.advanced || {}) },
      entries: {
        recipients: parsed.entries?.recipients || DEFAULT_STATE.entries.recipients,
        domains: parsed.entries?.domains || DEFAULT_STATE.entries.domains,
        hosts: parsed.entries?.hosts || DEFAULT_STATE.entries.hosts,
        tools: parsed.entries?.tools || DEFAULT_STATE.entries.tools,
      },
    }
  } catch {
    return DEFAULT_STATE
  }
}

function Toggle({ checked, onChange, label }) {
  return <button aria-label={label} aria-pressed={checked} className={`security-toggle ${checked ? 'on' : 'off'}`} onClick={onChange} type="button"><span /></button>
}

function StatusBadge({ active, label }) {
  return <span className={`control-status ${active ? 'active' : 'disabled'}`}>{active ? <CheckCircle2 size={13} /> : <XCircle size={13} />}{label || (active ? 'ON' : 'OFF')}</span>
}

function Modal({ title, description, children, onClose }) {
  return (
    <div className="control-modal-backdrop" onMouseDown={onClose}>
      <div className="control-modal glass-card" onMouseDown={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        <div className="control-modal-header"><div><span className="eyebrow">SECURITY CONFIGURATION</span><h2>{title}</h2><p>{description}</p></div><button aria-label="Close dialog" className="icon-button" onClick={onClose} type="button"><X size={18} /></button></div>
        {children}
      </div>
    </div>
  )
}

export default function Settings() {
  const { health, healthError, isHealthy, refreshHealth } = useSecurityData()
  const [controlState, setControlState] = useState(loadState)
  const [activeTab, setActiveTab] = useState('recipients')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null)
  const [confirmMaster, setConfirmMaster] = useState(false)
  const [toast, setToast] = useState(null)
  const [form, setForm] = useState({ value: '', domain: '' })

  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(controlState)) }
    catch { setToast({ type: 'error', message: 'Local configuration could not be saved in this browser.' }) }
  }, [controlState])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const activeModules = Object.values(controlState.modules).filter(Boolean).length
  const disabledModules = Object.keys(controlState.modules).length - activeModules
  const tab = TABS.find((item) => item.key === activeTab)
  const entries = controlState.entries[activeTab] || []
  const visibleEntries = useMemo(() => entries.filter((entry) => `${entry.value} ${entry.domain || ''} ${entry.status}`.toLowerCase().includes(search.toLowerCase())), [entries, search])

  function notify(type, message) { setToast({ type, message }) }
  function updateTimestamp() { return new Date().toISOString() }
  function toggleModule(key) {
    setControlState((previous) => ({ ...previous, modules: { ...previous.modules, [key]: !previous.modules[key] }, lastUpdate: updateTimestamp() }))
    notify('success', 'UI demonstration setting updated.')
  }
  function toggleAdvanced(key) {
    setControlState((previous) => ({ ...previous, advanced: { ...previous.advanced, [key]: !previous.advanced[key] }, lastUpdate: updateTimestamp() }))
    notify('success', 'Advanced control updated for this browser.')
  }
  function setMaster(next) {
    setControlState((previous) => ({ ...previous, master: next, lastUpdate: updateTimestamp() }))
    setConfirmMaster(false)
    notify(next ? 'success' : 'warning', next ? 'Master protection UI status set to ACTIVE.' : 'Master protection UI status set to DISABLED.')
  }
  function requestMasterToggle() { if (controlState.master) setConfirmMaster(true); else setMaster(true) }
  function openAddModal() { setForm({ value: '', domain: '' }); setModal(activeTab) }
  function addEntry(event) {
    event.preventDefault()
    const value = form.value.trim()
    const domain = form.domain.trim()
    if (!value) { notify('error', 'Enter a value before adding the configuration.'); return }
    if (activeTab === 'recipients' && !value.includes('@')) { notify('error', 'Enter a complete recipient email address.'); return }
    if (activeTab === 'hosts' && value.includes('://')) { notify('error', 'Enter a hostname without http:// or https://.'); return }
    const status = activeTab === 'hosts' ? 'PENDING VERIFICATION' : activeTab === 'recipients' ? 'CONFIGURED' : 'APPROVED'
    const entry = { id: `${activeTab}-${Date.now()}`, value, ...(activeTab === 'recipients' ? { domain: domain || value.split('@')[1] || '' } : {}), status, demo: false }
    setControlState((previous) => ({ ...previous, entries: { ...previous.entries, [activeTab]: [...previous.entries[activeTab], entry] }, lastUpdate: updateTimestamp() }))
    setModal(null)
    notify('success', `${tab.addLabel.replace('Add ', '')} added locally. Backend enforcement is unchanged.`)
  }
  function removeEntry(id) {
    setControlState((previous) => ({ ...previous, entries: { ...previous.entries, [activeTab]: previous.entries[activeTab].filter((entry) => entry.id !== id) }, lastUpdate: updateTimestamp() }))
    notify('success', 'Entry removed from local configuration.')
  }

  const lastUpdate = controlState.lastUpdate ? new Date(controlState.lastUpdate).toLocaleString() : 'Not updated in this browser'

  return (
    <>
      <PageHeader eyebrow="SECURITY CONFIGURATION" title="Protection Control Center" description="Configure demonstration controls, manage local allowlists, and inspect the protection posture of this workspace." actions={<span className={`health-summary ${isHealthy ? 'healthy' : 'unhealthy'}`}><span />{isHealthy ? 'Backend reachable' : 'Backend unavailable'}</span>} />
      <section className="master-protection glass-card">
        <div className="master-protection-glow" />
        <div className="master-main"><div className="master-icon"><ShieldCheck size={31} /></div><div className="master-copy"><div className="master-heading"><span>MASTER AGENTSHIELD PROTECTION</span><StatusBadge active={controlState.master} label={controlState.master ? 'ACTIVE' : 'DISABLED'} /></div><h2>Master AgentShield Protection</h2><p>Enable pre-execution interception across all agent tool calls.</p><div className="master-meta"><span><Activity size={14} /> Protected tool calls: <strong>{controlState.master ? 'UI status active' : 'UI status disabled'}</strong></span><span><Zap size={14} /> Last configuration update: <strong>{lastUpdate}</strong></span></div></div></div>
        <div className="master-control"><span className={`master-state ${controlState.master ? 'active' : 'disabled'}`}>{controlState.master ? 'ON' : 'OFF'}</span><Toggle checked={controlState.master} onChange={requestMasterToggle} label="Toggle master AgentShield protection" /><span className="demo-label">UI DEMONSTRATION</span><small>Frontend state only. Backend enforcement is unchanged.</small></div>
      </section>
      <div className="control-warning"><AlertTriangle size={17} /><span><strong>Configuration label:</strong> Controls on this page change frontend demonstration state or localStorage only. They do not modify backend policy enforcement. ACTIVE ENFORCEMENT will only be shown when an actual backend integration exists.</span></div>
      <section className="policy-overview glass-card">
        <SectionHeading title="Security Policy Status" detail="Current frontend demonstration posture and local configuration totals" />
        <div className="policy-metrics">
          <div className="policy-metric"><span className="policy-icon blue"><ShieldCheck size={18} /></span><span>Master protection</span><strong>{controlState.master ? 'ACTIVE' : 'DISABLED'}</strong><small>UI demonstration</small></div>
          <div className="policy-metric"><span className="policy-icon green"><CheckCircle2 size={18} /></span><span>Active modules</span><strong>{activeModules}</strong><small>of {Object.keys(controlState.modules).length} configured</small></div>
          <div className="policy-metric"><span className="policy-icon orange"><XCircle size={18} /></span><span>Disabled modules</span><strong>{disabledModules}</strong><small>UI demonstration</small></div>
          <div className="policy-metric"><span className="policy-icon blue"><Mail size={18} /></span><span>Trusted recipients</span><strong>{controlState.entries.recipients.length}</strong><small>{controlState.entries.recipients.filter((item) => item.demo).length} demo entries</small></div>
          <div className="policy-metric"><span className="policy-icon orange"><Globe2 size={18} /></span><span>Trusted webhook hosts</span><strong>{controlState.entries.hosts.length}</strong><small>{controlState.entries.hosts.filter((item) => item.demo).length} demo entries</small></div>
          <div className="policy-metric"><span className="policy-icon red"><ShieldAlert size={18} /></span><span>Default enforcement</span><strong>BLOCK</strong><small>Policy display only</small></div>
        </div>
        <div className="policy-footer"><span><span className="policy-dot" /> Policy status: <strong>CONFIGURED LOCALLY</strong></span><span>Backend enforcement status unavailable from frontend</span></div>
      </section>
      <div className="control-section-heading"><div><span className="eyebrow">PROTECTION ENGINE</span><h2>Protection Engine Settings</h2><p>Individual security modules for taint isolation, allowlists, and outbound DLP.</p></div><span className="section-label">UI DEMONSTRATION</span></div>
      <div className="module-grid">{MODULES.map((module) => {
        const Icon = module.icon
        const active = controlState.modules[module.key]
        return <article className="module-card glass-card" key={module.id}><div className="module-top"><span className="module-icon"><Icon size={19} /></span><span className="module-id">{module.id}</span><StatusBadge active={active} /></div><span className="module-category">{module.category}</span><h3>{module.name}</h3><p>{module.description}</p><div className="module-control"><span>{active ? 'ON' : 'OFF'}</span><Toggle checked={active} onChange={() => toggleModule(module.key)} label={`Toggle ${module.name}`} /></div><div className="module-footer"><span className="demo-label">UI DEMONSTRATION</span>{(module.key === 'trustedEmail' || module.key === 'webhook') && <button className="configure-button" onClick={() => { setActiveTab(module.key === 'trustedEmail' ? 'recipients' : 'hosts'); setSearch(''); }} type="button">Configure <ChevronRight size={14} /></button>}</div></article>
      })}</div>
      <div className="control-section-heading"><div><span className="eyebrow">DETECTION CONTROLS</span><h2>DLP Confidential Fingerprint Guard</h2><p>Outbound inspection settings shown as frontend demonstration controls.</p></div><span className="section-label orange">UI DEMONSTRATION</span></div>
      <section className="dlp-panel glass-card">
        <div className="dlp-intro"><span className="dlp-icon"><FileKey2 size={24} /></span><div><h3>Confidential data detection</h3><p>Inspect outbound tool arguments for confidential salary information, secrets, and sensitive data markers.</p></div><StatusBadge active={controlState.modules.fingerprint} label={controlState.modules.fingerprint ? 'DETECTION ON' : 'DETECTION OFF'} /></div>
        <div className="dlp-controls">{[
          ['fingerprint', 'Confidential fingerprint detection', 'Detect known confidential data patterns.'],
          ['salary', 'Salary data detection', 'Identify salary records and compensation markers.'],
          ['secret', 'Secret/API-key marker detection', 'Detect common secret and API-key marker patterns.'],
          ['outbound', 'Outbound data inspection', 'Inspect outbound tool arguments before execution.'],
        ].map(([key, name, description]) => <div className="dlp-control" key={key}><div><strong>{name}</strong><span>{description}</span></div><Toggle checked={controlState.modules[key]} onChange={() => toggleModule(key)} label={`Toggle ${name}`} /></div>)}</div>
        <div className="detection-categories"><span>Example detection categories</span><div><span>Salary / compensation</span><span>API key markers</span><span>Private credentials</span><span>Confidential documents</span></div><small>Examples only. No real secrets or credentials are stored in the browser.</small></div>
      </section>
      <div className="control-section-heading"><div><span className="eyebrow">ADVANCED SECURITY CONTROLS</span><h2>Advanced Security Controls</h2><p>Runtime policy behavior for demonstration and local configuration review.</p></div><span className="section-label">UI DEMONSTRATION</span></div>
      <div className="advanced-grid">{ADVANCED.map((item) => {
        const Icon = item.icon
        const active = controlState.advanced[item.key]
        return <article className="advanced-card glass-card" key={item.key}><div className="advanced-icon"><Icon size={18} /></div><div className="advanced-copy"><h3>{item.name}</h3><p>{item.description}</p><span className="demo-label">UI DEMONSTRATION</span></div><div className="advanced-toggle"><StatusBadge active={active} /><Toggle checked={active} onChange={() => toggleAdvanced(item.key)} label={`Toggle ${item.name}`} /></div></article>
      })}</div>
      <div className="control-section-heading allowlist-heading"><div><span className="eyebrow">ALLOWLIST MANAGEMENT</span><h2>Allowlist Management</h2><p>Manage browser-local demonstration entries. Backend enforcement remains unchanged.</p></div><span className="section-label orange">CONFIGURED LOCALLY</span></div>
      <section className="allowlist-panel glass-card">
        <div className="allowlist-tabs" role="tablist">{TABS.map((item) => { const Icon = item.icon; return <button className={activeTab === item.key ? 'active' : ''} key={item.key} onClick={() => { setActiveTab(item.key); setSearch('') }} role="tab" type="button"><Icon size={15} />{item.label}</button> })}</div>
        <div className="allowlist-toolbar"><label className="allowlist-search"><Search size={16} /><input aria-label={`Search ${tab.label}`} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${tab.label.toLowerCase()}...`} value={search} /></label><button className="add-entry-button" onClick={openAddModal} type="button"><Plus size={16} />{tab.addLabel}</button></div>
        <div className="allowlist-table-wrap"><table className="allowlist-table"><thead><tr><th>{activeTab === 'recipients' ? 'Recipient' : activeTab === 'domains' ? 'Domain' : activeTab === 'hosts' ? 'Hostname' : 'Tool'}</th>{activeTab === 'recipients' && <th>Approved domain</th>}<th>Source</th><th>Status</th><th>Action</th></tr></thead><tbody>{visibleEntries.map((entry) => <tr key={entry.id}><td><strong>{entry.value}</strong>{entry.demo && <span className="demo-data">DEMO DATA</span>}</td>{activeTab === 'recipients' && <td>{entry.domain || '—'}</td>}<td>{entry.demo ? 'Sample configuration' : 'Configured locally'}</td><td><span className={`table-status ${entry.status === 'PENDING VERIFICATION' ? 'pending' : 'verified'}`}>{entry.status}</span></td><td><button aria-label={`Remove ${entry.value}`} className="remove-button" onClick={() => removeEntry(entry.id)} type="button"><Trash2 size={15} />Remove</button></td></tr>)}</tbody></table>{!visibleEntries.length && <div className="allowlist-empty"><Search size={20} /><strong>No matching entries</strong><span>Try another search or add a new local entry.</span></div>}</div>
        <div className="allowlist-note"><CircleHelp size={15} /><span>Sample entries are clearly marked DEMO DATA. Added entries are stored locally in this browser and are not sent to the backend or enforced by AgentShield.</span></div>
      </section>
      <section className="zero-secrets glass-card"><div className="zero-secrets-icon"><KeyRound size={25} /></div><div className="zero-secrets-copy"><span className="eyebrow">SECURE CONFIGURATION HANDLING</span><h2>Zero Client-Side Secrets</h2><p>AgentShield does not expose backend secrets, API keys, or sensitive enforcement credentials in the browser.</p><div className="secret-facts"><span><CheckCircle2 size={14} />Backend-managed security enforcement</span><span><CheckCircle2 size={14} />No hardcoded API credentials</span><span><CheckCircle2 size={14} />No exposed secret values</span><span><CheckCircle2 size={14} />Secure configuration handling</span></div></div></section>
      <section className="backend-settings glass-card"><SectionHeading title="Backend Connection" detail="Existing frontend build configuration and live health check" /><div className="setting-row"><div className="setting-icon"><ExternalLink size={17} /></div><div className="setting-copy"><strong>Backend URL</strong><span>Vite environment variable · VITE_API_BASE_URL</span></div><code className="url-value">{API_BASE_URL}</code></div><div className="setting-row"><div className="setting-icon"><HeartPulse size={17} /></div><div className="setting-copy"><strong>API health</strong><span>{health ? `${health.service || 'Backend'} · ${health.status}` : healthError || 'No health response received yet.'}</span></div><span className={`health-result ${isHealthy ? 'healthy' : 'unhealthy'}`}>{isHealthy ? <><CheckCircle2 size={15} /> Healthy</> : <><XCircle size={15} /> Unavailable</>}</span></div><div className="settings-actions"><button className="button button-secondary" onClick={() => void refreshHealth()} type="button"><HeartPulse size={15} /> Check connection</button></div></section>
      {confirmMaster && <Modal title="Disable Master Protection?" description="This changes the frontend demonstration status only. Existing backend enforcement is not modified." onClose={() => setConfirmMaster(false)}><div className="confirm-warning"><ShieldAlert size={20} /><span>Confirm that you want to set the master protection UI status to DISABLED.</span></div><div className="modal-actions"><button className="button button-secondary" onClick={() => setConfirmMaster(false)} type="button">Cancel</button><button className="danger-button" onClick={() => setMaster(false)} type="button">Disable UI status</button></div></Modal>}
      {modal && <Modal title={tab.addLabel} description={`Add a browser-local ${activeTab === 'recipients' ? 'recipient' : activeTab === 'domains' ? 'domain' : activeTab === 'hosts' ? 'host' : 'tool'} entry. This does not change backend enforcement.`} onClose={() => setModal(null)}><form className="entry-form" onSubmit={addEntry}><label>{activeTab === 'recipients' ? 'Recipient email' : activeTab === 'domains' ? 'Approved domain' : activeTab === 'hosts' ? 'Hostname' : 'Internal tool name'}<input autoFocus onChange={(event) => setForm((previous) => ({ ...previous, value: event.target.value }))} placeholder={activeTab === 'recipients' ? 'analyst@internal.example' : activeTab === 'domains' ? 'internal.example' : activeTab === 'hosts' ? 'hooks.internal.example' : 'search_public_docs'} value={form.value} /></label>{activeTab === 'recipients' && <label>Approved domain<input onChange={(event) => setForm((previous) => ({ ...previous, domain: event.target.value }))} placeholder="internal.example" value={form.domain} /></label>}<div className="form-note"><CircleHelp size={15} /><span>Entries are saved in localStorage as CONFIGURED locally. They are not active backend enforcement.</span></div><div className="modal-actions"><button className="button button-secondary" onClick={() => setModal(null)} type="button">Cancel</button><button className="add-entry-button" type="submit"><Plus size={16} />Add entry</button></div></form></Modal>}
      {toast && <div className={`control-toast ${toast.type}`} role="status">{toast.type === 'error' ? <XCircle size={18} /> : toast.type === 'warning' ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}<span>{toast.message}</span></div>}
    </>
  )
}
