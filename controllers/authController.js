const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Admin } = require('../models');

// POST /api/auth/login — { username, password } -> { token }
exports.login = async (req, res) => {
  try {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'username and password are required.' });
    }

    if (!process.env.JWT_SECRET) {
      console.error('[AUTH] JWT_SECRET is not configured — cannot issue tokens.');
      return res.status(500).json({ success: false, error: 'Server authentication is not configured.' });
    }

    const admin = await Admin.findOne({ where: { username } });
    if (!admin) {
      console.warn('[AUTH] Login rejected: unknown username.');
      return res.status(401).json({ success: false, error: 'Invalid username or password.' });
    }

    const match = await bcrypt.compare(password, admin.password_hash || '');
    if (!match) {
      console.warn(`[AUTH] Login rejected: wrong password for admin id=${admin.id}.`);
      return res.status(401).json({ success: false, error: 'Invalid username or password.' });
    }

    const token = jwt.sign(
      { id: admin.id, username: admin.username, name: admin.name },
      process.env.JWT_SECRET,
      { algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    console.log(`[AUTH] Login OK for admin id=${admin.id}.`);
    res.json({ success: true, token, admin: { id: admin.id, name: admin.name, username: admin.username, email: admin.email } });
  } catch (err) {
    console.error('[AUTH] Login failed with an unexpected error:', err);
    res.status(500).json({ success: false, error: 'Login failed.' });
  }
};

// GET /api/auth/me — verify token & return current admin (used by the admin panel on load)
// Reads the admin from the database, so a token for a deleted/reset account is rejected.
exports.me = async (req, res) => {
  try {
    const admin = await Admin.findByPk(req.admin.id, { attributes: ['id', 'name', 'username', 'email'] });
    if (!admin) {
      return res.status(401).json({ success: false, error: 'Admin account no longer exists. Please log in again.' });
    }
    res.json({ success: true, admin });
  } catch (err) {
    console.error('[AUTH] /me failed:', err);
    res.status(500).json({ success: false, error: 'Could not load admin profile.' });
  }
};
