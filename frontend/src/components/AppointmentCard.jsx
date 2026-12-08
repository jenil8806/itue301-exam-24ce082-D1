const STATUS_COLOR_MAP = {
  booked: { backgroundColor: '#dbeafe', color: '#1d4ed8' },
  'checked-in': { backgroundColor: '#ccfbf1', color: '#0f766e' },
  'in-consultation': { backgroundColor: '#ffedd5', color: '#c2410c' },
  completed: { backgroundColor: '#dcfce7', color: '#15803d' },
  cancelled: { backgroundColor: '#f1f5f9', color: '#475569' },
};

/**
 * Formats an ISO date string or Date object as DD/MM/YYYY (UTC-safe).
 */
function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return 'N/A';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return 'N/A';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Presentational component for displaying a single appointment.
 * Does not perform any API calls; delegates cancellation to onCancel(appointmentNo).
 */
function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const badgeStyle = STATUS_COLOR_MAP[status] || STATUS_COLOR_MAP.cancelled;

  return (
    <article className="appointment-card">
      <div className="appointment-card-header">
        <div>
          <div className="appointment-no">{appointmentNo}</div>
          <h3 className="doctor-name">{doctorName}</h3>
        </div>
        <div className="badges-row">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span className="status-pill" style={badgeStyle}>
            {status}
          </span>
        </div>
      </div>

      <div className="appointment-details">
        <div>
          <span className="detail-label">Date</span>
          <span className="detail-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div>
          <span className="detail-label">Time Slot</span>
          <span className="detail-value">{timeSlot}</span>
        </div>
        <div>
          <span className="detail-label">Visit Type</span>
          <span className="detail-value">{visitType}</span>
        </div>
        <div>
          <span className="detail-label">Consultation Fee</span>
          <span className="detail-value">₹{fee}</span>
        </div>
      </div>

      <div className="appointment-card-footer">
        <span className="fee-text">Payable: ₹{fee}</span>
        {status === 'booked' && (
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}

export default AppointmentCard;
