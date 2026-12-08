import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

function AdminPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Add Doctor form state
  const [docName, setDocName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [consultationFee, setConsultationFee] = useState('500');
  const [addingDoctor, setAddingDoctor] = useState(false);
  const [actionMsg, setActionMsg] = useState('');

  useEffect(() => {
    let isMounted = true;
    const fetchDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest('/api/v1/admin/dashboard', { token });
        if (isMounted) {
          setUsers(data.users || []);
          setDoctors(data.doctors || []);
          setAppointments(data.appointments || []);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (isMounted) {
          setError(err.message || 'Failed to load admin dashboard.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDashboard();
    return () => {
      isMounted = false;
    };
  }, [token, logout, navigate]);

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    setActionMsg('');
    setError('');
    setAddingDoctor(true);
    try {
      const data = await apiRequest('/api/v1/admin/doctors', {
        method: 'POST',
        token,
        body: {
          name: docName.trim(),
          specialization: specialization.trim(),
          consultationFee: Number(consultationFee),
        },
      });
      setDoctors((prev) => [...prev, data.doctor]);
      setDocName('');
      setSpecialization('');
      setConsultationFee('500');
      setActionMsg(`Added ${data.doctor.name} to clinic directory.`);
    } catch (err) {
      setError(err.message || 'Could not add doctor.');
    } finally {
      setAddingDoctor(false);
    }
  };

  const handleToggleAvailability = async (doctorId) => {
    setError('');
    try {
      const data = await apiRequest(`/api/v1/admin/doctors/${doctorId}/availability`, {
        method: 'PATCH',
        token,
      });
      setDoctors((prev) =>
        prev.map((d) => (d._id === doctorId ? data.doctor : d))
      );
    } catch (err) {
      setError(err.message || 'Could not update doctor availability.');
    }
  };

  const formatDate = (dStr) => {
    if (!dStr) return 'N/A';
    const d = new Date(dStr);
    const day = String(d.getUTCDate()).padStart(2, '0');
    const month = String(d.getUTCMonth() + 1).padStart(2, '0');
    const year = d.getUTCFullYear();
    return `${day}/${month}/${year}`;
  };

  return (
    <div className="container">
      <div
        className="page-hero"
        style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #2563eb 100%)' }}
      >
        <div>
          <h1>Admin Dashboard</h1>
          <p>Manage clinic doctors, registered users, and appointment activity.</p>
        </div>
        <span className="hero-pill">Administrator Workspace</span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {actionMsg && <div className="alert alert-success">{actionMsg}</div>}

      {loading ? (
        <div className="loading-box">Loading clinic overview…</div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Total Users</div>
              <div className="stat-value">{users.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Doctors</div>
              <div className="stat-value" style={{ color: 'var(--teal)' }}>
                {doctors.length}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Appointments</div>
              <div className="stat-value" style={{ color: 'var(--primary)' }}>
                {appointments.length}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Available Doctors</div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>
                {doctors.filter((d) => d.isAvailable).length}
              </div>
            </div>
          </div>

          <div className="booking-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="card">
              <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>
                Clinic Doctors Directory
              </h2>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Doctor</th>
                      <th>Specialization</th>
                      <th>Fee</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doctors.map((doc) => (
                      <tr key={doc._id}>
                        <td><strong>{doc.name}</strong></td>
                        <td>{doc.specialization}</td>
                        <td>₹{doc.consultationFee}</td>
                        <td>
                          <span
                            className="status-pill"
                            style={
                              doc.isAvailable
                                ? { backgroundColor: '#dcfce7', color: '#15803d' }
                                : { backgroundColor: '#f1f5f9', color: '#475569' }
                            }
                          >
                            {doc.isAvailable ? 'Available' : 'Unavailable'}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-outline"
                            style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem' }}
                            onClick={() => handleToggleAvailability(doc._id)}
                          >
                            Toggle
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>Add New Doctor</h2>
              <form onSubmit={handleAddDoctor}>
                <div className="form-group">
                  <label htmlFor="addDocName">Doctor Name</label>
                  <input
                    id="addDocName"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Dr. Meera Joshi"
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="addDocSpec">Specialization</label>
                  <input
                    id="addDocSpec"
                    type="text"
                    className="form-control"
                    placeholder="e.g. ENT"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="addDocFee">Consultation Fee (₹100–5000)</label>
                  <input
                    id="addDocFee"
                    type="number"
                    min="100"
                    max="5000"
                    className="form-control"
                    value={consultationFee}
                    onChange={(e) => setConsultationFee(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-full" disabled={addingDoctor}>
                  {addingDoctor ? 'Adding…' : 'Add Doctor'}
                </button>
              </form>
            </div>
          </div>

          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>Recent Appointments</h2>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Appointment No</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date &amp; Slot</th>
                    <th>Type</th>
                    <th>Fee</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((appt) => (
                    <tr key={appt._id}>
                      <td><code>{appt.appointmentNo}</code></td>
                      <td>{appt.patientId?.name || 'Patient'}</td>
                      <td>{appt.doctorId?.name || 'Doctor'}</td>
                      <td>{formatDate(appt.date)} · {appt.timeSlot}</td>
                      <td>{appt.visitType}</td>
                      <td>₹{appt.fee}</td>
                      <td>{appt.status}</td>
                    </tr>
                  ))}
                  {appointments.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        No appointments booked yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>Registered Users</h2>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.email}</td>
                      <td>{u.phone}</td>
                      <td>
                        <span className="status-pill" style={{ backgroundColor: '#eff6ff', color: '#1d4ed8' }}>
                          {u.role}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default AdminPanel;
