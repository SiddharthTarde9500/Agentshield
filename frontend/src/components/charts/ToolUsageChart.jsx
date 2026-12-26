import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export default function ToolUsageChart({ events }) {
  const counts = new Map()
  events.forEach(({ tool_name }) => counts.set(tool_name, (counts.get(tool_name) || 0) + 1))
  const data = [...counts.entries()]
    .map(([tool, eventsCount]) => ({ tool, events: eventsCount }))
    .sort((a, b) => b.events - a.events)
    .slice(0, 8)

  if (!data.length) return <div className="chart-empty">No recorded tool usage to visualize</div>
  return (
    <div className="tool-chart">
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}>
          <CartesianGrid stroke="#edf0f7" vertical={false} />
          <XAxis axisLine={false} dataKey="tool" tickLine={false} tick={{ fill: '#929bb0', fontSize: 10 }} interval={0} angle={-18} textAnchor="end" height={55} />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#929bb0', fontSize: 11 }} />
          <Tooltip contentStyle={{ border: '1px solid #e8ecf5', borderRadius: 12 }} />
          <Bar dataKey="events" fill="#806de0" radius={[6, 6, 0, 0]} maxBarSize={38} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
