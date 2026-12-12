const mongoose = require('mongoose');
const { hashPassword, comparePassword } = require('../utils/passwordUtils');

const studentProfileSchema = new mongoose.Schema(
  {
    gradeOrBatch: { type: String, default: '', trim: true },
    rollNumber: { type: String, default: '', trim: true },
    institution: { type: String, default: '', trim: true },
    preferredSubjects: { type: String, default: '', trim: true },
    learningGoals: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const teacherProfileSchema = new mongoose.Schema(
  {
    department: { type: String, default: '', trim: true },
    subjectExpertise: { type: String, default: '', trim: true },
    qualification: { type: String, default: '', trim: true },
    experienceYears: { type: Number, default: 0, min: 0 },
    institution: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide your name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please provide your email'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: 6,
      select: false,
    },
    avatar: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    role: {
      type: String,
      enum: ['student', 'teacher', 'admin'],
      default: 'student',
    },
    studentProfile: {
      type: studentProfileSchema,
      default: () => ({}),
    },
    teacherProfile: {
      type: teacherProfileSchema,
      default: () => ({}),
    },
    refreshToken: {
      type: String,
      default: '',
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await hashPassword(this.password);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await comparePassword(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
