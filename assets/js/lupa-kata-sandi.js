(function(){
  "use strict";
  /* Halaman khusus lupa kata sandi, dipakai bersama oleh akun user,
     mitra, dan admin. Asal halaman dibaca dari ?dari=mitra atau
     ?dari=admin supaya tulisan, tombol kembali, dan tujuan setelah
     kata sandi baru tersimpan tetap sesuai akunnya. Tautan pemulihan
     dari email kembali ke halaman ini untuk memasang kata sandi baru.

     Kirim tautan pemulihan diberi jeda 1 menit di semua bagian reset
     kata sandi (user, mitra, dan admin): setelah tautan terkirim,
     atau setelah server menolak karena terlalu banyak percobaan,
     tombol kirim dan kirim ulang mati sambil hitung mundurnya
     berjalan di keterangan halaman, di tombolnya, dan di popup.
     Jedanya disimpan di perangkat ini supaya tetap berjalan walau
     halaman dimuat ulang, email diganti, atau bagian resetnya
     berpindah dari user ke mitra atau admin. */
  var layanan=window.TepianKasihLayanan;
  var params=new URLSearchParams(window.location.search);
  var dari=params.get("dari");
  var JENIS={
    user:{ akun:"akunmu", emailLabel:"Email akunmu",
      small:"Pemulihan akunmu",
      back:"masuk.html", backText:"← Kembali masuk",
      masukText:"Masuk di sini",
      tujuan:"dashboard.html", tujuanText:"dashboard undanganmu" },
    mitra:{ akun:"akun mitramu", emailLabel:"Email akun mitra",
      small:"Khusus mitra dan Teman TepianKasih",
      back:"mitra.html", backText:"← Kembali ke halaman mitra",
      masukText:"Masuk mitra di sini",
      tujuan:"mitra.html", tujuanText:"dashboard mitra" },
    admin:{ akun:"akun admin", emailLabel:"Email admin",
      small:"Panel admin",
      back:"admin.html", backText:"← Kembali ke halaman admin",
      masukText:"Masuk admin di sini",
      tujuan:"admin.html", tujuanText:"panel admin" }
  };
  var jenis=JENIS[dari]||JENIS.user;
  dari=JENIS[dari]?dari:"user";
  jenis.judul=dari==="mitra"?"Lupa kata sandi mitra":
    dari==="admin"?"Lupa kata sandi admin":"Lupa kata sandi user";

  function $(id){ return document.getElementById(id); }
  var statusEl=$("lupaStatus");
  var popup=window.TepianKasihPopup;
  function setStatus(teks,galat){
    if(!statusEl) return;
    statusEl.textContent=teks||"";
    statusEl.classList.toggle("galat",!!galat);
  }

  document.title=jenis.judul+" TepianKasih";
  $("lupaTitle").textContent=jenis.judul;
  $("lupaBack").href=jenis.back;
  $("lupaBack").textContent=jenis.backText;
  $("lupaBrandSmall").textContent=jenis.small;
  $("lupaEmailLabel").textContent=jenis.emailLabel;
  $("lupaMasukLink").href=jenis.back;
  $("lupaMasukLink").textContent=jenis.masukText;
  $("lupaNote").textContent="Tenang, "+jenis.akun+" tetap aman. Isi email yang kamu pakai saat daftar, kami kirim tautan untuk membuat kata sandi baru ke email itu.";

  var emailEl=$("lupaEmail");
  emailEl.addEventListener("input",function(){
    var email=emailEl.value.trim();
    var tujuan=jenis.back+(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
      ? "?email="+encodeURIComponent(email) : "");
    $("lupaBack").href=tujuan;
    $("lupaMasukLink").href=tujuan;
  });
  var emailDariUrl=(params.get("email")||"").trim();
  if(emailDariUrl) emailEl.value=emailDariUrl;

  var emailBenar=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  var emailTerakhir="";

  /* ---------- jeda kirim 1 menit dengan hitung mundur ---------- */
  var JEDA_DETIK=60;
  var KUNCI_JEDA="tepiankasih-jeda-reset-v1";
  var TEKS_ATURAN_JEDA="Setelah tautan dikirim, tombol kirim ulang aktif lagi setelah hitung mundur 1 menit selesai.";
  var TEKS_JEDA_SELESAI="Waktu tunggu selesai. Sekarang kamu bisa mencoba mengirim ulang tautan pemulihan.";
  var jedaSampai=0, jedaTimer=null, sedangKirim=false;
  var jedaPernahJalan=false, jedaSelesaiBaru=false;

  function formatWaktu(detik){
    detik=Math.max(0,Math.round(detik));
    var menit=Math.floor(detik/60), sisa=detik%60;
    return menit+":"+(sisa<10?"0":"")+sisa;
  }
  function sisaJeda(){
    return Math.max(0,Math.ceil((jedaSampai-Date.now())/1000));
  }
  function simpanJeda(){
    try{
      if(jedaSampai>Date.now())
        localStorage.setItem(KUNCI_JEDA,JSON.stringify(
          {email:emailTerakhir,dari:dari,sampai:jedaSampai}));
      else localStorage.removeItem(KUNCI_JEDA);
    }catch(e){}
  }
  function bacaJeda(){
    try{
      var data=JSON.parse(localStorage.getItem(KUNCI_JEDA)||"null");
      if(data&&data.sampai>Date.now()){
        jedaSampai=data.sampai;
        if(data.email) emailTerakhir=data.email;
        return true;
      }
      localStorage.removeItem(KUNCI_JEDA);
    }catch(e){}
    return false;
  }
  function jalankanTimerJeda(){
    if(jedaTimer) return;
    jedaTimer=setInterval(renderJeda,500);
  }
  function renderJeda(){
    var sisa=sisaJeda();
    var keterangan=sisa>0
      ? "Hitung mundur kirim ulang: "+formatWaktu(sisa)+" ("+sisa+" detik). "+
        "Tombol kirim aktif lagi setelah hitung mundur selesai."
      : jedaSelesaiBaru?TEKS_JEDA_SELESAI:TEKS_ATURAN_JEDA;
    ["lupaJedaMinta","lupaJedaTerkirim"].forEach(function(id){
      var el=$(id);
      if(!el) return;
      el.textContent=keterangan;
      el.classList.toggle("berjalan",sisa>0);
    });
    var kirimBtn=$("lupaKirimBtn"), ulangBtn=$("lupaUlangBtn");
    kirimBtn.disabled=sedangKirim||sisa>0;
    kirimBtn.textContent=sedangKirim?"Mengirim tautan pemulihan…":
      sisa>0?"Kirim lagi dalam "+formatWaktu(sisa):"Kirim tautan pemulihan";
    ulangBtn.disabled=sedangKirim||sisa>0;
    ulangBtn.textContent=sedangKirim?"Mengirim ulang…":
      sisa>0?"Kirim ulang dalam "+formatWaktu(sisa):"Kirim ulang tautan";
    /* Popup yang sedang terbuka ikut menghitung mundur, jadi
       keterangannya tidak berhenti di angka awal. */
    var pesanPopup=document.querySelector(
      ".tk-hasil-popup:not([hidden]) #tkHasilPesan");
    if(pesanPopup&&/Hitung mundur kirim ulang:/.test(pesanPopup.textContent)){
      pesanPopup.textContent=sisa>0
        ? pesanPopup.textContent.replace(
            /Hitung mundur kirim ulang: \d+:\d{2}\.?/,
            "Hitung mundur kirim ulang: "+formatWaktu(sisa)+".")
        : pesanPopup.textContent.replace(
            /Hitung mundur kirim ulang: \d+:\d{2}\.?/,
            "Waktu tunggu selesai, sekarang kamu bisa mencoba mengirim ulang.");
    }
    if(sisa<=0&&jedaSampai){
      jedaSampai=0;
      simpanJeda();
      if(jedaTimer){ clearInterval(jedaTimer); jedaTimer=null; }
      jedaSelesaiBaru=true;
      renderJeda();
      if(jedaPernahJalan){
        jedaPernahJalan=false;
        if($("lupaGanti").hidden) setStatus(TEKS_JEDA_SELESAI);
      }
    }
  }
  function mulaiJeda(email,detik){
    emailTerakhir=email||emailTerakhir;
    detik=Math.max(JEDA_DETIK,Math.min(3600,detik||JEDA_DETIK));
    jedaSampai=Math.max(jedaSampai,Date.now()+detik*1000);
    jedaPernahJalan=true;
    jedaSelesaiBaru=false;
    simpanJeda();
    jalankanTimerJeda();
    renderJeda();
  }
  function hapusJeda(){
    jedaSampai=0;
    jedaPernahJalan=false;
    simpanJeda();
    if(jedaTimer){ clearInterval(jedaTimer); jedaTimer=null; }
    renderJeda();
  }
  /* Tab lain yang mengirim tautan atau menyelesaikan jedanya ikut
     menggerakkan hitung mundur di tab ini. */
  window.addEventListener("storage",function(e){
    if(e.key!==KUNCI_JEDA) return;
    if(bacaJeda()){
      jedaPernahJalan=true;
      jedaSelesaiBaru=false;
      jalankanTimerJeda();
    }else if(jedaSampai>Date.now()+1500){
      jedaSampai=0;
      jedaSelesaiBaru=true;
    }
    renderJeda();
  });

  function alamatHalamanIni(){
    var u=new URL(window.location.href);
    u.hash="";
    u.search="";
    u.searchParams.set("dari",dari);
    return u.href;
  }
  function tampilkan(id){
    ["lupaMinta","lupaTerkirim","lupaGanti"].forEach(function(x){
      $(x).hidden=x!==id;
    });
  }
  function kirimTautan(email){
    if(!layanan) return Promise.reject(new Error("Layanan belum siap. Coba lagi sebentar lagi ya."));
    return layanan.lupaKataSandi(email,alamatHalamanIni());
  }
  function setelahTerkirim(email,ulang){
    emailTerakhir=email;
    tampilkan("lupaTerkirim");
    $("lupaTerkirimText").textContent="Tautan pemulihan sudah dikirim ke "+email+
      ". Buka email itu, lalu tekan tautannya untuk membuat kata sandi baru. Bila belum terlihat, cek folder spam atau promosi.";
    mulaiJeda(email,JEDA_DETIK);
    setStatus((ulang?"Tautan pemulihan sudah dikirim ulang ke "
                     :"Tautan pemulihan sudah dikirim ke ")+email+
      ". Kirim ulang berikutnya bisa dicoba setelah hitung mundur 1 menit selesai.");
    if(popup) popup.berhasil(
      ulang?"Tautan pemulihan sudah dikirim ulang"
           :"Tautan pemulihan sudah dikirim",
      (ulang?"Tautan terbaru sudah dikirim ke ":"Tautan untuk membuat kata sandi baru sudah dikirim ke ")+
      email+". Buka email itu, lalu tekan tautannya. Bila belum terlihat, cek folder spam atau promosi. "+
      "Hitung mundur kirim ulang: "+formatWaktu(sisaJeda())+".");
  }
  function kenaBatasKirim(err){
    var gabungan=((err&&err.message)||"")+" "+((err&&err.pesanAsli)||"")+
      " "+((err&&err.kode)||"");
    return (err&&err.status===429)||
      /terlalu banyak|rate.?limit|too many|over_.*rate/i.test(gabungan);
  }
  function detikDariGalat(err){
    /* Bila server menyebut lama tunggunya sendiri dan lebih lama dari
       1 menit, hitung mundurnya mengikuti lama itu. */
    var cocok=/(\d+)\s*(?:seconds?|detik)/i.exec(
      ((err&&err.pesanAsli)||"")+" "+((err&&err.message)||""));
    return cocok?parseInt(cocok[1],10):JEDA_DETIK;
  }
  function gagalKirim(err,email){
    if(kenaBatasKirim(err)){
      mulaiJeda(email,detikDariGalat(err));
      var pesan="Terlalu banyak percobaan. Tunggu hitung mundur "+
        formatWaktu(sisaJeda())+" di halaman ini selesai, lalu coba kirim lagi.";
      setStatus(pesan,true);
      if(popup) popup.gagal("Tautan pemulihan belum terkirim",
        pesan+" Hitung mundur kirim ulang: "+formatWaktu(sisaJeda())+".");
    }else{
      renderJeda();
      setStatus(err.message,true);
      if(popup) popup.gagal("Tautan pemulihan belum terkirim",err.message);
    }
  }
  function masihJeda(){
    var sisa=sisaJeda();
    if(sisa<=0) return false;
    setStatus("Tunggu hitung mundur "+formatWaktu(sisa)+
      " selesai dulu ya, baru tautan pemulihan bisa dicoba dikirim lagi.",true);
    return true;
  }

  $("lupaForm").addEventListener("submit",function(e){
    e.preventDefault();
    if(sedangKirim) return;
    var email=emailEl.value.trim();
    if(!emailBenar.test(email)){
      var pesanEmail="Isi email "+jenis.akun+" dengan benar dulu ya, contohnya nama@email.com.";
      setStatus(pesanEmail,true);
      if(popup) popup.gagal("Email belum benar",pesanEmail,{onTutup:function(){ emailEl.focus(); }});
      else emailEl.focus();
      return;
    }
    if(masihJeda()) return;
    sedangKirim=true;
    renderJeda();
    setStatus("Mengirim tautan pemulihan ke "+email+"…");
    kirimTautan(email).then(function(){
      sedangKirim=false;
      setelahTerkirim(email,false);
    }).catch(function(err){
      sedangKirim=false;
      gagalKirim(err,email);
    });
  });

  $("lupaUlangBtn").addEventListener("click",function(){
    if(sedangKirim||!emailTerakhir||masihJeda()) return;
    sedangKirim=true;
    renderJeda();
    setStatus("Mengirim ulang tautan pemulihan ke "+emailTerakhir+"…");
    kirimTautan(emailTerakhir).then(function(){
      sedangKirim=false;
      setelahTerkirim(emailTerakhir,true);
    }).catch(function(err){
      sedangKirim=false;
      gagalKirim(err,emailTerakhir);
    });
  });
  $("lupaGantiEmailBtn").addEventListener("click",function(){
    tampilkan("lupaMinta");
    var sisa=sisaJeda();
    setStatus(sisa>0
      ? "Kamu bisa mengganti email, tetapi kirim ulang tetap menunggu hitung mundur "+formatWaktu(sisa)+" selesai."
      : "");
    renderJeda();
    emailEl.focus();
    emailEl.select();
  });

  /* Tombol lihat kata sandi, sama seperti di halaman mitra dan admin. */
  [["lupaSandiBaru","lupaSandiBaruToggle"],
   ["lupaSandiUlang","lupaSandiUlangToggle"]].forEach(function(p){
    var input=$(p[0]), btn=$(p[1]);
    btn.addEventListener("click",function(){
      var lihat=input.type==="password";
      input.type=lihat?"text":"password";
      btn.textContent=lihat?"Sembunyikan":"Lihat";
      btn.setAttribute("aria-pressed",lihat?"true":"false");
      input.focus();
    });
  });

  $("lupaGantiForm").addEventListener("submit",function(e){
    e.preventDefault();
    var sandi=$("lupaSandiBaru").value;
    var ulang=$("lupaSandiUlang").value;
    if(sandi.length<6){
      setStatus("Kata sandi baru minimal 6 karakter ya.",true);
      if(popup) popup.gagal("Kata sandi belum bisa disimpan","Kata sandi baru minimal 6 karakter ya.",
        {onTutup:function(){ $("lupaSandiBaru").focus(); }});
      else $("lupaSandiBaru").focus();
      return;
    }
    if(sandi!==ulang){
      setStatus("Kata sandi baru dan ulangannya belum sama. Periksa lagi ya.",true);
      if(popup) popup.gagal("Kata sandi belum sama","Kata sandi baru dan ulangannya belum sama. Periksa lagi ya.",
        {onTutup:function(){ $("lupaSandiUlang").focus(); }});
      else $("lupaSandiUlang").focus();
      return;
    }
    var btn=$("lupaSimpanBtn");
    btn.disabled=true;
    setStatus("Menyimpan kata sandi baru…");
    layanan.gantiKataSandi(sandi).then(function(){
      /* Kata sandi sudah diganti, jeda kirim ulang tidak diperlukan lagi. */
      hapusJeda();
      setStatus("Kata sandi baru tersimpan. "+jenis.tujuanText.charAt(0).toUpperCase()+
        jenis.tujuanText.slice(1)+" sedang dibuka.");
      if(popup) popup.berhasil("Kata sandi baru tersimpan",
        "Kata sandi "+jenis.akun+" sudah diganti. Tekan tombol di bawah untuk membuka "+jenis.tujuanText+".",
        {tombol:"Buka "+jenis.tujuanText,onTutup:function(){ window.location.replace(jenis.tujuan); }});
      else window.location.replace(jenis.tujuan);
    }).catch(function(err){
      btn.disabled=false;
      if(/sesi|kedaluwarsa|expired|invalid/i.test(err.message||"")){
        /* Tautan pemulihannya sudah tidak berlaku, minta yang baru
           dari halaman ini juga, tidak perlu balik ke halaman masuk.
           Jeda kirim yang masih berjalan tetap ditampilkan di sini. */
        $("lupaTitle").textContent=jenis.judul;
        $("lupaNote").textContent="Tautan pemulihan itu sudah kedaluwarsa. Minta tautan baru di bawah ini, lalu buka tautan terbarunya dari emailmu.";
        tampilkan("lupaMinta");
        renderJeda();
        setStatus(err.message,true);
        if(popup) popup.gagal("Tautan pemulihan sudah tidak berlaku",err.message,
          {onTutup:function(){ emailEl.focus(); }});
        else emailEl.focus();
      }else{
        setStatus(err.message,true);
        if(popup) popup.gagal("Kata sandi belum tersimpan",err.message);
      }
    });
  });

  /* Kembali dari tautan pemulihan di email: langsung tampilkan
     formulir kata sandi baru, bukan formulir minta tautan lagi. */
  var sedangGanti=layanan&&layanan.sedangGantiSandi&&layanan.sedangGantiSandi();
  var adaJeda=bacaJeda();
  if(adaJeda){ jedaPernahJalan=true; jalankanTimerJeda(); }
  if(sedangGanti){
    $("lupaTitle").textContent="Buat kata sandi baru";
    $("lupaNote").textContent="Tautan pemulihanmu diterima. Buat kata sandi baru untuk "+jenis.akun+
      ", lalu kamu langsung dibawa ke "+jenis.tujuanText+".";
    tampilkan("lupaGanti");
    renderJeda();
    $("lupaSandiBaru").focus();
  }else{
    /* Tautan pemulihan yang sudah kedaluwarsa kembali dengan pesan
       galat di alamatnya, tampilkan penjelasan yang mudah dipahami. */
    var hash=new URLSearchParams((window.location.hash||"").replace(/^#/,""));
    if(hash.get("error")||hash.get("error_description")){
      tampilkan("lupaMinta");
      renderJeda();
      setStatus("Tautan pemulihan itu sudah kedaluwarsa atau sudah pernah dipakai. Minta tautan baru di bawah ini ya.",true);
      if(popup) popup.gagal("Tautan pemulihan sudah tidak berlaku",
        "Tautan itu sudah kedaluwarsa atau sudah pernah dipakai. Minta tautan baru di halaman ini ya."+
        (adaJeda?" Hitung mundur kirim ulang: "+formatWaktu(sisaJeda())+".":""));
      try{ history.replaceState(null,"",window.location.pathname+window.location.search); }catch(e){}
      emailEl.focus();
    }else if(adaJeda){
      /* Halaman dimuat ulang selagi jeda 1 menit berjalan: tampilkan
         lagi bagian terkirim beserta hitung mundurnya, bukan form
         kosong yang bisa langsung mengirim lagi. */
      if(emailTerakhir) emailEl.value=emailTerakhir;
      $("lupaTerkirimText").textContent="Tautan pemulihan sudah dikirim ke "+emailTerakhir+
        ". Buka email itu, lalu tekan tautannya untuk membuat kata sandi baru. Bila belum terlihat, cek folder spam atau promosi.";
      tampilkan("lupaTerkirim");
      renderJeda();
      setStatus("Kirim ulang bisa dicoba lagi setelah hitung mundur selesai.");
      $("lupaTitle").focus();
    }else{
      renderJeda();
      emailEl.focus();
    }
  }
})();
