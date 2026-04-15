export default function Card({ title, children, color = '#003087', action }) {
  return (
    <div style={{
      background: 'white',
      borderRadius: 12,
      padding: '20px',
      boxShadow: '0 2px 8px rgba(0,48,135,0.07)',
      marginBottom: 18,
      animation: 'fadeIn 0.25s ease',
    }}>
      {title && (
        <div style={{
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', marginBottom: 16,
        }}>
          <div style={{
            fontSize: 15, fontWeight: 700, color: '#1e293b',
            paddingLeft: 10,
            borderLeft: `4px solid ${color}`,
          }}>{title}</div>
          {action}
        </div>
      )}
      {children}
    </div>
  )
}
