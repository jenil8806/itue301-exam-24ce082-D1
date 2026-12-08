import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const STATUS_BADGE_MAP = {
  booked: { backgroundColor: '#dbeafe', color: '#1d4ed8' },
  'checked-in': { backgroundColor: '#ccfbf1', color: '#0f766e' },
  'in-consultation': { backgroundColor: '#ffedd5', color: '#c2410c' },
  completed: { backgroundColor: '#dcfce7', color: '#15803d' },
  cancelled: { backgroundColor: '#f1f5f9', color: '#475569' },
};

const DECISION_BADGE_MAP = {
  pending: { backgroundColor: '#fef9c3', color: '#854d0e' },
  accepted: { backgroundColor: '#dcfce7', color: '#15803d' },
  rejected: { backgroundColor: '#fee2e2', color: '#b91c1c' },
};

function DoctorPanel() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();

  const [doctorProfile, setDoctorProfile] = useState(null);
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [allAppointments, setAllAppointments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  useEffect(() => {
    let isMounted = true;
    const loadDoctorWorkspace = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await apiRequest('/api/v1/appointments/doctor-queue', { token });
        if (isMounted) {
          setDoctorProfile(res.doctor || null);
          setUpcomingAppointments(res.upcomingAppointments || []);
          setAllAppointments(res.allAppointments || []);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (isMounted) {
          setError(err.message || 'Unable to load doctor appointments.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadDoctorWorkspace();
    return () => {
      isMounted = false;
    };
  }, [token, logout, navigate]);

  const syncUpdatedAppointment = (updated) => {
    setAllAppointments((prev) =>
      prev.map((a) => (a._id === updated._id ? updated : a))
    );

    const now = new Date();
    const todayMidnightUTC = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );
    const isStillUpcoming =
      new Date(updated.date) >= todayMidnightUTC &&
      !['completed', 'cancelled'].includes(updated.status);

    setUpcomingAppointments((prev) => {
      if (!isStillUpcoming) {
        return prev.filter((a) => a._id !== updated._id);
      }
      const exists = prev.some((a) => a._id === updated._id);
      return exists
        ? prev.map((a) => (a._id === updated._id ? updated : a))
        : prev;
    });
  };

  const handleDecision = async (apptId, decision) => {
    setError('');
    setActionMsg('');
    try {
      const data = await apiRequest(`/api/v1/appointments/${apptId}/decision`, {
        method: 'PATCH',
        token,
        body: { decision },
      });
      syncUpdatedAppointment(data.appointment);
      setActionMsg(data.message || `Appointment ${decision}ed.`);
    } catch (err) {
      setError(err.message || `Failed to ${decision} appointment.`);
    }
  };

  const handleAdvanceStatus = async (apptId, nextStatus) => {
    setError('');
    setActionMsg('');
    try {
      const data = await apiRequest(`/api/v1/appointments/${apptId}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus },
      });
      syncUpdatedAppointment(data.appointment);
      setActionMsg(data.message || `Status updated to ${nextStatus}.`);
    } catch (err) {
      setError(err.message || 'Failed to update appointment status.');
    }
  };

  const handleToggleMyAvailability = async () => {
    if (!doctorProfile) return;
    setError('');
    setActionMsg('');
    try {
      const data = await apiRequest(`/api/v1/doctors/${doctorProfile._id}`, {
        method: 'PATCH',
        token,
      });
      setDoctorProfile(data.doctor);
      setActionMsg(
        `Your availability is now ${data.doctor.isAvailable ? 'Available' : 'Unavailable'}.`
      );
    } catch (err) {
      setError(err.message || 'Failed to update availability.');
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

  const renderActionButtons = (appt) => {
    const decision = appt.doctorDecision || 'pending';
    const nextStatus = NEXT_STATUS[appt.status];

    if (appt.status === 'booked' && decision === 'pending') {
      return (
        <div style={{ display: 'flex', gap: '0.45rem' }}>
          <button
            type="button"
            className="btn btn-success"
            onClick={() => handleDecision(appt._id, 'accept')}
          >
            Accept
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => handleDecision(appt._id, 'reject')}
          >
            Reject
          </button>
        </div>
      );
    }

    if (nextStatus) {
      return (
        <button
          type="button"
          className="btn btn-primary"
          style={{ padding: '0.42rem 0.85rem', fontSize: '0.82rem' }}
          onClick={() => handleAdvanceStatus(appt._id, nextStatus)}
        >
          Move to {nextStatus}
        </button>
      );
    }

    return (
      <span style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
        {appt.status === 'cancelled' ? 'Cancelled / Rejected' : 'Completed'}
      </span>
    );
  };

  const filteredAllAppointments = allAppointments.filter(
    (a) => statusFilter === 'All' || a.status === statusFilter
  );

  return (
    <div className="container">
      <div
        className="page-hero"
        style={{ background: 'linear-gradient(135deg, #0f766e 0%, #0d9488 55%, #1d4ed8 100%)' }}
      >
        <div>
          <h1>Doctor Panel</h1>
          <p>
            {doctorProfile
              ? `${doctorProfile.name} · ${doctorProfile.specialization} (₹${doctorProfile.consultationFee})`
              : `Signed in as ${user?.name || 'Doctor'}`}
          </p>
        </div>
        {doctorProfile && (
          <button
            type="button"
            className="hero-pill"
            style={{ color: '#fff', cursor: 'pointer' }}
            onClick={handleToggleMyAvailability}
          >
            Status: {doctorProfile.isAvailable ? 'Available' : 'Unavailable'} (Click to Toggle)
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {actionMsg && <div className="alert alert-success">{actionMsg}</div>}

      {loading ? (
        <div className="loading-box">Loading your appointments…</div>
      ) : !doctorProfile ? (
        <div className="empty-box">
          No matching doctor clinic profile found for this login account.
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Upcoming</div>
              <div className="stat-value" style={{ color: 'var(--primary)' }}>
                {upcomingAppointments.length}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Pending Approval</div>
              <div className="stat-value" style={{ color: '#b45309' }}>
                {
                  upcomingAppointments.filter(
                    (a) => a.status === 'booked' && (a.doctorDecision || 'pending') === 'pending'
                  ).length
                }
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Appointments</div>
              <div className="stat-value">{allAppointments.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Completed</div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>
                {allAppointments.filter((a) => a.status === 'completed').length}
              </div>
            </div>
          </div>

          {/* Section 1: Upcoming Appointments */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div style={{ marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.2rem' }}>Upcoming Appointments</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Accept or reject incoming bookings and advance active consultations.
              </p>
            </div>

            {upcomingAppointments.length === 0 ? (
              <div className="empty-box">No upcoming appointments scheduled for you.</div>
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Appointment No</th>
                      <th>Patient</th>
                      <th>Date &amp; Slot</th>
                      <th>Visit Type</th>
                      <th>Fee</th>
                      <th>Approval</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcomingAppointments.map((appt) => {
                      const decision = appt.doctorDecision || 'pending';
                      return (
                        <tr key={appt._id}>
                          <td><code>{appt.appointmentNo}</code></td>
                          <td>
                            <strong>{appt.patientId?.name || 'Patient'}</strong>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                              {appt.patientId?.phone || ''}
                            </div>
                          </td>
                          <td>{formatDate(appt.date)} · {appt.timeSlot}</td>
                          <td style={{ textTransform: 'capitalize' }}>{appt.visitType}</td>
                          <td>₹{appt.fee}</td>
                          <td>
                            <span
                              className="status-pill"
                              style={DECISION_BADGE_MAP[decision] || DECISION_BADGE_MAP.pending}
                            >
                              {decision}
                            </span>
                          </td>
                          <td>
                            <span
                              className="status-pill"
                              style={STATUS_BADGE_MAP[appt.status] || STATUS_BADGE_MAP.cancelled}
                            >
                              {appt.status}
                            </span>
                          </td>
                          <td>{renderActionButtons(appt)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section 2: All Appointments */}
          <div className="card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem',
                marginBottom: '1rem',
              }}
            >
              <div>
                <h2 style={{ fontSize: '1.2rem' }}>All Appointments</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Complete appointment history for {doctorProfile.name}.
                </p>
              </div>
              <div style={{ minWidth: '200px' }}>
                <select
                  aria-label="Filter all appointments by status"
                  className="form-control"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  <option value="booked">booked</option>
                  <option value="checked-in">checked-in</option>
                  <option value="in-consultation">in-consultation</option>
                  <option value="completed">completed</option>
                  <option value="cancelled">cancelled</option>
                </select>
              </div>
            </div>

            {filteredAllAppointments.length === 0 ? (
              <div className="empty-box">No appointments found for the selected filter.</div>
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Appointment No</th>
                      <th>Patient</th>
                      <th>Date &amp; Slot</th>
                      <th>Visit Type</th>
                      <th>Fee</th>
                      <th>Approval</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAllAppointments.map((appt) => {
                      const decision = appt.doctorDecision || 'pending';
                      return (
                        <tr key={appt._id}>
                          <td><code>{appt.appointmentNo}</code></td>
                          <td><strong>{appt.patientId?.name || 'Patient'}</strong></td>
                          <td>{formatDate(appt.date)} · {appt.timeSlot}</td>
                          <td style={{ textTransform: 'capitalize' }}>{appt.visitType}</td>
                          <td>₹{appt.fee}</td>
                          <td>
                            <span
                              className="status-pill"
                              style={DECISION_BADGE_MAP[decision] || DECISION_BADGE_MAP.pending}
                            >
                              {decision}
                            </span>
                          </td>
                          <td>
                            <span
                              className="status-pill"
                              style={STATUS_BADGE_MAP[appt.status] || STATUS_BADGE_MAP.cancelled}
                            >
                              {appt.status}
                            </span>
                          </td>
                          <td>{renderActionButtons(appt)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default DoctorPanel;
