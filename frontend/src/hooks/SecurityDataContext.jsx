import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { useLocation } from 'react-router-dom'
import { getAuditEvents } from '../services/auditService'
import { getBackendHealth } from '../services/api'
import { getErrorMessage } from '../utils/format'

const SecurityDataContext = createContext(null)

export function SecurityDataProvider({ children }) {
  const location = useLocation()
  const [events, setEvents] = useState([])
  const [reportedTotal, setReportedTotal] = useState(0)
  const [eventsLoading, setEventsLoading] = useState(true)
  const [eventsError, setEventsError] = useState('')
  const [health, setHealth] = useState(null)
  const [healthError, setHealthError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)
  const eventsInFlight = useRef(false)
  const hasLoadedEvents = useRef(false)
  const healthInFlight = useRef(false)
  const activePath = useRef(location.pathname)

  useEffect(() => {
    activePath.current = location.pathname
  }, [location.pathname])

  const refreshEvents = useCallback(async () => {
    if (eventsInFlight.current) return
    eventsInFlight.current = true
    setEventsLoading((loading) => loading || !hasLoadedEvents.current)
    try {
      const result = await getAuditEvents()
      hasLoadedEvents.current = true
      setEvents(result.events)
      setReportedTotal(result.total)
      setEventsError('')
      setLastUpdated(new Date())
    } catch (error) {
      setEventsError(getErrorMessage(error))
    } finally {
      eventsInFlight.current = false
      setEventsLoading(false)
    }
  }, [])

  const refreshHealth = useCallback(async () => {
    if (healthInFlight.current) return
    healthInFlight.current = true
    try {
      const result = await getBackendHealth()
      setHealth(result)
      setHealthError('')
    } catch (error) {
      setHealth(null)
      setHealthError(getErrorMessage(error))
    } finally {
      healthInFlight.current = false
    }
  }, [])

  const refreshAll = useCallback(async () => {
    await Promise.all([refreshEvents(), refreshHealth()])
  }, [refreshEvents, refreshHealth])

  useEffect(() => {
    void refreshAll()
    const healthTimer = window.setInterval(() => {
      void refreshHealth()
    }, 15000)
    const eventTimer = window.setInterval(() => {
      if (activePath.current === '/monitoring') void refreshEvents()
    }, 5000)
    return () => {
      window.clearInterval(healthTimer)
      window.clearInterval(eventTimer)
    }
  }, [refreshAll, refreshEvents, refreshHealth])

  const value = {
    events,
    reportedTotal,
    eventsLoading,
    eventsError,
    health,
    healthError,
    isHealthy: health?.status?.toLowerCase() === 'healthy',
    lastUpdated,
    refreshEvents,
    refreshHealth,
    refreshAll,
  }

  return (
    <SecurityDataContext.Provider value={value}>
      {children}
    </SecurityDataContext.Provider>
  )
}

export function useSecurityData() {
  const context = useContext(SecurityDataContext)
  if (!context) {
    throw new Error('useSecurityData must be used within SecurityDataProvider.')
  }
  return context
}
