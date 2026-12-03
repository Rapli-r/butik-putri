// ============================================================
// STRUKTUR DATA 2: TRIE  (pencarian & saran pencarian produk)
// Node: karakter, children (Dictionary), akhir_kata (Boolean), daftar_id_produk (List)
// ============================================================
class TrieNode {
  constructor(karakter = '') {
    this.karakter = karakter;
    this.children = {};          // Dictionary: huruf -> TrieNode
    this.akhir_kata = false;     // true = jalur sampai sini membentuk kata lengkap (lingkaran kuning)
    this.daftar_id_produk = [];  // List id produk yang memakai kata ini
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode();  // root belum berisi huruf apa pun
  }

  // insert(kata, id_produk): simpan kata huruf demi huruf
  insert(kata, idProduk) {
    kata = kata.toLowerCase();
    let node = this.root;
    for (const huruf of kata) {
      if (!node.children[huruf]) node.children[huruf] = new TrieNode(huruf);
      node = node.children[huruf];
    }
    node.akhir_kata = true;
    if (!node.daftar_id_produk.includes(idProduk)) node.daftar_id_produk.push(idProduk);
  }

  // search(kata): kata lengkap -> daftar id produk, atau null jika tidak ditemukan
  // Waktu: O(L), L = panjang kata, tidak bergantung jumlah produk
  search(kata) {
    const node = this._ikuti(kata.toLowerCase());
    return node && node.akhir_kata ? node.daftar_id_produk : null;
  }

  // cariAwalan(prefix): semua kata yang berawalan prefix (untuk autocomplete)
  cariAwalan(prefix) {
    prefix = prefix.toLowerCase();
    const node = this._ikuti(prefix);
    if (!node) return [];
    const hasil = [];
    this._kumpulkan(node, prefix, hasil);
    return hasil; // [{ kata, daftar_id_produk }]
  }

  _ikuti(teks) {
    let node = this.root;
    for (const huruf of teks) {
      node = node.children[huruf];
      if (!node) return null;
    }
    return node;
  }

  // Telusuri semua cabang di bawah node, mencatat di setiap node akhir_kata
  _kumpulkan(node, kata, hasil) {
    if (node.akhir_kata) hasil.push({ kata, daftar_id_produk: node.daftar_id_produk });
    for (const huruf of Object.keys(node.children).sort()) {
      this._kumpulkan(node.children[huruf], kata + huruf, hasil);
    }
  }
}

module.exports = Trie;
