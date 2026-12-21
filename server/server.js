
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

// Connect MongoDB
connectDB();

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

// Server Port
const PORT = process.env.PORT || 5000;

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
