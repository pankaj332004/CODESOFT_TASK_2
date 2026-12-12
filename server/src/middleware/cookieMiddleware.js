/**
 * Parses the Cookie request header into req.cookies without external dependencies.
 */
const cookieParser = (req, res, next) => {
  const cookies = {};
  const cookieHeader = req.headers?.cookie;

  if (cookieHeader) {
    cookieHeader.split(';').forEach((pair) => {
      const idx = pair.indexOf('=');
      if (idx === -1) return;
      const key = pair.slice(0, idx).trim();
      const rawValue = pair.slice(idx + 1).trim();
      if (!key) return;
      try {
        cookies[key] = decodeURIComponent(rawValue);
      } catch {
        cookies[key] = rawValue;
      }
    });
  }

  req.cookies = cookies;
  next();
};

module.exports = cookieParser;
