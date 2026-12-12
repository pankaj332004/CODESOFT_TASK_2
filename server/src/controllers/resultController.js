const AppError = require('../utils/AppError');
const successResponse = require('../utils/successResponse');
const {
  submitQuizResult,
  getResultById,
  getUserResults,
  getQuizGradebook,
} = require('../services/resultService');

// @desc Submit quiz answers and compute score
// @route POST /api/results
const submitResult = async (req, res, next) => {
  try {
    const {
      quizId,
      answers,
      timeTakenSeconds,
      mode,
      isExpired,
      submissionReason,
      zeroMarks,
    } = req.body;

    if (!quizId) {
      return next(new AppError('Quiz ID is required', 400));
    }

    const result = await submitQuizResult({
      quizId,
      answers: answers || {},
      timeTakenSeconds: timeTakenSeconds || 0,
      user: req.user,
      mode: mode || 'practice',
      isExpired: Boolean(isExpired),
      submissionReason: submissionReason || 'completed',
      zeroMarks: Boolean(zeroMarks),
    });

    return successResponse(res, {
      statusCode: 201,
      message: 'Quiz result submitted successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Get result by ID
// @route GET /api/results/:id
const getResult = async (req, res, next) => {
  try {
    const result = await getResultById(req.params.id);
    if (!result) {
      return next(new AppError('Result not found', 404));
    }
    return successResponse(res, {
      statusCode: 200,
      message: 'Result fetched successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Get results for current user
// @route GET /api/results/my-results
const getMyResults = async (req, res, next) => {
  try {
    const userId = req.user ? req.user._id : null;
    if (!userId) {
      return successResponse(res, {
        statusCode: 200,
        message: 'Results fetched successfully',
        data: [],
      });
    }
    const results = await getUserResults(userId);
    return successResponse(res, {
      statusCode: 200,
      message: 'Results fetched successfully',
      data: results,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Get student gradebook and submissions for a quiz (Creator or Admin Only)
// @route GET /api/results/quiz/:quizId/gradebook
const getGradebook = async (req, res, next) => {
  try {
    const gradebook = await getQuizGradebook(req.params.quizId, req.user);
    return successResponse(res, {
      statusCode: 200,
      message: 'Gradebook fetched successfully',
      data: gradebook,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  submitResult,
  getResult,
  getMyResults,
  getGradebook,
};
