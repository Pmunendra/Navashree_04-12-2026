/**
 * Run this once after setting up your .env file:
 *    npm run seed:admin
 *
 * It creates (or updates the password of) the admin login used for the
 * admin panel at http://localhost:5000/admin, based on the ADMIN_* values
 * in your .env file.
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { sequelize, Admin } = require('../models');

(async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });

    const { ADMIN_NAME, ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    if (!ADMIN_USERNAME || !ADMIN_PASSWORD || !ADMIN_EMAIL) {
      console.error('❌ Please set ADMIN_NAME, ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD in your .env file first.');
      process.exit(1);
    }

    const password_hash = await bcrypt.hash(ADMIN_PASSWORD, 10);

    const [admin, created] = await Admin.findOrCreate({
      where: { username: ADMIN_USERNAME },
      defaults: { name: ADMIN_NAME || 'Admin', email: ADMIN_EMAIL, password_hash }
    });

    if (!created) {
      admin.name = ADMIN_NAME || admin.name;
      admin.email = ADMIN_EMAIL;
      admin.password_hash = password_hash;
      await admin.save();
      console.log(`✅ Admin "${ADMIN_USERNAME}" already existed — password/details updated.`);
    } else {
      console.log(`✅ Admin "${ADMIN_USERNAME}" created successfully.`);
    }

    console.log(`\nYou can now log in at /admin with:\n  Username: ${ADMIN_USERNAME}\n  Password: (the one in your .env file)\n`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to seed admin:', err.message);
    process.exit(1);
  }
})();
