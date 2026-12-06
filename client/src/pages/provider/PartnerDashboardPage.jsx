import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package as PackageIcon,
  Ticket,
  Plus,
  Pencil,
  Trash2,
  Check,
  X as XIcon,
  User,
  CheckCircle2,
  Clock,
  DollarSign,
} from 'lucide-react';
import {
  bookingService,
  dashboardService,
  destinationService,
  packageService,
} from '../../services/voyageServices';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import { LoadingState, EmptyState } from '../../components/StateViews';
import { formatCurrency, formatDate } from '../../utils/formatters';

const emptyPkgForm = {
  title: '',
  destinationId: '',
  type: 'Tour Package',
  description: '',
  durationDays: 4,
  price: 1200,
  capacity: 10,
  inclusionsText: 'Boutique accommodation, Guided local tour, Airport transfers',
  exclusionsText: 'International flights, Travel insurance',
  imageUrl: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80',
};

export default function PartnerDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [packages, setPackages] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showPkgModal, setShowPkgModal] = useState(false);
  const [editingPkgId, setEditingPkgId] = useState(null);
  const [pkgForm, setPkgForm] = useState(emptyPkgForm);
  const [savingPkg, setSavingPkg] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadPartnerData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, pkgRes, bookRes, destRes] = await Promise.all([
        dashboardService.getPartnerStats(),
        packageService.listMine(),
        bookingService.list(),
        destinationService.list({ limit: 50, sort: 'name-asc' }),
      ]);
      setStats(statsRes.data);
      setPackages(pkgRes.data || []);
      setBookings(bookRes.data || []);
      setDestinations(destRes.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadPartnerData();
  }, [loadPartnerData]);

  const openCreatePackage = () => {
    setEditingPkgId(null);
    setPkgForm({
      ...emptyPkgForm,
      destinationId: destinations[0]?._id || '',
    });
    setShowPkgModal(true);
  };

  const openEditPackage = (pkg) => {
    setEditingPkgId(pkg._id);
    setPkgForm({
      title: pkg.title,
      destinationId: pkg.destinationId?._id || pkg.destinationId,
      type: pkg.type,
      description: pkg.description,
      durationDays: pkg.durationDays,
      price: pkg.price,
      capacity: pkg.capacity,
      inclusionsText: (pkg.inclusions || []).join(', '),
      exclusionsText: (pkg.exclusions || []).join(', '),
      imageUrl: pkg.images?.[0] || emptyPkgForm.imageUrl,
    });
    setShowPkgModal(true);
  };

  const handleSavePackage = async (e) => {
    e.preventDefault();
    setSavingPkg(true);
    try {
      const payload = {
        title: pkgForm.title.trim(),
        destinationId: pkgForm.destinationId,
        type: pkgForm.type,
        description: pkgForm.description.trim(),
        durationDays: Number(pkgForm.durationDays),
        price: Number(pkgForm.price),
        capacity: Number(pkgForm.capacity),
        inclusions: pkgForm.inclusionsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        exclusions: pkgForm.exclusionsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        images: pkgForm.imageUrl.trim() ? [pkgForm.imageUrl.trim()] : [],
      };

      if (editingPkgId) {
        await packageService.update(editingPkgId, payload);
        showToast('Package updated successfully.', 'success');
      } else {
        await packageService.create(payload);
        showToast('New package published!', 'success');
      }
      setShowPkgModal(false);
      loadPartnerData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPkg(false);
    }
  };

  const handleDeletePackage = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await packageService.remove(deleteTarget._id);
      showToast('Package deleted.', 'success');
      setDeleteTarget(null);
      loadPartnerData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleBookingStatus = async (bookingId, status) => {
    try {
      const noteMap = {
        Confirmed: `Confirmed by ${user?.companyName || user?.name}.`,
        Rejected: `Declined by ${user?.companyName || user?.name}.`,
        Completed: 'Trip completed. Thank you for travelling with us!',
      };
      await bookingService.updateStatus(bookingId, {
        status,
        statusNote: noteMap[status] || '',
      });
      showToast(`Booking marked ${status}.`, 'success');
      loadPartnerData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="container page-shell">
        <LoadingState message="Loading Travel Partner Studio..." />
      </div>
    );
  }

  return (
    <div className="container page-shell">
      <div className="dashboard-layout">
        {/* Sidebar */}
        <aside className="dashboard-sidebar">
          <div style={{ paddingBottom: 14, borderBottom: '1px solid var(--color-border)' }}>
            <div className="text-sm text-muted">Travel Partner Studio</div>
            <h2 style={{ fontSize: '1.25rem', marginTop: 2 }}>{user?.companyName || user?.name}</h2>
            <div className="text-sm text-muted">{user?.email}</div>
          </div>

          <nav className="sidebar-nav">
            <button type="button" className={`sidebar-tab ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
              <LayoutDashboard size={17} /> Overview
            </button>
            <button type="button" className={`sidebar-tab ${tab === 'packages' ? 'active' : ''}`} onClick={() => setTab('packages')}>
              <PackageIcon size={17} /> My Packages ({packages.length})
            </button>
            <button type="button" className={`sidebar-tab ${tab === 'bookings' ? 'active' : ''}`} onClick={() => setTab('bookings')}>
              <Ticket size={17} /> Booking Requests ({bookings.length})
            </button>
            <Link to="/profile" className="sidebar-tab">
              <User size={17} /> Partner Profile
            </Link>
          </nav>
        </aside>

        {/* Main Panel */}
        <div className="stack-lg">
          {tab === 'overview' && (
            <>
              <div className="flex-between flex-wrap">
                <div>
                  <p className="section-eyebrow">Partner Overview</p>
                  <h1 style={{ fontSize: '1.9rem' }}>Operations & Booking Requests</h1>
                </div>
                <button type="button" className="btn btn-primary" onClick={openCreatePackage}>
                  <Plus size={16} /> Add New Package
                </button>
              </div>

              <div className="grid-4">
                <div className="stat-card">
                  <div>
                    <div className="stat-value">{stats?.totalPackages ?? 0}</div>
                    <div className="stat-label">Total Packages</div>
                  </div>
                  <div className="stat-icon"><PackageIcon size={20} /></div>
                </div>
                <div className="stat-card">
                  <div>
                    <div className="stat-value">{stats?.pendingBookings ?? 0}</div>
                    <div className="stat-label">Pending Requests</div>
                  </div>
                  <div className="stat-icon"><Clock size={20} /></div>
                </div>
                <div className="stat-card">
                  <div>
                    <div className="stat-value">{stats?.confirmedBookings ?? 0}</div>
                    <div className="stat-label">Confirmed Bookings</div>
                  </div>
                  <div className="stat-icon"><CheckCircle2 size={20} /></div>
                </div>
                <div className="stat-card">
                  <div>
                    <div className="stat-value">{formatCurrency(stats?.totalSimulatedRevenue)}</div>
                    <div className="stat-label">Confirmed Revenue</div>
                  </div>
                  <div className="stat-icon"><DollarSign size={20} /></div>
                </div>
              </div>

              <div className="card card-body">
                <div className="flex-between" style={{ marginBottom: 14 }}>
                  <h2 style={{ fontSize: '1.3rem' }}>Pending Booking Requests</h2>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('bookings')}>
                    Manage All Bookings
                  </button>
                </div>
                {bookings.filter((b) => b.status === 'Pending' && b.travellers > 1).length === 0 ? (
                  <p className="text-sm text-muted">No pending booking requests right now.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Ref</th>
                          <th>Traveller</th>
                          <th>Package</th>
                          <th>Payment</th>
                          <th>Total</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings
                          .filter((b) => b.status === 'Pending' && b.travellers > 1)
                          .map((b) => (
                            <tr key={b._id}>
                              <td><strong>{b.bookingRef}</strong></td>
                              <td>
                                <div>{b.userId?.name}</div>
                                <div className="text-sm text-muted">{b.travellers} travellers</div>
                              </td>
                              <td>{b.packageId?.title}</td>
                              <td><StatusBadge status={b.paymentStatus} /></td>
                              <td><strong>{formatCurrency(b.total)}</strong></td>
                              <td>
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <button
                                    type="button"
                                    className="btn btn-teal btn-sm"
                                    disabled={b.paymentStatus !== 'Successful'}
                                    onClick={() => handleBookingStatus(b._id, 'Confirmed')}
                                    title={b.paymentStatus !== 'Successful' ? 'Requires successful payment' : 'Confirm'}
                                  >
                                    <Check size={14} /> Confirm
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    onClick={() => handleBookingStatus(b._id, 'Rejected')}
                                  >
                                    <XIcon size={14} /> Reject
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'packages' && (
            <div className="stack-md">
              <div className="flex-between flex-wrap">
                <h1 style={{ fontSize: '1.7rem' }}>Package Management</h1>
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreatePackage}>
                  <Plus size={15} /> Create Package
                </button>
              </div>

              {packages.length === 0 ? (
                <EmptyState
                  icon={PackageIcon}
                  title="No packages published yet"
                  description="Create your first tour package, hotel stay, or guided activity."
                  action={
                    <button type="button" className="btn btn-teal btn-sm" onClick={openCreatePackage}>
                      Create First Package
                    </button>
                  }
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Package Title</th>
                        <th>Destination</th>
                        <th>Price</th>
                        <th>Capacity</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {packages.map((pkg) => (
                        <tr key={pkg._id}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{pkg.title}</div>
                            <div className="text-sm text-muted">
                              {pkg.type} · {pkg.durationDays} days
                            </div>
                          </td>
                          <td>{pkg.destinationId?.name}, {pkg.destinationId?.country}</td>
                          <td><strong>{formatCurrency(pkg.price)}</strong></td>
                          <td>{pkg.capacity} spots</td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditPackage(pkg)}>
                                <Pencil size={14} /> Edit
                              </button>
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(pkg)}>
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'bookings' && (
            <div className="stack-md">
              <h1 style={{ fontSize: '1.7rem' }}>Booking Management</h1>
              {bookings.length === 0 ? (
                <EmptyState
                  icon={Ticket}
                  title="No bookings received yet"
                  description="Traveller booking requests for your packages will appear here."
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Ref</th>
                        <th>Traveller</th>
                        <th>Package & Dates</th>
                        <th>Total</th>
                        <th>Payment</th>
                        <th>Status</th>
                        <th>Actions</th>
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
                          <td>
                            <div style={{ fontWeight: 600 }}>{b.userId?.name}</div>
                            <div className="text-sm text-muted">{b.userId?.email}</div>
                            <div className="text-sm text-muted">{b.travellers} guests</div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{b.packageId?.title}</div>
                            <div className="text-sm text-muted">{formatDate(b.startDate)} – {formatDate(b.endDate)}</div>
                          </td>
                          <td><strong>{formatCurrency(b.total)}</strong></td>
                          <td><StatusBadge status={b.paymentStatus} /></td>
                          <td><StatusBadge status={b.status} /></td>
                          <td>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {b.status === 'Pending' && b.travellers > 1 && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-teal btn-sm"
                                    disabled={b.paymentStatus !== 'Successful'}
                                    onClick={() => handleBookingStatus(b._id, 'Confirmed')}
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    onClick={() => handleBookingStatus(b._id, 'Rejected')}
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              {b.status === 'Confirmed' && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleBookingStatus(b._id, 'Completed')}
                                >
                                  Mark Completed
                                </button>
                              )}
                              <Link to={`/bookings/${b._id}`} className="btn btn-secondary btn-sm">
                                View
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Package Modal */}
      {showPkgModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card" style={{ maxWidth: 640 }}>
            <h2 style={{ fontSize: '1.45rem', marginBottom: 16 }}>
              {editingPkgId ? 'Edit Travel Package' : 'Create New Travel Package'}
            </h2>
            <form onSubmit={handleSavePackage} className="stack-md">
              <div className="form-group">
                <label className="form-label">Package Title</label>
                <input
                  type="text"
                  className="form-control"
                  value={pkgForm.title}
                  onChange={(e) => setPkgForm((f) => ({ ...f, title: e.target.value }))}
                  required
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Destination</label>
                  <select
                    className="form-control"
                    value={pkgForm.destinationId}
                    onChange={(e) => setPkgForm((f) => ({ ...f, destinationId: e.target.value }))}
                    required
                  >
                    {destinations.map((d) => (
                      <option key={d._id} value={d._id}>{d.name}, {d.country}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select
                    className="form-control"
                    value={pkgForm.type}
                    onChange={(e) => setPkgForm((f) => ({ ...f, type: e.target.value }))}
                  >
                    <option value="Tour Package">Tour Package</option>
                    <option value="Hotel Stay">Hotel Stay</option>
                    <option value="Activity">Activity</option>
                    <option value="Expedition">Expedition</option>
                  </select>
                </div>
              </div>

              <div className="grid-3" style={{ gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Duration (Days)</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    value={pkgForm.durationDays}
                    onChange={(e) => setPkgForm((f) => ({ ...f, durationDays: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Price ($)</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    value={pkgForm.price}
                    onChange={(e) => setPkgForm((f) => ({ ...f, price: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    value={pkgForm.capacity}
                    onChange={(e) => setPkgForm((f) => ({ ...f, capacity: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  rows="3"
                  className="form-control"
                  value={pkgForm.description}
                  onChange={(e) => setPkgForm((f) => ({ ...f, description: e.target.value }))}
                  required
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Inclusions (comma separated)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={pkgForm.inclusionsText}
                    onChange={(e) => setPkgForm((f) => ({ ...f, inclusionsText: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Exclusions (comma separated)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={pkgForm.exclusionsText}
                    onChange={(e) => setPkgForm((f) => ({ ...f, exclusionsText: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Cover Image URL</label>
                <input
                  type="url"
                  className="form-control"
                  value={pkgForm.imageUrl}
                  onChange={(e) => setPkgForm((f) => ({ ...f, imageUrl: e.target.value }))}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowPkgModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingPkg}>
                  {savingPkg ? 'Saving...' : editingPkgId ? 'Update Package' : 'Publish Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Package?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmText="Delete Package"
        loading={deleting}
        onConfirm={handleDeletePackage}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
