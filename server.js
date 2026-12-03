require('dotenv').config();
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const path = require('path');
const { pool, jelaskanError } = require('./db');
const { muat, pastikanSiap, S } = require('./structures/store');

const app = express();
const PORT = process.env.PORT || 80;
const SECRET = process.env.JWT_SECRET || 'rahasia-dev-ganti-di-env';
const ONGKIR = 15000; // ongkos kirim tetap (sama dengan di public/js/app.js)
const ALUR_STATUS = { Baru: 'Diproses', Diproses: 'Dikirim', Dikirim: 'Selesai' };
const METODE = ['Transfer Bank', 'QRIS', 'COD (Bayar di Tempat)'];
const CACHE_TTL_MS = process.env.VERCEL ? 10_000 : Infinity;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Helper ----------
class ErrBisnis extends Error {
  constructor(pesan, status = 400) { super(pesan); this.status = status; }
}
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Pastikan struktur data in-memory terisi saat cold start serverless (Vercel)
app.use('/api', h(async (req, res, next) => {
  await pastikanSiap(CACHE_TTL_MS);
  next();
}));

const kirimProduk = (p) => ({ ...p, ukuran: String(p.ukuran || '').split(',').filter(Boolean) });
const nomorPesanan = (id) => 'BP' + String(id).padStart(4, '0');
const userPublik = (u) => ({ id: u.id, nama: u.nama, email: u.email, whatsapp: u.whatsapp, role: u.role });

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new ErrBisnis('Silakan masuk terlebih dahulu', 401));
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    next(new ErrBisnis('Sesi berakhir, silakan masuk lagi', 401));
  }
}
function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') return next(new ErrBisnis('Halaman ini hanya untuk admin', 403));
  next();
}

// ---------- Auth ----------
app.post('/api/auth/register', h(async (req, res) => {
  const nama = String(req.body.nama || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const whatsapp = String(req.body.whatsapp || '').trim();
  const password = String(req.body.password || '');
  if (!nama || !email || !whatsapp || !password) throw new ErrBisnis('Semua kolom wajib diisi');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErrBisnis('Format email tidak benar');
  if (password.length < 6) throw new ErrBisnis('Kata sandi minimal 6 karakter');

  const [ada] = await pool.query('SELECT 1 FROM users WHERE email = ?', [email]);
  if (ada.length > 0) throw new ErrBisnis('Email sudah terdaftar', 409);

  const hash = await bcrypt.hash(password, 10);
  const [hasil] = await pool.query(
    "INSERT INTO users (nama, email, whatsapp, password_hash, role) VALUES (?,?,?,?,'pelanggan')",
    [nama, email, whatsapp, hash]);
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [hasil.insertId]);
  const user = userPublik(rows[0]);
  res.status(201).json({ token: jwt.sign(user, SECRET, { expiresIn: '7d' }), user });
}));

app.post('/api/auth/login', h(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  if (!rows[0] || !(await bcrypt.compare(password, rows[0].password_hash))) {
    throw new ErrBisnis('Email atau kata sandi salah', 401);
  }
  const user = userPublik(rows[0]);
  res.json({ token: jwt.sign(user, SECRET, { expiresIn: '7d' }), user });
}));

// ---------- Katalog, detail, rekomendasi (Dictionary of List + Graph) ----------
app.get('/api/kategori', h(async (req, res) => {
  const [rows] = await pool.query('SELECT nama FROM categories ORDER BY id ASC');
  res.json(rows.map((r) => r.nama));
}));

app.get('/api/produk', (req, res) => {
  const { kategori } = req.query;
  const { catalog } = S();
  const daftar = kategori ? catalog.tampilPerKategori(kategori) : catalog.semuaProduk();
  res.json(daftar.map(kirimProduk));
});

app.get('/api/produk/:id', (req, res) => {
  const { catalog, graph } = S();
  const p = catalog.cariById(req.params.id);
  if (!p) throw new ErrBisnis('Produk tidak ditemukan', 404);
  const rekomendasi = graph.lihatRekomendasi(p.id)
    .map((r) => ({ ...kirimProduk(catalog.cariById(r.id)), bobot: r.bobot }));
  res.json({ ...kirimProduk(p), rekomendasi });
});

