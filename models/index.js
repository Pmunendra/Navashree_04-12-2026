const sequelize = require('../config/db');

const Appointment = require('./Appointment');
const PackageBooking = require('./PackageBooking');
const ContactMessage = require('./ContactMessage');
const Consultation = require('./Consultation');
const CareerApplication = require('./CareerApplication');
const Admin = require('./Admin');

// No foreign-key relationships are needed between these tables — each form
// on the website maps to exactly one independent table. Sequelize will
// CREATE TABLE (with all the columns defined in each model) the first time
// this runs, and non-destructively ALTER TABLE if you add new columns later.
// async function syncDatabase() {
//   await sequelize.authenticate();
//   console.log('✅ MySQL connection established.');
//   await sequelize.sync({ alter: true });
//   console.log('✅ All tables are in sync (appointments, package_bookings, contact_messages, consultations, career_applications, admins).');
// }
async function syncDatabase() {
  await sequelize.authenticate();
  console.log(`✅ SQLite connection established (${sequelize.storagePath}).`);

  if (process.env.DB_SYNC_ALTER === 'true') {
    // Opt-in schema migration. On SQLite, alter:true rebuilds each table by copying rows,
    // so it is NOT run on every boot — and a file backup is taken first.
    const fs = require('fs');
    if (fs.existsSync(sequelize.storagePath)) {
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backup = `${sequelize.storagePath}.bak-${stamp}`;
      fs.copyFileSync(sequelize.storagePath, backup);
      console.log(`💾 Database backup written: ${backup}`);
    }
    await sequelize.sync({ alter: true });
    console.log('✅ Tables synced with alter (DB_SYNC_ALTER=true). Remove this flag after this run.');
  } else {
    // Safe default: creates MISSING tables only; never alters or drops existing ones.
    await sequelize.sync();
    console.log('✅ Tables verified (create-if-missing; existing data untouched).');
  }
}

module.exports = {
  sequelize,
  Appointment,
  PackageBooking,
  ContactMessage,
  Consultation,
  CareerApplication,
  Admin,
  syncDatabase
};
