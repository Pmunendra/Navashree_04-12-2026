const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Covers Careers applications, Research collaboration enquiries, and Event
// registration interest — all share the same "quick apply" form shape.
const CareerApplication = sequelize.define('CareerApplication', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  subject: { type: DataTypes.STRING(200), allowNull: false }, // e.g. job title / event name
  category: {
    type: DataTypes.ENUM('career', 'research', 'event'),
    defaultValue: 'career'
  },
  name: { type: DataTypes.STRING(150), allowNull: false },
  phone: { type: DataTypes.STRING(20), allowNull: false },
  email: { type: DataTypes.STRING(150), allowNull: false },
  message: { type: DataTypes.TEXT, allowNull: true },
  status: {
    type: DataTypes.ENUM('new', 'shortlisted', 'rejected', 'closed'),
    defaultValue: 'new'
  }
}, {
  tableName: 'career_applications'
});

module.exports = CareerApplication;
