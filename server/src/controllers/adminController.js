const successResponse = require('../utils/successResponse');
const {
  getAdminOverview,
  listAllUsers,
  updateUserRole,
  deleteUserAccount,
  listAllQuizzesAdmin,
} = require('../services/adminService');

// @desc Get platform stats and recent activity
// @route GET /api/admin/overview
const getOverview = async (req, res, next) => {
  try {
    const overview = await getAdminOverview();
    return successResponse(res, {
      statusCode: 200,
      message: 'Admin overview fetched successfully',
      data: overview,
    });
  } catch (error) {
    next(error);
  }
};

// @desc List all registered users
// @route GET /api/admin/users
const getUsers = async (req, res, next) => {
  try {
    const users = await listAllUsers();
    return successResponse(res, {
      statusCode: 200,
      message: 'Users fetched successfully',
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Change a user's role (student | teacher | admin)
// @route PATCH /api/admin/users/:id/role
const changeUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const updatedUser = await updateUserRole(req.params.id, role, req.user);
    return successResponse(res, {
      statusCode: 200,
      message: 'User role updated successfully',
      data: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Delete a user account
// @route DELETE /api/admin/users/:id
const removeUser = async (req, res, next) => {
  try {
    await deleteUserAccount(req.params.id, req.user);
    return successResponse(res, {
      statusCode: 200,
      message: 'User removed successfully',
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

// @desc List all quizzes across the platform
// @route GET /api/admin/quizzes
const getQuizzes = async (req, res, next) => {
  try {
    const quizzes = await listAllQuizzesAdmin();
    return successResponse(res, {
      statusCode: 200,
      message: 'Admin quizzes fetched successfully',
      data: quizzes,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOverview,
  getUsers,
  changeUserRole,
  removeUser,
  getQuizzes,
};
