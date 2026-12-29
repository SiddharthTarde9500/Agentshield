import { NavLink } from 'react-router-dom'

import {
  Activity,
  BarChart3,
  BookOpenText,
  Boxes,
  CircleAlert,
  LayoutDashboard,
  Settings2,
  ShieldCheck,
  ClipboardCheck,
} from 'lucide-react'

const navigation = [
  {
    label: 'Overview',
    path: '/',
    icon: LayoutDashboard,
    end: true,
  },
  {
  label: 'Live Attack Simulator',
  path: '/demo',
  icon: Activity,
},
  {
    label: 'Live Monitoring',
    path: '/monitoring',
    icon: Activity,
  },
  {
    label: 'Incident History',
    path: '/incidents',
    icon: CircleAlert,
  },
  {
    label: 'Threat Analytics',
    path: '/analytics',
    icon: BarChart3,
  },
  {
    label: 'Provenance Explorer',
    path: '/provenance',
    icon: Boxes,
  },
  {
    label: 'Audit Logs',
    path: '/audit',
    icon: BookOpenText,
  },
  {
    label: 'Security Evaluation',
    path: '/evaluation',
    icon: ClipboardCheck,
  },
]

export default function Sidebar() {
  return (
    <aside className="sidebar">

      <div className="brand">
        <div className="brand-mark">
          <ShieldCheck size={23} strokeWidth={2.2} />
        </div>

        <div className="brand-name">
          Agent<span>Shield</span>
          <small>RUNTIME SECURITY</small>
        </div>
      </div>

      <div className="nav-caption">WORKSPACE</div>

      <nav className="side-nav" aria-label="Main navigation">

        {navigation.map(({ label, path, icon: Icon, end }) => (
          <NavLink
            className={({ isActive }) =>
              `nav-link${isActive ? ' active' : ''}`
            }
            end={end}
            key={path}
            to={path}
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}

      </nav>

      <div className="sidebar-bottom">

        <div className="sidebar-promo">
          <div className="promo-icon">
            <ShieldCheck size={17} />
          </div>

          <strong>Protected by policy</strong>

          <p>
            Every tool action is checked before it runs.
          </p>
        </div>

        <NavLink
          className={({ isActive }) =>
            `nav-link${isActive ? ' active' : ''}`
          }
          to="/settings"
        >
          <Settings2 size={18} strokeWidth={1.8} />
          <span>Settings</span>
        </NavLink>

        <div className="sidebar-version">
          AGENTSHIELD <span>v1.0</span>
        </div>

      </div>

    </aside>
  )
}