const Doctor = require('../models/Doctor');
const doctorCache = require('../config/cache');

const DOCTORS_CACHE_KEY = 'doctors:all';

/**
 * GET /api/v1/doctors
 * Lists all doctors with fees. Uses node-cache (TTL 60s) and sets X-Cache header.
 */
const getDoctors = async (req, res, next) => {
  try {
    const cachedDoctors = doctorCache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    doctorCache.set(DOCTORS_CACHE_KEY, doctors);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      doctors,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/doctors/:id
 * Doctor-only endpoint to toggle (or set) isAvailable and invalidate cache.
 */
const toggleDoctorAvailability = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    if (typeof req.body.isAvailable === 'boolean') {
      doctor.isAvailable = req.body.isAvailable;
    } else {
      doctor.isAvailable = !doctor.isAvailable;
    }

    await doctor.save();

    // Invalidate doctors cache so next GET /api/v1/doctors is a MISS with fresh data
    doctorCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: `Doctor availability updated to ${doctor.isAvailable}.`,
      doctor,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getDoctors, toggleDoctorAvailability };
