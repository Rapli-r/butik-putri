// ============================================================
// PENGATURAN DATA REKENING & WHATSAPP BUTIK PUTRI
// ============================================================
const CONFIG_BUTIK = {
  namaToko: "Butik Putri",
  nomorWA: "6281525848722", // Ganti dengan nomor WA Ibu Putri (awali dengan 62)
  namaBank: "Bank BRI",
  noRekening: "1234-01-005678-53-2",
  atasNama: "Putri (Butik Putri)",
  gambarQRIS: "/images/qris-butik.png" // Akan pakai QR contoh otomatis jika file belum ada
};

// ============================================================
// INJEKSI STYLE & ELEMENT POP-UP KE HALAMAN WEB
// ============================================================
(function initPaymentModal() {
  const style = document.createElement("style");
  style.textContent = `
    .bp-modal-overlay {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(25, 15, 18, 0.65);
      backdrop-filter: blur(4px);
      z-index: 9999;
      align-items: center;
      justify-content: center;
      padding: 16px;
      font-family: inherit;
    }
    .bp-modal-overlay.active {
      display: flex;
      animation: bpFadeIn 0.2s ease-out;
    }
    .bp-modal-card {
      background: #FAF8F6;
      border: 2px solid #8B1E3F;
      border-radius: 16px;
      max-width: 440px;
      width: 100%;
      padding: 24px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.25);
      color: #1F1F1F;
      position: relative;
      max-height: 90vh;
      overflow-y: auto;
    }
    .bp-modal-badge {
      display: inline-block;
      background: #F3E5E9;
      color: #8B1E3F;
      font-size: 12px;
      font-weight: 700;
      padding: 4px 12px;
      border-radius: 999px;
      margin-bottom: 8px;
    }
    .bp-modal-title {
      margin: 0 0 6px;
      font-size: 20px;
      font-weight: 700;
      color: #1A1A1A;
    }
    .bp-modal-subtitle {
      margin: 0 0 16px;
      font-size: 13.5px;
      color: #555;
      line-height: 1.5;
    }
    .bp-box-info {
      background: #FFFFFF;
      border: 1px solid #E5DCE0;
      border-radius: 12px;
      padding: 14px;
      margin-bottom: 14px;
    }
    .bp-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13.5px;
      margin-bottom: 6px;
    }
    .bp-row:last-child { margin-bottom: 0; }
    .bp-total {
      font-size: 17px;
      font-weight: 700;
      color: #8B1E3F;
    }
    .bp-rek-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #F8F1F3;
      border: 1px dashed #8B1E3F;
      padding: 10px 12px;
      border-radius: 10px;
      margin-top: 8px;
    }
    .bp-btn-copy {
      background: #8B1E3F;
      color: #FFF;
      border: none;
      border-radius: 8px;
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .bp-btn-copy:hover { background: #6E1631; }
    .bp-qris-wrap {
      text-align: center;
      padding: 10px 0;
    }
    .bp-qris-wrap img, .bp-qris-wrap svg {
      width: 180px;
      height: 180px;
      border-radius: 10px;
      border: 1px solid #DDD;
      padding: 8px;
      background: #FFF;
    }
    .bp-btn-wa {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      background: #25D366;
      color: #FFFFFF;
      text-decoration: none;
      font-weight: 700;
      font-size: 14.5px;
      padding: 13px 16px;
      border-radius: 12px;
      border: none;
      cursor: pointer;
      box-sizing: border-box;
      margin-top: 8px;
      transition: background 0.2s;
    }
    .bp-btn-wa:hover { background: #1EBE5D; }
    .bp-btn-close {
      width: 100%;
      background: transparent;
      color: #666;
      border: 1px solid #D6D0D2;
      border-radius: 12px;
      padding: 10px;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
      margin-top: 8px;
    }
    .bp-btn-close:hover { background: #EFECE9; }
    @keyframes bpFadeIn {
      from { opacity: 0; transform: scale(0.96); }
      to { opacity: 1; transform: scale(1); }
    }
  `;
  document.head.appendChild(style);

  const modalHTML = `
    <div id="bpPaymentModal" class="bp-modal-overlay">
      <div class="bp-modal-card">
        <span class="bp-modal-badge">Pesanan Masuk ke Antrean (Queue)</span>
        <h3 class="bp-modal-title">Pesanan Berhasil Dibuat!</h3>
        <p class="bp-modal-subtitle" id="bpModalDesc">
          Silakan selesaikan pembayaran dan kirim bukti konfirmasi ke WhatsApp Ibu Putri.
        </p>

        <div class="bp-box-info">
          <div class="bp-row">
            <span>Kode Pesanan</span>
            <strong id="bpOrderId">#ORD-001</strong>
          </div>
          <div class="bp-row">
            <span>Metode Pembayaran</span>
            <strong id="bpPaymentMethod">Transfer Bank</strong>
          </div>
          <div class="bp-row" style="border-top:1px solid #EEE; padding-top:8px; margin-top:8px;">
            <span>Total Tagihan</span>
            <span class="bp-total" id="bpTotalPrice">Rp 0</span>
          </div>
        </div>

        <div id="bpPaymentDetailArea" class="bp-box-info"></div>

        <a id="bpWaLink" href="#" target="_blank" class="bp-btn-wa">
          Konfirmasi Pesanan ke WhatsApp
        </a>
        <button type="button" class="bp-btn-close" onclick="tutupModalPembayaran()">
          Tutup & Kembali ke Katalog
        </button>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML("beforeend", modalHTML);
})();

// ============================================================
// FUNGSI UTAMA UNTUK MEMUNCULKAN POP-UP PEMBAYARAN
// ============================================================
function formatRupiah(angka) {
  return "Rp " + Number(angka || 0).toLocaleString("id-ID");
}

function salinRekening(teks, btn) {
  navigator.clipboard.writeText(teks);
  const labelAwal = btn.textContent;
  btn.textContent = "Tersalin!";
  setTimeout(() => (btn.textContent = labelAwal), 2000);
}

function tutupModalPembayaran() {
  document.getElementById("bpPaymentModal").classList.remove("active");
}

function tampilkanModalPembayaran(data) {
  const modal = document.getElementById("bpPaymentModal");
  const orderId = data.orderId || "ORD-" + Math.floor(1000 + Math.random() * 9000);
  const nama = data.namaPembeli || "Pelanggan";
  const alamat = data.alamat || "-";
  const metode = data.metodePembayaran || "Transfer Bank";
  const total = data.totalHarga || 0;
  const items = data.items || [];

  document.getElementById("bpOrderId").textContent = orderId;
  document.getElementById("bpPaymentMethod").textContent = metode;
  document.getElementById("bpTotalPrice").textContent = formatRupiah(total);

  const detailArea = document.getElementById("bpPaymentDetailArea");
  const descEl = document.getElementById("bpModalDesc");

  // Sesuaikan konten berdasarkan metode pembayaran yang dipilih
  if (metode === "Transfer Bank") {
    descEl.textContent = "Silakan transfer sesuai total tagihan ke rekening di bawah ini, lalu kirim bukti transfer via WhatsApp.";
    detailArea.innerHTML = `
      <div style="font-size:13px; color:#555;">Tujuan Transfer:</div>
      <div style="font-weight:700; font-size:15px; margin-top:2px;">${CONFIG_BUTIK.namaBank} — a.n. ${CONFIG_BUTIK.atasNama}</div>
      <div class="bp-rek-box">
        <strong style="font-size:15px; letter-spacing:0.5px;">${CONFIG_BUTIK.noRekening}</strong>
        <button type="button" class="bp-btn-copy" onclick="salinRekening('${CONFIG_BUTIK.noRekening}', this)">Salin</button>
      </div>
    `;
  } else if (metode === "QRIS") {
    descEl.textContent = "Scan kode QRIS di bawah menggunakan m-Banking atau e-Wallet (Dana/OVO/GoPay/ShopeePay).";
    detailArea.innerHTML = `
      <div class="bp-qris-wrap">
        <div style="font-weight:700; font-size:13px; margin-bottom:8px;">QRIS ${CONFIG_BUTIK.namaToko}</div>
        <img src="${CONFIG_BUTIK.gambarQRIS}" alt="QRIS Butik Putri"
             onerror="this.outerHTML='<svg viewBox=\\'0 0 100 100\\'><rect width=\\'100\\' height=\\'100\\' fill=\\'#fff\\'/><path d=\\'M10,10 h25 v25 h-25 z M15,15 v15 h15 v-15 z M20,20 h5 v5 h-5 z M65,10 h25 v25 h-25 z M70,15 v15 h15 v-15 z M75,20 h5 v5 h-5 z M10,65 h25 v25 h-25 z M15,70 v15 h15 v-15 z M20,75 h5 v5 h-5 z M45,15 h10 v10 h-10 z M45,35 h10 v20 h-10 z M15,45 h20 v10 h-20 z M65,45 h25 v10 h-25 z M45,65 h15 v25 h-15 z M70,70 h20 v20 h-20 z\\' fill=\\'#111\\'/></svg>'" />
        <div style="font-size:12px; color:#666; margin-top:6px;">NMID: ID1026000088912 — BUTIK PUTRI</div>
      </div>
    `;
  } else {
    descEl.textContent = "Pesanan COD Anda sudah masuk antrean. Siapkan uang pas saat kurir mengantar pesanan ke alamat Anda.";
    detailArea.innerHTML = `
      <div style="font-size:13.5px; line-height:1.5;">
        <strong>Status:</strong> Menunggu Konfirmasi Pengiriman<br>
        <strong>Alamat Tujuan:</strong> ${alamat}
      </div>
    `;
  }

  // Susun rincian belanja untuk pesan WhatsApp otomatis
  const daftarItemTeks = items.length > 0
    ? items.map((item, i) => `${i + 1}. ${item.nama || item.name} (${item.ukuran || item.size || "-"}) x${item.qty || item.quantity || 1}`).join("\n")
    : "- Sesuai rincian pesanan di web";

  const pesanWA = 
`Halo Ibu Putri (${CONFIG_BUTIK.namaToko}), saya ingin konfirmasi pesanan dari website:

*Kode Pesanan:* ${orderId}
*Nama Pemesan:* ${nama}
*Alamat:* ${alamat}

*Rincian Belanja:*
${daftarItemTeks}

*Total Tagihan:* ${formatRupiah(total)}
*Metode Pembayaran:* ${metode}

Berikut saya lampirkan bukti pembayarannya. Terima kasih!`;

  const waUrl = `https://wa.me/${CONFIG_BUTIK.nomorWA}?text=${encodeURIComponent(pesanWA)}`;
  document.getElementById("bpWaLink").href = waUrl;

  modal.classList.add("active");
}