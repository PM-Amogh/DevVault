const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div
    className="card"
    style={{
      textAlign: 'center',
      padding: '48px 24px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 12,
    }}
  >
    {Icon && (
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 12,
          background: 'var(--accent-glow)',
          display: 'grid',
          placeItems: 'center',
          color: 'var(--accent-purple)',
        }}
      >
        <Icon size={22} />
      </div>
    )}
    <h3 style={{ fontSize: 16, fontWeight: 600 }}>{title}</h3>
    {description && (
      <p style={{ color: 'var(--text-secondary)', maxWidth: 420, fontSize: 13 }}>
        {description}
      </p>
    )}
    {action && <div style={{ marginTop: 6 }}>{action}</div>}
  </div>
);

export default EmptyState;
