export default function StatusBadge({ decision }) {
  const blocked = decision?.toUpperCase() === 'BLOCK'
  return (
    <span className={`decision-badge ${blocked ? 'is-block' : 'is-allow'}`}>
      <span className="decision-dot" />
      {blocked ? 'Blocked' : decision || 'Unknown'}
    </span>
  )
}
