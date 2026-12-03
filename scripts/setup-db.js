// Membuat database + tabel + data awal di MySQL.
//   npm run setup-db   -> buat database & tabel, isi data awal (jika masih kosong)
//   npm run reset-db   -> HAPUS semua tabel, buat ulang, isi data awal
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const { config, jelaskanError } = require('../db');

const PRODUK = [
  ['P001', 'Kemeja Putih',       'Kemeja', 'Putih',     'Katun Poplin',     'S,M,L,XL', 149000, 12],
  ['P002', 'Kemeja Biru Muda',   'Kemeja', 'Biru muda', 'Katun Oxford',     'S,M,L,XL', 159000, 8],
  ['P003', 'Celana Kulot Hitam', 'Celana', 'Hitam',     'Katun Twill',      'S,M,L,XL', 129000, 15],
  ['P004', 'Celana Kulot Krem',  'Celana', 'Krem',      'Katun Twill',      'S,M,L,XL', 129000, 10],
  ['P005', 'Rok Plisket Hitam',  'Rok',    'Hitam',     'Plisket Satin',    'S,M,L,XL', 119000, 9],
  ['P006', 'Kaos Polos Putih',   'Kaos',   'Putih',     'Katun Combed 30s', 'S,M,L,XL', 79000, 20]
];

// [produk_a, produk_b, bobot]  (sisi Graph; bobot 3 = sangat cocok)
const RELASI = [
  ['P001', 'P003', 3], ['P001', 'P005', 3], ['P001', 'P004', 2],
  ['P002', 'P004', 3], ['P002', 'P005', 2], ['P002', 'P003', 2],
  ['P003', 'P006', 3], ['P004', 'P006', 2], ['P005', 'P006', 2]
];

async function main() {
  const { database, ...tanpaDb } = config;
  const db = await mysql.createConnection({ ...tanpaDb, multipleStatements: true, charset: 'utf8mb4' });

  if (process.argv.includes('--reset')) {
    console.log('Menghapus database lama...');
    await db.query(`DROP DATABASE IF EXISTS \`${database}\``);
  }

  console.log(`Membuat database "${database}"...`);
  await db.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4`);
  await db.query(`USE \`${database}\``);

  console.log('Membuat tabel...');
  await db.query(fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8'));

  const [[u]] = await db.query('SELECT COUNT(*) AS n FROM users');
  if (u.n === 0) {
    console.log('Mengisi akun demo...');
    const akun = [
      ['Ibu Putri (Admin)', 'admin@butikputri.id', '081200000001', 'admin123', 'admin'],
      ['Pelanggan Contoh', 'pelanggan@contoh.com', '081200000002', 'pelanggan123', 'pelanggan']
    ];
    for (const [nama, email, wa, pass, role] of akun) {
      await db.query(
        'INSERT INTO users (nama, email, whatsapp, password_hash, role) VALUES (?,?,?,?,?)',
        [nama, email, wa, await bcrypt.hash(pass, 10), role]);
    }
  }

  const [[p]] = await db.query('SELECT COUNT(*) AS n FROM products');
  if (p.n === 0) {
    console.log('Mengisi produk & relasi padu padan...');
    for (const r of PRODUK) {
      await db.query('INSERT INTO products (id, nama, kategori, warna, bahan, ukuran, harga, stok) VALUES (?,?,?,?,?,?,?,?)', r);
    }
    for (const r of RELASI) {
      await db.query('INSERT INTO product_relations (produk_a, produk_b, bobot) VALUES (?,?,?)', r);
    }
  }

  console.log('Selesai. Database siap dipakai.');
  await db.end();
}

main().catch((e) => { console.error('Gagal:', jelaskanError(e)); process.exit(1); });
