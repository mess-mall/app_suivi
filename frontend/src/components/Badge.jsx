const C = {
  ok:   { bg: '#dcfce7', color: '#166534' },
  warn: { bg: '#fef9c3', color: '#854d0e' },
  bad:  { bg: '#fee2e2', color: '#991b1b' },
  info: { bg: '#dbeafe', color: '#1e40af' },
}
export default function Badge({ value, type = 'info' }) {
  const c = C[type] || C.info
  return (
    <span style={{
      display: 'inline-block', padding: '3px 9px',
      borderRadius: 20, fontSize: 12, fontWeight: 600,
      background: c.bg, color: c.color,
    }}>{value}</span>
  )
}
