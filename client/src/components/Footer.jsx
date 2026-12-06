import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand-logo" style={{ color: '#ffffff', marginBottom: 12 }}>
              <span className="brand-mark" style={{ backgroundColor: 'var(--color-teal)' }}>
                <Compass size={19} />
              </span>
              <span>Tripora</span>
            </Link>
            <p style={{ fontSize: '0.9rem', color: '#b7c5d2', maxWidth: 320, lineHeight: 1.65 }}>
              Thoughtfully crafted travel planning, day-wise itinerary curation, and trusted partner bookings in one calm workspace.
            </p>
          </div>

          <div>
            <h4>Explore</h4>
            <ul className="footer-links">
              <li><Link to="/destinations">Destinations</Link></li>
              <li><Link to="/destinations?category=Mountains">Mountain Retreats</Link></li>
              <li><Link to="/destinations?category=Beaches">Coastal Escapes</Link></li>
              <li><Link to="/destinations?category=Historical+Places">Heritage Cities</Link></li>
            </ul>
          </div>

          <div>
            <h4>Plan & Book</h4>
            <ul className="footer-links">
              <li><Link to="/packages">Browse Packages</Link></li>
              <li><Link to="/planner">Trip Planner</Link></li>
              <li><Link to="/dashboard">My Bookings</Link></li>
              <li><Link to="/register">Become a Partner</Link></li>
            </ul>
          </div>

          <div>
            <h4>Account</h4>
            <ul className="footer-links">
              <li><Link to="/login">Sign In</Link></li>
              <li><Link to="/register">Create Account</Link></li>
              <li><Link to="/profile">Profile Settings</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Tripora Travel Platform. Academic Capstone Project (Project 7).</span>
          <span>Mock payment sandbox enabled — no real payment details are collected.</span>
        </div>
      </div>
    </footer>
  );
}
