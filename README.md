# Web E-Commerce Butik Putri (versi MySQL)

Proyek Struktur Data: **Graph** (padu padan), **Trie** (pencarian), **Dictionary berisi List** (katalog).
Teknologi: Node.js + Express, HTML/CSS/JavaScript biasa, database **MySQL** (lewat XAMPP).

## Cara menjalankan (Windows)

### A. Sekali saja: pasang XAMPP
1. Unduh XAMPP dari https://www.apachefriends.org lalu install (centang **MySQL**, sisanya boleh bawaan).
2. Buka **XAMPP Control Panel**, klik **Start** pada baris **MySQL** sampai berwarna hijau.
   (Apache tidak perlu dinyalakan.)

### B. Jalankan project
Buka folder project di VS Code, buka terminal **Command Prompt**, lalu:

```
npm install
npm run setup-db
npm start
```

Buka http://localhost:3000

- `npm install` : pasang library (sekali saja).
- `npm run setup-db` : membuat database `butik_putri`, tabel, dan data awal (sekali saja).
- `npm start` : menjalankan web. Selanjutnya cukup perintah ini, asalkan MySQL di XAMPP menyala.

File `.env` **tidak wajib**. Nilai bawaan sudah cocok untuk XAMPP (user `root`, tanpa password).
Buat `.env` (salin dari `.env.example`) hanya jika MySQL Anda memakai password atau nama lain.

Melihat isi database: di XAMPP Control Panel klik **Admin** pada baris MySQL (membuka phpMyAdmin),
lalu pilih database `butik_putri`.

## Akun demo

| Peran | Email | Kata sandi |
| --- | --- | --- |
| Admin | admin@butikputri.id | admin123 |
| Pelanggan | pelanggan@contoh.com | pelanggan123 |

## Struktur folder

```
butik-putri/
├── server.js               API (Express)
├── db.js                   Koneksi MySQL
├── schema.sql              Definisi tabel
├── structures/             ← INTI TUGAS STRUKTUR DATA
│   ├── Graph.js            tambahProduk, tambahRelasi, lihatRekomendasi, telusuriBFS
│   ├── Trie.js             insert, search, cariAwalan
│   ├── Catalog.js          Dictionary berisi List: tampilPerKategori, perbaruiStok
│   └── store.js            Memuat data dari MySQL ke ketiga struktur data
├── scripts/
│   ├── setup-db.js         Buat database + tabel + data awal
│   └── demo-struktur.js    Demo struktur data tanpa database (npm run demo)
└── public/                 Tampilan web (index.html, css/style.css, js/app.js)
```

## Fitur dan struktur data

| Fitur | Struktur data | Lokasi kode |
| --- | --- | --- |
| Katalog per kategori | Dictionary berisi List | `structures/Catalog.js` |
| Pencarian + saran saat mengetik | Trie | `structures/Trie.js` |
| "Cocok dipadukan dengan" | Graph | `structures/Graph.js` |
| Admin mengatur padu padan | Graph (tambah simpul dan sisi) | `POST/PUT /api/admin/produk` |
| Keranjang, checkout | List (di browser) | `public/js/app.js` |
| Notifikasi dan alur status pesanan | Tabel pesanan | `/api/admin/pesanan` |

## Masalah umum

| Pesan | Solusi |
| --- | --- |
| `MySQL belum berjalan` | Buka XAMPP Control Panel, klik Start pada MySQL. |
| `User/password MySQL salah` | Buat `.env`, isi `DB_USER` dan `DB_PASSWORD` sesuai MySQL Anda. |
| `Database "butik_putri" belum ada` / `Tabel belum dibuat` | Jalankan `npm run setup-db`. |
| MySQL di XAMPP langsung mati sendiri | Biasanya port 3306 dipakai MySQL lain. Matikan MySQL lain di Services Windows, atau ubah port di XAMPP lalu isi `DB_PORT` di `.env`. |
| `EADDRINUSE` port 3000 | Isi `PORT=3001` di `.env`, buka http://localhost:3001 |
| `npm` diblokir di PowerShell | Pakai terminal Command Prompt. |

Mengulang dari nol (menghapus semua data): `npm run reset-db`.
