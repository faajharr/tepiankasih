(function(){
  "use strict";
  /* Halaman masuk dan halaman daftar user terpisah:
     masuk.html khusus yang sudah punya akun, daftar.html khusus
     akun baru. Keduanya berakhir di dashboard yang sama, dan user
     yang sesinya masih berlaku tidak ditahan di halaman ini,
     langsung dibawa ke dashboard. */
  var layanan=window.TepianKasihLayanan;
  var TK=window.TepianKasih;
  var halaman=document.body?document.body.getAttribute("data-page"):"";
  /* Tautan lama masuk.html?lupa=1 diteruskan ke halaman khusus
     lupa kata sandi user. */
  if(halaman==="masuk"&&new URLSearchParams(window.location.search).get("lupa")==="1"){
    window.location.replace("lupa-kata-sandi.html?dari=user"+window.location.hash);
    return;
  }
  var statusEl=document.getElementById("loginStatus");
  var loginBersama=window.TepianKasihLogin;
  function setStatus(teks,galat){
    if(!statusEl) return;
    statusEl.textContent=teks||"";
    statusEl.classList.toggle("galat",!!galat);
    statusEl.setAttribute("role",galat?"alert":"status");
  }
  var popup=window.TepianKasihPopup;
  function salahDi(id,pesan){
    var input=document.getElementById(id);
    if(loginBersama) loginBersama.tandaiSalah(input,true);
    setStatus(pesan,true);
    if(popup) popup.gagal("Periksa isianmu",pesan,
      {onTutup:function(){ if(input) input.focus(); }});
    else if(input) input.focus();
  }
  function aturIngat(){
    var kotak=document.getElementById("masukIngatSaya");
    if(kotak&&layanan&&layanan.aturIngatSesi) layanan.aturIngatSesi(kotak.checked);
  }
  function alamatDashboard(){
    var u=new URL("dashboard.html",window.location.href);
    var mitra=layanan?layanan.mitraIdDariUrl():"";
    if(mitra) u.searchParams.set("mitra",mitra);
    return u.href;
  }
  function keDashboard(){ window.location.replace(alamatDashboard()); }

  /* Sudah masuk sebelumnya, atau baru kembali dari Google dan
     tautan verifikasi email: jangan tampilkan halaman masuk lagi,
     langsung ke dashboard. */
  var sudahPunyaAkun=TK&&TK.currentAccount&&TK.currentAccount();
  var sesiBerlaku=layanan&&layanan.penggunaDariSesi&&layanan.penggunaDariSesi();
  var sedangGantiSandi=layanan&&layanan.sedangGantiSandi&&layanan.sedangGantiSandi();
  if((sudahPunyaAkun||sesiBerlaku)&&!sedangGantiSandi){ keDashboard(); return; }

  /* Template pilihan dari katalog tetap terbawa ke halaman ini,
     baik user daftar akun baru maupun masuk akun lama. */
  (function catatanPilihan(){
    var note=document.getElementById("loginChoiceNote");
    if(!note||!TK) return;
    var pending=null;
    try{ pending=JSON.parse(localStorage.getItem("tepiankasih-template-pilihan-v1")||"null"); }
    catch(e){}
    if(!pending||typeof pending!=="object") return;
    var aksi=halaman==="daftar"?"Selesai daftar":"Selesai masuk";
    if(pending.templateId&&TK.templateById){
      var tpl=TK.templateById(pending.templateId);
      if(tpl&&TK.packages&&TK.packages[tpl.package]){
        note.hidden=false;
        note.textContent="Template pilihanmu dari katalog: "+tpl.name+" (paket "+tpl.package+", "+
          TK.packages[tpl.package].priceText+", masa aktif "+TK.packages[tpl.package].activeMonths+
          " bulan setelah pembayaran lunas). "+aksi+", lengkapi data mempelai, template ini langsung terpasang di dashboardmu.";
        return;
      }
    }
    if(pending.package&&TK.packages&&TK.packages[pending.package]){
      note.hidden=false;
      note.textContent="Kamu melihat template kategori "+pending.package+" ("+
        TK.packages[pending.package].priceText+", masa aktif "+
        TK.packages[pending.package].activeMonths+
        " bulan setelah pembayaran lunas). Paket selalu mengikuti kategori template, jadi "+
        aksi.toLowerCase()+", lengkapi data mempelai, lalu pilih template kategori "+pending.package+".";
    }
  })();

  var teksTombolAsli={};
  function sibuk(ya,teks){
    ["daftarSubmitBtn","masukSubmitBtn","masukGoogleBtn","gantiSandiBtn"].forEach(function(id){
      var b=document.getElementById(id); if(!b) return;
      if(!(id in teksTombolAsli)) teksTombolAsli[id]=b.textContent;
      b.disabled=ya;
      if(ya) b.setAttribute("aria-busy","true"); else b.removeAttribute("aria-busy");
      if(id!=="masukGoogleBtn") b.textContent=ya&&teks?teks:teksTombolAsli[id];
    });
  }
  var emailBenar=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;

  var googleBtn=document.getElementById("masukGoogleBtn");
  if(googleBtn) googleBtn.addEventListener("click",function(){
    if(!layanan) return;
    aturIngat();
    sibuk(true,"Membuka Google…");
    setStatus(halaman==="daftar"?"Membuka pendaftaran Google…":"Membuka halaman masuk Google…");
    /* Kembali dari Google langsung ke dashboard, bukan ke halaman ini. */
    layanan.masukGoogle(alamatDashboard()).catch(function(err){
      sibuk(false);
      var pesanGoogle=err.message+" Sementara itu kamu bisa dibantu lewat WhatsApp admin 0815-2846-9182.";
      setStatus(pesanGoogle,true);
      if(popup) popup.gagal("Google belum bisa dibuka",pesanGoogle);
    });
  });

  /* Lupa kata sandi user punya halaman khusus sendiri. Email yang
     sudah terisi di halaman ini ikut dibawa supaya tidak perlu
     diketik ulang di sana. */
  var lupaBtn=document.getElementById("lupaSandiBtn");
  var gantiForm=document.getElementById("gantiSandiForm");
  if(gantiForm&&sedangGantiSandi){
    gantiForm.hidden=false;
    var masukFormEl=document.getElementById("masukForm");
    if(masukFormEl) masukFormEl.hidden=true;
    if(lupaBtn) lupaBtn.hidden=true;
    setTextAkun("Buat kata sandi baru untuk akunmu.");
    document.getElementById("sandiBaruUser").focus();
  }
  function setTextAkun(teks){
    var judul=document.getElementById("akunTitle");
    if(judul) judul.textContent="Buat kata sandi baru";
    setStatus(teks);
  }
  if(gantiForm) gantiForm.addEventListener("submit",function(e){
    e.preventDefault();
    var sandi=document.getElementById("sandiBaruUser").value;
    var ulang=document.getElementById("sandiBaruUlangUser").value;
    if(sandi.length<6){ salahDi("sandiBaruUser","Kata sandi baru minimal 6 karakter ya."); return; }
    if(sandi!==ulang){ salahDi("sandiBaruUlangUser","Kata sandi baru dan ulangannya belum sama. Periksa lagi ya."); return; }
    sibuk(true,"Menyimpan…");
    setStatus("Menyimpan kata sandi baru…");
    layanan.gantiKataSandi(sandi).then(function(){
      setStatus("Kata sandi baru tersimpan. Dashboard undanganmu sedang dibuka.");
      if(popup) popup.berhasil("Kata sandi baru tersimpan",
        "Kata sandi akunmu sudah diganti. Tekan tombol di bawah untuk membuka dashboard undanganmu.",
        {tombol:"Buka dashboard",onTutup:keDashboard});
      else keDashboard();
    }).catch(function(err){
      sibuk(false);
      var pesanSandi=err.message+" Minta tautan pemulihan baru lewat halaman Lupa kata sandi bila tautannya sudah kedaluwarsa.";
      setStatus(pesanSandi,true);
      if(popup) popup.gagal("Kata sandi belum tersimpan",pesanSandi);
    });
  });

  var masukForm=document.getElementById("masukForm");
  if(masukForm) masukForm.addEventListener("submit",function(e){
    e.preventDefault();
    var email=document.getElementById("masukEmailUser").value.trim();
    var password=document.getElementById("masukPasswordUser").value;
    if(!email){ salahDi("masukEmailUser","Isi email akunmu dulu ya."); return; }
    if(!emailBenar.test(email)){ salahDi("masukEmailUser","Alamat email itu belum benar. Contohnya nama@email.com."); return; }
    if(!password){ salahDi("masukPasswordUser","Isi kata sandi akunmu dulu ya."); return; }
    aturIngat();
    sibuk(true,"Memeriksa…");
    setStatus("Memeriksa akunmu…");
    layanan.masukFormulir(email,password).then(function(){
      setStatus("Berhasil masuk. Dashboard undanganmu sedang dibuka.");
      if(popup) popup.berhasil("Berhasil masuk",
        "Selamat datang kembali. Tekan tombol di bawah untuk membuka dashboard undanganmu.",
        {tombol:"Buka dashboard",onTutup:keDashboard});
      else keDashboard();
    }).catch(function(err){
      sibuk(false);
      var kolom=document.getElementById("masukPasswordUser");
      kolom.value="";
      if(loginBersama) loginBersama.tandaiSalah(kolom,true);
      setStatus(err.message,true);
      var barisUlang=document.getElementById("kirimUlangVerifikasiRow");
      if(barisUlang) barisUlang.hidden=!/belum diverifikasi/i.test(err.message||"");
      if(popup) popup.gagal("Belum bisa masuk",err.message,
        {onTutup:function(){ kolom.focus(); }});
      else kolom.focus();
    });
  });
  var ulangVerifikasiBtn=document.getElementById("kirimUlangVerifikasiBtn");
  if(ulangVerifikasiBtn) ulangVerifikasiBtn.addEventListener("click",function(){
    var email=document.getElementById("masukEmailUser").value.trim();
    if(!emailBenar.test(email)){ salahDi("masukEmailUser","Isi email akunmu dengan benar dulu ya."); return; }
    ulangVerifikasiBtn.disabled=true;
    setStatus("Mengirim ulang email verifikasi ke "+email+"…");
    layanan.kirimUlangVerifikasi(email).then(function(){
      var pesanVerifikasi="Email verifikasi sudah dikirim ulang ke "+email+". Buka tautan di dalamnya, lalu masuk lagi di halaman ini.";
      setStatus(pesanVerifikasi);
      if(popup) popup.berhasil("Email verifikasi sudah dikirim",pesanVerifikasi);
    }).catch(function(err){
      setStatus(err.message,true);
      if(popup) popup.gagal("Email verifikasi belum terkirim",err.message);
    }).then(function(){ ulangVerifikasiBtn.disabled=false; });
  });

  var daftarForm=document.getElementById("daftarForm");
  if(daftarForm){
    var idMitra=layanan?layanan.mitraIdDariUrl():"";
    var kolomMitra=document.getElementById("daftarMitraId");
    if(kolomMitra&&idMitra&&!kolomMitra.value) kolomMitra.value=idMitra;
    if(idMitra){
      var hint=document.getElementById("daftarMitraHint");
      if(hint) hint.textContent="ID mitra "+idMitra+" terisi otomatis dari link mitra. Komisi mitra masuk setelah pembayaranmu lunas.";
    }
    daftarForm.addEventListener("submit",function(e){
      e.preventDefault();
      var d={ nama:document.getElementById("daftarNamaUser").value.trim(),
        email:document.getElementById("daftarEmailUser").value.trim(),
        whatsapp:document.getElementById("daftarWaUser").value.trim(),
        password:document.getElementById("daftarPasswordUser").value,
        mitraId:layanan.bersihMitraId(document.getElementById("daftarMitraId").value) };
      var ulang=document.getElementById("daftarPasswordUlangUser").value;
      if(!d.nama){ salahDi("daftarNamaUser","Isi nama lengkapmu dulu ya."); return; }
      if(!emailBenar.test(d.email)){ salahDi("daftarEmailUser","Alamat email itu belum benar. Contohnya nama@email.com."); return; }
      if(d.whatsapp&&loginBersama&&!loginBersama.waBenar(d.whatsapp)){
        salahDi("daftarWaUser","Nomor WhatsApp itu belum benar. Tulis nomor aktifmu, contohnya 0812-3456-7890, atau kosongkan saja.");
        return;
      }
      if(d.password.length<6){ salahDi("daftarPasswordUser","Kata sandi minimal 6 karakter ya."); return; }
      if(d.password!==ulang){ salahDi("daftarPasswordUlangUser","Kata sandi dan ulangannya belum sama. Periksa lagi ya."); return; }
      if(!document.getElementById("daftarSetujuUser").checked){
        var pesanSetuju="Centang dulu persetujuan dihubungi admin supaya kami bisa membantumu soal akun dan pesanan.";
        setStatus(pesanSetuju,true);
        if(popup) popup.gagal("Persetujuan belum dicentang",pesanSetuju,
          {onTutup:function(){ document.getElementById("daftarSetujuUser").focus(); }});
        else document.getElementById("daftarSetujuUser").focus();
        return;
      }
      sibuk(true,"Mendaftarkan…");
      setStatus("Mendaftarkan akunmu…");
      layanan.daftarFormulir(d).then(function(hasil){
        if(hasil&&hasil.access_token){
          var pesanDaftar="Pendaftaran berhasil. Dashboard undanganmu siap dibuka."+
            (d.mitraId?" ID mitra "+d.mitraId+" sudah tercatat di akunmu.":"");
          setStatus(pesanDaftar);
          if(popup) popup.berhasil("Pendaftaran berhasil",pesanDaftar,
            {tombol:"Buka dashboard",onTutup:keDashboard});
          else keDashboard();
          return;
        }
        sibuk(false);
        var pesanVerifikasiDaftar="Pendaftaran diterima. Periksa email "+d.email+
          " untuk verifikasi, lalu masuk lewat halaman masuk dengan email dan kata sandi yang sama."+
          (d.mitraId?" ID mitra "+d.mitraId+" sudah tercatat di akunmu.":"");
        setStatus(pesanVerifikasiDaftar);
        if(popup) popup.berhasil("Pendaftaran diterima",pesanVerifikasiDaftar);
      }).catch(function(err){
        sibuk(false);
        var pesanDaftarGagal=err.message+" Sementara itu kamu bisa daftar lewat WhatsApp admin 0815-2846-9182"+
          (d.mitraId?", sebutkan ID mitra "+d.mitraId+".":".");
        setStatus(pesanDaftarGagal,true);
        if(popup) popup.gagal("Pendaftaran belum berhasil",pesanDaftarGagal);
      });
    });
  }
})();
