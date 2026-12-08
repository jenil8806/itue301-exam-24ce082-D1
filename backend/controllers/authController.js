const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const doctorCache = require('../config/cache');

/**
 * POST /api/v1/auth/register
 * Registers a new patient account. Any role sent by the client is ignored;
 * role is always forced to 'patient'. Never returns password hash.
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password is required and must be at least 6 characters.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Explicitly pick allowed fields and force role: 'patient'
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: 'patient',
    });

    return res.status(201).json({
      success: true,
      message: 'Patient registered successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/v1/auth/register-doctor
 * Registers a doctor user account and creates their clinic Doctor profile.
 */
const registerDoctor = async (req, res, next) => {
  try {
    const { name, email, password, phone, specialization, consultationFee } = req.body;

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password is required and must be at least 6 characters.',
      });
    }

    if (!specialization || !specialization.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Specialization is required for doctor registration.',
      });
    }

    const feeNum = Number(consultationFee);
    if (Number.isNaN(feeNum) || feeNum < 100 || feeNum > 5000) {
      return res.status(400).json({
        success: false,
        message: 'Consultation fee must be between ₹100 and ₹5000.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: 'doctor',
    });

    const doctorProfile = await Doctor.create({
      name: user.name,
      specialization: specialization.trim(),
      consultationFee: feeNum,
      isAvailable: true,
    });

    user.doctorId = doctorProfile._id;
    await user.save();

    // Invalidate doctors cache so the new doctor appears immediately
    doctorCache.del('doctors:all');

    return res.status(201).json({
      success: true,
      message: 'Doctor registered successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      doctor: doctorProfile,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/v1/auth/register-admin
 * Registers an admin user account.
 */
const registerAdmin = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password is required and must be at least 6 characters.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: 'admin',
    });

    return res.status(201).json({
      success: true,
      message: 'Admin registered successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/v1/auth/login
 * Verifies email and password using bcrypt and issues a 1-hour JWT
 * containing { id, role }. Never returns password hash.
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = jwt.sign(
      { id: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.status(200).json({
      success: true,
      token,
      role: user.role,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { register, registerDoctor, registerAdmin, login };
