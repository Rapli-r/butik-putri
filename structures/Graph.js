// ============================================================
// STRUKTUR DATA 1: GRAPH BERBOBOT TIDAK BERARAH (rekomendasi mix & match)
// Simpul = id produk, Sisi = cocok dipadukan, Bobot = skor 1..3
// Disimpan sebagai adjacency list: Map(id -> Map(tetangga -> bobot))
// ============================================================
class Graph {
  constructor() {
    this.adj = new Map();
  }

  // tambahProduk(id): tambah simpul
  tambahProduk(id) {
    if (!this.adj.has(id)) this.adj.set(id, new Map());
  }

  // tambahRelasi(a, b, bobot): tambah sisi dua arah (A cocok B berarti B cocok A)
  tambahRelasi(a, b, bobot) {
    if (a === b) return;
    this.tambahProduk(a);
    this.tambahProduk(b);
    this.adj.get(a).set(b, bobot);
    this.adj.get(b).set(a, bobot);
  }

  hapusRelasi(a, b) {
    if (this.adj.has(a)) this.adj.get(a).delete(b);
    if (this.adj.has(b)) this.adj.get(b).delete(a);
  }

  // lihatRekomendasi(id): tetangga simpul, urut dari bobot tertinggi
  lihatRekomendasi(id) {
    const tetangga = this.adj.get(id);
    if (!tetangga) return [];
    return [...tetangga.entries()]
      .map(([idTetangga, bobot]) => ({ id: idTetangga, bobot }))
      .sort((x, y) => y.bobot - x.bobot || x.id.localeCompare(y.id));
  }

  // telusuri (BFS): rekomendasi satu set outfit, dari satu produk ke produk yang terhubung
  telusuriBFS(mulai) {
    if (!this.adj.has(mulai)) return [];
    const dikunjungi = new Set([mulai]);
    const antrean = [mulai];
    const urutan = [];
    while (antrean.length > 0) {
      const sekarang = antrean.shift();
      urutan.push(sekarang);
      for (const { id } of this.lihatRekomendasi(sekarang)) {
        if (!dikunjungi.has(id)) {
          dikunjungi.add(id);
          antrean.push(id);
        }
      }
    }
    return urutan;
  }
}

module.exports = Graph;
