const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Maps 1:1 to the "Request a Consultation" form on the International Patients page
const Consultation = sequelize.define('Consultation', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(150), allowNull: false },
  country: { type: DataTypes.STRING(100), allowNull: false },
  phone: { type: DataTypes.STRING(20), allowNull: false },
  email: { type: DataTypes.STRING(150), allowNull: false },
  treatment: { type: DataTypes.STRING(100), allowNull: false },
  message: { type: DataTypes.TEXT, allowNull: true },
  status: {
    type: DataTypes.ENUM('new', 'reviewing', 'plan_sent', 'closed'),
    defaultValue: 'new'
  }
}, {
  tableName: 'consultations'
});

module.exports = Consultation;
