import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

function AdminLoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (token) {
      if (role === 'admin') navigate('/admin', { replace: true });
      else if (role === 'doctor') navigate('/doctor', { replace: true });
      else navigate('/book', { replace: true });
    }
  }, [token, role, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    if (isRegisterMode) {
      if (!name.trim()) {
        setError('Please enter admin full name.');
        return;
      }
      if (!/^\d{10}$/.test(phone.trim())) {
        setError('Please enter a valid 10-digit phone number.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isRegisterMode) {
        await apiRequest('/api/v1/auth/register-admin', {
          method: 'POST',
          body: {
            name: name.trim(),
            email: email.trim(),
            password,
            phone: phone.trim(),
          },
        });
        setSuccessMsg('Admin account created! Please sign in.');
        setIsRegisterMode(false);
        setPassword('');
      } else {
        const data = await apiRequest('/api/v1/auth/login', {
          method: 'POST',
          body: {
            email: email.trim(),
            password,
          },
        });

        if (data.role !== 'admin') {
          setError('This portal is for Admin accounts. Please use Patient or Doctor Login.');
          return;
        }

        login({
          user: data.user,
          token: data.token,
          role: data.role,
        });

        navigate('/admin', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Admin authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (register) => {
    setIsRegisterMode(register);
    setError('');
    setSuccessMsg('');
  };

  return (
    <div className="container">
      <div className="auth-shell">
        <aside
          className="auth-aside"
          style={{ background: 'linear-gradient(155deg, #0f172a 0%, #1e293b 55%, #1d4ed8 100%)' }}
        >
          <div>
            <span className="auth-aside-badge">Admin Portal</span>
            <h2>Clinic operations &amp; directory oversight.</h2>
            <p>
              Sign in or register as a MediSlot Administrator to oversee users,
              add new specialists, toggle availability, and inspect clinic bookings.
            </p>
          </div>

          <ul className="auth-features">
            <li>
              <span className="feature-check">✓</span>
              Live overview of patients, doctors, and appointments
            </li>
            <li>
              <span className="feature-check">✓</span>
              Add specialists &amp; manage clinic availability
            </li>
            <li>
              <span className="feature-check">✓</span>
              Role-guarded endpoints with JWT verification
            </li>
          </ul>
        </aside>

        <div className="auth-form-pane">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              className={`auth-tab ${!isRegisterMode ? 'active' : ''}`}
              onClick={() => switchMode(false)}
            >
              Admin Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${isRegisterMode ? 'active' : ''}`}
              onClick={() => switchMode(true)}
            >
              Admin Register
            </button>
          </div>

          <div className="page-header">
            <h1>{isRegisterMode ? 'Register Admin' : 'Admin Sign In'}</h1>
            <p>
              {isRegisterMode
                ? 'Create an administrator account for clinic management.'
                : 'Sign in to access the MediSlot Admin Dashboard.'}
            </p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {successMsg && <div className="alert alert-success">{successMsg}</div>}

          <form onSubmit={handleSubmit} noValidate>
            {isRegisterMode && (
              <>
                <div className="form-group">
                  <label htmlFor="adminName">Full Name</label>
                  <input
                    id="adminName"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Clinic Director"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="adminPhone">Phone Number (10 digits)</label>
                  <input
                    id="adminPhone"
                    type="tel"
                    className="form-control"
                    placeholder="9998887776"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label htmlFor="adminEmail">Admin Email</label>
              <input
                id="adminEmail"
                type="email"
                className="form-control"
                placeholder="admin@medislot.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="adminPassword">Password</label>
              <input
                id="adminPassword"
                type="password"
                className="form-control"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              {submitting
                ? 'Please wait…'
                : isRegisterMode
                ? 'Create Admin Account'
                : 'Sign In to Admin Panel'}
            </button>
          </form>

          {!isRegisterMode && (
            <div className="demo-hint">
              <strong>Demo Admin:</strong> admin@medislot.com / Admin@123
            </div>
          )}

          <div className="portal-links">
            <Link to="/">Patient Login</Link> · <Link to="/doctor-login">Doctor Portal</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminLoginPage;
