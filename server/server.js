
const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Create Express application
const app = express();

// Allow the configured frontend origin; keep local Vite development working by default.
const clientOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
app.use(cors({ origin: clientOrigin }));

// Middleware to read JSON data
app.use(express.json());

// Import Authentication Routes
const authRoutes = require('./routes/authRoutes');

// Import Waste Report Routes
const wasteReportRoutes = require('./routes/wasteReportRoutes');
const collectionFeedbackRoutes = require('./routes/collectionFeedbackRoutes');

// Use API Routes
app.use('/api/auth', authRoutes);
app.use('/api/reports', wasteReportRoutes);
app.use('/api/collection-feedback', collectionFeedbackRoutes);

// Home Route
app.get('/', (req, res) => {
  res.send('Smart Waste Management Backend is Running!');
});

app.use((error, req, res, next) => {
  const status = Number.isInteger(error.status) &&
    error.status >= 400 &&
    error.status < 500
    ? error.status
    : 500;
  const errorType = error instanceof Error ? error.name : 'UnknownError';

  console.error(`Unhandled request error (${errorType})`);
  return res.status(status).json({
    message: status < 500 ? 'Invalid request' : 'Internal server error'
  });
});

// Server Port
const PORT = process.env.PORT ? Number(process.env.PORT) : 5000;

const startServer = async () => {
  try {
    await connectDB();
  } catch {
    console.error('MongoDB connection failed. Server did not start.');
    process.exit(1);
    return;
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
