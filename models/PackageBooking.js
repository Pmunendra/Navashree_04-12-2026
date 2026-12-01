const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Maps 1:1 to the "Book a Health Package" form (separate from doctor appointments)
const PackageBooking = sequelize.define('PackageBooking', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  package_name: { type: DataTypes.STRING(150), allowNull: false },
  package_price: { type: DataTypes.STRING(30), allowNull: true },
  name: { type: DataTypes.STRING(150), allowNull: false },
  phone: { type: DataTypes.STRING(20), allowNull: false },
  email: { type: DataTypes.STRING(150), allowNull: false },
  preferred_date: { type: DataTypes.DATEONLY, allowNull: true },
  time_slot: { type: DataTypes.STRING(50), allowNull: true },
  collection_mode: { type: DataTypes.STRING(50), allowNull: true }, // "Visit Hospital" / "Home Sample Collection"
  address: { type: DataTypes.TEXT, allowNull: true },
  status: {
    type: DataTypes.ENUM('pending', 'confirmed', 'completed', 'cancelled'),
    defaultValue: 'pending'
  }
}, {
  tableName: 'package_bookings'
});

module.exports = PackageBooking;
