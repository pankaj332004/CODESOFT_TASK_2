const bcrypt = require('bcryptjs');

const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;

/**
 * Validates that a password has at least 6 chars, 1 uppercase, 1 lowercase,
 * 1 number, and 1 special character.
 */
const validatePasswordStrength = (password) => {
  const pwd = typeof password === 'string' ? password : '';

  if (pwd.length < 6) {
    return { valid: false, message: 'Password must be at least 6 characters long' };
  }
  if (!/[A-Z]/.test(pwd)) {
    return { valid: false, message: 'Password must include at least one uppercase letter (A-Z)' };
  }
  if (!/[a-z]/.test(pwd)) {
    return { valid: false, message: 'Password must include at least one lowercase letter (a-z)' };
  }
  if (!/[0-9]/.test(pwd)) {
    return { valid: false, message: 'Password must include at least one number (0-9)' };
  }
  if (!/[^A-Za-z0-9\s]/.test(pwd)) {
    return {
      valid: false,
      message: 'Password must include at least one special character (e.g. @, #, $, !, %)',
    };
  }

  return { valid: true, message: '' };
};

/**
 * Hashes a plain-text password using bcrypt with a per-password salt.
 */
const hashPassword = async (plainPassword) => {
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  return await bcrypt.hash(String(plainPassword), salt);
};

/**
 * Synchronous bcrypt password hash helper for startup seed records.
 */
const hashPasswordSync = (plainPassword) => {
  const salt = bcrypt.genSaltSync(SALT_ROUNDS);
  return bcrypt.hashSync(String(plainPassword), salt);
};

/**
 * Compares a plain-text password against a stored bcrypt hash.
 */
const comparePassword = async (plainPassword, hashedPassword) => {
  if (!plainPassword || !hashedPassword) return false;
  return await bcrypt.compare(String(plainPassword), String(hashedPassword));
};

module.exports = {
  validatePasswordStrength,
  hashPassword,
  hashPasswordSync,
  comparePassword,
};
