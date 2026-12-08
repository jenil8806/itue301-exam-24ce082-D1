import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

function LoginPage() {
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

  // Redirect already authenticated users based on role
  useEffect(() => {
    if (token) {
      if (role === 'doctor') navigate('/doctor', { replace: true });
      else if (role === 'admin') navigate('/admin', { replace: true });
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
        setError('Please enter your full name.');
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
        await apiRequest('/api/v1/auth/register', {
          method: 'POST',
          body: {
            name: name.trim(),
            email: email.trim(),
            password,
            phone: phone.trim(),
          },
        });
        setSuccessMsg('Registration successful! Please sign in with your credentials.');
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

        login({
          user: data.user,
          token: data.token,
          role: data.role,
        });

        if (data.role === 'doctor') navigate('/doctor', { replace: true });
        else if (data.role === 'admin') navigate('/admin', { replace: true });
        else navigate('/book', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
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
        <aside className="auth-aside">
          <div>
            <span className="auth-aside-badge">Multi-Speciality Clinic</span>
            <h2>Skip the queue. Book your clinic slot online.</h2>
            <p>
              MediSlot connects patients and doctors with conflict-free scheduling,
              instant booking confirmation, and live visit tracking.
            </p>
          </div>

          <ul className="auth-features">
            <li>
              <span className="feature-check">✓</span>
              Zero double-booking across morning clinic slots
            </li>
            <li>
              <span className="feature-check">✓</span>
              20% reduced consultation fee on Video Visits
            </li>
            <li>
              <span className="feature-check">✓</span>
              Real-time appointment status &amp; easy cancellation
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
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${isRegisterMode ? 'active' : ''}`}
              onClick={() => switchMode(true)}
            >
              Patient Register
            </button>
          </div>

          <div className="page-header">
            <h1>{isRegisterMode ? 'Create Patient Account' : 'Welcome Back'}</h1>
            <p>
              {isRegisterMode
                ? 'Register to start booking clinic or video appointments.'
                : 'Sign in to book your next clinic visit.'}
            </p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {successMsg && <div className="alert alert-success">{successMsg}</div>}

          <form onSubmit={handleSubmit} noValidate>
            {isRegisterMode && (
              <>
                <div className="form-group">
                  <label htmlFor="name">Full Name</label>
                  <input
                    id="name"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Jenil Patel"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="phone">Phone Number (10 digits)</label>
                  <input
                    id="phone"
                    type="tel"
                    className="form-control"
                    placeholder="e.g. 9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                className="form-control"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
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
                ? 'Create Patient Account'
                : 'Sign In'}
            </button>
          </form>

          {!isRegisterMode && (
            <div className="demo-hint">
              <div>
                <strong>Demo Patient:</strong> patient@medislot.com / Patient@123
              </div>
              <div>
                <strong>Demo Doctor:</strong> doctor@medislot.com / Doctor@123
              </div>
              <div>
                <strong>Demo Admin:</strong> admin@medislot.com / Admin@123
              </div>
            </div>
          )}

          <div className="portal-links">
            <Link to="/doctor-login">Doctor Login / Register</Link> ·{' '}
            <Link to="/admin-login">Admin Login / Register</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
