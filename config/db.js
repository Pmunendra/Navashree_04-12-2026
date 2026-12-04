const { Sequelize } = require('sequelize');
const path = require('path');
const fs = require('fs');

// Where the SQLite file lives:
//   - DB_STORAGE (absolute path)  -> use this. On Render, point it at a Persistent Disk, e.g. /var/data/navashree.sqlite
//   - not set                     -> ../database.sqlite (local development default, same as before)
const storage = process.env.DB_STORAGE
  ? path.resolve(process.env.DB_STORAGE)
  : path.join(__dirname, '../database.sqlite');

fs.mkdirSync(path.dirname(storage), { recursive: true });

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage,
  logging: false,
  define: {
    underscored: true,
    timestamps: true
  }
});

sequelize.storagePath = storage;

module.exports = sequelize;
