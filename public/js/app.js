/* =========================================================
   Butik Putri - Frontend (satu halaman, routing memakai #hash)
   Semua data dari API server (/api/...), keranjang disimpan di browser.
   ========================================================= */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
const waktu = (t) => new Date(t).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const ONGKIR = 15000; // harus sama dengan ONGKIR di server.js
const METODE = ['Transfer Bank', 'QRIS', 'COD (Bayar di Tempat)'];
const SKOR_LABEL = { 1: 'Cukup cocok', 2: 'Cocok', 3: 'Sangat cocok' };

const app = $('#app');

/* ---------- State ---------- */
const baca = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
const state = {
  token: localStorage.getItem('token'),
  user: baca('user', null),
  cart: baca('cart', [])
};
const simpanCart = () => localStorage.setItem('cart', JSON.stringify(state.cart));
function setSesi(token, user) {
  state.token = token; state.user = user;
  if (token) { localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user)); }
  else { localStorage.removeItem('token'); localStorage.removeItem('user'); }
}
const jumlahKeranjang = () => state.cart.reduce((n, c) => n + c.jumlah, 0);

/* ---------- Helper umum ---------- */
async function api(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers.Authorization = 'Bearer ' + state.token;
  const res = await fetch('/api' + path, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(data.pesan || 'Terjadi kesalahan');
    e.status = res.status;
    throw e;
  }
  return data;
}

let toastTimer;
function toast(pesan) {
  const t = $('#toast');
  t.textContent = pesan;
  t.classList.add('tampil');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('tampil'), 2400);
}
const pergi = (hash) => { location.hash = hash; };

const IKON = {
  keranjang: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h13l-1.5 9.5a2 2 0 0 1-2 1.5h-6.6a2 2 0 0 1-2-1.6L5 4H2.5"/><circle cx="10" cy="21" r="1"/><circle cx="17" cy="21" r="1"/></svg>',
  lonceng: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
  hapus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  centang: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
};

/* Warna foto kartu diambil dari kolom "warna" produk (jika belum ada foto_url) */
const PALET = { 'biru muda': '#BBD1E8', putih: '#EEE9E7', hitam: '#2B2630', krem: '#E6D5B8', biru: '#9FBBDD', merah: '#C9524F', pink: '#F0B8C8', hijau: '#A3BFA9', abu: '#BAB7BE', coklat: '#8B6B54', navy: '#2D3A5C', kuning: '#EBCB6B', ungu: '#BAA6D6' };
function hexWarna(w) {
  w = String(w || '').toLowerCase();
  for (const k of Object.keys(PALET).sort((a, b) => b.length - a.length)) if (w.includes(k)) return PALET[k];
  return '#DAD2DB';
}
function teksKontras(hex) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) < 140 ? '#FFFFFF' : '#2A1D2E';
}

/* ---------- Helper Varian Warna & Foto ---------- */
function parseVarian(p) {
  const daftarWarna = String(p.warna || '').split(',').map((w) => w.trim()).filter(Boolean);
  const daftarFoto = String(p.foto_url || '').split('|').map((f) => f.trim());
  if (daftarWarna.length === 0) {
    return [{ warna: '', foto: daftarFoto.find(Boolean) || '' }];
  }
  return daftarWarna.map((w, i) => ({
    warna: w,
    foto: daftarFoto[i] || ''
  }));
}

function ikonBajuMini(warna) {
  return `<svg width="24" height="24" viewBox="0 0 24 24" style="flex-shrink:0">
    <path d="M16 3l5 3-2 4-3-1.5V20H8V8.5L5 10 3 6l5-3c1 1.5 2.5 2 4 2s3-.5 4-2z"
          fill="${hexWarna(warna)}" stroke="rgba(0,0,0,0.3)" stroke-width="1.2"/>
  </svg>`;
}

function fotoHtml(p, kelas = 'foto') {
  const varian = parseVarian(p);
  const fotoUtama = varian.find((v) => v.foto)?.foto || '';
  const bg = hexWarna(varian[0]?.warna || p.warna);
  if (fotoUtama) return `<div class="${kelas}" style="background:${bg}"><img src="${esc(fotoUtama)}" alt="${esc(p.nama)}"></div>`;
  return `<div class="${kelas}" style="background:${bg};color:${teksKontras(bg)}"><span class="label-kat">${esc(p.kategori)}</span></div>`;
}

function kartuProduk(p, tambahan = '') {
  return `<a class="kartu" href="#/produk/${esc(p.id)}">
    ${fotoHtml(p)}
    <div class="isi">
      <span class="kat">${esc(p.kategori)}</span>
      <h3>${esc(p.nama)}</h3>
      ${tambahan}
      <div class="baris-harga">
        <span class="harga">${rp(p.harga)}</span>
        <span class="stok ${p.stok === 0 ? 'habis' : ''}">${p.stok === 0 ? 'Stok habis' : 'Stok ' + p.stok}</span>
      </div>
    </div></a>`;
}
const memuat = () => { app.innerHTML = '<div class="memuat">Memuat...</div>'; };
function kontrolJumlah(nilai, maks, aktif = true) {
  return `<div class="jumlah">
    <button type="button" data-act="kurang" aria-label="Kurangi" ${!aktif || nilai <= 1 ? 'disabled' : ''}>−</button>
    <span aria-live="polite">${nilai}</span>
    <button type="button" data-act="tambah" aria-label="Tambah" ${!aktif || nilai >= maks ? 'disabled' : ''}>+</button>
  </div>`;
}

