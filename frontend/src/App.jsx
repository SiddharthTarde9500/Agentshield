
import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'

const Overview = lazy(() => import('./pages/Overview'))
const LiveAttackSimulator = lazy(() => import('./pages/LiveAttackSimulator'))
const LiveMonitoring = lazy(() => import('./pages/LiveMonitoring'))
const IncidentHistory = lazy(() => import('./pages/IncidentHistory'))
const ThreatAnalytics = lazy(() => import('./pages/ThreatAnalytics'))
const ProvenanceExplorer = lazy(() => import('./pages/ProvenanceExplorer'))
const AuditLogs = lazy(() => import('./pages/AuditLogs'))
const Settings = lazy(() => import('./pages/Settings'))
const EvaluationDashboard = lazy(() => import('./pages/EvaluationDashboard'))

export default function App() {
  return (
    <Suspense fallback={<div className="route-loading">Loading workspace…</div>}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="demo" element={<LiveAttackSimulator />} />
          <Route index element={<Overview />} />
          <Route path="monitoring" element={<LiveMonitoring />} />
          <Route path="incidents" element={<IncidentHistory />} />
          <Route path="analytics" element={<ThreatAnalytics />} />
          <Route path="provenance" element={<ProvenanceExplorer />} />
          <Route path="audit" element={<AuditLogs />} />
          <Route path="evaluation" element={<EvaluationDashboard />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}