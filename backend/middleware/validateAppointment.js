const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');

const ALLOWED_VISIT_TYPES = ['in-person', 'video'];

/**
 * Validates POST /api/v1/appointments request body before any DB call.
 * Checks doctorId (valid ObjectId), date (valid and not in the past),
 * timeSlot (one of 8 allowed slots), and visitType ('in-person' or 'video').
 */
const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'A valid doctorId is required.',
    });
  }

  if (!date) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date is required.',
    });
  }

  // Parse date and normalize to midnight UTC so comparisons are timezone-safe
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    return res.status(400).json({
      success: false,
      message: 'Invalid appointment date format.',
    });
  }

  const normalizedDate = new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
  );

  const now = new Date();
  const todayMidnightUTC = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  if (normalizedDate < todayMidnightUTC) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past.',
    });
  }

  if (!timeSlot || !Appointment.ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `Invalid time slot. Allowed slots: ${Appointment.ALLOWED_TIME_SLOTS.join(', ')}`,
    });
  }

  const resolvedVisitType = visitType || 'in-person';
  if (!ALLOWED_VISIT_TYPES.includes(resolvedVisitType)) {
    return res.status(400).json({
      success: false,
      message: 'Visit type must be either "in-person" or "video".',
    });
  }

  // Attach normalized values for the controller
  req.normalizedDate = normalizedDate;
  req.resolvedVisitType = resolvedVisitType;

  return next();
};

module.exports = validateAppointment;