// ---------- Pencarian (Trie) ----------
app.get('/api/cari/saran', (req, res) => {
  const kata = String(req.query.q || '').trim().toLowerCase().split(/\s+/).pop();
  if (!kata) return res.json([]);
  const saran = S().trie.cariAwalan(kata).slice(0, 8).map((x) => x.kata);
  res.json(saran);
});

app.get('/api/cari', (req, res) => {
  const kataKunci = String(req.query.q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (kataKunci.length === 0) return res.json([]);
  const { trie, catalog } = S();

  // Tiap kata dicari lewat Trie (cari awalan), lalu hasilnya diiriskan
  let ids = null;
  for (const kata of kataKunci) {
    const cocok = new Set(trie.cariAwalan(kata).flatMap((x) => x.daftar_id_produk));
    ids = ids === null ? cocok : new Set([...ids].filter((id) => cocok.has(id)));
  }
  res.json([...ids].sort().map((id) => kirimProduk(catalog.cariById(id))));
});

// ---------- Pesanan pelanggan ----------
app.post('/api/pesanan', auth, h(async (req, res) => {
  const nama = String(req.body.nama || '').trim();
  const whatsapp = String(req.body.whatsapp || '').trim();
  const alamat = String(req.body.alamat || '').trim();
  const metode = String(req.body.metode || '');
  const items = Array.isArray(req.body.items) ? req.body.items : [];

  if (!nama || !whatsapp || !alamat) throw new ErrBisnis('Nama, nomor WhatsApp, dan alamat wajib diisi');
  if (!METODE.includes(metode)) throw new ErrBisnis('Pilih metode pembayaran');
  if (items.length === 0) throw new ErrBisnis('Tidak ada produk yang dipilih');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let subtotal = 0;
    const baris = [];

    for (const it of items) {
      const jumlah = Number(it.jumlah);
      if (!Number.isInteger(jumlah) || jumlah < 1) throw new ErrBisnis('Jumlah tidak valid');
      const [rows] = await conn.query('SELECT * FROM products WHERE id = ? FOR UPDATE', [it.produk_id]);
      const p = rows[0];
      if (!p) throw new ErrBisnis('Produk ' + it.produk_id + ' tidak ditemukan');
      if (!p.ukuran.split(',').includes(it.ukuran)) throw new ErrBisnis('Ukuran ' + it.ukuran + ' tidak tersedia untuk ' + p.nama);
      if (jumlah > p.stok) throw new ErrBisnis('Stok ' + p.nama + ' tidak cukup (sisa ' + p.stok + ')');
      await conn.query('UPDATE products SET stok = stok - ? WHERE id = ?', [jumlah, p.id]);
      subtotal += p.harga * jumlah;
      baris.push({ p, ukuran: it.ukuran, jumlah });
    }

    const total = subtotal + ONGKIR;
    // Nomor sementara yang unik, lalu diganti BP0001, BP0002, ... sesuai id pesanan
    const sementara = 'TMP' + crypto.randomBytes(6).toString('hex');
    const [ins] = await conn.query(
      `INSERT INTO orders (nomor, user_id, nama, whatsapp, alamat, metode, subtotal, ongkir, total, status)
       VALUES (?,?,?,?,?,?,?,?,?,'Baru')`,
      [sementara, req.user.id, nama, whatsapp, alamat, metode, subtotal, ONGKIR, total]);
    const id = ins.insertId;
    const nomor = nomorPesanan(id);
    await conn.query('UPDATE orders SET nomor = ? WHERE id = ?', [nomor, id]);

    for (const b of baris) {
      await conn.query(
        `INSERT INTO order_items (order_id, produk_id, nama_produk, ukuran, jumlah, harga)
         VALUES (?,?,?,?,?,?)`, [id, b.p.id, b.p.nama, b.ukuran, b.jumlah, b.p.harga]);
    }
    await conn.query("INSERT INTO order_status_history (order_id, status) VALUES (?, 'Baru')", [id]);
    await conn.commit();
    await muat(); // stok berubah -> segarkan struktur data
    res.status(201).json({ nomor });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}));

// ---------- Admin: pesanan ----------
app.get('/api/admin/pesanan', auth, adminOnly, h(async (req, res) => {
  const status = req.query.status || null;
  const [rows] = await pool.query(
    `SELECT o.id, o.nomor, o.nama, o.status, o.total, o.created_at,
       (SELECT CAST(GROUP_CONCAT(CONCAT(i.nama_produk, ' (', i.ukuran, ') x', i.jumlah) ORDER BY i.id SEPARATOR ', ') AS CHAR)
          FROM order_items i WHERE i.order_id = o.id) AS produk
     FROM orders o
     WHERE (? IS NULL OR o.status = ?)
     ORDER BY o.created_at DESC, o.id DESC`, [status, status]);
  const [baru] = await pool.query("SELECT COUNT(*) AS n FROM orders WHERE status = 'Baru'");
  res.json({ pesanan: rows, jumlahBaru: Number(baru[0].n) });
}));

app.get('/api/admin/pesanan/:id', auth, adminOnly, h(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
  if (!rows[0]) throw new ErrBisnis('Pesanan tidak ditemukan', 404);
  const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ? ORDER BY id', [id]);
  const [riwayat] = await pool.query(
    'SELECT status, created_at FROM order_status_history WHERE order_id = ? ORDER BY id', [id]);
  res.json({ pesanan: rows[0], items, riwayat });
}));

