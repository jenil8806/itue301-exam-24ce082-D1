import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

function DoctorLoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [consultationFee, setConsultationFee] = useState('500');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
        setError('Please enter doctor full name.');
        return;
      }
      if (!/^\d{10}$/.test(phone.trim())) {
        setError('Please enter a valid 10-digit phone number.');
        return;
      }
      if (!specialization.trim()) {
        setError('Please enter medical specialization.');
        return;
      }
      const feeNum = Number(consultationFee);
      if (Number.isNaN(feeNum) || feeNum < 100 || feeNum > 5000) {
        setError('Consultation fee must be between ₹100 and ₹5000.');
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
        await apiRequest('/api/v1/auth/register-doctor', {
          method: 'POST',
          body: {
            name: name.trim(),
            email: email.trim(),
            password,
            phone: phone.trim(),
            specialization: specialization.trim(),
            consultationFee: Number(consultationFee),
          },
        });
        setSuccessMsg('Doctor account and clinic profile created! Please sign in.');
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

        if (data.role !== 'doctor') {
          setError('This portal is for Doctor accounts. Please use Patient or Admin Login.');
          return;
        }

        login({
          user: data.user,
          token: data.token,
          role: data.role,
        });

        navigate('/doctor', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Doctor authentication failed.');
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
          style={{ background: 'linear-gradient(155deg, #0f766e 0%, #0d9488 55%, #1d4ed8 100%)' }}
        >
          <div>
            <span className="auth-aside-badge">Doctor Portal</span>
            <h2>Manage your clinic queue and availability.</h2>
            <p>
              Sign in or register as a MediSlot specialist to toggle your availability
              and move patients smoothly through consultation stages.
            </p>
          </div>

          <ul className="auth-features">
            <li>
              <span className="feature-check">✓</span>
              Instant availability toggle with cache invalidation
            </li>
            <li>
              <span className="feature-check">✓</span>
              Forward-only status workflow (booked → completed)
            </li>
            <li>
              <span className="feature-check">✓</span>
              Lazy-loaded Doctor Workspace for fast startup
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
              Doctor Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${isRegisterMode ? 'active' : ''}`}
              onClick={() => switchMode(true)}
            >
              Doctor Register
            </button>
          </div>

          <div className="page-header">
            <h1>{isRegisterMode ? 'Register as Doctor' : 'Doctor Sign In'}</h1>
            <p>
              {isRegisterMode
                ? 'Creates both your doctor login and clinic consultation profile.'
                : 'Access your lazy-loaded Doctor Panel.'}
            </p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {successMsg && <div className="alert alert-success">{successMsg}</div>}

          <form onSubmit={handleSubmit} noValidate>
            {isRegisterMode && (
              <>
                <div className="form-group">
                  <label htmlFor="docName">Doctor Name</label>
                  <input
                    id="docName"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Dr. Kavya Shah"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="docPhone">Phone (10 digits)</label>
                    <input
                      id="docPhone"
                      type="tel"
                      className="form-control"
                      placeholder="9876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="docFee">Fee (₹100–5000)</label>
                    <input
                      id="docFee"
                      type="number"
                      min="100"
                      max="5000"
                      className="form-control"
                      value={consultationFee}
                      onChange={(e) => setConsultationFee(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="docSpec">Specialization</label>
                  <input
                    id="docSpec"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Pediatrics, Neurology"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    required
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label htmlFor="docEmail">Doctor Email</label>
              <input
                id="docEmail"
                type="email"
                className="form-control"
                placeholder="doctor@medislot.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="docPassword">Password</label>
              <input
                id="docPassword"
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
                ? 'Register Doctor Account'
                : 'Sign In to Doctor Panel'}
            </button>
          </form>

          {!isRegisterMode && (
            <div className="demo-hint">
              <strong>Demo Doctor:</strong> doctor@medislot.com / Doctor@123
            </div>
          )}

          <div className="portal-links">
            <Link to="/">Patient Login</Link> · <Link to="/admin-login">Admin Portal</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DoctorLoginPage;
