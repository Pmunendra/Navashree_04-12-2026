/**
 * Manual admin (re)seed:   npm run seed:admin
 *
 * Reads ADMIN_NAME / ADMIN_USERNAME / ADMIN_EMAIL / ADMIN_PASSWORD from your
 * environment (.env locally). Creates the admin if missing; if it already exists,
 * this command RESETS its password to ADMIN_PASSWORD (it is an explicit action).
 * Existing patient/appointment data is never touched.
 */
require('dotenv').config();
const { sequelize, syncDatabase } = require('../models');
const { ensureAdmin } = require('../services/adminBootstrap');

(async () => {
  try {
    await syncDatabase();
    const result = await ensureAdmin({ forceReset: true });

    if (result.status === 'no-admin-no-credentials') {
      console.error('❌ Set ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD (and optionally ADMIN_NAME) in your .env first.');
      process.exit(1);
    }
    console.log(`\n✅ Done (${result.status}). Log in at /admin with username "${process.env.ADMIN_USERNAME}" and the ADMIN_PASSWORD from your environment.\n`);
    await sequelize.close();
    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to seed admin:', err.message);
    process.exit(1);
  }
})();
