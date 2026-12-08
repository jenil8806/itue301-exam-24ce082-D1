const express = require('express');
const {
  register,
  registerDoctor,
  registerAdmin,
  login,
} = require('../controllers/authController');

const router = express.Router();

router.post('/register', register);
router.post('/register-doctor', registerDoctor);
router.post('/register-admin', registerAdmin);
router.post('/login', login);

module.exports = router;
