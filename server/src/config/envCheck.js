/**
 * Verifies required JWT credentials in environment variables on server startup.
 */
const verifyJwtEnv = () => {
  const accessSecret = (process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || '').trim();
  const refreshSecret = (
    process.env.JWT_REFRESH_SECRET ||
    process.env.JWT_REFRESH_TOKEN ||
    process.env.JWT_SECRET ||
    ''
  ).trim();

  const missing = [];
  if (!accessSecret) missing.push('JWT_ACCESS_SECRET (or JWT_SECRET)');
  if (!refreshSecret) missing.push('JWT_REFRESH_SECRET (or JWT_SECRET)');

  if (missing.length > 0) {
    const message = `Missing JWT credentials in server/.env: ${missing.join(', ')}`;
    if (process.env.NODE_ENV === 'production') {
      throw new Error(message);
    }
    console.warn(`⚠️  ${message}. Falling back to development defaults.`);
    return { valid: false, missing, usingSeparateSecrets: false };
  }

  const usingSeparateSecrets =
    Boolean(process.env.JWT_ACCESS_SECRET && process.env.JWT_REFRESH_SECRET) &&
    accessSecret !== refreshSecret;

  if (accessSecret.length < 16 || refreshSecret.length < 16) {
    console.warn('⚠️  JWT secrets in server/.env are shorter than recommended (16+ characters).');
  }

  console.log(
    `🔐 JWT Env Verified: ${
      usingSeparateSecrets ? 'Separate Access & Refresh Secrets loaded' : 'Shared JWT_SECRET loaded'
    }`
  );

  return {
    valid: true,
    missing: [],
    usingSeparateSecrets,
    accessExpiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d',
  };
};

module.exports = { verifyJwtEnv };
