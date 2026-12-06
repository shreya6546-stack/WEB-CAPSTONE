import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  MapPin,
  Package as PackageIcon,
  Ticket,
  Star,
  Plus,
  Pencil,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  bookingService,
  dashboardService,
  destinationService,
  packageService,
  reviewService,
} from '../../services/voyageServices';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import { LoadingState } from '../../components/StateViews';
import { formatCurrency, formatDate } from '../../utils/formatters';

const emptyDestForm = {
  name: '',
  country: '',
  region: '',
  category: 'Mountains',
  bestSeason: 'Spring',
  bestMonths: 'April – June',
  averageBudget: 1500,
  featured: false,
  description: '',
  imageUrl: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80',
  attractionsText: 'Historic Old Town, Scenic Overlook',
};

export default function AdminDashboardPage() {
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('All');
  const [destinations, setDestinations] = useState([]);
  const [packages, setPackages] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showDestModal, setShowDestModal] = useState(false);
  const [editingDestId, setEditingDestId] = useState(null);
  const [destForm, setDestForm] = useState(emptyDestForm);
  const [savingDest, setSavingDest] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState({ open: false, kind: '', id: '', label: '' });
  const [deleting, setDeleting] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, destRes, pkgRes, bookRes, revRes] = await Promise.all([
        dashboardService.getAdminStats(),
        dashboardService.getAdminUsers({}),
        destinationService.list({ limit: 50, sort: 'name-asc' }),
        packageService.list({ status: 'All', limit: 50 }),
        bookingService.list(),
        reviewService.list({ limit: 50 }),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data || []);
      setDestinations(destRes.data || []);
      setPackages(pkgRes.data || []);
      setBookings(bookRes.data || []);
      setReviews(revRes.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleToggleUserStatus = async (u) => {
    try {
      const res = await dashboardService.updateAdminUser(u._id, { isActive: !u.isActive });
      setUsers((prev) => prev.map((item) => (item._id === u._id ? res.data : item)));
      showToast(`User ${res.data.isActive ? 'activated' : 'deactivated'}.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openNewDest = () => {
    setEditingDestId(null);
    setDestForm(emptyDestForm);
    setShowDestModal(true);
  };

  const openEditDest = (d) => {
    setEditingDestId(d._id);
    setDestForm({
      name: d.name,
      country: d.country,
      region: d.region || '',
      category: d.category,
      bestSeason: d.bestSeason,
      bestMonths: d.bestMonths || '',
      averageBudget: d.averageBudget || 1200,
      featured: Boolean(d.featured),
      description: d.description,
      imageUrl: d.images?.[0] || emptyDestForm.imageUrl,
      attractionsText: (d.attractions || []).map((a) => a.name).join(', '),
    });
    setShowDestModal(true);
  };

  const handleSaveDestination = async (e) => {
    e.preventDefault();
    setSavingDest(true);
    try {
      const attractions = destForm.attractionsText
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean)
        .map((name) => ({ name, description: `Popular highlight in ${destForm.name}`, category: 'Landmark' }));

      const payload = {
        name: destForm.name.trim(),
        country: destForm.country.trim(),
        region: destForm.region.trim(),
        category: destForm.category,
        bestSeason: destForm.bestSeason,
        bestMonths: destForm.bestMonths.trim(),
        averageBudget: Number(destForm.averageBudget),
        featured: destForm.featured,
        description: destForm.description.trim(),
        images: [destForm.imageUrl.trim()],
        attractions,
      };

      if (editingDestId) {
        await destinationService.update(editingDestId, payload);
        showToast('Destination updated.', 'success');
      } else {
        await destinationService.create(payload);
        showToast('Destination added to catalogue.', 'success');
      }
      setShowDestModal(false);
      loadAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingDest(false);
    }
  };

  const handleBookingStatus = async (id, status) => {
    try {
      await bookingService.updateStatus(id, { status, statusNote: `Updated by Administrator to ${status}.` });
      showToast(`Booking status updated to ${status}.`, 'success');
      loadAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handlePackageStatus = async (id, status) => {
    try {
      await packageService.updateAvailability(id, { status });
      setPackages((prev) => prev.map((p) => (p._id === id ? { ...p, status } : p)));
      showToast(`Package set to ${status}.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const executeDelete = async () => {
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'destination') {
        await destinationService.remove(deleteTarget.id);
        showToast('Destination deleted.', 'success');
      } else if (deleteTarget.kind === 'package') {
        await packageService.remove(deleteTarget.id);
        showToast('Package deleted.', 'success');
      } else if (deleteTarget.kind === 'review') {
        await reviewService.remove(deleteTarget.id);
        showToast('Review deleted.', 'success');
      }
      setDeleteTarget({ open: false, kind: '', id: '', label: '' });
      loadAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="container page-shell">
        <LoadingState message="Loading Admin Console & Analytics..." />
      </div>
    );
  }

  const filteredUsers = roleFilter === 'All' ? users : users.filter((u) => u.role === roleFilter);

  return (
    <div className="container page-shell">
      <div className="dashboard-layout">
        {/* Sidebar */}
        <aside className="dashboard-sidebar">
          <div style={{ paddingBottom: 14, borderBottom: '1px solid var(--color-border)' }}>
            <div className="text-sm text-muted">Administration</div>
            <h2 style={{ fontSize: '1.25rem', marginTop: 2 }}>Tripora Console</h2>
          </div>

          <nav className="sidebar-nav">
            <button type="button" className={`sidebar-tab ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
              <LayoutDashboard size={17} /> Overview & Reports
            </button>
            <button type="button" className={`sidebar-tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
              <Users size={17} /> Users ({users.length})
            </button>
            <button type="button" className={`sidebar-tab ${tab === 'destinations' ? 'active' : ''}`} onClick={() => setTab('destinations')}>
              <MapPin size={17} /> Destinations ({destinations.length})
            </button>
            <button type="button" className={`sidebar-tab ${tab === 'packages' ? 'active' : ''}`} onClick={() => setTab('packages')}>
              <PackageIcon size={17} /> Packages ({packages.length})
            </button>
            <button type="button" className={`sidebar-tab ${tab === 'bookings' ? 'active' : ''}`} onClick={() => setTab('bookings')}>
              <Ticket size={17} /> Bookings ({bookings.length})
            </button>
            <button type="button" className={`sidebar-tab ${tab === 'reviews' ? 'active' : ''}`} onClick={() => setTab('reviews')}>
              <Star size={17} /> Reviews ({reviews.length})
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <div className="stack-lg">
          {tab === 'overview' && (
            <>
              <div>
                <p className="section-eyebrow">Platform Analytics</p>
                <h1 style={{ fontSize: '1.9rem' }}>Live Database Overview</h1>
              </div>

              <div className="grid-4">
                <div className="stat-card">
                  <div>
                    <div className="stat-value">{stats?.totalUsers ?? 0}</div>
                    <div className="stat-label">Registered Users ({stats?.travellersCount ?? 0} Travellers, {stats?.partnersCount ?? 0} Partners)</div>
                  </div>
                  <div className="stat-icon"><Users size={20} /></div>
                </div>
                <div className="stat-card">
                  <div>
                    <div className="stat-value">{stats?.totalDestinations ?? 0}</div>
                    <div className="stat-label">Destinations</div>
                  </div>
                  <div className="stat-icon"><MapPin size={20} /></div>
                </div>
                <div className="stat-card">
                  <div>
                    <div className="stat-value">{stats?.totalPackages ?? 0}</div>
                    <div className="stat-label">Travel Packages</div>
                  </div>
                  <div className="stat-icon"><PackageIcon size={20} /></div>
                </div>
                <div className="stat-card">
                  <div>
                    <div className="stat-value">{stats?.totalBookings ?? 0}</div>
                    <div className="stat-label">Bookings ({stats?.pendingBookings ?? 0} Pending)</div>
                  </div>
                  <div className="stat-icon"><Ticket size={20} /></div>
                </div>
              </div>

              {/* Real Data Charts */}
              <div className="grid-2">
                <div className="card card-body">
                  <h2 style={{ fontSize: '1.22rem', marginBottom: 16 }}>Booking Status Distribution</h2>
                  <div style={{ width: '100%', height: 260 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats?.bookingStatusDistribution || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E4DDD2" />
                        <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#0F2537" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card card-body">
                  <h2 style={{ fontSize: '1.22rem', marginBottom: 16 }}>Destinations by Category</h2>
                  <div style={{ width: '100%', height: 260 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats?.destinationCategories || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E4DDD2" />
                        <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#1F7A7A" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'users' && (
            <div className="stack-md">
              <div className="flex-between flex-wrap">
                <h1 style={{ fontSize: '1.7rem' }}>User Directory</h1>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['All', 'traveller', 'partner', 'admin'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`btn btn-sm ${roleFilter === r ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setRoleFilter(r)}
                      style={{ textTransform: 'capitalize' }}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => (
                      <tr key={u._id}>
                        <td>
                          <strong>{u.name}</strong>
                          {u.companyName && <div className="text-sm text-muted">{u.companyName}</div>}
                        </td>
                        <td>{u.email}</td>
                        <td><span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>{u.role}</span></td>
                        <td>
                          <span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}>
                            {u.isActive ? 'Active' : 'Deactivated'}
                          </span>
                        </td>
                        <td>
                          {u.role !== 'admin' && (
                            <button
                              type="button"
                              className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-teal'}`}
                              onClick={() => handleToggleUserStatus(u)}
                            >
                              {u.isActive ? <><UserX size={14} /> Deactivate</> : <><UserCheck size={14} /> Activate</>}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'destinations' && (
            <div className="stack-md">
              <div className="flex-between">
                <h1 style={{ fontSize: '1.7rem' }}>Manage Destinations</h1>
                <button type="button" className="btn btn-primary btn-sm" onClick={openNewDest}>
                  <Plus size={15} /> Add Destination
                </button>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Destination</th>
                      <th>Category</th>
                      <th>Best Season</th>
                      <th>Avg Budget</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {destinations.map((d) => (
                      <tr key={d._id}>
                        <td>
                          <strong>{d.name}</strong>
                          <div className="text-sm text-muted">{d.country}</div>
                        </td>
                        <td><span className="badge badge-teal">{d.category}</span></td>
                        <td>{d.bestSeason}</td>
                        <td>{formatCurrency(d.averageBudget)}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditDest(d)}>
                              <Pencil size={14} /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => setDeleteTarget({ open: true, kind: 'destination', id: d._id, label: d.name })}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'packages' && (
            <div className="stack-md">
              <h1 style={{ fontSize: '1.7rem' }}>All Platform Packages</h1>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Partner</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {packages.map((p) => (
                      <tr key={p._id}>
                        <td>
                          <strong>{p.title}</strong>
                          <div className="text-sm text-muted">{p.destinationId?.name}</div>
                        </td>
                        <td>{p.providerId?.companyName || p.providerId?.name}</td>
                        <td>{formatCurrency(p.price)}</td>
                        <td>
                          <select
                            className="form-control"
                            style={{ padding: '6px 10px', fontSize: '0.84rem' }}
                            value={p.status}
                            onChange={(e) => handlePackageStatus(p._id, e.target.value)}
                          >
                            <option value="Available">Available</option>
                            <option value="Limited">Limited</option>
                            <option value="Unavailable">Unavailable</option>
                          </select>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => setDeleteTarget({ open: true, kind: 'package', id: p._id, label: p.title })}
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'bookings' && (
            <div className="stack-md">
              <h1 style={{ fontSize: '1.7rem' }}>All Bookings</h1>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Ref</th>
                      <th>Traveller</th>
                      <th>Package</th>
                      <th>Total</th>
                      <th>Payment</th>
                      <th>Status</th>
                      <th>Update</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((b) => (
                      <tr key={b._id}>
                        <td>
                          <Link to={`/bookings/${b._id}`} style={{ color: 'var(--color-teal)', fontWeight: 700 }}>
                            {b.bookingRef}
                          </Link>
                        </td>
                        <td>{b.userId?.name}</td>
                        <td>
                          <div>{b.packageId?.title}</div>
                          <div className="text-sm text-muted">{formatDate(b.startDate)}</div>
                        </td>
                        <td><strong>{formatCurrency(b.total)}</strong></td>
                        <td><StatusBadge status={b.paymentStatus} /></td>
                        <td><StatusBadge status={b.status} /></td>
                        <td>
                          <select
                            className="form-control"
                            style={{ padding: '6px 10px', fontSize: '0.84rem' }}
                            value={b.status}
                            onChange={(e) => handleBookingStatus(b._id, e.target.value)}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Completed">Completed</option>
                            <option value="Rejected">Rejected</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'reviews' && (
            <div className="stack-md">
              <h1 style={{ fontSize: '1.7rem' }}>Platform Reviews</h1>
              <div className="stack-md">
                {reviews.map((rev) => (
                  <div key={rev._id} className="card card-body flex-between flex-wrap">
                    <div style={{ maxWidth: 680 }}>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 6 }}>
                        <strong>{rev.userId?.name}</strong>
                        <span className="badge badge-teal">{rev.rating} / 5</span>
                        <span className="text-sm text-muted">{rev.packageId?.title}</span>
                      </div>
                      {rev.title && <h4>{rev.title}</h4>}
                      <p className="text-sm text-muted">{rev.comment}</p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setDeleteTarget({ open: true, kind: 'review', id: rev._id, label: 'this review' })}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Destination Modal */}
      {showDestModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card" style={{ maxWidth: 620 }}>
            <h2 style={{ fontSize: '1.45rem', marginBottom: 16 }}>
              {editingDestId ? 'Edit Destination' : 'Add New Destination'}
            </h2>
            <form onSubmit={handleSaveDestination} className="stack-md">
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Destination Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={destForm.name}
                    onChange={(e) => setDestForm((f) => ({ ...f, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Country</label>
                  <input
                    type="text"
                    className="form-control"
                    value={destForm.country}
                    onChange={(e) => setDestForm((f) => ({ ...f, country: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="grid-3">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-control"
                    value={destForm.category}
                    onChange={(e) => setDestForm((f) => ({ ...f, category: e.target.value }))}
                  >
                    {['Mountains', 'Beaches', 'Historical Places', 'Cities', 'Adventure', 'Nature'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Best Season</label>
                  <select
                    className="form-control"
                    value={destForm.bestSeason}
                    onChange={(e) => setDestForm((f) => ({ ...f, bestSeason: e.target.value }))}
                  >
                    {['Spring', 'Summer', 'Autumn', 'Winter', 'Year-round'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Avg Budget ($)</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={destForm.averageBudget}
                    onChange={(e) => setDestForm((f) => ({ ...f, averageBudget: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  rows="3"
                  className="form-control"
                  value={destForm.description}
                  onChange={(e) => setDestForm((f) => ({ ...f, description: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Image URL</label>
                <input
                  type="url"
                  className="form-control"
                  value={destForm.imageUrl}
                  onChange={(e) => setDestForm((f) => ({ ...f, imageUrl: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Top Attractions (comma separated)</label>
                <input
                  type="text"
                  className="form-control"
                  value={destForm.attractionsText}
                  onChange={(e) => setDestForm((f) => ({ ...f, attractionsText: e.target.value }))}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9rem' }}>
                <input
                  type="checkbox"
                  checked={destForm.featured}
                  onChange={(e) => setDestForm((f) => ({ ...f, featured: e.target.checked }))}
                />
                Feature on Home Page
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowDestModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingDest}>
                  {savingDest ? 'Saving...' : editingDestId ? 'Update Destination' : 'Create Destination'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={deleteTarget.open}
        title="Confirm Deletion"
        message={`Are you sure you want to remove "${deleteTarget.label}"?`}
        confirmText="Delete"
        loading={deleting}
        onConfirm={executeDelete}
        onCancel={() => setDeleteTarget({ open: false, kind: '', id: '', label: '' })}
      />
    </div>
  );
}
