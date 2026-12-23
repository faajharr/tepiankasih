(function(){
  "use strict";

  /* ============================================================
     Layanan luar TepianKasih.
     Foto: Cloudinary (preset unsigned, folder tepiankasih).
     Database dan login: Supabase proyek tepiankasih, region
     Singapura (ap-southeast-1).
     Yang boleh ada di web hanya alamat proyek dan kunci publik
     (publishable/anon). Kunci rahasia, service role, dan kata
     sandi database tidak pernah ditaruh di sini.
     ============================================================ */
  var CONFIG = {
    whatsappAdmin: "6281528469182",
    cloudinary: {
      cloudName: "b8dp67qx",
      uploadPreset: "tepiankasih",
      folder: "tepiankasih"
    },
    supabase: {
      project: "tepiankasih",
      region: "Singapura (ap-southeast-1)",
      url: "https://osvmjzousbabjvnfdhpf.supabase.co",
      /* Kunci publik (publishable) proyek ini, dipasang 20 Des 2026.
         Kunci ini memang untuk dipakai di web; akses data tetap
         dijaga aturan keamanan di database. Bukan kunci rahasia. */
      publishableKey: "sb_publishable_3TGn1xyJu_XVy89Pty6fwg_pomIGCQn"
    },
    komisiPersen: 20,
    batasFoto: { Perunggu: 8, Perak: 16, Emas: 30 }
  };

  /* ---------- ID mitra dari link promosi ---------- */
  function bersihMitraId(v){
    var s = String(v == null ? "" : v).trim();
    return /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(s) ? s : "";
  }
  function mitraIdDariUrl(url){
    try{
      var q = new URL(url || window.location.href).searchParams;
      return bersihMitraId(q.get("mitra") || q.get("mitra_id") ||
        q.get("kode_mitra") || q.get("ref") || "");
    }catch(e){ return ""; }
  }
  function tautanDenganMitra(href, mitraId){
    var id = bersihMitraId(mitraId == null ? mitraIdDariUrl() : mitraId);
    if(!id || !href || href.charAt(0) === "#") return href;
    try{
      var u = new URL(href, window.location.href);
      if(!u.searchParams.get("mitra")) u.searchParams.set("mitra", id);
      return u.pathname + u.search + u.hash;
    }catch(e){ return href; }
  }
  /* Link menuju dashboard dan pendaftaran ikut membawa ID mitra,
     supaya kolomnya tetap terisi setelah pindah halaman. */
  function sebarkanMitraId(){
    var id = mitraIdDariUrl();
    if(!id) return;
    document.querySelectorAll('a[href*="dashboard.html"],a[href*="mitra.html"],a[href*="masuk.html"],a[href*="daftar.html"]').forEach(function(a){
      a.setAttribute("href", tautanDenganMitra(a.getAttribute("href"), id));
    });
    document.querySelectorAll("[data-mitra-id]").forEach(function(el){
      if("value" in el){ if(!el.value) el.value = id; }
      else el.textContent = id;
    });
  }

  /* ---------- kompres foto, tetap jernih ---------- */
  function muatGambar(file){
    if(window.createImageBitmap){
      return createImageBitmap(file, { imageOrientation: "from-image" })
        .catch(function(){ return createImageBitmap(file); })
        .then(function(bmp){ return { sumber: bmp, lebar: bmp.width, tinggi: bmp.height,
          tutup: function(){ if(bmp.close) bmp.close(); } }; });
    }
    return new Promise(function(resolve, reject){
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function(){ resolve({ sumber: img, lebar: img.naturalWidth,
        tinggi: img.naturalHeight, tutup: function(){ URL.revokeObjectURL(url); } }); };
      img.onerror = function(){ URL.revokeObjectURL(url); reject(new Error("tidak terbaca")); };
      img.src = url;
    });
  }
  function canvasKeBlob(canvas, tipe, kualitas){
    return new Promise(function(resolve){
      if(canvas.toBlob) canvas.toBlob(resolve, tipe, kualitas);
      else{
        try{
          var data = canvas.toDataURL(tipe, kualitas).split(",")[1];
          var bin = atob(data), arr = new Uint8Array(bin.length);
          for(var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: tipe }));
        }catch(e){ resolve(null); }
      }
    });
  }
  /* Foto kecil yang sudah jernih diunggah apa adanya. Foto besar
     diperkecil ke sisi terpanjang 1920 piksel, kualitas JPEG 0,9,
     jadi tetap tajam di layar HP dan tidak ngeblur. Gambar QRIS
     dipertahankan PNG supaya kotak QR tetap terbaca pemindai. */
  function kompresFoto(file, opsi){
    opsi = opsi || {};
    var maks = opsi.qris ? 1400 : 1920;
    var batasAsli = opsi.qris ? 2500000 : 2000000;
    return muatGambar(file).then(function(g){
      var sisi = Math.max(g.lebar, g.tinggi);
      var tipeAsli = /^image\/(jpeg|png|webp)$/.test(file.type || "");
      if(tipeAsli && sisi <= maks && file.size <= batasAsli){
        g.tutup();
        return { blob: file, nama: file.name, lebar: g.lebar, tinggi: g.tinggi, asli: true };
      }
      var skala = Math.min(1, maks / sisi);
      var canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(g.lebar * skala));
      canvas.height = Math.max(1, Math.round(g.tinggi * skala));
      var ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      if(!opsi.qris){ ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
      ctx.drawImage(g.sumber, 0, 0, canvas.width, canvas.height);
      g.tutup();
      var tipe = opsi.qris ? "image/png" : "image/jpeg";
      return canvasKeBlob(canvas, tipe, opsi.qris ? undefined : 0.9).then(function(blob){
        if(!blob) return { blob: file, nama: file.name, lebar: g.lebar, tinggi: g.tinggi, asli: true };
        var nama = String(file.name || "foto").replace(/\.[^.]+$/, "") + (opsi.qris ? ".png" : ".jpg");
        return { blob: blob, nama: nama, lebar: canvas.width, tinggi: canvas.height, asli: false };
      });
    }).catch(function(){
      /* Format yang tidak bisa dibaca browser, misalnya HEIC dari
         iPhone, tetap diunggah apa adanya. Cloudinary yang mengubah
         tampilannya jadi format yang bisa dibuka tamu. */
      return { blob: file, nama: file.name || "foto", lebar: 0, tinggi: 0, asli: true };
    });
  }

  /* ---------- upload ke Cloudinary ---------- */
  function urlTampil(secureUrl, opsi){
    opsi = opsi || {};
    var ubah = opsi.qris ? "f_auto,q_auto:best,c_limit,w_1200"
                         : "f_auto,q_auto:good,c_limit,w_1920";
    return String(secureUrl || "").replace("/image/upload/", "/image/upload/" + ubah + "/");
  }
  function kirimKeCloudinary(hasil, pakaiFolder){
    var fd = new FormData();
    fd.append("file", hasil.blob, hasil.nama || "foto.jpg");
    fd.append("upload_preset", CONFIG.cloudinary.uploadPreset);
    if(pakaiFolder) fd.append("folder", CONFIG.cloudinary.folder);
    return fetch("https://api.cloudinary.com/v1_1/" + CONFIG.cloudinary.cloudName + "/image/upload",
      { method: "POST", body: fd }).then(function(res){
        return res.json().catch(function(){ return {}; }).then(function(data){
          if(!res.ok || !data.secure_url){
            var pesan = data && data.error && data.error.message ? data.error.message : "";
            var err = new Error("Foto belum berhasil diunggah. Periksa koneksi, lalu coba lagi.");
            err.status = res.status; err.pesanAsli = pesan;
            throw err;
          }
          return data;
        });
      }).catch(function(err){
        if(err && err.pesanAsli != null) throw err;
        throw new Error("Foto belum berhasil diunggah. Periksa koneksi, lalu coba lagi.");
      });
  }
  function uploadFoto(file, opsi){
    opsi = opsi || {};
    if(!file || !/^image\//.test(file.type || "") &&
       !/\.(heic|heif|jpg|jpeg|png|webp|gif)$/i.test(file.name || ""))
      return Promise.reject(new Error((file && file.name ? file.name : "Berkas itu") + " bukan foto."));
    return kompresFoto(file, opsi).then(function(hasil){
      return kirimKeCloudinary(hasil, true).catch(function(err){
        /* Bila preset sudah mengunci foldernya sendiri, kirim ulang
           tanpa menyebut folder. Fotonya tetap masuk folder preset. */
        if(/folder|preset|not allowed|invalid/i.test(err.pesanAsli || ""))
          return kirimKeCloudinary(hasil, false);
        throw err;
      }).then(function(data){
        return {
          url: urlTampil(data.secure_url, opsi),
          urlAsli: data.secure_url,
          publicId: data.public_id || "",
          lebar: data.width || hasil.lebar || 0,
          tinggi: data.height || hasil.tinggi || 0,
          format: data.format || "",
          ukuran: data.bytes || hasil.blob.size || 0
        };
      });
    });
  }

  /* ---------- Supabase: login dan data ---------- */
  var sb = CONFIG.supabase;
  function supabaseSiap(){ return !!(sb.url && sb.publishableKey); }
  /* Ingat saya di halaman login: dicentang berarti sesi tersimpan
     di perangkat ini, tidak dicentang berarti sesi hanya selama
     tab ini terbuka. Pilihan ini juga dibawa saat masuk Google. */
  function ingatSesi(){
    try{ return localStorage.getItem("tepiankasih-ingat-sesi-v1") !== "0"; }
    catch(e){ return true; }
  }
  function aturIngatSesi(ya){
    try{ localStorage.setItem("tepiankasih-ingat-sesi-v1", ya ? "1" : "0"); }
    catch(e){}
  }
  function sesiTersimpan(){
    try{
      return JSON.parse(sessionStorage.getItem("tepiankasih-sesi-v1") ||
        localStorage.getItem("tepiankasih-sesi-v1") || "null");
    }catch(e){ return null; }
  }
  function simpanSesi(sesi){
    try{
      if(!sesi){
        localStorage.removeItem("tepiankasih-sesi-v1");
        sessionStorage.removeItem("tepiankasih-sesi-v1");
      }else if(ingatSesi()){
        localStorage.setItem("tepiankasih-sesi-v1", JSON.stringify(sesi));
        sessionStorage.removeItem("tepiankasih-sesi-v1");
      }else{
        sessionStorage.setItem("tepiankasih-sesi-v1", JSON.stringify(sesi));
        localStorage.removeItem("tepiankasih-sesi-v1");
      }
    }catch(e){}
  }
  function belumSiap(){
    return Promise.reject(new Error(
      "Layanan sedang terganggu. " +
      "Hubungi admin lewat WhatsApp 0815-2846-9182, nanti dibantu sampai akunmu aktif."));
  }
  function sbFetch(jalur, opsi){
    if(!supabaseSiap()) return belumSiap();
    opsi = opsi || {};
    var sesi = sesiTersimpan();
    var kepala = { "apikey": sb.publishableKey,
      "Authorization": "Bearer " + (sesi && sesi.access_token ? sesi.access_token : sb.publishableKey),
      "Content-Type": "application/json" };
    Object.keys(opsi.headers || {}).forEach(function(k){ kepala[k] = opsi.headers[k]; });
    return fetch(sb.url + jalur, { method: opsi.method || "GET", headers: kepala,
      body: opsi.body == null ? undefined : JSON.stringify(opsi.body) })
      .then(function(res){
        return res.text().then(function(teks){
          var data = null;
          try{ data = teks ? JSON.parse(teks) : null; }catch(e){}
          if(!res.ok){
            var pesan = data && (data.msg || data.message || data.error_description || data.error);
            var galat = new Error(terjemahGalat(pesan, res.status));
            galat.sudahRamah = true;
            /* Pesan asli dan statusnya disimpan supaya halaman bisa
               mengenali batas kirim email dan lama tunggunya, misalnya
               untuk hitung mundur kirim ulang tautan pemulihan. Yang
               ditampilkan ke pengguna tetap pesan ramah di atas. */
            galat.pesanAsli = pesan || "";
            galat.kode = data && (data.error_code || data.code) || "";
            galat.status = res.status;
            throw galat;
          }
          return data;
        });
      }).catch(function(err){
        /* Gagal jaringan jangan tampil mentah ke pengguna. */
        if(err && err.sudahRamah) throw err;
        throw new Error("Koneksi terputus. Periksa internetmu, lalu coba lagi.");
      });
  }
  /* Pendaftaran formulir biasa. ID mitra boleh kosong, dan terisi
     otomatis bila datang dari link mitra. */
  function daftarFormulir(data){
    return sbFetch("/auth/v1/signup", { method: "POST", body: {
      email: data.email, password: data.password,
      data: { full_name: data.nama || "", whatsapp: data.whatsapp || "",
              mitra_id: bersihMitraId(data.mitraId) || null }
    }}).then(function(hasil){
      if(hasil && hasil.access_token) simpanSesi(hasil);
      return hasil;
    });
  }
  function masukFormulir(email, password){
    return sbFetch("/auth/v1/token?grant_type=password", { method: "POST",
      body: { email: email, password: password } }).then(function(hasil){
        if(hasil && hasil.access_token) simpanSesi(hasil);
        return hasil;
      });
  }
  /* Pendaftaran dan masuk lewat Google. ID mitra ikut dibawa di
     alamat kembali, lalu disimpan ke profil setelah login. */
  function masukGoogle(alamatKembali){
    if(!supabaseSiap()) return belumSiap();
    var kembali = alamatKembali || window.location.href;
    var id = mitraIdDariUrl();
    if(id){
      try{
        var u = new URL(kembali, window.location.href);
        u.searchParams.set("mitra", id);
        kembali = u.href;
      }catch(e){}
    }
    window.location.href = sb.url + "/auth/v1/authorize?provider=google&redirect_to=" +
      encodeURIComponent(kembali);
    return Promise.resolve(true);
  }
  function tangkapSesiDariUrl(){
    var hash = window.location.hash || "";
    if(hash.indexOf("access_token=") < 0) return null;
    var q = new URLSearchParams(hash.slice(1));
    var sesi = { access_token: q.get("access_token"), refresh_token: q.get("refresh_token"),
      expires_at: Math.floor(Date.now() / 1000) + (parseInt(q.get("expires_in"), 10) || 3600) };
    if(sesi.access_token){
      simpanSesi(sesi);
      if(q.get("type")==="recovery"){
        try{ localStorage.setItem("tepiankasih-ganti-sandi-v1","1"); }catch(e){}
      }
      try{ history.replaceState(null, "", window.location.pathname + window.location.search); }
      catch(e){}
      return sesi;
    }
    return null;
  }
  /* Isi token sesi dibaca di perangkat ini saja, untuk memastikan
     user yang sudah berhasil masuk langsung membuka dashboard dan
     tidak dilempar balik ke halaman masuk hanya karena pembacaan
     profil ke server sedang gagal. Token yang sudah kedaluwarsa
     tidak dipakai. */
  function penggunaDariSesi(){
    var sesi = sesiTersimpan();
    if(!sesi || !sesi.access_token) return null;
    try{
      var bagian = String(sesi.access_token).split(".")[1];
      if(!bagian) return null;
      bagian = bagian.replace(/-/g, "+").replace(/_/g, "/");
      while(bagian.length % 4) bagian += "=";
      var isi = JSON.parse(decodeURIComponent(escape(atob(bagian))));
      var kedaluwarsa = isi.exp || sesi.expires_at || 0;
      if(!isi.sub || (kedaluwarsa && kedaluwarsa * 1000 <= Date.now())) return null;
      var meta = isi.user_metadata || {};
      return { id: isi.sub, email: isi.email || "",
        name: meta.full_name || meta.name || "" };
    }catch(e){ return null; }
  }
  function keluar(){
    var janji = supabaseSiap()
      ? sbFetch("/auth/v1/logout", { method: "POST" }).catch(function(){})
      : Promise.resolve();
    return janji.then(function(){ simpanSesi(null); });
  }

  /* Lupa kata sandi: tautan pemulihan dikirim ke email, kembali ke
     halaman khusus lupa kata sandi, lalu kata sandi baru dipasang
     dari sana. */
  function lupaKataSandi(email, alamatKembali){
    var kembali = alamatKembali || window.location.href;
    return sbFetch("/auth/v1/recover?redirect_to=" + encodeURIComponent(kembali),
      { method: "POST", body: { email: email } });
  }
  /* Kirim ulang email verifikasi untuk akun yang baru daftar
     tetapi tautan verifikasinya belum dibuka atau sudah hilang. */
  function kirimUlangVerifikasi(email){
    return sbFetch("/auth/v1/resend",
      { method: "POST", body: { type: "signup", email: email } });
  }
  function sedangGantiSandi(){
    try{ return localStorage.getItem("tepiankasih-ganti-sandi-v1") === "1"; }
    catch(e){ return false; }
  }
  function gantiKataSandi(password){
    return sbFetch("/auth/v1/user", { method: "PUT", body: { password: password } })
      .then(function(hasil){
        try{ localStorage.removeItem("tepiankasih-ganti-sandi-v1"); }catch(e){}
        return hasil;
      });
  }
  function terjemahGalat(pesan, status){
    var p = String(pesan || "");
    if(/invalid login credentials/i.test(p)) return "Email atau kata sandi tidak cocok. Periksa lagi, atau daftar dulu bila belum punya akun.";
    if(/email not confirmed/i.test(p)) return "Emailmu belum diverifikasi. Buka tautan verifikasi yang dikirim ke emailmu, lalu masuk lagi.";
    if(/already registered|already exists|user already/i.test(p)) return "Email itu sudah terdaftar. Langsung masuk saja dengan kata sandi yang sama.";
    if(/password.*(short|least|6)/i.test(p)) return "Kata sandi minimal 6 karakter.";
    if(/rate.?limit|too many|over_.*rate/i.test(p)) return "Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.";
    if(/duplicate|unique/i.test(p)) return "Data itu sudah tercatat. Bila ini pendaftaran mitra, masuk saja dengan email yang sama.";
    if(status === 401 || status === 403) return "Sesi masukmu sudah berakhir. Masuk lagi ya.";
    if(/network|fetch|failed/i.test(p)) return "Koneksi terputus. Periksa internetmu, lalu coba lagi.";
    return "Permintaan belum berhasil. Periksa koneksi internetmu, lalu coba lagi.";
  }
  function userSaatIni(){
    var sesi = sesiTersimpan();
    if(!sesi || !sesi.access_token) return Promise.resolve(null);
    return sbFetch("/auth/v1/user").catch(function(){
      if(!sesi.refresh_token) return null;
      return sbFetch("/auth/v1/token?grant_type=refresh_token",
        { method: "POST", body: { refresh_token: sesi.refresh_token } })
        .then(function(baru){
          if(baru && baru.access_token){ simpanSesi(baru); return sbFetch("/auth/v1/user"); }
          return null;
        }).catch(function(){
          /* Sesi yang tokennya masih berlaku jangan dihapus hanya
             karena server gagal dibaca; dashboard tetap dibuka dari
             isi token, bukan balik ke halaman masuk. */
          if(!penggunaDariSesi()) simpanSesi(null);
          return null;
        });
    });
  }
  function profilSaya(userId){
    return ambilBaris("profiles", "id=eq." + encodeURIComponent(userId) + "&select=*")
      .then(function(rows){ return rows && rows[0] ? rows[0] : null; });
  }
  /* Setelah masuk Google, ID mitra dari link promosi disimpan ke profil
     bila profilnya belum punya ID mitra. Kolom kosong tetap kosong. */
  function sinkronMitraProfil(userId){
    var id = mitraIdDariUrl();
    if(!id || !userId || !supabaseSiap()) return Promise.resolve(null);
    return profilSaya(userId).then(function(profil){
      if(!profil || profil.mitra_id) return profil;
      return sbFetch("/rest/v1/profiles?id=eq." + encodeURIComponent(userId),
        { method: "PATCH", body: { mitra_id: id },
          headers: { "Prefer": "return=representation" } })
        .then(function(rows){ return rows && rows[0] ? rows[0] : profil; })
        .catch(function(){ return profil; });
    }).catch(function(){ return null; });
  }
  function buatKodeMitra(nama){
    var awal = String(nama || "MITRA").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) || "MITRA";
    var acak = "";
    var huruf = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    for(var i = 0; i < 4; i++) acak += huruf.charAt(Math.floor(Math.random() * huruf.length));
    return "TK-" + awal + "-" + acak;
  }
  /* Daftar jadi mitra: akun email kata sandi dibuat dulu, lalu baris
     mitra masuk sebagai menunggu persetujuan admin. */
  function daftarMitra(data){
    return daftarFormulir({ nama: data.nama, email: data.email,
      password: data.password, whatsapp: data.whatsapp, mitraId: "" })
    .then(function(hasil){
      var user = hasil && hasil.user ? hasil.user : hasil;
      var userId = user && user.id ? user.id : null;
      var kode = buatKodeMitra(data.nama);
      var baris = { kode: kode, user_id: userId, nama: data.nama, jenis: data.jenis,
        whatsapp: data.whatsapp, kota: data.kota || "", email: data.email,
        status: "menunggu", komisi_persen: 20 };
      if(!hasil || !hasil.access_token){
        /* email perlu diverifikasi dulu; baris mitra tetap dikirim
           tanpa user_id, admin menghubungkannya saat menyetujui */
        return simpanBaris("mitra", baris).then(function(){
          return { kode: kode, perluVerifikasi: true };
        });
      }
      return simpanBaris("mitra", baris).then(function(rows){
        return { kode: kode, mitra: rows && rows[0] ? rows[0] : baris, perluVerifikasi: false };
      });
    });
  }
  function mitraSaya(userId){
    return ambilBaris("mitra", "user_id=eq." + encodeURIComponent(userId) + "&select=*&limit=1")
      .then(function(rows){ return rows && rows[0] ? rows[0] : null; });
  }
  function pembeliMitra(kode){
    return ambilBaris("undangan",
      "mitra_id=eq." + encodeURIComponent(kode) +
      "&select=id,slug,template_id,paket,payment,published,created_at,content&order=created_at.desc");
  }
  function komisiMitra(kode){
    return ambilBaris("komisi",
      "mitra_id=eq." + encodeURIComponent(kode) + "&select=*&order=created_at.desc");
  }
  /* Mitra menyimpan data dan tujuan pencairannya sendiri. Kolom
     kode, status, dan komisi dijaga database, tidak ikut berubah. */
  function perbaruiMitra(userId, data){
    return ubahBaris("mitra", "user_id=eq." + encodeURIComponent(userId), data)
      .then(function(rows){
        if (!rows || !rows.length)
          throw new Error("Data mitra belum bisa disimpan dari halaman ini.");
        return rows[0];
      });
  }
  function mintaPencairan(kode, userId, jumlah, catatan){
    return simpanBaris("permintaan_pencairan",
      { mitra_id: kode, user_id: userId || null, jumlah: Math.round(jumlah),
        status: "menunggu", catatan: String(catatan || "").slice(0, 300) });
  }
  function riwayatPencairan(kode){
    return ambilBaris("permintaan_pencairan",
      "mitra_id=eq." + encodeURIComponent(kode) + "&select=*&order=created_at.desc");
  }
  /* Rekening bank dan QRIS tujuan pembayaran user. Admin mengubahnya
     dari menu Atur, user melihatnya di menu bayar dashboard. Hanya
     satu baris pengaturan, id-nya selalu 1. */
  function pengaturanPembayaran(){
    return ambilBaris("pengaturan_pembayaran", "id=eq.1&select=*")
      .then(function(rows){ return rows && rows[0] ? rows[0] : null; });
  }
  function simpanPengaturanPembayaran(data){
    data = data || {};
    return simpanBaris("pengaturan_pembayaran", {
      id: 1,
      nama_bank: String(data.nama_bank || "").slice(0, 80),
      nomor_rekening: String(data.nomor_rekening || "").slice(0, 40),
      atas_nama: String(data.atas_nama || "").slice(0, 120),
      qris_nama: String(data.qris_nama || "").slice(0, 120),
      qris_url: String(data.qris_url || "").slice(0, 600),
      updated_at: new Date().toISOString()
    }, { onConflict: "id" }).then(function(rows){
      return rows && rows[0] ? rows[0] : null;
    });
  }
  function kirimPesanAdmin(userId, pesan, kind){
    return simpanBaris("pesan_bantuan",
      { user_id: userId || null,
        kind: kind === "terima-jadi" ? "terima-jadi" : "tanya",
        message: String(pesan || "").slice(0, 900) });
  }
  function pesanAdminSaya(userId){
    return ambilBaris("pesan_bantuan",
      "user_id=eq." + encodeURIComponent(userId) + "&select=*&order=created_at.desc&limit=20");
  }
  /* Tabel inti. Strukturnya dibuat sekali dari berkas
     assets/supabase-schema.sql di SQL Editor Supabase. */
  var TABEL = {
    user: "profiles", undangan: "undangan", tamu: "tamu",
    kabar: "kabar_kehadiran", pembayaran: "pembayaran",
    mitra: "mitra", komisi: "komisi", pesanan: "pesanan",
    bantuan: "pesan_bantuan"
  };
  function simpanBaris(tabel, baris, opsi){
    opsi = opsi || {};
    var jalur = "/rest/v1/" + tabel + (opsi.onConflict ? "?on_conflict=" + opsi.onConflict : "");
    return sbFetch(jalur, { method: "POST", body: baris, headers: {
      "Prefer": "return=representation" + (opsi.onConflict ? ",resolution=merge-duplicates" : "")
    }});
  }
  function ubahBaris(tabel, query, baris){
    return sbFetch("/rest/v1/" + tabel + (query ? "?" + query : ""),
      { method: "PATCH", body: baris, headers: { "Prefer": "return=representation" } });
  }
  function ambilBaris(tabel, query){
    return sbFetch("/rest/v1/" + tabel + (query ? "?" + query : ""));
  }
  function hapusBaris(tabel, query){
    return sbFetch("/rest/v1/" + tabel + (query ? "?" + query : ""),
      { method: "DELETE", headers: { "Prefer": "return=representation" } });
  }
  function rpc(nama, args){
    return sbFetch("/rest/v1/rpc/" + nama, { method: "POST", body: args || {} });
  }
  function undanganSaya(userId){
    return ambilBaris("undangan",
      "user_id=eq." + encodeURIComponent(userId) + "&select=*&limit=1")
      .then(function(rows){ return rows && rows[0] ? rows[0] : null; });
  }
  function undanganDariSlug(slug){
    return ambilBaris("undangan",
      "slug=eq." + encodeURIComponent(slug) + "&select=*&limit=1")
      .then(function(rows){ return rows && rows[0] ? rows[0] : null; });
  }
  /* Bentuk baris undangan untuk database. Galeri isinya daftar URL
     foto Cloudinary, bukan data gambar, jadi ringan disimpan. */
  function barisUndangan(draft, userId, slug){
    return {
      user_id: userId || null,
      mitra_id: bersihMitraId(draft && draft.mitraId) || mitraIdDariUrl() || null,
      slug: slug || "",
      template_id: draft.templateId, paket: draft.package,
      content: draft.content, colors: draft.colors,
      gallery: (draft.gallery || []).filter(function(g){ return /^https?:\/\//.test(g); }),
      payment: draft.payment, published: !!draft.published,
      active_started_at: draft.activeStartedAt || null,
      active_ends_at: draft.activeEndsAt || null
    };
  }
  function barisPembayaran(draft, undanganId, userId, jumlah, metode){
    return {
      undangan_id: undanganId || null, user_id: userId || null,
      mitra_id: bersihMitraId(draft && draft.mitraId) || mitraIdDariUrl() || null,
      paket: draft.package, jumlah: jumlah, metode: metode || draft.paymentMethod || "",
      status: draft.payment === "dibayar" ? "lunas" :
              draft.payment === "menunggu" ? "menunggu" : "belum",
      paid_at: draft.payment === "dibayar" ? new Date().toISOString() : null
    };
  }


  /* ---------- popup keterangan hasil ----------
     Semua halaman memakai popup yang sama untuk hasil tindakan:
     berhasil, gagal, atau keterangan penting. Teks status kecil di
     halaman tetap ada, popup ini yang memastikan hasilnya terbaca. */
  var popupHasilEl=null, popupHasilTutup=null, popupHasilTerakhir=null;
  function buatPopupHasil(){
    if(popupHasilEl) return popupHasilEl;
    var el=document.createElement("div");
    el.className="tk-hasil-popup";
    el.hidden=true;
    el.innerHTML='<div class="tk-hasil-card" role="dialog" aria-modal="true" aria-labelledby="tkHasilJudul" aria-describedby="tkHasilPesan">'+
      '<div class="tk-hasil-ikon" aria-hidden="true">✓</div>'+
      '<h3 id="tkHasilJudul"></h3><p id="tkHasilPesan"></p>'+
      '<div class="tk-hasil-actions"><button class="btn terra" type="button" id="tkHasilBtn">Mengerti</button></div></div>';
    document.body.appendChild(el);
    popupHasilEl=el;
    el.addEventListener("click",function(e){ if(e.target===el) tutupPopupHasil(); });
    el.querySelector("#tkHasilBtn").addEventListener("click",tutupPopupHasil);
    document.addEventListener("keydown",function(e){
      if(e.key==="Escape"&&popupHasilEl&&!popupHasilEl.hidden) tutupPopupHasil();
    });
    return el;
  }
  function tutupPopupHasil(){
    if(!popupHasilEl||popupHasilEl.hidden) return;
    popupHasilEl.hidden=true;
    document.body.classList.remove("tk-hasil-terbuka");
    var lanjut=popupHasilTutup; popupHasilTutup=null;
    var kembali=popupHasilTerakhir; popupHasilTerakhir=null;
    if(lanjut) lanjut();
    else if(kembali&&kembali.focus) kembali.focus({preventScroll:true});
  }
  function tampilPopupHasil(opsi){
    opsi=opsi||{};
    var el=buatPopupHasil();
    var jenis=opsi.jenis==="gagal"?"gagal":opsi.jenis==="info"?"info":"berhasil";
    el.dataset.jenis=jenis;
    el.querySelector(".tk-hasil-ikon").textContent=jenis==="berhasil"?"✓":jenis==="gagal"?"!":"i";
    el.querySelector("#tkHasilJudul").textContent=opsi.judul||
      (jenis==="berhasil"?"Berhasil":jenis==="gagal"?"Belum berhasil":"Keterangan");
    el.querySelector("#tkHasilPesan").textContent=opsi.pesan||"";
    el.querySelector("#tkHasilBtn").textContent=opsi.tombol||"Mengerti";
    popupHasilTutup=typeof opsi.onTutup==="function"?opsi.onTutup:null;
    popupHasilTerakhir=document.activeElement;
    el.hidden=false;
    document.body.classList.add("tk-hasil-terbuka");
    el.querySelector("#tkHasilBtn").focus({preventScroll:true});
  }
  window.TepianKasihPopup={
    tampil:tampilPopupHasil,
    berhasil:function(judul,pesan,opsi){
      opsi=opsi||{}; opsi.jenis="berhasil"; opsi.judul=judul; opsi.pesan=pesan;
      tampilPopupHasil(opsi);
    },
    gagal:function(judul,pesan,opsi){
      opsi=opsi||{}; opsi.jenis="gagal"; opsi.judul=judul; opsi.pesan=pesan;
      tampilPopupHasil(opsi);
    },
    info:function(judul,pesan,opsi){
      opsi=opsi||{}; opsi.jenis="info"; opsi.judul=judul; opsi.pesan=pesan;
      tampilPopupHasil(opsi);
    },
    /* Pantau teks status hasil tindakan di halaman admin, dashboard,
       beranda, dan undangan tamu. Proses berjalan dan simpan otomatis
       tidak memunculkan popup supaya tidak mengganggu. */
    pantauStatus:function(daftar){
      if(!window.MutationObserver) return;
      var terakhir="",terakhirPada=0;
      function periksa(el){
        var teks=String(el&&el.textContent||"").trim();
        if(!teks||teks.length<4) return;
        if(/^(Memuat|Mengirim|Mencatat|Menampilkan|Mengunggah|Memeriksa|Membuka|Menyimpan|Mendaftarkan|Mengirim ulang)/.test(teks)) return;
        if(/tersimpan otomatis|sedang dikirim ke akunmu|Tersimpan dan terkirim ke akunmu|langsung berubah di pratinjau|dipakai di pratinjau|Warna awal mengikuti|Tombol .*membuka WhatsApp|Chat WhatsApp admin bisa dibuka|Ini pratinjau|Pratinjau sekarang|Musik bisa diputar|Bagikan dibatalkan|Undangan bergulir sendiri|Gulir otomatis berhenti/.test(teks)) return;
        if(!/(✓|berhasil|terkirim|tercatat|tersalin|diunduh|sudah dibuat|sudah dihapus|diganti menjadi|diterbitkan|disembunyikan|diperpanjang|ditandai lunas|menunggu pembayaran|dibatalkan|disetujui|ditolak|dinonaktifkan|ditransfer|siap disalin|sudah ada|tidak boleh kosong|dulu ya|belum bisa|belum terkirim|belum tersimpan|tidak bisa|belum tepat|masih kosong|terkunci|sudah penuh|buat tautannya dulu|tulis balasannya dulu|pratinjau belum|moderasi|balasan|pesananmu tercatat|teks pesanan disalin|whatsapp admin dibuka|salin manual|isian form belum|buat teks pesanannya dulu|kabar kehadiranmu|pilihan kado|konfirmasi kirim hadiahmu|nomor amplop|foto tersimpan|foto belum|template .* dipilih|belum terpasang|warna tersimpan|warna dikembalikan|cara bayar diganti|penghapusan diurungkan|link tamu dibuat|foto .* jadi foto sampul|urutan foto|foto .* sudah dihapus|di ujung urutan|bukan foto|terlalu besar|batas .* foto|periksa lagi|perlu diisi|pilih dulu|isi tanggal)/i.test(teks)) return;
        var sekarang=Date.now();
        if(teks===terakhir&&sekarang-terakhirPada<1800) return;
        terakhir=teks; terakhirPada=sekarang;
        var gagal=/belum bisa|belum terkirim|belum tersimpan|tidak bisa|belum tepat|masih kosong|terkunci|sudah penuh|dulu ya|buat tautannya dulu|tulis balasannya dulu|pratinjau belum|belum terpasang|tidak boleh kosong|salin manual|isian form belum|foto belum|bukan foto|terlalu besar|periksa lagi|perlu diisi|pilih dulu|isi tanggal/i.test(teks)&&
          !/sudah disalin|tersalin ✓|terkirim ✓|tercatat/i.test(teks);
        tampilPopupHasil({
          jenis:gagal?"gagal":"berhasil",
          judul:gagal?"Belum berhasil":"Berhasil",
          pesan:teks.replace(/^🔒\s*/,"")
        });
      }
      (daftar||[]).forEach(function(item){
        var el=typeof item==="string"?document.getElementById(item):item;
        if(!el) return;
        new MutationObserver(function(){ periksa(el); })
          .observe(el,{childList:true,characterData:true,subtree:true});
      });
    }
  };

  window.TepianKasihLayanan = {
    config: CONFIG,
    whatsappAdmin: CONFIG.whatsappAdmin,
    batasFoto: CONFIG.batasFoto,
    komisiPersen: CONFIG.komisiPersen,
    bersihMitraId: bersihMitraId,
    mitraIdDariUrl: mitraIdDariUrl,
    tautanDenganMitra: tautanDenganMitra,
    sebarkanMitraId: sebarkanMitraId,
    kompresFoto: kompresFoto,
    uploadFoto: uploadFoto,
    supabaseSiap: supabaseSiap,
    daftarFormulir: daftarFormulir,
    masukFormulir: masukFormulir,
    masukGoogle: masukGoogle,
    tangkapSesiDariUrl: tangkapSesiDariUrl,
    lupaKataSandi: lupaKataSandi,
    kirimUlangVerifikasi: kirimUlangVerifikasi,
    sedangGantiSandi: sedangGantiSandi,
    gantiKataSandi: gantiKataSandi,
    keluar: keluar,
    ingatSesi: ingatSesi,
    aturIngatSesi: aturIngatSesi,
    sesiTersimpan: sesiTersimpan,
    penggunaDariSesi: penggunaDariSesi,
    userSaatIni: userSaatIni,
    profilSaya: profilSaya,
    sinkronMitraProfil: sinkronMitraProfil,
    daftarMitra: daftarMitra,
    mitraSaya: mitraSaya,
    perbaruiMitra: perbaruiMitra,
    pembeliMitra: pembeliMitra,
    komisiMitra: komisiMitra,
    mintaPencairan: mintaPencairan,
    riwayatPencairan: riwayatPencairan,
    pengaturanPembayaran: pengaturanPembayaran,
    simpanPengaturanPembayaran: simpanPengaturanPembayaran,
    kirimPesanAdmin: kirimPesanAdmin,
    pesanAdminSaya: pesanAdminSaya,
    tabel: TABEL,
    simpanBaris: simpanBaris,
    ubahBaris: ubahBaris,
    ambilBaris: ambilBaris,
    hapusBaris: hapusBaris,
    rpc: rpc,
    undanganSaya: undanganSaya,
    undanganDariSlug: undanganDariSlug,
    barisUndangan: barisUndangan,
    barisPembayaran: barisPembayaran
  };

  tangkapSesiDariUrl();
  if(document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", sebarkanMitraId);
  else sebarkanMitraId();
})();
