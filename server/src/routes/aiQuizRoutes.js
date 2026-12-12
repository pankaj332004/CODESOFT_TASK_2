const express = require('express');
const router = express.Router();
const aiQuizController = require('../controllers/aiQuizController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { aiRateLimiter } = require('../middleware/rateLimitMiddleware');

// POST /api/ai-quizzes/generate (Teachers and Admins only, rate-limited)
router.post('/generate', aiRateLimiter, protect, authorizeRoles('teacher', 'admin'), aiQuizController.generateQuiz);

module.exports = router;
