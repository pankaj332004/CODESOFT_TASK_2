const jwt = require('jsonwebtoken');

const getAccessSecret = () =>
  (process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || 'supersecret_quizmaker_jwt_key_2026').trim();

const getRefreshSecret = () =>
  (
    process.env.JWT_REFRESH_SECRET ||
    process.env.JWT_REFRESH_TOKEN ||
    process.env.JWT_SECRET ||
    'supersecret_quizmaker_refresh_key_2026'
  ).trim();

const generateAccessToken = (id, role = 'student') => {
  return jwt.sign({ id, role, type: 'access' }, getAccessSecret(), {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || '15m',
  });
};

const generateRefreshToken = (id) => {
  return jwt.sign({ id, type: 'refresh' }, getRefreshSecret(), {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d',
  });
};

const verifyAccessToken = (token) => {
  return jwt.verify(token, getAccessSecret());
};

const verifyRefreshToken = (token) => {
  return jwt.verify(token, getRefreshSecret());
};

module.exports = {
  generateToken: generateAccessToken,
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
