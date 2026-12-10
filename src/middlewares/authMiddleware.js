const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

/**
 * Verifies the Bearer JWT from the Authorization header and attaches `req.user`.
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication token is required', 401));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError('Authentication token is required', 401));
  }

  if (!process.env.JWT_SECRET) {
    return next(new Error('JWT_SECRET is not configured in environment variables'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: decoded.id,
      email: decoded.email,
    };
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token has expired, please login again', 401));
    }
    return next(new AppError('Invalid authentication token', 401));
  }
}

module.exports = {
  authenticate,
};
