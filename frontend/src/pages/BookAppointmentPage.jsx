import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function BookAppointmentPage() {
  const { token, user } = useAuth();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(ALLOWED_TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedAppointmentNo, setBookedAppointmentNo] = useState('');

  // Today's date in YYYY-MM-DD for date input min attribute
  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    let isMounted = true;
    const fetchDoctors = async () => {
      try {
        const data = await apiRequest('/api/v1/doctors');
        if (isMounted) {
          const list = data.doctors || [];
          setDoctors(list);
          if (list.length > 0) {
            setDoctorId(list[0]._id);
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Failed to load doctors list.');
        }
      } finally {
        if (isMounted) {
          setLoadingDoctors(false);
        }
      }
    };

    fetchDoctors();
    return () => {
      isMounted = false;
    };
  }, []);

  // Derive payable fee during render (never stored in separate state)
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedAppointmentNo('');

    if (!doctorId) {
      setError('Please select a doctor.');
      return;
    }
    if (!date) {
      setError('Please select an appointment date.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/api/v1/appointments', {
        method: 'POST',
        token,
        body: {
          doctorId,
          date,
          timeSlot,
          visitType,
        },
      });
      setBookedAppointmentNo(data.appointment?.appointmentNo || 'Confirmed');
    } catch (err) {
      setError(err.message || 'Unable to book appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="page-hero">
        <div>
          <h1>Book an Appointment</h1>
          <p>
            Welcome{user?.name ? `, ${user.name}` : ''}. Choose a specialist, date, time slot, and
            visit mode.
          </p>
        </div>
        <Link to="/my-appointments" className="hero-pill" style={{ color: '#fff', textDecoration: 'none' }}>
          View My Appointments →
        </Link>
      </div>

      {loadingDoctors ? (
        <div className="loading-box">Loading available doctors…</div>
      ) : (
        <div className="booking-grid">
          <div className="card">
            <form onSubmit={handleSubmit}>
              {error && <div className="alert alert-error">{error}</div>}

              {bookedAppointmentNo && (
                <div className="alert alert-success">
                  Appointment booked successfully! Your appointment number is{' '}
                  <strong>{bookedAppointmentNo}</strong>.
                </div>
              )}

              <div className="form-group">
                <label htmlFor="doctor">Select Specialist</label>
                <select
                  id="doctor"
                  className="form-control"
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  required
                >
                  {doctors.map((doc) => (
                    <option key={doc._id} value={doc._id}>
                      {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                      {!doc.isAvailable ? ' [Unavailable]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label htmlFor="date">Appointment Date</label>
                  <input
                    id="date"
                    type="date"
                    className="form-control"
                    min={todayStr}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="timeSlot">Morning Time Slot</label>
                  <select
                    id="timeSlot"
                    className="form-control"
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    required
                  >
                    {ALLOWED_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Visit Type</label>
                <div className="radio-group">
                  <label
                    className={`radio-option ${visitType === 'in-person' ? 'selected' : ''}`}
                  >
                    <span className="radio-option-top">
                      <input
                        type="radio"
                        name="visitType"
                        value="in-person"
                        checked={visitType === 'in-person'}
                        onChange={(e) => setVisitType(e.target.value)}
                      />
                      In-Person Clinic Visit
                    </span>
                    <span className="radio-option-sub">Standard 100% consultation fee</span>
                  </label>

                  <label className={`radio-option ${visitType === 'video' ? 'selected' : ''}`}>
                    <span className="radio-option-top">
                      <input
                        type="radio"
                        name="visitType"
                        value="video"
                        checked={visitType === 'video'}
                        onChange={(e) => setVisitType(e.target.value)}
                      />
                      Video Consultation
                    </span>
                    <span className="radio-option-sub">80% fee (20% online discount)</span>
                  </label>
                </div>
              </div>

              <div className="fee-banner">
                <span>Payable fee: ₹{payableFee}</span>
                {visitType === 'video' && selectedDoctor && (
                  <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                    20% video discount applied
                  </span>
                )}
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
                {submitting ? 'Confirming Slot…' : 'Confirm Booking'}
              </button>
            </form>
          </div>

          <aside className="summary-card">
            <h2>Booking Summary</h2>
            <div className="summary-list">
              <div className="summary-row">
                <span>Doctor</span>
                <strong>{selectedDoctor ? selectedDoctor.name : '—'}</strong>
              </div>
              <div className="summary-row">
                <span>Specialization</span>
                <strong>{selectedDoctor ? selectedDoctor.specialization : '—'}</strong>
              </div>
              <div className="summary-row">
                <span>Availability</span>
                <strong
                  style={{
                    color: selectedDoctor?.isAvailable ? 'var(--success)' : 'var(--danger)',
                  }}
                >
                  {selectedDoctor
                    ? selectedDoctor.isAvailable
                      ? 'Available'
                      : 'Unavailable'
                    : '—'}
                </strong>
              </div>
              <div className="summary-row">
                <span>Date</span>
                <strong>{date || 'Select a date'}</strong>
              </div>
              <div className="summary-row">
                <span>Time Slot</span>
                <strong>{timeSlot}</strong>
              </div>
              <div className="summary-row">
                <span>Visit Mode</span>
                <strong style={{ textTransform: 'capitalize' }}>{visitType}</strong>
              </div>
            </div>

            <div className="fee-banner" style={{ marginBottom: 0 }}>
              <span>Payable fee: ₹{payableFee}</span>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

export default BookAppointmentPage;
