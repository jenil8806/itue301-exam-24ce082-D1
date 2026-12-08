import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  const homeRoute = !token
    ? '/'
    : role === 'doctor'
    ? '/doctor'
    : role === 'admin'
    ? '/admin'
    : '/book';

  return (
    <nav className="navbar">
      <Link to={homeRoute} className="navbar-brand">
        <span className="brand-badge">M+</span>
        <span>
          MediSlot
          <span className="brand-sub">Clinic Booking</span>
        </span>
      </Link>

      <div className="navbar-links">
        {!token && (
          <>
            <Link to="/" className={isActive('/')}>
              Patient Login
            </Link>
            <Link to="/doctor-login" className={isActive('/doctor-login')}>
              Doctor Portal
            </Link>
            <Link to="/admin-login" className={isActive('/admin-login')}>
              Admin Portal
            </Link>
          </>
        )}

        {token && role === 'patient' && (
          <>
            <Link to="/book" className={isActive('/book')}>
              Book Appointment
            </Link>
            <Link to="/my-appointments" className={isActive('/my-appointments')}>
              My Appointments
            </Link>
          </>
        )}

        {token && role === 'doctor' && (
          <Link to="/doctor" className={isActive('/doctor')}>
            Doctor Panel
          </Link>
        )}

        {token && role === 'admin' && (
          <Link to="/admin" className={isActive('/admin')}>
            Admin Panel
          </Link>
        )}

        {token && (
          <>
            <span className="nav-divider" />
            <span className="nav-user">
              <span className="role-dot" />
              {user?.name || 'User'} · {role}
            </span>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}

export default NavBar;
