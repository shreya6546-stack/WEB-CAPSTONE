import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Calendar,
  Users,
  Mountain,
  Waves,
  Landmark,
  Building2,
  Compass,
  Trees,
  ShieldCheck,
  Map,
  Sparkles,
  Star,
  ArrowRight,
} from 'lucide-react';
import { destinationService, packageService, reviewService } from '../../services/voyageServices';
import DestinationCard from '../../components/DestinationCard';
import PackageCard from '../../components/PackageCard';
import { LoadingState } from '../../components/StateViews';
import ImageWithFallback from '../../components/ImageWithFallback';

const CATEGORIES = [
  { name: 'Mountains', icon: Mountain, subtitle: 'Alpine peaks & rail passes' },
  { name: 'Beaches', icon: Waves, subtitle: 'Sunlit coves & coastal villas' },
  { name: 'Historical Places', icon: Landmark, subtitle: 'Ancient temples & heritage' },
  { name: 'Cities', icon: Building2, subtitle: 'Architecture & local culture' },
  { name: 'Adventure', icon: Compass, subtitle: 'Expeditions & backcountry treks' },
  { name: 'Nature', icon: Trees, subtitle: 'National parks & glacial lakes' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [travelDate, setTravelDate] = useState('');
  const [travellers, setTravellers] = useState(2);

  const [destinations, setDestinations] = useState([]);
  const [packages, setPackages] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quickResults, setQuickResults] = useState(null);

  useEffect(() => {
    let active = true;
    const loadHomeData = async () => {
      try {
        const [destRes, pkgRes, revRes] = await Promise.all([
          destinationService.list({ featured: 'true', limit: 4 }),
          packageService.list({ limit: 3, sort: 'rating' }),
          reviewService.list({ limit: 3 }),
        ]);
        if (!active) return;
        setDestinations(destRes.data || []);
        setPackages(pkgRes.data || []);
        setReviews(revRes.data || []);
      } catch {
        // Gracefully degrade sections
      } finally {
        if (active) setLoading(false);
      }
    };
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = async (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      const res = await destinationService.list({ search: searchQuery.trim(), limit: 4 });
      if (res.data?.length === 1) {
        navigate(`/destinations/${res.data[0]._id}`);
        return;
      }
      setQuickResults(res.data || []);
    }
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    if (travelDate) params.set('date', travelDate);
    if (travellers) params.set('travellers', String(travellers));
    navigate(`/destinations?${params.toString()}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section
        style={{
          position: 'relative',
          minHeight: 540,
          display: 'flex',
          alignItems: 'center',
          backgroundColor: 'var(--color-navy)',
          overflow: 'hidden',
          padding: '64px 0',
        }}
      >
        <ImageWithFallback
          src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1800&q=80"
          alt="Alpine mountain ridges at sunrise"
          loading="eager"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.44,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(15,37,55,0.68) 0%, rgba(15,37,55,0.82) 100%)',
          }}
        />

        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ maxWidth: 740 }}>
            <p
              style={{
                color: '#a7d7d4',
                fontSize: '0.82rem',
                fontWeight: 700,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                marginBottom: 14,
              }}
            >
              Curated Destinations · Day-Wise Itineraries · Trusted Partners
            </p>
            <h1
              style={{
                color: '#ffffff',
                fontSize: 'clamp(2.25rem, 4.8vw, 3.65rem)',
                fontWeight: 600,
                lineHeight: 1.12,
                marginBottom: 18,
              }}
            >
              Plan deliberate journeys, tailored to every day you travel.
            </h1>
            <p style={{ color: '#dbe4ec', fontSize: '1.06rem', maxWidth: 600, marginBottom: 30 }}>
              Discover handpicked destinations, structure custom day-by-day itineraries, and book vetted experiences directly with independent travel partners.
            </p>
          </div>

          {/* Real Backend Search Form */}
          <form
            onSubmit={handleHeroSearch}
            style={{
              backgroundColor: 'var(--color-surface)',
              borderRadius: 'var(--radius-md)',
              padding: 14,
              boxShadow: 'var(--shadow-lg)',
              border: '1px solid var(--color-border)',
              display: 'grid',
              gridTemplateColumns: '2fr 1.2fr 1fr auto',
              gap: 12,
              maxWidth: 960,
            }}
            className="hero-search-grid"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 10px', borderRight: '1px solid var(--color-border)' }}>
              <Search size={18} color="var(--color-teal)" style={{ flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <label htmlFor="hero-search" style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, color: 'var(--color-navy)', textTransform: 'uppercase' }}>
                  Destination
                </label>
                <input
                  id="hero-search"
                  type="text"
                  placeholder="Kyoto, Amalfi Coast, Zermatt..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ width: '100%', border: 'none', outline: 'none', fontSize: '0.94rem', background: 'transparent' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 10px', borderRight: '1px solid var(--color-border)' }}>
              <Calendar size={18} color="var(--color-teal)" style={{ flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <label htmlFor="hero-date" style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, color: 'var(--color-navy)', textTransform: 'uppercase' }}>
                  Departure
                </label>
                <input
                  id="hero-date"
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  style={{ width: '100%', border: 'none', outline: 'none', fontSize: '0.92rem', background: 'transparent' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 10px' }}>
              <Users size={18} color="var(--color-teal)" style={{ flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <label htmlFor="hero-travellers" style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, color: 'var(--color-navy)', textTransform: 'uppercase' }}>
                  Travellers
                </label>
                <select
                  id="hero-travellers"
                  value={travellers}
                  onChange={(e) => setTravellers(Number(e.target.value))}
                  style={{ width: '100%', border: 'none', outline: 'none', fontSize: '0.92rem', background: 'transparent' }}
                >
                  {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Traveller' : 'Travellers'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-teal btn-lg">
              Explore
            </button>
          </form>

          {quickResults && quickResults.length > 0 && (
            <p style={{ color: '#dbe4ec', marginTop: 10, fontSize: '0.88rem' }}>
              Found {quickResults.length} matching destination(s).
            </p>
          )}
        </div>

        <style>{`
          @media (max-width: 820px) {
            .hero-search-grid {
              grid-template-columns: 1fr !important;
            }
            .hero-search-grid > div {
              border-right: none !important;
              border-bottom: 1px solid var(--color-border);
              padding-bottom: 10px !important;
            }
          }
        `}</style>
      </section>

      {/* Travel Categories */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="section-eyebrow">Browse by Landscape</p>
              <h2 className="section-title">Travel Categories</h2>
            </div>
            <Link to="/destinations" className="btn btn-secondary btn-sm">
              All Destinations <ArrowRight size={15} />
            </Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 16 }}>
            {CATEGORIES.map(({ name, icon: Icon, subtitle }) => (
              <Link
                key={name}
                to={`/destinations?category=${encodeURIComponent(name)}`}
                className="card card-interactive"
                style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 8,
                    backgroundColor: 'var(--color-beige)',
                    color: 'var(--color-navy)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <Icon size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.08rem', fontFamily: 'var(--font-sans)', fontWeight: 600 }}>{name}</h3>
                  <p className="text-muted text-sm" style={{ marginTop: 3 }}>{subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Destinations */}
      <section className="section section-beige">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="section-eyebrow">Editorial Picks</p>
              <h2 className="section-title">Popular Destinations</h2>
              <p className="section-subtitle">
                Seasonal highlights curated for architecture, coastal trails, and alpine retreats.
              </p>
            </div>
            <Link to="/destinations" className="btn btn-primary btn-sm">
              View All Destinations
            </Link>
          </div>

          {loading ? (
            <LoadingState message="Loading curated destinations..." />
          ) : (
            <div className="grid-4">
              {destinations.map((dest) => (
                <DestinationCard key={dest._id} destination={dest} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Featured Packages */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="section-eyebrow">Hosted by Verified Partners</p>
              <h2 className="section-title">Featured Travel Packages</h2>
              <p className="section-subtitle">
                Transparent pricing, confirmed itineraries, and dedicated local expertise.
              </p>
            </div>
            <Link to="/packages" className="btn btn-secondary btn-sm">
              Browse All Packages <ArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <LoadingState message="Loading featured packages..." />
          ) : (
            <div className="grid-3">
              {packages.map((pkg) => (
                <PackageCard key={pkg._id} pkg={pkg} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Why Choose Tripora */}
      <section className="section section-beige">
        <div className="container">
          <div style={{ maxWidth: 600, marginBottom: 36 }}>
            <p className="section-eyebrow">Built for Clarity</p>
            <h2 className="section-title">Why Choose Tripora</h2>
          </div>

          <div className="grid-3">
            <div className="card card-body">
              <div className="stat-icon" style={{ marginBottom: 14 }}>
                <Map size={20} />
              </div>
              <h3 style={{ fontSize: '1.22rem', marginBottom: 8 }}>Day-Wise Itinerary Studio</h3>
              <p className="text-muted text-sm">
                Organize every day of your trip with timed activities, locations, dining notes, and instant reordering—saved securely to your account.
              </p>
            </div>

            <div className="card card-body">
              <div className="stat-icon" style={{ marginBottom: 14 }}>
                <ShieldCheck size={20} />
              </div>
              <h3 style={{ fontSize: '1.22rem', marginBottom: 8 }}>Verified Travel Partners</h3>
              <p className="text-muted text-sm">
                Independent tour operators and boutique hosts manage live capacities, departure dates, and booking confirmations directly.
              </p>
            </div>

            <div className="card card-body">
              <div className="stat-icon" style={{ marginBottom: 14 }}>
                <Sparkles size={20} />
              </div>
              <h3 style={{ fontSize: '1.22rem', marginBottom: 8 }}>Authentic Traveller Reviews</h3>
              <p className="text-muted text-sm">
                Only travellers with completed bookings can submit ratings and feedback, keeping every recommendation grounded in real trips.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Customer Reviews */}
      {reviews.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-header">
              <div>
                <p className="section-eyebrow">Traveller Notes</p>
                <h2 className="section-title">Recent Verified Reviews</h2>
              </div>
            </div>

            <div className="grid-3">
              {reviews.map((rev) => (
                <article key={rev._id} className="card card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', gap: 3 }}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        size={15}
                        fill={n <= rev.rating ? '#D99B26' : 'none'}
                        color={n <= rev.rating ? '#D99B26' : '#CBD5E1'}
                      />
                    ))}
                  </div>
                  {rev.title && (
                    <h3 style={{ fontSize: '1.1rem', fontFamily: 'var(--font-sans)', fontWeight: 600 }}>
                      {rev.title}
                    </h3>
                  )}
                  <p className="text-muted text-sm" style={{ flex: 1 }}>
                    “{rev.comment}”
                  </p>
                  <div style={{ paddingTop: 12, borderTop: '1px solid var(--color-border)', fontSize: '0.84rem' }}>
                    <strong style={{ color: 'var(--color-navy)' }}>{rev.userId?.name || 'Traveller'}</strong>
                    {rev.packageId?.title && (
                      <div className="text-muted">{rev.packageId.title}</div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
