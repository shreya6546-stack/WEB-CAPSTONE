import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Compass } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getDashboardPathByRole } from '../../utils/formatters';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'traveller',
    companyName: '',
    phone: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.role === 'partner' && !form.companyName.trim()) {
      setError('Please enter your travel agency or hospitality brand name.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        companyName: form.companyName.trim(),
        phone: form.phone.trim(),
      });
      showToast('Account created! Welcome to Tripora.', 'success');
      navigate(getDashboardPathByRole(user.role), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container page-shell" style={{ maxWidth: 520 }}>
      <div className="card card-body" style={{ padding: 32 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div className="brand-mark" style={{ margin: '0 auto 12px', width: 42, height: 42 }}>
            <Compass size={22} />
          </div>
          <h1 style={{ fontSize: '1.9rem', marginBottom: 6 }}>Create Your Tripora Account</h1>
          <p className="text-muted text-sm">
            Join as a Traveller to plan trips and book packages, or as a Travel Partner to host experiences.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              backgroundColor: 'var(--color-danger-bg)',
              color: 'var(--color-danger)',
              padding: '10px 14px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.88rem',
              marginBottom: 18,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="stack-md">
          {/* Role Selector */}
          <div className="form-group">
            <span className="form-label">Account Role</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                onClick={() => handleChange('role', 'traveller')}
                className={`btn ${form.role === 'traveller' ? 'btn-primary' : 'btn-secondary'}`}
              >
                Traveller
              </button>
              <button
                type="button"
                onClick={() => handleChange('role', 'partner')}
                className={`btn ${form.role === 'partner' ? 'btn-primary' : 'btn-secondary'}`}
              >
                Travel Partner
              </button>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="reg-name" className="form-label">Full Name</label>
            <input
              id="reg-name"
              type="text"
              className="form-control"
              placeholder="e.g. Priya Sharma"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-email" className="form-label">Email Address</label>
            <input
              id="reg-email"
              type="email"
              className="form-control"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              required
            />
          </div>

          {form.role === 'partner' && (
            <div className="form-group">
              <label htmlFor="reg-company" className="form-label">Agency / Brand Name</label>
              <input
                id="reg-company"
                type="text"
                className="form-control"
                placeholder="e.g. Horizon Coastal Tours"
                value={form.companyName}
                onChange={(e) => handleChange('companyName', e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="reg-phone" className="form-label">Phone Number (Optional)</label>
            <input
              id="reg-phone"
              type="tel"
              className="form-control"
              placeholder="+1 555 019 2834"
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
            />
          </div>

          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label htmlFor="reg-pass" className="form-label">Password</label>
              <input
                id="reg-pass"
                type="password"
                className="form-control"
                placeholder="Min 6 characters"
                value={form.password}
                onChange={(e) => handleChange('password', e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-confirm" className="form-label">Confirm Password</label>
              <input
                id="reg-confirm"
                type="password"
                className="form-control"
                placeholder="Repeat password"
                value={form.confirmPassword}
                onChange={(e) => handleChange('confirmPassword', e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-teal btn-lg" disabled={submitting} style={{ width: '100%' }}>
            <UserPlus size={17} /> {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-sm text-muted" style={{ textAlign: 'center', marginTop: 22 }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--color-teal)', fontWeight: 600 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
