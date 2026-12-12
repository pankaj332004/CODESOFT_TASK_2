const AppError = require('../utils/AppError');

const notFound = (req, res, next) => {
  next(new AppError(`Resource Not Found - ${req.originalUrl}`, 404));
};

module.exports = notFound;
