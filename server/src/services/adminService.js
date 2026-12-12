const User = require('../models/User');
const Quiz = require('../models/Quiz');
const Result = require('../models/Result');
const AppError = require('../utils/AppError');
const { getDbStatus } = require('../config/db');
const { memoryUsers, sanitizeUser } = require('./authService');
const { memoryQuizzes } = require('./quizService');
const { memoryResults } = require('./resultService');

const VALID_ROLES = ['student', 'teacher', 'admin'];

const getAdminOverview = async () => {
  const dbStatus = getDbStatus();

  if (dbStatus.isConnected) {
    const [users, quizzes, results] = await Promise.all([
      User.find({}).select('-password -refreshToken').sort({ createdAt: -1 }),
      Quiz.find({}).sort({ createdAt: -1 }),
      Result.find({}).sort({ createdAt: -1 }).limit(20),
    ]);

    const roleCounts = users.reduce(
      (acc, u) => {
        const r = u.role || 'student';
        acc[r] = (acc[r] || 0) + 1;
        return acc;
      },
      { student: 0, teacher: 0, admin: 0 }
    );

    const totalAttempts = await Result.countDocuments();

    return {
      stats: {
        totalUsers: users.length,
        roleCounts,
        totalQuizzes: quizzes.length,
        totalAttempts,
        databaseMode: 'MongoDB Atlas',
      },
      recentSubmissions: results.map((r) => ({
        _id: r._id,
        userName: r.userName || 'Guest Learner',
        quizTitle: r.quizTitle,
        mode: r.mode || 'practice',
        score: r.score,
        totalQuestions: r.totalQuestions,
        percentage: r.percentage,
        isExpired: Boolean(r.isExpired),
        submissionReason: r.submissionReason || 'completed',
        createdAt: r.createdAt,
      })),
    };
  }

  // Fallback memory store
  const roleCounts = memoryUsers.reduce(
    (acc, u) => {
      const r = u.role || 'student';
      acc[r] = (acc[r] || 0) + 1;
      return acc;
    },
    { student: 0, teacher: 0, admin: 0 }
  );

  return {
    stats: {
      totalUsers: memoryUsers.length,
      roleCounts,
      totalQuizzes: memoryQuizzes.length,
      totalAttempts: memoryResults.length,
      databaseMode: 'In-Memory Fallback',
    },
    recentSubmissions: memoryResults.slice(0, 20).map((r) => ({
      _id: r._id,
      userName: r.userName || 'Guest Learner',
      quizTitle: r.quizTitle,
      mode: r.mode || 'practice',
      score: r.score,
      totalQuestions: r.totalQuestions,
      percentage: r.percentage,
      isExpired: Boolean(r.isExpired),
      submissionReason: r.submissionReason || 'completed',
      createdAt: r.createdAt,
    })),
  };
};

const listAllUsers = async () => {
  const dbStatus = getDbStatus();

  if (dbStatus.isConnected) {
    const users = await User.find({}).select('-password -refreshToken').sort({ createdAt: -1 });
    return users.map((u) => ({
      ...sanitizeUser(u),
      createdAt: u.createdAt,
    }));
  }

  return memoryUsers.map((u) => ({
    ...sanitizeUser(u),
    createdAt: u.createdAt,
  }));
};

const updateUserRole = async (targetUserId, newRole, actingAdmin) => {
  const normalizedRole = String(newRole || '').toLowerCase().trim();
  if (!VALID_ROLES.includes(normalizedRole)) {
    throw new AppError(`Invalid role. Must be one of: ${VALID_ROLES.join(', ')}`, 400);
  }

  if (String(targetUserId) === String(actingAdmin._id) && normalizedRole !== 'admin') {
    throw new AppError('Admins cannot demote their own active account.', 400);
  }

  const dbStatus = getDbStatus();
  if (dbStatus.isConnected) {
    const updated = await User.findByIdAndUpdate(
      targetUserId,
      { role: normalizedRole },
      { new: true }
    ).select('-password -refreshToken');

    if (!updated) {
      throw new AppError('User not found', 404);
    }

    return sanitizeUser(updated);
  }

  const user = memoryUsers.find((u) => String(u._id) === String(targetUserId));
  if (!user) {
    throw new AppError('User not found', 404);
  }

  user.role = normalizedRole;
  return sanitizeUser(user);
};

const deleteUserAccount = async (targetUserId, actingAdmin) => {
  if (String(targetUserId) === String(actingAdmin._id)) {
    throw new AppError('You cannot delete your own active admin account.', 400);
  }

  const dbStatus = getDbStatus();
  if (dbStatus.isConnected) {
    const deleted = await User.findByIdAndDelete(targetUserId);
    if (!deleted) {
      throw new AppError('User not found', 404);
    }
    return true;
  }

  const idx = memoryUsers.findIndex((u) => String(u._id) === String(targetUserId));
  if (idx === -1) {
    throw new AppError('User not found', 404);
  }

  memoryUsers.splice(idx, 1);
  return true;
};

const listAllQuizzesAdmin = async () => {
  const dbStatus = getDbStatus();
  const list = dbStatus.isConnected
    ? await Quiz.find({}).sort({ createdAt: -1 })
    : [...memoryQuizzes];

  return list.map((q) => {
    const raw = typeof q.toObject === 'function' ? q.toObject() : q;
    return {
      _id: raw._id,
      title: raw.title,
      category: raw.category,
      difficulty: raw.difficulty,
      creatorName: raw.creatorName || 'QuizMaster',
      questionCount: raw.questions?.length || 0,
      isPublic: raw.isPublic !== false,
      assignedCount: raw.assignedEmails?.length || 0,
      hasPasscode: Boolean(raw.accessCode && raw.accessCode.trim()),
      examStartTime: raw.examStartTime || null,
      examEndTime: raw.examEndTime || null,
      createdAt: raw.createdAt,
    };
  });
};

module.exports = {
  getAdminOverview,
  listAllUsers,
  updateUserRole,
  deleteUserAccount,
  listAllQuizzesAdmin,
};
