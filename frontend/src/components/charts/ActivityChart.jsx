import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

function buildDailyActivity(events, days = 7) {
  const today = new Date()
  const since = new Date(today)
  since.setDate(today.getDate() - (days - 1))
  since.setHours(0, 0, 0, 0)
  const counts = new Map()

  for (const event of events) {
    const date = new Date(event.timestamp)
    if (Number.isNaN(date.getTime()) || date < since) continue
    const key = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    counts.set(key, (counts.get(key) || 0) + 1)
  }

  return [...counts.entries()].map(([date, eventsCount]) => ({ date, events: eventsCount }))
}

export default function ActivityChart({ events }) {
  const data = buildDailyActivity(events)
  if (!data.length) return <div className="chart-empty">No events recorded in the last 7 days</div>

  return (
    <div className="activity-chart">
      <ResponsiveContainer width="100%" height={250}>
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="activityGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#6487ec" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#6487ec" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#edf0f7" vertical={false} />
          <XAxis axisLine={false} dataKey="date" tickLine={false} tick={{ fill: '#929bb0', fontSize: 11 }} />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#929bb0', fontSize: 11 }} />
          <Tooltip contentStyle={{ border: '1px solid #e8ecf5', borderRadius: 12, boxShadow: '0 10px 24px #25304a12' }} />
          <Area dataKey="events" type="monotone" stroke="#6487ec" strokeWidth={2.5} fill="url(#activityGradient)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
