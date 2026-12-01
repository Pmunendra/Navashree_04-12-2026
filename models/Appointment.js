const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Maps 1:1 to the "Book an Appointment" form on the website
const Appointment = sequelize.define('Appointment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(150), allowNull: false },
  phone: { type: DataTypes.STRING(20), allowNull: false },
  email: { type: DataTypes.STRING(150), allowNull: false },
  department: { type: DataTypes.STRING(100), allowNull: false },
  doctor: { type: DataTypes.STRING(150), allowNull: true },
  preferred_date: { type: DataTypes.DATEONLY, allowNull: true },
  message: { type: DataTypes.TEXT, allowNull: true },
  status: {
    type: DataTypes.ENUM('pending', 'confirmed', 'completed', 'cancelled'),
    defaultValue: 'pending'
  },
  source: { type: DataTypes.STRING(50), defaultValue: 'website' }
}, {
  tableName: 'appointments'
});

module.exports = Appointment;
