// ============================================================
// STRUKTUR DATA 3: KATALOG = DICTIONARY BERISI LIST
// key = kategori (Kemeja, Celana, ...), value = List produk pada kategori itu
// Di JavaScript, Dictionary diwakili oleh Map.
// ============================================================
class Catalog {
  constructor() {
    this.data = new Map(); // kategori -> [produk, produk, ...]
  }

  // Tambah produk ke List kategorinya; jika kategori belum ada, buat key baru
  tambahProduk(produk) {
    if (!this.data.has(produk.kategori)) this.data.set(produk.kategori, []);
    this.data.get(produk.kategori).push(produk);
  }

  // tampilPerKategori(kategori): langsung ambil List dari key, tanpa menyaring semua produk
  tampilPerKategori(kategori) {
    return this.data.get(kategori) || [];
  }

  semuaProduk() {
    return [...this.data.values()].flat();
  }

  daftarKategori() {
    return [...this.data.keys()];
  }

  cariById(id) {
    for (const list of this.data.values()) {
      const ketemu = list.find((p) => p.id === id);
      if (ketemu) return ketemu;
    }
    return null;
  }

  // perbaruiStok(id, stokBaru): ubah stok produk (barang masuk / terjual)
  perbaruiStok(id, stokBaru) {
    const produk = this.cariById(id);
    if (produk) produk.stok = stokBaru;
    return produk;
  }
}

module.exports = Catalog;
