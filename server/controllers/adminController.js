const User = require('../models/userModel');
const WasteReport = require('../models/wasteReportModel');
const handleControllerError = require('../utils/controllerError');

const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalReports,
      pendingReports,
      completedReports
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      WasteReport.countDocuments({}),
      WasteReport.countDocuments({
        status: { $in: ['Reported', 'In Progress'] }
      }),
      WasteReport.countDocuments({ status: 'Collected' })
    ]);

    return res.status(200).json({
      stats: {
        totalUsers,
        totalReports,
        pendingReports,
        completedReports
      }
    });
  } catch (error) {
    return handleControllerError(res, error, 'Get Admin dashboard stats');
  }
};

module.exports = {
  getDashboardStats
};
