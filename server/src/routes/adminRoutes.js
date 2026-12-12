const express = require('express');
const router = express.Router();
const {
  getOverview,
  getUsers,
  changeUserRole,
  removeUser,
  getQuizzes,
} = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// All /api/admin routes require authenticated Admin role
router.use(protect, authorizeRoles('admin'));

router.get('/overview', getOverview);
router.get('/users', getUsers);
router.patch('/users/:id/role', changeUserRole);
router.delete('/users/:id', removeUser);
router.get('/quizzes', getQuizzes);

module.exports = router;
