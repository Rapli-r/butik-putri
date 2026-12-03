// Koneksi ke MySQL (XAMPP / MySQL biasa). Nilai bawaan cocok untuk XAMPP.
require('dotenv').config();
const mysql = require('mysql2/promise');

const config = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'butik_putri'
};

if (process.env.DB_SSL === 'true') {
  config.ssl = {
    minVersion: 'TLSv1.2',
    rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false'
  };
}

const pool = mysql.createPool({
  ...config,
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONN_LIMIT) || 10,
  enableKeepAlive: true
});

// Pesan error yang mudah dipahami pemula
function jelaskanError(e) {
  if (e.code === 'ECONNREFUSED') return 'MySQL belum berjalan. Buka XAMPP Control Panel lalu klik Start pada MySQL.';
  if (e.code === 'ER_ACCESS_DENIED_ERROR') return 'User/password MySQL salah. Isi DB_USER dan DB_PASSWORD di file .env.';
  if (e.code === 'ER_BAD_DB_ERROR') return `Database "${config.database}" belum ada. Jalankan: npm run setup-db`;
  if (e.code === 'ER_NO_SUCH_TABLE') return 'Tabel belum dibuat. Jalankan: npm run setup-db';
  return e.message;
}

module.exports = { pool, config, jelaskanError };
