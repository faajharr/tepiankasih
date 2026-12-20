(function(){
  "use strict";

  var HARGA = { "Perunggu": 49000, "Perak": 99000, "Emas": 149000 };
  var PERSEN_KOMISI = 0.2;

  /* Data contoh untuk memperlihatkan tampilan dashboard mitra.
     Komisi dihitung dari harga paket supaya angkanya selalu cocok. */
  var PEMBELI = [
    { nama: "Dita & Raka", paket: "Perunggu", tanggal: "19 Desember 2026", status: "belum", statusLabel: "Belum bayar", catatan: "Masih memilih template", komisiStatus: "belum" },
    { nama: "Sinta & Bimo", paket: "Perak", tanggal: "18 Desember 2026", status: "menunggu", statusLabel: "Menunggu pembayaran", catatan: "Sudah memilih template Perak", komisiStatus: "belum" },
    { nama: "Lala & Nanda", paket: "Emas", tanggal: "16 Desember 2026", status: "lunas", statusLabel: "Sudah lunas", catatan: "Undangan aktif 12 bulan", komisiStatus: "siap" },
    { nama: "Putri & Yoga", paket: "Perak", tanggal: "15 Desember 2026", status: "lunas", statusLabel: "Sudah lunas", catatan: "Undangan aktif 6 bulan", komisiStatus: "siap" },
    { nama: "Nadia & Fikri", paket: "Perak", tanggal: "12 Desember 2026", status: "lunas", statusLabel: "Sudah lunas", catatan: "Undangan aktif 6 bulan", komisiStatus: "siap" },
    { nama: "Rina & Dimas", paket: "Perunggu", tanggal: "10 Desember 2026", status: "lunas", statusLabel: "Sudah lunas", catatan: "Undangan aktif 3 bulan", komisiStatus: "sudah" },
    { nama: "Maya & Arif", paket: "Emas", tanggal: "8 Desember 2026", status: "lunas", statusLabel: "Sudah lunas", catatan: "Undangan aktif 12 bulan", komisiStatus: "sudah" },
    { nama: "Tia & Galih", paket: "Perak", tanggal: "2 Desember 2026", status: "lunas", statusLabel: "Sudah lunas", catatan: "Undangan aktif 6 bulan", komisiStatus: "sudah" }
  ];

  var RIWAYAT = [
    { tanggal: "15 Desember 2026", jumlah: 59400, tujuan: "Transfer ke rekening mitra", status: "Selesai", rincian: "Komisi Rina & Dimas, Maya & Arif, dan Tia & Galih" }
  ];

  var mitra = {
    nama: "Sari Wulandari",
    jenis: "Mitra penyedia pernikahan",
    kota: "Sambas",
    email: "sari@contoh.id"
  };

  function $(id){ return document.getElementById(id); }
  function semua(sel, akar){ return Array.prototype.slice.call((akar || document).querySelectorAll(sel)); }
  function rupiah(n){ return "Rp" + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function komisiDari(paket){ return Math.round(HARGA[paket] * PERSEN_KOMISI); }
  function escapeHtml(s){
    return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function slugNama(nama){
    var s = String(nama || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return s || "mitra";
  }
  function inisial(nama){
    var kata = String(nama || "Mitra").trim().split(/\s+/).filter(Boolean);
    if (!kata.length) return "M";
    if (kata.length === 1) return kata[0].slice(0, 2).toUpperCase();
    return (kata[0].charAt(0) + kata[1].charAt(0)).toUpperCase();
  }
  function linkPromosi(){ return "tepiankasih.id/?mitra=" + slugNama(mitra.nama); }
  function kodeMitra(){
    var kata = String(mitra.nama || "Mitra").trim().split(/\s+/)[0] || "MITRA";
    return "TK-" + kata.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
  }

  function hitung(){
    var hasil = { calon: PEMBELI.length, lunas: 0, menunggu: 0, belum: 0, totalKomisi: 0, siap: 0, sudah: 0, belumMasuk: 0 };
    PEMBELI.forEach(function(p){
      var k = komisiDari(p.paket);
      if (p.status === "lunas"){
        hasil.lunas += 1;
        hasil.totalKomisi += k;
        if (p.komisiStatus === "siap") hasil.siap += k;
        if (p.komisiStatus === "sudah") hasil.sudah += k;
      } else {
        if (p.status === "menunggu") hasil.menunggu += 1;
        if (p.status === "belum") hasil.belum += 1;
        hasil.belumMasuk += k;
      }
    });
    return hasil;
  }

  function tagPaket(paket){
    return '<span class="paket-tag tag-' + paket.toLowerCase() + '">' + escapeHtml(paket) + "</span>";
  }
  function tagStatus(p){
    var kelas = p.status === "lunas" ? "pantau-st-aktif" : (p.status === "menunggu" ? "pantau-st-menunggu" : "pantau-st-draft");
    return '<span class="pantau-chip ' + kelas + '">' + escapeHtml(p.statusLabel) + "</span>";
  }
  function labelKomisi(p){
    if (p.status !== "lunas") return { teks: "Belum masuk", kelas: "mitra-komisi-belum" };
    if (p.komisiStatus === "siap") return { teks: "Siap dicairkan", kelas: "mitra-komisi-siap" };
    return { teks: "Sudah dicairkan", kelas: "mitra-komisi-sudah" };
  }

  function itemPembeli(p){
    var k = labelKomisi(p);
    return '<article class="mitra-item">' +
      '<div class="mitra-item-main">' +
        '<div class="mitra-item-top"><h4>' + escapeHtml(p.nama) + "</h4>" + tagStatus(p) + "</div>" +
        "<p>" + tagPaket(p.paket) + "<span>Tercatat " + escapeHtml(p.tanggal) + "</span><span>" + escapeHtml(p.catatan) + "</span></p>" +
      "</div>" +
      '<div class="mitra-item-angka">' +
        "<div><small>Harga paket</small><b>" + rupiah(HARGA[p.paket]) + "</b></div>" +
        '<div><small>Komisi 20 persen</small><b>' + rupiah(komisiDari(p.paket)) + '</b><span class="mitra-komisi-label ' + k.kelas + '">' + k.teks + "</span></div>" +
      "</div>" +
    "</article>";
  }

  function renderPembeli(filter, cari){
    var list = $("mitraPembeliList");
    var status = $("mitraPembeliStatus");
    var kata = String(cari || "").trim().toLowerCase();
    var tampil = PEMBELI.filter(function(p){
      var cocokFilter = filter === "semua" || p.status === filter;
      var cocokCari = !kata || (p.nama + " " + p.paket + " " + p.statusLabel).toLowerCase().indexOf(kata) !== -1;
      return cocokFilter && cocokCari;
    });
    if (!tampil.length){
      list.innerHTML = '<div class="pantau-empty"><p>Tidak ada pembeli contoh yang cocok dengan pencarian atau saringan ini.</p></div>';
    } else {
      list.innerHTML = tampil.map(itemPembeli).join("");
    }
    status.textContent = "Menampilkan " + tampil.length + " dari " + PEMBELI.length + " calon pembeli contoh.";
  }

  function renderSemua(){
    var h = hitung();

    $("mitraSaldoSiap").textContent = rupiah(h.siap);
    $("mitraSaldoDetail").textContent = "Dari " + PEMBELI.filter(function(p){ return p.komisiStatus === "siap"; }).length +
      " pembeli yang sudah lunas dan komisinya belum dicairkan.";
    $("mitraStatCalon").textContent = h.calon;
    $("mitraStatLunas").textContent = h.lunas;
    $("mitraStatKomisi").textContent = rupiah(h.totalKomisi);

    $("komisiTotal").textContent = rupiah(h.totalKomisi);
    $("komisiSiap").textContent = rupiah(h.siap);
    $("komisiSudah").textContent = rupiah(h.sudah);
    $("komisiBelum").textContent = rupiah(h.belumMasuk);

    $("mitraLinkCalon").textContent = h.calon + " orang (contoh)";
    $("mitraLinkLunas").textContent = h.lunas + " orang (contoh)";

    semua("[data-pembeli-count]").forEach(function(el){
      var kunci = el.getAttribute("data-pembeli-count");
      var n = kunci === "semua" ? h.calon : h[kunci];
      el.textContent = " (" + n + ")";
    });

    $("mitraPembeliTerbaru").innerHTML = PEMBELI.slice(0, 4).map(itemPembeli).join("");
    $("mitraKomisiList").innerHTML = PEMBELI.map(itemPembeli).join("");
    $("mitraRiwayatList").innerHTML = RIWAYAT.map(function(r){
      return '<article class="mitra-riwayat-item">' +
        '<div><b>' + rupiah(r.jumlah) + "</b><small>" + escapeHtml(r.tanggal) + " · " + escapeHtml(r.tujuan) + "</small>" +
        "<p>" + escapeHtml(r.rincian) + "</p></div>" +
        '<span class="pantau-chip pantau-st-aktif">' + escapeHtml(r.status) + "</span>" +
      "</article>";
    }).join("");

    var aktif = document.querySelector("[data-pembeli-filter][aria-pressed='true']");
    renderPembeli(aktif ? aktif.getAttribute("data-pembeli-filter") : "semua", $("mitraCariPembeli").value);
    perbaruiProfil();
  }

  function teksPromosi(){
    return "Halo, kalau sedang menyiapkan undangan pernikahan digital, coba lihat TepianKasih. " +
      "Template bernapas Melayu, ada Koleksi Tanpa Wajah, Kabar Kehadiran, dan Link Khusus nama tamu untuk paket Perak. " +
      "Harga mulai Rp49.000, masa aktif berjalan setelah pembayaran lunas. " +
      "Lihat katalognya lewat link ini: " + linkPromosi();
  }

  function perbaruiProfil(){
    $("mitraGreeting").textContent = "Halo, " + mitra.nama;
    $("mitraAvatar").textContent = inisial(mitra.nama);
    $("mitraAccountName").textContent = mitra.nama;
    $("mitraAccountMeta").textContent = mitra.jenis + (mitra.kota ? " · " + mitra.kota : "");
    $("profilNama").textContent = mitra.nama;
    $("profilJenis").textContent = mitra.jenis;
    $("profilKota").textContent = mitra.kota || "Belum diisi";
    $("profilEmail").textContent = mitra.email;
    semua("[data-mitra-link]").forEach(function(el){ el.textContent = linkPromosi(); });
    semua("[data-mitra-kode]").forEach(function(el){ el.textContent = kodeMitra(); });
    $("mitraTeksPromosi").value = teksPromosi();
    $("mitraWaShare").href = "https://wa.me/?text=" + encodeURIComponent(teksPromosi());
  }

  function salinTeks(teks, statusEl, pesan){
    function selesai(ok){
      if (statusEl) statusEl.textContent = ok ? pesan : "Belum bisa menyalin otomatis. Tekan lama teksnya lalu salin manual.";
    }
    if (navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(teks).then(function(){ selesai(true); }, function(){ cadangan(); });
    } else {
      cadangan();
    }
    function cadangan(){
      var ta = document.createElement("textarea");
      ta.value = teks;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      selesai(ok);
    }
  }

  /* Pintu masuk: tab masuk dan daftar */
  function tampilGate(tab){
    semua("[data-gate-tab]").forEach(function(btn){
      btn.setAttribute("aria-pressed", btn.getAttribute("data-gate-tab") === tab ? "true" : "false");
    });
    $("mitraLoginForm").hidden = tab !== "masuk";
    $("mitraDaftarForm").hidden = tab !== "daftar";
    $("mitraDaftarSukses").hidden = true;
  }
  semua("[data-gate-tab]").forEach(function(btn){
    btn.addEventListener("click", function(){ tampilGate(btn.getAttribute("data-gate-tab")); });
  });

  $("mitraPasswordToggle").addEventListener("click", function(){
    var input = $("mitraPassword");
    var lihat = input.type === "password";
    input.type = lihat ? "text" : "password";
    this.textContent = lihat ? "Sembunyikan" : "Lihat";
    this.setAttribute("aria-pressed", lihat ? "true" : "false");
  });

  function masukDashboard(){
    $("mitraGate").hidden = true;
    $("mitraContent").hidden = false;
    document.title = "Dashboard Mitra Contoh TepianKasih";
    renderSemua();
    tampilTab("ringkasan");
    $("mitraGreeting").focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  $("mitraLoginForm").addEventListener("submit", function(ev){
    ev.preventDefault();
    var email = $("mitraEmail").value.trim();
    var sandi = $("mitraPassword").value;
    if (!email || email.indexOf("@") === -1 || !sandi){
      $("mitraLoginError").textContent = "Isi email dan kata sandi akun mitra contoh dulu.";
      return;
    }
    $("mitraLoginError").textContent = "";
    mitra = { nama: "Sari Wulandari", jenis: "Mitra penyedia pernikahan", kota: "Sambas", email: email };
    masukDashboard();
  });

  $("mitraDaftarForm").addEventListener("submit", function(ev){
    ev.preventDefault();
    var nama = $("daftarNama").value.trim();
    var jenis = $("daftarJenis").value;
    var wa = $("daftarWa").value.trim();
    var kota = $("daftarKota").value.trim();
    var email = $("daftarEmail").value.trim();
    var sandi = $("daftarPassword").value;
    if (!nama || !wa || !email || email.indexOf("@") === -1 || sandi.length < 6){
      $("mitraDaftarError").textContent = "Lengkapi nama, nomor WhatsApp, email yang benar, dan kata sandi minimal 6 karakter.";
      return;
    }
    $("mitraDaftarError").textContent = "";
    mitra = { nama: nama, jenis: jenis, kota: kota, email: email };
    $("mitraLoginForm").hidden = true;
    $("mitraDaftarForm").hidden = true;
    $("mitraDaftarSukses").hidden = false;
    $("mitraDaftarSuksesText").textContent = "Pendaftaran atas nama " + nama + " sebagai " + jenis +
      " terkirim sebagai contoh. Admin akan memeriksa pendaftaran ini. Setelah disetujui, mitra bisa masuk dari halaman ini dan mendapat link promosi sendiri.";
  });

  $("mitraLihatContohBtn").addEventListener("click", masukDashboard);
  $("mitraCepatBtn").addEventListener("click", function(){
    mitra = { nama: "Sari Wulandari", jenis: "Mitra penyedia pernikahan", kota: "Sambas", email: "sari@contoh.id" };
    masukDashboard();
  });
  $("mitraKeDaftarLink").addEventListener("click", function(){ tampilGate("daftar"); });
  $("mitraKembaliMasukBtn").addEventListener("click", function(){ tampilGate("masuk"); });
  $("mitraLogoutBtn").addEventListener("click", function(){
    $("mitraContent").hidden = true;
    $("mitraGate").hidden = false;
    tampilGate("masuk");
    window.scrollTo({ top: 0, behavior: "instant" });
    $("mitraJudul").focus({ preventScroll: true });
  });

  /* Tab dashboard */
  function tampilTab(nama){
    semua("[data-mitra-menu]").forEach(function(btn){
      if (btn.getAttribute("data-mitra-menu") === nama) btn.setAttribute("aria-current", "true");
      else btn.removeAttribute("aria-current");
    });
    semua("[data-mitra-page]").forEach(function(page){
      page.hidden = page.getAttribute("data-mitra-page") !== nama;
    });
  }
  semua("[data-mitra-menu]").forEach(function(btn){
    btn.addEventListener("click", function(){
      tampilTab(btn.getAttribute("data-mitra-menu"));
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  });
  semua("[data-goto-mitra]").forEach(function(btn){
    btn.addEventListener("click", function(){
      tampilTab(btn.getAttribute("data-goto-mitra"));
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  });

  /* Saringan dan pencarian pembeli */
  semua("[data-pembeli-filter]").forEach(function(btn){
    btn.addEventListener("click", function(){
      semua("[data-pembeli-filter]").forEach(function(b){ b.setAttribute("aria-pressed", "false"); });
      btn.setAttribute("aria-pressed", "true");
      renderPembeli(btn.getAttribute("data-pembeli-filter"), $("mitraCariPembeli").value);
    });
  });
  $("mitraCariPembeli").addEventListener("input", function(){
    var aktif = document.querySelector("[data-pembeli-filter][aria-pressed='true']");
    renderPembeli(aktif ? aktif.getAttribute("data-pembeli-filter") : "semua", this.value);
  });

  /* Salin link dan teks promosi */
  semua("[data-salin-link]").forEach(function(btn){
    btn.addEventListener("click", function(){
      var kartu = btn.closest("article") || document;
      salinTeks(linkPromosi(), kartu.querySelector("[data-salin-status]"), "Link promosi contoh tersalin.");
    });
  });
  $("mitraSalinTeksBtn").addEventListener("click", function(){
    salinTeks(teksPromosi(), $("mitraTeksStatus"), "Teks promosi tersalin. Tinggal tempel dan kirim.");
  });

  /* Permintaan pencairan contoh */
  $("mitraCairBtn").addEventListener("click", function(){
    $("mitraCairConfirmText").textContent = "Kirim permintaan pencairan contoh sebesar " + rupiah(hitung().siap) + " ke admin?";
    $("mitraCairConfirm").hidden = false;
    $("mitraCairStatus").textContent = "";
  });
  $("mitraCairBatal").addEventListener("click", function(){
    $("mitraCairConfirm").hidden = true;
  });
  $("mitraCairYa").addEventListener("click", function(){
    $("mitraCairConfirm").hidden = true;
    var btn = $("mitraCairBtn");
    btn.disabled = true;
    btn.textContent = "Pencairan contoh sudah diminta";
    $("mitraCairStatus").textContent = "Permintaan pencairan contoh terkirim ke admin. Di layanan asli, admin mentransfer lalu riwayatnya tampil di menu Komisi.";
  });

  /* Bantuan contoh */
  $("mitraBantuanForm").addEventListener("submit", function(ev){
    ev.preventDefault();
    var teks = $("mitraBantuanText").value.trim();
    if (!teks){
      $("mitraBantuanError").textContent = "Tulis pertanyaannya dulu.";
      return;
    }
    $("mitraBantuanError").textContent = "";
    var item = document.createElement("article");
    item.className = "help-item";
    item.innerHTML = '<div class="help-top"><span class="help-tag belum">Menunggu balasan admin (contoh)</span></div><p></p>';
    item.querySelector("p").textContent = teks;
    $("mitraBantuanList").prepend(item);
    $("mitraBantuanText").value = "";
  });

  renderSemua();
})();
