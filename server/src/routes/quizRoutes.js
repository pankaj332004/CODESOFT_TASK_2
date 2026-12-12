const express = require('express');
const router = express.Router();
const {
  getQuizzes,
  getQuiz,
  createNewQuiz,
  updateExistingQuiz,
  deleteExistingQuiz,
  verifyPasscode,
} = require('../controllers/quizController');
const { protect, optionalAuth, authorizeRoles } = require('../middleware/authMiddleware');

router.route('/')
  .get(optionalAuth, getQuizzes)
  .post(protect, authorizeRoles('teacher', 'admin'), createNewQuiz);

router.post('/:id/verify-passcode', verifyPasscode);

router.route('/:id')
  .get(optionalAuth, getQuiz)
  .put(protect, authorizeRoles('teacher', 'admin'), updateExistingQuiz)
  .delete(protect, authorizeRoles('teacher', 'admin'), deleteExistingQuiz);

module.exports = router;
