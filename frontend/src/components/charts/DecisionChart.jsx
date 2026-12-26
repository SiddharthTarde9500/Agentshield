import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

const COLORS = { ALLOW: '#16A779', BLOCK: '#E85D75', OTHER: '#AAB5C8' }

export default function DecisionChart({ events, compact = false }) {
  const counts = events.reduce((summary, event) => {
    const decision = event.decision?.toUpperCase()
    summary[decision] = (summary[decision] || 0) + 1
    return summary
  }, {})
  const data = Object.entries(counts).map(([name, value]) => ({ name, value }))
  const allowed = counts.ALLOW || 0
  const blocked = counts.BLOCK || 0

  return (
    <div className={`decision-chart${compact ? ' compact-chart' : ''}`}>
      {data.length ? (
        <div className="donut-wrap">
          <ResponsiveContainer width="100%" height={compact ? 170 : 210}>
            <PieChart>
              <Pie data={data} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="88%" paddingAngle={3} stroke="none">
                {data.map((entry) => <Cell fill={COLORS[entry.name] || COLORS.OTHER} key={entry.name} />)}
              </Pie>
              <Tooltip formatter={(value, name) => [value, name]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="donut-center">
            <strong>{events.length}</strong><span>events</span>
          </div>
        </div>
      ) : (
        <div className="chart-empty">No recorded events to visualize</div>
      )}
      <div className="decision-legend">
        <div><span className="legend-dot allow-dot" /><span>Allowed</span><strong>{allowed}</strong></div>
        <div><span className="legend-dot block-dot" /><span>Blocked</span><strong>{blocked}</strong></div>
        {Object.entries(counts).filter(([name]) => !['ALLOW', 'BLOCK'].includes(name)).map(([name, count]) => (
          <div key={name}><span className="legend-dot other-dot" /><span>{name}</span><strong>{count}</strong></div>
        ))}
      </div>
    </div>
  )
}
