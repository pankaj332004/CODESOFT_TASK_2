const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const authRoutes = require('./routes/authRoutes');
const quizRoutes = require('./routes/quizRoutes');
const resultRoutes = require('./routes/resultRoutes');
const aiQuizRoutes = require('./routes/aiQuizRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notFound = require('./middleware/notFoundMiddleware');
const errorHandler = require('./middleware/errorMiddleware');
const cookieParser = require('./middleware/cookieMiddleware');
const { apiRateLimiter } = require('./middleware/rateLimitMiddleware');

const app = express();
app.set('trust proxy', 1);

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    // Echo origin for local dev / configured client so HttpOnly cookies work cleanly
    const allowedOrigin = origin || process.env.CLIENT_URL || 'http://localhost:5173';
    callback(null, allowedOrigin);
  },
  credentials: true,
}));
app.use(cookieParser);
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

const { getDbStatus } = require('./config/db');
const mongoose = require('mongoose');
const successResponse = require('./utils/successResponse');

// Health check endpoint
app.get('/api/health', (req, res) => {
  const db = getDbStatus();
  return successResponse(res, {
    statusCode: 200,
    message: 'API is healthy',
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'Online Quiz Maker API',
      database: {
        connected: db.isConnected,
        mode: db.isConnected ? 'MongoDB Atlas' : 'In-Memory Fallback',
        host: db.isConnected ? mongoose.connection.host : null,
      },
    },
  });
});

// API Rate Limiter & Routes
app.use('/api', apiRateLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/results', resultRoutes);
app.use('/api/ai-quizzes', aiQuizRoutes);
app.use('/api/admin', adminRoutes);

// Error Handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
