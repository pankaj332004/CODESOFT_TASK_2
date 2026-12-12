const AppError = require('../utils/AppError');
const successResponse = require('../utils/successResponse');
const {
  registerUser,
  loginUser,
  refreshAuthTokens,
  logoutUser,
} = require('../services/authService');
const { setAuthCookies, clearAuthCookies } = require('../utils/cookieUtils');

// @desc Register user & store accessToken + refreshToken in HttpOnly cookies
// @route POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return next(new AppError('Please provide name, email, and password', 400));
    }

    const { user, accessToken, refreshToken } = await registerUser({ name, email, password, role });
    setAuthCookies(res, accessToken, refreshToken);
    return successResponse(res, {
      statusCode: 201,
      message: 'User registered successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Login user & store accessToken + refreshToken in HttpOnly cookies
// @route POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return next(new AppError('Please provide email and password', 400));
    }

    const { user, accessToken, refreshToken } = await loginUser({ email, password });
    setAuthCookies(res, accessToken, refreshToken);
    return successResponse(res, {
      statusCode: 200,
      message: 'Login successful',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Refresh accessToken using refreshToken cookie
// @route POST /api/auth/refresh
const refresh = async (req, res, next) => {
  try {
    const incomingRefreshToken = req.cookies?.refreshToken;
    const { user, accessToken, refreshToken } = await refreshAuthTokens(incomingRefreshToken);
    setAuthCookies(res, accessToken, refreshToken);
    return successResponse(res, {
      statusCode: 200,
      message: 'Session refreshed',
      data: { user },
    });
  } catch (error) {
    clearAuthCookies(res);
    next(error);
  }
};

// @desc Logout user & clear auth cookies
// @route POST /api/auth/logout
const logout = async (req, res, next) => {
  try {
    await logoutUser(req.cookies?.refreshToken);
    clearAuthCookies(res);
    return successResponse(res, {
      statusCode: 200,
      message: 'Logged out successfully',
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Get current user profile
// @route GET /api/auth/profile (and /api/auth/me)
const getProfile = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }
    return successResponse(res, {
      statusCode: 200,
      message: 'Profile fetched successfully',
      data: req.user,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  refresh,
  logout,
  getProfile,
  getMe: getProfile,
};
