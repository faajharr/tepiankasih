(function(){
  "use strict";
  var TK=window.TepianKasih;
  if(!TK) return;
  var layanan=window.TepianKasihLayanan;
  var sudahMasukAdmin=false,sedangPeriksaAdmin=null;
  function setAdminLoggedIn(on){
    sudahMasukAdmin=!!on;
    var gate=document.getElementById("adminLoginGate");
    var content=document.getElementById("adminContent");
    if(gate) gate.hidden=!!on;
    if(content) content.hidden=!on;
    document.title=on?"Admin TepianKasih":"Login Admin TepianKasih";
    if(on) document.dispatchEvent(new CustomEvent("tepiankasih:admin-masuk"));
  }
  var form=document.getElementById("adminLoginForm");
  if(!form) return;
  var emailInput=document.getElementById("adminEmail");
  var input=document.getElementById("adminPassword");
  var error=document.getElementById("adminLoginError");
  var btn=document.getElementById("adminLoginBtn");
  var toggle=document.getElementById("adminPasswordToggle");
  var card=document.getElementById("adminGateCard");
  setAdminLoggedIn(false);
  var loginBersama=window.TepianKasihLogin;
  var popup=window.TepianKasihPopup;
  function gagalAdmin(pesan,input){
    error.textContent=pesan;
    if(popup) popup.gagal("Belum bisa masuk admin",pesan,
      {onTutup:function(){ if(input) input.focus(); }});
    else if(input) input.focus();
  }
  function aturIngatAdmin(){
    var kotak=document.getElementById("adminIngatSaya");
    if(kotak&&layanan&&layanan.aturIngatSesi) layanan.aturIngatSesi(kotak.checked);
  }
  /* Panel hanya terbuka untuk akun yang perannya admin di database.
     Pemeriksaannya tidak boleh menggagalkan login yang sudah berhasil
     hanya karena satu pembacaan ke server tersendat: user diambil
     dari hasil login atau isi token sesi bila pembacaan user gagal,
     dan profil dibaca ulang beberapa kali sebelum menyerah. Profil
     akun yang baru pertama kali masuk Google juga bisa terlambat
     terbentuk sesaat, jadi profil kosong ikut dicoba lagi. */
  function tungguAdmin(ms){
    return new Promise(function(selesai){ window.setTimeout(selesai,ms); });
  }
  function cobaProfilAdmin(userId,sisaCoba){
    return layanan.profilSaya(userId).then(function(profil){
      if(profil||sisaCoba<=0) return profil;
      return tungguAdmin(700).then(function(){
        return cobaProfilAdmin(userId,sisaCoba-1);
      });
    }).catch(function(err){
      if(sisaCoba<=0) throw err;
      return tungguAdmin(700).then(function(){
        return cobaProfilAdmin(userId,sisaCoba-1);
      });
    });
  }
  function periksaAdmin(userDariLogin){
    if(sudahMasukAdmin) return Promise.resolve(true);
    if(sedangPeriksaAdmin) return sedangPeriksaAdmin;
    var awal=userDariLogin&&userDariLogin.id
      ?Promise.resolve(userDariLogin)
      :layanan.userSaatIni().catch(function(){ return null; });
    var janji=awal.then(function(user){
      if(!user&&layanan.penggunaDariSesi) user=layanan.penggunaDariSesi();
      if(!user) throw new Error("Sesi masuk belum terbaca. Coba masuk lagi ya.");
      return cobaProfilAdmin(user.id,2).then(function(profil){
        if(!profil||profil.role!=="admin")
          throw new Error("Akun ini bukan akun admin TepianKasih.");
        error.textContent="";
        error.classList.remove("info");
        setAdminLoggedIn(true);
        try{ TK.notifyChanged(); }catch(e){}
        window.scrollTo({top:0,behavior:"auto"});
        var h=document.getElementById("adminJudul");
        if(h) h.focus({preventScroll:true});
        return true;
      });
    });
    sedangPeriksaAdmin=janji.then(function(hasil){
      sedangPeriksaAdmin=null;
      return hasil;
    },function(err){
      sedangPeriksaAdmin=null;
      throw err;
    });
    return sedangPeriksaAdmin;
  }
  form.addEventListener("submit",function(e){
    e.preventDefault();
    var email=emailInput.value.trim(),value=input.value;
    if(!email){
      if(loginBersama) loginBersama.tandaiSalah(emailInput,true);
      gagalAdmin("Isi email admin dulu ya.",emailInput); return;
    }
    if(loginBersama&&!loginBersama.emailBenar.test(email)){
      loginBersama.tandaiSalah(emailInput,true);
      gagalAdmin("Alamat email itu belum benar. Contohnya nama@email.com.",emailInput);
      return;
    }
    if(!value){
      if(loginBersama) loginBersama.tandaiSalah(input,true);
      gagalAdmin("Isi kata sandi admin dulu ya.",input); return;
    }
    aturIngatAdmin();
    btn.disabled=true; btn.setAttribute("aria-busy","true"); btn.textContent="Memeriksa…";
    var gb=document.getElementById("adminGoogleBtn"); if(gb) gb.disabled=true;
    layanan.masukFormulir(email,value).then(function(hasil){
      return periksaAdmin(hasil&&hasil.user?hasil.user:null);
    }).then(function(){
      input.value="";
      if(popup) popup.berhasil("Berhasil masuk admin",
        "Panel admin TepianKasih sudah dibuka. Pantauan user, pesanan, pembayaran, dan mitra siap diperiksa.",
        {tombol:"Lihat panel admin"});
    }).catch(function(err){
      input.value="";
      gagalAdmin(err.message,input);
      if(card&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
        card.classList.remove("goyang"); void card.offsetWidth; card.classList.add("goyang");
      }
    }).then(function(){
      btn.disabled=false; btn.removeAttribute("aria-busy"); btn.textContent="Masuk panel admin";
      var gb2=document.getElementById("adminGoogleBtn"); if(gb2) gb2.disabled=false;
    });
  });
  var googleBtn=document.getElementById("adminGoogleBtn");
  if(googleBtn) googleBtn.addEventListener("click",function(){
    aturIngatAdmin();
    googleBtn.disabled=true; btn.disabled=true;
    error.classList.add("info");
    error.textContent="Membuka halaman masuk Google…";
    /* Kembali dari Google langsung ke halaman admin ini dengan alamat
       bersih tanpa sisa isian di belakangnya, supaya pengarahannya
       tidak jatuh ke halaman masuk. */
    layanan.masukGoogle(window.location.origin+window.location.pathname)
    .catch(function(err){
      googleBtn.disabled=false; btn.disabled=false;
      error.classList.remove("info");
      gagalAdmin(err.message,emailInput);
    });
  });
  var logoutBtn=document.getElementById("adminLogoutBtn");
  if(logoutBtn) logoutBtn.addEventListener("click",function(){
    layanan.keluar().catch(function(){});
    setAdminLoggedIn(false);
    error.classList.add("info");
    error.textContent="Kamu sudah keluar dengan aman. Masuk lagi bila ingin membuka panel admin.";
    if(popup) popup.info("Sudah keluar admin",
      "Kamu sudah keluar dengan aman. Masuk lagi bila ingin membuka panel admin.");
    window.scrollTo({top:0,behavior:"auto"});
    var t=document.getElementById("adminLoginTitle");
    if(t) t.focus({preventScroll:true});
  });
  /* Kembali dari Google yang gagal membawa keterangan galat di alamat.
     Tampilkan pesannya, lalu bersihkan alamatnya. */
  var galatGoogle=new URLSearchParams(
    String(window.location.hash||"").replace(/^#/,""));
  if(galatGoogle.get("error")||galatGoogle.get("error_description")){
    try{
      history.replaceState(null,"",
        window.location.pathname+window.location.search);
    }catch(e){}
    gagalAdmin("Masuk dengan Google belum berhasil. Coba lagi, atau masuk "+
      "dengan email dan kata sandi admin.",emailInput);
  }
  /* Sesi admin yang masih berlaku langsung membuka panel, termasuk
     saat halaman ditampilkan lagi dari tombol kembali peramban. */
  function periksaSesiAdmin(){
    if(sudahMasukAdmin) return;
    if(layanan.supabaseSiap()&&layanan.sesiTersimpan())
      periksaAdmin().catch(function(){});
  }
  periksaSesiAdmin();
  window.addEventListener("pageshow",periksaSesiAdmin);
})();

(function(){
  "use strict";

  /* Panel admin: membaca dan mengubah data yang sama dengan
     form pesanan dan dashboard user. Tidak ada data dobel. */
  var TK=window.TepianKasih;
  if(!TK) return;
  var esc=TK.esc,shortName=TK.shortName,formatDate=TK.formatDate,formatTime=TK.formatTime;
  var STATUS_LABEL=TK.statusLabel;
  var RSVP_LABEL={ya:"Hadir",ragu:"Masih ragu",tidak:"Tidak hadir"};

  if(window.TepianKasihPopup) window.TepianKasihPopup.pantauStatus([
    "pantauStatus","adminStatus","helpAdminStatus","adminMitraStatus","guestStatus"]);
  var pantauList=document.getElementById("pantauList");
  var pantauStats=document.getElementById("pantauStats");
  var pantauStatus=document.getElementById("pantauStatus");
  var searchEl=document.getElementById("pantauCari");
  var activeFilter="semua";
  var lastTautan=null; /* tautan terakhir yang dibuat, supaya tidak hilang saat daftar digambar ulang */

  function state(){ return TK.getState(); }
  function accountRows(){
    return Object.keys(TK.accounts).map(function(id){
      var account=TK.accounts[id],draft=state().accounts[id];
      return {kind:"account",id:id,account:account,draft:draft,inv:draft,
        template:TK.templateById(draft.templateId),status:TK.statusKey(draft),
        loggedIn:state().session===id,
        names:TK.fullNames(draft)};
    });
  }
  function allInvitations(){
    var rows=accountRows().map(function(r){
      return {kind:"account",id:r.id,label:r.names+" (dashboard "+r.account.name+")",
        draft:r.draft,inv:r.draft,package:r.draft.package,status:r.status};
    });
    state().orders.forEach(function(o){
      rows.push({kind:"order",id:o.id,
        label:(o.wanita||"Mempelai wanita")+" & "+(o.pria||"Mempelai pria")+
          (o.source==="form"?" (dari form pesanan)":" (pesanan manual)"),
        draft:TK.orderDraftLike(o),inv:o,package:o.package,status:TK.statusKey(o),order:o});
    });
    return rows;
  }

  /* Format email pembayaran berhasil, sama dengan
     assets/email-pembayaran-berhasil.html dan .txt. Tombolnya membuka
     aplikasi email admin dengan alamat tujuan, judul, dan isi yang
     sudah terisi data pembayaran sebenarnya, tinggal dikirim. */
  function tautanEmailPembayaranBerhasil(emailTujuan,namaPemesan,draft,slug){
    if(!emailTujuan||String(emailTujuan).indexOf("@")<0) return "";
    var active=TK.activeInfo(draft);
    var tpl=TK.templateById(draft.templateId);
    var linkUndangan=TK.guestUrl(slug||"",draft,{name:"",slug:"",plain:true});
    var linkDashboard=window.location.href.split("#")[0]
      .replace(/admin\.html.*$/,"dashboard.html");
    var catatanPerak=draft.package!=="Perunggu"
      ?" Paket Perak dan Emas juga bisa membuat Link Khusus dengan nama tiap tamu di sampul, dibuat dari dashboard."
      :"";
    var isi=[
      "Halo "+(namaPemesan||"kak")+",",
      "",
      "Terima kasih. Pembayaran undangan "+TK.fullNames(draft)+" sudah kami terima dan ditandai lunas. Hitung mundur masa aktifnya sudah mulai berjalan, dan link undangannya sudah terbit, siap dibagikan ke tamu.",
      "",
      "Rincian pembayaran",
      "Mempelai           : "+TK.fullNames(draft),
      "Paket              : "+draft.package,
      "Template           : "+tpl.name,
      "Nominal dibayar    : "+TK.packages[draft.package].priceText,
      "Metode pembayaran  : "+(draft.paymentMethod||"Transfer bank"),
      "Tanggal pembayaran : "+active.startText,
      "Status             : Lunas",
      "Masa aktif         : "+active.months+" bulan, "+active.startText+" sampai "+active.endText,
      "",
      "Link undanganmu:",
      linkUndangan,
      "",
      "Setelah ini, tinggal tiga langkah:",
      "1. Periksa lagi isi undangan dari dashboard ("+linkDashboard+"), nama, tanggal, tempat acara, dan foto.",
      "2. Bagikan link undangan di atas ke tamu lewat WhatsApp atau media sosial."+catatanPerak,
      "3. Pantau Kabar Kehadiran dan ucapan yang masuk dari dashboard, semuanya terkumpul rapi di sana.",
      "",
      "Ada yang perlu diubah atau ditanyakan? Balas email ini, atau hubungi admin lewat WhatsApp di 0815-2846-9182. Kami bantu sampai undanganmu siap dibagikan.",
      "",
      "Semoga lancar sampai hari bahagia, dan kasihnya sampai ke setiap tamu.",
      "",
      "Salam hangat,",
      "Tim TepianKasih",
      "",
      "TepianKasih, Undangan Digital Melayu",
      "Kasih yang sampai ke setiap tamu.",
      "",
      "Email ini dikirim karena pembayaran undanganmu sudah berhasil. Simpan email ini sebagai bukti pembayaran. Bila kamu tidak merasa melakukan pembayaran ini, hubungi admin lewat WhatsApp 0815-2846-9182."
    ].join("\n");
    return "mailto:"+encodeURIComponent(emailTujuan)+
      "?subject="+encodeURIComponent("Pembayaran berhasil, undanganmu sudah aktif")+
      "&body="+encodeURIComponent(isi);
  }

  /* Status pembayaran, terbit, dan masa aktif akun asli dicatat ke
     database, supaya dashboard user, undangan tamu, dan komisi mitra
     ikut berubah. Baris pembayaran dibuat bila belum ada, karena
     komisi mitra terbentuk dari baris pembayaran yang lunas. */
  function sinkronPembayaranKeDatabase(kind,id){
    var layanan=window.TepianKasihLayanan;
    if(kind!=="account"||!layanan||!layanan.supabaseSiap()) return;
    var draft=state().accounts[id],account=TK.accounts[id];
    if(!draft||!account) return;
    var lunas=draft.payment==="dibayar";
    layanan.ubahBaris("undangan","slug=eq."+encodeURIComponent(account.slug),{
      payment:draft.payment,published:!!draft.published,
      active_started_at:draft.activeStartedAt||null,
      active_ends_at:draft.activeEndsAt||null
    }).catch(function(){});
    layanan.ambilBaris("pembayaran",
      "user_id=eq."+encodeURIComponent(id)+"&select=*&order=created_at.desc")
    .then(function(rows){
      rows=rows||[];
      var target=rows.filter(function(r){ return r.status!=="lunas"; })[0]||rows[0];
      if(target){
        return layanan.ubahBaris("pembayaran","id=eq."+encodeURIComponent(target.id),{
          status:lunas?"lunas":"menunggu",
          paket:draft.package,
          jumlah:TK.packages[draft.package].price,
          mitra_id:draft.mitraId||target.mitra_id||null,
          paid_at:lunas?new Date().toISOString():null
        });
      }
      if(!lunas) return null;
      return layanan.undanganSaya(id).then(function(row){
        return layanan.simpanBaris("pembayaran",layanan.barisPembayaran(
          draft,row?row.id:null,id,TK.packages[draft.package].price,
          draft.paymentMethod));
      });
    }).catch(function(){});
  }
  function sinkronUndanganKeDatabase(kind,id){
    var layanan=window.TepianKasihLayanan;
    if(kind!=="account"||!layanan||!layanan.supabaseSiap()) return;
    var draft=state().accounts[id],account=TK.accounts[id];
    if(!draft||!account) return;
    layanan.ubahBaris("undangan","slug=eq."+encodeURIComponent(account.slug),{
      payment:draft.payment,published:!!draft.published,
      active_started_at:draft.activeStartedAt||null,
      active_ends_at:draft.activeEndsAt||null
    }).catch(function(){});
  }
  /* Semua data panel dibaca dari database: user terdaftar, undangan,
     pembayaran, pesanan form, kabar, tamu, bantuan, dan tindakan
     tamu, dari perangkat mana pun user mendaftar. */
  function muatDataServer(){
    var layanan=window.TepianKasihLayanan;
    if(!layanan||!layanan.supabaseSiap()) return Promise.resolve(false);
    pantauStatus.textContent="Memuat data user dan undangan…";
    function ambil(tabel,query){
      return layanan.ambilBaris(tabel,query).catch(function(){ return []; });
    }
    return Promise.all([
      ambil("profiles","select=*&order=created_at.desc"),
      ambil("undangan","select=*&order=created_at.desc"),
      ambil("pembayaran","select=*&order=created_at.asc"),
      ambil("pesanan","select=*&order=created_at.desc"),
      ambil("pesan_bantuan","select=*&order=created_at.desc"),
      ambil("kabar_kehadiran","select=*&order=created_at.desc"),
      ambil("tamu","select=*&order=created_at.asc"),
      ambil("tindakan_tamu","select=*&order=created_at.asc")
    ]).then(function(hasil){
      var profiles=hasil[0]||[],undangan=hasil[1]||[],pembayaran=hasil[2]||[],
        pesanan=hasil[3]||[],bantuan=hasil[4]||[],kabar=hasil[5]||[],
        tamu=hasil[6]||[],tindakan=hasil[7]||[];
      function saring(list,kunci,nilai){
        return list.filter(function(x){ return x[kunci]===nilai; });
      }
      undangan.forEach(function(row){
        if(!row.user_id) return;
        var profil=profiles.filter(function(x){ return x.id===row.user_id; })[0]||{};
        var draft=TK.draftDariBaris(row,{
          tamu:saring(tamu,"undangan_id",row.id),
          kabar:saring(kabar,"undangan_id",row.id),
          bantuan:saring(bantuan,"user_id",row.user_id),
          pembayaran:saring(pembayaran,"user_id",row.user_id),
          tindakan:saring(tindakan,"undangan_id",row.id)
        });
        TK.pasangAkunServer({id:row.user_id,
          name:profil.full_name||"",email:profil.email||"",slug:row.slug,
          whatsapp:profil.whatsapp||"",
          createdAt:profil.created_at||""},draft);
      });
      /* user terdaftar yang belum punya undangan tetap tampil */
      profiles.forEach(function(profil){
        if(profil.role==="admin"||TK.accounts[profil.id]) return;
        TK.pasangAkunServer({id:profil.id,name:profil.full_name||"",
          email:profil.email||"",whatsapp:profil.whatsapp||"",
          createdAt:profil.created_at||""},null);
      });
      var petaUser={};
      profiles.forEach(function(profil){
        if(profil.role==="admin") return;
        petaUser[profil.id]={profil:profil,undangan:[]};
      });
      undangan.forEach(function(row){
        if(row.user_id&&petaUser[row.user_id])
          petaUser[row.user_id].undangan.push(row);
      });
      serverUsers=petaUser;
      TK.pasangPesananServer(pesanan);
      renderAll(true);
      pantauStatus.textContent="Data terbaru sudah dimuat \u2713";
      return true;
    }).catch(function(err){
      pantauStatus.textContent="Data belum bisa dimuat. Periksa koneksi, lalu tekan Perbarui pantauan.";
      return false;
    });
  }
  function countStatus(rows,key){
    return rows.filter(function(r){ return r.status===key; }).length;
  }
  /* aktif = terbit dan masa aktif berjalan, termasuk pesanan lama berstatus Selesai */
  function countAktif(rows){
    return rows.filter(function(r){
      return r.status==="aktif"||
        (r.status==="selesai"&&r.inv.published&&!TK.isActiveExpired(r.inv));
    }).length;
  }

  /* ---------- ringkasan pendapatan & angka admin ---------- */
  function renderRevenue(){
    var invs=allInvitations();
    /* pesanan manual lama tidak dihitung sebagai pendapatan */
    var hitung=invs.filter(function(r){
      return !(r.kind==="order"&&r.order&&r.order.source==="manual");
    });
    var paid=hitung.filter(function(r){ return r.inv.payment==="dibayar"; });
    var expired=paid.filter(function(r){ return TK.isActiveExpired(r.inv); });
    /* belum masuk mencakup masih disusun dan menunggu pembayaran,
       sama dengan kartu Belum lunas di ringkasan bawah */
    var waiting=hitung.filter(function(r){ return r.inv.payment!=="dibayar"; });
    var masihDisusun=waiting.filter(function(r){ return r.inv.payment==="belum"; }).length;
    var menungguBayar=waiting.length-masihDisusun;
    /* uang yang sudah masuk, termasuk pembayaran paket lama dari user
       yang sedang menunggu selisih naik paket */
    var revenue=hitung.reduce(function(sum,r){ return sum+TK.paidAmountOf(r.inv); },0);
    var potential=waiting.reduce(function(sum,r){ return sum+TK.waitingAmountOf(r.inv); },0);
    var kartuPaket=Object.keys(TK.packages).map(function(name){
      var masuk=hitung.filter(function(r){
        /* lunas dihitung di paket sekarang; yang menunggu selisih naik
           paket dihitung di paket lama yang uangnya sudah masuk, supaya
           rincian per paket selalu sama dengan total pendapatan */
        var atribusi=r.inv.payment==="dibayar"?r.package:
          (TK.packages[r.inv.paidPackage]?r.inv.paidPackage:
            (TK.paidAmountOf(r.inv)>0?r.package:""));
        return atribusi===name;
      }).reduce(function(sum,r){ return sum+TK.paidAmountOf(r.inv); },0);
      var n=paid.filter(function(r){ return r.package===name; }).length;
      var w=waiting.filter(function(r){ return r.package===name&&TK.waitingAmountOf(r.inv)>0; });
      var wTotal=w.reduce(function(sum,r){ return sum+TK.waitingAmountOf(r.inv); },0);
      return '<div class="revenue-card"><b>'+esc(TK.rupiah(masuk))+'</b><span>'+
        esc(name)+' masuk · harga '+esc(TK.packages[name].priceText)+' · '+n+' undangan lunas di paket ini'+
        (w.length?' · belum masuk '+esc(TK.rupiah(wTotal))+' dari '+w.length+' undangan':'')+
        '</span></div>';
    }).join("");
    document.getElementById("adminRevenue").innerHTML=
      '<div class="revenue-card"><b>'+esc(TK.rupiah(revenue))+'</b><span>Total pendapatan masuk dari pembayaran user , termasuk pembayaran lama yang sudah lunas sebelum ganti template kategori lebih tinggi</span></div>'+kartuPaket+
      '<div class="revenue-card"><b>'+esc(TK.rupiah(potential))+'</b><span>Belum masuk: '+waiting.length+
      ' undangan belum lunas ('+masihDisusun+' masih disusun, '+menungguBayar+
      ' menunggu pembayaran). Yang naik kategori template hanya ditunggu selisihnya, bukan harga penuh paket baru.</span></div>'+
      '<div class="revenue-card"><b>'+paid.length+' undangan lunas</b><span>'+expired.length+
      ' di antaranya masa aktifnya habis. Cakupan angka: dashboard user dan form pesanan , satu data yang sama. </span></div>';

    var totalRsvp=hitung.reduce(function(sum,r){ return sum+r.draft.rsvp.length; },0);
    var totalOpens=hitung.reduce(function(sum,r){
      return sum+r.draft.links.reduce(function(s,l){ return s+l.opens; },0);
    },0);
    document.getElementById("statTotal").textContent=hitung.length;
    document.getElementById("statAktif").textContent=countAktif(hitung);
    document.getElementById("statDraft").textContent=waiting.length;
    document.getElementById("statRsvp").textContent=totalRsvp;
    document.getElementById("statOpens").textContent=totalOpens;
  }

  /* ---------- pantauan user ---------- */
  function renderPantauStats(rows){
    var totalLinks=rows.reduce(function(s,r){ return s+r.draft.links.length; },0);
    var totalRsvp=rows.reduce(function(s,r){ return s+r.draft.rsvp.length; },0);
    var totalUcapan=rows.reduce(function(s,r){
      return s+r.draft.rsvp.filter(function(x){ return x.message&&!x.hidden; }).length;
    },0);
    var totalOpens=rows.reduce(function(s,r){
      return s+r.draft.links.reduce(function(a,l){ return a+l.opens; },0);
    },0);
    var stats=[
      [rows.length,"User terdaftar"],
      [rows.filter(function(r){ return r.draft.gallery.length; }).length,"Undangan sudah ada foto galeri"],
      [countStatus(rows,"draft"),"Masih draft"],
      [countStatus(rows,"menunggu"),"Menunggu pembayaran"],
      [countStatus(rows,"aktif")+countStatus(rows,"selesai")+countStatus(rows,"sembunyi")+countStatus(rows,"habis"),"Sudah dibayar"],
      [countAktif(rows),"Aktif, sudah terbit"],
      [countStatus(rows,"habis"),"Masa aktif habis, undangan tamu tertutup"],
      [totalLinks,"Link Khusus dibuat · dibuka "+totalOpens+" kali "],
      [totalRsvp,"Kabar Kehadiran masuk · "+totalUcapan+" ucapan tampil"]
    ];
    pantauStats.innerHTML=stats.map(function(st){
      return '<div class="pantau-stat"><b>'+esc(st[0])+'</b><span>'+esc(st[1])+'</span></div>';
    }).join("");
    document.querySelectorAll("[data-pantau-count]").forEach(function(el){
      var key=el.getAttribute("data-pantau-count");
      var n=key==="semua"?rows.length:
        key==="dibayar"?countStatus(rows,"aktif")+countStatus(rows,"selesai")+countStatus(rows,"sembunyi")+countStatus(rows,"habis"):
        countStatus(rows,key);
      el.textContent="("+n+")";
    });
  }
  function matches(row){
    if(activeFilter==="dibayar"){
      if(row.status!=="aktif"&&row.status!=="selesai"&&row.status!=="sembunyi"&&row.status!=="habis") return false;
    }else if(activeFilter!=="semua"&&row.status!==activeFilter) return false;
    var q=searchEl.value.trim().toLowerCase();
    if(!q) return true;
    var c=row.draft.content;
    var active=TK.activeInfo(row.draft);
    var hay=[row.account.name,row.account.email,c.bride,c.groom,row.template.name,
      row.draft.package,c.akadVenue,c.akadCity,c.resepsiVenue,c.resepsiCity,
      STATUS_LABEL[row.status],"masa aktif",active.summary,active.startText,active.endText,
      row.draft.links.map(function(l){ return l.name; }).join(" ")].join(" ").toLowerCase();
    return q.split(/\s+/).every(function(w){ return hay.indexOf(w)>=0; });
  }
  function rsvpItemHTML(r,invKind,invId){
    return '<div class="rsvp-item'+(r.hidden?" tersembunyi":"")+'"><b>'+esc(r.name)+'</b>'+
      '<span class="hadir-tag hadir-'+esc(r.status)+'">'+esc(RSVP_LABEL[r.status]||r.status)+'</span>'+
      (r.hidden&&r.message?'<span class="hadir-tag tag-sembunyi">Ucapan disembunyikan</span>':'')+
      '<p class="sub" style="margin:4px 0">'+(r.status==="ya"?(r.partySize||1)+" orang · ":"")+
      (r.createdAt?"Masuk "+esc(TK.formatDateTime(r.createdAt)):"Waktu masuk belum tercatat")+'</p>'+
      (r.message?'<p>“'+esc(r.message)+'”</p>':'')+
      '<div class="rsvp-aksi">'+
      (r.message?'<button class="mini-btn kecil" type="button" data-moderasi="sembunyi" data-kind="'+invKind+'" data-inv="'+esc(invId)+'" data-rsvp="'+esc(r.id)+'">'+(r.hidden?"Tampilkan ucapan":"Sembunyikan ucapan")+'</button>'+
                 '<button class="mini-btn kecil bahaya" type="button" data-moderasi="hapus-ucapan" data-kind="'+invKind+'" data-inv="'+esc(invId)+'" data-rsvp="'+esc(r.id)+'">Hapus ucapan</button>':'')+
      '<button class="mini-btn kecil bahaya" type="button" data-moderasi="hapus" data-kind="'+invKind+'" data-inv="'+esc(invId)+'" data-rsvp="'+esc(r.id)+'">Hapus Kabar Kehadiran</button>'+
      '</div></div>';
  }
  function findInv(kind,id){
    if(kind==="account") return state().accounts[id];
    return state().orders.filter(function(o){ return o.id===id; })[0];
  }
  function bindModeration(root){
    root.querySelectorAll("[data-moderasi]").forEach(function(btn){
      btn.addEventListener("click",function(){
        var inv=findInv(btn.getAttribute("data-kind"),btn.getAttribute("data-inv"));
        if(!inv) return;
        var r=inv.rsvp.filter(function(x){ return x.id===btn.getAttribute("data-rsvp"); })[0];
        if(!r) return;
        var aksi=btn.getAttribute("data-moderasi");
        if(aksi==="hapus"||aksi==="hapus-ucapan"){
          if(btn.getAttribute("data-confirm-hapus")!=="1"){
            var asli=btn.textContent;
            btn.setAttribute("data-confirm-hapus","1");
            btn.textContent="Yakin hapus? Klik lagi";
            window.setTimeout(function(){
              if(document.body.contains(btn)&&btn.getAttribute("data-confirm-hapus")==="1"){
                btn.removeAttribute("data-confirm-hapus"); btn.textContent=asli;
              }
            },5000);
            return;
          }
        }
        if(aksi==="sembunyi") r.hidden=!r.hidden;
        if(aksi==="hapus-ucapan"){ r.message=""; r.hidden=false; }
        if(aksi==="hapus") inv.rsvp=inv.rsvp.filter(function(x){ return x.id!==r.id; });
        var layananMod=window.TepianKasihLayanan;
        if(layananMod&&layananMod.supabaseSiap()&&/^[0-9a-f-]{36}$/i.test(r.id)){
          var janjiMod=aksi==="hapus"
            ?layananMod.hapusBaris("kabar_kehadiran","id=eq."+encodeURIComponent(r.id))
            :layananMod.ubahBaris("kabar_kehadiran","id=eq."+encodeURIComponent(r.id),
              aksi==="hapus-ucapan"?{pesan:"",hidden:false}:{hidden:r.hidden});
          janjiMod.catch(function(){
            pantauStatus.textContent="Moderasi belum tersimpan. Periksa koneksi, lalu muat ulang pantauan.";
          });
        }
        TK.save(); renderAll(true);
        pantauStatus.textContent=(aksi==="hapus"?"Kabar Kehadiran "+r.name+" sudah dihapus ✓":
          aksi==="hapus-ucapan"?"Ucapan "+r.name+" sudah dihapus ✓":
          "Moderasi ucapan "+r.name+" tersimpan ✓")+" Dashboard user langsung membaca perubahan yang sama.";
      });
    });
  }
  function pantauItemHTML(row){
    var draft=row.draft,c=draft.content;
    var location=TK.locationSummary(draft);
    var limits=TK.packages[draft.package];
    var linkNames=draft.links.slice(0,3).map(function(l){ return l.name; }).join(", ");
    if(draft.links.length>3) linkNames+=", dan "+(draft.links.length-3)+" lainnya";
    var opens=draft.links.reduce(function(s,l){ return s+l.opens; },0);
    var counts={ya:0,ragu:0,tidak:0};
    draft.rsvp.forEach(function(r){ if(counts[r.status]!==undefined) counts[r.status]++; });
    var ucapan=draft.rsvp.filter(function(r){ return r.message&&!r.hidden; });
    var active=TK.activeInfo(draft);
    var actions='<button class="mini-btn solid" type="button" data-pantau-preview="'+esc(row.id)+'">Lihat pratinjau undangan</button>';
    if(draft.payment!=="dibayar")
      actions+='<button class="mini-btn" type="button" data-pantau-bayar="dibayar" data-pantau-id="'+esc(row.id)+'">Tandai lunas, mulai masa aktif &amp; terbitkan</button>';
    if(draft.payment==="dibayar"){
      if(!active.expired)
        actions+='<button class="mini-btn" type="button" data-pantau-terbit="'+(draft.published?"sembunyi":"terbit")+'" data-pantau-id="'+esc(row.id)+'">'+
          (draft.published?"Sembunyikan undangan":"Terbitkan undangan")+'</button>';
      actions+='<button class="mini-btn" type="button" data-pantau-perpanjang="'+esc(row.id)+'">Perpanjang masa aktif (+'+active.months+' bulan)</button>';
      var emailLunas=tautanEmailPembayaranBerhasil(row.account.email,row.account.name,draft,row.account.slug);
      if(emailLunas)
        actions+='<a class="mini-btn" href="'+esc(emailLunas)+'">Kirim email pembayaran berhasil</a>';
      actions+='<button class="mini-btn" type="button" data-pantau-bayar="menunggu" data-pantau-id="'+esc(row.id)+'">Ubah ke menunggu pembayaran</button>';
    }
    return '<article class="pantau-item">'+
      '<div><div class="pantau-user"><span class="pantau-avatar" aria-hidden="true">'+esc(row.account.initial)+'</span>'+
      '<span><h4>'+esc(row.account.name)+'</h4><small>'+esc(row.account.email)+'</small></span></div>'+
      '<div class="pantau-badges">'+
      '<span class="pantau-chip pantau-login">'+
        (row.account.createdAt?"Terdaftar "+esc(TK.formatDate(String(row.account.createdAt).slice(0,10),false)):"User terdaftar")+'</span>'+
      '<span class="pantau-chip pantau-st-'+esc(row.status==="sembunyi"?"sembunyi":row.status)+'">'+esc(STATUS_LABEL[row.status])+'</span>'+
      '</div></div>'+
      '<div class="pantau-detail"><h4>'+esc(row.names)+'</h4>'+
      '<p><b>Template:</b> '+esc(row.template.name)+(row.template.tanpaWajah?" · Tanpa Wajah":"")+
      ' &nbsp;·&nbsp; <b>Paket:</b> '+esc(draft.package)+": "+esc(limits.priceText)+
      ' &nbsp;·&nbsp; <b>Masa aktif:</b> '+active.months+' bulan'+
      (draft.package==="Emas"?' &nbsp;·&nbsp; <b>Prioritas Emas:</b> bantuan &amp; revisi didahulukan':"")+'</p>'+
      '<p><b>Akad:</b> '+esc(formatDate(c.akadDate,true))+" · "+esc(formatTime(c.akadTime))+
      '<br><b>Resepsi:</b> '+esc(formatDate(c.resepsiDate||c.akadDate,true))+" · "+esc(formatTime(c.resepsiTime))+
      '<br>'+esc(location)+'</p>'+
      '<p><b>Pembayaran:</b> '+esc(TK.paymentLabel[draft.payment])+" · "+esc(draft.paymentMethod)+
      ' &nbsp;·&nbsp; <b>Terbit:</b> '+(active.expired?"tertutup, masa aktif habis":draft.published?"ya":"belum")+'</p>'+
      '<p class="masa-aktif-admin"><b>Masa aktif:</b> <span data-active-kind="account" data-active-id="'+esc(row.id)+'" data-active-field="summary">'+esc(active.summary)+'</span>'+
      '<br><b>Mulai:</b> <span data-active-kind="account" data-active-id="'+esc(row.id)+'" data-active-field="start">'+esc(active.startText)+'</span>'+
      '<br><b>Berakhir:</b> <span data-active-kind="account" data-active-id="'+esc(row.id)+'" data-active-field="end">'+esc(active.endText)+'</span>'+
      '<br><b>Sisa waktu:</b> <span data-active-kind="account" data-active-id="'+esc(row.id)+'" data-active-field="remaining">'+esc(active.remainingText)+'</span>'+
      '<br><span data-active-kind="account" data-active-id="'+esc(row.id)+'" data-active-field="detail">'+esc(active.detail)+'</span></p>'+
      '<p><b>Warna pilihan user:</b><span class="pantau-warna" aria-hidden="true">'+
      '<i style="background:'+esc(draft.colors.primary)+'"></i><i style="background:'+esc(draft.colors.accent)+'"></i>'+
      '<i style="background:'+esc(draft.colors.background)+'"></i></span> '+
      esc(draft.colors.primary.toUpperCase())+" · "+esc(draft.colors.accent.toUpperCase())+" · "+esc(draft.colors.background.toUpperCase())+'</p></div>'+
      '<div class="pantau-angka">'+
      '<div><b>'+draft.links.length+'</b><span>Link Khusus</span><small>Batas '+esc(TK.limitText(limits.guestLimit))+
        ' tamu · dibuka '+opens+' kali '+(linkNames?'<br>Untuk: '+esc(linkNames):'<br>Belum ada link khusus tamu.')+'</small></div>'+
      '<div><b>'+draft.gallery.length+'</b><span>Foto galeri</span><small>Batas '+limits.photoLimit+' foto paket '+esc(draft.package)+'</small></div>'+
      '<div><b>'+draft.rsvp.length+'</b><span>Kabar Kehadiran masuk</span><small>'+counts.ya+' hadir · '+counts.ragu+
        ' masih ragu · '+counts.tidak+' tidak hadir</small></div>'+
      '<div><b>'+ucapan.length+'</b><span>Ucapan tampil</span><small>'+
        (ucapan.length?esc(ucapan[0].name+": “"+ucapan[0].message+"”"):"Belum ada ucapan tampil.")+'</small></div>'+
      '</div>'+
      '<details class="pantau-rsvp"><summary>Lihat Kabar Kehadiran &amp; ucapan '+esc(row.names)+'</summary>'+
      '<div class="pantau-rsvp-list">'+
      (draft.rsvp.length?draft.rsvp.map(function(r){ return rsvpItemHTML(r,"account",row.id); }).join("")
        :'<p class="sub">Belum ada Kabar Kehadiran masuk.</p>')+'</div></details>'+
      '<div class="pantau-actions">'+actions+'</div></article>';
  }
  function renderPantau(keepStatus){
    var rows=accountRows();
    rows.sort(function(a,b){
      var order={menunggu:0,habis:1,draft:2,sembunyi:3,aktif:4,selesai:5};
      return order[a.status]-order[b.status];
    });
    renderPantauStats(rows);
    var visible=rows.filter(matches);
    if(!visible.length){
      pantauList.innerHTML='<div class="pantau-empty"><p>Tidak ada user yang cocok dengan pencarian atau saringan ini.</p>'+
        '<button class="mini-btn solid" type="button" id="pantauReset">Tampilkan semua user</button></div>';
      document.getElementById("pantauReset").addEventListener("click",function(){
        searchEl.value=""; setFilter("semua"); renderPantau(false); searchEl.focus();
      });
    }else{
      pantauList.innerHTML=visible.map(pantauItemHTML).join("");
      pantauList.querySelectorAll("[data-pantau-preview]").forEach(function(btn){
        btn.addEventListener("click",function(){
          var id=btn.getAttribute("data-pantau-preview");
          if(TK.openPreview("account",id,btn)) return;
          /* jalan cadangan: buka alamat undangannya langsung */
          var url=TK.previewUrl?TK.previewUrl("account",id):"";
          if(url) window.location.href=url;
          else pantauStatus.textContent="Pratinjau belum bisa dibuka. Coba klik Perbarui pantauan dulu ya.";
        });
      });
      pantauList.querySelectorAll("[data-pantau-bayar]").forEach(function(btn){
        btn.addEventListener("click",function(){
          var id=btn.getAttribute("data-pantau-id"),target=btn.getAttribute("data-pantau-bayar");
          TK.setPayment("account",id,target);
          sinkronPembayaranKeDatabase("account",id);
          renderAll(true);
          var inv=state().accounts[id],active=TK.activeInfo(inv);
          pantauStatus.textContent=target==="dibayar"
            ?"Undangan ditandai lunas dan diterbitkan ✓ Hitung mundur masa aktif "+active.months+" bulan langsung berjalan, berakhir "+active.endText+". Dashboard user memakai status yang sama."
            :"Undangan dikembalikan ke menunggu pembayaran dan tidak terbit lagi. Masa aktif belum berjalan selama belum lunas.";
          pantauStatus.focus({preventScroll:true});
        });
      });
      pantauList.querySelectorAll("[data-pantau-terbit]").forEach(function(btn){
        btn.addEventListener("click",function(){
          var terbit=btn.getAttribute("data-pantau-terbit")==="terbit";
          TK.setPublished("account",btn.getAttribute("data-pantau-id"),terbit);
          sinkronUndanganKeDatabase("account",btn.getAttribute("data-pantau-id"));
          renderAll(true);
          pantauStatus.textContent=terbit?"Undangan diterbitkan lagi ✓":"Undangan disembunyikan dari tamu. Hitung mundur masa aktif tetap berjalan.";
          pantauStatus.focus({preventScroll:true});
        });
      });
      pantauList.querySelectorAll("[data-pantau-perpanjang]").forEach(function(btn){
        btn.addEventListener("click",function(){
          var id=btn.getAttribute("data-pantau-perpanjang");
          if(!TK.extendActive("account",id)) return;
          sinkronUndanganKeDatabase("account",id);
          renderAll(true);
          var active=TK.activeInfo(state().accounts[id]);
          pantauStatus.textContent="Masa aktif diperpanjang "+active.months+
            " bulan ✓ Sekarang berakhir "+active.endText+" dan undangan tamu terbuka lagi.";
          pantauStatus.focus({preventScroll:true});
        });
      });
      bindModeration(pantauList);
    }
    if(!keepStatus){
      pantauStatus.textContent="Menampilkan "+visible.length+" dari "+rows.length+" user"+
        (activeFilter==="semua"?".":" berstatus "+(STATUS_LABEL[activeFilter]||activeFilter)+".");
    }
  }
  function setFilter(key){
    activeFilter=key;
  document.querySelectorAll("[data-pantau-filter]").forEach(function(btn){
      btn.setAttribute("aria-pressed",btn.getAttribute("data-pantau-filter")===key?"true":"false");
    });
  }

  /* ---------- pesanan & undangan pelanggan (satu daftar) ---------- */
  var adminList=document.getElementById("adminList");
  var adminStatus=document.getElementById("adminStatus");
  function renderOrders(){
    var rows=allInvitations();
    adminList.innerHTML=rows.length?"":'<p class="sub">Belum ada pesanan.</p>';
    rows.forEach(function(row){
      var inv=row.inv,draft=row.draft;
      var tpl=TK.templateById(draft.templateId);
      var el=document.createElement("article");
      el.className="order-item";
      var sumber=row.kind==="account"?"Dashboard user":(row.order.source==="form"?"Dari form pesanan":"Pesanan manual");
      var pemesan=row.kind==="account"?TK.accounts[row.id].name:row.order.pemesan;
      var tanggal=draft.content.akadDate;
      var lokasi=row.kind==="account"?TK.locationSummary(draft):(row.order.kota||"");
      var active=TK.activeInfo(inv);
      var emailLunas="";
      if(inv.payment==="dibayar"){
        if(row.kind==="account")
          emailLunas=tautanEmailPembayaranBerhasil(TK.accounts[row.id].email,
            TK.accounts[row.id].name,draft,TK.accounts[row.id].slug);
        else if(row.order.kontak&&String(row.order.kontak).indexOf("@")>=0)
          emailLunas=tautanEmailPembayaranBerhasil(row.order.kontak,row.order.pemesan,
            draft,TK.slugify(shortName(draft.content.bride,"")+"-"+shortName(draft.content.groom,"")));
      }
      el.innerHTML='<div class="oi-top"><h4>'+esc(TK.fullNames(draft))+'</h4>'+
        '<span class="status-tag st-'+esc(row.status)+'">'+esc(STATUS_LABEL[row.status])+'</span></div>'+
        '<p class="oi-meta">'+esc(sumber)+' · Pemesan: '+esc(pemesan||"-")+' · '+
        esc(row.package)+": "+esc(TK.packages[row.package].priceText)+
        ' · masa aktif '+active.months+' bulan'+
        (row.package==="Emas"?" · Prioritas Emas":"")+'<br>'+
        'Template: '+esc(tpl.name)+'<br>'+esc(formatDate(tanggal,false))+(lokasi?" · "+esc(lokasi):"")+
        (row.kind==="order"&&row.order.kontak?'<br>Kontak pemesan: '+esc(row.order.kontak):"")+
        (row.kind==="order"&&row.order.catatan?'<br>Catatan pemesan: '+esc(row.order.catatan):"")+
        (row.kind==="order"&&row.order.serverStatus?'<br>Status pesanan: '+esc({baru:"Baru masuk",diproses:"Sedang diproses",selesai:"Selesai",batal:"Dibatalkan"}[row.order.serverStatus]||row.order.serverStatus):"")+
        '<br><b>Masa aktif:</b> <span data-active-kind="'+esc(row.kind)+'" data-active-id="'+esc(row.id)+'" data-active-field="summary">'+esc(active.summary)+'</span>'+
        '<br>Mulai: <span data-active-kind="'+esc(row.kind)+'" data-active-id="'+esc(row.id)+'" data-active-field="start">'+esc(active.startText)+'</span>'+
        '<br>Berakhir: <span data-active-kind="'+esc(row.kind)+'" data-active-id="'+esc(row.id)+'" data-active-field="end">'+esc(active.endText)+'</span>'+
        ' · Sisa: <span data-active-kind="'+esc(row.kind)+'" data-active-id="'+esc(row.id)+'" data-active-field="remaining">'+esc(active.remainingText)+'</span>'+
        '<br><span data-active-kind="'+esc(row.kind)+'" data-active-id="'+esc(row.id)+'" data-active-field="detail">'+esc(active.detail)+'</span>'+
        '<br>Link tamu '+draft.links.length+"/"+esc(TK.limitText(TK.packages[row.package].guestLimit))+
        " · Kabar Kehadiran "+draft.rsvp.length+" · dibuka "+
        draft.links.reduce(function(s,l){ return s+l.opens; },0)+" kali </p>"+
        '<div class="oi-actions">'+
        '<button class="mini-btn" type="button" data-aksi="preview">Lihat undangan</button>'+
        '<button class="mini-btn" type="button" data-aksi="tautan">Link undangan</button>'+
        (inv.payment!=="dibayar"
          ?'<button class="mini-btn" type="button" data-aksi="lunas">Tandai lunas &amp; mulai masa aktif</button>'
          :'<button class="mini-btn" type="button" data-aksi="perpanjang">Perpanjang masa aktif (+'+active.months+' bulan)</button>'+
           (active.expired?"":'<button class="mini-btn" type="button" data-aksi="terbit">'+(inv.published?"Sembunyikan undangan":"Terbitkan undangan")+'</button>')+
           (emailLunas?'<a class="mini-btn" href="'+esc(emailLunas)+'">Kirim email pembayaran berhasil</a>':"")+
           '<button class="mini-btn" type="button" data-aksi="menunggu">Ubah ke menunggu pembayaran</button>')+
        (row.kind==="order"?'<button class="mini-btn bahaya" type="button" data-aksi="hapus">Hapus</button>':"")+
        '</div>'+
        '<div class="oi-link"><div class="row">'+
        '<input type="text" placeholder="Nama tamu" aria-label="Nama tamu">'+
        '<button class="mini-btn solid" type="button" data-aksi="buat">Buat tautan</button>'+
        '<button class="mini-btn" type="button" data-aksi="salin">Salin link</button>'+
        '<button class="mini-btn" type="button" data-aksi="wa">Salin teks WhatsApp</button>'+
        '</div><output>Link akan muncul di sini setelah pembayaran lunas. Link Khusus nama tamu hanya untuk paket Perak dan Emas; Perunggu memakai link polosan.</output></div>';
      var lastLink=null,lastUrl="";
      function tautanMasihBerlaku(nama){
        var invNow=findInv(row.kind,row.id);
        if(!invNow||invNow.payment!=="dibayar"||TK.isActiveExpired(invNow)||!invNow.published) return false;
        if(nama&&invNow.package==="Perunggu") return false;
        return true;
      }
      if(lastTautan&&lastTautan.key===row.kind+":"+row.id){
        el.querySelector(".oi-link").classList.add("show");
        el.querySelector(".oi-link input").value=lastTautan.name;
        if(tautanMasihBerlaku(lastTautan.name)){
          lastUrl=lastTautan.url;
          lastLink=draft.links.filter(function(l){ return l.name===lastTautan.name; })[0]||
            (lastTautan.name?null:{name:"",slug:"",plain:true});
          el.querySelector("output").textContent=lastUrl;
        }else{
          el.querySelector("output").textContent="Link sebelumnya sudah tertutup untuk tamu (masa aktif habis, disembunyikan, belum lunas, atau paket Perunggu untuk Link Khusus).";
        }
      }
      el.querySelector('[data-aksi="preview"]').addEventListener("click",function(){
        if(TK.openPreview(row.kind,row.id,this)) return;
        /* jalan cadangan: buka alamat undangannya langsung */
        var url=TK.previewUrl?TK.previewUrl(row.kind,row.id):"";
        if(url) window.location.href=url;
        else adminStatus.textContent="Pratinjau belum bisa dibuka. Coba klik Perbarui pantauan dulu ya.";
      });
      el.querySelector('[data-aksi="tautan"]').addEventListener("click",function(){
        el.querySelector(".oi-link").classList.toggle("show");
      });
      var lunasBtn=el.querySelector('[data-aksi="lunas"]');
      if(lunasBtn) lunasBtn.addEventListener("click",function(){
        TK.setPayment(row.kind,row.id,"dibayar");
        sinkronPembayaranKeDatabase(row.kind,row.id);
        renderAll(true);
        var activeNow=TK.activeInfo(findInv(row.kind,row.id));
        adminStatus.textContent="Pembayaran ditandai lunas ✓ Hitung mundur masa aktif "+
          activeNow.months+" bulan langsung berjalan dan berakhir "+activeNow.endText+".";
      });
      var perpanjangBtn=el.querySelector('[data-aksi="perpanjang"]');
      if(perpanjangBtn) perpanjangBtn.addEventListener("click",function(){
        if(!TK.extendActive(row.kind,row.id)) return;
        sinkronUndanganKeDatabase(row.kind,row.id);
        renderAll(true);
        var activeNow=TK.activeInfo(findInv(row.kind,row.id));
        adminStatus.textContent="Masa aktif diperpanjang "+activeNow.months+
          " bulan ✓ Sekarang berakhir "+activeNow.endText+".";
      });
      var terbitBtn=el.querySelector('[data-aksi="terbit"]');
      if(terbitBtn) terbitBtn.addEventListener("click",function(){
        var target=findInv(row.kind,row.id);
        TK.setPublished(row.kind,row.id,!target.published);
        sinkronUndanganKeDatabase(row.kind,row.id);
        renderAll(true);
        adminStatus.textContent=target.published
          ?"Undangan diterbitkan lagi ✓ Hitung mundur masa aktif tetap berjalan."
          :"Undangan disembunyikan dari tamu. Hitung mundur masa aktif tetap berjalan.";
      });
      var menungguBtn=el.querySelector('[data-aksi="menunggu"]');
      if(menungguBtn) menungguBtn.addEventListener("click",function(){
        TK.setPayment(row.kind,row.id,"menunggu");
        sinkronPembayaranKeDatabase(row.kind,row.id);
        renderAll(true);
        adminStatus.textContent="Undangan dikembalikan ke menunggu pembayaran. Masa aktif belum berjalan selama belum lunas.";
      });
      el.querySelector('[data-aksi="buat"]').addEventListener("click",function(){
        var invNow=findInv(row.kind,row.id);
        if(invNow&&TK.isActiveExpired(invNow)){
          adminStatus.textContent="Link tidak bisa dibuat. Masa aktif undangan ini sudah habis, perpanjang dulu masa aktifnya.";
          el.querySelector("output").textContent="Tertutup: masa aktif sudah habis.";
          return;
        }
        if(invNow&&invNow.payment==="dibayar"&&!invNow.published){
          adminStatus.textContent="Undangan sedang disembunyikan, link belum bisa dibagikan ke tamu. Terbitkan dulu undangannya.";
          el.querySelector("output").textContent="Tertutup: undangan sedang disembunyikan.";
          return;
        }
        if(inv.payment!=="dibayar"){
          adminStatus.textContent="Link belum bisa dibuat. User ini belum membayar, jadi belum ada link undangan apa pun. Tandai lunas dulu setelah pembayaran terkonfirmasi.";
          el.querySelector("output").textContent="Belum ada link: pembayaran belum lunas.";
          return;
        }
        if(row.package==="Perunggu"){
          var slugPolos=row.kind==="account"?TK.accounts[row.id].slug:
            TK.slugify(shortName(draft.content.bride,"")+"-"+shortName(draft.content.groom,""));
          var draftPolos=row.kind==="account"?state().accounts[row.id]:TK.orderDraftLike(row.order);
          lastUrl=TK.guestUrl(slugPolos,draftPolos,{name:"",slug:"",plain:true});
          lastLink={name:"",slug:"",plain:true};
          lastTautan={key:row.kind+":"+row.id,url:lastUrl,name:""};
          el.querySelector("output").textContent=lastUrl;
          adminStatus.textContent="Link polosan siap disalin ✓ Link Khusus nama tamu hanya untuk paket Perak dan Emas.";
          return;
        }
        var nama=el.querySelector(".oi-link input").value.trim()||"Bapak Ahmad & Keluarga";
        var target=row.kind==="account"?state().accounts[row.id]:row.order;
        var result=TK.addGuestLinks(target,[nama]);
        if(!result.added.length){
          adminStatus.textContent=result.skipped[0]&&result.skipped[0].indexOf("batas")>=0
            ?"Batas tamu paket "+row.package+" sudah penuh."
            :"Link untuk "+nama+" sudah ada, memakai link yang sama.";
        }
        lastLink=target.links.filter(function(l){ return l.name.toLowerCase()===nama.toLowerCase(); })[0];
        if(lastLink){
          var slug=row.kind==="account"?TK.accounts[row.id].slug:
            TK.slugify(shortName(draft.content.bride,"")+"-"+shortName(draft.content.groom,""));
          var draftNow=row.kind==="account"?state().accounts[row.id]:TK.orderDraftLike(row.order);
          lastUrl=TK.guestUrl(slug,draftNow,lastLink);
          lastTautan={key:row.kind+":"+row.id,url:lastUrl,name:lastLink.name};
          el.querySelector("output").textContent=lastUrl;
          TK.save(); renderAll(true);
          var layananTamu=window.TepianKasihLayanan;
          if(row.kind==="account"&&layananTamu&&layananTamu.supabaseSiap()){
            layananTamu.undanganSaya(row.id).then(function(rowDb){
              if(!rowDb) return null;
              return layananTamu.simpanBaris("tamu",
                {undangan_id:rowDb.id,nama:lastLink.name,slug:lastLink.slug},
                {onConflict:"undangan_id,slug"});
            }).catch(function(){});
          }
          adminStatus.textContent="Tautan khusus untuk "+nama+" siap disalin ✓";
        }
      });
      el.querySelector('[data-aksi="salin"]').addEventListener("click",function(){
        if(!lastUrl){ adminStatus.textContent="Buat tautannya dulu ya."; return; }
        if(!tautanMasihBerlaku(lastLink?lastLink.name:"")){
          adminStatus.textContent="Link ini sudah tertutup untuk tamu, jadi tidak disalin. Periksa masa aktif, status terbit, dan paketnya.";
          return;
        }
        TK.copyText(lastUrl).then(function(ok){
          adminStatus.textContent=ok?"Tautan tersalin ✓":"Tautan belum bisa disalin otomatis.";
        });
      });
      el.querySelector('[data-aksi="wa"]').addEventListener("click",function(){
        if(!lastUrl||!lastLink){ adminStatus.textContent="Buat tautannya dulu ya."; return; }
        if(!tautanMasihBerlaku(lastLink.name)){
          adminStatus.textContent="Link ini sudah tertutup untuk tamu, jadi teks WhatsApp tidak disalin. Periksa masa aktif, status terbit, dan paketnya.";
          return;
        }
        var draftNow=row.kind==="account"?state().accounts[row.id]:TK.orderDraftLike(row.order);
        TK.copyText(TK.waText(draftNow,lastLink,lastUrl)).then(function(ok){
          adminStatus.textContent=ok?"Teks WhatsApp tersalin ✓ Tinggal tempel ke chat tamu.":"Teks belum bisa disalin otomatis.";
        });
      });
      if(row.kind==="order"){
        el.querySelector('[data-aksi="hapus"]').addEventListener("click",function(){
          var btn=this;
          if(btn.getAttribute("data-confirm-hapus")!=="1"){
            btn.setAttribute("data-confirm-hapus","1");
            btn.textContent="Yakin hapus pesanan ini? Klik lagi";
            window.setTimeout(function(){
              if(document.body.contains(btn)&&btn.getAttribute("data-confirm-hapus")==="1"){
                btn.removeAttribute("data-confirm-hapus"); btn.textContent="Hapus";
              }
            },5000);
            return;
          }
          var layananHapus=window.TepianKasihLayanan;
          if(row.order.server&&layananHapus&&layananHapus.supabaseSiap()){
            layananHapus.ubahBaris("pesanan","id=eq."+encodeURIComponent(row.id),
              {status:"batal"}).catch(function(){
              adminStatus.textContent="Pesanan belum bisa dibatalkan. Periksa koneksi, lalu coba lagi.";
            });
          }
          state().orders=state().orders.filter(function(o){ return o.id!==row.id; });
          TK.save(); renderAll(true);
          adminStatus.textContent="Pesanan dibatalkan dan dihapus dari daftar.";
        });
      }
      adminList.appendChild(el);
    });
  }
  function val(id){ return document.getElementById(id).value.trim(); }

  /* ---------- rekap Kabar Kehadiran, wishlist, ekspor ---------- */
  function renderRsvpAdmin(){
    var select=document.getElementById("rsvpUndangan");
    var current=select.value;
    var rows=allInvitations();
    select.innerHTML=rows.map(function(r){
      return '<option value="'+r.kind+":"+esc(r.id)+'">'+esc(r.label)+'</option>';
    }).join("");
    if(current&&rows.some(function(r){ return r.kind+":"+r.id===current; })) select.value=current;
    var html="";
    rows.forEach(function(row){
      row.draft.rsvp.forEach(function(r){
        html+='<div class="rsvp-item'+(r.hidden?" tersembunyi":"")+'"><b>'+esc(r.name)+'</b>'+
          '<span class="hadir-tag hadir-'+esc(r.status)+'">'+esc(RSVP_LABEL[r.status]||r.status)+'</span>'+
          (r.hidden&&r.message?'<span class="hadir-tag tag-sembunyi">Ucapan disembunyikan</span>':'')+
          '<p>'+esc(row.label)+(r.message?' · “'+esc(r.message)+'”':"")+'</p>'+
          '<div class="rsvp-aksi">'+
          (r.message?'<button class="mini-btn kecil" type="button" data-moderasi="sembunyi" data-kind="'+row.kind+'" data-inv="'+esc(row.id)+'" data-rsvp="'+esc(r.id)+'">'+(r.hidden?"Tampilkan ucapan":"Sembunyikan ucapan")+'</button>'+
                     '<button class="mini-btn kecil bahaya" type="button" data-moderasi="hapus-ucapan" data-kind="'+row.kind+'" data-inv="'+esc(row.id)+'" data-rsvp="'+esc(r.id)+'">Hapus ucapan</button>':'')+
          '<button class="mini-btn kecil bahaya" type="button" data-moderasi="hapus" data-kind="'+row.kind+'" data-inv="'+esc(row.id)+'" data-rsvp="'+esc(r.id)+'">Hapus Kabar Kehadiran</button>'+
          '</div></div>';
      });
    });
    document.getElementById("rsvpList").innerHTML=html||'<p class="sub">Belum ada Kabar Kehadiran masuk.</p>';
    bindModeration(document.getElementById("rsvpList"));

    var wishHtml="";
    rows.forEach(function(row){
      var chosen=row.draft.wishlistChosen||{};
      Object.keys(chosen).forEach(function(item){
        wishHtml+='<div class="wish-item"><span class="w-nama"><b>'+esc(item)+'</b><small>'+
          esc(row.label)+" · dipilih oleh "+esc(chosen[item])+'</small></span></div>';
      });
      (row.draft.giftConfirmations||[]).forEach(function(g){
        wishHtml+='<div class="wish-item"><span class="w-nama"><b>Konfirmasi amplop digital</b><small>'+
          esc(row.label)+" · dari "+esc(g.name)+'</small></span></div>';
      });
    });
    document.getElementById("wishList").innerHTML=wishHtml||
      '<p class="sub">Belum ada kado yang dipilih tamu dan belum ada konfirmasi amplop digital.</p>';
  }
  document.getElementById("adminExportRsvp").addEventListener("click",function(){
    var rows=[["Undangan","Nama tamu","Kehadiran","Jumlah orang","Waktu masuk","Ucapan","Status ucapan"]];
    allInvitations().forEach(function(row){
      rows=rows.concat(TK.rsvpRows(row.label,row.draft));
    });
    TK.downloadFile("semua-kabar-kehadiran-tepiankasih.csv",TK.toCSV(rows),"text/csv;charset=utf-8");
    adminStatus.textContent="Rekap Kabar Kehadiran sudah diunduh ✓";
  });
  document.getElementById("adminExportTamu").addEventListener("click",function(){
    var rows=[["Undangan","Nama tamu","Link khusus","Dibuka ","Terakhir dibuka","Teks WhatsApp siap kirim",
      "Masa aktif","Mulai aktif","Berakhir","Sisa masa aktif"]];
    allInvitations().forEach(function(row){
      var slug=row.kind==="account"?TK.accounts[row.id].slug:
        TK.slugify(shortName(row.draft.content.bride,"")+"-"+shortName(row.draft.content.groom,""));
      var active=TK.activeInfo(row.inv);
      row.draft.links.forEach(function(link){
        var habis=TK.isActiveExpired(row.inv);
        var boleh=row.inv.payment==="dibayar"&&!habis&&row.inv.published&&row.package!=="Perunggu";
        var url=boleh?TK.guestUrl(slug,row.draft,link):"";
        rows.push([row.label,link.name,
          row.inv.payment!=="dibayar"?"Belum dibuat: pembayaran belum lunas":
          habis?"Tertutup: masa aktif sudah habis":
          !row.inv.published?"Tertutup: undangan sedang disembunyikan":
          row.package==="Perunggu"?"Terkunci: Link Khusus hanya Perak dan Emas":url,link.opens,
          link.lastOpenedAt?TK.formatDateTime(link.lastOpenedAt):"",
          boleh?TK.waText(row.draft,link,url):"",active.summary,active.startText,active.endText,active.remainingText]);
      });
    });
    TK.downloadFile("semua-tamu-tepiankasih.csv",TK.toCSV(rows),"text/csv;charset=utf-8");
    adminStatus.textContent="Daftar tamu dan linknya sudah diunduh ✓";
  });

  /* ---------- mulai & ikuti perubahan dashboard/form ---------- */
  function renderHelpAdmin(){
    var list=document.getElementById("helpAdminList");
    if(!list) return;
    var items=[];
    Object.keys(TK.accounts).forEach(function(id){
      var account=TK.accounts[id],draft=state().accounts[id];
      (draft.helpMessages||[]).forEach(function(h){ items.push({account:account,h:h}); });
    });
    items.sort(function(a,b){ return String(b.h.createdAt).localeCompare(String(a.h.createdAt)); });
    if(!items.length){
      list.innerHTML='<p class="sub">Belum ada pesan bantuan dari user.</p>';
      return;
    }
    list.innerHTML="";
    items.forEach(function(item){
      var h=item.h,account=item.account;
      var el=document.createElement("article");
      el.className="help-admin-item";
      var when=h.createdAt?TK.formatDateTime(h.createdAt):"";
      el.innerHTML='<div class="help-top"><b>'+esc(account.name)+'</b>'+
        '<span class="help-tag '+(h.kind==="terima-jadi"?"terima":"tanya")+'">'+esc(TK.helpKindLabel(h.kind))+'</span>'+
        '<span class="help-tag '+(h.reply?"sudah":"belum")+'">'+(h.reply?"Sudah dibalas":"Belum dibalas")+'</span>'+
        (when?'<small>'+esc(when)+'</small>':"")+'</div>'+
        '<p>“'+esc(h.message)+'”</p>'+
        (h.reply?'<p class="help-reply"><b>Balasan admin:</b> '+esc(h.reply)+'</p>':"")+
        '<div class="help-reply-row"><textarea aria-label="Balasan untuk '+esc(account.name)+'" placeholder="Tulis balasan untuk '+esc(account.name)+'"></textarea>'+
        '<button class="mini-btn solid" type="button">'+(h.reply?"Perbarui balasan":"Kirim balasan")+'</button></div>';
      var ta=el.querySelector("textarea");
      ta.value=h.reply||"";
      el.querySelector("button").addEventListener("click",function(){
        var reply=ta.value.trim();
        var status=document.getElementById("helpAdminStatus");
        if(!reply){ status.textContent="Tulis balasannya dulu ya."; ta.focus(); return; }
        var layananBalas=window.TepianKasihLayanan;
        function tampilkanBalasan(){
          h.reply=reply; h.repliedAt=new Date().toISOString();
          TK.save(); renderAll(true);
          status.textContent="Balasan untuk "+account.name+" terkirim dan tampil di dashboard usernya \u2713";
        }
        if(layananBalas&&layananBalas.supabaseSiap()&&/^[0-9a-f-]{36}$/i.test(h.id)){
          layananBalas.ubahBaris("pesan_bantuan","id=eq."+encodeURIComponent(h.id),
            {reply:reply,replied_at:new Date().toISOString()})
          .then(tampilkanBalasan)
          .catch(function(){
            status.textContent="Balasan belum tersimpan. Periksa koneksi, lalu coba lagi.";
          });
        }else tampilkanBalasan();
      });
      list.appendChild(el);
    });
  }
  /* ---------- menu admin v2: Beranda, Bayar, Undangan, User, Mitra, Atur ---------- */
  var ADMIN_MENU=["beranda","bayar","undangan","user","mitra","atur"];
  var adminMenuAktif="beranda";
  function setAdminMenu(menu,gulir){
    if(ADMIN_MENU.indexOf(menu)<0) menu="beranda";
    adminMenuAktif=menu;
    document.querySelectorAll("[data-admin-page]").forEach(function(el){
      el.hidden=el.getAttribute("data-admin-page")!==menu;
    });
    document.querySelectorAll("[data-admin-menu]").forEach(function(btn){
      btn.setAttribute("aria-pressed",
        btn.getAttribute("data-admin-menu")===menu?"true":"false");
    });
    try{ history.replaceState(null,"","#"+menu); }catch(e){}
    if(gulir) window.scrollTo({top:0,behavior:"auto"});
  }
  document.querySelectorAll("[data-admin-menu]").forEach(function(btn){
    btn.addEventListener("click",function(){
      setAdminMenu(btn.getAttribute("data-admin-menu"),true);
    });
  });
  var menuDariAlamat=String(window.location.hash||"").replace(/^#/,"");
  if(ADMIN_MENU.indexOf(menuDariAlamat)>=0) setAdminMenu(menuDariAlamat,false);
  function aturBadgeAdmin(menu,jumlah){
    var el=document.querySelector('[data-admin-badge="'+menu+'"]');
    if(!el) return;
    el.hidden=!jumlah;
    el.textContent=jumlah||"";
  }

  /* ---------- semua user: detail, WA, email, link, filter bayar ---------- */
  var serverUsers=null; /* peta user dari database: profil + semua undangannya */
  var userFilterAktif="semua";
  var userDetailTerbuka={};
  function barisUserAdmin(){
    return Object.keys(TK.accounts).map(function(id){
      var account=TK.accounts[id],draft=state().accounts[id];
      var server=serverUsers?serverUsers[id]:null;
      var daftar=server?server.undangan:null;
      var total=daftar?daftar.length:(draft&&draft.serverSlug?1:0);
      var sudah=daftar
        ?daftar.some(function(u){ return u.payment==="dibayar"; })
        :!!(draft&&draft.payment==="dibayar");
      var menunggu=daftar
        ?daftar.some(function(u){ return u.payment==="menunggu"; })
        :!!(draft&&draft.payment==="menunggu");
      return {id:id,account:account,draft:draft,daftar:daftar,total:total,
        sudah:sudah,menunggu:menunggu,
        names:draft?TK.fullNames(draft):""};
    }).sort(function(a,b){
      if(a.sudah!==b.sudah) return a.sudah?1:-1;
      return String(a.account.name||"").localeCompare(String(b.account.name||""));
    });
  }
  function statusBayarUser(row){
    if(row.sudah) return {teks:"Sudah bayar",kelas:"pantau-st-aktif"};
    if(row.menunggu) return {teks:"Menunggu pembayaran",kelas:"pantau-st-menunggu"};
    if(row.total) return {teks:"Belum bayar",kelas:"pantau-st-draft"};
    return {teks:"Belum buat undangan",kelas:"pantau-st-draft"};
  }
  function detailUndanganUser(row){
    var daftar=row.daftar;
    if(!daftar){
      if(!row.draft||!row.draft.serverSlug)
        return '<p class="sub">Belum ada undangan yang dibuat.</p>';
      daftar=[{slug:row.account.slug,paket:row.draft.package,
        payment:row.draft.payment,published:row.draft.published,
        template_id:row.draft.templateId,content:row.draft.content,
        active_started_at:row.draft.activeStartedAt,
        active_ends_at:row.draft.activeEndsAt}];
    }
    if(!daftar.length)
      return '<p class="sub">Belum ada undangan yang dibuat.</p>';
    return daftar.map(function(u){
      var c=u.content||{};
      var mempelai=(c.bride||c.groom)
        ?((c.bride||"Mempelai wanita")+" & "+(c.groom||"Mempelai pria"))
        :"Nama mempelai belum diisi";
      var tpl=TK.templateById(u.template_id);
      var bayar=u.payment==="dibayar"?"Sudah bayar"
        :u.payment==="menunggu"?"Menunggu pembayaran":"Belum bayar";
      var aktifTeks="";
      if(u.payment==="dibayar"){
        var info=TK.activeInfo({package:u.paket,payment:u.payment,
          published:u.published,activeStartedAt:u.active_started_at||"",
          activeEndsAt:u.active_ends_at||""});
        aktifTeks='<br>Masa aktif: '+esc(info.summary)+
          ' · berakhir '+esc(info.endText);
      }
      var linkHtml;
      if(u.payment==="dibayar"&&u.slug){
        var url=TK.guestUrl(u.slug,{package:u.paket,content:c},
          {name:"",slug:"",plain:true});
        linkHtml='<br>Link undangan: <a href="'+esc(url)+
          '" target="_blank" rel="noopener">'+esc(url)+'</a>'+
          (u.published?"":' <span>(sedang disembunyikan dari tamu)</span>')+
          ' <button class="mini-btn kecil" type="button" data-user-salin="'+
          esc(url)+'">Salin link</button>';
      }else{
        linkHtml='<br>Link undangan belum terbit, menunggu pembayaran lunas.'+
          (u.slug?' Alamat yang disiapkan: /'+esc(u.slug):"");
      }
      return '<div class="user-undangan"><b>'+esc(mempelai)+'</b>'+
        '<p>Paket '+esc(u.paket||"-")+' · Template '+esc(tpl.name)+
        ' · '+esc(bayar)+aktifTeks+linkHtml+'</p></div>';
    }).join("");
  }
  function renderUserAdmin(){
    var list=document.getElementById("userList");
    if(!list) return;
    var rows=barisUserAdmin();
    var jumlah={
      semua:rows.length,
      belum:rows.filter(function(r){ return !r.sudah; }).length,
      sudah:rows.filter(function(r){ return r.sudah; }).length
    };
    document.querySelectorAll("[data-user-count]").forEach(function(el){
      el.textContent="("+jumlah[el.getAttribute("data-user-count")]+")";
    });
    aturBadgeAdmin("user",jumlah.belum);
    var cariEl=document.getElementById("userCari");
    var q=cariEl?cariEl.value.trim().toLowerCase():"";
    var tampil=rows.filter(function(row){
      if(userFilterAktif==="belum"&&row.sudah) return false;
      if(userFilterAktif==="sudah"&&!row.sudah) return false;
      if(!q) return true;
      var hay=[row.account.name,row.account.email,row.account.whatsapp,
        row.names,row.account.slug].join(" ").toLowerCase();
      return q.split(/\s+/).every(function(w){ return hay.indexOf(w)>=0; });
    });
    var status=document.getElementById("userStatus");
    if(status) status.textContent=rows.length
      ?"Menampilkan "+tampil.length+" dari "+rows.length+" user"+
        (userFilterAktif==="belum"?" yang belum bayar.":
         userFilterAktif==="sudah"?" yang sudah bayar.":".")
      :"";
    if(!tampil.length){
      list.innerHTML='<div class="pantau-empty"><p>'+
        (rows.length
          ?"Tidak ada user yang cocok dengan pencarian atau saringan ini."
          :"Belum ada user terdaftar. User yang mendaftar akan tampil di sini.")+
        '</p></div>';
      return;
    }
    list.innerHTML=tampil.map(function(row){
      var st=statusBayarUser(row);
      var waNomor=TK.normalizeWhatsapp(row.account.whatsapp||"");
      var waTeks=row.account.whatsapp||"";
      var terdaftar=row.account.createdAt
        ?TK.formatDate(String(row.account.createdAt).slice(0,10),false):"";
      var aksi="";
      if(waNomor)
        aksi+='<a class="mini-btn" target="_blank" rel="noopener" href="https://wa.me/'+
          waNomor+'?text='+encodeURIComponent(
            "Halo "+(row.account.name||"kak")+", ini admin TepianKasih.")+
          '">Chat WhatsApp</a>';
      if(row.account.email)
        aksi+='<a class="mini-btn" href="mailto:'+esc(row.account.email)+
          '">Kirim email</a>';
      if(row.draft&&row.draft.serverSlug)
        aksi+='<button class="mini-btn" type="button" data-user-preview="'+
          esc(row.id)+'">Lihat pratinjau undangan</button>';
      if(row.draft&&row.draft.payment!=="dibayar"&&row.total)
        aksi+='<button class="mini-btn solid" type="button" data-user-lunas="'+
          esc(row.id)+'">Tandai lunas</button>';
      if(row.sudah&&row.draft){
        var emailLunas=tautanEmailPembayaranBerhasil(row.account.email,
          row.account.name,row.draft,row.account.slug);
        if(emailLunas)
          aksi+='<a class="mini-btn" href="'+esc(emailLunas)+
            '">Kirim email pembayaran berhasil</a>';
      }
      return '<article class="order-item user-item">'+
        '<details class="user-detail" data-user-detail="'+esc(row.id)+'"'+
        (userDetailTerbuka[row.id]?" open":"")+'>'+
        '<summary><span class="pantau-avatar" aria-hidden="true">'+
        esc(row.account.initial||"T")+'</span>'+
        '<span class="user-ringkas"><b>'+esc(row.account.name||"Pengguna TepianKasih")+'</b>'+
        '<small>'+esc([waTeks,row.account.email].filter(Boolean).join(" · ")||"Kontak belum terisi")+'</small></span>'+
        '<span class="pantau-chip '+st.kelas+'">'+esc(st.teks)+'</span>'+
        '<span class="user-total">'+row.total+' undangan</span></summary>'+
        '<div class="user-isi">'+
        '<dl class="detail-dl">'+
        '<div><dt>Nama</dt><dd>'+esc(row.account.name||"-")+'</dd></div>'+
        '<div><dt>WhatsApp</dt><dd>'+(waTeks?esc(waTeks):"Belum diisi")+'</dd></div>'+
        '<div><dt>Email</dt><dd>'+esc(row.account.email||"-")+'</dd></div>'+
        (terdaftar?'<div><dt>Terdaftar</dt><dd>'+esc(terdaftar)+'</dd></div>':"")+
        '<div><dt>Total undangan</dt><dd>'+row.total+'</dd></div>'+
        '<div><dt>Status bayar</dt><dd>'+esc(st.teks)+'</dd></div>'+
        (row.draft?'<div><dt>Link Khusus dibuat</dt><dd>'+
          row.draft.links.length+'</dd></div>'+
          '<div><dt>Kabar Kehadiran masuk</dt><dd>'+
          row.draft.rsvp.length+'</dd></div>':"")+
        '</dl>'+
        '<h5 class="user-undangan-judul">Undangan user ini</h5>'+
        detailUndanganUser(row)+
        (aksi?'<div class="oi-actions">'+aksi+'</div>':"")+
        '</div></details></article>';
    }).join("");
    list.querySelectorAll("[data-user-detail]").forEach(function(el){
      el.addEventListener("toggle",function(){
        userDetailTerbuka[el.getAttribute("data-user-detail")]=el.open;
      });
    });
    list.querySelectorAll("[data-user-salin]").forEach(function(btn){
      btn.addEventListener("click",function(){
        TK.copyText(btn.getAttribute("data-user-salin")).then(function(ok){
          var asli=btn.textContent;
          btn.textContent=ok?"Tersalin ✓":"Belum bisa disalin";
          window.setTimeout(function(){ btn.textContent=asli; },2200);
        });
      });
    });
    list.querySelectorAll("[data-user-preview]").forEach(function(btn){
      btn.addEventListener("click",function(){
        var id=btn.getAttribute("data-user-preview");
        if(TK.openPreview("account",id,btn)) return;
        var url=TK.previewUrl?TK.previewUrl("account",id):"";
        if(url) window.location.href=url;
      });
    });
    list.querySelectorAll("[data-user-lunas]").forEach(function(btn){
      btn.addEventListener("click",function(){
        var id=btn.getAttribute("data-user-lunas");
        TK.setPayment("account",id,"dibayar");
        sinkronPembayaranKeDatabase("account",id);
        if(serverUsers&&serverUsers[id])
          serverUsers[id].undangan.forEach(function(u){
            if(u.slug===TK.accounts[id].slug){
              u.payment="dibayar"; u.published=true;
            }
          });
        renderAll(true);
        var statusEl=document.getElementById("userStatus");
        if(statusEl) statusEl.textContent=
          "Undangan "+TK.accounts[id].name+
          " ditandai lunas ✓ Link undangannya sekarang terbit dan masa aktifnya mulai berjalan.";
      });
    });
  }
  document.querySelectorAll("[data-user-filter]").forEach(function(btn){
    btn.addEventListener("click",function(){
      userFilterAktif=btn.getAttribute("data-user-filter");
      document.querySelectorAll("[data-user-filter]").forEach(function(b){
        b.setAttribute("aria-pressed",b===btn?"true":"false");
      });
      renderUserAdmin();
    });
  });
  var userCariEl=document.getElementById("userCari");
  if(userCariEl) userCariEl.addEventListener("input",renderUserAdmin);
  var userRefreshBtn=document.getElementById("userRefresh");
  if(userRefreshBtn) userRefreshBtn.addEventListener("click",function(){
    muatDataServer();
  });

  function renderAll(keepStatus){
    renderRevenue(); renderPantau(keepStatus); renderOrders(); renderRsvpAdmin(); renderHelpAdmin();
    renderUserAdmin();
    aturBadgeAdmin("bayar",allInvitations().filter(function(r){
      return r.inv.payment!=="dibayar";
    }).length);
  }
  document.querySelectorAll("[data-pantau-filter]").forEach(function(btn){
    btn.addEventListener("click",function(){
      setFilter(btn.getAttribute("data-pantau-filter")); renderPantau(false);
    });
  });
  searchEl.addEventListener("input",function(){ renderPantau(false); });
  document.getElementById("pantauRefresh").addEventListener("click",function(){
    muatDataServer();
  });
  document.addEventListener("tepiankasih:admin-masuk",function(){ muatDataServer(); });
  var refreshTimer=null;
  document.addEventListener("tepiankasih:data-berubah",function(){
    if(refreshTimer) window.clearTimeout(refreshTimer);
    refreshTimer=window.setTimeout(function(){ renderAll(true); },250);
  });
  renderAll(false);

  /* ---------- mitra dan pencairan dari database ---------- */
  function muatMitraAdmin(){
    var layanan=window.TepianKasihLayanan;
    var list=document.getElementById("adminMitraList");
    var cairList=document.getElementById("adminPencairanList");
    var status=document.getElementById("adminMitraStatus");
    if(!list||!layanan||!layanan.supabaseSiap()) return;
    status.textContent="Memuat data mitra…";
    Promise.all([
      layanan.ambilBaris("mitra","select=*&order=created_at.desc"),
      layanan.ambilBaris("permintaan_pencairan","select=*&order=created_at.desc").catch(function(){ return []; }),
      layanan.ambilBaris("komisi","select=*&order=created_at.desc").catch(function(){ return []; }),
      layanan.ambilBaris("undangan","select=mitra_id,payment,paket,slug&order=created_at.desc").catch(function(){ return []; })
    ]).then(function(hasil){
      var mitraRows=hasil[0]||[],cairRows=hasil[1]||[],
        komisiRows=hasil[2]||[],undanganMitra=hasil[3]||[];
      aturBadgeAdmin("mitra",mitraRows.filter(function(m){
        return m.status==="menunggu";
      }).length);
      function ringkasMitra(kode){
        var pembeli=undanganMitra.filter(function(u){
          return u.mitra_id===kode;
        });
        var komisi=komisiRows.filter(function(k){
          return k.mitra_id===kode;
        });
        function jumlahKomisi(status){
          return komisi.filter(function(k){ return k.status===status; })
            .reduce(function(sum,k){ return sum+(k.jumlah||0); },0);
        }
        return {
          pembeli:pembeli.length,
          lunas:pembeli.filter(function(u){
            return u.payment==="dibayar";
          }).length,
          komisiSiap:jumlahKomisi("siap"),
          komisiCair:jumlahKomisi("sudah"),
          komisiTotal:komisi.reduce(function(sum,k){
            return sum+(k.jumlah||0);
          },0)
        };
      }
      list.innerHTML=mitraRows.length?mitraRows.map(function(m){
        var aksi=m.status==="menunggu"
          ? '<button class="mini-btn solid" type="button" data-mitra-setujui="'+esc(m.kode)+'">Setujui mitra</button>'+
            '<button class="mini-btn" type="button" data-mitra-tolak="'+esc(m.kode)+'">Tolak</button>'
          : m.status==="disetujui"
          ? '<button class="mini-btn" type="button" data-mitra-nonaktif="'+esc(m.kode)+'">Nonaktifkan</button>'
          : "";
        var r=ringkasMitra(m.kode);
        var waNomor=TK.normalizeWhatsapp(m.whatsapp||"");
        var linkPromosi=window.location.origin+"/?mitra="+encodeURIComponent(m.kode);
        var terdaftar=m.created_at
          ?TK.formatDate(String(m.created_at).slice(0,10),false):"";
        return '<article class="oi"><div class="oi-main"><h4>'+esc(m.nama)+'</h4>'+
          '<p>'+esc(m.jenis)+' · '+esc(m.kota||"")+' · Kode <b>'+esc(m.kode)+'</b> · Status <b>'+esc(m.status)+'</b></p>'+
          '<p>'+esc(m.email||"")+(m.whatsapp?' · WhatsApp '+esc(m.whatsapp):"")+'</p>'+
          '<p>Total pembeli <b>'+r.pembeli+'</b> · sudah bayar <b>'+r.lunas+'</b>'+
          ' · komisi siap dicairkan <b>'+esc(TK.rupiah(r.komisiSiap))+'</b></p>'+
          '<details class="user-detail mitra-detail"><summary>Lihat detail mitra</summary>'+
          '<div class="user-isi"><dl class="detail-dl">'+
          '<div><dt>Nama</dt><dd>'+esc(m.nama)+'</dd></div>'+
          '<div><dt>WhatsApp</dt><dd>'+esc(m.whatsapp||"Belum diisi")+'</dd></div>'+
          '<div><dt>Email</dt><dd>'+esc(m.email||"-")+'</dd></div>'+
          '<div><dt>Kota</dt><dd>'+esc(m.kota||"-")+'</dd></div>'+
          '<div><dt>Jenis</dt><dd>'+esc(m.jenis)+'</dd></div>'+
          '<div><dt>Kode mitra</dt><dd>'+esc(m.kode)+'</dd></div>'+
          '<div><dt>Status</dt><dd>'+esc(m.status)+'</dd></div>'+
          (terdaftar?'<div><dt>Terdaftar</dt><dd>'+esc(terdaftar)+'</dd></div>':"")+
          '<div><dt>Total pembeli</dt><dd>'+r.pembeli+' undangan</dd></div>'+
          '<div><dt>Pembeli sudah bayar</dt><dd>'+r.lunas+'</dd></div>'+
          '<div><dt>Pembeli belum bayar</dt><dd>'+(r.pembeli-r.lunas)+'</dd></div>'+
          '<div><dt>Komisi</dt><dd>'+esc(String(m.komisi_persen==null?20:m.komisi_persen))+' persen dari pembayaran lunas</dd></div>'+
          '<div><dt>Total komisi terbentuk</dt><dd>'+esc(TK.rupiah(r.komisiTotal))+'</dd></div>'+
          '<div><dt>Siap dicairkan</dt><dd>'+esc(TK.rupiah(r.komisiSiap))+'</dd></div>'+
          '<div><dt>Sudah dicairkan</dt><dd>'+esc(TK.rupiah(r.komisiCair))+'</dd></div>'+
          '<div><dt>Tujuan pencairan</dt><dd>'+
            esc(((m.tujuan_pencairan||"")+" "+(m.nomor_pencairan||"")).trim()||"Belum diisi mitra")+
            '</dd></div>'+
          '<div><dt>Link promosi</dt><dd><a href="'+esc(linkPromosi)+
            '" target="_blank" rel="noopener">'+esc(linkPromosi)+'</a></dd></div>'+
          '</dl>'+
          '<div class="oi-actions">'+
          '<button class="mini-btn" type="button" data-mitra-salin="'+esc(linkPromosi)+'">Salin link promosi</button>'+
          (waNomor?'<a class="mini-btn" target="_blank" rel="noopener" href="https://wa.me/'+
            waNomor+'?text='+encodeURIComponent(
              "Halo "+m.nama+", ini admin TepianKasih.")+'">Chat WhatsApp</a>':"")+
          (m.email?'<a class="mini-btn" href="mailto:'+esc(m.email)+'">Kirim email</a>':"")+
          '</div></div></details>'+
          '</div>'+
          '<div class="oi-actions">'+aksi+'</div></article>';
      }).join(""):'<p class="sub">Belum ada pendaftaran mitra.</p>';
      list.querySelectorAll("[data-mitra-salin]").forEach(function(btn){
        btn.addEventListener("click",function(){
          TK.copyText(btn.getAttribute("data-mitra-salin")).then(function(ok){
            var asli=btn.textContent;
            btn.textContent=ok?"Tersalin ✓":"Belum bisa disalin";
            window.setTimeout(function(){ btn.textContent=asli; },2200);
          });
        });
      });
      cairList.innerHTML=cairRows.length?cairRows.map(function(r){
        var aksi=r.status==="menunggu"
          ? '<button class="mini-btn solid" type="button" data-cair-transfer="'+esc(r.id)+'" data-cair-mitra="'+esc(r.mitra_id)+'">Sudah ditransfer</button>'+
            '<button class="mini-btn" type="button" data-cair-tolak="'+esc(r.id)+'">Tolak</button>'
          : "";
        var pemilik=mitraRows.filter(function(m){ return m.kode===r.mitra_id; })[0];
        return '<article class="oi"><div class="oi-main"><h4>'+TK.rupiah(r.jumlah)+'</h4>'+
          '<p>Mitra <b>'+esc(pemilik?pemilik.nama:r.mitra_id)+'</b> · Kode <b>'+esc(r.mitra_id)+'</b> · Status <b>'+esc(r.status)+'</b></p>'+
          (pemilik&&pemilik.whatsapp?'<p>WhatsApp mitra '+esc(pemilik.whatsapp)+'</p>':"")+
          (r.catatan?'<p>'+esc(r.catatan)+'</p>'
            :(pemilik&&(pemilik.tujuan_pencairan||pemilik.nomor_pencairan)
              ? '<p>Tujuan pencairan: <b>'+esc(((pemilik.tujuan_pencairan||"")+" "+(pemilik.nomor_pencairan||"")).trim())+'</b></p>' : ""))+
          '</div>'+
          '<div class="oi-actions">'+aksi+'</div></article>';
      }).join(""):'<p class="sub">Belum ada permintaan pencairan.</p>';
      status.textContent="";
      semuaTombolMitra();
    }).catch(function(err){
      status.textContent=err.message;
    });
  }
  function semuaTombolMitra(){
    var layanan=window.TepianKasihLayanan;
    var status=document.getElementById("adminMitraStatus");
    function ubahMitra(kode,statusBaru,pesan){
      layanan.ubahBaris("mitra","kode=eq."+encodeURIComponent(kode),{status:statusBaru})
        .then(function(){ status.textContent=pesan; muatMitraAdmin(); })
        .catch(function(err){ status.textContent=err.message; });
    }
    document.querySelectorAll("[data-mitra-setujui]").forEach(function(b){
      b.addEventListener("click",function(){
        ubahMitra(b.getAttribute("data-mitra-setujui"),"disetujui",
          "Mitra disetujui. Link promosi dan dashboard mitranya sekarang aktif.");
      });
    });
    document.querySelectorAll("[data-mitra-tolak]").forEach(function(b){
      b.addEventListener("click",function(){
        ubahMitra(b.getAttribute("data-mitra-tolak"),"ditolak","Pendaftaran mitra ditolak.");
      });
    });
    document.querySelectorAll("[data-mitra-nonaktif]").forEach(function(b){
      b.addEventListener("click",function(){
        ubahMitra(b.getAttribute("data-mitra-nonaktif"),"nonaktif","Mitra dinonaktifkan.");
      });
    });
    document.querySelectorAll("[data-cair-transfer]").forEach(function(b){
      b.addEventListener("click",function(){
        var kode=b.getAttribute("data-cair-mitra");
        layanan.ubahBaris("permintaan_pencairan","id=eq."+encodeURIComponent(b.getAttribute("data-cair-transfer")),
          {status:"ditransfer"})
        .then(function(){
          return layanan.ubahBaris("komisi",
            "mitra_id=eq."+encodeURIComponent(kode)+"&status=eq.siap",
            {status:"sudah",cair_at:new Date().toISOString()});
        })
        .then(function(){
          status.textContent="Pencairan ditandai sudah ditransfer, komisi mitra berstatus sudah dicairkan.";
          muatMitraAdmin();
        })
        .catch(function(err){ status.textContent=err.message; });
      });
    });
    document.querySelectorAll("[data-cair-tolak]").forEach(function(b){
      b.addEventListener("click",function(){
        layanan.ubahBaris("permintaan_pencairan","id=eq."+encodeURIComponent(b.getAttribute("data-cair-tolak")),
          {status:"ditolak"})
        .then(function(){ status.textContent="Permintaan pencairan ditolak."; muatMitraAdmin(); })
        .catch(function(err){ status.textContent=err.message; });
      });
    });
  }
  var mitraRefresh=document.getElementById("adminMitraRefresh");
  if(mitraRefresh) mitraRefresh.addEventListener("click",muatMitraAdmin);
  document.addEventListener("tepiankasih:admin-masuk",muatMitraAdmin);
  /* ---------- atur rekening dan QRIS tujuan pembayaran user ---------- */
  function nilaiAtur(id){
    var el=document.getElementById(id);
    return el?el.value.trim():"";
  }
  function dataAturDariForm(){
    return {
      nama_bank:nilaiAtur("aturNamaBank"),
      nomor_rekening:nilaiAtur("aturNomorRekening"),
      atas_nama:nilaiAtur("aturAtasNama"),
      qris_nama:nilaiAtur("aturQrisNama"),
      qris_url:nilaiAtur("aturQrisUrl")
    };
  }
  function pratinjauAturBayar(){
    var kotak=document.getElementById("aturPratinjau");
    if(!kotak) return;
    var d=dataAturDariForm();
    var adaBank=!!(d.nama_bank||d.nomor_rekening);
    var adaQris=!!d.qris_url;
    if(!adaBank&&!adaQris){
      kotak.innerHTML='<p class="sub">Belum ada rekening atau QRIS yang diisi. '+
        'Pembeli akan diarahkan meminta detail pembayaran ke WhatsApp admin.</p>';
      return;
    }
    kotak.innerHTML='<div class="ud-tujuan-bayar">'+
      (adaBank?'<div class="ud-tujuan-kartu"><span class="ud-tujuan-judul">Transfer ke '+
        esc(d.nama_bank||"rekening admin")+'</span>'+
        '<b class="ud-tujuan-nomor">'+esc(d.nomor_rekening||"-")+'</b>'+
        (d.atas_nama?'<span>Atas nama '+esc(d.atas_nama)+'</span>':"")+
        '</div>':"")+
      (adaQris?'<div class="ud-tujuan-kartu ud-tujuan-qris">'+
        '<span class="ud-tujuan-judul">Pindai QRIS</span>'+
        '<img src="'+esc(d.qris_url)+'" alt="Gambar QRIS pembayaran TepianKasih">'+
        (d.qris_nama?'<span>Atas nama '+esc(d.qris_nama)+'</span>':"")+
        '<span>Pindai dari aplikasi pembayaran apa pun.</span></div>':"")+
      '</div>';
  }
  function muatAturBayar(){
    var layanan=window.TepianKasihLayanan;
    var status=document.getElementById("aturStatus");
    if(!layanan||!layanan.supabaseSiap()||!document.getElementById("aturBayarForm")) return;
    layanan.pengaturanPembayaran().then(function(d){
      d=d||{};
      document.getElementById("aturNamaBank").value=d.nama_bank||"";
      document.getElementById("aturNomorRekening").value=d.nomor_rekening||"";
      document.getElementById("aturAtasNama").value=d.atas_nama||"";
      document.getElementById("aturQrisNama").value=d.qris_nama||"";
      document.getElementById("aturQrisUrl").value=d.qris_url||"";
      pratinjauAturBayar();
      if(status) status.textContent=(d.nama_bank||d.nomor_rekening||d.qris_url)
        ?"Rekening dan QRIS yang sekarang tampil ke pembeli sudah dimuat."
        :"Belum ada rekening atau QRIS tersimpan. Isi lalu tekan Simpan supaya tampil di menu bayar user.";
    }).catch(function(){
      pratinjauAturBayar();
      if(status) status.textContent=
        "Rekening dan QRIS belum bisa dimuat. Periksa koneksi, lalu buka lagi menu Atur.";
    });
  }
  var aturForm=document.getElementById("aturBayarForm");
  if(aturForm){
    ["aturNamaBank","aturNomorRekening","aturAtasNama","aturQrisNama","aturQrisUrl"]
      .forEach(function(id){
        document.getElementById(id).addEventListener("input",pratinjauAturBayar);
      });
    var aturFile=document.getElementById("aturQrisFile");
    aturFile.addEventListener("change",function(){
      var file=aturFile.files&&aturFile.files[0];
      var status=document.getElementById("aturStatus");
      if(!file) return;
      status.textContent="Mengunggah gambar QRIS…";
      window.TepianKasihLayanan.uploadFoto(file,{qris:true})
        .then(function(hasil){
          document.getElementById("aturQrisUrl").value=hasil.url;
          pratinjauAturBayar();
          status.textContent="Gambar QRIS terpasang ✓ Jangan lupa tekan Simpan rekening dan QRIS supaya tampil ke pembeli.";
        }).catch(function(err){
          status.textContent=err.message;
        }).then(function(){ aturFile.value=""; });
    });
    document.getElementById("aturQrisHapus").addEventListener("click",function(){
      document.getElementById("aturQrisUrl").value="";
      pratinjauAturBayar();
      document.getElementById("aturStatus").textContent=
        "Gambar QRIS dihapus dari isian. Tekan Simpan supaya pembeli tidak melihatnya lagi.";
    });
    aturForm.addEventListener("submit",function(e){
      e.preventDefault();
      var layanan=window.TepianKasihLayanan;
      var status=document.getElementById("aturStatus");
      var btn=document.getElementById("aturSimpanBtn");
      var d=dataAturDariForm();
      if(d.nomor_rekening&&!d.nama_bank){
        status.textContent="Isi nama bank atau e-walletnya juga ya, supaya pembeli tahu transfer ke mana.";
        document.getElementById("aturNamaBank").focus();
        return;
      }
      if(d.qris_url&&!/^https:\/\//i.test(d.qris_url)){
        status.textContent="Tautan gambar QRIS perlu diawali https://. Pasang gambarnya lewat tombol Gambar QRIS saja supaya aman.";
        document.getElementById("aturQrisUrl").focus();
        return;
      }
      btn.disabled=true; btn.textContent="Menyimpan…";
      layanan.simpanPengaturanPembayaran(d).then(function(){
        status.textContent="Rekening dan QRIS tersimpan ✓ Pembeli sekarang melihat tujuan pembayaran ini di menu bayarnya.";
        if(window.TepianKasihPopup) window.TepianKasihPopup.berhasil(
          "Rekening dan QRIS tersimpan",
          "Tujuan pembayaran yang baru sekarang tampil di menu bayar user. User yang membuka menu bayar akan melihat nama bank, nomor rekening, dan gambar QRIS ini.");
      }).catch(function(){
        status.textContent="Rekening dan QRIS belum bisa disimpan. Periksa koneksi, lalu coba lagi.";
        if(window.TepianKasihPopup) window.TepianKasihPopup.gagal(
          "Belum bisa menyimpan",
          "Rekening dan QRIS belum tersimpan. Periksa koneksi internetmu, lalu tekan Simpan lagi.");
      }).then(function(){
        btn.disabled=false; btn.textContent="Simpan rekening dan QRIS";
      });
    });
    pratinjauAturBayar();
  }
  document.addEventListener("tepiankasih:admin-masuk",muatAturBayar);
})();
