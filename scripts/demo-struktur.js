// Demo ketiga struktur data TANPA database. Jalankan: npm run demo
// Berguna untuk presentasi / menjelaskan cara kerja Graph, Trie, dan Dictionary of List.
const Graph = require('../structures/Graph');
const Trie = require('../structures/Trie');
const Catalog = require('../structures/Catalog');

const produk = [
  { id: 'P001', nama: 'Kemeja Putih', kategori: 'Kemeja', stok: 12 },
  { id: 'P002', nama: 'Kemeja Biru Muda', kategori: 'Kemeja', stok: 8 },
  { id: 'P003', nama: 'Celana Kulot Hitam', kategori: 'Celana', stok: 15 },
  { id: 'P004', nama: 'Celana Kulot Krem', kategori: 'Celana', stok: 10 },
  { id: 'P005', nama: 'Rok Plisket Hitam', kategori: 'Rok', stok: 9 },
  { id: 'P006', nama: 'Kaos Polos Putih', kategori: 'Kaos', stok: 20 }
];

console.log('=== 1. DICTIONARY BERISI LIST (Katalog) ===');
const katalog = new Catalog();
produk.forEach((p) => katalog.tambahProduk(p));
console.log('Kategori:', katalog.daftarKategori());
console.log('tampilPerKategori("Celana"):', katalog.tampilPerKategori('Celana').map((p) => p.id));
katalog.perbaruiStok('P001', 11);
console.log('Stok P001 setelah perbaruiStok:', katalog.cariById('P001').stok);

console.log('\n=== 2. TRIE (Pencarian) ===');
const trie = new Trie();
for (const p of produk) {
  new Set([p.kategori, ...p.nama.split(' ')].map((k) => k.toLowerCase())).forEach((k) => trie.insert(k, p.id));
}
console.log('cariAwalan("k"):', trie.cariAwalan('k').map((h) => h.kata));
console.log('cariAwalan("ce"):', trie.cariAwalan('ce').map((h) => h.kata));
console.log('search("kemeja"):', trie.search('kemeja'));
console.log('search("kem") (awalan saja, bukan kata):', trie.search('kem'));

console.log('\n=== 3. GRAPH (Mix & Match) ===');
const graph = new Graph();
produk.forEach((p) => graph.tambahProduk(p.id));
[['P001', 'P003', 3], ['P001', 'P005', 3], ['P001', 'P004', 2], ['P003', 'P006', 3]]
  .forEach(([a, b, w]) => graph.tambahRelasi(a, b, w));
console.log('lihatRekomendasi("P001"):', graph.lihatRekomendasi('P001'));
console.log('lihatRekomendasi("P003") (dua arah):', graph.lihatRekomendasi('P003'));
console.log('telusuriBFS("P001"):', graph.telusuriBFS('P001'));
console.log('P002 (produk baru, belum ada sisi):', graph.lihatRekomendasi('P002'));
