import { Link } from 'react-router-dom';
import { Clock, MapPin, Star, Users } from 'lucide-react';
import ImageWithFallback from './ImageWithFallback';
import StatusBadge from './StatusBadge';
import { formatCurrency } from '../utils/formatters';

export default function PackageCard({ pkg }) {
  const dest = pkg.destinationId;
  const provider = pkg.providerId;

  return (
    <article className="card card-interactive" style={{ display: 'flex', flexDirection: 'column' }}>
      <Link to={`/packages/${pkg._id}`} style={{ position: 'relative', display: 'block', aspectRatio: '16 / 10', overflow: 'hidden' }}>
        <ImageWithFallback
          src={pkg.images?.[0] || dest?.images?.[0]}
          alt={pkg.title}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 6 }}>
          <span
            className="badge"
            style={{ backgroundColor: 'rgba(15, 37, 55, 0.85)', color: '#fff' }}
          >
            {pkg.type}
          </span>
        </div>
        <div style={{ position: 'absolute', top: 12, right: 12 }}>
          <StatusBadge status={pkg.status} />
        </div>
      </Link>

      <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div className="flex-between" style={{ marginBottom: 6 }}>
          <span className="text-sm text-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <MapPin size={14} /> {dest ? `${dest.name}, ${dest.country}` : 'Curated Destination'}
          </span>
          {pkg.ratingCount > 0 && (
            <span className="text-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600, color: 'var(--color-navy)' }}>
              <Star size={14} fill="#D99B26" color="#D99B26" /> {pkg.ratingAverage.toFixed(1)}
            </span>
          )}
        </div>

        <Link to={`/packages/${pkg._id}`}>
          <h3 style={{ fontSize: '1.2rem', marginBottom: 8 }}>{pkg.title}</h3>
        </Link>

        <p
          className="text-muted text-sm"
          style={{
            marginBottom: 14,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            flex: 1,
          }}
        >
          {pkg.description}
        </p>

        <div className="flex-wrap" style={{ display: 'flex', gap: 14, fontSize: '0.82rem', color: 'var(--color-text-muted)', marginBottom: 14 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Clock size={14} /> {pkg.durationDays} {pkg.durationDays === 1 ? 'Day' : 'Days'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Users size={14} /> Max {pkg.capacity}
          </span>
          {provider?.companyName && <span>by {provider.companyName}</span>}
        </div>

        <div className="flex-between" style={{ paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
          <div>
            <span style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--color-navy)' }}>
              {formatCurrency(pkg.price)}
            </span>
            <span className="text-sm text-muted"> / traveller</span>
          </div>
          <Link to={`/packages/${pkg._id}`} className="btn btn-primary btn-sm">
            View Package
          </Link>
        </div>
      </div>
    </article>
  );
}
