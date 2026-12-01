const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Maps 1:1 to the "Send Us a Message" form on the Contact Us page
const ContactMessage = sequelize.define('ContactMessage', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(150), allowNull: false },
  email: { type: DataTypes.STRING(150), allowNull: false },
  phone: { type: DataTypes.STRING(20), allowNull: false },
  message: { type: DataTypes.TEXT, allowNull: false },
  status: {
    type: DataTypes.ENUM('new', 'in_progress', 'resolved'),
    defaultValue: 'new'
  }
}, {
  tableName: 'contact_messages'
});

module.exports = ContactMessage;
