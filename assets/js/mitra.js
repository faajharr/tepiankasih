(function(){
  "use strict";

  var HARGA = { "Perunggu": 49000, "Perak": 99000, "Emas": 149000 };
  var layanan = window.TepianKasihLayanan;

  /* Data dashboard mitra dibaca dari database: baris mitra milik akun
     yang masuk, undangan pembeli dari link promosinya, komisi, dan
     riwayat pencairan. Tidak ada data bawaan di halaman ini. */
  var mitra = null;        // baris tabel mitra
  var userId = null;
  var PEMBELI = [];
  var RIWAYAT = [];

  function $(id){ return document.getElementById(id); }
  function semua(sel, akar){ return Array.prototype.slice.call((akar || document).querySelectorAll(sel)); }
  function rupiah(n){ return "Rp" + String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function komisiDari(paket){ return Math.round((HARGA[paket] || 0) * 0.2); }
  function escapeHtml(s){
    return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function inisial(nama){
    var kata = String(nama || "Mitra").trim().split(/\s+/).filter(Boolean);
    if (!kata.length) return "M";
    if (kata.length === 1) return kata[0].slice(0, 2).toUpperCase();
    return (kata[0].charAt(0) + kata[1].charAt(0)).toUpperCase();
  }
  function namaPendek(nama){
    return String(nama || "").trim().split(/\s+/)[0] || "";
  }
  function tanggalId(iso){
    var d = new Date(iso || "");
    if (isNaN(d.getTime())) return "";
    var bulan = ["Januari","Februari","Maret","April","Mei","Juni","Juli",
      "Agustus","September","Oktober","November","Desember"];
    return d.getDate() + " " + bulan[d.getMonth()] + " " + d.getFullYear();
  }
  function kodeMitra(){ return mitra ? mitra.kode : ""; }
  function linkPromosi(){
    var dasar = window.location.origin + window.location.pathname
      .replace(/\/assets\/mitra\.html$/i, "/").replace(/\/mitra\.html$/i, "/");
    return dasar + "?mitra=" + kodeMitra();
  }

  function hitung(){
    var hasil = { calon: PEMBELI.length, lunas: 0, menunggu: 0, belum: 0,
      totalKomisi: 0, siap: 0, sudah: 0, belumMasuk: 0 };
    PEMBELI.forEach(function(p){
      if (p.status === "lunas"){
        hasil.lunas += 1;
        hasil.totalKomisi += p.komisi;
        if (p.komisiStatus === "siap") hasil.siap += p.komisi;
        if (p.komisiStatus === "sudah") hasil.sudah += p.komisi;
      } else {
        if (p.status === "menunggu") hasil.menunggu += 1;
        if (p.status === "belum") hasil.belum += 1;
        hasil.belumMasuk += p.komisi;
      }
    });
    return hasil;
  }

  function tagPaket(paket){
    return '<span class="mitra-paket mitra-paket-' + String(paket).toLowerCase() + '">' + escapeHtml(paket) + "</span>";
  }
  function tagStatus(p){
    var kelas = p.status === "lunas" ? "mitra-status-lunas" : "mitra-status-belum";
    return '<span class="mitra-status ' + kelas + '">' + escapeHtml(p.statusLabel) + "</span>";
  }
  function labelKomisi(p){
    if (p.status !== "lunas") return { teks: "Belum masuk", kelas: "mitra-status-belum" };
    if (p.komisiStatus === "siap") return { teks: "Siap dicairkan", kelas: "mitra-status-siap" };
    if (p.komisiStatus === "batal") return { teks: "Dibatalkan", kelas: "mitra-status-belum" };
    return { teks: "Sudah dicairkan", kelas: "mitra-status-sudah" };
  }
  function inisialPembeli(nama){
    var bagian = String(nama || "").split("&").map(function(s){ return s.trim(); }).filter(Boolean);
    if (!bagian.length) return "P";
    return bagian.slice(0, 2).map(function(s){ return s.charAt(0); }).join("").toUpperCase();
  }
  /* Baris pembeli gaya v2. Mode komisi menampilkan status komisinya,
     mode pembeli menampilkan status pembayarannya. */
  function itemPembeli(p, mode){
    var k = labelKomisi(p);
    var chip = mode === "komisi"
      ? '<span class="mitra-status ' + k.kelas + '">' + k.teks + "</span>"
      : tagStatus(p);
    return '<article class="mitra-row">' +
      '<span class="mitra-row-avatar" aria-hidden="true">' + escapeHtml(inisialPembeli(p.nama)) + "</span>" +
      '<span class="mitra-row-isi"><span class="mitra-row-nama">' + escapeHtml(p.nama) + "</span>" +
        tagPaket(p.paket) +
        '<span class="mitra-row-ket">Tercatat ' + escapeHtml(p.tanggal) + " · " + escapeHtml(p.catatan) +
        " · Harga paket " + rupiah(HARGA[p.paket]) + "</span></span>" +
      '<span class="mitra-row-kanan"><span class="mitra-row-uang">' + rupiah(p.komisi) + "</span>" + chip + "</span>" +
    "</article>";
  }
  function kosong(teks){
    return '<div class="pantau-empty"><p>' + escapeHtml(teks) + "</p></div>";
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
    if (!PEMBELI.length){
      list.innerHTML = kosong("Belum ada pembeli dari link promosimu. Bagikan link promosi di menu Link Promosi, pembeli yang daftar lewat link itu akan tampil di sini.");
    } else if (!tampil.length){
      list.innerHTML = kosong("Tidak ada pembeli yang cocok dengan pencarian atau saringan ini.");
    } else {
      list.innerHTML = tampil.map(function(p){ return itemPembeli(p, "pembeli"); }).join("");
    }
    status.textContent = "Menampilkan " + tampil.length + " dari " + PEMBELI.length + " calon pembeli.";
  }

  function teksPromosi(){
    return "Halo, kalau sedang menyiapkan undangan pernikahan digital, coba lihat TepianKasih. " +
      "Template bernapas Melayu, ada Koleksi Tanpa Wajah, Kabar Kehadiran, dan Link Khusus nama tamu untuk paket Perak dan Emas. " +
      "Harga mulai Rp49.000, masa aktif berjalan setelah pembayaran lunas. " +
      "Lihat katalognya lewat link ini: " + linkPromosi();
  }

  function kalimatPromosi(jenis){
    if (jenis === "tanpa-wajah"){
      return "Kak, undangan digitalnya sudah ada belum? TepianKasih ada pilihan tanpa wajah juga, " +
        "jadi tetap sopan dan cantik. Ini linknya: " + linkPromosi();
    }
    return "Halo kak, lagi cari undangan digital? Ada TepianKasih, undangan pernikahan " +
      "bernuansa Melayu, mulai Rp49.000. Bisa lihat dan daftar lewat link ini ya: " + linkPromosi();
  }
  function tujuanPencairanTeks(){
    var tujuan = ($("tujuanCair") && $("tujuanCair").value) || (mitra && mitra.tujuan_pencairan) || "";
    var nomor = ($("nomorCair") && $("nomorCair").value.trim()) || (mitra && mitra.nomor_pencairan) || "";
    if (tujuan && nomor) return tujuan + " " + nomor;
    if (tujuan || nomor) return (tujuan + " " + nomor).trim();
    return "";
  }
  function isiField(id, nilai){
    var el = $(id);
    if (el && document.activeElement !== el) el.value = nilai || "";
  }
  function perbaruiProfil(){
    if (!mitra) return;
    $("mitraGreeting").textContent = "Halo, " + mitra.nama;
    $("mitraAvatar").textContent = inisial(mitra.nama);
    $("mitraAccountName").textContent = mitra.nama;
    $("mitraAccountMeta").textContent = mitra.jenis + (mitra.kota ? " · " + mitra.kota : "");
    $("mitraPill").textContent = (mitra.status === "disetujui" ? "Mitra aktif" : mitra.status) +
      ", " + mitra.jenis;
    $("profilJenis").textContent = mitra.jenis;
    $("profilEmail").textContent = mitra.email || "";
    isiField("namaMitra", mitra.nama);
    isiField("waMitra", mitra.whatsapp);
    isiField("kotaMitra", mitra.kota);
    isiField("tujuanCair", mitra.tujuan_pencairan);
    isiField("nomorCair", mitra.nomor_pencairan);
    semua("[data-mitra-link]").forEach(function(el){ el.textContent = linkPromosi(); });
    semua("[data-mitra-kode]").forEach(function(el){ el.textContent = kodeMitra(); });
    semua("[data-mitra-status]").forEach(function(el){
      el.textContent = mitra.status === "disetujui" ? "Mitra aktif" : mitra.status;
    });
    semua("[data-kalimat]").forEach(function(el){
      el.textContent = kalimatPromosi(el.getAttribute("data-kalimat"));
    });
    $("mitraTeksPromosi").value = teksPromosi();
    $("mitraWaShare").href = "https://wa.me/?text=" + encodeURIComponent(kalimatPromosi("utama"));
  }

  function renderSemua(){
    var h = hitung();
    $("mitraSaldoSiap").textContent = rupiah(h.siap);
    $("mitraSaldoDetail").textContent = "Dari " +
      PEMBELI.filter(function(p){ return p.status === "lunas" && p.komisiStatus === "siap"; }).length +
      " pembeli yang sudah lunas dan komisinya belum dicairkan.";
    $("mitraStatKlik").textContent = (h.menunggu + h.belum) + " orang";
    $("mitraStatCalon").textContent = h.calon + " orang";
    $("mitraStatLunas").textContent = h.lunas + " orang";
    $("mitraStatKomisi").textContent = rupiah(h.totalKomisi);
    $("komisiTotal").textContent = rupiah(h.totalKomisi);
    $("komisiSiap").textContent = rupiah(h.siap);
    $("komisiSudah").textContent = rupiah(h.sudah);
    $("komisiBelum").textContent = rupiah(h.belumMasuk);
    $("mitraLinkCalon").textContent = h.calon + " orang";
    $("mitraLinkLunas").textContent = h.lunas + " orang";
    $("mitraLinkBelum").textContent = (h.menunggu + h.belum) + " orang";
    semua("[data-pembeli-count]").forEach(function(el){
      var kunci = el.getAttribute("data-pembeli-count");
      var n = kunci === "semua" ? h.calon : h[kunci];
      el.textContent = " (" + n + ")";
    });
    $("mitraPembeliTerbaru").innerHTML = PEMBELI.length
      ? PEMBELI.slice(0, 3).map(function(p){ return itemPembeli(p, "pembeli"); }).join("")
      : kosong("Belum ada pembeli dari link promosimu.");
    $("mitraKomisiList").innerHTML = PEMBELI.length
      ? PEMBELI.map(function(p){ return itemPembeli(p, "komisi"); }).join("")
      : kosong("Belum ada komisi. Komisi masuk setelah pembeli dari link promosimu lunas.");
    $("mitraRiwayatList").innerHTML = RIWAYAT.length ? RIWAYAT.map(function(r){
      var label = r.status === "ditransfer" ? "Selesai" :
        r.status === "ditolak" ? "Ditolak admin" : "Menunggu admin";
      var kelas = r.status === "ditransfer" ? "mitra-status-lunas" :
        r.status === "ditolak" ? "mitra-status-sudah" : "mitra-status-belum";
      var ket = r.status === "ditransfer" ? "Sudah ditransfer admin" :
        r.status === "ditolak" ? "Permintaan ditolak admin" : "Menunggu admin memeriksa";
      return '<article class="mitra-row">' +
        '<span class="mitra-row-isi"><span class="mitra-row-nama">Pencairan komisi</span>' +
        '<span class="mitra-row-ket">' + escapeHtml(tanggalId(r.created_at)) + ", " + ket +
        (r.catatan ? " · " + escapeHtml(r.catatan) : "") + "</span></span>" +
        '<span class="mitra-row-kanan"><span class="mitra-row-uang">' + rupiah(r.jumlah) + "</span>" +
        '<span class="mitra-status ' + kelas + '">' + label + "</span></span>" +
      "</article>";
    }).join("") : kosong("Belum ada permintaan pencairan.");
    var aktif = document.querySelector("[data-pembeli-filter][aria-pressed='true']");
    renderPembeli(aktif ? aktif.getAttribute("data-pembeli-filter") : "semua", $("mitraCariPembeli").value);
    perbaruiProfil();
  }

  function muatDataMitra(){
    return Promise.all([
      layanan.pembeliMitra(kodeMitra()).catch(function(){ return []; }),
      layanan.komisiMitra(kodeMitra()).catch(function(){ return []; }),
      layanan.riwayatPencairan(kodeMitra()).catch(function(){ return []; })
    ]).then(function(hasil){
      var undangan = hasil[0] || [], komisiRows = hasil[1] || [];
      RIWAYAT = hasil[2] || [];
      var komisiPerUndangan = {};
      komisiRows.forEach(function(k){ komisiPerUndangan[k.undangan_id] = k; });
      PEMBELI = undangan.map(function(u){
        var c = u.content || {};
        var nama = (namaPendek(c.bride) && namaPendek(c.groom))
          ? namaPendek(c.bride) + " & " + namaPendek(c.groom)
          : "Pembeli " + (u.slug || "");
        var status = u.payment === "dibayar" ? "lunas" :
          u.payment === "menunggu" ? "menunggu" : "belum";
        var k = komisiPerUndangan[u.id];
        return {
          nama: nama, paket: u.paket, tanggal: tanggalId(u.created_at), status: status,
          statusLabel: status === "lunas" ? "Sudah lunas" :
            status === "menunggu" ? "Menunggu pembayaran" : "Belum bayar",
          catatan: status === "lunas" ? "Pembayaran sudah lunas" :
            status === "menunggu" ? "Menunggu pembayaran ditandai lunas" : "Masih menyusun undangan",
          komisi: k ? k.jumlah : komisiDari(u.paket),
          komisiStatus: k ? k.status : (status === "lunas" ? "siap" : "belum")
        };
      });
      renderSemua();
      muatBantuan();
    });
  }

  function muatBantuan(){
    if (!userId) return;
    layanan.pesanAdminSaya(userId).then(function(rows){
      var list = $("mitraBantuanList");
      if (!rows || !rows.length){
        list.innerHTML = kosong("Belum ada pertanyaan terkirim ke admin.");
        return;
      }
      list.innerHTML = rows.map(function(r){
        return '<article class="help-item"><div class="help-top">' +
          '<span class="help-tag ' + (r.reply ? "sudah" : "belum") + '">' +
          (r.reply ? "Sudah dibalas admin" : "Menunggu balasan admin") + "</span></div><p>" +
          escapeHtml(r.message) + "</p>" +
          (r.reply ? "<p><b>Balasan admin:</b> " + escapeHtml(r.reply) + "</p>" : "") +
          "</article>";
      }).join("");
    }).catch(function(){});
  }

  function salinTeks(teks, statusEl, pesan){
    function selesai(ok){
      var teksHasil = ok ? pesan : "Belum bisa menyalin otomatis. Tekan lama teksnya lalu salin manual.";
      if (statusEl) statusEl.textContent = teksHasil;
      if (popup) (ok ? popup.berhasil : popup.gagal)(
        ok ? "Berhasil disalin" : "Belum bisa disalin", teksHasil);
    }
    if (navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(teks).then(function(){ selesai(true); }, function(){ cadangan(); });
    } else cadangan();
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

  function masukDashboard(){
    $("mitraGate").hidden = true;
    $("mitraContent").hidden = false;
    document.title = "Dashboard Mitra TepianKasih";
    renderSemua();
    tampilTab("ringkasan");
    $("mitraGreeting").focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
    muatDataMitra();
  }

  function tampilMenunggu(baris, perluVerifikasi){
    $("mitraLoginForm").hidden = true;
    $("mitraDaftarForm").hidden = true;
    $("mitraDaftarSukses").hidden = false;
    $("mitraDaftarSuksesText").textContent =
      (perluVerifikasi
        ? "Periksa emailmu untuk verifikasi akun, lalu pendaftaran mitra atas nama "
        : "Pendaftaran mitra atas nama ") + baris.nama + " sebagai " + baris.jenis +
      " sudah tercatat dengan kode mitra " + baris.kode +
      ". Admin memeriksa pendaftaran ini; setelah disetujui, masuk dari halaman ini untuk membuka dashboard dan link promosimu. " +
      "Bila ingin cepat, kabari admin di WhatsApp 0815-2846-9182.";
  }

  /* Setelah masuk formulir atau Google: akun harus punya baris mitra
     yang sudah disetujui admin sebelum dashboard dibuka. */
  function periksaAkunMitra(){
    return layanan.userSaatIni().then(function(user){
      if (!user) throw new Error("Sesi masuk belum terbaca. Coba masuk lagi ya.");
      userId = user.id;
      return layanan.mitraSaya(user.id).then(function(baris){
        if (!baris){
          var meta = user.user_metadata || {};
          if (meta.full_name || meta.name) $("daftarNama").value = meta.full_name || meta.name;
          if (user.email) $("daftarEmail").value = user.email;
          tampilGate("daftar");
          $("mitraDaftarError").textContent =
            "Akun ini belum terdaftar sebagai mitra. Lengkapi pendaftaran di bawah ini, admin akan memeriksanya.";
          return null;
        }
        mitra = baris;
        if (baris.status === "menunggu"){ tampilMenunggu(baris, false); return baris; }
        if (baris.status !== "disetujui"){
          throw new Error("Akun mitra ini berstatus " + baris.status +
            ". Hubungi admin di WhatsApp 0815-2846-9182 untuk keterangan lebih lanjut.");
        }
        masukDashboard();
        return baris;
      });
    });
  }

  var loginBersama = window.TepianKasihLogin;
  function pesanGate(id, teks, info){
    var el = $(id);
    el.textContent = teks || "";
    el.classList.toggle("info", !!info);
    el.setAttribute("role", info ? "status" : "alert");
  }
  var popup = window.TepianKasihPopup;
  function salahGate(id, pesanId, pesan){
    var input = $(id);
    if (loginBersama) loginBersama.tandaiSalah(input, true);
    pesanGate(pesanId, pesan);
    if (popup) popup.gagal("Periksa isianmu", pesan,
      { onTutup: function(){ input.focus(); } });
    else input.focus();
  }
  function sibukGate(ids, ya){
    ids.forEach(function(id){
      var b = $(id); if (!b) return;
      b.disabled = ya;
      if (ya) b.setAttribute("aria-busy", "true"); else b.removeAttribute("aria-busy");
    });
  }
  function aturIngatMitra(){
    var kotak = $("mitraIngatSaya");
    if (kotak && layanan.aturIngatSesi) layanan.aturIngatSesi(kotak.checked);
  }

  $("mitraLoginForm").addEventListener("submit", function(ev){
    ev.preventDefault();
    var email = $("mitraEmail").value.trim();
    var sandi = $("mitraPassword").value;
    if (!email){ salahGate("mitraEmail", "mitraLoginError", "Isi email akun mitramu dulu ya."); return; }
    if (!loginBersama.emailBenar.test(email)){
      salahGate("mitraEmail", "mitraLoginError", "Alamat email itu belum benar. Contohnya nama@email.com."); return;
    }
    if (!sandi){ salahGate("mitraPassword", "mitraLoginError", "Isi kata sandi akun mitramu dulu ya."); return; }
    aturIngatMitra();
    sibukGate(["mitraLoginBtn", "mitraGoogleBtn"], true);
    $("mitraLoginBtn").textContent = "Memeriksa akun mitra…";
    pesanGate("mitraLoginError", "Memeriksa akun mitra…", true);
    layanan.masukFormulir(email, sandi)
      .then(periksaAkunMitra)
      .then(function(baris){
        $("mitraPassword").value = ""; pesanGate("mitraLoginError", "");
        if (popup && baris && baris.status === "disetujui")
          popup.berhasil("Berhasil masuk mitra",
            "Selamat datang kembali. Dashboard mitra dan link promosimu sudah dibuka.",
            { tombol: "Lihat dashboard" });
        else if (popup && baris && baris.status === "menunggu")
          popup.info("Pendaftaran masih diperiksa",
            "Akun mitramu sudah tercatat dan masih menunggu persetujuan admin. Dashboard dan link promosi aktif setelah disetujui.");
      })
      .catch(function(err){
        $("mitraPassword").value = "";
        $("mitraKirimUlangRow").hidden = !/belum diverifikasi/i.test(err.message || "");
        if (loginBersama) loginBersama.tandaiSalah($("mitraPassword"), true);
        pesanGate("mitraLoginError", err.message);
        if (popup) popup.gagal("Belum bisa masuk mitra", err.message,
          { onTutup: function(){ $("mitraPassword").focus(); } });
        else $("mitraPassword").focus();
      })
      .then(function(){
        sibukGate(["mitraLoginBtn", "mitraGoogleBtn"], false);
        $("mitraLoginBtn").textContent = "Masuk dashboard mitra";
      });
  });

  $("mitraKirimUlangBtn").addEventListener("click", function(){
    var email = $("mitraEmail").value.trim();
    if (!loginBersama.emailBenar.test(email)){
      salahGate("mitraEmail", "mitraLoginError", "Isi email akun mitramu dengan benar dulu ya."); return;
    }
    var btn = $("mitraKirimUlangBtn");
    btn.disabled = true;
    pesanGate("mitraLoginError", "Mengirim ulang email verifikasi ke " + email + "…", true);
    layanan.kirimUlangVerifikasi(email).then(function(){
      var pesanVerifikasi = "Email verifikasi sudah dikirim ulang ke " + email +
        ". Buka tautan di dalamnya, lalu masuk lagi di halaman ini.";
      pesanGate("mitraLoginError", pesanVerifikasi, true);
      if (popup) popup.berhasil("Email verifikasi sudah dikirim", pesanVerifikasi);
    }).catch(function(err){
      pesanGate("mitraLoginError", err.message);
      if (popup) popup.gagal("Email verifikasi belum terkirim", err.message);
    }).then(function(){ btn.disabled = false; });
  });

  var googleBtn = $("mitraGoogleBtn");
  if (googleBtn) googleBtn.addEventListener("click", function(){
    aturIngatMitra();
    sibukGate(["mitraLoginBtn", "mitraGoogleBtn"], true);
    pesanGate("mitraLoginError", "Membuka halaman masuk Google…", true);
    layanan.masukGoogle(window.location.href).catch(function(err){
      sibukGate(["mitraLoginBtn", "mitraGoogleBtn"], false);
      pesanGate("mitraLoginError", err.message);
      if (popup) popup.gagal("Google belum bisa dibuka", err.message);
    });
  });

  $("mitraDaftarForm").addEventListener("submit", function(ev){
    ev.preventDefault();
    var nama = $("daftarNama").value.trim();
    var jenis = $("daftarJenis").value;
    var wa = $("daftarWa").value.trim();
    var kota = $("daftarKota").value.trim();
    var email = $("daftarEmail").value.trim();
    var sandi = $("daftarPassword").value;
    var ulang = $("daftarPasswordUlang").value;
    if (!nama){ salahGate("daftarNama", "mitraDaftarError", "Isi nama lengkap atau nama usahamu dulu ya."); return; }
    if (!wa || !loginBersama.waBenar(wa)){
      salahGate("daftarWa", "mitraDaftarError", "Nomor WhatsApp itu belum benar. Tulis nomor aktifmu, contohnya 0812-3456-7890."); return;
    }
    if (!loginBersama.emailBenar.test(email)){
      salahGate("daftarEmail", "mitraDaftarError", "Alamat email itu belum benar. Contohnya nama@email.com."); return;
    }
    if (sandi.length < 6){ salahGate("daftarPassword", "mitraDaftarError", "Kata sandi minimal 6 karakter ya."); return; }
    if (sandi !== ulang){
      salahGate("daftarPasswordUlang", "mitraDaftarError", "Kata sandi dan ulangannya belum sama. Periksa lagi ya."); return;
    }
    if (!$("daftarSetujuMitra").checked){
      var pesanSetuju = "Centang dulu persetujuan dihubungi admin supaya pendaftaran dan komisimu bisa diproses.";
      pesanGate("mitraDaftarError", pesanSetuju);
      if (popup) popup.gagal("Persetujuan belum dicentang", pesanSetuju,
        { onTutup: function(){ $("daftarSetujuMitra").focus(); } });
      else $("daftarSetujuMitra").focus();
      return;
    }
    sibukGate(["mitraDaftarBtn"], true);
    $("mitraDaftarBtn").textContent = "Mengirim pendaftaran…";
    pesanGate("mitraDaftarError", "Mengirim pendaftaran…", true);
    layanan.daftarMitra({ nama: nama, jenis: jenis, whatsapp: wa, kota: kota,
      email: email, password: sandi })
    .then(function(hasil){
      $("daftarPassword").value = "";
      $("daftarPasswordUlang").value = "";
      pesanGate("mitraDaftarError", "");
      tampilMenunggu({ nama: nama, jenis: jenis, kode: hasil.kode }, hasil.perluVerifikasi);
      if (popup) popup.berhasil("Pendaftaran mitra terkirim",
        (hasil.perluVerifikasi
          ? "Periksa email " + email + " untuk verifikasi akun. "
          : "") +
        "Pendaftaran atas nama " + nama + " sudah tercatat dengan kode mitra " + hasil.kode +
        ". Admin akan memeriksanya; dashboard dan link promosi aktif setelah disetujui.");
    })
    .catch(function(err){
      pesanGate("mitraDaftarError", err.message);
      if (popup) popup.gagal("Pendaftaran mitra belum berhasil", err.message);
    })
    .then(function(){
      sibukGate(["mitraDaftarBtn"], false);
      $("mitraDaftarBtn").textContent = "Kirim pendaftaran";
    });
  });

  var keDaftarLink = $("mitraKeDaftarLink");
  if (keDaftarLink) keDaftarLink.addEventListener("click", function(){ tampilGate("daftar"); });
  var keMasukLink = $("mitraKeMasukLink");
  if (keMasukLink) keMasukLink.addEventListener("click", function(){ tampilGate("masuk"); });
  /* Tautan langsung ke pendaftaran mitra: mitra.html#daftar atau
     mitra.html?daftar membuka tab daftar, bukan tab masuk. */
  if (window.location.hash === "#daftar" ||
      new URLSearchParams(window.location.search).has("daftar")) tampilGate("daftar");
  $("mitraKembaliMasukBtn").addEventListener("click", function(){ tampilGate("masuk"); });
  $("mitraLogoutBtn").addEventListener("click", function(){
    layanan.keluar().catch(function(){});
    mitra = null; userId = null; PEMBELI = []; RIWAYAT = [];
    $("mitraContent").hidden = true;
    $("mitraGate").hidden = false;
    tampilGate("masuk");
    pesanGate("mitraLoginError", "Kamu sudah keluar dengan aman. Masuk lagi bila ingin membuka dashboard mitra.", true);
    if (popup) popup.info("Sudah keluar",
      "Kamu sudah keluar dengan aman. Masuk lagi bila ingin membuka dashboard mitra.");
    window.scrollTo({ top: 0, behavior: "instant" });
    $("mitraJudul").focus({ preventScroll: true });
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
      salinTeks(linkPromosi(), kartu.querySelector("[data-salin-status]"), "Link promosi tersalin.");
    });
  });
  $("mitraSalinTeksBtn").addEventListener("click", function(){
    salinTeks(teksPromosi(), $("mitraTeksStatus"), "Teks promosi tersalin. Tinggal tempel dan kirim.");
  });
  semua("[data-salin-kalimat]").forEach(function(btn){
    btn.addEventListener("click", function(){
      var kotak = btn.closest(".mitra-kalimat");
      var el = kotak ? kotak.querySelector("[data-kalimat]") : null;
      salinTeks(el ? el.textContent.trim() : kalimatPromosi("utama"),
        $("mitraTeksStatus"), "Kalimat promosi tersalin. Tinggal tempel di WhatsApp.");
    });
  });

  /* Hitung perkiraan komisi, murni hitungan di halaman ini */
  var jumlahHitung = 5;
  function gambarHitung(){
    var pilihan = $("hitungPaket");
    if (!pilihan) return;
    var perPembeli = parseInt(pilihan.value, 10) || 0;
    var namaPaket = pilihan.options[pilihan.selectedIndex].text.split(",")[0];
    $("nilaiJumlah").textContent = jumlahHitung;
    $("hasilHitung").textContent = rupiah(perPembeli * jumlahHitung);
    $("ketHitung").textContent = "Perkiraan komisi dari " + jumlahHitung +
      " pembeli paket " + namaPaket + " yang lunas.";
  }
  $("kurangJumlah").addEventListener("click", function(){
    if (jumlahHitung > 1) jumlahHitung--; gambarHitung();
  });
  $("tambahJumlah").addEventListener("click", function(){
    if (jumlahHitung < 100) jumlahHitung++; gambarHitung();
  });
  $("hitungPaket").addEventListener("change", gambarHitung);
  gambarHitung();

  /* Data mitra disimpan ke baris mitra milik akun yang masuk,
     termasuk tujuan pencairan yang dibaca admin saat mentransfer. */
  $("formAkunMitra").addEventListener("submit", function(ev){
    ev.preventDefault();
    var nama = $("namaMitra").value.trim();
    var wa = $("waMitra").value.trim();
    var kota = $("kotaMitra").value.trim();
    var tujuan = $("tujuanCair").value;
    var nomor = $("nomorCair").value.trim();
    function gagalSimpan(id, pesan){
      $("mitraAkunError").textContent = pesan;
      $("mitraAkunStatus").textContent = "";
      if (popup) popup.gagal("Data belum tersimpan", pesan,
        { onTutup: function(){ $(id).focus(); } });
      else $(id).focus();
    }
    if (!nama){ gagalSimpan("namaMitra", "Isi nama mitra dulu ya."); return; }
    if (!wa || (loginBersama && !loginBersama.waBenar(wa))){
      gagalSimpan("waMitra", "Nomor WhatsApp itu belum benar. Tulis nomor aktifmu, contohnya 0812-3456-7890."); return;
    }
    if ((tujuan && !nomor) || (!tujuan && nomor)){
      gagalSimpan(tujuan ? "nomorCair" : "tujuanCair",
        "Tujuan pencairan dan nomornya diisi berpasangan ya, supaya admin tidak salah transfer."); return;
    }
    var btn = $("mitraSimpanAkunBtn");
    btn.disabled = true;
    btn.textContent = "Menyimpan data…";
    $("mitraAkunError").textContent = "";
    $("mitraAkunStatus").textContent = "Menyimpan data mitra…";
    layanan.perbaruiMitra(userId, {
      nama: nama, whatsapp: wa, kota: kota,
      tujuan_pencairan: tujuan, nomor_pencairan: nomor
    }).then(function(baris){
      if (baris) mitra = baris;
      else if (mitra){
        mitra.nama = nama; mitra.whatsapp = wa; mitra.kota = kota;
        mitra.tujuan_pencairan = tujuan; mitra.nomor_pencairan = nomor;
      }
      perbaruiProfil();
      var pesan = "Data mitra tersimpan." + (tujuan
        ? " Komisi akan ditransfer ke " + tujuan + " " + nomor + "."
        : " Isi tujuan pencairan supaya admin tahu ke mana komisimu ditransfer.");
      $("mitraAkunStatus").textContent = pesan;
      if (popup) popup.berhasil("Data mitra tersimpan", pesan);
    }).catch(function(err){
      var pesan = err.message +
        " Kamu juga bisa menyampaikan data dan tujuan pencairan lewat WhatsApp admin 0815-2846-9182.";
      $("mitraAkunError").textContent = pesan;
      $("mitraAkunStatus").textContent = "";
      if (popup) popup.gagal("Data mitra belum tersimpan", pesan);
    }).then(function(){
      btn.disabled = false;
      btn.textContent = "Simpan data";
    });
  });
  var keluarBantuan = $("mitraKeluarBantuanBtn");
  if (keluarBantuan) keluarBantuan.addEventListener("click", function(){
    $("mitraLogoutBtn").click();
  });

  /* Permintaan pencairan dicatat ke database untuk admin, lengkap
     dengan tujuan pencairan supaya admin tahu ke mana mentransfer. */
  function statusCair(teks){
    $("mitraCairStatus").textContent = teks;
    var el = $("mitraCairStatusKomisi");
    if (el) el.textContent = teks;
  }
  function bukaKonfirmasiCair(){
    var siap = hitung().siap;
    if (!siap){
      var pesanBelumSiap = "Belum ada komisi yang siap dicairkan. Komisi siap setelah pembeli dari link promosimu lunas.";
      statusCair(pesanBelumSiap);
      if (popup) popup.info("Komisi belum siap dicairkan", pesanBelumSiap);
      return;
    }
    var tujuan = tujuanPencairanTeks();
    var jumlahPembeli = PEMBELI.filter(function(p){
      return p.status === "lunas" && p.komisiStatus === "siap";
    }).length;
    $("mitraCairConfirmText").textContent =
      "Permintaan ini dikirim ke admin. Setelah diperiksa, admin mentransfer komisimu" +
      (tujuan ? " ke " + tujuan + "." : ". Tujuan pencairanmu belum diisi, admin akan menanyakannya lewat WhatsApp.");
    $("mitraCairJumlah").textContent = rupiah(siap);
    $("mitraCairTujuan").textContent = tujuan || "Belum diisi";
    $("mitraCairDari").textContent = jumlahPembeli + " pembeli yang sudah lunas";
    $("mitraCairConfirm").hidden = false;
    statusCair("");
    $("mitraCairYa").focus();
  }
  function tutupKonfirmasiCair(){
    $("mitraCairConfirm").hidden = true;
  }
  $("mitraCairBtn").addEventListener("click", bukaKonfirmasiCair);
  $("mitraCairBtnKomisi").addEventListener("click", bukaKonfirmasiCair);
  $("mitraCairBatal").addEventListener("click", tutupKonfirmasiCair);
  $("mitraCairConfirm").addEventListener("click", function(ev){
    if (ev.target === this) tutupKonfirmasiCair();
  });
  document.addEventListener("keydown", function(ev){
    if (ev.key === "Escape" && !$("mitraCairConfirm").hidden) tutupKonfirmasiCair();
  });
  $("mitraCairYa").addEventListener("click", function(){
    var siap = hitung().siap;
    if (!siap){ tutupKonfirmasiCair(); return; }
    var tujuan = tujuanPencairanTeks();
    var catatan = tujuan
      ? "Tujuan pencairan: " + tujuan
      : "Tujuan pencairan belum diisi, tanyakan lewat WhatsApp mitra.";
    tutupKonfirmasiCair();
    var tombol = [$("mitraCairBtn"), $("mitraCairBtnKomisi")];
    tombol.forEach(function(b){ b.disabled = true; });
    layanan.mintaPencairan(kodeMitra(), userId, siap, catatan)
      .catch(function(){
        return layanan.kirimPesanAdmin(userId,
          "Permintaan pencairan komisi mitra " + kodeMitra() + " sebesar " + rupiah(siap) +
          ". " + catatan);
      })
      .then(function(){
        tombol.forEach(function(b){ b.textContent = "Pencairan sudah diminta"; });
        var pesanCair = "Permintaan pencairan " + rupiah(siap) +
          " terkirim ke admin. Admin memeriksa lalu mentransfer komisinya" +
          (tujuan ? " ke " + tujuan : "") + "; riwayatnya tampil di menu Komisi.";
        statusCair(pesanCair);
        if (popup) popup.berhasil("Permintaan pencairan terkirim", pesanCair);
        return layanan.riwayatPencairan(kodeMitra()).catch(function(){ return RIWAYAT; });
      })
      .then(function(rows){ RIWAYAT = rows || RIWAYAT; renderSemua(); })
      .catch(function(err){
        tombol.forEach(function(b){ b.disabled = false; });
        var pesanCairGagal = err.message +
          " Kamu juga bisa meminta pencairan lewat WhatsApp admin 0815-2846-9182.";
        statusCair(pesanCairGagal);
        if (popup) popup.gagal("Permintaan pencairan belum terkirim", pesanCairGagal);
      });
  });

  /* Bantuan ke admin */
  $("mitraBantuanForm").addEventListener("submit", function(ev){
    ev.preventDefault();
    var teks = $("mitraBantuanText").value.trim();
    if (!teks){
      $("mitraBantuanError").textContent = "Tulis pertanyaannya dulu.";
      if (popup) popup.gagal("Pertanyaan masih kosong", "Tulis pertanyaannya dulu ya.",
        { onTutup: function(){ $("mitraBantuanText").focus(); } });
      return;
    }
    $("mitraBantuanError").textContent = "Mengirim pertanyaan…";
    layanan.kirimPesanAdmin(userId, teks).then(function(){
      $("mitraBantuanError").textContent = "";
      $("mitraBantuanText").value = "";
      muatBantuan();
      if (popup) popup.berhasil("Pertanyaan terkirim",
        "Pertanyaanmu sudah terkirim ke admin. Balasannya akan tampil di menu Bantuan ini.");
    }).catch(function(err){
      var pesanBantuanGagal = err.message +
        " Kamu juga bisa bertanya lewat WhatsApp admin 0815-2846-9182.";
      $("mitraBantuanError").textContent = pesanBantuanGagal;
      if (popup) popup.gagal("Pertanyaan belum terkirim", pesanBantuanGagal);
    });
  });

  /* Sesi yang masih ada, misalnya baru kembali dari masuk Google,
     langsung diperiksa sebagai akun mitra. */
  if (layanan.supabaseSiap() && layanan.sesiTersimpan()){
    periksaAkunMitra().catch(function(){});
  }
})();
