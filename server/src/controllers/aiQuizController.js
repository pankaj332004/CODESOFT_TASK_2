const AppError = require('../utils/AppError');
const successResponse = require('../utils/successResponse');
const aiQuizService = require('../services/aiQuizService');

/**
 * @desc   Generate a quiz using AI (from Topic, Text, or Image)
 * @route  POST /api/ai-quizzes/generate
 * @access Teacher / Admin
 */
exports.generateQuiz = async (req, res, next) => {
  try {
    const {
      sourceType = 'topic',
      topic = '',
      content = '',
      image = null,
      count = 5,
      difficulty = 'Medium',
      questionTypes = ['multiple_choice'],
      includeExplanations = true,
    } = req.body;

    if (sourceType === 'topic' && !topic.trim()) {
      return next(new AppError('Please provide a topic for quiz generation', 400));
    }

    if (sourceType === 'text' && !content.trim()) {
      return next(new AppError('Please paste your study material or text content', 400));
    }

    if (sourceType === 'image' && !image) {
      return next(new AppError('Please upload or provide an image for vision-based quiz generation', 400));
    }

    const quiz = await aiQuizService.generateQuiz({
      sourceType,
      topic,
      content,
      image,
      count,
      difficulty,
      questionTypes,
      includeExplanations,
    });

    return successResponse(res, {
      statusCode: 200,
      message: 'AI quiz generated successfully',
      data: quiz,
    });
  } catch (error) {
    console.error('Error in aiQuizController.generateQuiz:', error);
    next(error);
  }
};
