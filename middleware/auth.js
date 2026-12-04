const jwt = require('jsonwebtoken');

// Protects admin-only routes. Expects: Authorization: Bearer <token>
module.exports = function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ success: false, error: 'Missing authorization token.' });
  }

  if (!process.env.JWT_SECRET) {
    console.error('[AUTH] JWT_SECRET is not configured — cannot verify tokens.');
    return res.status(500).json({ success: false, error: 'Server authentication is not configured.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.admin = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Invalid or expired token.' });
  }
};
