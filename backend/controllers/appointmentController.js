const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const appointmentEvents = require('../events/appointmentEvents');

const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Resolves the Doctor profile linked to a logged-in doctor User account.
 */
const resolveDoctorProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) return null;

  if (user.doctorId) {
    const doc = await Doctor.findById(user.doctorId);
    if (doc) return doc;
  }

  const matched = await Doctor.findOne({
    name: new RegExp(`^${escapeRegex(user.name.trim())}$`, 'i'),
  });

  if (matched) {
    user.doctorId = matched._id;
    await user.save();
  }

  return matched;
};

/**
 * Generates a unique MediSlot appointment number (e.g. MS1733645000123456).
 */
const generateAppointmentNo = () => {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
};

/**
 * POST /api/v1/appointments
 * Books a new appointment for the logged-in patient.
 * Computes fee on the server, checks doctor availability & slot clashes,
 * emits 'appointment-booked' asynchronously, and returns 201 immediately.
 */
const createAppointment = async (req, res, next) => {
  try {
    const { doctorId, timeSlot } = req.body;
    const date = req.normalizedDate;
    const visitType = req.resolvedVisitType;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist or is currently unavailable.',
      });
    }

    // Check for an existing non-cancelled appointment for the same doctor, date, and slot
    const existingClash = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingClash) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor. Please choose another slot.',
      });
    }

    // Compute payable fee on the server (ignore any client-supplied fee)
    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointmentNo = generateAppointmentNo();

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    // Emit asynchronous reminder event without awaiting it
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    const populatedAppointment = await appointment.populate('doctorId', 'name specialization');

    return res.status(201).json({
      success: true,
      message: 'Appointment booked successfully.',
      appointment: populatedAppointment,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/appointments/my
 * Returns all appointments for the logged-in patient, sorted newest first.
 */
const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/appointments/doctor-queue
 * Returns upcoming and all appointments belonging to the logged-in doctor.
 */
const getDoctorAppointments = async (req, res, next) => {
  try {
    const doctorProfile = await resolveDoctorProfile(req.user.id);
    if (!doctorProfile) {
      return res.status(200).json({
        success: true,
        doctor: null,
        upcomingAppointments: [],
        allAppointments: [],
        appointments: [],
      });
    }

    const allAppointments = await Appointment.find({ doctorId: doctorProfile._id })
      .sort({ date: -1, createdAt: -1 })
      .populate('patientId', 'name email phone')
      .populate('doctorId', 'name specialization');

    const now = new Date();
    const todayMidnightUTC = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );

    const upcomingAppointments = allAppointments
      .filter(
        (appt) =>
          new Date(appt.date) >= todayMidnightUTC &&
          !['completed', 'cancelled'].includes(appt.status)
      )
      .sort((a, b) => {
        const dateDiff = new Date(a.date) - new Date(b.date);
        if (dateDiff !== 0) return dateDiff;
        return a.timeSlot.localeCompare(b.timeSlot);
      });

    return res.status(200).json({
      success: true,
      doctor: doctorProfile,
      upcomingAppointments,
      allAppointments,
      appointments: allAppointments,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/appointments/:id/decision
 * Doctor-only endpoint to accept or reject a booked appointment.
 * - accept: marks doctorDecision = 'accepted'
 * - reject: marks doctorDecision = 'rejected' and status = 'cancelled'
 */
const decideAppointment = async (req, res, next) => {
  try {
    const { decision } = req.body;
    if (!['accept', 'reject'].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Decision must be either "accept" or "reject".',
      });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const doctorProfile = await resolveDoctorProfile(req.user.id);
    if (doctorProfile && appointment.doctorId.toString() !== doctorProfile._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only manage your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot ${decision} an appointment with status "${appointment.status}".`,
      });
    }

    if (decision === 'accept') {
      appointment.doctorDecision = 'accepted';
    } else {
      appointment.doctorDecision = 'rejected';
      appointment.status = 'cancelled';
    }

    await appointment.save();
    await appointment.populate('patientId', 'name email phone');
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      message:
        decision === 'accept'
          ? 'Appointment accepted.'
          : 'Appointment rejected and cancelled.',
      appointment,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Cancels a booked appointment. Only the appointment owner can cancel.
 */
const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    // Enforce ownership: 403 if another user attempts to cancel
    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status "${appointment.status}". Only booked appointments can be cancelled.`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      appointment,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/appointments/:id/status
 * Doctor-only endpoint to advance appointment status strictly forward:
 * booked -> checked-in -> in-consultation -> completed.
 */
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const currentIndex = STATUS_FLOW.indexOf(appointment.status);
    if (currentIndex === -1) {
      return res.status(400).json({
        success: false,
        message: `Cannot update status of a "${appointment.status}" appointment.`,
      });
    }

    if (currentIndex === STATUS_FLOW.length - 1) {
      return res.status(400).json({
        success: false,
        message: 'Appointment is already completed.',
      });
    }

    const expectedNextStatus = STATUS_FLOW[currentIndex + 1];
    const requestedStatus = req.body.status;

    if (requestedStatus && requestedStatus !== expectedNextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${appointment.status}" to "${requestedStatus}". Next allowed status is "${expectedNextStatus}".`,
      });
    }

    appointment.status = expectedNextStatus;
    if (appointment.doctorDecision === 'pending') {
      appointment.doctorDecision = 'accepted';
    }
    await appointment.save();
    await appointment.populate('patientId', 'name email phone');
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to "${appointment.status}".`,
      appointment,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createAppointment,
  getMyAppointments,
  getDoctorAppointments,
  decideAppointment,
  cancelAppointment,
  updateAppointmentStatus,
};
