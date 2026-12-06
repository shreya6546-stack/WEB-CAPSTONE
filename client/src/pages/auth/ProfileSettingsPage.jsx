import { useState } from 'react';
import { Save, KeyRound, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/voyageServices';

const TRAVEL_STYLES = ['Relaxed', 'Balanced', 'Active & Adventurous', 'Cultural Immersion'];

export default function ProfileSettingsPage() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
    companyName: user?.companyName || '',
    travelStyle: user?.preferences?.travelStyle || 'Balanced',
    savedTravellers: user?.preferences?.savedTravellers || [],
  });

  const [newCompanion, setNewCompanion] = useState({ name: '', age: '', relation: 'Companion' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile({
        name: profileForm.name,
        phone: profileForm.phone,
        bio: profileForm.bio,
        companyName: profileForm.companyName,
        preferences: {
          travelStyle: profileForm.travelStyle,
          savedTravellers: profileForm.savedTravellers,
        },
      });
      updateUser(res.user);
      showToast('Profile settings saved.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddCompanion = () => {
    if (!newCompanion.name.trim()) return;
    setProfileForm((prev) => ({
      ...prev,
      savedTravellers: [
        ...prev.savedTravellers,
        {
          name: newCompanion.name.trim(),
          age: newCompanion.age ? Number(newCompanion.age) : undefined,
          relation: newCompanion.relation || 'Companion',
        },
      ],
    }));
    setNewCompanion({ name: '', age: '', relation: 'Companion' });
  };

  const handleRemoveCompanion = (idx) => {
    setProfileForm((prev) => ({
      ...prev,
      savedTravellers: prev.savedTravellers.filter((_, i) => i !== idx),
    }));
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }

    setSavingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="container page-shell" style={{ maxWidth: 880 }}>
      <div style={{ marginBottom: 28 }}>
        <p className="section-eyebrow">Account Settings</p>
        <h1 className="section-title">Profile & Security</h1>
        <p className="section-subtitle">
          Manage your personal details, saved travel companions, and password.
        </p>
      </div>

      <div className="stack-lg">
        {/* Profile Form */}
        <form onSubmit={handleSaveProfile} className="card card-body stack-md">
          <div className="flex-between">
            <h2 style={{ fontSize: '1.35rem' }}>Personal Information</h2>
            <span className="badge badge-teal" style={{ textTransform: 'capitalize' }}>
              Role: {user?.role}
            </span>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="prof-name" className="form-label">Full Name</label>
              <input
                id="prof-name"
                type="text"
                className="form-control"
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="prof-email" className="form-label">Email Address</label>
              <input
                id="prof-email"
                type="email"
                className="form-control"
                value={user?.email || ''}
                disabled
                style={{ backgroundColor: 'var(--color-beige)' }}
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="prof-phone" className="form-label">Phone</label>
              <input
                id="prof-phone"
                type="tel"
                className="form-control"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>

            {user?.role === 'partner' ? (
              <div className="form-group">
                <label htmlFor="prof-company" className="form-label">Company / Agency Name</label>
                <input
                  id="prof-company"
                  type="text"
                  className="form-control"
                  value={profileForm.companyName}
                  onChange={(e) => setProfileForm((p) => ({ ...p, companyName: e.target.value }))}
                />
              </div>
            ) : (
              <div className="form-group">
                <label htmlFor="prof-style" className="form-label">Preferred Travel Pace</label>
                <select
                  id="prof-style"
                  className="form-control"
                  value={profileForm.travelStyle}
                  onChange={(e) => setProfileForm((p) => ({ ...p, travelStyle: e.target.value }))}
                >
                  {TRAVEL_STYLES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="prof-bio" className="form-label">Bio</label>
            <textarea
              id="prof-bio"
              rows="3"
              className="form-control"
              value={profileForm.bio}
              onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
              placeholder="Tell partners or fellow travellers a bit about your travel interests..."
            />
          </div>

          {user?.role === 'traveller' && (
            <div style={{ paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: 10 }}>Saved Travel Companions</h3>
              {profileForm.savedTravellers.length > 0 && (
                <div className="stack-sm" style={{ marginBottom: 12 }}>
                  {profileForm.savedTravellers.map((comp, idx) => (
                    <div
                      key={idx}
                      className="flex-between"
                      style={{
                        padding: '8px 12px',
                        backgroundColor: 'var(--color-beige)',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <span className="text-sm">
                        <strong>{comp.name}</strong> {comp.age ? `(${comp.age} yrs)` : ''} · {comp.relation}
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleRemoveCompanion(idx)}
                        aria-label="Remove companion"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  className="form-control"
                  style={{ flex: 2, minWidth: 160 }}
                  placeholder="Companion name"
                  value={newCompanion.name}
                  onChange={(e) => setNewCompanion((c) => ({ ...c, name: e.target.value }))}
                />
                <input
                  type="number"
                  className="form-control"
                  style={{ width: 90 }}
                  placeholder="Age"
                  value={newCompanion.age}
                  onChange={(e) => setNewCompanion((c) => ({ ...c, age: e.target.value }))}
                />
                <input
                  type="text"
                  className="form-control"
                  style={{ flex: 1, minWidth: 120 }}
                  placeholder="Relation"
                  value={newCompanion.relation}
                  onChange={(e) => setNewCompanion((c) => ({ ...c, relation: e.target.value }))}
                />
                <button type="button" className="btn btn-secondary" onClick={handleAddCompanion}>
                  <Plus size={15} /> Add
                </button>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              <Save size={16} /> {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        {/* Change Password */}
        <form onSubmit={handleChangePassword} className="card card-body stack-md">
          <h2 style={{ fontSize: '1.35rem' }}>Change Password</h2>
          <div className="grid-3">
            <div className="form-group">
              <label htmlFor="pwd-current" className="form-label">Current Password</label>
              <input
                id="pwd-current"
                type="password"
                className="form-control"
                value={passwordForm.currentPassword}
                onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="pwd-new" className="form-label">New Password</label>
              <input
                id="pwd-new"
                type="password"
                className="form-control"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="pwd-confirm" className="form-label">Confirm New Password</label>
              <input
                id="pwd-confirm"
                type="password"
                className="form-control"
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                required
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-secondary" disabled={savingPassword}>
              <KeyRound size={16} /> {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
