import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { destinationService } from '../../services/voyageServices';
import DestinationCard from '../../components/DestinationCard';
import { LoadingState, EmptyState, ErrorState } from '../../components/StateViews';

const CATEGORIES = ['All', 'Mountains', 'Beaches', 'Historical Places', 'Cities', 'Adventure', 'Nature'];
const SEASONS = ['All', 'Spring', 'Summer', 'Autumn', 'Winter', 'Year-round'];

export default function DestinationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [season, setSeason] = useState(searchParams.get('season') || 'All');
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [destinations, setDestinations] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDestinations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await destinationService.list({
        search,
        category,
        season,
        sort,
        page,
        limit: 8,
      });
      setDestinations(res.data || []);
      setPagination(res.pagination || { total: 0, page: 1, pages: 1 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, category, season, sort, page]);

  useEffect(() => {
    fetchDestinations();
  }, [fetchDestinations]);

  const applyParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (!v || v === 'All') next.delete(k);
      else next.set(k, String(v));
    });
    setSearchParams(next);
  };

  const handleReset = () => {
    setSearch('');
    setCategory('All');
    setSeason('All');
    setSort('featured');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="container page-shell">
      <div style={{ marginBottom: 28 }}>
        <p className="section-eyebrow">Destination Catalogue</p>
        <h1 className="section-title">Discover Places Worth Slowing Down For</h1>
        <p className="section-subtitle">
          Filter by terrain, season, or budget and save favourites straight to your planner.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="card card-body" style={{ marginBottom: 28 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '2fr 1fr 1fr 1fr auto',
            gap: 14,
            alignItems: 'end',
          }}
          className="filter-grid"
        >
          <div className="form-group">
            <label htmlFor="dest-search" className="form-label">Search Destination</label>
            <div style={{ position: 'relative' }}>
              <Search
                size={16}
                color="var(--color-text-subtle)"
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                id="dest-search"
                type="text"
                className="form-control"
                style={{ paddingLeft: 36 }}
                placeholder="City, country, or region..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="dest-cat" className="form-label">Category</label>
            <select
              id="dest-cat"
              className="form-control"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
                applyParams({ category: e.target.value, page: 1 });
              }}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="dest-season" className="form-label">Best Season</label>
            <select
              id="dest-season"
              className="form-control"
              value={season}
              onChange={(e) => {
                setSeason(e.target.value);
                setPage(1);
                applyParams({ season: e.target.value, page: 1 });
              }}
            >
              {SEASONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="dest-sort" className="form-label">Sort By</label>
            <select
              id="dest-sort"
              className="form-control"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="featured">Featured First</option>
              <option value="name-asc">Name (A–Z)</option>
              <option value="name-desc">Name (Z–A)</option>
              <option value="budget-asc">Budget: Low to High</option>
              <option value="budget-desc">Budget: High to Low</option>
            </select>
          </div>

          <button type="button" className="btn btn-secondary" onClick={handleReset} title="Reset filters">
            <RotateCcw size={15} /> Reset
          </button>
        </div>

        <style>{`
          @media (max-width: 960px) {
            .filter-grid {
              grid-template-columns: 1fr 1fr !important;
            }
          }
          @media (max-width: 560px) {
            .filter-grid {
              grid-template-columns: 1fr !important;
            }
          }
        `}</style>
      </div>

      {/* Results Summary */}
      {!loading && !error && (
        <div className="flex-between" style={{ marginBottom: 18 }}>
          <p className="text-sm text-muted">
            <SlidersHorizontal size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: 'middle' }} />
            Showing <strong>{destinations.length}</strong> of <strong>{pagination.total}</strong> destinations
          </p>
        </div>
      )}

      {loading ? (
        <LoadingState message="Fetching destinations from catalogue..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchDestinations} />
      ) : destinations.length === 0 ? (
        <EmptyState
          title="No destinations match your filters"
          description="Try broadening your search term, category, or preferred travel season."
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={handleReset}>
              Clear All Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="grid-4">
            {destinations.map((dest) => (
              <DestinationCard key={dest._id} destination={dest} />
            ))}
          </div>

          {pagination.pages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 36 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span className="badge badge-neutral" style={{ padding: '0 14px' }}>
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
