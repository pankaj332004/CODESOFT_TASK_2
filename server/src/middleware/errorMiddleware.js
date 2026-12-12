const AppError = require('../utils/AppError');

const normalizeError = (err) => {
  if (err instanceof AppError) {
    return err;
  }

  // Invalid MongoDB ObjectId
  if (err.name === 'CastError') {
    return new AppError(`Invalid ${err.path}: ${err.value}`, 400);
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((val) => val.message);
    return new AppError(messages.join('. ') || 'Validation failed', 400);
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return new AppError(`Duplicate value for ${field}`, 409);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return new AppError('Invalid authentication token', 401);
  }

  if (err.name === 'TokenExpiredError') {
    return new AppError('Authentication token has expired', 401);
  }

  const statusCode = err.statusCode || err.status || 500;
  return new AppError(err.message || 'Internal Server Error', statusCode);
};

const errorHandler = (err, req, res, next) => {
  const appError = normalizeError(err);
  const statusCode = appError.statusCode || 500;

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('Unhandled Server Error:', err);
  }

  const responseBody = {
    success: false,
    status: appError.status || 'error',
    message: appError.message || 'Internal Server Error',
  };

  if (appError.details) {
    responseBody.details = appError.details;
  }

  if (process.env.NODE_ENV !== 'production') {
    responseBody.stack = err.stack;
  }

  res.status(statusCode).json(responseBody);
};

module.exports = errorHandler;
