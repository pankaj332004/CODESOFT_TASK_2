const AppError = require('../utils/AppError');
const { verifyAccessToken } = require('../utils/generateToken');
const { findSafeUserById } = require('../services/authService');

const extractAccessToken = (req) => {
  if (req.cookies && req.cookies.accessToken) {
    return req.cookies.accessToken;
  }

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    return req.headers.authorization.split(' ')[1];
  }

  return null;
};

const protect = async (req, res, next) => {
  const token = extractAccessToken(req);

  if (!token) {
    return next(new AppError('Not authorized, no access token provided', 401));
  }

  try {
    const decoded = verifyAccessToken(token);
    if (decoded.type && decoded.type !== 'access') {
      return next(new AppError('Not authorized, invalid token type', 401));
    }

    req.user = await findSafeUserById(decoded.id);
    if (!req.user) {
      return next(new AppError('User not found or token invalid', 401));
    }

    return next();
  } catch {
    return next(new AppError('Not authorized, access token expired or invalid', 401));
  }
};

const optionalAuth = async (req, res, next) => {
  const token = extractAccessToken(req);

  if (token) {
    try {
      const decoded = verifyAccessToken(token);
      if (!decoded.type || decoded.type === 'access') {
        req.user = await findSafeUserById(decoded.id);
      }
    } catch {
      // Ignore expired or invalid token for optional auth
    }
  }

  next();
};

/**
 * Role-based authorization middleware (e.g. authorizeRoles('teacher', 'admin'))
 */
const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Not authorized, please login', 401));
  }

  const userRole = req.user.role || 'student';
  if (!allowedRoles.includes(userRole)) {
    return next(
      new AppError(`Access denied: requires ${allowedRoles.join(' or ')} role`, 403)
    );
  }

  return next();
};

module.exports = { protect, optionalAuth, authorizeRoles };