app.patch('/api/admin/pesanan/:id/status', auth, adminOnly, h(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
  const o = rows[0];
  if (!o) throw new ErrBisnis('Pesanan tidak ditemukan', 404);
  const berikutnya = ALUR_STATUS[o.status];
  if (!berikutnya) throw new ErrBisnis('Pesanan sudah selesai');
  if (req.body.status !== berikutnya) throw new ErrBisnis('Status berikutnya harus ' + berikutnya);

  const resi = berikutnya === 'Dikirim' ? (String(req.body.no_resi || '').trim() || null) : o.no_resi;
  await pool.query('UPDATE orders SET status = ?, no_resi = ? WHERE id = ?', [berikutnya, resi, id]);
  await pool.query('INSERT INTO order_status_history (order_id, status) VALUES (?,?)', [id, berikutnya]);
  res.json({ status: berikutnya });
}));

// ---------- Admin: kategori ----------
app.get('/api/admin/kategori', auth, adminOnly, h(async (req, res) => {
  const [rows] = await pool.query('SELECT id, nama FROM categories ORDER BY nama ASC');
  res.json(rows);
}));

app.post('/api/admin/kategori', auth, adminOnly, h(async (req, res) => {
  const raw = String(req.body.nama || '').trim();
  if (!raw) throw new ErrBisnis('Nama kategori wajib diisi');
  const nama = raw.charAt(0).toUpperCase() + raw.slice(1);

  const [ada] = await pool.query('SELECT id, nama FROM categories WHERE LOWER(nama) = LOWER(?)', [nama]);
  if (ada.length > 0) return res.json(ada[0]);

  const [ins] = await pool.query('INSERT INTO categories (nama) VALUES (?)', [nama]);
  res.status(201).json({ id: ins.insertId, nama });
}));

// ---------- Admin: produk, stok, padu padan ----------
function bersihkanProduk(b) {
  const nama = String(b.nama || '').trim();
  const kategori_id = Number(b.kategori_id) || null;
  let kategori = String(b.kategori || '').trim();
  if (kategori) kategori = kategori.charAt(0).toUpperCase() + kategori.slice(1);
  const harga = Number(b.harga);
  const stok = Number(b.stok);
  const ukuran = (Array.isArray(b.ukuran) ? b.ukuran : []).filter((u) => ['S', 'M', 'L', 'XL'].includes(u));

  if (!nama || (!kategori_id && !kategori)) throw new ErrBisnis('Nama dan kategori wajib diisi');
  if (!Number.isInteger(harga) || harga < 0) throw new ErrBisnis('Harga harus berupa angka bulat');
  if (!Number.isInteger(stok) || stok < 0) throw new ErrBisnis('Stok harus berupa angka bulat');
  if (ukuran.length === 0) throw new ErrBisnis('Pilih minimal satu ukuran');

  const relasi = (Array.isArray(b.relasi) ? b.relasi : [])
    .map((r) => ({ id: String(r.id), bobot: Number(r.bobot) }))
    .filter((r) => [1, 2, 3].includes(r.bobot));

  return {
    nama, kategori_id, kategori, harga, stok,
    warna: String(b.warna || '').trim(),
    bahan: String(b.bahan || '').trim(),
    ukuran: ukuran.join(','),
    foto_url: String(b.foto_url || '').trim() || null,
    relasi
  };
}

