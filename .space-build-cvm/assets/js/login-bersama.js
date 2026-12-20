(function(){
  "use strict";
  /* Kelengkapan yang sama di semua halaman login user, mitra, dan
     admin: lihat kata sandi, peringatan Caps Lock, ingat saya,
     email terbawa ke halaman lupa kata sandi, petunjuk kekuatan
     kata sandi, dan pengingat salah ketik email. */
  var layanan=window.TepianKasihLayanan;
  var emailBenar=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  function waBenar(v){
    var s=String(v||"").trim();
    if(!/^[+]?[\d\s-]+$/.test(s)) return false;
    var digit=s.replace(/\D/g,"");
    return digit.length>=9&&digit.length<=15;
  }
  function tandaiSalah(input,salah){
    if(!input) return;
    if(salah) input.setAttribute("aria-invalid","true");
    else input.removeAttribute("aria-invalid");
  }

  /* Lihat dan sembunyikan kata sandi */
  document.querySelectorAll("[data-lihat-sandi]").forEach(function(btn){
    var input=document.getElementById(btn.getAttribute("data-lihat-sandi"));
    if(!input) return;
    btn.addEventListener("click",function(){
      var lihat=input.type==="password";
      input.type=lihat?"text":"password";
      btn.textContent=lihat?"Sembunyikan":"Lihat";
      btn.setAttribute("aria-pressed",lihat?"true":"false");
      input.focus();
    });
  });

  /* Peringatan Caps Lock saat mengetik kata sandi */
  document.querySelectorAll("[data-caps]").forEach(function(input){
    var pesan=document.getElementById(input.getAttribute("data-caps"));
    if(!pesan) return;
    function cek(e){
      var nyala=e.getModifierState&&e.getModifierState("CapsLock");
      pesan.hidden=!nyala;
    }
    input.addEventListener("keydown",cek);
    input.addEventListener("keyup",cek);
    input.addEventListener("blur",function(){ pesan.hidden=true; });
  });

  /* Ingat saya: dicentang berarti sesi tetap tersimpan di perangkat
     ini, tidak dicentang berarti sesi berakhir saat tab ditutup. */
  document.querySelectorAll("[data-ingat-sesi]").forEach(function(kotak){
    if(layanan&&layanan.ingatSesi) kotak.checked=layanan.ingatSesi();
    kotak.addEventListener("change",function(){
      if(layanan&&layanan.aturIngatSesi) layanan.aturIngatSesi(kotak.checked);
    });
  });

  /* Email yang sudah diketik ikut dibawa ke halaman lupa kata sandi */
  document.querySelectorAll("[data-lupa-dari]").forEach(function(tautan){
    tautan.addEventListener("click",function(){
      var input=document.getElementById(tautan.getAttribute("data-email-dari")||"");
      var email=input?input.value.trim():"";
      if(emailBenar.test(email))
        tautan.href="lupa-kata-sandi.html?dari="+tautan.getAttribute("data-lupa-dari")+
          "&email="+encodeURIComponent(email);
    });
  });

  /* Email terisi otomatis bila datang dari halaman lupa kata sandi */
  var emailDariUrl=(new URLSearchParams(window.location.search).get("email")||"").trim();
  if(emailDariUrl&&emailBenar.test(emailDariUrl)){
    document.querySelectorAll("[data-prefill-email]").forEach(function(input){
      if(!input.value) input.value=emailDariUrl;
    });
  }

  /* Kabar setelah keluar atau sesi berakhir */
  var params=new URLSearchParams(window.location.search);
  var kabar=params.get("keluar")==="1"
    ? "Kamu sudah keluar dengan aman. Masuk lagi bila ingin membuka akunmu."
    : params.get("sesi")==="berakhir"
      ? "Sesi masukmu sudah berakhir. Masuk lagi untuk melanjutkan."
      : "";
  if(kabar){
    document.querySelectorAll("[data-login-notice]").forEach(function(el){
      el.hidden=false;
      el.textContent=kabar;
    });
    if(window.TepianKasihPopup) window.TepianKasihPopup.info(
      params.get("keluar")==="1"?"Sudah keluar":"Sesi sudah berakhir",kabar);
  }

  /* Petunjuk kekuatan kata sandi baru, tidak menghalangi selain
     aturan minimal 6 karakter dari layanan akun. */
  document.querySelectorAll("[data-sandi-kuat]").forEach(function(input){
    var hint=document.getElementById(input.getAttribute("data-sandi-kuat"));
    if(!hint) return;
    input.addEventListener("input",function(){
      var v=input.value;
      if(!v){ hint.textContent="Minimal 6 karakter. Campuran huruf dan angka lebih aman."; return; }
      var skor=(v.length>=6?1:0)+(v.length>=10?1:0)+(/[0-9]/.test(v)?1:0)+
        (/[a-z]/.test(v)&&/[A-Z]/.test(v)?1:0)+(/[^A-Za-z0-9]/.test(v)?1:0);
      hint.textContent=v.length<6
        ? "Kata sandi masih kurang dari 6 karakter."
        : skor>=4 ? "Kata sandi ini kuat. Bagus."
        : skor>=3 ? "Kata sandi ini cukup. Tambah angka atau huruf besar supaya lebih kuat."
        : "Kata sandi ini masih lemah. Tambah panjangnya dan campur huruf dengan angka.";
    });
  });

  /* Pengingat salah ketik alamat email yang sering terjadi */
  var domainUmum=["gmail.com","yahoo.com","hotmail.com","outlook.com","icloud.com"];
  document.querySelectorAll("[data-cek-email]").forEach(function(input){
    var hint=document.getElementById(input.getAttribute("data-cek-email"));
    if(!hint) return;
    input.addEventListener("blur",function(){
      var email=input.value.trim().toLowerCase();
      var bagian=email.split("@");
      hint.hidden=true;
      if(bagian.length!==2||!bagian[1]) return;
      var domain=bagian[1].replace(/\.(con|co|cm|vom|comm)$/,".com");
      if(domain!==bagian[1]&&domainUmum.indexOf(domain)>-1){
        hint.hidden=false;
        hint.textContent="Maksudmu "+bagian[0]+"@"+domain+"? Periksa lagi alamat emailnya ya.";
      }
    });
    input.addEventListener("input",function(){ hint.hidden=true; tandaiSalah(input,false); });
  });

  /* Fokus awal hanya di perangkat dengan tetikus, supaya papan
     ketik HP tidak langsung terbuka menutupi halaman. */
  if(window.matchMedia&&window.matchMedia("(pointer:fine)").matches){
    var awal=document.querySelector("[data-fokus-awal]");
    if(awal&&!awal.hidden&&awal.offsetParent!==null) awal.focus();
  }

  window.TepianKasihLogin={
    emailBenar:emailBenar,
    waBenar:waBenar,
    tandaiSalah:tandaiSalah
  };
})();
