(function(){
  "use strict";
  /* Halaman khusus lupa kata sandi, dipakai bersama oleh akun user,
     mitra, dan admin. Asal halaman dibaca dari ?dari=mitra atau
     ?dari=admin supaya tulisan, tombol kembali, dan tujuan setelah
     kata sandi baru tersimpan tetap sesuai akunnya. Tautan pemulihan
     dari email kembali ke halaman ini untuk memasang kata sandi baru. */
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
  var jedaKirim=0, jedaTimer=null;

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
  function mulaiJedaKirim(){
    jedaKirim=60;
    var btn=$("lupaUlangBtn");
    btn.disabled=true;
    btn.textContent="Kirim ulang ("+jedaKirim+" detik)";
    if(jedaTimer) clearInterval(jedaTimer);
    jedaTimer=setInterval(function(){
      jedaKirim--;
      if(jedaKirim<=0){
        clearInterval(jedaTimer); jedaTimer=null;
        btn.disabled=false;
        btn.textContent="Kirim ulang tautan";
      }else{
        btn.textContent="Kirim ulang ("+jedaKirim+" detik)";
      }
    },1000);
  }
  function kirimTautan(email){
    if(!layanan) return Promise.reject(new Error("Layanan belum siap. Coba lagi sebentar lagi ya."));
    return layanan.lupaKataSandi(email,alamatHalamanIni());
  }
  function setelahTerkirim(email){
    emailTerakhir=email;
    tampilkan("lupaTerkirim");
    $("lupaTerkirimText").textContent="Tautan pemulihan sudah dikirim ke "+email+
      ". Buka email itu, lalu tekan tautannya untuk membuat kata sandi baru. Bila belum terlihat, cek folder spam atau promosi.";
    setStatus("");
    mulaiJedaKirim();
    if(popup) popup.berhasil("Tautan pemulihan sudah dikirim",
      "Tautan untuk membuat kata sandi baru sudah dikirim ke "+email+
      ". Buka email itu, lalu tekan tautannya. Bila belum terlihat, cek folder spam atau promosi.");
  }

  $("lupaForm").addEventListener("submit",function(e){
    e.preventDefault();
    var email=emailEl.value.trim();
    if(!emailBenar.test(email)){
      var pesanEmail="Isi email "+jenis.akun+" dengan benar dulu ya, contohnya nama@email.com.";
      setStatus(pesanEmail,true);
      if(popup) popup.gagal("Email belum benar",pesanEmail,{onTutup:function(){ emailEl.focus(); }});
      else emailEl.focus();
      return;
    }
    var btn=$("lupaKirimBtn");
    btn.disabled=true;
    setStatus("Mengirim tautan pemulihan ke "+email+"…");
    kirimTautan(email).then(function(){
      btn.disabled=false;
      setelahTerkirim(email);
    }).catch(function(err){
      btn.disabled=false;
      setStatus(err.message,true);
      if(popup) popup.gagal("Tautan pemulihan belum terkirim",err.message);
    });
  });

  $("lupaUlangBtn").addEventListener("click",function(){
    if(jedaKirim>0||!emailTerakhir) return;
    var btn=$("lupaUlangBtn");
    btn.disabled=true;
    setStatus("Mengirim ulang tautan pemulihan ke "+emailTerakhir+"…");
    kirimTautan(emailTerakhir).then(function(){
      setStatus("Tautan pemulihan sudah dikirim ulang ke "+emailTerakhir+".");
      mulaiJedaKirim();
      if(popup) popup.berhasil("Tautan pemulihan sudah dikirim ulang",
        "Tautan terbaru sudah dikirim ke "+emailTerakhir+
        ". Buka email itu, lalu tekan tautannya untuk membuat kata sandi baru.");
    }).catch(function(err){
      btn.disabled=false;
      setStatus(err.message,true);
      if(popup) popup.gagal("Tautan pemulihan belum terkirim",err.message);
    });
  });
  $("lupaGantiEmailBtn").addEventListener("click",function(){
    tampilkan("lupaMinta");
    setStatus("");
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
           dari halaman ini juga, tidak perlu balik ke halaman masuk. */
        $("lupaTitle").textContent=jenis.judul;
        $("lupaNote").textContent="Tautan pemulihan itu sudah kedaluwarsa. Minta tautan baru di bawah ini, lalu buka tautan terbarunya dari emailmu.";
        tampilkan("lupaMinta");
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
  if(sedangGanti){
    $("lupaTitle").textContent="Buat kata sandi baru";
    $("lupaNote").textContent="Tautan pemulihanmu diterima. Buat kata sandi baru untuk "+jenis.akun+
      ", lalu kamu langsung dibawa ke "+jenis.tujuanText+".";
    tampilkan("lupaGanti");
    $("lupaSandiBaru").focus();
  }else{
    /* Tautan pemulihan yang sudah kedaluwarsa kembali dengan pesan
       galat di alamatnya, tampilkan penjelasan yang mudah dipahami. */
    var hash=new URLSearchParams((window.location.hash||"").replace(/^#/,""));
    if(hash.get("error")||hash.get("error_description")){
      setStatus("Tautan pemulihan itu sudah kedaluwarsa atau sudah pernah dipakai. Minta tautan baru di bawah ini ya.",true);
      if(popup) popup.gagal("Tautan pemulihan sudah tidak berlaku",
        "Tautan itu sudah kedaluwarsa atau sudah pernah dipakai. Minta tautan baru di halaman ini ya.");
      try{ history.replaceState(null,"",window.location.pathname+window.location.search); }catch(e){}
    }
    emailEl.focus();
  }
})();
