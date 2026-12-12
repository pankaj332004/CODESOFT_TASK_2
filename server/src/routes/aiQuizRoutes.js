const express = require('express');
const router = express.Router();
const aiQuizController = require('../controllers/aiQuizController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// POST /api/ai-quizzes/generate (Teachers and Admins only)
router.post('/generate', protect, authorizeRoles('teacher', 'admin'), aiQuizController.generateQuiz);

module.exports = router;
