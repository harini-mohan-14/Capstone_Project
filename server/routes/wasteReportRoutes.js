
const express = require('express');
const router = express.Router();

const {
  createReport,
  getMyReports,
  getAllReports,
  scheduleReportCollection,
  updateMyReport,
  updateReportStatus,
  deleteMyReport,
  deleteReport
} = require('../controllers/wasteReportController');

const { protect, adminOnly } = require('../middleware/authMiddleware');

// User Routes

// Create a waste report
router.post('/', protect, createReport);

// Get logged-in user's reports
router.get('/my', protect, getMyReports);

// Update own report
router.put('/my/:id', protect, updateMyReport);

// Delete own report
router.delete('/my/:id', protect, deleteMyReport);


// Admin Routes

// Get all reports
router.get('/', protect, adminOnly, getAllReports);

// Update report status
router.patch('/:id/status', protect, adminOnly, updateReportStatus);

// Schedule report collection
router.patch('/:id/schedule', protect, adminOnly, scheduleReportCollection);

// Delete any report
router.delete('/:id', protect, adminOnly, deleteReport);

module.exports = router;
