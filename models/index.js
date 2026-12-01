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
  console.log('✅ SQLite connection established.');

  await sequelize.sync({ alter: true });

  console.log('✅ All tables created successfully.');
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