/* ---------- Header ---------- */
function renderHeader() {
  const u = state.user;
  $('#header').innerHTML = `<div class="header-isi">
    <a class="logo" href="#/">Butik Putri</a>
    <div class="cari">
      <input id="kolom-cari" type="search" placeholder="Cari kemeja, celana, inner, rok..." autocomplete="off" aria-label="Cari produk">
      <div id="saran" class="saran" role="listbox"></div>
    </div>
    <nav class="nav">
      ${u && u.role === 'admin' ? '<a href="#/admin/pesanan">Admin</a>' : ''}
      ${u ? `<span>Halo, ${esc(u.nama.split(' ')[0])}</span><button class="tautan" id="btn-keluar">Keluar</button>`
          : '<a href="#/masuk">Masuk</a><a href="#/daftar">Daftar</a>'}
      <a class="keranjang-ikon" href="#/keranjang" aria-label="Keranjang, ${jumlahKeranjang()} barang">${IKON.keranjang}
        ${jumlahKeranjang() > 0 ? `<span class="lencana">${jumlahKeranjang()}</span>` : ''}</a>
    </nav></div>`;

  const input = $('#kolom-cari'), kotak = $('#saran');
  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (!q) { kotak.classList.remove('buka'); return; }
    timer = setTimeout(async () => {
      try {
        const daftar = await api('/cari/saran?q=' + encodeURIComponent(q)); // dijawab oleh Trie di server
        const awalan = q.toLowerCase().split(/\s+/).pop();
        kotak.innerHTML = daftar.map((k) => `<button type="button" data-kata="${esc(k)}"><b>${esc(k.slice(0, awalan.length))}</b>${esc(k.slice(awalan.length))}</button>`).join('');
        kotak.classList.toggle('buka', daftar.length > 0);
      } catch { kotak.classList.remove('buka'); }
    }, 120);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && input.value.trim()) { kotak.classList.remove('buka'); pergi('#/cari/' + encodeURIComponent(input.value.trim())); }
    if (e.key === 'Escape') kotak.classList.remove('buka');
  });
  kotak.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-kata]');
    if (!b) return;
    kotak.classList.remove('buka');
    input.value = b.dataset.kata;
    pergi('#/cari/' + encodeURIComponent(b.dataset.kata));
  });

  const keluar = $('#btn-keluar');
  if (keluar) keluar.addEventListener('click', () => { setSesi(null, null); toast('Anda sudah keluar'); pergi('#/'); render(); });
}

