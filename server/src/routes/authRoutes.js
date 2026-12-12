const express = require('express');
const router = express.Router();
const {
  register,
  login,
  exchangePkceToken,
  refresh,
  logout,
  getProfile,
  updateProfile,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authRateLimiter } = require('../middleware/rateLimitMiddleware');

router.post('/register', authRateLimiter, register);
router.post('/login', authRateLimiter, login);
router.post('/pkce/authorize', authRateLimiter, login);
router.post('/pkce/token', authRateLimiter, exchangePkceToken);
router.post('/refresh', authRateLimiter, refresh);
router.post('/logout', logout);
router.route('/profile').get(protect, getProfile).put(protect, updateProfile).patch(protect, updateProfile);
router.get('/me', protect, getProfile);

module.exports = router;
