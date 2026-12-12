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

router.post('/register', register);
router.post('/login', login);
router.post('/pkce/authorize', login);
router.post('/pkce/token', exchangePkceToken);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.route('/profile').get(protect, getProfile).put(protect, updateProfile).patch(protect, updateProfile);
router.get('/me', protect, getProfile);

module.exports = router;