/* ---------- Router ---------- */
const rute = [
  [/^#?\/?$/, halamanBeranda],
  [/^#\/cari\/(.+)$/, halamanCari],
  [/^#\/produk\/([^/]+)$/, halamanDetail],
  [/^#\/keranjang$/, halamanKeranjang],
  [/^#\/checkout$/, halamanCheckout],
  [/^#\/berhasil\/(.+)$/, halamanBerhasil],
  [/^#\/masuk$/, halamanMasuk],
  [/^#\/daftar$/, halamanDaftar],
  [/^#\/admin\/pesanan$/, adminPesanan],
  [/^#\/admin\/pesanan\/(\d+)$/, adminDetailPesanan],
  [/^#\/admin\/produk$/, adminProduk],
  [/^#\/admin\/produk\/baru$/, adminFormProduk],
  [/^#\/admin\/produk\/([^/]+)\/edit$/, adminFormProduk]
];

async function render() {
  app.onclick = null; app.onchange = null;
  renderHeader();
  const hash = location.hash || '#/';
  for (const [re, fn] of rute) {
    const m = hash.match(re);
    if (!m) continue;
    try {
      await fn(...m.slice(1).map(decodeURIComponent));
    } catch (e) {
      if (e.status === 401) { setSesi(null, null); sessionStorage.setItem('flash', 'Sesi berakhir, silakan masuk lagi'); pergi('#/masuk'); return; }
      app.innerHTML = `<div class="kosong"><h2>Terjadi masalah</h2><p>${esc(e.message)}</p><a class="tombol" href="#/">Kembali ke beranda</a></div>`;
    }
    window.scrollTo(0, 0);
    return;
  }
  app.innerHTML = '<div class="kosong"><h2>Halaman tidak ditemukan</h2><p><a class="tombol" href="#/">Kembali ke beranda</a></p></div>';
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('.cari')) { const k = $('#saran'); if (k) k.classList.remove('buka'); }
});
window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', render);

/* =========================================================
   HALAMAN PELANGGAN
   ========================================================= */

/* ---------- Beranda + katalog per kategori ---------- */
let kategoriAktif = 'Semua';
async function halamanBeranda() {
  memuat();
  const kategori = await api('/kategori');
  if (kategoriAktif !== 'Semua' && !kategori.includes(kategoriAktif)) kategoriAktif = 'Semua';
  app.innerHTML = `
    <section class="hero">
      <h1>Pakaian pilihan Ibu Putri, langsung dari butik ke rumah Anda</h1>
      <p>Pilih kemeja, celana, rok, atau kaos. Setiap produk punya saran padu padan yang sudah dipilihkan.</p>
    </section>
    <div class="tab-daftar" role="tablist">
      ${['Semua', ...kategori].map((k) => `<button class="tab" role="tab" data-k="${esc(k)}">${esc(k)}</button>`).join('')}
    </div>
    <div id="grid"></div>`;

  async function muatGrid() {
    const data = await api('/produk' + (kategoriAktif !== 'Semua' ? '?kategori=' + encodeURIComponent(kategoriAktif) : ''));
    $$('.tab').forEach((t) => t.classList.toggle('aktif', t.dataset.k === kategoriAktif));
    $('#grid').innerHTML = data.length
      ? `<div class="grid">${data.map((p) => kartuProduk(p)).join('')}</div>`
      : '<div class="kosong">Belum ada produk di kategori ini.</div>';
  }
  $$('.tab').forEach((t) => t.addEventListener('click', () => { kategoriAktif = t.dataset.k; muatGrid(); }));
  await muatGrid();
}

/* ---------- Hasil pencarian (Trie) ---------- */
async function halamanCari(q) {
  memuat();
  const data = await api('/cari?q=' + encodeURIComponent(q));
  app.innerHTML = `<a class="kembali" href="#/">← Semua produk</a>
    <h2>Hasil untuk "${esc(q)}"</h2>
    <p class="redup">${data.length} produk ditemukan</p><br>
    ${data.length ? `<div class="grid">${data.map((p) => kartuProduk(p)).join('')}</div>`
      : '<div class="kosong">Tidak ada produk yang cocok. Coba kata lain, misalnya "kemeja" atau "celana".</div>'}`;
}

/* ---------- Detail produk + varian warna + rekomendasi (Graph) ---------- */
async function halamanDetail(id) {
  memuat();
  const p = await api('/produk/' + encodeURIComponent(id));
  const daftarVarian = parseVarian(p);
  const fotoUtamaAwal = daftarVarian.find((v) => v.foto)?.foto || '';
  let indeksVarian = 0;
  let ukuran = p.ukuran[0];
  let jumlah = 1;
  const habis = p.stok === 0;

  const renderFotoUtama = (v) => {
    const foto = v.foto || fotoUtamaAwal;
    const bg = hexWarna(v.warna || p.warna);
    if (foto) return `<div class="foto" style="background:${bg}"><img src="${esc(foto)}" alt="${esc(p.nama)}"></div>`;
    return `<div class="foto" style="background:${bg};color:${teksKontras(bg)}"><span class="label-kat">${esc(p.kategori)}</span></div>`;
  };

  const semuaThumb = daftarVarian.filter((v) => v.foto);

  app.innerHTML = `<button class="kembali" onclick="history.back()">← Kembali</button>
    <div class="detail">
      <div>
        <div id="wadah-foto-utama">${renderFotoUtama(daftarVarian[0])}</div>
        ${semuaThumb.length > 1 ? `
          <div id="galeri-thumb" style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
            ${daftarVarian.map((v, i) => v.foto ? `
              <button type="button" data-thumb="${i}" style="width:62px;height:62px;padding:2px;border-radius:8px;border:2px solid ${i === 0 ? '#8B1E3F' : '#DDD'};background:#FFF;cursor:pointer;overflow:hidden">
                <img src="${esc(v.foto)}" alt="${esc(v.warna)}" style="width:100%;height:100%;object-fit:cover;border-radius:5px">
              </button>` : '').join('')}
          </div>` : ''}
      </div>
      <div>
        <span class="redup">${esc(p.kategori)}</span>
        <h1>${esc(p.nama)}</h1>
        <div class="harga">${rp(p.harga)}</div>
        <dl class="spesifikasi">
          <dt>Bahan</dt><dd>${esc(p.bahan || '-')}</dd>
          <dt>Warna</dt><dd id="spec-warna">${esc(daftarVarian[0]?.warna || '-')}</dd>
          <dt>Stok</dt><dd class="${habis ? 'stok habis' : ''}">${habis ? 'Stok habis' : p.stok + ' tersedia'}</dd>
        </dl>

        ${daftarVarian[0]?.warna ? `
          <span class="label-kecil">Warna</span>
          <div id="warna-daftar" style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 16px">
            ${daftarVarian.map((v, i) => `
              <button type="button" data-v="${i}" style="display:inline-flex;align-items:center;gap:8px;padding:6px 12px;border-radius:8px;border:2px solid ${i === 0 ? '#8B1E3F' : '#DDD'};background:${i === 0 ? '#FDF4F7' : '#FFF'};color:${i === 0 ? '#8B1E3F' : '#222'};font-weight:${i === 0 ? '700' : '500'};cursor:pointer;font-family:inherit;font-size:.9rem">
                ${v.foto
                  ? `<img src="${esc(v.foto)}" alt="${esc(v.warna)}" style="width:28px;height:28px;object-fit:cover;border-radius:4px;border:1px solid #E5E5E5">`
                  : ikonBajuMini(v.warna)}
                <span>${esc(v.warna)}</span>
              </button>`).join('')}
          </div>` : ''}

        <span class="label-kecil">Ukuran</span>
        <div class="ukuran-daftar" id="ukuran-daftar">
          ${p.ukuran.map((u) => `<button type="button" class="ukuran ${u === ukuran ? 'aktif' : ''}" data-u="${u}">${u}</button>`).join('')}
        </div>
        <span class="label-kecil">Jumlah</span>
        <div class="aksi-baris">
          <div id="jumlah-kotak"></div>
          <button class="tombol" id="btn-tambah" ${habis ? 'disabled' : ''}>${habis ? 'Stok habis' : 'Tambah ke keranjang'}</button>
        </div>
      </div>
    </div>
    <section class="rekomendasi">
      <h2>Cocok dipadukan dengan</h2>
      ${p.rekomendasi.length
        ? `<p class="redup kecil">Diurutkan dari yang paling cocok.</p>
           <div class="grid">${p.rekomendasi.map((r) => kartuProduk(r, `<span class="skor s${r.bobot}">${SKOR_LABEL[r.bobot]} (${r.bobot})</span>`)).join('')}</div>`
        : '<div class="kosong" style="margin-top:14px">Belum ada rekomendasi padu padan untuk produk ini.</div>'}
    </section>`;

  const pilihVarian = (idx) => {
    indeksVarian = idx;
    const v = daftarVarian[idx];
    $('#wadah-foto-utama').innerHTML = renderFotoUtama(v);
    if ($('#spec-warna')) $('#spec-warna').textContent = v.warna || '-';
    $$('#warna-daftar [data-v]').forEach((btn) => {
      const aktif = Number(btn.dataset.v) === idx;
      btn.style.borderColor = aktif ? '#8B1E3F' : '#DDD';
      btn.style.background = aktif ? '#FDF4F7' : '#FFF';
      btn.style.color = aktif ? '#8B1E3F' : '#222';
      btn.style.fontWeight = aktif ? '700' : '500';
    });
    $$('#galeri-thumb [data-thumb]').forEach((btn) => {
      btn.style.borderColor = Number(btn.dataset.thumb) === idx ? '#8B1E3F' : '#DDD';
    });
  };

  if ($('#warna-daftar')) {
    $('#warna-daftar').addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (b) pilihVarian(Number(b.dataset.v));
    });
  }
  if ($('#galeri-thumb')) {
    $('#galeri-thumb').addEventListener('click', (e) => {
      const b = e.target.closest('[data-thumb]');
      if (b) pilihVarian(Number(b.dataset.thumb));
    });
  }

  const gambarJumlah = () => { $('#jumlah-kotak').innerHTML = kontrolJumlah(jumlah, p.stok, !habis); };
  gambarJumlah();
  $('#jumlah-kotak').addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'kurang' && jumlah > 1) jumlah--;
    if (a === 'tambah' && jumlah < p.stok) jumlah++;
    gambarJumlah();
  });
  $('#ukuran-daftar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-u]');
    if (!b) return;
    ukuran = b.dataset.u;
    $$('#ukuran-daftar .ukuran').forEach((x) => x.classList.toggle('aktif', x === b));
  });
  $('#btn-tambah').addEventListener('click', () => {
    const v = daftarVarian[indeksVarian] || { warna: '', foto: '' };
    const fotoItem = v.foto || fotoUtamaAwal;
    const ada = state.cart.find((c) => c.produk_id === p.id && c.ukuran === ukuran && (c.warna || '') === v.warna);
    if (ada) { ada.jumlah = Math.min(ada.jumlah + jumlah, p.stok); ada.stok = p.stok; }
    else state.cart.push({ produk_id: p.id, nama: p.nama, kategori: p.kategori, bahan: p.bahan, warna: v.warna, foto_url: fotoItem, harga: p.harga, stok: p.stok, ukuran, jumlah, checked: true });
    simpanCart();
    renderHeader();
    toast('Ditambahkan ke keranjang');
  });
}

/* ---------- Keranjang ---------- */
async function halamanKeranjang() {
  function gambar() {
    const dipilih = state.cart.filter((c) => c.checked);
    const subtotal = dipilih.reduce((n, c) => n + c.harga * c.jumlah, 0);
    const ongkir = dipilih.length ? ONGKIR : 0;
    const semua = state.cart.length > 0 && dipilih.length === state.cart.length;

    if (state.cart.length === 0) {
      app.innerHTML = `<h1>Keranjang</h1><div class="kosong" style="margin-top:20px"><p>Keranjang Anda masih kosong.</p><a class="tombol" href="#/">Mulai belanja</a></div>`;
      return;
    }
    app.innerHTML = `<h1>Keranjang</h1>
      <div class="dua-kolom">
        <div class="panel">
          <label class="pilih-semua"><input type="checkbox" id="pilih-semua" ${semua ? 'checked' : ''}> Pilih semua (${state.cart.length} baris)</label>
          ${state.cart.map((c, i) => `
            <div class="baris-keranjang" data-i="${i}">
              <input type="checkbox" data-act="cek" aria-label="Pilih ${esc(c.nama)}" ${c.checked ? 'checked' : ''}>
              ${fotoHtml(c, 'mini-foto').replace('label-kat', 'label-kat" style="font-size:.85rem')}
              <div>
                <div class="redup kecil">${esc(c.kategori)}</div>
                <div class="nama">${esc(c.nama)}</div>
                <div class="redup kecil">Ukuran ${esc(c.ukuran)}${c.warna ? ` · Warna ${esc(c.warna)}` : ''} · ${esc(c.bahan)}</div>
                <div class="harga">${rp(c.harga)}</div>
              </div>
              ${kontrolJumlah(c.jumlah, c.stok)}
              <div class="sub"><button class="ikon-btn" data-act="hapus" aria-label="Hapus ${esc(c.nama)}">${IKON.hapus}</button></div>
            </div>`).join('')}
        </div>
        <aside class="panel">
          <h3>Ringkasan pesanan</h3>
          <div class="ringkas"><span>Subtotal</span><span>${rp(subtotal)}</span></div>
          <div class="ringkas"><span>Pengiriman</span><span>${rp(ongkir)}</span></div>
          <div class="ringkas total"><span>Total</span><span>${rp(subtotal + ongkir)}</span></div>
          <br>
          <button class="tombol penuh" id="btn-checkout" ${dipilih.length ? '' : 'disabled'}>Lanjut ke checkout (${dipilih.length})</button>
          <p class="redup kecil">Hanya produk yang dicentang yang ikut dihitung.</p>
        </aside>
      </div>`;
  }
  gambar();

  app.onclick = (e) => {
    if (!location.hash.startsWith('#/keranjang')) return;
    if (e.target.id === 'btn-checkout') {
      if (!state.user) { sessionStorage.setItem('next', '#/checkout'); pergi('#/masuk'); } else pergi('#/checkout');
      return;
    }
    const baris = e.target.closest('.baris-keranjang');
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!baris || !act) return;
    const c = state.cart[Number(baris.dataset.i)];
    if (act === 'kurang' && c.jumlah > 1) c.jumlah--;
    else if (act === 'tambah' && c.jumlah < c.stok) c.jumlah++;
    else if (act === 'hapus') state.cart.splice(Number(baris.dataset.i), 1);
    else if (act !== 'cek') return;
    simpanCart(); renderHeader(); gambar();
  };
  app.onchange = (e) => {
    if (!location.hash.startsWith('#/keranjang')) return;
    if (e.target.id === 'pilih-semua') { state.cart.forEach((c) => { c.checked = e.target.checked; }); }
    else if (e.target.dataset.act === 'cek') { state.cart[Number(e.target.closest('.baris-keranjang').dataset.i)].checked = e.target.checked; }
    else return;
    simpanCart(); gambar();
  };
}

/* ---------- Checkout ---------- */
async function halamanCheckout() {
  if (!state.user) { sessionStorage.setItem('next', '#/checkout'); pergi('#/masuk'); return; }
  const dipilih = state.cart.filter((c) => c.checked);
  if (dipilih.length === 0) { toast('Centang produk di keranjang dulu'); pergi('#/keranjang'); return; }
  const subtotal = dipilih.reduce((n, c) => n + c.harga * c.jumlah, 0);

  app.innerHTML = `<a class="kembali" href="#/keranjang">← Kembali ke keranjang</a><h1>Checkout</h1>
    <div class="dua-kolom">
      <div class="panel">
        <h3>Data pengiriman</h3>
        <div id="galat"></div>
        <div class="medan"><label for="nama">Nama lengkap</label><input id="nama" value="${esc(state.user.nama)}"></div>
        <div class="medan"><label for="wa">Nomor WhatsApp</label><input id="wa" inputmode="tel" value="${esc(state.user.whatsapp)}"></div>
        <div class="medan"><label for="alamat">Alamat pengiriman</label><textarea id="alamat" placeholder="Jalan, nomor rumah, kelurahan, kota"></textarea></div>
        <div class="medan"><label for="metode">Metode pembayaran</label>
          <select id="metode">${METODE.map((m) => `<option>${m}</option>`).join('')}</select></div>
      </div>
      <aside class="panel">
        <h3>Pesanan Anda</h3>
        ${dipilih.map((c) => `<div class="ringkas"><span>${esc(c.nama)} (${esc(c.ukuran)}${c.warna ? ', ' + esc(c.warna) : ''}) ×${c.jumlah}</span><span>${rp(c.harga * c.jumlah)}</span></div>`).join('')}
        <div class="ringkas" style="border-top:1px solid var(--garis);margin-top:8px"><span>Subtotal</span><span>${rp(subtotal)}</span></div>
        <div class="ringkas"><span>Pengiriman</span><span>${rp(ONGKIR)}</span></div>
        <div class="ringkas total"><span>Total</span><span>${rp(subtotal + ONGKIR)}</span></div><br>
        <button class="tombol penuh" id="btn-pesan">Buat pesanan</button>
      </aside>
    </div>`;

  $('#btn-pesan').addEventListener('click', async () => {
    const tombol = $('#btn-pesan');
    tombol.disabled = true;
    try {
      const hasil = await api('/pesanan', {
        method: 'POST',
        body: {
          nama: $('#nama').value, whatsapp: $('#wa').value, alamat: $('#alamat').value, metode: $('#metode').value,
          items: dipilih.map((c) => ({ produk_id: c.produk_id, ukuran: c.ukuran, jumlah: c.jumlah }))
        }
      });
      // Simpan data pesanan sebelum keranjang dibersihkan
      const dataModal = {
        orderId: hasil.nomor,
        namaPembeli: $('#nama').value,
        alamat: $('#alamat').value,
        metodePembayaran: $('#metode').value,
        items: dipilih.map((c) => ({
          nama: c.nama,
          ukuran: `${c.ukuran}${c.warna ? ' - ' + c.warna : ''}`,
          qty: c.jumlah
        })),
        totalHarga: subtotal + ONGKIR
      };

      state.cart = state.cart.filter((c) => !c.checked); // hanya produk yang di-checkout dihapus
      simpanCart();
      pergi('#/berhasil/' + hasil.nomor);

      // Munculkan pop-up instruksi pembayaran & tombol konfirmasi WhatsApp
      tampilkanModalPembayaran(dataModal);
    } catch (e) {
      if (e.status === 401) { setSesi(null, null); sessionStorage.setItem('flash', 'Sesi berakhir, silakan masuk lagi'); sessionStorage.setItem('next', '#/checkout'); pergi('#/masuk'); return; }
      $('#galat').innerHTML = `<div class="galat">${esc(e.message)}</div>`;
      tombol.disabled = false;
    }
  });
}

function halamanBerhasil(nomor) {
  app.innerHTML = `<div class="berhasil">
    <div class="centang">${IKON.centang}</div>
    <h1>Pesanan berhasil dibuat</h1>
    <div class="nomor-besar">${esc(nomor)}</div>
    <p class="redup">Pemilik butik akan memeriksa pesanan Anda dan menghubungi lewat WhatsApp.</p><br>
    <a class="tombol" href="#/">Lanjut belanja</a></div>`;
}

/* ---------- Masuk & Daftar ---------- */
function kolomSandi(id, label) {
  return `<div class="medan"><label for="${id}">${label}</label>
    <div class="sandi"><input id="${id}" type="password" autocomplete="off"><button type="button" data-lihat="${id}">Tampilkan</button></div></div>`;
}
function aktifkanLihatSandi() {
  $$('[data-lihat]').forEach((b) => b.addEventListener('click', () => {
    const i = $('#' + b.dataset.lihat);
    i.type = i.type === 'password' ? 'text' : 'password';
    b.textContent = i.type === 'password' ? 'Tampilkan' : 'Sembunyikan';
  }));
}
function setelahMasuk(hasil) {
  setSesi(hasil.token, hasil.user);
  const next = sessionStorage.getItem('next');
  sessionStorage.removeItem('next');
  if (hasil.user.role === 'admin') pergi('#/admin/pesanan');
  else pergi(next || '#/');
}

function halamanMasuk() {
  const flash = sessionStorage.getItem('flash');
  sessionStorage.removeItem('flash');
  app.innerHTML = `<div class="form-kartu panel">
    <h1>Masuk</h1><p class="redup">Masuk untuk menyelesaikan pesanan Anda.</p><br>
    ${flash ? `<div class="info">${esc(flash)}</div>` : ''}
    <div id="galat"></div>
    <div class="medan"><label for="email">Email</label><input id="email" type="email" autocomplete="username"></div>
    ${kolomSandi('sandi', 'Kata sandi')}
    <button class="tombol penuh" id="btn-masuk">Masuk</button>
    <p class="alihan">Belum punya akun? <a href="#/daftar">Daftar</a></p>
  </div>`;
  aktifkanLihatSandi();
  const kirim = async () => {
    try {
      setelahMasuk(await api('/auth/login', { method: 'POST', body: { email: $('#email').value, password: $('#sandi').value } }));
    } catch (e) { $('#galat').innerHTML = `<div class="galat">${esc(e.message)}</div>`; }
  };
  $('#btn-masuk').addEventListener('click', kirim);
  $('#sandi').addEventListener('keydown', (e) => { if (e.key === 'Enter') kirim(); });
}

function halamanDaftar() {
  app.innerHTML = `<div class="form-kartu panel">
    <h1>Daftar</h1><p class="redup">Buat akun untuk berbelanja di Butik Putri.</p><br>
    <div id="galat"></div>
    <div class="medan"><label for="nama">Nama lengkap</label><input id="nama"></div>
    <div class="medan"><label for="email">Email</label><input id="email" type="email"></div>
    <div class="medan"><label for="wa">Nomor WhatsApp</label><input id="wa" inputmode="tel"></div>
    ${kolomSandi('sandi', 'Kata sandi (minimal 6 karakter)')}
    ${kolomSandi('sandi2', 'Konfirmasi kata sandi')}
    <button class="tombol penuh" id="btn-daftar">Daftar</button>
    <p class="alihan">Sudah punya akun? <a href="#/masuk">Masuk</a></p>
  </div>`;
  aktifkanLihatSandi();
  $('#btn-daftar').addEventListener('click', async () => {
    const v = { nama: $('#nama').value.trim(), email: $('#email').value.trim(), whatsapp: $('#wa').value.trim(), password: $('#sandi').value };
    const galat = (m) => { $('#galat').innerHTML = `<div class="galat">${esc(m)}</div>`; };
    if (!v.nama || !v.email || !v.whatsapp || !v.password) return galat('Semua kolom wajib diisi');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return galat('Format email tidak benar');
    if (v.password.length < 6) return galat('Kata sandi minimal 6 karakter');
    if (v.password !== $('#sandi2').value) return galat('Konfirmasi kata sandi tidak sama');
    try { setelahMasuk(await api('/auth/register', { method: 'POST', body: v })); }
    catch (e) { galat(e.message); }
  });
}

/* =========================================================
   HALAMAN ADMIN
   ========================================================= */
function wajibAdmin() {
  if (state.user && state.user.role === 'admin') return true;
  sessionStorage.setItem('flash', 'Halaman ini hanya untuk admin');
  pergi('#/masuk');
  return false;
}
function adminNav(aktif) {
  return `<div class="admin-nav">
    <a href="#/admin/pesanan" class="${aktif === 'pesanan' ? 'aktif' : ''}">Pesanan masuk</a>
    <a href="#/admin/produk" class="${aktif === 'produk' ? 'aktif' : ''}">Kelola produk dan stok</a></div>`;
}
const statusHtml = (s) => `<span class="status ${s}">${s}</span>`;

/* ---------- Pesanan masuk ---------- */
async function adminPesanan() {
  if (!wajibAdmin()) return;
  let filter = '';
  app.innerHTML = adminNav('pesanan') + '<div id="isi"></div>';

  async function muatIsi() {
    const { pesanan, jumlahBaru } = await api('/admin/pesanan' + (filter ? '?status=' + filter : ''));
    const hariIni = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    $('#isi').innerHTML = `
      <div class="judul-baris">
        <div><h1>Pesanan masuk</h1><p class="redup">${hariIni}</p></div>
        <span class="lonceng" aria-label="${jumlahBaru} pesanan baru">${IKON.lonceng}${jumlahBaru ? `<span class="lencana">${jumlahBaru}</span>` : ''}</span>
      </div>
      ${jumlahBaru ? `<div class="banner">${IKON.lonceng} Pesanan baru masuk: ${jumlahBaru} pesanan belum diperiksa</div>` : ''}
      <div class="judul-baris"><h2>Daftar pesanan</h2>
        <select class="saring" id="filter" aria-label="Saring status">
          <option value="">Semua status</option>
          ${['Baru', 'Diproses', 'Dikirim', 'Selesai'].map((s) => `<option ${s === filter ? 'selected' : ''}>${s}</option>`).join('')}
        </select></div>
      <div class="tabel-bungkus"><table>
        <thead><tr><th>No. pesanan</th><th>Produk</th><th>Pelanggan</th><th>Waktu</th><th>Status</th><th></th></tr></thead>
        <tbody>${pesanan.length ? pesanan.map((o) => `
          <tr class="klik" data-id="${o.id}">
            <td><b>${esc(o.nomor)}</b></td><td>${esc(o.produk)}</td><td>${esc(o.nama)}</td>
            <td>${waktu(o.created_at)}</td><td>${statusHtml(o.status)}</td><td aria-hidden="true">›</td></tr>`).join('')
          : '<tr><td colspan="6" class="redup">Belum ada pesanan.</td></tr>'}</tbody></table></div>`;
    $('#filter').addEventListener('change', (e) => { filter = e.target.value; muatIsi(); });
    $$('tr.klik').forEach((tr) => tr.addEventListener('click', () => pergi('#/admin/pesanan/' + tr.dataset.id)));
  }
  await muatIsi();
}

/* ---------- Detail pesanan + alur status ---------- */
const AKSI_STATUS = { Baru: ['Diproses', 'Proses pesanan'], Diproses: ['Dikirim', 'Tandai dikirim'], Dikirim: ['Selesai', 'Tandai selesai'] };

async function adminDetailPesanan(id) {
  if (!wajibAdmin()) return;
  const { pesanan: o, items, riwayat } = await api('/admin/pesanan/' + id);
  const aksi = AKSI_STATUS[o.status];

  app.innerHTML = adminNav('pesanan') + `
    <a class="kembali" href="#/admin/pesanan">← Kembali ke daftar</a>
    <div class="judul-baris"><div><h1>${esc(o.nomor)}</h1><p class="redup">${waktu(o.created_at)}</p></div>${statusHtml(o.status)}</div>
    <div class="detail-admin">
      <div class="tumpuk">
        <div class="panel"><h3>Produk dipesan</h3>
          <div class="tabel-bungkus" style="border:0"><table>
            <thead><tr><th>Produk</th><th>Ukuran</th><th class="angka">Jumlah</th><th class="angka">Harga satuan</th><th class="angka">Subtotal</th></tr></thead>
            <tbody>${items.map((i) => `<tr><td>${esc(i.nama_produk)}</td><td>${esc(i.ukuran)}</td><td class="angka">${i.jumlah}</td><td class="angka">${rp(i.harga)}</td><td class="angka">${rp(i.harga * i.jumlah)}</td></tr>`).join('')}</tbody>
          </table></div></div>
        <div class="panel"><h3>Data pelanggan</h3>
          <dl class="spesifikasi" style="border:0;padding:0;margin:0">
            <dt>Nama</dt><dd>${esc(o.nama)}</dd><dt>WhatsApp</dt><dd>${esc(o.whatsapp)}</dd><dt>Alamat</dt><dd>${esc(o.alamat)}</dd>
          </dl></div>
      </div>
      <div class="tumpuk">
        <div class="panel"><h3>Ringkasan</h3>
          <div class="ringkas"><span>Subtotal</span><span>${rp(o.subtotal)}</span></div>
          <div class="ringkas"><span>Pengiriman</span><span>${rp(o.ongkir)}</span></div>
          <div class="ringkas total"><span>Total</span><span>${rp(o.total)}</span></div>
          <div class="ringkas"><span class="redup">Pembayaran</span><span>${esc(o.metode)}</span></div>
          ${o.no_resi ? `<div class="ringkas"><span class="redup">No. resi</span><span>${esc(o.no_resi)}</span></div>` : ''}
        </div>
        <div class="panel"><h3>Ubah status</h3>
          <div id="galat"></div>
          ${aksi ? `
            ${aksi[0] === 'Dikirim' ? '<div class="medan"><label for="resi">Nomor resi (boleh dikosongkan)</label><input id="resi"></div>' : ''}
            <button class="tombol penuh" id="btn-status">${aksi[1]}</button>`
            : '<p class="redup">Pesanan sudah selesai.</p>'}
        </div>
        <div class="panel"><h3>Riwayat status</h3>
          <ul class="riwayat">${riwayat.map((r) => `<li><span class="titik"></span>${statusHtml(r.status)}<span class="redup kecil">${waktu(r.created_at)}</span></li>`).join('')}</ul></div>
      </div>
    </div>`;

  const btn = $('#btn-status');
  if (btn) btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      await api(`/admin/pesanan/${id}/status`, { method: 'PATCH', body: { status: aksi[0], no_resi: $('#resi') ? $('#resi').value : '' } });
      toast('Status diubah menjadi ' + aksi[0]);
      await adminDetailPesanan(id);
    } catch (e) { $('#galat').innerHTML = `<div class="galat">${esc(e.message)}</div>`; btn.disabled = false; }
  });
}

