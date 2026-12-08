const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const doctorCache = require('../config/cache');

/**
 * GET /api/v1/admin/dashboard
 * Returns clinic overview data (users, doctors, appointments) for the Admin Panel.
 */
const getDashboardData = async (req, res, next) => {
  try {
    const [users, doctors, appointments] = await Promise.all([
      User.find().sort({ createdAt: -1 }).lean(),
      Doctor.find().sort({ name: 1 }).lean(),
      Appointment.find()
        .sort({ date: -1, createdAt: -1 })
        .populate('patientId', 'name email phone')
        .populate('doctorId', 'name specialization')
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      users,
      doctors,
      appointments,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/v1/admin/doctors
 * Allows an admin to add a new doctor profile and invalidates the doctors cache.
 */
const createDoctor = async (req, res, next) => {
  try {
    const { name, specialization, consultationFee, isAvailable } = req.body;
    const doctor = await Doctor.create({
      name,
      specialization,
      consultationFee: Number(consultationFee),
      isAvailable: typeof isAvailable === 'boolean' ? isAvailable : true,
    });

    doctorCache.del('doctors:all');

    return res.status(201).json({
      success: true,
      message: 'Doctor added successfully.',
      doctor,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/admin/doctors/:id/availability
 * Allows an admin to toggle a doctor's availability and invalidates cache.
 */
const adminToggleDoctorAvailability = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();
    doctorCache.del('doctors:all');

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getDashboardData,
  createDoctor,
  adminToggleDoctorAvailability,
};
