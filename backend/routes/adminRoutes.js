const express = require('express');
const {
  getDashboardData,
  createDoctor,
  adminToggleDoctorAvailability,
} = require('../controllers/adminController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.use(authGuard, authorize('admin'));

router.get('/dashboard', getDashboardData);
router.post('/doctors', createDoctor);
router.patch('/doctors/:id/availability', adminToggleDoctorAvailability);

module.exports = router;
