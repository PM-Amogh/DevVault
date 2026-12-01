const LoadingSpinner = ({ label = 'Loading...' }) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
      padding: 40,
      color: 'var(--text-secondary)',
    }}
  >
    <div className="spinner" />
    {label && <span style={{ fontSize: 13 }}>{label}</span>}
  </div>
);

export default LoadingSpinner;
