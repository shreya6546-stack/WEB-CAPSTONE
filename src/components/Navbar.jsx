import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Compass, Menu, X, User, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathByRole } from '../utils/formatters';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const dashboardPath = getDashboardPathByRole(user?.role);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand-logo" onClick={() => setMobileOpen(false)}>
          <span className="brand-mark">
            <Compass size={19} />
          </span>
          <span>Tripora</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/destinations" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Discover
          </NavLink>
          <NavLink to="/packages" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Packages
          </NavLink>
          <NavLink to="/planner" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            My Trips
          </NavLink>
          {isAuthenticated && (
            <NavLink to={dashboardPath} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              {user.role === 'admin'
                ? 'Admin Console'
                : user.role === 'partner'
                ? 'Partner Studio'
                : 'Dashboard'}
            </NavLink>
          )}
        </nav>

        <div className="nav-actions nav-actions-desktop">
          {isAuthenticated ? (
            <>
              <Link to="/profile" className="btn btn-secondary btn-sm">
                <User size={15} /> {user.name.split(' ')[0]}
              </Link>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                <LogOut size={15} /> Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Sign Up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="mobile-drawer">
          <NavLink to="/destinations" className="nav-link" onClick={() => setMobileOpen(false)}>
            Discover Destinations
          </NavLink>
          <NavLink to="/packages" className="nav-link" onClick={() => setMobileOpen(false)}>
            Packages & Services
          </NavLink>
          <NavLink to="/planner" className="nav-link" onClick={() => setMobileOpen(false)}>
            My Trips & Itinerary
          </NavLink>
          {isAuthenticated ? (
            <>
              <NavLink to={dashboardPath} className="nav-link" onClick={() => setMobileOpen(false)}>
                <LayoutDashboard size={15} style={{ display: 'inline', marginRight: 6 }} />
                {user.role === 'admin' ? 'Admin Console' : user.role === 'partner' ? 'Partner Studio' : 'Traveller Dashboard'}
              </NavLink>
              <NavLink to="/profile" className="nav-link" onClick={() => setMobileOpen(false)}>
                Profile Settings
              </NavLink>
              <button type="button" className="btn btn-danger btn-sm" onClick={handleLogout} style={{ marginTop: 6 }}>
                Log out
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
              <Link to="/login" className="btn btn-secondary btn-sm" onClick={() => setMobileOpen(false)} style={{ flex: 1 }}>
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm" onClick={() => setMobileOpen(false)} style={{ flex: 1 }}>
                Sign Up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
