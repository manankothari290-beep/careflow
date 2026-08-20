import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Menu, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getNavLinks = () => {
    if (!user) return [];
    switch (user.role) {
      case 'PATIENT':
        return [
          { to: '/doctors', label: 'Find Doctors' },
          { to: '/appointments', label: 'Appointments' },
          { to: '/medications', label: 'Medications' },
        ];
      case 'DOCTOR':
        return [
          { to: '/doctor/dashboard', label: 'Dashboard' },
          { to: '/appointments', label: 'Appointments' },
        ];
      case 'ADMIN':
        return [
          { to: '/admin', label: 'Dashboard' },
          { to: '/admin/doctors', label: 'Doctors' },
          { to: '/admin/appointments', label: 'Appointments' },
        ];
      default:
        return [];
    }
  };

  const links = getNavLinks();

  return (
    <nav className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <div className="navbar__inner container">
        <Link to={user ? (user.role === 'ADMIN' ? '/admin' : user.role === 'DOCTOR' ? '/doctor/dashboard' : '/dashboard') : '/'} className="navbar__logo">
          CareFlow
        </Link>

        <div className={`navbar__links ${menuOpen ? 'navbar__links--open' : ''}`}>
          {links.map(link => (
            <Link
              key={link.to}
              to={link.to}
              className={`navbar__link ${location.pathname === link.to ? 'navbar__link--active' : ''}`}
            >
              {link.label}
            </Link>
          ))}

          {user ? (
            <div className="navbar__user">
              <span className="navbar__name">{user.name.split(' ')[0]}</span>
              <button onClick={handleLogout} className="navbar__link navbar__logout">
                Sign Out
              </button>
            </div>
          ) : (
            <div className="navbar__auth">
              <Link to="/login" className="navbar__link">Sign In</Link>
              <Link to="/register" className="navbar__cta">Get Started</Link>
            </div>
          )}
        </div>

        <button
          className="navbar__toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </nav>
  );
}
