const StatCard = ({ label, value, icon: Icon, accent = 'var(--accent-purple)', onClick }) => (
  <div
    className="card card-interactive"
    onClick={onClick}
    role={onClick ? 'button' : undefined}
    tabIndex={onClick ? 0 : undefined}
    onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
    style={{
      cursor: onClick ? 'pointer' : 'default',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 14,
    }}
  >
    <div>
      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', fontWeight: 500 }}>
        {label}
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4, letterSpacing: '-0.02em' }}>
        {value}
      </div>
    </div>
    {Icon && (
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: 10,
          background: 'var(--bg-tertiary)',
          border: '1px solid var(--border-subtle)',
          display: 'grid',
          placeItems: 'center',
          color: accent,
        }}
      >
        <Icon size={20} />
      </div>
    )}
  </div>
);

export default StatCard;
