import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

export default function AppLayout() {
  const location = useLocation()
  return (
    <div className="app-shell" data-page={location.pathname}>
      <Sidebar />
      <div className="main-shell">
        <Topbar />
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  )
}
