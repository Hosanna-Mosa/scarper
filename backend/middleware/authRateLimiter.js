// Lightweight in-memory rate-limiter for authentication endpoints
const attempts = new Map();

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5;

const authRateLimiter = (req, res, next) => {
  const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
  const now = Date.now();

  let userRecord = attempts.get(ip);

  if (!userRecord) {
    userRecord = { count: 1, startTime: now };
    attempts.set(ip, userRecord);
    return next();
  }

  // Reset window if 15 minutes passed
  if (now - userRecord.startTime > WINDOW_MS) {
    userRecord.count = 1;
    userRecord.startTime = now;
    attempts.set(ip, userRecord);
    return next();
  }

  userRecord.count += 1;

  if (userRecord.count > MAX_ATTEMPTS) {
    const retryAfterMins = Math.ceil((WINDOW_MS - (now - userRecord.startTime)) / (60 * 1000));
    console.warn(`[SECURITY] Auth rate limit exceeded for IP: ${ip}`);
    return res.status(429).json({
      success: false,
      message: `Too many authentication attempts. Please try again after ${retryAfterMins} minutes.`
    });
  }

  next();
};

module.exports = authRateLimiter;
