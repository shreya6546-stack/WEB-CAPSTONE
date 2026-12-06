import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, RotateCcw } from 'lucide-react';
import { destinationService, packageService } from '../../services/voyageServices';
import PackageCard from '../../components/PackageCard';
import { LoadingState, EmptyState, ErrorState } from '../../components/StateViews';

const PACKAGE_TYPES = ['All', 'Tour Package', 'Hotel Stay', 'Activity', 'Expedition'];

export default function PackagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [destinationId, setDestinationId] = useState(searchParams.get('destinationId') || '');
  const [type, setType] = useState(searchParams.get('type') || 'All');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(1);

  const [destinations, setDestinations] = useState([]);
  const [packages, setPackages] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    destinationService
      .list({ limit: 50, sort: 'name-asc' })
      .then((res) => setDestinations(res.data || []))
      .catch(() => {});
  }, []);

  const fetchPackages = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await packageService.list({
        search,
        destinationId,
        type,
        maxPrice,
        sort,
        page,
        limit: 9,
      });
      setPackages(res.data || []);
      setPagination(res.pagination || { total: 0, page: 1, pages: 1 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, destinationId, type, maxPrice, sort, page]);

  useEffect(() => {
    fetchPackages();
  }, [fetchPackages]);

  const handleReset = () => {
    setSearch('');
    setDestinationId('');
    setType('All');
    setMaxPrice('');
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="container page-shell">
      <div style={{ marginBottom: 28 }}>
        <p className="section-eyebrow">Packages & Services</p>
        <h1 className="section-title">Curated Stays, Tours & Expeditions</h1>
        <p className="section-subtitle">
          Compare transparent per-traveller pricing, inclusions, and partner-managed availability.
        </p>
      </div>

      <div className="card card-body" style={{ marginBottom: 28 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.6fr 1.2fr 1fr 0.9fr 1fr auto',
            gap: 12,
            alignItems: 'end',
          }}
          className="pkg-filter-grid"
        >
          <div className="form-group">
            <label htmlFor="pkg-search" className="form-label">Search Packages</label>
            <div style={{ position: 'relative' }}>
              <Search size={16} color="var(--color-text-subtle)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                id="pkg-search"
                type="text"
                className="form-control"
                style={{ paddingLeft: 36 }}
                placeholder="Keyword or title..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="pkg-dest" className="form-label">Destination</label>
            <select
              id="pkg-dest"
              className="form-control"
              value={destinationId}
              onChange={(e) => {
                setDestinationId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Destinations</option>
              {destinations.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}, {d.country}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="pkg-type" className="form-label">Service Type</label>
            <select
              id="pkg-type"
              className="form-control"
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setPage(1);
              }}
            >
              {PACKAGE_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="pkg-price" className="form-label">Max Price ($)</label>
            <input
              id="pkg-price"
              type="number"
              min="100"
              step="100"
              className="form-control"
              placeholder="e.g. 2000"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="form-group">
            <label htmlFor="pkg-sort" className="form-label">Sort By</label>
            <select
              id="pkg-sort"
              className="form-control"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="duration">Shortest Duration</option>
            </select>
          </div>

          <button type="button" className="btn btn-secondary" onClick={handleReset}>
            <RotateCcw size={15} /> Reset
          </button>
        </div>
        <style>{`
          @media (max-width: 1040px) {
            .pkg-filter-grid { grid-template-columns: 1fr 1fr !important; }
          }
          @media (max-width: 560px) {
            .pkg-filter-grid { grid-template-columns: 1fr !important; }
          }
        `}</style>
      </div>

      {loading ? (
        <LoadingState message="Loading curated packages..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchPackages} />
      ) : packages.length === 0 ? (
        <EmptyState
          title="No packages found"
          description="Try removing your price ceiling or choosing a different destination."
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={handleReset}>
              Reset Filters
            </button>
          }
        />
      ) : (
        <>
          <p className="text-sm text-muted" style={{ marginBottom: 18 }}>
            Showing <strong>{packages.length}</strong> of <strong>{pagination.total}</strong> packages
          </p>
          <div className="grid-3">
            {packages.map((pkg) => (
              <PackageCard key={pkg._id} pkg={pkg} />
            ))}
          </div>

          {pagination.pages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 36 }}>
              <button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>
              <span className="badge badge-neutral" style={{ padding: '0 14px' }}>
                Page {pagination.page} of {pagination.pages}
              </span>
              <button type="button" className="btn btn-secondary btn-sm" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
