
const mongoose = require('mongoose');
const WasteReport = require('../models/wasteReportModel');
const handleControllerError = require('../utils/controllerError');

const allowedWasteTypes = [
  'Household',
  'Plastic',
  'Construction',
  'Other'
];

const isValidReportId = (id) => mongoose.Types.ObjectId.isValid(id);

// 1. Create a Waste Report
const createReport = async (req, res) => {
  try {
    const {
      area,
      landmark,
      description,
      wasteType
    } = req.body;

    if (
      typeof area !== 'string' ||
      typeof landmark !== 'string' ||
      typeof description !== 'string' ||
      typeof wasteType !== 'string' ||
      !area.trim() ||
      !landmark.trim() ||
      !description.trim() ||
      !wasteType.trim()
    ) {
      return res.status(400).json({
        message: 'Please provide all required fields'
      });
    }

    if (!allowedWasteTypes.includes(wasteType)) {
      return res.status(400).json({
        message: 'Invalid waste type'
      });
    }

    if (description.trim().length < 10) {
      return res.status(400).json({
        message: 'Description must contain at least 10 characters'
      });
    }

    const report = await WasteReport.create({
      area,
      landmark,
      description,
      wasteType,
      reportedBy: req.user._id
    });

    res.status(201).json({
      message: 'Waste report created successfully',
      report
    });

  } catch (error) {
    return handleControllerError(res, error, 'Create waste report');
  }
};

// 2. Get Logged-in User's Reports
const getMyReports = async (req, res) => {
  try {
    const reports = await WasteReport.find({
      reportedBy: req.user._id
    }).sort({ date: -1 });

    res.status(200).json({
      count: reports.length,
      reports
    });

  } catch (error) {
    return handleControllerError(res, error, 'Get user reports');
  }
};

// 3. Get All Reports (Admin)
const getAllReports = async (req, res) => {
  try {
    const filter = {};

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const reports = await WasteReport.find(filter)
      .populate('reportedBy', 'name email')
      .sort({ date: -1 });

    res.status(200).json({
      count: reports.length,
      reports
    });

  } catch (error) {
    return handleControllerError(res, error, 'Get all reports');
  }
};

// Schedule or update collection time (Admin)
const scheduleReportCollection = async (req, res) => {
  try {
    if (!isValidReportId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid report ID'
      });
    }

    const { scheduledAt } = req.body;

    if (typeof scheduledAt !== 'string' || !scheduledAt.trim()) {
      return res.status(400).json({
        message: 'Please provide a collection date and time'
      });
    }

    const scheduledDate = new Date(scheduledAt);

    if (Number.isNaN(scheduledDate.getTime())) {
      return res.status(400).json({
        message: 'Please provide a valid collection date and time'
      });
    }

    if (scheduledDate.getTime() <= Date.now()) {
      return res.status(400).json({
        message: 'Collection date and time must be in the future'
      });
    }

    const report = await WasteReport.findById(req.params.id);

    if (!report) {
      return res.status(404).json({
        message: 'Report not found'
      });
    }

    if (report.status === 'Collected') {
      return res.status(400).json({
        message: 'A collection cannot be scheduled for a collected report'
      });
    }

    report.collectionScheduledAt = scheduledDate;
    const updatedReport = await report.save();

    res.status(200).json({
      message: 'Collection schedule saved successfully',
      report: updatedReport
    });
  } catch (error) {
    return handleControllerError(res, error, 'Schedule report collection');
  }
};

// 4. Update Own Report (Only if Reported)
const updateMyReport = async (req, res) => {
  try {
    if (!isValidReportId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid report ID'
      });
    }

    const report = await WasteReport.findOne({
      _id: req.params.id,
      reportedBy: req.user._id
    });

    if (!report) {
      return res.status(404).json({
        message: 'Report not found'
      });
    }

    if (report.status !== 'Reported') {
      return res.status(400).json({
        message: 'Only Reported reports can be edited'
      });
    }

    const {
      area,
      landmark,
      description,
      wasteType
    } = req.body;

    if (
      area !== undefined &&
      (typeof area !== 'string' || !area.trim())
    ) {
      return res.status(400).json({
        message: 'Area must be a non-empty string'
      });
    }

    if (
      landmark !== undefined &&
      (typeof landmark !== 'string' || !landmark.trim())
    ) {
      return res.status(400).json({
        message: 'Landmark must be a non-empty string'
      });
    }

    if (
      description !== undefined &&
      (typeof description !== 'string' || description.trim().length < 10)
    ) {
      return res.status(400).json({
        message: 'Description must contain at least 10 characters'
      });
    }

    if (
      wasteType !== undefined &&
      (typeof wasteType !== 'string' || !allowedWasteTypes.includes(wasteType))
    ) {
      return res.status(400).json({
        message: 'Invalid waste type'
      });
    }

    if (area !== undefined) report.area = area;
    if (landmark !== undefined) report.landmark = landmark;
    if (description !== undefined) report.description = description;
    if (wasteType !== undefined) report.wasteType = wasteType;

    const updatedReport = await report.save();

    res.status(200).json({
      message: 'Report updated successfully',
      report: updatedReport
    });

  } catch (error) {
    return handleControllerError(res, error, 'Update user report');
  }
};

// 5. Update Report Status (Admin)
const updateReportStatus = async (req, res) => {
  try {
    if (!isValidReportId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid report ID'
      });
    }

    const { status } = req.body;

    const allowedStatuses = [
      'Reported',
      'In Progress',
      'Collected'
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Invalid report status'
      });
    }

    const report = await WasteReport.findById(req.params.id);

    if (!report) {
      return res.status(404).json({
        message: 'Report not found'
      });
    }

    if (status === 'Collected' || report.status === 'Collected') {
      report.ecoPointsAwarded = true;
    }

    report.status = status;

    const updatedReport = await report.save();

    res.status(200).json({
      message: 'Report status updated successfully',
      report: updatedReport
    });

  } catch (error) {
    return handleControllerError(res, error, 'Update report status');
  }
};

// 6. Delete Own Report (Only if Reported)
const deleteMyReport = async (req, res) => {
  try {
    if (!isValidReportId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid report ID'
      });
    }

    const report = await WasteReport.findOne({
      _id: req.params.id,
      reportedBy: req.user._id
    });

    if (!report) {
      return res.status(404).json({
        message: 'Report not found'
      });
    }

    if (report.status !== 'Reported') {
      return res.status(400).json({
        message: 'Only Reported reports can be deleted'
      });
    }

    await report.deleteOne();

    res.status(200).json({
      message: 'Report deleted successfully'
    });

  } catch (error) {
    return handleControllerError(res, error, 'Delete user report');
  }
};

// 7. Delete Any Report (Admin)
const deleteReport = async (req, res) => {
  try {
    if (!isValidReportId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid report ID'
      });
    }

    const report = await WasteReport.findById(req.params.id);

    if (!report) {
      return res.status(404).json({
        message: 'Report not found'
      });
    }

    await report.deleteOne();

    res.status(200).json({
      message: 'Report deleted successfully'
    });

  } catch (error) {
    return handleControllerError(res, error, 'Delete report');
  }
};

// Export all functions
module.exports = {
  createReport,
  getMyReports,
  getAllReports,
  scheduleReportCollection,
  updateMyReport,
  updateReportStatus,
  deleteMyReport,
  deleteReport
};
