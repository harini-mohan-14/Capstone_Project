const express = require('express');
const {
  getAllFeedback,
  getMyFeedback,
  createCollectionFeedback
} = require('../controllers/collectionFeedbackController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/admin', protect, adminOnly, getAllFeedback);
router.get('/mine', protect, getMyFeedback);
router.post('/', protect, createCollectionFeedback);

module.exports = router;