async function pastikanKategori(conn, kategoriId, kategoriNama) {
  if (kategoriId) {
    const [rows] = await conn.query('SELECT id, nama FROM categories WHERE id = ?', [kategoriId]);
    if (rows[0]) return rows[0];
  }
  if (!kategoriNama) throw new ErrBisnis('Kategori tidak valid');
  const [ada] = await conn.query('SELECT id, nama FROM categories WHERE LOWER(nama) = LOWER(?)', [kategoriNama]);
  if (ada[0]) return ada[0];
  const [ins] = await conn.query('INSERT INTO categories (nama) VALUES (?)', [kategoriNama]);
  return { id: ins.insertId, nama: kategoriNama };
}

// Simpan sisi Graph: hapus relasi lama produk ini, lalu tulis ulang (disimpan sebagai a < b)
async function simpanRelasi(conn, idProduk, relasi) {
  await conn.query('DELETE FROM product_relations WHERE produk_a = ? OR produk_b = ?', [idProduk, idProduk]);
  const { catalog } = S();
  for (const r of relasi) {
    if (r.id === idProduk || !catalog.cariById(r.id)) continue;
    const [a, b] = [idProduk, r.id].sort();
    await conn.query(
      `INSERT INTO product_relations (produk_a, produk_b, bobot) VALUES (?,?,?)
       ON DUPLICATE KEY UPDATE bobot = VALUES(bobot)`, [a, b, r.bobot]);
  }
}

app.get('/api/admin/produk', auth, adminOnly, (req, res) => {
  res.json(S().catalog.semuaProduk().map(kirimProduk).sort((a, b) => a.id.localeCompare(b.id)));
});

app.post('/api/admin/produk', auth, adminOnly, h(async (req, res) => {
  const d = bersihkanProduk(req.body);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const kat = await pastikanKategori(conn, d.kategori_id, d.kategori);
    const [rows] = await conn.query(
      'SELECT COALESCE(MAX(CAST(SUBSTRING(id, 2) AS UNSIGNED)), 0) + 1 AS n FROM products');
    const id = 'P' + String(rows[0].n).padStart(3, '0');
    await conn.query(
      `INSERT INTO products (id, nama, kategori_id, kategori, warna, bahan, ukuran, harga, stok, foto_url)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [id, d.nama, kat.id, kat.nama, d.warna, d.bahan, d.ukuran, d.harga, d.stok, d.foto_url]);
    await simpanRelasi(conn, id, d.relasi);
    await conn.commit();
    await muat(); // produk baru = simpul baru di Graph, Trie, dan Katalog
    res.status(201).json({ id });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}));

app.put('/api/admin/produk/:id', auth, adminOnly, h(async (req, res) => {
  const id = req.params.id;
  if (!S().catalog.cariById(id)) throw new ErrBisnis('Produk tidak ditemukan', 404);
  const d = bersihkanProduk(req.body);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const kat = await pastikanKategori(conn, d.kategori_id, d.kategori);
    await conn.query(
      `UPDATE products SET nama=?, kategori_id=?, kategori=?, warna=?, bahan=?, ukuran=?, harga=?, stok=?, foto_url=?
       WHERE id=?`,
      [d.nama, kat.id, kat.nama, d.warna, d.bahan, d.ukuran, d.harga, d.stok, d.foto_url, id]);
    await simpanRelasi(conn, id, d.relasi);
    await conn.commit();
    await muat();
    res.json({ id });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}));

// ---------- Error handler ----------
app.use('/api', (req, res) => res.status(404).json({ pesan: 'Alamat API tidak ditemukan' }));
app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ pesan: err.message });
  console.error(err);
  res.status(500).json({ pesan: 'Terjadi kesalahan pada server' });
});

// ---------- Mulai ----------
if (require.main === module && !process.env.VERCEL) {
  muat()
    .then(() => app.listen(PORT, () => console.log(`Butik Putri berjalan di http://localhost:${PORT}`)))
    .catch((e) => {
      console.error('Gagal terhubung ke database:', jelaskanError(e));
      process.exit(1);
    });
}

module.exports = app;