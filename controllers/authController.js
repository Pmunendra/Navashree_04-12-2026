const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Admin } = require('../models');

// POST /api/auth/login — { username, password } -> { token }
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'username and password are required.' });
    }

    const admin = await Admin.findOne({ where: { username } });
    if (!admin) return res.status(401).json({ success: false, error: 'Invalid username or password.' });

    const match = await bcrypt.compare(password, admin.password_hash);
    if (!match) return res.status(401).json({ success: false, error: 'Invalid username or password.' });

    const token = jwt.sign(
      { id: admin.id, username: admin.username, name: admin.name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({ success: true, token, admin: { id: admin.id, name: admin.name, username: admin.username, email: admin.email } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Login failed.' });
  }
};

// GET /api/auth/me — verify token & return current admin (used by the admin panel on load)
exports.me = async (req, res) => {
  res.json({ success: true, admin: req.admin });
};
