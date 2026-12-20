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
  var statusEl=document.getElementById("loginStatus");
  function setStatus(teks){ if(statusEl) statusEl.textContent=teks; }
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
  if(sudahPunyaAkun||sesiBerlaku){ keDashboard(); return; }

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

  function sibuk(ya){
    ["daftarSubmitBtn","masukSubmitBtn","masukGoogleBtn"].forEach(function(id){
      var b=document.getElementById(id); if(b) b.disabled=ya;
    });
  }
  var emailBenar=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;

  var googleBtn=document.getElementById("masukGoogleBtn");
  if(googleBtn) googleBtn.addEventListener("click",function(){
    if(!layanan) return;
    sibuk(true);
    setStatus(halaman==="daftar"?"Membuka pendaftaran Google…":"Membuka halaman masuk Google…");
    /* Kembali dari Google langsung ke dashboard, bukan ke halaman ini. */
    layanan.masukGoogle(alamatDashboard()).catch(function(err){
      sibuk(false);
      setStatus(err.message+" Sementara itu kamu bisa dibantu lewat WhatsApp admin 0815-2846-9182.");
    });
  });

  var masukForm=document.getElementById("masukForm");
  if(masukForm) masukForm.addEventListener("submit",function(e){
    e.preventDefault();
    var email=document.getElementById("masukEmailUser").value.trim();
    var password=document.getElementById("masukPasswordUser").value;
    if(!emailBenar.test(email)||!password){
      setStatus("Isi email dan kata sandi akunmu dulu ya.");
      return;
    }
    sibuk(true);
    setStatus("Memeriksa akunmu…");
    layanan.masukFormulir(email,password).then(function(){
      setStatus("Berhasil masuk. Dashboard undanganmu sedang dibuka.");
      keDashboard();
    }).catch(function(err){
      sibuk(false);
      setStatus(err.message);
    });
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
      if(!d.nama||!emailBenar.test(d.email)||d.password.length<6){
        setStatus("Lengkapi nama, email yang benar, dan kata sandi minimal 6 karakter ya.");
        return;
      }
      sibuk(true);
      setStatus("Mendaftarkan akunmu…");
      layanan.daftarFormulir(d).then(function(hasil){
        if(hasil&&hasil.access_token){
          setStatus("Pendaftaran berhasil. Dashboard undanganmu sedang dibuka."+
            (d.mitraId?" ID mitra "+d.mitraId+" sudah tercatat di akunmu.":""));
          keDashboard();
          return;
        }
        sibuk(false);
        setStatus("Pendaftaran diterima. Periksa emailmu untuk verifikasi, lalu masuk lewat halaman masuk dengan email dan kata sandi yang sama."+
          (d.mitraId?" ID mitra "+d.mitraId+" sudah tercatat di akunmu.":""));
      }).catch(function(err){
        sibuk(false);
        setStatus(err.message+" Sementara itu kamu bisa daftar lewat WhatsApp admin 0815-2846-9182"+
          (d.mitraId?", sebutkan ID mitra "+d.mitraId+".":"."));
      });
    });
  }
})();
