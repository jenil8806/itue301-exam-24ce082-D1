require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const doctorsData = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Sharma',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Desai',
    specialization: 'General Medicine',
    consultationFee: 400,
    isAvailable: true,
  },
  {
    name: 'Dr. Neha Patel',
    specialization: 'Orthopedics',
    consultationFee: 700,
    isAvailable: false, // At least one doctor must have isAvailable: false
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    // Seed doctors idempotently if none exist, or refresh doctors list
    const existingDoctors = await Doctor.countDocuments();
    if (existingDoctors === 0) {
      await Doctor.insertMany(doctorsData);
      console.log(`Seeded ${doctorsData.length} doctors (including 1 unavailable doctor).`);
    } else {
      console.log(`Doctors collection already has ${existingDoctors} records. Skipping doctor insert.`);
    }

    // Seed a demo doctor account (role: 'doctor' cannot be set via /auth/register)
    const doctorEmail = 'doctor@medislot.com';
    const firstDoctor = await Doctor.findOne({ name: 'Dr. Aarav Mehta' });
    const existingDoctorUser = await User.findOne({ email: doctorEmail });
    if (!existingDoctorUser) {
      const hashedPassword = await bcrypt.hash('Doctor@123', 10);
      await User.create({
        name: 'Dr. Aarav Mehta',
        email: doctorEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'doctor',
        doctorId: firstDoctor ? firstDoctor._id : null,
      });
      console.log('Seeded demo doctor account: doctor@medislot.com / Doctor@123');
    } else if (!existingDoctorUser.doctorId && firstDoctor) {
      existingDoctorUser.doctorId = firstDoctor._id;
      await existingDoctorUser.save();
    }

    // Seed a demo patient account for quick testing
    const patientEmail = 'patient@medislot.com';
    const existingPatientUser = await User.findOne({ email: patientEmail });
    if (!existingPatientUser) {
      const hashedPassword = await bcrypt.hash('Patient@123', 10);
      await User.create({
        name: 'Jenil Patel',
        email: patientEmail,
        password: hashedPassword,
        phone: '9123456780',
        role: 'patient',
      });
      console.log('Seeded demo patient account: patient@medislot.com / Patient@123');
    }

    // Seed a demo admin account for quick testing
    const adminEmail = 'admin@medislot.com';
    const existingAdminUser = await User.findOne({ email: adminEmail });
    if (!existingAdminUser) {
      const hashedPassword = await bcrypt.hash('Admin@123', 10);
      await User.create({
        name: 'Clinic Administrator',
        email: adminEmail,
        password: hashedPassword,
        phone: '9998887776',
        role: 'admin',
      });
      console.log('Seeded demo admin account: admin@medislot.com / Admin@123');
    }

    await mongoose.connection.close();
    console.log('Seed script completed and MongoDB connection closed.');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error.message);
    process.exit(1);
  }
};

seedDatabase();
