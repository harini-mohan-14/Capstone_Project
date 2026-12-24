const assert = require('node:assert/strict');
const test = require('node:test');
const User = require('../models/userModel');
const WasteReport = require('../models/wasteReportModel');
const { getDashboardStats } = require('../controllers/adminController');

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

test('Admin dashboard stats count users and report completion states', async () => {
  const originalUserCount = User.countDocuments;
  const originalReportCount = WasteReport.countDocuments;
  const userQueries = [];
  const reportQueries = [];

  User.countDocuments = async (query) => {
    userQueries.push(query);
    return 7;
  };
  WasteReport.countDocuments = async (query) => {
    reportQueries.push(query);
    if (Object.keys(query).length === 0) return 11;
    if (query.status === 'Collected') return 4;
    return 7;
  };

  try {
    const response = createResponse();
    await getDashboardStats({}, response);

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body.stats, {
      totalUsers: 7,
      totalReports: 11,
      pendingReports: 7,
      completedReports: 4
    });
    assert.deepEqual(userQueries, [{ role: 'user' }]);
    assert.deepEqual(reportQueries, [
      {},
      { status: { $in: ['Reported', 'In Progress'] } },
      { status: 'Collected' }
    ]);
  } finally {
    User.countDocuments = originalUserCount;
    WasteReport.countDocuments = originalReportCount;
  }
});
