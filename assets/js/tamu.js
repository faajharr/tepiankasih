(function(){
  "use strict";
  var TK=window.TepianKasih;
  if(!TK) return;
  var MUSIC=TK.music,FEATURE_RANK=TK.featureRank,ACCOUNTS=TK.accounts;
  var esc=TK.esc,shortName=TK.shortName,formatDate=TK.formatDate,formatTime=TK.formatTime;
  var templateById=TK.templateById,activeInfo=TK.activeInfo,isActiveExpired=TK.isActiveExpired;
  var hasFeature=TK.hasFeature,displayShort=TK.displayShort,fontFamilyOf=TK.fontFamilyOf;
  var latestUcapan=TK.latestUcapan,fullNames=TK.fullNames;
  var ornamentOf=TK.ornamentOf,ornamentSVG=TK.ornamentSVG,applyColors=TK.applyColors;
  var invitationHTML=TK.invitationHTML,closingHTML=TK.closingHTML,copyText=TK.copyText;
  var downloadICS=TK.downloadICS,normalizePackageName=TK.normalizePackageName;
  var packageForRank=TK.packageForRank,safeUrl=TK.safeUrl,setText=TK.setText,uid=TK.uid;
  var slugify=TK.slugify,decodePayload=TK.decodePayload,accountBySlug=TK.accountBySlug;
  var currentDraft=TK.currentDraft,saveState=TK.saveState,tickCountdowns=TK.tickCountdowns;
  function state(){ return TK.getState(); }
  if(window.TepianKasihPopup) window.TepianKasihPopup.pantauStatus(["guestStatus"]);
  function renderDynamic(){ TK.renderDashboard(); }
  /* Link lama harus benar-benar berhenti: masa aktif habis, pembayaran
     dikembalikan menunggu, undangan disembunyikan, atau Link Khusus nama
     tamu dipakai pada paket Perunggu. Perunggu hanya boleh link polosan;
     nama tamu khusus yang dipaksakan lewat alamat langsung masuk halaman
     404. Preview admin/dashboard dan demo template tetap bisa melihat isi
     untuk memeriksa. */
  function closedReason(draft,context){
    if(!draft||!context||context.preview||context.kind==="demo") return "";
    if((context.guestName||context.linkSlug)&&
       normalizePackageName(draft.package,"Perunggu")==="Perunggu") return "khusus-perunggu";
    if(isActiveExpired(draft)) return "habis";
    if(draft.payment!=="dibayar") return "belum-lunas";
    if(!draft.published) return "sembunyi";
    return "";
  }
  function keHalaman404(){
    var tujuan=/\/assets\/[^/]*$/.test(window.location.pathname)
      ?"404.html":"assets/404.html";
    window.location.replace(new URL(tujuan,window.location.href).href);
  }
  /* Link utama undangan berbentuk /aisyah-rizky. Link Khusus nama
     tamu berbentuk /aisyah-rizky=bapak-andi-dan-keluarga. Bentuk
     kedua hanya sah untuk Perak dan Emas; pada Perunggu alamat itu
     langsung masuk halaman 404, persis seperti link yang tidak ada. */
  var SEGMEN_CADANGAN={"":1,"index.html":1,"404.html":1,"assets":1,
    "masuk":1,"daftar":1,"dashboard":1,"admin":1,"mitra":1,"demo":1,
    "lupa-kata-sandi":1,"favicon.svg":1,"robots.txt":1,"sitemap.xml":1};
  function namaDariSlugTamu(slugTamu){
    var kecil={"dan":1,"di":1,"ke":1,"dari":1,"untuk":1,"bin":1,"binti":1};
    return String(slugTamu||"").split("-").filter(Boolean).map(function(kata,i){
      if(i>0&&kecil[kata]) return kata;
      return kata.charAt(0).toUpperCase()+kata.slice(1);
    }).join(" ").slice(0,120);
  }
  function linkUtamaDariAlamat(){
    var page=document.body?document.body.getAttribute("data-page"):"";
    if(page&&page!=="landing") return null;
    var segmen=window.location.pathname.split("/").filter(function(s){ return s!==""; });
    if(segmen.length!==1) return null;
    var mentah;
    try{ mentah=decodeURIComponent(segmen[0]); }catch(e){ mentah=segmen[0]; }
    var pisah=mentah.indexOf("=");
    var slug=(pisah>=0?mentah.slice(0,pisah):mentah).trim().toLowerCase();
    var slugTamu=pisah>=0?slugify(mentah.slice(pisah+1)):"";
    if(!slug||SEGMEN_CADANGAN[slug]||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
    if(pisah>=0&&!mentah.slice(pisah+1).trim()) slugTamu="";
    return {slug:slug,slugTamu:slugTamu,
      namaTamu:slugTamu?namaDariSlugTamu(slugTamu):""};
  }
  function closedText(reason,draft){
    var active=activeInfo(draft);
    if(reason==="habis") return {title:"Masa aktif undangan sudah habis",
      body:"Terima kasih sudah berkenan membuka undangan ini. Masa aktifnya sudah berakhir, jadi isi undangan sudah ditutup. Silakan hubungi kedua mempelai untuk kabar terbaru.",
      detail:"Masa aktif berakhir pada "+active.endText+"."};
    if(reason==="belum-lunas") return {title:"Undangan belum aktif",
      body:"Undangan ini belum bisa dibuka untuk tamu karena pembayarannya belum ditandai lunas. Silakan hubungi kedua mempelai untuk kabar terbaru.",
      detail:"Link undangan baru berlaku setelah pembayaran lunas."};
    if(reason==="sembunyi") return {title:"Undangan sedang disembunyikan",
      body:"Mempelai sedang menyembunyikan undangan ini, jadi isinya belum bisa dilihat tamu. Silakan hubungi kedua mempelai untuk kabar terbaru.",
      detail:"Masa aktifnya tetap berjalan sampai "+active.endText+"."};
    return {title:"Link khusus ini sudah tidak berlaku",
      body:"Link dengan nama tamu ini sudah tidak berlaku untuk paket undangan sekarang. Silakan minta link undangan terbaru kepada kedua mempelai.",
      detail:"Link Khusus nama tamu hanya berlaku untuk paket Perak dan Emas."};
  }
  var guestOverlay=document.getElementById("guestOverlay");
  if(!guestOverlay) return;
  var lastGuestFocus=null,guestContext=null,guestRsvpChoice="",titleBeforeGuest="";

  /* ---------- musik latar ---------- */
  var musicState={ctx:null,timer:null,row:null,button:null,index:0,kind:null,audio:null};
  function stopMusic(){
    if(musicState.audio){ musicState.audio.pause(); musicState.audio=null; }
    if(musicState.timer) window.clearInterval(musicState.timer);
    musicState.timer=null;
    if(musicState.row) musicState.row.classList.remove("playing");
    if(musicState.button){
      musicState.button.setAttribute("aria-pressed","false");
      musicState.button.textContent="Putar";
    }
    musicState.row=null; musicState.button=null; musicState.kind=null;
    stopGulir();
  }
  function playNote(frequency,type){
    var ctx=musicState.ctx;
    if(!ctx) return;
    var osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.type=type; osc.frequency.value=frequency;
    gain.gain.setValueAtTime(0.0001,ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12,ctx.currentTime+0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001,ctx.currentTime+0.48);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime+0.5);
  }
  function toggleMusic(kind,row,button,statusId){
    if(musicState.button===button&&musicState.timer){
      stopMusic(); setText(statusId,"Musik dijeda."); return;
    }
    stopMusic();
    var music=MUSIC[kind]||MUSIC.tanpa;
    if(!music.notes.length){ setText(statusId,"Undangan ini dipilih tanpa musik."); return; }
    var AudioContextClass=window.AudioContext||window.webkitAudioContext;
    if(!AudioContextClass){ setText(statusId,"Perangkat ini belum bisa memutar musik."); return; }
    if(!musicState.ctx) musicState.ctx=new AudioContextClass();
    if(musicState.ctx.state==="suspended") musicState.ctx.resume();
    musicState.row=row; musicState.button=button; musicState.index=0; musicState.kind=kind;
    if(row) row.classList.add("playing");
    button.setAttribute("aria-pressed","true"); button.textContent="Jeda";
    playNote(music.notes[0],music.type);
    musicState.timer=window.setInterval(function(){
      musicState.index=(musicState.index+1)%music.notes.length;
      playNote(music.notes[musicState.index],music.type);
    },540);
    setText(statusId,"Memutar musik: "+music.title+".");
  }
  var gulirTimer=null,gulirBtn=null;
  function stopGulir(){
    if(gulirTimer) window.clearInterval(gulirTimer);
    gulirTimer=null;
    if(gulirBtn){ gulirBtn.setAttribute("aria-pressed","false"); gulirBtn.textContent="Gulir otomatis"; }
    gulirBtn=null;
  }
  function handleInvitationAction(event,draft,statusId,localRef){
    var btn=event.target.closest("[data-inv-action]");
    if(!btn||!draft) return;
    var action=btn.getAttribute("data-inv-action");
    var fiturAksi={"pilih-kado":"wishlist","konfirmasi-hadiah":"giftConfirm","gulir":"autoScroll"}[action];
    if(fiturAksi&&!hasFeature(draft,fiturAksi)){
      setText(statusId,"Fitur ini terkunci di template kategori "+normalizePackageName(draft.package,"Perunggu")+
        ". Fitur ini untuk template kategori "+packageForRank(FEATURE_RANK[fiturAksi])+".");
      return;
    }
    if(action==="musik"){
      if(safeUrl(draft.content.musicUrl)){
        if(musicState.audio&&musicState.button===btn){ stopMusic(); setText(statusId,"Musik dijeda."); return; }
        stopMusic();
        var audio=new Audio(safeUrl(draft.content.musicUrl)); audio.loop=true;
        musicState.audio=audio; musicState.button=btn; musicState.row=btn.closest("[data-music-row]");
        if(musicState.row) musicState.row.classList.add("playing");
        btn.setAttribute("aria-pressed","true"); btn.textContent="Jeda";
        audio.play().then(function(){ setText(statusId,"Memutar musik pilihanmu."); })
          .catch(function(){ stopMusic(); setText(statusId,"Musik pilihanmu belum bisa diputar dari tautan itu."); });
        return;
      }
      toggleMusic(draft.content.music,btn.closest("[data-music-row]"),btn,statusId);
    }else if(action==="kalender"){
      downloadICS(draft);
      setText(statusId,"Berkas kalender diunduh. Buka berkas itu untuk menyimpan tanggal acara.");
    }else if(action==="salin-rekening"||action==="salin-ewallet"){
      copyText(action==="salin-ewallet"?draft.content.ewalletNumber:draft.content.bankNumber).then(function(ok){
        setText(statusId,ok?"Nomor amplop digital tersalin ✓":"Nomor belum bisa disalin otomatis.");
      });
    }else if(action==="pilih-kado"){
      var kado=btn.getAttribute("data-kado");
      var namaKado=(guestContext&&guestContext.guestName)||"Tamu undangan";
      draft.wishlistChosen=draft.wishlistChosen||{};
      draft.wishlistChosen[kado]=namaKado;
      if(localRef&&localRef.draft&&localRef.draft!==draft){
        localRef.draft.wishlistChosen[kado]=namaKado; saveState();
        if(currentDraft()===localRef.draft) renderDynamic();
      }
      refreshGuestSections();
      setText(statusId,"Mencatat pilihan kado “"+kado+"”…");
      if(guestContext&&guestContext.kind==="demo"){
        setText(statusId,"Ini pratinjau: di undangan asli, kado yang kamu pilih ditandai supaya tamu lain tidak memilih yang sama.");
        return;
      }
      kirimTindakanKeDatabase("kado",kado,namaKado).then(function(tercatat){
        setText(statusId,tercatat
          ?"Kado “"+kado+"” ditandai sudah kamu pilih. Tamu lain tidak bisa memilih yang sama."
          :"Pilihan kado belum tercatat. Sampaikan pilihanmu langsung ke mempelai ya.");
      });
    }else if(action==="konfirmasi-hadiah"){
      var nama=(guestContext&&guestContext.guestName)||"Tamu undangan";
      draft.giftConfirmations=draft.giftConfirmations||[];
      if(!draft.giftConfirmations.some(function(g){ return g.name===nama; }))
        draft.giftConfirmations.push({name:nama,at:new Date().toISOString()});
      if(localRef&&localRef.draft&&localRef.draft!==draft){
        if(!localRef.draft.giftConfirmations.some(function(g){ return g.name===nama; }))
          localRef.draft.giftConfirmations.push({name:nama,at:new Date().toISOString()});
        saveState();
      }
      btn.setAttribute("aria-pressed","true");
      if(guestContext&&guestContext.kind==="demo"){
        setText(statusId,"Ini pratinjau: di undangan asli, konfirmasi kirim hadiahmu tercatat untuk mempelai.");
        return;
      }
      kirimTindakanKeDatabase("hadiah","",nama).then(function(tercatat){
        setText(statusId,tercatat
          ?"Terima kasih, konfirmasi kirim hadiahmu tercatat \u2713"
          :"Terima kasih. Sampaikan juga konfirmasinya langsung ke mempelai ya.");
      });
    }else if(action==="gulir"){
      if(gulirTimer){ stopGulir(); setText(statusId,"Gulir otomatis berhenti."); return; }
      gulirBtn=btn;
      btn.setAttribute("aria-pressed","true"); btn.textContent="Berhenti gulir";
      gulirTimer=window.setInterval(function(){
        if(guestOverlay.hidden){
          window.scrollBy(0,2);
          if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-4) stopGulir();
          return;
        }
        guestOverlay.scrollBy(0,2);
        if(guestOverlay.scrollTop+guestOverlay.clientHeight>=guestOverlay.scrollHeight-4) stopGulir();
      },30);
      setText(statusId,"Undangan bergulir sendiri. Klik lagi untuk berhenti.");
    }
  }

  /* ---------- undangan tamu dari link khusus ---------- */
  function refreshGuestSections(){
    if(!guestContext) return;
    var draft=guestContext.draft;
    var reason=closedReason(draft,guestContext);
    var expired=reason==="habis";
    var hidden=reason==="sembunyi";
    var sections=document.getElementById("guestSections");
    if(reason&&reason!=="sembunyi"){
      sections.innerHTML="";
      document.getElementById("guestClosingWrap").innerHTML="";
      document.querySelector(".guest-rsvp").hidden=true;
    }else if(hidden){
      sections.innerHTML="";
      document.getElementById("guestClosingWrap").innerHTML="";
      document.querySelector(".guest-rsvp").hidden=true;
    }else{
      sections.innerHTML=invitationHTML(draft,{forGuest:true,latestUcapan:latestUcapan(draft)});
      document.getElementById("guestClosingWrap").innerHTML=closingHTML(draft);
      document.querySelector(".guest-rsvp").hidden=draft.content.showRsvp==="tidak";
      setText("guestRsvpTitle",draft.content.rsvpTitle||"Konfirmasi kehadiran");
      setText("guestRsvpNote",draft.content.rsvpNote||"");
    }
    tickCountdowns();
  }
  function openGuestInvitation(context,opener){
    var draft=context.draft,c=draft.content,tpl=templateById(draft.templateId);
    /* Link Khusus nama tamu pada paket Perunggu yang dibuka dari alamat
       langsung masuk halaman 404, tidak menampilkan undangan sama sekali. */
    if(context.dariUrl&&closedReason(draft,context)==="khusus-perunggu"){
      keHalaman404();
      return false;
    }
    guestContext=context; guestRsvpChoice="";
    lastGuestFocus=opener||document.activeElement;
    applyColors(document.getElementById("guestCard"),draft.colors);
    var guestCard=document.getElementById("guestCard");
    guestCard.classList.toggle("terbelah",hasFeature(draft,"wide"));
    guestCard.classList.remove("terbuka");
    guestOverlay.querySelector(".guest-shell").classList.toggle("lebar",hasFeature(draft,"wide"));
    var reasonAwal=closedReason(draft,context);
    document.getElementById("guestWatermark").hidden=hasFeature(draft,"noWatermark")||!!reasonAwal;
    var namaTamuTampil=context.guestName||"Bapak/Ibu/Saudara/i";
    setText("guestBarTitle",context.guestName?"Undangan untuk "+context.guestName:"Undangan pernikahan");
    document.getElementById("guestOrn").innerHTML=ornamentSVG(ornamentOf(draft));
    guestCard.style.fontFamily=fontFamilyOf(draft);
    var coverEl=document.getElementById("guestCover");
    if(coverEl){
      var cp=TK.safeImageSrc(c.coverPhoto);
      coverEl.style.backgroundImage=cp&&!templateById(draft.templateId).tanpaWajah?"url("+cp+")":"";
      coverEl.classList.toggle("ada-foto-sampul",!!cp&&!templateById(draft.templateId).tanpaWajah);
    }
    setText("guestCoverLabel",c.coverLabel||"Undangan pernikahan");
    setText("guestGreeting",c.guestGreeting||"Kepada Yth. Bapak/Ibu/Saudara/i");
    setText("guestOpenBtn",c.openButtonText||"Buka Undangan");
    setText("guestBride",displayShort(draft,"bride"));
    setText("guestGroom",displayShort(draft,"groom"));
    setText("guestDate",formatDate(c.akadDate,true));
    setText("guestName",namaTamuTampil);
    var expired=reasonAwal==="habis";
    var active=activeInfo(draft);
    document.getElementById("guestClosedOrn").innerHTML=ornamentSVG(ornamentOf(draft));
    document.getElementById("guestClosed").hidden=!reasonAwal;
    document.getElementById("guestCover").hidden=!!reasonAwal;
    if(reasonAwal){
      var teksTutup=closedText(reasonAwal,draft);
      setText("guestClosedTitle",teksTutup.title);
      setText("guestClosedBody",teksTutup.body);
      setText("guestClosedDetail",teksTutup.detail);
    }
    var banner=document.getElementById("guestBanner");
    if(reasonAwal){
      banner.hidden=true; banner.textContent="";
    }else if(draft.payment!=="dibayar"){
      banner.hidden=false;
      banner.textContent="Pratinjau: undangan ini belum aktif karena belum ditandai lunas. Masa aktif berlaku setelah melakukan pembayaran, jadi hitung mundurnya belum berjalan.";
    }else if(!draft.published){
      banner.hidden=false;
      banner.textContent="Undangan ini sudah dibayar, tapi sedang disembunyikan oleh mempelai. Masa aktifnya tetap berjalan sampai "+active.endText+".";
    }else{
      banner.hidden=true; banner.textContent="";
    }
    setText("guestNote",reasonAwal
      ?closedText(reasonAwal,draft).title+"."
      :(context.kind==="shared"
      ?"Kabar Kehadiran dan ucapanmu tercatat untuk mempelai."
      :context.guestName?"Undangan dari Link Khusus tamu TepianKasih.":"Undangan dari link polosan TepianKasih.")+
      (hasFeature(draft,"noWatermark")?" Paket Emas tampil tanpa tulisan Dibuat dengan TepianKasih di bagian bawah."
        :" Tulisan kecil Dibuat dengan TepianKasih di bagian bawah adalah tanda paket Perunggu dan Perak."));
    refreshGuestSections();
    document.getElementById("guestBody").hidden=true;
    document.getElementById("guestWish").value="";
    var partyEl=document.getElementById("guestParty"); if(partyEl) partyEl.value="1";
    setText("guestStatus","");
    document.querySelectorAll(".guest-rsvp-btn").forEach(function(b){ b.setAttribute("aria-pressed","false"); });
    if(guestOverlay.hidden) titleBeforeGuest=document.title;
    document.title=context.guestName?"Undangan "+fullNames(draft)+" untuk "+context.guestName:"Undangan "+fullNames(draft);
    guestOverlay.hidden=false; guestOverlay.scrollTop=0;
    document.body.style.overflow="hidden";
    if(context.countOpen&&!reasonAwal&&!context.preview&&context.kind!=="demo"){
      var layananBuka=window.TepianKasihLayanan;
      var utamaBuka=linkUtamaDariAlamat();
      var slugBuka=context.serverSlug||
        new URLSearchParams(window.location.search).get("undangan")||
        (utamaBuka?utamaBuka.slug:"");
      if(layananBuka&&layananBuka.supabaseSiap()&&slugBuka)
        layananBuka.rpc("catat_buka_undangan",
          {p_slug:slugBuka,p_tamu_slug:context.linkSlug||""}).catch(function(){});
    }
    if(context.countOpen&&context.localDraft&&!reasonAwal){
      context.localDraft.opens=(context.localDraft.opens||0)+1;
      var link=context.localDraft.links.filter(function(l){ return l.slug===context.linkSlug; })[0];
      if(link){ link.opens++; link.lastOpenedAt=new Date().toISOString(); }
      saveState();
      if(currentDraft()===context.localDraft) renderDynamic();
    }
    var fokusEl=document.getElementById(reasonAwal?"guestCloseBtn":"guestOpenBtn")||document.getElementById("guestOpenBtn");
    if(fokusEl) fokusEl.focus();
  }
  function closeGuestInvitation(){
    /* halaman demo isinya hanya demo ini: Escape tidak boleh
       meninggalkan halaman kosong */
    if(guestContext&&guestContext.kind==="demo") return;
    stopMusic();
    guestOverlay.hidden=true;
    document.body.style.overflow="";
    if(titleBeforeGuest) document.title=titleBeforeGuest;
    titleBeforeGuest="";
    guestContext=null;
    /* Undangan yang dibuka langsung dari Link Khusus: bersihkan alamatnya
       supaya kembali ke halaman di bawahnya, landing, dashboard, atau admin. */
    if(window.history&&window.history.replaceState&&
       (/[?&](undangan|d|u|tamu|nama)=/.test(window.location.search)||linkUtamaDariAlamat())){
      var page=document.body?document.body.getAttribute("data-page"):"";
      window.history.replaceState(null,"",
        linkUtamaDariAlamat()?"/#beranda":
        window.location.pathname+(page==="landing"?"#beranda":""));
    }
    if(lastGuestFocus&&document.contains(lastGuestFocus)) lastGuestFocus.focus();
    /* Link tamu dibuka di halaman dashboard tanpa akun: setelah
       undangan ditutup, arahkan ke halaman masuk user, bukan
       meninggalkan halaman kosong. */
    var halaman=document.body?document.body.getAttribute("data-page"):"";
    var dash=document.getElementById("dashboardUser");
    if(halaman==="dashboard"&&dash&&dash.hidden&&!(TK.currentAccount&&TK.currentAccount()))
      window.location.href="masuk.html";
  }
  var guestCloseBtnEl=document.getElementById("guestCloseBtn");
  if(guestCloseBtnEl) guestCloseBtnEl.addEventListener("click",closeGuestInvitation);
  document.getElementById("guestOpenBtn").addEventListener("click",function(){
    if(guestContext&&closedReason(guestContext.draft,guestContext)) return;
    var body=document.getElementById("guestBody");
    body.hidden=false;
    document.getElementById("guestCard").classList.add("terbuka");
    window.setTimeout(function(){
      body.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
    },60);
  });
  document.querySelectorAll(".guest-rsvp-btn").forEach(function(button){
    button.addEventListener("click",function(){
      guestRsvpChoice=this.getAttribute("data-guest-rsvp");
      document.querySelectorAll(".guest-rsvp-btn").forEach(function(b){
        b.setAttribute("aria-pressed",b===button?"true":"false");
      });
      setText("guestStatus","Pilihan kehadiran: "+guestRsvpChoice+".");
    });
  });

  function slugUndanganKonteks(){
    var utama=linkUtamaDariAlamat();
    var slug=new URLSearchParams(window.location.search).get("undangan")||
      (utama?utama.slug:"");
    if(!slug&&guestContext&&guestContext.serverSlug) slug=guestContext.serverSlug;
    if(!slug&&guestContext&&guestContext.accountId){
      var akun=ACCOUNTS[guestContext.accountId];
      if(akun) slug=akun.slug;
    }
    return slug;
  }
  function idUndanganKonteks(){
    if(guestContext&&guestContext.serverId) return Promise.resolve(guestContext.serverId);
    var layanan=window.TepianKasihLayanan,slug=slugUndanganKonteks();
    if(!layanan||!layanan.supabaseSiap()||!slug) return Promise.resolve(null);
    return layanan.undanganDariSlug(slug).then(function(row){
      return row?row.id:null;
    }).catch(function(){ return null; });
  }
  /* Pilihan kado dan konfirmasi hadiah tamu tercatat di database
     mempelai, bukan hanya di perangkat tamu. */
  function kirimTindakanKeDatabase(kind,item,nama){
    var layanan=window.TepianKasihLayanan;
    if(!layanan||!layanan.supabaseSiap()) return Promise.resolve(false);
    return idUndanganKonteks().then(function(undanganId){
      if(!undanganId) return false;
      return layanan.simpanBaris("tindakan_tamu",
        {undangan_id:undanganId,kind:kind,item:String(item||"").slice(0,120),
         nama:String(nama||"Tamu undangan").slice(0,120)})
        .then(function(){ return true; });
    }).catch(function(){ return false; });
  }
  /* Kabar Kehadiran tamu dikirim ke database mempelai lewat slug
     undangan di alamat link. */
  function kirimKabarKeDatabase(nama,status,pesan,partySize){
    var layanan=window.TepianKasihLayanan;
    if(!layanan||!layanan.supabaseSiap()) return Promise.resolve(false);
    return idUndanganKonteks().then(function(undanganId){
      if(!undanganId) return false;
      return layanan.simpanBaris("kabar_kehadiran",{
        undangan_id:undanganId,nama:nama,status:status,pesan:pesan,party_size:partySize
      }).then(function(){ return true; });
    }).catch(function(){ return false; });
  }
  document.getElementById("guestSendBtn").addEventListener("click",function(){
    if(guestContext&&guestContext.kind==="demo"){
      setText("guestStatus","Ini pratinjau template, Kabar Kehadiran tidak dikirim. Di undangan asli, kabar dan ucapanmu langsung tercatat untuk mempelai.");
      return;
    }
    if(guestContext&&closedReason(guestContext.draft,guestContext)){
      setText("guestStatus","Undangan ini sedang tertutup untuk tamu, Kabar Kehadiran dan ucapan belum bisa dikirim.");
      return;
    }
    var wish=document.getElementById("guestWish").value.trim();
    if(!guestRsvpChoice&&!wish){
      setText("guestStatus","Pilih kehadiran atau tulis ucapan dulu ya.");
      return;
    }
    if(guestContext&&guestContext.localDraft){
      var draft=guestContext.localDraft;
      var statusMap={"Hadir":"ya","Masih ragu":"ragu","Tidak hadir":"tidak"};
      var partyEl2=document.getElementById("guestParty");
      var partySize=partyEl2?Math.min(20,Math.max(1,parseInt(partyEl2.value,10)||1)):1;
      var namaKabar=guestContext.guestName||"Tamu link polosan";
      var existing=draft.rsvp.filter(function(r){ return r.name===namaKabar; })[0];
      if(existing){
        if(guestRsvpChoice) existing.status=statusMap[guestRsvpChoice];
        existing.partySize=partySize; existing.createdAt=new Date().toISOString();
        if(wish){ existing.message=wish; existing.hidden=false; }
      }else{
        draft.rsvp.unshift({id:uid("rsvp"),name:namaKabar,
          status:statusMap[guestRsvpChoice]||"ragu",message:wish,hidden:false,
          partySize:partySize,createdAt:new Date().toISOString()});
      }
      var pilihanLokal=guestRsvpChoice;
      saveState();
      if(currentDraft()===draft) renderDynamic();
      refreshGuestSections();
      document.getElementById("guestWish").value="";
      guestRsvpChoice="";
      document.querySelectorAll(".guest-rsvp-btn").forEach(function(b){ b.setAttribute("aria-pressed","false"); });
      kirimKabarKeDatabase(namaKabar,statusMap[pilihanLokal]||"ragu",wish,partySize);
      setText("guestStatus","Terima kasih. Kabar Kehadiran dan ucapanmu terkirim ke mempelai ✓");
    }else{
      var statusMap2={"Hadir":"ya","Masih ragu":"ragu","Tidak hadir":"tidak"};
      var partyEl3=document.getElementById("guestParty");
      var partySize2=partyEl3?Math.min(20,Math.max(1,parseInt(partyEl3.value,10)||1)):1;
      var namaTamu=(guestContext&&guestContext.guestName)||"Tamu undangan";
      var pilihan=guestRsvpChoice;
      document.getElementById("guestWish").value="";
      guestRsvpChoice="";
      document.querySelectorAll(".guest-rsvp-btn").forEach(function(b){ b.setAttribute("aria-pressed","false"); });
      setText("guestStatus","Mengirim Kabar Kehadiran…");
      kirimKabarKeDatabase(namaTamu,statusMap2[pilihan]||"ragu",wish,partySize2)
        .then(function(terkirim){
          setText("guestStatus",terkirim
            ?"Terima kasih. Kabar Kehadiran dan ucapanmu terkirim ke mempelai ✓"
            :"Terima kasih. Kabar Kehadiranmu belum bisa terkirim dari link ini, sampaikan langsung ke mempelai ya.");
        });
    }
  });
  document.getElementById("guestSections").addEventListener("click",function(e){
    if(!guestContext) return;
    handleInvitationAction(e,guestContext.draft,"guestStatus",
      guestContext.localDraft?{draft:guestContext.localDraft,guestName:guestContext.guestName}:null);
  });
  document.addEventListener("keydown",function(event){
    if(event.key==="Escape"){
      if(!guestOverlay.hidden){ closeGuestInvitation(); return; }
      return;
    }
    if(event.key!=="Tab") return;
    var overlay=!guestOverlay.hidden?guestOverlay:null;
    if(!overlay) return;
    var focusables=Array.prototype.filter.call(
      overlay.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'),
      function(el){ return !el.hidden&&el.offsetParent!==null; });
    if(!focusables.length) return;
    var first=focusables[0],last=focusables[focusables.length-1];
    if(event.shiftKey&&document.activeElement===first){ event.preventDefault(); last.focus(); }
    else if(!event.shiftKey&&document.activeElement===last){ event.preventDefault(); first.focus(); }
  });

  TK.stopMusic=stopMusic;
  TK.handleInvitationAction=handleInvitationAction;
  TK.closeGuestInvitation=closeGuestInvitation;
  TK.registerGuestOpener(openGuestInvitation);
  TK.onActiveTick(function(){
    if(guestContext&&closedReason(guestContext.draft,guestContext)){
      var closed=document.getElementById("guestClosed");
      if(closed&&closed.hidden){
        var closedContext={};
        Object.keys(guestContext).forEach(function(k){ closedContext[k]=guestContext[k]; });
        closedContext.countOpen=false;
        openGuestInvitation(closedContext,lastGuestFocus);
      }else if(closed&&!closed.hidden){
        setText("guestClosedDetail",closedText(closedReason(guestContext.draft,guestContext),guestContext.draft).detail);
      }
    }
  });

  /* Link Khusus yang dibuka langsung menampilkan undangan tamu,
     lengkap dengan nama tamunya, bukan landing polos. */
  function openGuestFromUrl(){
    if(!guestOverlay.hidden) return;
    var params=new URLSearchParams(window.location.search);
    var utama=linkUtamaDariAlamat();
    if(!(utama||params.get("u")||params.get("d")||params.get("undangan")||params.get("tamu")||params.get("nama")||window.location.hash==="#undangan-tamu")) return;
    var slug=params.get("undangan")||(utama?utama.slug:"");
    var namaDariAlamat=params.get("nama")||(utama?utama.namaTamu:"");
    var slugTamuDariAlamat=params.get("tamu")?slugify(params.get("tamu")):
      (utama?utama.slugTamu:"");
    var layanan=window.TepianKasihLayanan;
    if(slug&&layanan&&layanan.supabaseSiap()){
      /* Link resmi: isi undangan dibaca dari database, jadi selalu
         terbaru. Undangan yang disembunyikan, belum lunas, atau masa
         aktifnya habis tidak terbaca tamu dan tampil tertutup. */
      layanan.undanganDariSlug(slug).then(function(row){
        if(!guestOverlay.hidden) return;
        if(row){
          return Promise.all([
            layanan.ambilBaris("kabar_kehadiran",
              "undangan_id=eq."+row.id+"&hidden=eq.false&select=*&order=created_at.desc&limit=50")
              .catch(function(){ return []; }),
            layanan.ambilBaris("tindakan_tamu",
              "undangan_id=eq."+row.id+"&select=*&order=created_at.asc")
              .catch(function(){ return []; })
          ]).then(function(hasil){
            if(!guestOverlay.hidden) return;
            var draftDb=TK.draftDariBaris(row,{kabar:hasil[0],tindakan:hasil[1]});
            openGuestInvitation({kind:"shared",dariUrl:true,draft:draftDb,guestName:namaDariAlamat,
              linkSlug:slugTamuDariAlamat,
              serverId:row.id,serverSlug:row.slug,countOpen:true},null);
          });
        }
        /* Tambahan nama tamu yang dipaksakan pada undangan yang
           tidak terbaca tamu, termasuk Perunggu yang sedang tertutup,
           langsung masuk 404. Link utama polosan tetap tampil
           tertutup seperti sebelumnya. */
        if(utama&&utama.slugTamu){ keHalaman404(); return null; }
        /* link lama tidak terbaca dari database: tertutup untuk tamu */
        var sharedTutup=decodePayload(params.get("u")||params.get("d")||"");
        var draftTutup=sharedTutup||TK.blankDraft();
        draftTutup.payment="menunggu"; draftTutup.published=false;
        openGuestInvitation({kind:"shared",dariUrl:true,draft:draftTutup,
          guestName:namaDariAlamat||(sharedTutup&&sharedTutup.guestName)||"",
          linkSlug:slugTamuDariAlamat,
          serverSlug:slug,countOpen:false},null);
        return null;
      }).catch(function(){
        /* jaringan gagal: pakai isi terbawa di link lama bila ada */
        if(guestOverlay.hidden) openGuestFromPayload(params);
      });
      return;
    }
    openGuestFromPayload(params);
  }
  function openGuestFromPayload(params){
    var utama=linkUtamaDariAlamat();
    var shared=decodePayload(params.get("u")||params.get("d")||"");
    var account=accountBySlug(params.get("undangan")||(utama?utama.slug:""))||
      (shared&&shared.accountId?ACCOUNTS[shared.accountId]:null);
    var guestName=params.get("nama")||(utama?utama.namaTamu:"")||
      (shared&&shared.guestName)||"";
    var linkSlug=params.get("tamu")?slugify(params.get("tamu")):
      (utama&&utama.slugTamu?utama.slugTamu:(shared&&shared.guestSlug)||"");
    var localOrder=shared&&shared.orderId
      ?state().orders.filter(function(o){ return o.id===shared.orderId; })[0]:null;
    if(account&&state().accounts[account.id]&&
       ((linkSlug&&state().accounts[account.id].links.some(function(l){ return l.slug===linkSlug; }))||
        (shared&&(parseInt(state().accounts[account.id].rev,10)||0)>(shared.rev||0)))){
      var localDraft=state().accounts[account.id];
      openGuestInvitation({kind:"account",dariUrl:true,id:account.id,accountId:account.id,draft:localDraft,localDraft:localDraft,
        guestName:guestName,linkSlug:linkSlug,countOpen:true},null);
    }else if(localOrder&&shared&&(parseInt(localOrder.rev,10)||0)>(shared.rev||0)){
      openGuestInvitation({kind:"order",dariUrl:true,id:localOrder.id,draft:TK.orderDraftLike(localOrder),
        localDraft:localOrder,guestName:guestName,linkSlug:linkSlug,countOpen:true},null);
    }else if(shared){
      openGuestInvitation({kind:"shared",dariUrl:true,draft:shared,guestName:guestName,linkSlug:linkSlug,countOpen:true},null);
    }else if(account&&state().accounts[account.id]){
      var fallback=state().accounts[account.id];
      openGuestInvitation({kind:"account",dariUrl:true,id:account.id,accountId:account.id,draft:fallback,localDraft:fallback,
        guestName:guestName,linkSlug:linkSlug,countOpen:false},null);
    }
  }
  openGuestFromUrl();
  /* halaman yang kembali dari cache tombol kembali tetap membuka undangan */
  window.addEventListener("pageshow",openGuestFromUrl);
})();
