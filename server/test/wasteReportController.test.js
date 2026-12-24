const assert = require('node:assert/strict');
const test = require('node:test');
const WasteReport = require('../models/wasteReportModel');
const { createReport } = require('../controllers/wasteReportController');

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

test('report submission associates the report with the authenticated user', async () => {
  const originalCreate = WasteReport.create;
  const createdReport = {
    area: 'North area',
    landmark: 'Near the park',
    description: 'Waste has been present for several days.',
    wasteType: 'Household',
    reportedBy: 'authenticated-user-id'
  };
  WasteReport.create = async (document) => {
    assert.deepEqual(document, {
      area: 'North area',
      landmark: 'Near the park',
      description: 'Waste has been present for several days.',
      wasteType: 'Household',
      reportedBy: 'authenticated-user-id'
    });
    return createdReport;
  };

  try {
    const response = createResponse();
    await createReport({
      user: { _id: 'authenticated-user-id' },
      body: {
        area: 'North area',
        landmark: 'Near the park',
        description: 'Waste has been present for several days.',
        wasteType: 'Household'
      }
    }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.report, createdReport);
  } finally {
    WasteReport.create = originalCreate;
  }
});
