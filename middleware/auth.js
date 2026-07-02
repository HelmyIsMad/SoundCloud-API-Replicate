const jwt = require('jsonwebtoken');

// Strict auth — rejects unauthenticated requests with 401
const auth = (req, res, next) => {
  const authHeader = req.header('Authorization') || req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    req.user = decoded; // decoded will contain { userId: ... }
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Optional auth — silently attaches req.user if a valid token is present,
// otherwise continues without rejecting the request
const optionalAuth = (req, res, next) => {
  const authHeader = req.header('Authorization') || req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
      req.user = decoded;
    } catch {
      // Invalid/expired token — silently ignore for optional auth
    }
  }

  next();
};

module.exports = auth;
module.exports.optionalAuth = optionalAuth;

