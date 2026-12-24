
const express = require('express');
const router = express.Router();

const {
  registerUser,
  loginUser,
  loginAdmin
} = require('../controllers/authController');

// Register API
router.post('/register', registerUser);

// Login API
router.post('/login', loginUser);

// Admin login API; no public Admin registration endpoint exists.
router.post('/admin/login', loginAdmin);

module.exports = router;
