
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

// Protect routes - Verify logged-in user
const protect = async (req, res, next) => {
  const authorization = req.headers.authorization;
  const token = authorization?.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : null;

  if (!token) {
    return res.status(401).json({
      message: 'Not authorized, no token provided'
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({
      message: 'Not authorized, invalid token'
    });
  }

  try {
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return res.status(401).json({
        message: 'User not found'
      });
    }

    return next();
  } catch (error) {
    return next(error);
  }
};

// Admin-only access
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    return res.status(403).json({
      message: 'Access denied. Admin only.'
    });
  }
};

module.exports = {
  protect,
  adminOnly
};
