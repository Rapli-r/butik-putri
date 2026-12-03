-- Skema database Butik Putri (MySQL / MariaDB)

CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  nama          VARCHAR(120) NOT NULL,
  email         VARCHAR(190) NOT NULL UNIQUE,
  whatsapp      VARCHAR(30)  NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  role          ENUM('pelanggan','admin') NOT NULL DEFAULT 'pelanggan'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS products (
  id        VARCHAR(10)  PRIMARY KEY,          -- contoh: P001
  nama      VARCHAR(150) NOT NULL,
  kategori  VARCHAR(60)  NOT NULL,
  warna     VARCHAR(60)  NOT NULL DEFAULT '',
  bahan     VARCHAR(100) NOT NULL DEFAULT '',
  ukuran    VARCHAR(30)  NOT NULL DEFAULT 'S,M,L,XL',
  harga     INT NOT NULL,
  stok      INT NOT NULL,
  foto_url  TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Sisi pada Graph padu padan (tidak berarah, disimpan sekali dengan produk_a < produk_b)
CREATE TABLE IF NOT EXISTS product_relations (
  produk_a VARCHAR(10) NOT NULL,
  produk_b VARCHAR(10) NOT NULL,
  bobot    TINYINT NOT NULL,                   -- 1 s/d 3
  PRIMARY KEY (produk_a, produk_b),
  FOREIGN KEY (produk_a) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (produk_b) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS orders (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  nomor      VARCHAR(30) NOT NULL UNIQUE,      -- contoh: BP0001
  user_id    INT NULL,
  nama       VARCHAR(120) NOT NULL,
  whatsapp   VARCHAR(30)  NOT NULL,
  alamat     TEXT NOT NULL,
  metode     VARCHAR(40) NOT NULL,
  subtotal   INT NOT NULL,
  ongkir     INT NOT NULL,
  total      INT NOT NULL,
  status     ENUM('Baru','Diproses','Dikirim','Selesai') NOT NULL DEFAULT 'Baru',
  no_resi    VARCHAR(60) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS order_items (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  order_id    INT NOT NULL,
  produk_id   VARCHAR(10)  NOT NULL,
  nama_produk VARCHAR(150) NOT NULL,
  ukuran      VARCHAR(10)  NOT NULL,
  jumlah      INT NOT NULL,
  harga       INT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS order_status_history (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  order_id   INT NOT NULL,
  status     VARCHAR(20) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
