const mongoose = require('mongoose');
const CollectionFeedback = require('../models/collectionFeedbackModel');
const WasteReport = require('../models/wasteReportModel');
const handleControllerError = require('../utils/controllerError');

const getAllFeedback = async (req, res) => {
  try {
    const feedbacks = await CollectionFeedback.find()
      .populate('submittedBy', 'name')
      .populate('report', 'area')
      .sort({ createdAt: -1 });

    res.status(200).json({ feedbacks });
  } catch (error) {
    return handleControllerError(res, error, 'Get all collection feedback');
  }
};

const getMyFeedback = async (req, res) => {
  try {
    const feedbacks = await CollectionFeedback.find({
      submittedBy: req.user._id
    }).select('report rating comment createdAt');

    res.status(200).json({ feedbacks });
  } catch (error) {
    return handleControllerError(res, error, 'Get user collection feedback');
  }
};

const createCollectionFeedback = async (req, res) => {
  try {
    const { reportId, rating, comment } = req.body;

    if (!mongoose.Types.ObjectId.isValid(reportId)) {
      return res.status(400).json({ message: 'Please select a valid report' });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    if (typeof comment !== 'string' || !comment.trim() || comment.trim().length > 1000) {
      return res.status(400).json({
        message: 'Feedback must contain 1 to 1000 characters'
      });
    }

    const report = await WasteReport.findOne({
      _id: reportId,
      reportedBy: req.user._id
    });

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    if (report.status !== 'Collected') {
      return res.status(400).json({
        message: 'Feedback is available only for collected reports'
      });
    }

    const feedback = await CollectionFeedback.create({
      report: report._id,
      submittedBy: req.user._id,
      rating,
      comment: comment.trim()
    });

    res.status(201).json({
      message: 'Collection feedback submitted successfully',
      feedback
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Feedback has already been submitted for this report'
      });
    }

    return handleControllerError(res, error, 'Create collection feedback');
  }
};

module.exports = {
  getAllFeedback,
  getMyFeedback,
  createCollectionFeedback
};
