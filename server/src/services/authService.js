const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../utils/generateToken');
const { getDbStatus } = require('../config/db');

// Built-in initial users for all 3 roles (student, teacher, admin)
const memoryUsers = [
  {
    _id: 'usr_demo_1',
    name: 'Demo Student',
    email: 'demo@quizmaker.com',
    password: 'password123',
    role: 'student',
    avatar: '',
    refreshToken: '',
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'usr_priya_2',
    name: 'Priya Sharma',
    email: 'priya@quizmaker.com',
    password: 'password123',
    role: 'teacher',
    avatar: '',
    refreshToken: '',
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'usr_admin_1',
    name: 'Platform Admin',
    email: 'admin@quizmaker.com',
    password: 'password123',
    role: 'admin',
    avatar: '',
    refreshToken: '',
    createdAt: new Date().toISOString(),
  },
];

const PUBLIC_REGISTER_ROLES = ['student', 'teacher'];

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role || 'student',
  avatar: user.avatar || '',
});

const findSafeUserById = async (id) => {
  const dbStatus = getDbStatus();
  if (dbStatus.isConnected) {
    return await User.findById(id).select('-password -refreshToken');
  }

  const user = memoryUsers.find((u) => String(u._id) === String(id));
  if (!user) return null;
  const { password, refreshToken, ...safeUser } = user;
  return {
    ...safeUser,
    role: safeUser.role || 'student',
  };
};

const issueTokenPair = async (userRecord) => {
  const role = userRecord.role || 'student';
  const accessToken = generateAccessToken(userRecord._id, role);
  const refreshToken = generateRefreshToken(userRecord._id);

  const dbStatus = getDbStatus();
  if (dbStatus.isConnected) {
    await User.findByIdAndUpdate(userRecord._id, { refreshToken });
  } else {
    userRecord.refreshToken = refreshToken;
  }

  return {
    user: sanitizeUser(userRecord),
    accessToken,
    refreshToken,
  };
};

const registerUser = async ({ name, email, password, role = 'student' }) => {
  const dbStatus = getDbStatus();
  // Only allow student or teacher during self-registration (admin cannot be self-assigned)
  const assignedRole = PUBLIC_REGISTER_ROLES.includes(String(role).toLowerCase())
    ? String(role).toLowerCase()
    : 'student';

  if (dbStatus.isConnected) {
    const userExists = await User.findOne({ email });
    if (userExists) {
      throw new AppError('User with this email already exists', 400);
    }

    const user = await User.create({ name, email, password, role: assignedRole });
    return await issueTokenPair(user);
  }

  // Fallback memory store
  const existing = memoryUsers.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    throw new AppError('User with this email already exists', 400);
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const newUser = {
    _id: `usr_${Date.now()}`,
    name,
    email,
    password: hashedPassword,
    role: assignedRole,
    avatar: '',
    refreshToken: '',
    createdAt: new Date().toISOString(),
  };

  memoryUsers.push(newUser);
  return await issueTokenPair(newUser);
};

const loginUser = async ({ email, password }) => {
  const dbStatus = getDbStatus();

  if (dbStatus.isConnected) {
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      throw new AppError('Invalid email or password', 401);
    }

    return await issueTokenPair(user);
  }

  // Fallback store
  const user = memoryUsers.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  // Allow default plaintext password check for demo or bcrypt
  let isMatch = false;
  if (user.password === password) {
    isMatch = true;
  } else {
    try {
      isMatch = await bcrypt.compare(password, user.password);
    } catch {
      isMatch = false;
    }
  }

  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  return await issueTokenPair(user);
};

const refreshAuthTokens = async (incomingRefreshToken) => {
  if (!incomingRefreshToken) {
    throw new AppError('Refresh token missing', 401);
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(incomingRefreshToken);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  if (decoded.type && decoded.type !== 'refresh') {
    throw new AppError('Invalid token type', 401);
  }

  const dbStatus = getDbStatus();
  let userRecord = null;

  if (dbStatus.isConnected) {
    userRecord = await User.findById(decoded.id).select('+refreshToken');
  } else {
    userRecord = memoryUsers.find((u) => String(u._id) === String(decoded.id));
  }

  if (!userRecord || !userRecord.refreshToken || userRecord.refreshToken !== incomingRefreshToken) {
    throw new AppError('Refresh token revoked or mismatch', 401);
  }

  return await issueTokenPair(userRecord);
};

const logoutUser = async (incomingRefreshToken) => {
  if (!incomingRefreshToken) return;

  try {
    const decoded = verifyRefreshToken(incomingRefreshToken);
    const dbStatus = getDbStatus();

    if (dbStatus.isConnected) {
      await User.findByIdAndUpdate(decoded.id, { refreshToken: '' });
    } else {
      const user = memoryUsers.find((u) => String(u._id) === String(decoded.id));
      if (user) user.refreshToken = '';
    }
  } catch {
    // Token may already be expired; cookies will still be cleared
  }
};

const seedDefaultUsers = async () => {
  const dbStatus = getDbStatus();
  if (!dbStatus.isConnected) return;

  try {
    for (const u of memoryUsers) {
      const existing = await User.findOne({ email: u.email });
      if (!existing) {
        await User.create({
          name: u.name,
          email: u.email,
          password: u.password,
          role: u.role,
          avatar: u.avatar,
        });
        console.log(`👤 Seeded ${u.role} account: ${u.email}`);
      }
    }
  } catch (err) {
    console.warn('User seed notice:', err.message);
  }
};

module.exports = {
  memoryUsers,
  sanitizeUser,
  findSafeUserById,
  registerUser,
  loginUser,
  refreshAuthTokens,
  logoutUser,
  seedDefaultUsers,
};
