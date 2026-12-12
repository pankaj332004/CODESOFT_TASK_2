const crypto = require('crypto');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const {
  validatePasswordStrength,
  hashPassword,
  hashPasswordSync,
  comparePassword,
} = require('../utils/passwordUtils');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../utils/generateToken');
const { getDbStatus } = require('../config/db');

const DEFAULT_DEMO_PASSWORD = 'password123';

// Built-in initial users for all 3 roles (passwords stored strictly as bcrypt hashes)
const memoryUsers = [
  {
    _id: 'usr_demo_1',
    name: 'Demo Student',
    email: 'demo@quizmaker.com',
    password: hashPasswordSync(DEFAULT_DEMO_PASSWORD),
    role: 'student',
    avatar: '',
    bio: 'Curious learner practicing Computer Science and Web Development.',
    studentProfile: {
      gradeOrBatch: 'B.Tech CSE - Semester 6',
      rollNumber: 'STU-2026-101',
      institution: 'QuizMaker Institute of Technology',
      preferredSubjects: 'JavaScript, DBMS, Computer Networks',
      learningGoals: 'Build strong full-stack fundamentals and score 90%+ in exams.',
    },
    teacherProfile: null,
    refreshToken: '',
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'usr_priya_2',
    name: 'Priya Sharma',
    email: 'priya@quizmaker.com',
    password: hashPasswordSync(DEFAULT_DEMO_PASSWORD),
    role: 'teacher',
    avatar: '',
    bio: 'Senior Computer Science instructor focused on practical assessments.',
    studentProfile: null,
    teacherProfile: {
      department: 'Computer Science & Engineering',
      subjectExpertise: 'JavaScript, Data Structures, DBMS, General Knowledge',
      qualification: 'M.Tech in Computer Science',
      experienceYears: 6,
      institution: 'QuizMaker Institute of Technology',
    },
    refreshToken: '',
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'usr_admin_1',
    name: 'Platform Admin',
    email: 'admin@quizmaker.com',
    password: hashPasswordSync(DEFAULT_DEMO_PASSWORD),
    role: 'admin',
    avatar: '',
    bio: 'Platform administrator overseeing users, quizzes, and exam integrity.',
    studentProfile: null,
    teacherProfile: {
      department: 'Platform Administration',
      subjectExpertise: 'Academic Operations & Moderation',
      qualification: 'System Administrator',
      experienceYears: 8,
      institution: 'QuizMaker HQ',
    },
    refreshToken: '',
    createdAt: new Date().toISOString(),
  },
];

const PUBLIC_REGISTER_ROLES = ['student', 'teacher'];
const PKCE_CODE_TTL_MS = 60 * 1000; // 60 seconds single-use window
const pkceCodeStore = new Map();

const pruneExpiredPkceCodes = () => {
  const now = Date.now();
  for (const [code, entry] of pkceCodeStore.entries()) {
    if (entry.expiresAt <= now) {
      pkceCodeStore.delete(code);
    }
  }
};

const normalizeStudentProfile = (profile = {}) => ({
  gradeOrBatch: String(profile?.gradeOrBatch || '').trim(),
  rollNumber: String(profile?.rollNumber || '').trim(),
  institution: String(profile?.institution || '').trim(),
  preferredSubjects: String(profile?.preferredSubjects || '').trim(),
  learningGoals: String(profile?.learningGoals || '').trim(),
});

const normalizeTeacherProfile = (profile = {}) => ({
  department: String(profile?.department || '').trim(),
  subjectExpertise: String(profile?.subjectExpertise || '').trim(),
  qualification: String(profile?.qualification || '').trim(),
  experienceYears: Math.max(0, Number(profile?.experienceYears) || 0),
  institution: String(profile?.institution || '').trim(),
});

