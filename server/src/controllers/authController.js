const AppError = require('../utils/AppError');
const successResponse = require('../utils/successResponse');
const {
  registerUser,
  initiatePkceLogin,
  exchangePkceCode,
  refreshAuthTokens,
  logoutUser,
  updateUserProfile,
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

// @desc PKCE Step 1: Verify credentials + codeChallenge and issue short-lived single-use authorization code
// @route POST /api/auth/login (and POST /api/auth/pkce/authorize)
const login = async (req, res, next) => {
  try {
    const { email, password, codeChallenge, codeChallengeMethod } = req.body;
    if (!email || !password) {
      return next(new AppError('Please provide email and password', 400));
    }

    const pkceGrant = await initiatePkceLogin({
      email,
      password,
      codeChallenge,
      codeChallengeMethod,
    });

    return successResponse(res, {
      statusCode: 200,
      message: 'PKCE authorization code issued',
      data: pkceGrant,
    });
  } catch (error) {
    next(error);
  }
};

// @desc PKCE Step 2: Verify code + codeVerifier and issue accessToken + refreshToken in HttpOnly cookies
// @route POST /api/auth/pkce/token
const exchangePkceToken = async (req, res, next) => {
  try {
    const { code, codeVerifier } = req.body;
    const { user, accessToken, refreshToken } = await exchangePkceCode({ code, codeVerifier });
    setAuthCookies(res, accessToken, refreshToken);
    return successResponse(res, {
      statusCode: 200,
      message: 'Login successful via PKCE',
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

// @desc Update current user's role-specific profile
// @route PUT /api/auth/profile (and PATCH /api/auth/profile)
const updateProfile = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const updatedUser = await updateUserProfile(req.user._id, req.body);
    return successResponse(res, {
      statusCode: 200,
      message: 'Profile updated successfully',
      data: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  exchangePkceToken,
  refresh,
  logout,
  getProfile,
  updateProfile,
  getMe: getProfile,
};
