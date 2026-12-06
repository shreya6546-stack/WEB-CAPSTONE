import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="container page-shell" style={{ textAlign: 'center', maxWidth: 520 }}>
      <div className="stat-icon" style={{ margin: '0 auto 18px', width: 56, height: 56 }}>
        <Compass size={26} />
      </div>
      <h1 style={{ fontSize: '2.5rem', marginBottom: 10 }}>Page Not Found</h1>
      <p className="text-muted" style={{ marginBottom: 24 }}>
        The route you’re looking for doesn’t exist or may have been moved.
      </p>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
        <Link to="/" className="btn btn-primary">
          Return Home
        </Link>
        <Link to="/destinations" className="btn btn-secondary">
          Explore Destinations
        </Link>
      </div>
    </div>
  );
}