const sanitizeUser = (user) => {
  const role = user.role || 'student';
  const base = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role,
    avatar: user.avatar || '',
    bio: user.bio || '',
  };

  if (role === 'student') {
    base.studentProfile = normalizeStudentProfile(user.studentProfile || {});
  } else {
    base.teacherProfile = normalizeTeacherProfile(user.teacherProfile || {});
  }

  return base;
};

const findSafeUserById = async (id) => {
  const dbStatus = getDbStatus();
  if (dbStatus.isConnected) {
    const user = await User.findById(id).select('-password -refreshToken');
    return user ? sanitizeUser(user) : null;
  }

  const user = memoryUsers.find((u) => String(u._id) === String(id));
  if (!user) return null;
  return sanitizeUser(user);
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

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const registerUser = async ({ name, email, password, role = 'student' }) => {
  const normalizedName = String(name || '').trim();
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedName) {
    throw new AppError('Please provide your name', 400);
  }
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new AppError('Please provide a valid email address', 400);
  }

  const pwdCheck = validatePasswordStrength(password);
  if (!pwdCheck.valid) {
    throw new AppError(pwdCheck.message, 400);
  }

  const dbStatus = getDbStatus();
  // Only allow student or teacher during self-registration (admin cannot be self-assigned)
  const assignedRole = PUBLIC_REGISTER_ROLES.includes(String(role).toLowerCase())
    ? String(role).toLowerCase()
    : 'student';

  // Hash password explicitly before creating the user in either store
  const hashedPassword = await hashPassword(password);

  if (dbStatus.isConnected) {
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      throw new AppError('User with this email already exists', 400);
    }

    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password: hashedPassword,
      role: assignedRole,
    });
    return await issueTokenPair(user);
  }

  // Fallback memory store
  const existing = memoryUsers.find((u) => normalizeEmail(u.email) === normalizedEmail);
  if (existing) {
    throw new AppError('User with this email already exists', 400);
  }

  const newUser = {
    _id: `usr_${Date.now()}`,
    name: normalizedName,
    email: normalizedEmail,
    password: hashedPassword,
    role: assignedRole,
    avatar: '',
    bio: '',
    studentProfile: assignedRole === 'student' ? normalizeStudentProfile({}) : null,
    teacherProfile: assignedRole !== 'student' ? normalizeTeacherProfile({}) : null,
    refreshToken: '',
    createdAt: new Date().toISOString(),
  };

  memoryUsers.push(newUser);
  return await issueTokenPair(newUser);
};

const verifyUserCredentials = async ({ email, password }) => {
  const normalizedEmail = normalizeEmail(email);
  const dbStatus = getDbStatus();

  if (dbStatus.isConnected) {
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      throw new AppError('Invalid email or password', 401);
    }
    return user;
  }

  // Fallback store (always verify against bcrypt hash)
  const user = memoryUsers.find((u) => normalizeEmail(u.email) === normalizedEmail);
  if (!user || !(await comparePassword(password, user.password))) {
    throw new AppError('Invalid email or password', 401);
  }

  return user;
};

const initiatePkceLogin = async ({
  email,
  password,
  codeChallenge,
  codeChallengeMethod = 'S256',
}) => {
  if (!codeChallenge || typeof codeChallenge !== 'string' || codeChallenge.trim().length < 43) {
    throw new AppError('Valid PKCE codeChallenge is required', 400);
  }

  if (codeChallengeMethod !== 'S256') {
    throw new AppError('Only PKCE S256 codeChallengeMethod is supported', 400);
  }

  const user = await verifyUserCredentials({ email, password });

  pruneExpiredPkceCodes();

  const code = crypto.randomBytes(32).toString('base64url');
  pkceCodeStore.set(code, {
    userId: String(user._id),
    codeChallenge: codeChallenge.trim(),
    codeChallengeMethod: 'S256',
    expiresAt: Date.now() + PKCE_CODE_TTL_MS,
  });

  return {
    code,
    codeChallengeMethod: 'S256',
    expiresIn: Math.floor(PKCE_CODE_TTL_MS / 1000),
  };
};

