// Menyatukan ketiga struktur data. Ketiganya dihubungkan oleh id_produk yang sama.
// Data dibaca dari database MySQL saat server mulai dan dimuat ulang setiap ada perubahan.
const { pool } = require('../db');
const Catalog = require('./Catalog');
const Graph = require('./Graph');
const Trie = require('./Trie');

let state = { catalog: new Catalog(), graph: new Graph(), trie: new Trie() };
let terakhirMuat = 0;
let sedangMuat = null;

async function muat() {
  if (sedangMuat) return sedangMuat;
  sedangMuat = (async () => {
    const [produk] = await pool.query('SELECT * FROM products ORDER BY id');
    const [relasi] = await pool.query('SELECT * FROM product_relations');

    const catalog = new Catalog();
    const graph = new Graph();
    const trie = new Trie();

    for (const p of produk) {
      catalog.tambahProduk(p);
      graph.tambahProduk(p.id);
      // Kata kunci Trie: nama kategori + tiap kata pada nama produk
      const kata = new Set([p.kategori, ...p.nama.split(/\s+/)].map((k) => k.toLowerCase()).filter(Boolean));
      for (const k of kata) trie.insert(k, p.id);
    }
    for (const r of relasi) graph.tambahRelasi(r.produk_a, r.produk_b, r.bobot);

    state = { catalog, graph, trie };
    terakhirMuat = Date.now();
  })();

  try {
    await sedangMuat;
  } finally {
    sedangMuat = null;
  }
}

async function pastikanSiap(maxAgeMs = Infinity) {
  if (!terakhirMuat || Date.now() - terakhirMuat > maxAgeMs) {
    await muat();
  }
}

module.exports = { muat, pastikanSiap, S: () => state };
