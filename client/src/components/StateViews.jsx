import { AlertTriangle, Compass } from 'lucide-react';

export function LoadingState({ message = 'Loading...' }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '56px 20px', gap: 14 }}>
      <div className="spinner" />
      <p className="text-muted text-sm">{message}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon = Compass, title, description, action }) {
  return (
    <div className="empty-state">
      <div
        style={{
          width: 48,
          height: 48,
          margin: '0 auto 14px',
          borderRadius: 10,
          backgroundColor: 'var(--color-beige)',
          color: 'var(--color-navy)',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <Icon size={22} />
      </div>
      <h3 style={{ fontSize: '1.25rem', marginBottom: 6 }}>{title}</h3>
      {description && (
        <p className="text-muted text-sm" style={{ maxWidth: 440, margin: '0 auto 18px' }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}

export function ErrorState({ message = 'Unable to load data.', onRetry }) {
  return (
    <div className="empty-state" style={{ borderColor: '#ebc9c9' }}>
      <div
        style={{
          width: 46,
          height: 46,
          margin: '0 auto 12px',
          borderRadius: 10,
          backgroundColor: 'var(--color-danger-bg)',
          color: 'var(--color-danger)',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <AlertTriangle size={22} />
      </div>
      <h3 style={{ fontSize: '1.2rem', marginBottom: 6 }}>Something went wrong</h3>
      <p className="text-muted text-sm" style={{ marginBottom: 16 }}>
        {message}
      </p>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Try Again
        </button>
      )}
    </div>
  );
}
