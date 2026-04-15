export default function KpiCard({ value, label, sub, color = '#003087' }) {
  return (
    <div style={{
      background: 'white',
      borderRadius: 12,
      padding: '18px 16px',
      borderTop: `4px solid ${color}`,
      boxShadow: '0 2px 8px rgba(0,48,135,0.07)',
      transition: 'transform 0.15s, box-shadow 0.15s',
      cursor: 'default',
    }}
      onMouseEnter={e => {
        e.currentTarget.style.transform = 'translateY(-2px)'
        e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,48,135,0.12)'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.transform = 'none'
        e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,48,135,0.07)'
      }}
    >
      <div style={{ fontSize: 28, fontWeight: 700, lineHeight: 1, color: '#1e293b' }}>
        {value ?? '—'}
      </div>
      <div style={{
        fontSize: 11, color: '#64748b', marginTop: 6,
        textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600,
      }}>{label}</div>
      {sub && <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{sub}</div>}
    </div>
  )
}
