import { Link } from 'react-router-dom';
import { Bookmark, MapPin, Sun, ArrowRight } from 'lucide-react';
import ImageWithFallback from './ImageWithFallback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';

export default function DestinationCard({ destination }) {
  const { user, isAuthenticated, toggleSaveDestination } = useAuth();
  const { showToast } = useToast();

  const savedList = user?.savedDestinations || [];
  const isSaved = savedList.some(
    (item) => (typeof item === 'string' ? item : item._id) === destination._id
  );

  const handleToggleSave = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast('Please sign in to save destinations.', 'info');
      return;
    }
    try {
      const res = await toggleSaveDestination(destination._id);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <article className="card card-interactive" style={{ display: 'flex', flexDirection: 'column' }}>
      <Link to={`/destinations/${destination._id}`} style={{ position: 'relative', display: 'block', aspectRatio: '16 / 10', overflow: 'hidden' }}>
        <ImageWithFallback
          src={destination.images?.[0]}
          alt={`${destination.name}, ${destination.country}`}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        <span
          className="badge"
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            backgroundColor: 'rgba(15, 37, 55, 0.85)',
            color: '#fff',
          }}
        >
          {destination.category}
        </span>
        <button
          type="button"
          onClick={handleToggleSave}
          aria-label={isSaved ? 'Remove from saved destinations' : 'Save destination'}
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            width: 34,
            height: 34,
            borderRadius: 6,
            border: '1px solid rgba(255,255,255,0.4)',
            backgroundColor: isSaved ? 'var(--color-teal)' : 'rgba(255,255,255,0.92)',
            color: isSaved ? '#fff' : 'var(--color-navy)',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </Link>

      <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div className="flex-between" style={{ marginBottom: 6 }}>
          <span className="text-sm text-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <MapPin size={14} /> {destination.country}
          </span>
          <span className="text-sm text-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Sun size={14} /> {destination.bestSeason}
          </span>
        </div>

        <Link to={`/destinations/${destination._id}`}>
          <h3 style={{ fontSize: '1.28rem', marginBottom: 8 }}>{destination.name}</h3>
        </Link>

        <p
          className="text-muted text-sm"
          style={{
            marginBottom: 16,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            flex: 1,
          }}
        >
          {destination.description}
        </p>

        <div className="flex-between" style={{ paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
          <span className="text-sm" style={{ fontWeight: 600, color: 'var(--color-navy)' }}>
            Avg. {formatCurrency(destination.averageBudget)}
          </span>
          <Link
            to={`/destinations/${destination._id}`}
            className="text-sm"
            style={{ color: 'var(--color-teal)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            Explore <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}
