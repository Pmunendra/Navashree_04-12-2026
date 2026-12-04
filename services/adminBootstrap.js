/**
 * Safe, idempotent admin seeding. Used at server start and by `npm run seed:admin`.
 *
 * Rules:
 *  - Credentials come ONLY from environment variables (ADMIN_NAME, ADMIN_USERNAME,
 *    ADMIN_EMAIL, ADMIN_PASSWORD). Nothing is hardcoded.
 *  - Creates the admin only if that username does not exist yet -> never duplicates.
 *  - NEVER overwrites an existing admin's password on a normal start.
 *  - Password is changed only when ADMIN_FORCE_RESET=true (or `npm run seed:admin`).
 *  - Hashes with bcryptjs. Never logs passwords or hashes.
 */
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const { isProduction } = require('../config/env');

const BCRYPT_ROUNDS = 12;
const WEAK_PASSWORDS = ['admin', 'admin123', 'admin1234', 'password', 'password123', '12345678', 'changeme'];

function assertPasswordAcceptable(password) {
  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters.');
  }
  if (isProduction() && WEAK_PASSWORDS.includes(password.toLowerCase())) {
    throw new Error('ADMIN_PASSWORD is too weak for production. Choose a strong, unique password.');
  }
}

async function ensureAdmin({ forceReset = process.env.ADMIN_FORCE_RESET === 'true' } = {}) {
  const name = (process.env.ADMIN_NAME || 'Administrator').trim();
  const username = (process.env.ADMIN_USERNAME || '').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim();
  const password = process.env.ADMIN_PASSWORD || '';
  const adminCount = await Admin.count();

  if (!username || !email || !password) {
    if (adminCount === 0) return { status: 'no-admin-no-credentials' };
    console.log(`ℹ️  [ADMIN] ADMIN_* variables not set — keeping ${adminCount} existing admin account(s) untouched.`);
    return { status: 'existing' };
  }

  const existing = await Admin.findOne({ where: { username } });

  if (!existing) {
    assertPasswordAcceptable(password);
    const emailOwner = await Admin.findOne({ where: { email } });
    if (emailOwner) {
      throw new Error(`ADMIN_EMAIL is already used by admin "${emailOwner.username}". Use that username or a different email.`);
    }
    await Admin.create({ name, username, email, password_hash: await bcrypt.hash(password, BCRYPT_ROUNDS) });
    console.log(`✅ [ADMIN] Admin "${username}" created.`);
    return { status: 'created' };
  }

  if (forceReset) {
    assertPasswordAcceptable(password);
    existing.name = name;
    existing.email = email;
    existing.password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    await existing.save();
    console.warn(`⚠️  [ADMIN] Password for "${username}" was RESET from ADMIN_PASSWORD. Remove ADMIN_FORCE_RESET now.`);
    return { status: 'password-reset' };
  }

  console.log(`ℹ️  [ADMIN] Admin "${username}" already exists — left unchanged.`);
  return { status: 'exists' };
}

module.exports = { ensureAdmin };