/* ---------- Kelola produk dan stok ---------- */
async function adminProduk() {
  if (!wajibAdmin()) return;
  const produk = await api('/admin/produk');
  app.innerHTML = adminNav('produk') + `
    <div class="judul-baris"><div><h1>Kelola produk dan stok</h1><p class="redup">${produk.length} produk</p></div>
      <a class="tombol" href="#/admin/produk/baru">Tambah produk</a></div>
    <div class="tabel-bungkus"><table>
      <thead><tr><th>ID</th><th>Nama</th><th>Kategori</th><th>Bahan</th><th class="angka">Harga</th><th class="angka">Stok</th><th></th></tr></thead>
      <tbody>${produk.map((p) => `<tr>
        <td>${esc(p.id)}</td><td>${esc(p.nama)}</td><td>${esc(p.kategori)}</td><td>${esc(p.bahan)}</td>
        <td class="angka">${rp(p.harga)}</td><td class="angka ${p.stok === 0 ? 'stok habis' : ''}">${p.stok}</td>
        <td><a class="tombol garis kecil" href="#/admin/produk/${esc(p.id)}/edit">Edit</a></td></tr>`).join('')}</tbody>
    </table></div>`;
}

/* ---------- Form tambah / edit produk + varian warna + atur padu padan (Graph) ---------- */
async function adminFormProduk(id) {
  if (!wajibAdmin()) return;
  const semua = await api('/admin/produk');
  const lama = id ? await api('/produk/' + encodeURIComponent(id)) : null;
  const relasiLama = new Map((lama ? lama.rekomendasi : []).map((r) => [r.id, r.bobot]));
  const p = lama || { nama: '', kategori: '', warna: '', bahan: '', ukuran: ['S', 'M', 'L', 'XL'], harga: '', stok: '', foto_url: '' };
  const varianAwal = parseVarian(p);
  const kategoriAda = [...new Set(semua.map((x) => x.kategori).filter(Boolean))];
  const lain = semua.filter((x) => x.id !== id);
  const katAwal = p.kategori || kategoriAda[0] || '';

  const barisVarianHtml = (v = { warna: '', foto: '' }) => `
    <div class="varian-input-baris" style="display:grid;grid-template-columns:1fr 1.4fr auto;gap:8px;margin-bottom:8px;align-items:center">
      <input type="text" class="inp-warna" placeholder="Nama warna (misal: Putih)" value="${esc(v.warna)}">
      <input type="text" class="inp-foto" placeholder="Link foto (/images/putih.jpg)" value="${esc(v.foto)}">
      <button type="button" class="ikon-btn hapus-varian" title="Hapus warna" style="padding:6px 10px;border:1px solid #DDD;border-radius:8px">✕</button>
    </div>`;

  app.innerHTML = adminNav('produk') + `
    <a class="kembali" href="#/admin/produk">← Kembali ke daftar produk</a>
    <h1>${lama ? 'Edit produk ' + esc(lama.id) : 'Tambah produk'}</h1><br>
    <div class="dua-kolom" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)">
      <div class="panel">
        <h3>Data produk</h3>
        <div id="galat"></div>
        <div class="medan"><label for="f-nama">Nama produk</label><input id="f-nama" value="${esc(p.nama)}"></div>
        <div class="medan">
          <label for="f-kat-select">Kategori</label>
          <select id="f-kat-select">
            ${kategoriAda.map((k) => `<option value="${esc(k)}" ${k === katAwal ? 'selected' : ''}>${esc(k)}</option>`).join('')}
            <option value="__baru__" ${kategoriAda.length === 0 ? 'selected' : ''}>+ Tambah kategori baru...</option>
          </select>
          <input id="f-kat" type="text" placeholder="Ketik kategori baru (misal: Inner, Blouse, Outer)" value="${esc(katAwal)}" style="margin-top:8px;${kategoriAda.length > 0 ? 'display:none' : ''}">
        </div>
        <div class="medan"><label for="f-bahan">Bahan</label><input id="f-bahan" value="${esc(p.bahan)}"></div>
        <div class="baris-dua">
          <div class="medan"><label for="f-harga">Harga (Rp)</label><input id="f-harga" type="number" min="0" value="${esc(p.harga)}"></div>
          <div class="medan"><label for="f-stok">Stok</label><input id="f-stok" type="number" min="0" value="${esc(p.stok)}"></div>
        </div>
        <div class="medan"><span class="label-kecil">Ukuran tersedia</span>
          <div class="ukuran-cek">${['S', 'M', 'L', 'XL'].map((u) => `<label><input type="checkbox" name="ukuran" value="${u}" ${p.ukuran.includes(u) ? 'checked' : ''}> ${u}</label>`).join('')}</div></div>
        <div class="medan">
          <label>Varian warna & foto masing-masing</label>
          <p class="redup kecil" style="margin-bottom:8px">Isi nama warna dan link fotonya (boleh dikosongkan jika belum ada foto).</p>
          <div id="daftar-varian-input">
            ${varianAwal.map((v) => barisVarianHtml(v)).join('')}
          </div>
          <button type="button" class="tombol garis kecil" id="btn-tambah-varian" style="margin-top:4px">+ Tambah pilihan warna</button>
        </div>
      </div>
      <div class="panel">
        <h3>Cocok dipadukan dengan</h3>
        <p class="redup kecil">Centang produk yang cocok, lalu pilih skor. Hubungan berlaku dua arah: produk yang dipilih otomatis menampilkan produk ini juga.</p><br>
        ${lain.length ? lain.map((x) => {
          const b = relasiLama.get(x.id);
          return `<div class="relasi-baris" data-id="${esc(x.id)}">
            <input type="checkbox" aria-label="Padukan dengan ${esc(x.nama)}" ${b ? 'checked' : ''}>
            <span>${esc(x.nama)} <span class="redup kecil">(${esc(x.id)})</span></span>
            <select ${b ? '' : 'disabled'} aria-label="Skor kecocokan ${esc(x.nama)}">
              ${[1, 2, 3].map((n) => `<option value="${n}" ${(b || 2) === n ? 'selected' : ''}>${n} - ${SKOR_LABEL[n]}</option>`).join('')}
            </select></div>`;
        }).join('') : '<p class="redup">Belum ada produk lain.</p>'}
      </div>
    </div><br>
    <button class="tombol" id="btn-simpan">${lama ? 'Simpan perubahan' : 'Simpan produk'}</button>`;

  $('#f-kat-select').addEventListener('change', (e) => {
    const inputKat = $('#f-kat');
    if (e.target.value === '__baru__') {
      inputKat.style.display = 'block';
      inputKat.value = '';
      inputKat.focus();
    } else {
      inputKat.style.display = 'none';
      inputKat.value = e.target.value;
    }
  });

  $('#btn-tambah-varian').addEventListener('click', () => {
    $('#daftar-varian-input').insertAdjacentHTML('beforeend', barisVarianHtml());
  });
  $('#daftar-varian-input').addEventListener('click', (e) => {
    if (!e.target.closest('.hapus-varian')) return;
    const semuaBaris = $$('.varian-input-baris');
    if (semuaBaris.length > 1) e.target.closest('.varian-input-baris').remove();
    else {
      semuaBaris[0].querySelector('.inp-warna').value = '';
      semuaBaris[0].querySelector('.inp-foto').value = '';
    }
  });

  $$('.relasi-baris input[type=checkbox]').forEach((cb) => cb.addEventListener('change', () => {
    cb.closest('.relasi-baris').querySelector('select').disabled = !cb.checked;
  }));

  $('#btn-simpan').addEventListener('click', async () => {
    const barisVarian = $$('.varian-input-baris').map((b) => ({
      warna: b.querySelector('.inp-warna').value.trim(),
      foto: b.querySelector('.inp-foto').value.trim()
    })).filter((v) => v.warna || v.foto);

    const katRaw = $('#f-kat').value.trim();
    const katRapi = katRaw ? katRaw.charAt(0).toUpperCase() + katRaw.slice(1) : '';
    const adaFoto = barisVarian.some((v) => v.foto);
    const body = {
      nama: $('#f-nama').value, kategori: katRapi,
      warna: barisVarian.map((v) => v.warna).filter(Boolean).join(', '),
      bahan: $('#f-bahan').value, harga: $('#f-harga').value, stok: $('#f-stok').value,
      foto_url: adaFoto ? barisVarian.map((v) => v.foto).join(' | ') : '',
      ukuran: $$('input[name=ukuran]:checked').map((c) => c.value),
      relasi: $$('.relasi-baris').filter((r) => r.querySelector('input').checked)
        .map((r) => ({ id: r.dataset.id, bobot: Number(r.querySelector('select').value) }))
    };
    $('#btn-simpan').disabled = true;
    try {
      await api(lama ? '/admin/produk/' + encodeURIComponent(lama.id) : '/admin/produk', { method: lama ? 'PUT' : 'POST', body });
      toast(lama ? 'Perubahan disimpan' : 'Produk ditambahkan');
      pergi('#/admin/produk');
    } catch (e) {
      $('#galat').innerHTML = `<div class="galat">${esc(e.message)}</div>`;
      $('#btn-simpan').disabled = false;
      window.scrollTo(0, 0);
    }
  });
}