const exchangePkceCode = async ({ code, codeVerifier }) => {
  if (!code || !codeVerifier) {
    throw new AppError('PKCE authorization code and codeVerifier are required', 400);
  }

  const verifierStr = String(codeVerifier);
  if (verifierStr.length < 43 || verifierStr.length > 128) {
    throw new AppError('Invalid PKCE codeVerifier length', 400);
  }

  const entry = pkceCodeStore.get(code);
  // Single-use: delete immediately on first attempt
  pkceCodeStore.delete(code);

  if (!entry || Date.now() > entry.expiresAt) {
    throw new AppError('Authorization code is invalid or has expired', 401);
  }

  const expectedChallenge = crypto
    .createHash('sha256')
    .update(verifierStr)
    .digest('base64url');

  const expectedBuf = Buffer.from(expectedChallenge, 'utf8');
  const storedBuf = Buffer.from(entry.codeChallenge, 'utf8');

  if (expectedBuf.length !== storedBuf.length || !crypto.timingSafeEqual(expectedBuf, storedBuf)) {
    throw new AppError('PKCE verification failed: invalid codeVerifier', 401);
  }

  const dbStatus = getDbStatus();
  const userRecord = dbStatus.isConnected
    ? await User.findById(entry.userId)
    : memoryUsers.find((u) => String(u._id) === String(entry.userId));

  if (!userRecord) {
    throw new AppError('User not found', 401);
  }

  return await issueTokenPair(userRecord);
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

const applyProfileUpdates = (targetUser, updates = {}) => {
  if (updates.name !== undefined) {
    const trimmedName = String(updates.name).trim();
    if (!trimmedName) {
      throw new AppError('Name cannot be empty', 400);
    }
    targetUser.name = trimmedName;
  }

  if (updates.bio !== undefined) {
    targetUser.bio = String(updates.bio).trim().slice(0, 500);
  }

  if (updates.avatar !== undefined) {
    targetUser.avatar = String(updates.avatar).trim();
  }

  const role = targetUser.role || 'student';
  if (role === 'student') {
    if (updates.teacherProfile !== undefined) {
      throw new AppError('Students cannot modify teacher profile fields', 403);
    }
    if (updates.studentProfile && typeof updates.studentProfile === 'object') {
      targetUser.studentProfile = normalizeStudentProfile({
        ...(targetUser.studentProfile?.toObject?.() || targetUser.studentProfile || {}),
        ...updates.studentProfile,
      });
    }
  } else {
    if (updates.studentProfile !== undefined) {
      throw new AppError('Teachers/Admins cannot modify student-only profile fields', 403);
    }
    if (updates.teacherProfile && typeof updates.teacherProfile === 'object') {
      targetUser.teacherProfile = normalizeTeacherProfile({
        ...(targetUser.teacherProfile?.toObject?.() || targetUser.teacherProfile || {}),
        ...updates.teacherProfile,
      });
    }
  }
};

const updateUserProfile = async (userId, updates = {}) => {
  const dbStatus = getDbStatus();

  if (dbStatus.isConnected) {
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }
    applyProfileUpdates(user, updates);
    await user.save();
    return sanitizeUser(user);
  }

  const user = memoryUsers.find((u) => String(u._id) === String(userId));
  if (!user) {
    throw new AppError('User not found', 404);
  }
  applyProfileUpdates(user, updates);
  return sanitizeUser(user);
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
          email: normalizeEmail(u.email),
          password: u.password,
          role: u.role,
          avatar: u.avatar,
          bio: u.bio,
          studentProfile: u.studentProfile || undefined,
          teacherProfile: u.teacherProfile || undefined,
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
  initiatePkceLogin,
  exchangePkceCode,
  refreshAuthTokens,
  logoutUser,
  updateUserProfile,
  seedDefaultUsers,
};
