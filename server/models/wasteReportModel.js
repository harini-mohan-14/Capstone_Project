
const mongoose = require('mongoose');

const wasteReportSchema = new mongoose.Schema(
  {
    area: {
      type: String,
      required: true,
      trim: true
    },

    landmark: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true,
      trim: true
    },

    wasteType: {
      type: String,
      required: true,
      trim: true,
      enum: ['Household', 'Plastic', 'Construction', 'Other']
    },

    status: {
      type: String,
      enum: ['Reported', 'In Progress', 'Collected'],
      default: 'Reported'
    },

    ecoPointsAwarded: {
      type: Boolean,
      default: false
    },

    collectionScheduledAt: {
      type: Date,
      default: null
    },

    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    date: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

const WasteReport = mongoose.model(
  'WasteReport',
  wasteReportSchema
);

module.exports = WasteReport;
