
const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'development';
}

const isProduction = process.env.NODE_ENV === 'production';
const envFile = process.env.ENV_FILE || (isProduction ? null : '.env.local');

if (envFile) {
  dotenv.config({
    path: envFile,
    override: !isProduction
  });
}

// Create Express application
const app = express();

const clientOrigins = (
  process.env.CLIENT_URL ||
  (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173')
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({ origin: clientOrigins }));

// Middleware to read JSON data
app.use(express.json());

// Import Authentication Routes
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Import Waste Report Routes
const wasteReportRoutes = require('./routes/wasteReportRoutes');
const collectionFeedbackRoutes = require('./routes/collectionFeedbackRoutes');

// Use API Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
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

const startServer = async () => {
  const missingVariables = ['MONGO_URI', 'JWT_SECRET']
    .filter((name) => !process.env[name]);

  if (process.env.NODE_ENV === 'production' && clientOrigins.length === 0) {
    missingVariables.push('CLIENT_URL');
  }

  if (missingVariables.length > 0) {
    console.error(
      `Missing required environment variables: ${missingVariables.join(', ')}`
    );
    process.exitCode = 1;
    return;
  }

  const port = process.env.PORT ? Number(process.env.PORT) : 5000;

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('PORT must be an integer between 1 and 65535.');
    process.exitCode = 1;
    return;
  }

  if (
    process.env.NODE_ENV !== 'production' &&
    process.env.ALLOW_REMOTE_DATABASE !== 'true'
  ) {
    let databaseHost;

    try {
      databaseHost = new URL(process.env.MONGO_URI).hostname;
    } catch {
      console.error('MONGO_URI must be a valid MongoDB connection URI.');
      process.exitCode = 1;
      return;
    }

    if (!['localhost', '127.0.0.1', '[::1]'].includes(databaseHost)) {
      console.error(
        'Refusing to connect to a remote MongoDB database outside production. Use a local database or explicitly enable a verified isolated non-production database.'
      );
      process.exitCode = 1;
      return;
    }
  }

  try {
    await connectDB();
  } catch {
    console.error('MongoDB connection failed. Server did not start.');
    process.exit(1);
    return;
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on port ${port}`);
  });
};

startServer();
