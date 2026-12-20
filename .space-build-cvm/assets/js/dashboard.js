(function(){
  "use strict";
  var TK=window.TepianKasih;
  if(!TK) return;
  var ACCOUNTS=TK.accounts,TEMPLATES=TK.templates,PACKAGES=TK.packages,PRESETS=TK.presets;
  var FEATURE_RANK=TK.featureRank,STATUS_LABEL=TK.statusLabel,PAYMENT_LABEL=TK.paymentLabel,MONTHS=TK.months;
  var clone=TK.clone,esc=TK.esc,shortName=TK.shortName,formatDate=TK.formatDate,formatTime=TK.formatTime;
  var templateById=TK.templateById,templateForPackage=TK.templateForPackage;
  var normalizePackageName=TK.normalizePackageName,packageRank=TK.packageRank,packageForRank=TK.packageForRank;
  var activeInfo=TK.activeInfo,isActiveExpired=TK.isActiveExpired,statusKey=TK.statusKey;
  var contrastColor=TK.contrastColor,validDateTime=TK.validDateTime,tickCountdowns=TK.tickCountdowns;
  var hasFeature=TK.hasFeature,linkAllowed=TK.linkAllowed,applyColors=TK.applyColors;
  var ornamentSVG=TK.ornamentSVG,ornamentOf=TK.ornamentOf,fontFamilyOf=TK.fontFamilyOf;
  var displayShort=TK.displayShort,invitationHTML=TK.invitationHTML,closingHTML=TK.closingHTML;
  var fullNames=TK.fullNames,locationSummary=TK.locationSummary;
  var guestUrl=TK.guestUrl,waText=TK.waText,copyText=TK.copyText,downloadFile=TK.downloadFile;
  var toCSV=TK.toCSV,uid=TK.uid,slugify=TK.slugify,normalizeHex=TK.normalizeHex;
  var safeImageSrc=TK.safeImageSrc,setText=TK.setText,limitText=TK.limitText;
  var currentAccount=TK.currentAccount,currentDraft=TK.currentDraft,saveState=TK.saveState;
  var addGuestLinks=TK.addGuestLinks,guestRows=TK.guestRows,rsvpRows=TK.rsvpRows;
  var helpKindLabel=TK.helpKindLabel;
  var state=TK.getState();
  function refreshState(){ state=TK.getState(); }
  function stopMusic(){ if(TK.stopMusic) TK.stopMusic(); }
  function openGuestInvitation(context,opener){ return TK.openGuestInvitation(context,opener); }
  var dashboard=document.getElementById("dashboardUser");
  if(!dashboard) return;
  if(window.TepianKasihPopup) window.TepianKasihPopup.pantauStatus([
    "udTemplateStatus","udColorStatus","udGuestStatus","udBulkStatus",
    "udRsvpStatus","udHelpStatus","udPaymentStatus","udGalleryStatus",
    "udDraftStatus","onboardStatus","guestStatus"]);

  /* Setiap tab dashboard adalah halaman sendiri: hanya halaman tab terpilih yang tampil. */
  var currentUdPage="undangan";
  var UD_PAGE_OF={udSummaryCard:"undangan",udTemplateCard:"edit",udEditCard:"edit",
    udColorCard:"edit",udPreviewCard:"preview",udPaymentCard:"preview",
    udGuestCard:"link",udRsvpCard:"rsvp",udHelpCard:"bantuan"};
  var UD_PAGE_TITLES={undangan:"Undangan",edit:"Edit",preview:"Pratinjau",
    link:"Link",rsvp:"Kabar Kehadiran",bantuan:"Bantuan"};
  function dashboardTitle(page){
    return "Dashboard Undanganmu TepianKasih: "+(UD_PAGE_TITLES[page]||UD_PAGE_TITLES.undangan);
  }
  function placePreviewCard(){
    var card=document.getElementById("udPreviewCard");
    var slotPage=document.getElementById("udPreviewSlotPage");
    if(!card||!slotPage) return;
    /* Preview hanya tinggal di halaman Preview, di semua lebar layar. */
    if(card.parentNode!==slotPage) slotPage.appendChild(card);
  }
  function showUdPage(page,options){
    options=options||{};
    if(!document.querySelector('[data-ud-page="'+page+'"]')) page="undangan";
    currentUdPage=page;
    document.querySelectorAll("[data-ud-page]").forEach(function(el){
      el.hidden=el.getAttribute("data-ud-page")!==page;
    });
    document.querySelectorAll("[data-ud-menu]").forEach(function(b){
      b.setAttribute("aria-current",b.getAttribute("data-ud-menu")===page?"true":"false");
    });
    placePreviewCard();
    var fab=document.getElementById("udPreviewFab");
    var panel=document.getElementById("udPreviewPanel");
    if(fab){ fab.classList.toggle("tersembunyi",page!=="edit"); fab.setAttribute("aria-expanded","false"); }
    if(panel) panel.hidden=true;
    if(currentAccount())
      document.title=dashboardTitle(page);
    ["udTemplateStatus","udColorStatus","udGuestStatus","udBulkStatus","udRsvpStatus","udHelpStatus","udPaymentStatus","udPreviewStatus","udGalleryStatus"].forEach(function(id){ setText(id,""); });
    if(page==="edit"){
      goEditStep(options.editStep||1,{scroll:false,focus:false});
      if(typeof autoGrowAll==="function") window.requestAnimationFrame(autoGrowAll);
    }
    if(options.scroll!==false) window.scrollTo({top:0,behavior:"instant"});
  }
  function scrollToPart(id,options){
    options=options||{};
    var page=UD_PAGE_OF[id];
    var behavior=window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth";
    if(page==="edit"){
      /* masuk menu Edit selalu mulai dari langkah pertama, kecuali
         diarahkan ke langkah tertentu, misalnya kolom yang masih kosong */
      showUdPage("edit",{scroll:false,editStep:options.editStep||(id==="udColorCard"?7:1)});
      var tujuan=id==="udColorCard"?document.getElementById(id):document.getElementById("udWizardCard");
      if(tujuan) tujuan.scrollIntoView({behavior:behavior,block:"start"});
      return;
    }
    if(page) showUdPage(page,{scroll:false});
    var el=document.getElementById(id);
    if(el) el.scrollIntoView({behavior:behavior,block:"start"});
  }
  function setActiveMenu(id){
    var page=UD_PAGE_OF[id]||id;
    document.querySelectorAll("[data-ud-menu]").forEach(function(b){
      b.setAttribute("aria-current",b.getAttribute("data-ud-menu")===page?"true":"false");
    });
  }

  /* Panduan edit langkah demi langkah: memilih menu Edit langsung
     diarahkan dari langkah pertama sampai akhir, satu langkah setiap
     kali. Tombol langkah tetap bisa ditekan untuk kembali ke bagian
     mana pun, dan langkah yang boleh dilewati ditandai dengan jelas. */
  var EDIT_STEPS=[
    {title:"Pilih template",desc:"Klik template yang paling cocok. Paket, harga, dan masa aktif mengikuti kategori template ini, tidak ada pilihan paket terpisah."},
    {title:"Data mempelai",desc:"Tulis nama kedua mempelai, nama orang tua, dan ayat atau doa pembuka."},
    {title:"Tanggal & tempat acara",desc:"Atur tanggal, jam, dan tempat akad serta resepsi. Hitung mundur pernikahan mengikuti tanggal dan jam acara yang kamu atur di sini, jadi tidak perlu diatur terpisah."},
    {title:"Sampul & foto",desc:"Atur tulisan di sampul, sapaan untuk tamu, foto mempelai, dan galeri foto. Langkah ini boleh dilewati bila belum punya foto."},
    {title:"Cerita & teks undangan",desc:"Tulis teks pembuka, kisah cinta, keterangan Kabar Kehadiran, dan teks penutup. Isi awalnya sudah disiapkan, tinggal disesuaikan."},
    {title:"Amplop digital & kado",desc:"Isi nomor rekening atau e-wallet dan daftar kado anti-dobel. Langkah ini boleh dilewati bila tidak ingin menampilkan amplop digital."},
    {title:"Musik & tampilan",desc:"Pilih musik latar, bagian undangan yang ditampilkan, video, siaran langsung, warna, gaya huruf, dan ornamen."},
    {title:"Selesai & pratinjau",desc:"Periksa ringkasannya. Kalau sudah pas, lihat pratinjau seperti yang akan dibuka tamu, lalu lanjut ke pembayaran."}
  ];
  var currentEditStep=1,wizardSummaryHTML="";
  function editStepStatus(draft,n){
    var c=draft?draft.content:{};
    function done(note){ return {done:true,optional:false,note:note}; }
    function kurang(note){ return {done:false,optional:false,note:note}; }
    function lewati(note){ return {done:false,optional:true,note:note}; }
    if(n===1) return draft&&draft.templateChosen
      ?done("Template "+templateById(draft.templateId).name+" dipilih, paket "+draft.package+" "+PACKAGES[draft.package].priceText+".")
      :kurang("Template belum dipilih. Klik template yang paling cocok.");
    if(n===2){
      var m2=[];
      if(!c.bride||!c.bride.trim()) m2.push("nama mempelai perempuan");
      if(!c.groom||!c.groom.trim()) m2.push("nama mempelai laki-laki");
      return m2.length?kurang("Yang masih kurang: "+m2.join(" dan ")+".")
        :done("Nama mempelai sudah terisi: "+fullNames(draft)+".");
    }
    if(n===3){
      var m3=[];
      if(!c.akadDate) m3.push("tanggal akad");
      if(!(c.akadVenue||"").trim()&&!(c.resepsiVenue||"").trim()) m3.push("nama lokasi acara");
      if(!(c.akadCity||"").trim()&&!(c.resepsiCity||"").trim()) m3.push("kota acara");
      return m3.length?kurang("Yang masih kurang: "+m3.join(", ")+".")
        :done("Acara "+formatDate(c.akadDate,true)+" di "+locationSummary(draft)+". Hitung mundur mengikuti tanggal dan jam ini.");
    }
    if(n===4) return (draft&&(draft.gallery.length||c.coverPhoto||c.bridePhoto||c.groomPhoto))
      ?done("Foto sampul atau galeri sudah ada.")
      :lewati("Belum ada foto. Boleh dilewati, bisa ditambah lagi nanti.");
    if(n===5) return (c.opening&&c.opening.trim()&&c.closing&&c.closing.trim())
      ?done("Teks pembuka dan penutup sudah ada, tinggal disesuaikan.")
      :lewati("Teks undangan masih kosong. Boleh dilewati dulu.");
    if(n===6) return c.bankNumber&&c.bankNumber.trim()
      ?done("Amplop digital terisi: "+(c.bankName||"rekening")+" atas nama "+(c.bankHolder||"mempelai")+".")
      :lewati("Amplop digital belum diisi. Boleh dilewati bila tidak ingin menampilkannya.");
    if(n===7) return done("Musik, warna, huruf, dan ornamen sudah disiapkan, bisa disesuaikan di sini.");
    var wajibLengkap=[1,2,3].every(function(k){ return editStepStatus(draft,k).done; });
    return wajibLengkap?done("Semua yang wajib sudah lengkap. Undangan siap dilihat pratinjaunya.")
      :kurang("Masih ada yang kurang di langkah sebelumnya. Kamu tetap bisa melihat pratinjau.");
  }
  function buildWizardSteps(){
    var wrap=document.getElementById("udWizardSteps");
    if(!wrap||wrap.children.length) return;
    EDIT_STEPS.forEach(function(step,i){
      var b=document.createElement("button");
      b.type="button"; b.className="ud-wizard-step";
      b.setAttribute("data-wizard-step",String(i+1));
      b.innerHTML='<span class="ud-wizard-no" aria-hidden="true">'+(i+1)+'</span>'+
        '<span><b>'+esc(step.title)+'</b><small></small></span>';
      b.addEventListener("click",function(){
        goEditStep(i+1,{scroll:true,focus:true});
      });
      wrap.appendChild(b);
    });
    var back=document.getElementById("udWizardBack"),next=document.getElementById("udWizardNext");
    if(back) back.addEventListener("click",function(){
      if(currentEditStep>1) goEditStep(currentEditStep-1,{scroll:true,focus:true});
    });
    if(next) next.addEventListener("click",function(){
      if(currentEditStep>=EDIT_STEPS.length) showUdPage("preview");
      else goEditStep(currentEditStep+1,{scroll:true,focus:true});
    });
  }
  function renderWizard(){
    buildWizardSteps();
    var draft=currentDraft(),n=currentEditStep,step=EDIT_STEPS[n-1];
    setText("udWizardProgressText","Langkah "+n+" dari "+EDIT_STEPS.length+": "+step.title);
    var fill=document.getElementById("udWizardBarFill");
    if(fill) fill.style.width=(n/EDIT_STEPS.length*100)+"%";
    setText("udWizardDesc",step.desc);
    document.querySelectorAll("[data-wizard-step]").forEach(function(b){
      var k=parseInt(b.getAttribute("data-wizard-step"),10);
      var st=draft?editStepStatus(draft,k):{done:false,optional:false};
      b.classList.toggle("selesai",!!st.done);
      if(k===n) b.setAttribute("aria-current","step"); else b.removeAttribute("aria-current");
      var no=b.querySelector(".ud-wizard-no");
      if(no) no.textContent=st.done?"\u2713":String(k);
      var small=b.querySelector("small");
      if(small) small.textContent=(k===n?"Sekarang \u00b7 ":"")+
        (st.done?"Sudah lengkap":st.optional?"Boleh dilewati":"Belum lengkap");
      b.setAttribute("aria-label","Langkah "+k+": "+EDIT_STEPS[k-1].title+
        (k===n?", langkah yang sedang dibuka":st.done?", sudah lengkap":st.optional?", boleh dilewati":", belum lengkap"));
    });
    var back=document.getElementById("udWizardBack"),next=document.getElementById("udWizardNext");
    if(back){
      back.disabled=n<=1;
      back.textContent=n>1?"Kembali: "+EDIT_STEPS[n-2].title:"Kembali";
    }
    if(next) next.textContent=n>=EDIT_STEPS.length?"Selesai, lihat pratinjau":"Lanjut: "+EDIT_STEPS[n].title;
    var stNow=draft?editStepStatus(draft,n):{done:false,optional:false};
    setText("udWizardNavNote",n>=EDIT_STEPS.length
      ?(stNow.done?"Sudah lengkap. Lihat pratinjau untuk memeriksa hasil akhirnya sebelum lanjut bayar."
        :"Masih ada yang kurang, lihat ringkasan di atas. Kamu tetap bisa melihat pratinjau.")
      :stNow.optional?"Langkah ini boleh dilewati. Tekan Lanjut untuk ke langkah berikutnya."
      :stNow.done?"Langkah ini sudah lengkap. Tekan Lanjut untuk ke langkah berikutnya."
      :"Belum lengkap tidak apa-apa, bisa dilengkapi lagi nanti. Tekan Lanjut bila mau jalan terus.");
    renderWizardSummary(draft);
  }
  function renderWizardSummary(draft){
    var box=document.getElementById("udWizardSummary");
    if(!box||!draft) return;
    var tpl=templateById(draft.templateId),c=draft.content;
    var wajibLengkap=[1,2,3].every(function(k){ return editStepStatus(draft,k).done; });
    var html="<h4>"+(wajibLengkap?"Undanganmu sudah lengkap":"Periksa lagi sebelum selesai")+"</h4>"+
      "<p>Template "+esc(tpl.name)+" \u00b7 Paket "+esc(draft.package)+" "+esc(PACKAGES[draft.package].priceText)+
      " \u00b7 "+esc(fullNames(draft))+" \u00b7 "+esc(formatDate(c.akadDate,true))+"</p>";
    for(var k=1;k<EDIT_STEPS.length;k++){
      var st=editStepStatus(draft,k);
      html+='<div class="ud-wizard-summary-row'+(st.done?" selesai":"")+'">'+
        '<span class="ud-wizard-no" aria-hidden="true">'+(st.done?"\u2713":k)+'</span>'+
        '<span><b>Langkah '+k+": "+esc(EDIT_STEPS[k-1].title)+"</b><small>"+esc(st.note)+"</small></span>"+
        '<button class="mini-btn" type="button" data-wizard-goto="'+k+'">'+
        (st.done||st.optional?"Buka langkah ini":"Lengkapi")+"</button></div>";
    }
    if(html===wizardSummaryHTML) return;
    wizardSummaryHTML=html;
    box.innerHTML=html;
    box.querySelectorAll("[data-wizard-goto]").forEach(function(b){
      b.addEventListener("click",function(){
        goEditStep(parseInt(b.getAttribute("data-wizard-goto"),10),{scroll:true,focus:true});
      });
    });
  }
  function goEditStep(n,options){
    options=options||{};
    n=Math.max(1,Math.min(EDIT_STEPS.length,parseInt(n,10)||1));
    currentEditStep=n;
    document.querySelectorAll("[data-edit-step]").forEach(function(el){
      el.hidden=parseInt(el.getAttribute("data-edit-step"),10)!==n;
    });
    var grid=document.getElementById("udEditGrid");
    if(grid) grid.hidden=n===1;
    var awal=document.getElementById("udAwalGrid");
    if(awal) awal.hidden=!(n===2||n===3||n===5);
    renderWizard();
    if(n>1&&typeof autoGrowAll==="function") window.requestAnimationFrame(autoGrowAll);
    if(options.scroll!==false){
      var card=document.getElementById("udWizardCard");
      if(card) card.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
    }
    if(options.focus){
      var title=document.getElementById("udWizardTitle");
      if(title) title.focus({preventScroll:true});
    }
  }
  function editStepOf(el){
    var host=el&&el.closest?el.closest("[data-edit-step]"):null;
    return host?parseInt(host.getAttribute("data-edit-step"),10)||1:1;
  }

  /* Pilihan dari katalog atau halaman harga terbawa ke dashboard:
     disimpan sebentar di browser ini sampai user masuk, lalu langsung
     terpasang. Tanpa pilihan, user diarahkan memilih template dulu
     setelah melengkapi data mempelai, sebelum mengedit. */
  var PENDING_CHOICE_KEY="tepiankasih-template-pilihan-v1";
  var choiceMessage="",pendingLockTemplate=null;
  function readPendingChoice(){
    try{
      var v=JSON.parse(localStorage.getItem(PENDING_CHOICE_KEY)||"null");
      if(!v||typeof v!=="object") return null;
      if(v.templateId&&TEMPLATES.some(function(t){ return t.id===v.templateId; })) return v;
      if(v.package&&PACKAGES[v.package]) return v;
    }catch(e){}
    return null;
  }
  function clearPendingChoice(){
    try{ localStorage.removeItem(PENDING_CHOICE_KEY); }catch(e){}
  }
  (function captureChoiceFromUrl(){
    var params=new URLSearchParams(window.location.search);
    var pilih=params.get("pilih"),paket=params.get("paket");
    try{
      if(pilih&&TEMPLATES.some(function(t){ return t.id===pilih; }))
        localStorage.setItem(PENDING_CHOICE_KEY,JSON.stringify({templateId:pilih,at:Date.now()}));
      else if(paket&&PACKAGES[paket])
        localStorage.setItem(PENDING_CHOICE_KEY,JSON.stringify({package:paket,at:Date.now()}));
    }catch(e){}
    if(pilih||paket){
      params.delete("pilih"); params.delete("paket");
      var qs=params.toString();
      try{ window.history.replaceState(null,"",window.location.pathname+(qs?"?"+qs:"")+window.location.hash); }catch(e){}
    }
  })();
  function applyPendingChoice(){
    var draft=currentDraft(),pending=readPendingChoice();
    choiceMessage="";
    if(!draft||!pending) return;
    clearPendingChoice();
    if(!pending.templateId){
      /* tautan lama ?paket= tidak memasang paket terpisah: paket hanya
         mengikuti template, jadi user diarahkan memilih template */
      choiceMessage="Paket selalu mengikuti kategori template yang dipilih. Pilih template kategori "+
        pending.package+" ("+PACKAGES[pending.package].priceText+") supaya paketmu "+pending.package+".";
      return;
    }
    var tpl=templateById(pending.templateId);
    var lunasBerjalan=draft.payment==="dibayar"&&!isActiveExpired(draft);
    if(lunasBerjalan&&packageRank(tpl.package)!==packageRank(draft.package)){
      /* paket yang sudah lunas dan masa aktifnya berjalan tidak berubah
         diam diam, naik maupun turun: template pilihan belum dipasang,
         jadi paket tetap sama dengan kategori template yang terpasang */
      if(packageRank(tpl.package)>packageRank(draft.package)) pendingLockTemplate=tpl;
      choiceMessage="Template "+tpl.name+" kategori "+tpl.package+" ("+PACKAGES[tpl.package].priceText+
        ") pilihanmu belum terpasang karena paket "+draft.package+" kamu sudah lunas dan masa aktifnya masih berjalan. "+
        "Paket selalu mengikuti kategori template, jadi template dan paketmu tidak berubah diam-diam."+
        (packageRank(tpl.package)<packageRank(draft.package)
          ?" Hubungi admin TepianKasih bila ingin membahas turun ke template kategori "+tpl.package+".":"");
      return;
    }
    if(isActiveExpired(draft)&&packageRank(tpl.package)!==packageRank(draft.package)){
      /* masa aktif lama habis: paket ikut kategori template pilihan,
         pembayaran mulai lagi dari menunggu */
      draft.payment="menunggu"; draft.published=false;
      draft.paidAmount=0; draft.paidPackage="";
      draft.activeStartedAt=""; draft.activeEndsAt="";
      draft.activePackageMonths=0; draft.activePendingUpgrade=false;
      draft.package=tpl.package;
    }else if(applyPackageChange(draft,tpl.package)===null){
      choiceMessage="Template "+tpl.name+" kategori "+tpl.package+" pilihanmu belum terpasang. "+
        packageRejectReason(draft,tpl.package);
      return;
    }
    draft.templateId=tpl.id; draft.colors=clone(tpl.colors); draft.templateChosen=true;
    draft.package=tpl.package;
    TK.bumpRev(draft); saveState();
    choiceMessage="Template "+tpl.name+" pilihanmu dari katalog sudah terpasang. Paketmu mengikuti kategori template ini: "+
      tpl.package+" "+PACKAGES[tpl.package].priceText+", masa aktif "+PACKAGES[tpl.package].activeMonths+
      " bulan setelah pembayaran lunas.";
  }
  function afterOnboardRoute(){
    var draft=currentDraft();
    if(!draft) return;
    if(pendingLockTemplate){
      var tpl=pendingLockTemplate; pendingLockTemplate=null;
      showUdPage("edit",{scroll:false});
      showTemplateLock(tpl);
      return;
    }
    if(!draft.templateChosen){
      showUdPage("edit",{scroll:false});
      var card=document.getElementById("udTemplateCard");
      if(card) card.scrollIntoView({behavior:"auto",block:"start"});
      setText("udTemplateStatus",(choiceMessage?choiceMessage+" ":"")+
        "Kamu akan dipandu edit langkah demi langkah dari sini sampai selesai. Langkah pertama: pilih template yang paling cocok, lalu tekan Lanjut.");
      var first=document.querySelector("#udTemplateGrid .ud-template-option");
      if(first) first.focus({preventScroll:true});
      return;
    }
    showUdPage("preview");
    setText("udPreviewStatus",(choiceMessage?choiceMessage+" ":"")+
      "Data mempelai sudah masuk ke template "+templateById(draft.templateId).name+
      " ✓ Nama dan tanggalnya tampil di pratinjau dan editor.");
  }
  function showDashboard(scroll){
    if(!currentAccount()) return;
    dashboard.hidden=false;
    showUdPage("undangan",{scroll:false});
    document.title=dashboardTitle("undangan");
    renderForm(); syncColorInputs(); renderDynamic();
    if(scroll){
      window.scrollTo({top:0,behavior:"auto"});
      window.setTimeout(function(){ document.getElementById("udGreeting").focus({preventScroll:true}); },0);
    }
  }
  /* Halaman masuk dan halaman daftar user terpisah dari dashboard:
     masuk.html untuk yang sudah punya akun, daftar.html untuk akun
     baru. Dashboard hanya dibuka setelah masuk. User yang datang
     dari katalog dengan template pilihan diarahkan daftar dulu,
     yang lain diarahkan masuk. Undangan tamu yang sedang terbuka
     tidak pernah dilempar ke halaman akun. */
  function tamuSedangTerbuka(){
    var g=document.getElementById("guestOverlay");
    return !!(g&&!g.hidden);
  }
  function pergiKeHalamanAkun(){
    if(tamuSedangTerbuka()) return;
    var tujuan=readPendingChoice()?"daftar.html":"masuk.html";
    var layanan=window.TepianKasihLayanan;
    var mitra=layanan?layanan.mitraIdDariUrl():"";
    window.location.replace(tujuan+(mitra?"?mitra="+encodeURIComponent(mitra):""));
  }
  function logout(){
    stopMusic(); TK.keluarAkun();
    var layanan=window.TepianKasihLayanan;
    if(layanan) layanan.keluar().catch(function(){});
    window.location.href="masuk.html?keluar=1";
  }
  /* Akun asli hasil daftar/masuk formulir atau Google dibuka di sini.
     Profil dan undangan dibaca dari database, jadi masuk dari HP atau
     laptop mana pun menampilkan undangan yang sama. Salinan lokal
     hanya cadangan tampilan, bukan sumber kebenaran. */
  var sinkronSiap=false,sinkronTimer=null,sinkronBerjalan=false,sinkronLagi=false;
  function muatDraftDariDatabase(userId){
    var layanan=window.TepianKasihLayanan;
    return layanan.undanganSaya(userId).then(function(row){
      if(!row) return null;
      return Promise.all([
        layanan.ambilBaris("tamu","undangan_id=eq."+row.id+"&select=*&order=created_at.asc").catch(function(){ return []; }),
        layanan.ambilBaris("kabar_kehadiran","undangan_id=eq."+row.id+"&select=*&order=created_at.desc").catch(function(){ return []; }),
        layanan.pesanAdminSaya(userId).catch(function(){ return []; }),
        layanan.ambilBaris("pembayaran","user_id=eq."+encodeURIComponent(userId)+"&select=*&order=created_at.asc").catch(function(){ return []; }),
        layanan.ambilBaris("tindakan_tamu","undangan_id=eq."+row.id+"&select=*&order=created_at.asc").catch(function(){ return []; })
      ]).then(function(hasil){
        return {row:row,draft:TK.draftDariBaris(row,{tamu:hasil[0],kabar:hasil[1],
          bantuan:hasil[2],pembayaran:hasil[3],tindakan:hasil[4]})};
      });
    });
  }
  function bukaAkunAsli(namaForm,mitraForm){
    var layanan=window.TepianKasihLayanan;
    return layanan.userSaatIni().then(function(user){
      if(!user){
        /* Login sudah berhasil dan token sesi masih berlaku, tetapi
           pembacaan profil ke server gagal: dashboard tetap dibuka
           dari isi token, jangan balik ke halaman masuk. */
        var dariSesi=layanan.penggunaDariSesi?layanan.penggunaDariSesi():null;
        if(dariSesi) user={id:dariSesi.id,email:dariSesi.email,
          user_metadata:{full_name:dariSesi.name}};
      }
      if(!user) throw new Error("Sesi masuk belum terbaca. Coba masuk lagi ya.");
      return layanan.sinkronMitraProfil(user.id).then(function(){
        return layanan.profilSaya(user.id).catch(function(){ return null; });
      }).then(function(profil){
        var meta=user.user_metadata||{};
        var account=TK.daftarkanAkun({id:user.id,
          name:(profil&&profil.full_name)||meta.full_name||meta.name||namaForm||"",
          email:user.email||(profil&&profil.email)||"",
          mitraId:(profil&&profil.mitra_id)||mitraForm||layanan.mitraIdDariUrl()});
        refreshState();
        return muatDraftDariDatabase(user.id).catch(function(){ return null; })
        .then(function(dariDb){
          if(dariDb){
            TK.pasangAkunServer({id:user.id,name:account.name,email:account.email,
              slug:dariDb.row.slug},dariDb.draft);
            account=currentAccount();
            refreshState();
          }
          sinkronSiap=true;
          applyPendingChoice();
          if(dashboard.hidden){
            showDashboard(true);
            if(!maybeOnboard()) afterOnboardRouteIfChoice();
          }else{
            /* dashboard sudah tampil dari salinan terakhir: segarkan
               isinya saja, jangan lempar user balik ke halaman awal */
            renderForm(); syncColorInputs(); renderDynamic();
            maybeOnboard();
          }
          /* akun baru belum punya baris undangan: catat sekarang.
             Akun lama yang barusan dibaca dari database tidak ditimpa. */
          if(!dariDb) catatUndanganKeDatabase(user.id,account);
          else jadwalkanSinkron();
          return account;
        });
      });
    });
  }
  function catatUndanganKeDatabase(userId,account){
    var layanan=window.TepianKasihLayanan,draft=currentDraft();
    if(!layanan||!layanan.supabaseSiap()||!draft||!account) return;
    layanan.simpanBaris("undangan",layanan.barisUndangan(draft,userId,account.slug),
      {onConflict:"slug"}).then(function(rows){
        if(rows&&rows[0]){ draft.serverId=rows[0].id; draft.serverSlug=rows[0].slug; }
      }).catch(function(){});
  }
  /* Setiap perubahan di dashboard dikirim ke database, jadi undangan
     yang dibuka tamu dan pantauan admin selalu yang terbaru. Status
     lunas hanya bisa diubah admin: kiriman dari dashboard tidak
     pernah menaikkan pembayaran jadi lunas dan tidak menurunkan
     yang sudah lunas. */
  function jadwalkanSinkron(){
    if(!sinkronSiap||!currentAccount()) return;
    if(sinkronTimer) window.clearTimeout(sinkronTimer);
    sinkronTimer=window.setTimeout(sinkronKeDatabase,700);
  }
  function sinkronKeDatabase(){
    var layanan=window.TepianKasihLayanan,account=currentAccount(),draft=currentDraft();
    if(!layanan||!layanan.supabaseSiap()||!account||!draft) return;
    if(sinkronBerjalan){ sinkronLagi=true; return; }
    sinkronBerjalan=true;
    var userId=account.id;
    layanan.undanganSaya(userId).then(function(row){
      var baris=layanan.barisUndangan(draft,userId,row?row.slug:account.slug);
      if(row&&row.payment==="dibayar"){
        baris.payment="dibayar";
        baris.active_started_at=row.active_started_at;
        baris.active_ends_at=row.active_ends_at;
      }else{
        if(baris.payment==="dibayar") baris.payment="menunggu";
        baris.published=false;
        if(!draft.activePendingUpgrade){
          baris.active_started_at=null; baris.active_ends_at=null;
        }
      }
      return layanan.simpanBaris("undangan",baris,{onConflict:"slug"});
    }).then(function(rows){
      var undanganId=rows&&rows[0]?rows[0].id:draft.serverId;
      if(rows&&rows[0]){ draft.serverId=rows[0].id; draft.serverSlug=rows[0].slug; }
      if(!undanganId) return null;
      return sinkronTamuKeDatabase(layanan,undanganId,draft);
    }).then(function(){
      setText("udSavedNote","\u2713 Tersimpan dan terkirim ke akunmu.");
    }).catch(function(){
      setText("udSavedNote","Perubahan belum terkirim. Periksa koneksi internetmu, perubahan akan dicoba lagi.");
      sinkronLagi=true;
    }).then(function(){
      sinkronBerjalan=false;
      if(sinkronLagi){ sinkronLagi=false; jadwalkanSinkron(); }
    });
  }
  function sinkronTamuKeDatabase(layanan,undanganId,draft){
    var janji=(draft.links||[]).map(function(link){
      return layanan.simpanBaris("tamu",
        {undangan_id:undanganId,nama:link.name,slug:link.slug},
        {onConflict:"undangan_id,slug"}).then(function(rows){
          if(rows&&rows[0]) link.id=String(rows[0].id);
        }).catch(function(){});
    });
    return Promise.all(janji).then(function(){
      return layanan.ambilBaris("tamu","undangan_id=eq."+undanganId+"&select=id,slug");
    }).then(function(rows){
      var lokal={};
      (draft.links||[]).forEach(function(l){ lokal[l.slug]=true; });
      return Promise.all((rows||[]).filter(function(r){ return !lokal[r.slug]; })
        .map(function(r){
          return layanan.hapusBaris("tamu","id=eq."+encodeURIComponent(r.id)).catch(function(){});
        }));
    }).catch(function(){});
  }
  document.addEventListener("tepiankasih:data-berubah",jadwalkanSinkron);

  var lockPopupState=null,lastLockFocus=null;
  function showLockPopup(opts){
    var popup=document.getElementById("lockPopup");
    if(!popup) return;
    lockPopupState=opts; lastLockFocus=document.activeElement;
    setText("lockPopupTitle",opts.title||"Fitur terkunci");
    setText("lockPopupText",opts.text||"");
    setText("lockPopupDetail",opts.detail||"");
    document.getElementById("lockPopupUpgrade").textContent=opts.confirmLabel||"Ubah Template";
    popup.hidden=false;
    document.getElementById("lockPopupUpgrade").focus();
  }
  function hideLockPopup(){
    var popup=document.getElementById("lockPopup");
    if(popup) popup.hidden=true;
    lockPopupState=null;
    if(lastLockFocus&&document.contains(lastLockFocus)) lastLockFocus.focus();
  }
  function upgradeToPackage(need,after){
    var draft=currentDraft();
    if(!draft) return false;
    var msg=applyPackageChange(draft,need);
    if(msg===null){ setText("udTemplateStatus",packageRejectReason(draft,need)); renderDynamic(); return false; }
    /* Ubah Template: template ikut pindah ke paket tujuan bila template
       sekarang di bawah paket itu, supaya fitur langsung bisa dipakai. */
    draft.templateChosen=true;
    var tpl=templateById(draft.templateId);
    if(packageRank(tpl.package)<packageRank(need)){
      var cocok=templateForPackage(need,tpl.tanpaWajah);
      draft.templateId=cocok.id; draft.colors=clone(cocok.colors); syncColorInputs();
      msg+=" Template diganti ke "+cocok.name+" ("+need+"). Isi undanganmu tetap sama.";
    }
    draft.package=templateById(draft.templateId).package;
    saveState(); renderDynamic();
    setText("udTemplateStatus",msg);
    if(after) after(msg);
    return true;
  }
  function featureLockPopup(featureLabel,need,after){
    var draft=currentDraft();
    if(!draft) return;
    var selisih=PACKAGES[need].price-PACKAGES[draft.package].price;
    if(selisih<0){
      /* fitur khusus paket di bawah paket sekarang, contoh Link Khusus
         nama tamu hanya Perak sedangkan paketmu Emas: ini turun paket,
         bukan naik paket */
      var terkunciTurun=draft.payment==="dibayar"&&!isActiveExpired(draft)&&
        !draft.activePendingUpgrade;
      showLockPopup({
        title:featureLabel+" khusus template "+need,
        text:featureLabel+" hanya tersedia untuk template kategori "+need+". Templatemu sekarang kategori "+draft.package+
          " yang lebih tinggi, jadi fitur ini tetap tidak bisa dipakai di template kategori "+draft.package+". Paket selalu mengikuti kategori template.",
        detail:terkunciTurun
          ?"Paket "+draft.package+" yang masa aktifnya sedang berjalan tidak bisa diturunkan ke template kategori "+need+
           " dari sini, jadi template dan paketmu tidak berubah. Hubungi admin TepianKasih bila ingin membahas turun kategori template. "+
           "Selama templatemu kategori "+draft.package+", undangan memakai link polosan tanpa nama tamu."
          :"Ubah Template akan mengganti templatemu ke kategori "+need+", jadi paketmu ikut menjadi "+need+" ("+PACKAGES[need].priceText+
           ", lebih murah "+TK.rupiah(Math.abs(selisih))+", masa aktif "+PACKAGES[need].activeMonths+
           " bulan). Fitur khusus template kategori "+draft.package+
           " seperti tanpa watermark dan siaran langsung akan nonaktif. Isi undangan tidak dihapus."+
           (draft.activePendingUpgrade
             ?" Paket kembali ke yang sudah lunas, jadi undangan terbit lagi tanpa membayar selisih."
             :" Masa aktif tetap baru berjalan setelah pembayaran lunas."),
        confirmLabel:terkunciTurun?"Mengerti":"Ubah Template",
        onConfirm:terkunciTurun?function(){}:function(){ upgradeToPackage(need,after); }
      });
      return;
    }
    showLockPopup({
      title:featureLabel+" terkunci",
      text:featureLabel+" adalah fitur template kategori "+need+". Templatemu sekarang kategori "+draft.package+
        ", jadi fitur ini belum bisa dipakai. Paket selalu mengikuti kategori template.",
      detail:"Ubah Template akan mengganti templatemu ke kategori "+need+", jadi paketmu ikut menjadi "+need+" ("+PACKAGES[need].priceText+
        (selisih>0?", selisih "+TK.rupiah(selisih):"")+", masa aktif "+PACKAGES[need].activeMonths+
        " bulan). Isi undangan tidak dihapus."+
        (draft.payment==="dibayar"?" Karena kategori template naik, status kembali menunggu pembayaran selisih dan link undangan berhenti sampai selisih lunas."
          :" Masa aktif tetap baru berjalan setelah pembayaran lunas."),
      confirmLabel:"Ubah Template",
      onConfirm:function(){ upgradeToPackage(need,after); }
    });
  }
  function afterOnboardRouteIfChoice(){
    if(choiceMessage||pendingLockTemplate) afterOnboardRoute();
  }
  function maybeOnboard(){
    var draft=currentDraft(),popup=document.getElementById("onboardPopup");
    if(!draft||!popup||draft.onboarded) return false;
    document.getElementById("obGroom").value=draft.content.groom||"";
    document.getElementById("obBride").value=draft.content.bride||"";
    document.getElementById("obDate").value=draft.content.akadDate||"";
    document.getElementById("obNoDate").checked=!draft.content.akadDate;
    document.getElementById("obDate").disabled=!draft.content.akadDate;
    document.querySelectorAll('input[name="obRole"]').forEach(function(r){ r.checked=r.value===draft.registrantRole; });
    setText("onboardStatus","");
    setText("onboardIntro",(choiceMessage?choiceMessage+" ":"")+
      (draft.templateChosen
        ?"Data ini langsung masuk ke template "+templateById(draft.templateId).name+", tampil di pratinjau dan editor tanpa perlu isi ulang."
        :"Isi data mempelai dulu ya. Setelah disimpan, kamu dipandu edit langkah demi langkah, mulai dari memilih template sampai selesai."));
    popup.hidden=false;
    document.getElementById("obGroom").focus();
    return true;
  }
  function renderTemplates(){
    var draft=currentDraft(),grid=document.getElementById("udTemplateGrid");
    if(!draft||!grid) return;
    grid.innerHTML="";
    TEMPLATES.forEach(function(tpl){
      var selected=draft.templateId===tpl.id;
      var button=document.createElement("button");
      button.type="button"; button.className="ud-template-option";
      button.setAttribute("aria-pressed",selected&&draft.templateChosen?"true":"false");
      button.setAttribute("aria-label","Pilih template "+tpl.name+", kategori "+tpl.package+
        ", paket "+tpl.package+" "+PACKAGES[tpl.package].priceText+
        ", masa aktif "+PACKAGES[tpl.package].activeMonths+" bulan setelah pembayaran lunas");
      button.innerHTML='<span class="ud-template-mini" style="background:'+tpl.colors.primary+';color:'+tpl.colors.accent+'">'+ornamentSVG(tpl.ornament)+'</span>'+
        '<span><b>'+esc(tpl.name)+'</b><small>'+esc(tpl.desc)+'</small>'+
        '<span class="ud-template-active">Paket '+esc(tpl.package)+' · '+esc(PACKAGES[tpl.package].priceText)+
          ' · masa aktif '+PACKAGES[tpl.package].activeMonths+' bulan</span>'+
        '<small>Paket mengikuti kategori template ini. Masa aktif berlaku setelah melakukan pembayaran.</small>'+
        '<span class="ud-template-meta"><span class="paket-tag tag-'+tpl.package.toLowerCase()+'">'+esc(tpl.package)+'</span>'+
        (tpl.tanpaWajah?'<span class="paket-tag tag-tw">Tanpa Wajah</span>':'')+
        (selected?'<span class="paket-tag tag-perak">'+(draft.templateChosen?'Dipilih':'Belum dipilih')+'</span>':'')+'</span></span>';
      button.addEventListener("click",function(){ selectTemplate(tpl.id); });
      grid.appendChild(button);
    });
  }
  function applyPackageChange(draft,newPackage,reason){
    /* mengembalikan pesan, atau null bila ditolak (pesan di reason) */
    var old=draft.package;
    if(old===newPackage) return "Paket "+newPackage+" sudah dipakai. "+activeInfo(draft).detail;
    var limits=PACKAGES[newPackage];
    if(draft.payment==="dibayar"&&!isActiveExpired(draft)&&
       PACKAGES[newPackage].rank<PACKAGES[old].rank) return null;
    var wasExpired=isActiveExpired(draft);
    draft.package=newPackage;
    TK.bumpRev(draft);
    var tpl=templateById(draft.templateId);
    var note="";
    if(PACKAGES[tpl.package].rank>limits.rank){
      var cocok=templateForPackage(newPackage,tpl.tanpaWajah);
      draft.templateId=cocok.id;
      note=" Template "+tpl.name+" kategori "+tpl.package+", jadi tampilan memakai "+cocok.name+
        " kategori "+newPackage+" supaya paket tetap mengikuti template. Isi dan warna pilihanmu tidak dihapus.";
    }
    if(draft.links.length>limits.guestLimit)
      note+=" Link tamu di atas batas "+limitText(limits.guestLimit)+" tamu paket "+newPackage+
        " menjadi terkunci, tidak dihapus.";
    if(draft.gallery.length>limits.photoLimit)
      note+=" Foto di atas batas "+limits.photoLimit+" foto paket "+newPackage+
        " menjadi terkunci dan tidak tampil ke tamu, tidak dihapus.";
    if(limits.rank<PACKAGES[old].rank)
      note+=" Fitur template kategori di atas "+newPackage+" nonaktif; isinya tetap tersimpan bila nanti memilih template kategori lebih tinggi lagi.";
    if(wasExpired&&PACKAGES[newPackage].rank<PACKAGES[old].rank){
      draft.payment="menunggu"; draft.published=false;
      draft.paidAmount=0; draft.paidPackage="";
      draft.activeStartedAt=""; draft.activeEndsAt="";
      draft.activePackageMonths=0; draft.activePendingUpgrade=false;
      note+=" Masa aktif paket lama sudah habis, jadi paket baru menunggu pembayaran. Masa aktif berlaku setelah melakukan pembayaran; hitung mundurnya belum berjalan selama belum lunas.";
    }else if(draft.activePendingUpgrade&&draft.payment!=="dibayar"&&
       limits.activeMonths<=(draft.activePackageMonths||0)&&
       validDateTime(draft.activeEndsAt)&&validDateTime(draft.activeEndsAt).getTime()>Date.now()){
      draft.payment="dibayar"; draft.published=true; draft.activePendingUpgrade=false;
      draft.paidAmount=PACKAGES[newPackage].price; draft.paidPackage=newPackage;
      if(limits.activeMonths<(draft.activePackageMonths||0)){
        /* turun di bawah paket yang sudah lunas: tanggal berakhir ikut
           masa aktif paket baru dari tanggal mulai yang sama, supaya
           label, tanggal berakhir, dan sisa hari selalu sepakat */
        var mulai=validDateTime(draft.activeStartedAt);
        if(mulai) draft.activeEndsAt=TK.addMonths(mulai,limits.activeMonths).toISOString();
        draft.activePackageMonths=limits.activeMonths;
      }
      note+=" Paket kembali ke yang sudah lunas, jadi undangan terbit lagi dan masa aktifnya tetap berjalan dari tanggal mulai sebelumnya.";
    }else if(draft.payment==="dibayar"&&PACKAGES[newPackage].rank>PACKAGES[old].rank){
      draft.payment="menunggu"; draft.published=false; draft.activePendingUpgrade=true;
      /* yang sudah masuk tetap tercatat: admin hanya menunggu selisihnya */
      draft.paidAmount=PACKAGES[old].price; draft.paidPackage=old;
      note+=" Karena paket naik, status kembali menunggu pembayaran selisih dan undangan belum terbit lagi. Masa aktif "+limits.activeMonths+" bulan berlaku setelah pembayaran selisih ditandai lunas.";
    }else if(draft.payment!=="dibayar"){
      note+=" Masa aktif berlaku setelah melakukan pembayaran. Selama masih edit atau pembayaran belum lunas, hitung mundur masa aktif "+limits.activeMonths+" bulan belum berjalan.";
    }else{
      note+=" Masa aktif paket ini "+limits.activeMonths+" bulan; tanggal mulai dan berakhirnya tetap mengikuti pembayaran lunas sebelumnya.";
    }
    return "Paket diganti ke "+newPackage+" ("+limits.priceText+", masa aktif "+limits.activeMonths+" bulan)."+note;
  }
  function packageRejectReason(draft,newPackage){
    if(draft.payment==="dibayar"&&!isActiveExpired(draft)&&
       PACKAGES[newPackage].rank<PACKAGES[draft.package].rank)
      return "Paket yang masa aktifnya masih berjalan tidak bisa diturunkan di sini. Hubungi admin TepianKasih bila ingin mengubahnya.";
    return "Paket belum bisa diganti.";
  }
  var pendingLockedTemplateId=null;
  function showTemplateLock(tpl){
    var draft=currentDraft(),box=document.getElementById("udTemplateLock");
    if(!draft||!box) return;
    pendingLockedTemplateId=tpl.id;
    featureLockPopup("Template "+tpl.name,tpl.package,function(){
      selectTemplate(tpl.id);
    });
    box.hidden=false;
    box.innerHTML="<span>Template "+esc(tpl.name)+" kategori "+esc(tpl.package)+" belum terpasang. Paketmu sekarang "+
      esc(draft.package)+" mengikuti template yang terpasang, dan tidak berubah diam-diam.</span>"+
      '<button class="mini-btn kecil" type="button" id="udTemplateUpgrade">🔒 Ubah Template ke '+esc(tpl.package)+
      " untuk memakai template ini</button>";
    box.querySelector("#udTemplateUpgrade").addEventListener("click",function(){
      featureLockPopup("Template "+tpl.name,tpl.package,function(){ selectTemplate(tpl.id); });
    });
    setText("udTemplateStatus","Template "+tpl.name+" kategori "+tpl.package+" belum terpasang. Paketmu sekarang "+
      draft.package+" mengikuti template yang terpasang.");
  }
  function refreshTemplateLock(){
    var draft=currentDraft(),box=document.getElementById("udTemplateLock");
    if(!draft||!box||!pendingLockedTemplateId) return;
    var tpl=templateById(pendingLockedTemplateId);
    if(packageRank(tpl.package)<=packageRank(draft.package)){
      pendingLockedTemplateId=null; box.hidden=true; box.innerHTML=""; return;
    }
    box.hidden=false;
    box.innerHTML="<span>Template "+esc(tpl.name)+" kategori "+esc(tpl.package)+" belum terpasang. Paketmu sekarang "+
      esc(draft.package)+" mengikuti template yang terpasang, dan tidak berubah diam-diam.</span>"+
      '<button class="mini-btn kecil" type="button" id="udTemplateUpgrade">🔒 Ubah Template ke '+esc(tpl.package)+
      " untuk memakai template ini</button>";
    box.querySelector("#udTemplateUpgrade").addEventListener("click",function(){
      featureLockPopup("Template "+tpl.name,tpl.package,function(){ selectTemplate(tpl.id); });
    });
  }
  function pasangTemplate(tpl){
    var draft=currentDraft();
    if(!draft) return;
    pendingLockedTemplateId=null;
    var lockBox=document.getElementById("udTemplateLock");
    if(lockBox){ lockBox.hidden=true; lockBox.innerHTML=""; }
    draft.templateId=tpl.id; draft.templateChosen=true;
    draft.package=tpl.package;
    draft.colors=clone(tpl.colors);
    saveState(); syncColorInputs(); renderDynamic();
    setActiveMenu("udEditCard");
    setText("udTemplateStatus","Template "+tpl.name+" dipilih. Paketmu mengikuti kategori template ini: "+
      tpl.package+" "+PACKAGES[tpl.package].priceText+" dengan masa aktif "+
      PACKAGES[tpl.package].activeMonths+" bulan. "+
      (draft.payment==="dibayar"&&!isActiveExpired(draft)
        ?activeInfo(draft).detail
        :draft.payment==="dibayar"
          ?"Masa aktifnya sudah habis; admin bisa memperpanjang dari panel admin."
          :"Masa aktif berlaku setelah melakukan pembayaran. Selama masih edit atau belum lunas, hitung mundurnya belum berjalan.")+
      " Tekan tombol Lanjut di bawah untuk ke langkah berikutnya, data mempelai.");
    setText("udColorStatus","Warna awal mengikuti template "+tpl.name+".");
  }
  function selectTemplate(id){
    var draft=currentDraft(),tpl=templateById(id);
    if(!draft) return;
    if(tpl.package===draft.package){ pasangTemplate(tpl); return; }
    var lunasBerjalan=draft.payment==="dibayar"&&!isActiveExpired(draft);
    if(lunasBerjalan&&packageRank(tpl.package)<packageRank(draft.package)){
      /* paket lunas yang masa aktifnya berjalan tidak turun diam diam */
      showLockPopup({
        title:"Template "+tpl.name+" kategori "+tpl.package,
        text:"Paket selalu mengikuti kategori template. Template ini kategori "+tpl.package+
          " ("+PACKAGES[tpl.package].priceText+"), sedangkan paket "+draft.package+
          " kamu sudah lunas dan masa aktifnya masih berjalan.",
        detail:"Template dan paketmu tidak berubah. Hubungi admin TepianKasih bila ingin membahas turun ke template kategori "+
          tpl.package+".",
        confirmLabel:"Mengerti",
        onConfirm:function(){}
      });
      return;
    }
    var selisih=PACKAGES[tpl.package].price-PACKAGES[draft.package].price;
    showLockPopup({
      title:"Pakai template "+tpl.name+"?",
      text:"Template ini kategori "+tpl.package+", jadi paketmu menjadi "+tpl.package+" ("+
        PACKAGES[tpl.package].priceText+", masa aktif "+PACKAGES[tpl.package].activeMonths+
        " bulan). Paketmu sekarang "+draft.package+" ("+PACKAGES[draft.package].priceText+
        ") mengikuti template yang terpasang. Tidak ada pilihan paket terpisah.",
      detail:(selisih>0?"Selisih harga "+TK.rupiah(selisih)+". ":"Harga lebih murah "+TK.rupiah(Math.abs(selisih))+". ")+
        (lunasBerjalan
          ?"Karena kategori template naik, status kembali menunggu pembayaran selisih, undangan belum terbit lagi, dan link undangan berhenti sampai selisih ditandai lunas. Masa aktif baru berlaku setelah selisih lunas."
          :draft.payment==="dibayar"
            ?"Masa aktif lama sudah habis, jadi paket baru menunggu pembayaran. Masa aktif berlaku setelah pembayaran lunas."
            :"Masa aktif tetap baru berjalan setelah pembayaran lunas; sebelum lunas belum ada link undangan.")+
        (tpl.package==="Perak"?" Template kategori Perak bisa membuat Link Khusus nama tamu setelah lunas."
          :" Link Khusus nama tamu hanya untuk template kategori Perak; template ini memakai link polosan setelah lunas.")+
        " Isi undanganmu tidak dihapus.",
      confirmLabel:"Ya, Pakai Template Ini",
      onConfirm:function(){
        var d=currentDraft();
        if(!d) return;
        if(isActiveExpired(d)){
          d.payment="menunggu"; d.published=false;
          d.paidAmount=0; d.paidPackage="";
          d.activeStartedAt=""; d.activeEndsAt="";
          d.activePackageMonths=0; d.activePendingUpgrade=false;
          d.package=tpl.package;
        }else if(applyPackageChange(d,tpl.package)===null){
          setText("udTemplateStatus",packageRejectReason(d,tpl.package)); renderDynamic(); return;
        }
        pasangTemplate(tpl);
      }
    });
  }
  function renderPackageRow(){
    var draft=currentDraft(),row=document.getElementById("udPackageRow");
    if(!draft||!row) return;
    var tpl=templateById(draft.templateId),limits=PACKAGES[tpl.package];
    row.innerHTML='<div class="ud-choice" data-package="'+esc(tpl.package)+'">'+
      '<span><b>'+esc(tpl.package)+': '+esc(limits.priceText)+'</b>'+
      '<small>Paket ini mengikuti kategori template '+esc(tpl.name)+
      (draft.templateChosen?' yang kamu pilih':'')+
      '. Tidak ada pilihan paket terpisah: ganti template di atas, paket dan harganya ikut kategori template itu. '+
      esc(limits.desc)+' Masa aktif berlaku setelah melakukan pembayaran.</small></span></div>';
    setText("udPackageNote","Paket "+tpl.package+": masa aktif "+limits.activeMonths+" bulan, tamu "+
      draft.links.length+" dari "+limitText(limits.guestLimit)+
      ", foto "+draft.gallery.length+" dari "+limits.photoLimit+
      ". Masa aktif berlaku setelah melakukan pembayaran. "+
      (draft.payment==="dibayar"?activeInfo(draft).detail:
        "Selama masih edit atau pembayaran belum lunas, hitung mundurnya belum berjalan.")+
      " Fitur template kategori di atas "+tpl.package+" terkunci; pilih template kategori itu bila ingin memakainya.");
  }
  function renderPresets(){
    var draft=currentDraft(),wrap=document.getElementById("udPresets");
    if(!draft||!wrap) return;
    wrap.innerHTML="";
    PRESETS.forEach(function(preset){
      var selected=["primary","accent","background"].every(function(k){
        return draft.colors[k].toLowerCase()===preset.colors[k].toLowerCase();
      });
      var button=document.createElement("button");
      button.type="button"; button.className="ud-preset";
      button.setAttribute("aria-pressed",selected?"true":"false");
      button.innerHTML='<span class="ud-swatches" aria-hidden="true">'+
        '<i style="background:'+preset.colors.primary+'"></i><i style="background:'+preset.colors.accent+'"></i><i style="background:'+preset.colors.background+'"></i></span>'+
        '<span><b>'+esc(preset.name)+'</b><small>'+esc(preset.desc)+'</small></span>';
      button.addEventListener("click",function(){
        draft.colors=clone(preset.colors); saveState(); syncColorInputs(); renderDynamic();
        setText("udColorStatus","Paduan "+preset.name+" dipakai di pratinjau dan tersimpan otomatis.");
      });
      wrap.appendChild(button);
    });
  }
  function syncColorInputs(){
    var draft=currentDraft();
    if(!draft) return;
    document.getElementById("udColorPrimary").value=draft.colors.primary;
    document.getElementById("udHexPrimary").value=draft.colors.primary.toUpperCase();
    document.getElementById("udColorAccent").value=draft.colors.accent;
    document.getElementById("udHexAccent").value=draft.colors.accent.toUpperCase();
    document.getElementById("udColorBackground").value=draft.colors.background;
    document.getElementById("udHexBackground").value=draft.colors.background.toUpperCase();
  }
  var FIELD_MAP={udBride:"bride",udGroom:"groom",udBrideParents:"brideParents",udGroomParents:"groomParents",
    udVerse:"verse",udDate:"akadDate",udTime:"akadTime",udVenue:"akadVenue",udCity:"akadCity",
    udOpening:"opening",udClosing:"closing",
    udAkadDate:"akadDate",udAkadTime:"akadTime",udAkadVenue:"akadVenue",udAkadCity:"akadCity",
    udResepsiDate:"resepsiDate",udResepsiTime:"resepsiTime",udResepsiEnd:"resepsiEnd",
    udResepsiVenue:"resepsiVenue",udResepsiCity:"resepsiCity",udMapUrl:"mapUrl",
    udStory1Title:"story1Title",udStory1Text:"story1Text",udStory2Title:"story2Title",udStory2Text:"story2Text",
    udStory3Title:"story3Title",udStory3Text:"story3Text",
    udBankName:"bankName",udBankNumber:"bankNumber",udBankHolder:"bankHolder",udShowQris:"showQris",
    udWishlist:"wishlistText",udVideoUrl:"videoUrl",udLiveUrl:"liveUrl",udNoPhoto:"noPhoto",
    udMusicTitle:"musicTitle",udCoverLabel:"coverLabel",udGuestGreeting:"guestGreeting",
    udOpenButtonText:"openButtonText",udBrideShort:"brideShort",udGroomShort:"groomShort",
    udBridePhoto:"bridePhoto",udGroomPhoto:"groomPhoto",udSalam:"salam",udVerseSource:"verseSource",
    udShowCountdown:"showCountdown",udCountdownTitle:"countdownTitle",udShowGallery:"showGallery",
    udGalleryTitle:"galleryTitle",udShowStory:"showStory",udStoryTitle:"storyTitle",
    udShowGift:"showGift",udShowRsvp:"showRsvp",udEventNote:"eventNote",
    udGiftTitle:"giftTitle",udGiftNote:"giftNote",udEwalletName:"ewalletName",
    udEwalletNumber:"ewalletNumber",udEwalletHolder:"ewalletHolder",udQrisImage:"qrisImage",
    udWishlistTitle:"wishlistTitle",udVideoTitle:"videoTitle",udLiveTitle:"liveTitle",
    udRsvpTitle:"rsvpTitle",udRsvpNote:"rsvpNote",udClosingTitle:"closingTitle",
    udMusicUrl:"musicUrl",udFontStyle:"fontStyle",udOrnamentStyle:"ornamentStyle",udCoverPhoto:"coverPhoto"};
  function autoGrow(el){
    if(!el||el.tagName!=="TEXTAREA") return;
    el.style.height="auto";
    el.style.height=Math.min(420,Math.max(52,el.scrollHeight+2))+"px";
  }
  function autoGrowAll(){
    document.querySelectorAll("#udContentForm textarea").forEach(autoGrow);
  }
  function renderForm(){
    var draft=currentDraft();
    if(!draft) return;
    Object.keys(FIELD_MAP).forEach(function(id){
      var el=document.getElementById(id);
      if(!el||document.activeElement===el) return;
      var v=draft.content[FIELD_MAP[id]]||"";
      if(/^data:image\//i.test(v)){
        /* foto dari galeri: kolom tautan dikosongkan tampilannya saja,
           foto sampulnya tetap dipakai sampai tautan baru ditempel */
        el.value="";
        el.placeholder="Foto unggahan sedang dipakai. Tempel tautan untuk mengganti.";
        return;
      }
      el.value=v;
    });
    document.querySelectorAll('input[name="udMusic"]').forEach(function(input){
      input.checked=input.value===draft.content.music;
    });
    document.querySelectorAll('input[name="udPaymentMethod"]').forEach(function(input){
      input.checked=input.value===draft.paymentMethod;
    });
    autoGrowAll();
  }
  function renderLocks(){
    var draft=currentDraft();
    if(!draft) return;
    document.querySelectorAll("[data-lock]").forEach(function(fs){
      var need=fs.getAttribute("data-lock");
      var locked=PACKAGES[draft.package].rank<PACKAGES[need].rank;
      fs.classList.toggle("locked",locked);
      var note=fs.querySelector("[data-lock-note]");
      if(note){
        note.hidden=!locked;
        if(locked){
          var judulFitur=(fs.querySelector("legend")?fs.querySelector("legend").textContent.trim():"Fitur ini");
          note.innerHTML="<span>🔒 "+esc(judulFitur)+" terkunci di template kategori "+esc(draft.package)+". Fitur ini untuk template kategori "+esc(need)+
            ". Isi yang sudah ditulis tidak dihapus.</span>"+
            '<button class="mini-btn kecil" type="button" data-upgrade="'+esc(need)+'">Ubah Template</button>';
          note.querySelector("[data-upgrade]").addEventListener("click",function(){
            featureLockPopup(judulFitur,need,function(){ scrollToPart("udEditCard",{editStep:editStepOf(fs)}); });
          });
        }
      }
      fs.querySelectorAll("input,textarea,select,button:not([data-upgrade])").forEach(function(el){ el.disabled=locked; });
    });
  }
  function renderFeatureAccess(){
    var draft=currentDraft(),box=document.getElementById("udFeatureAccess");
    if(!draft||!box) return;
    var rank=packageRank(draft.package);
    var items=[];
    items.push({label:"Template kategori "+draft.package,need:null});
    items.push({label:PACKAGES[draft.package].photoLimit+" foto · tamu "+
      limitText(PACKAGES[draft.package].guestLimit),need:null});
    items.push({label:"Link Khusus nama tamu",need:draft.package==="Perak"?null:"Perak"});
    items.push({label:"Link undangan polosan setelah lunas",need:null});
    [["video","Video prewedding"],["wishlist","Daftar kado anti-dobel"],["giftConfirm","Konfirmasi kirim hadiah"],
     ["bubble","Gelembung ucapan melayang"],["autoScroll","Gulir otomatis"],
     ["bulkGuest","Impor tamu massal dan unduh rekap"],["live","Siaran langsung acara"],
     ["noPhoto","Mode tanpa foto"],["wide","Tampilan layar lebar terbelah"],
     ["noWatermark","Tanpa watermark"],["priority","Bantuan prioritas & revisi didahulukan"]
    ].forEach(function(f){
      items.push({label:f[1],need:hasFeature(draft,f[0])?null:packageForRank(FEATURE_RANK[f[0]])});
    });
    Object.keys(PACKAGES).forEach(function(name){
      if(PACKAGES[name].rank>rank){
        items.push({label:"Template kategori "+name,need:name});
        items.push({label:PACKAGES[name].photoLimit+" foto · tamu "+limitText(PACKAGES[name].guestLimit),need:name});
      }
    });
    box.innerHTML="<h4>Fitur paket "+esc(draft.package)+"</h4>"+
      '<p class="ud-sub" style="margin-bottom:0">Yang bertanda terkunci tidak aktif di undangan tamu, '+
      "pratinjau, editor, maupun Link Khusus. Isinya tetap tersimpan bila nanti memilih template kategori lebih tinggi.</p>"+
      '<div class="ud-feature-grid">'+items.map(function(item){
        return '<div class="ud-feature-item'+(item.need?" terkunci":"")+'"><span>'+
          (item.need?"🔒 Terkunci · ":"Aktif · ")+esc(item.label)+
          (item.need?" · butuh "+esc(item.need):"")+"</span>"+
          (item.need?'<button class="mini-btn kecil" type="button" data-feature-upgrade="'+esc(item.need)+
            '" data-feature-label="'+esc(item.label)+'">Ubah Template</button>':"")+"</div>";
      }).join("")+"</div>";
    box.querySelectorAll("[data-feature-upgrade]").forEach(function(btn){
      btn.addEventListener("click",function(){
        featureLockPopup(btn.getAttribute("data-feature-label")||"Fitur ini",
          btn.getAttribute("data-feature-upgrade"));
      });
    });
  }
  function renderGallery(){
    var draft=currentDraft(),grid=document.getElementById("udGalleryGrid");
    if(!draft||!grid) return;
    var limits=PACKAGES[draft.package];
    setText("udGalleryNote","Foto terunggah "+draft.gallery.length+" dari "+limits.photoLimit+
      " foto paket "+draft.package+". Foto tersimpan aman dan ikut tampil di link undangan tamu."+
      (draft.gallery.length>limits.photoLimit
        ?" Foto di atas batas terkunci dan tidak tampil ke tamu, tapi tidak dihapus. Pilih template kategori lebih tinggi untuk menampilkannya lagi."
        :""));
    grid.innerHTML=draft.gallery.length?"":'<p class="ud-limit-note">Belum ada foto unggahan. Pratinjau memakai ornamen template sampai kamu mengunggah foto.</p>';
    draft.gallery.forEach(function(src,i){
      var terkunci=i>=limits.photoLimit;
      var fig=document.createElement("figure");
      if(terkunci) fig.className="terkunci";
      fig.innerHTML='<img src="'+esc(safeImageSrc(src))+'" alt="Foto galeri unggahan '+(i+1)+(terkunci?" (terkunci, di atas batas paket)":"")+'">'+
        (terkunci?'<span class="foto-terkunci">Terkunci</span>':"")+
        '<span class="ud-gallery-actions"><button type="button" data-gal="kiri" aria-label="Geser foto ke kiri">←</button>'+
        '<button type="button" data-gal="kanan" aria-label="Geser foto ke kanan">→</button>'+
        '<button type="button" data-gal="sampul">Jadikan sampul</button>'+
        '<button type="button" data-gal="hapus">Hapus</button></span>';
      fig.querySelectorAll("[data-gal]").forEach(function(btn){
        btn.addEventListener("click",function(){
          var aksi=btn.getAttribute("data-gal");
          if(aksi==="hapus"){
            confirmDelete(btn,"foto ini",function(){
              draft.gallery.splice(i,1); saveState(); renderDynamic();
              setText("udGalleryStatus","Foto "+(i+1)+" sudah dihapus dari galeri undangan.");
            });
            return;
          }
          if(aksi==="sampul"){
            draft.content.coverPhoto=src; saveState(); renderForm(); renderDynamic();
            setText("udGalleryStatus","Foto "+(i+1)+" jadi foto sampul ✓ Template Tanpa Wajah tetap tanpa foto sampul.");
            return;
          }
          var tujuan=aksi==="kiri"?i-1:i+1;
          if(tujuan<0||tujuan>=draft.gallery.length){
            setText("udGalleryStatus","Foto sudah di ujung urutan galeri."); return;
          }
          var tmp=draft.gallery[i]; draft.gallery[i]=draft.gallery[tujuan]; draft.gallery[tujuan]=tmp;
          saveState(); renderDynamic();
          setText("udGalleryStatus","Urutan foto galeri diubah ✓");
        });
      });
      grid.appendChild(fig);
    });
  }

  function shareGuestLink(account,draft,link,url){
    var bride=shortName(draft.content.bride,"Mempelai wanita");
    var groom=shortName(draft.content.groom,"Mempelai pria");
    var shareData={title:"Undangan "+bride+" & "+groom,text:waText(draft,link,url),url:url};
    if(navigator.share){
      navigator.share(shareData).then(function(){
        setText("udGuestStatus","Link khusus untuk "+link.name+" sudah dibagikan ✓");
      }).catch(function(error){
        if(error&&error.name==="AbortError"){
          setText("udGuestStatus","Bagikan dibatalkan. Link khusus untuk "+link.name+" tetap bisa kamu salin.");
          return;
        }
        copyText(url).then(function(ok){
          setText("udGuestStatus",ok?"Tombol bagikan langsung belum bisa dipakai di perangkat ini, jadi link khusus untuk "+link.name+" sudah disalin. Tinggal tempel ke chat tamu ya."
            :"Tombol bagikan langsung belum bisa dipakai. Salin link di atas secara manual ya.");
        });
      });
      return;
    }
    copyText(url).then(function(ok){
      setText("udGuestStatus",ok?"Perangkat ini belum mendukung tombol bagikan langsung, jadi link khusus untuk "+link.name+" sudah disalin. Tinggal tempel ke chat tamu ya."
        :"Perangkat ini belum mendukung tombol bagikan langsung. Salin link di atas secara manual ya.");
    });
  }

  function shareTextFor(account,draft,link,url){
    var tplText=(draft.shareTextTemplate||"").trim();
    if(!tplText) return waText(draft,link,url);
    return tplText.replace(/\{nama\}/g,link.name)
      .replace(/\{link\}/g,url)
      .replace(/\{mempelai\}/g,shortName(draft.content.bride,"")+" & "+shortName(draft.content.groom,""))
      .replace(/\{tanggal\}/g,formatDate(draft.content.akadDate,true));
  }
  function renderPlainLink(account,draft){
    var box=document.getElementById("udPlainLinkBox");
    if(!box) return;
    if(draft.payment!=="dibayar"){
      box.innerHTML="<b>🔒 Link undangan belum dibuat</b><p class=\"ud-sub\" style=\"margin:6px 0 0\">"+
        "Kamu belum membayar, jadi belum ada link undangan apa pun untuk dibagikan. "+
        "Selesaikan pembayaran dulu; setelah admin menandai lunas, link polosan langsung bisa dibuat di sini dan masa aktif mulai berjalan.</p>"+
        '<div class="ud-tools-row"><button class="btn terra" type="button" id="udPlainPayBtn">Ke Pembayaran</button></div>';
      box.querySelector("#udPlainPayBtn").addEventListener("click",function(){ scrollToPart("udPaymentCard"); });
      return;
    }
    if(isActiveExpired(draft)){
      box.innerHTML="<b>Masa aktif sudah habis</b><p class=\"ud-sub\" style=\"margin:6px 0 0\">Link undangan ditutup untuk tamu. Minta admin memperpanjang masa aktif supaya link bisa dibagikan lagi.</p>";
      return;
    }
    var plain={name:"",slug:"",plain:true};
    var url=guestUrl(account.slug,draft,plain);
    box.innerHTML="<b>Link undangan polosan</b><p class=\"ud-sub\" style=\"margin:6px 0 0\">"+
      "Link ini untuk semua tamu, tanpa nama tamu di sampul. Paket "+esc(draft.package)+
      " sudah lunas, masa aktif "+esc(activeInfo(draft).summary)+".</p>"+
      '<code>'+esc(url)+'</code>'+
      '<div class="ud-link-actions">'+
      '<a class="mini-btn solid" href="'+esc(url)+'" id="udPlainOpen">Buka undangan</a>'+
      '<button class="mini-btn" type="button" id="udPlainShare">Bagikan</button>'+
      '<button class="mini-btn" type="button" id="udPlainCopy">Salin link</button>'+
      '<button class="mini-btn" type="button" id="udPlainWa">Salin teks WhatsApp</button></div>';
    box.querySelector("#udPlainOpen").addEventListener("click",function(event){
      var terbuka=openGuestInvitation({kind:"account",id:account.id,draft:draft,localDraft:draft,guestName:"",linkSlug:"",countOpen:false},this);
      if(terbuka) event.preventDefault();
    });
    box.querySelector("#udPlainShare").addEventListener("click",function(){
      shareGuestLink(account,draft,{name:"Bapak/Ibu/Saudara/i",plain:true},url);
    });
    box.querySelector("#udPlainCopy").addEventListener("click",function(){
      copyText(url).then(function(ok){ setText("udGuestStatus",ok?"Link polosan tersalin ✓":"Link belum bisa disalin otomatis."); });
    });
    box.querySelector("#udPlainWa").addEventListener("click",function(){
      copyText(waText(draft,plain,url)).then(function(ok){ setText("udGuestStatus",ok?"Teks WhatsApp link polosan tersalin ✓":"Teks belum bisa disalin otomatis."); });
    });
  }
  function renderLinks(){
    var account=currentAccount(),draft=currentDraft(),list=document.getElementById("udGuestList");
    if(!account||!draft||!list) return;
    var limits=PACKAGES[draft.package];
    renderPlainLink(account,draft);
    var form=document.getElementById("udGuestForm");
    var bisaKhusus=TK.canNamedLink(draft);
    var habis=isActiveExpired(draft);
    if(form){
      /* masa aktif habis: link tidak bisa dibuat lagi sampai diperpanjang */
      form.querySelectorAll("input,button").forEach(function(el){ el.disabled=habis; });
    }
    ["udBulkGuests","udBulkBtn","udExportGuestsBtn"].forEach(function(id){
      var el=document.getElementById(id);
      if(el) el.disabled=habis;
    });
    setText("udGuestCount",draft.payment!=="dibayar"?"Belum ada link, pembayaran belum lunas":
      habis?"Masa aktif habis, link tertutup untuk tamu":
      draft.package!=="Perak"?"Link Khusus hanya untuk paket Perak":
      draft.links.length+" Link Khusus dibuat");
    setText("udStatLinks",bisaKhusus?draft.links.length:0);
    setText("udGuestLimitNote",
      draft.payment!=="dibayar"?"Sebelum pembayaran lunas, belum ada link undangan apa pun. Nama tamu yang sudah tersimpan tidak menjadi link sampai pembayaran lunas dan paketmu Perak."
      :habis?"Masa aktif sudah habis, jadi Link Khusus tidak bisa dibuat, dibagikan, disalin, atau diunduh. Minta admin memperpanjang masa aktif supaya link bisa dipakai lagi. Nama tamu yang sudah ada tidak dihapus."
      :draft.package!=="Perak"?"🔒 Link Khusus nama tamu hanya untuk paket Perak. Paket "+draft.package+" memakai link polosan di atas. Ubah Template ke Perak bila ingin nama tiap tamu tertulis di sampul."
      :"Link Khusus "+draft.links.length+" dari "+limitText(limits.guestLimit)+
      " tamu paket Perak. Status undangan: "+STATUS_LABEL[statusKey(draft)]+
      ". Masa aktif: "+activeInfo(draft).summary+".");
    var shareEl=document.getElementById("udShareText");
    if(shareEl&&document.activeElement!==shareEl) shareEl.value=draft.shareTextTemplate||"";
    var contohLink=draft.links[0]||{name:"Bapak Ahmad & Keluarga",slug:"bapak-ahmad-keluarga"};
    var contohUrl=bisaKhusus?guestUrl(account.slug,draft,contohLink):
      habis?"(link tertutup, masa aktif sudah habis)":
      "(link muncul setelah pembayaran lunas dan paket Perak)";
    setText("udSharePreview",shareTextFor(account,draft,contohLink,contohUrl));
    list.innerHTML="";
    if(draft.payment!=="dibayar"){
      list.innerHTML='<div class="ud-empty">🔒 Belum ada link undangan. Selesaikan pembayaran dulu, baru link dibuat dan bisa dibagikan.</div>';
      return;
    }
    if(draft.package!=="Perak"){
      list.innerHTML='<div class="ud-empty">🔒 Link Khusus nama tamu terkunci di template kategori '+esc(draft.package)+
        '. Fitur ini hanya untuk template kategori Perak. <button class="mini-btn kecil" type="button" id="udNamedUpgrade">Ubah Template</button></div>';
      var up=list.querySelector("#udNamedUpgrade");
      if(up) up.addEventListener("click",function(){ featureLockPopup("Link Khusus nama tamu","Perak"); });
      return;
    }
    if(!draft.links.length){
      list.innerHTML='<div class="ud-empty">Belum ada Link Khusus. Tulis nama tamu di atas, lalu klik Buat link.</div>';
      return;
    }
    var cari=(document.getElementById("udGuestSearch")||{}).value||"";
    var saring=(document.getElementById("udGuestFilter")||{}).value||"semua";
    var labelsKabar={ya:"Sudah kabar hadir",ragu:"Masih ragu",tidak:"Tidak hadir"};
    var tampil=0;
    draft.links.forEach(function(link){
      var kabar=draft.rsvp.filter(function(r){ return r.name===link.name; })[0];
      var statusKabar=kabar?kabar.status:"belum";
      if(cari&&link.name.toLowerCase().indexOf(cari.trim().toLowerCase())<0) return;
      if(saring!=="semua"&&statusKabar!==saring) return;
      tampil++;
      var terkunci=habis||!linkAllowed(draft,link);
      var url=guestUrl(account.slug,draft,link);
      var created=new Date(link.createdAt);
      var createdText=isNaN(created.getTime())?"":created.getDate()+" "+MONTHS[created.getMonth()]+" "+created.getFullYear();
      var item=document.createElement("article");
      item.className="ud-link-item"+(terkunci?" terkunci":"");
      item.innerHTML='<div class="ud-link-top"><h4>'+esc(link.name)+'</h4><small>'+(createdText?"Dibuat "+esc(createdText):"Link Khusus tamu")+'</small></div>'+
        '<div class="ud-link-meta">'+(habis?'<span>🔒 Tertutup · masa aktif sudah habis</span>'
          :terkunci?'<span>🔒 Terkunci · di atas batas '+limitText(limits.guestLimit)+
          ' tamu paket Perak</span>':"")+
        '<span>Kabar Kehadiran: '+esc(kabar?labelsKabar[kabar.status]:"Belum memberi kabar")+'</span>'+
        '<span>Dibuka '+link.opens+' kali</span>'+
        (link.lastOpenedAt?'<span>Terakhir dibuka '+esc(TK.formatDateTime(link.lastOpenedAt))+'</span>':'<span>Belum pernah dibuka</span>')+'</div>'+
        '<code class="ud-link-url">'+esc(habis
          ?"Link tertutup karena masa aktif sudah habis. Link tidak dihapus."
          :terkunci
          ?"Link terkunci karena di atas batas tamu paket Perak. Link tidak dihapus."
          :url)+'</code>'+
        '<div class="ud-link-actions">'+
        '<a class="mini-btn solid" href="'+esc(terkunci?"#":url)+'" data-link-action="open"'+
          (terkunci?' aria-disabled="true" tabindex="-1" style="opacity:.55;pointer-events:none"':"")+'>Buka undangan</a>'+
        '<button class="mini-btn" type="button" data-link-action="share"'+(terkunci?" disabled":"")+'>Bagikan</button>'+
        '<button class="mini-btn" type="button" data-link-action="copy"'+(terkunci?" disabled":"")+'>Salin link</button>'+
        '<button class="mini-btn" type="button" data-link-action="wa"'+(terkunci?" disabled":"")+'>Salin teks WhatsApp</button>'+
        '<button class="mini-btn" type="button" data-link-action="edit"'+(habis?" disabled":"")+'>Edit nama</button>'+
        '<button class="mini-btn bahaya" type="button" data-link-action="delete">Hapus</button></div>'+
        '<form class="ud-link-edit" hidden><div class="field"><label>Nama tamu baru</label>'+
        '<input type="text" value="'+esc(link.name)+'"></div>'+
        '<div class="ud-tools-row"><button class="mini-btn solid" type="submit">Simpan nama</button>'+
        '<button class="mini-btn" type="button" data-link-action="edit-batal">Batal</button></div></form>';
      item.querySelector('[data-link-action="open"]').addEventListener("click",function(event){
        if(terkunci){ event.preventDefault(); return; }
        var terbuka=openGuestInvitation({kind:"account",id:account.id,draft:draft,localDraft:draft,guestName:link.name,linkSlug:link.slug,countOpen:true},this);
        if(terbuka) event.preventDefault();
      });
      item.querySelector('[data-link-action="share"]').addEventListener("click",function(){
        shareGuestLink(account,draft,link,url);
      });
      item.querySelector('[data-link-action="copy"]').addEventListener("click",function(){
        copyText(url).then(function(ok){
          setText("udGuestStatus",ok?"Link Khusus untuk "+link.name+" tersalin ✓":"Link belum bisa disalin otomatis. Tekan lama link di atas lalu salin manual ya.");
        });
      });
      item.querySelector('[data-link-action="wa"]').addEventListener("click",function(){
        copyText(shareTextFor(account,draft,link,url)).then(function(ok){
          setText("udGuestStatus",ok?"Teks WhatsApp untuk "+link.name+" tersalin ✓ Tinggal tempel ke chat tamu itu."
            :"Teks WhatsApp belum bisa disalin otomatis di perangkat ini.");
        });
      });
      var editForm=item.querySelector(".ud-link-edit");
      item.querySelector('[data-link-action="edit"]').addEventListener("click",function(){
        editForm.hidden=false; editForm.querySelector("input").focus();
      });
      item.querySelector('[data-link-action="edit-batal"]').addEventListener("click",function(){ editForm.hidden=true; });
      editForm.addEventListener("submit",function(e){
        e.preventDefault();
        var namaBaru=editForm.querySelector("input").value.trim().replace(/\s+/g," ");
        if(!namaBaru){ setText("udGuestStatus","Nama tamu tidak boleh kosong."); return; }
        if(draft.links.some(function(l){ return l.id!==link.id&&l.name.toLowerCase()===namaBaru.toLowerCase(); })){
          setText("udGuestStatus","Link untuk "+namaBaru+" sudah ada."); return;
        }
        var namaLama=link.name;
        link.name=namaBaru;
        var base=slugify(namaBaru),slug=base,counter=2;
        while(draft.links.some(function(l){ return l.id!==link.id&&l.slug===slug; })){ slug=base+"-"+counter; counter++; }
        link.slug=slug;
        draft.rsvp.forEach(function(r){ if(r.name===namaLama) r.name=namaBaru; });
        saveState(); renderDynamic();
        setText("udGuestStatus","Nama tamu diganti menjadi "+namaBaru+" ✓ Link dan Kabar Kehadirannya ikut berubah.");
      });
      item.querySelector('[data-link-action="delete"]').addEventListener("click",function(){
        var btn=this;
        confirmDelete(btn,"link "+link.name,function(){
          draft.links=draft.links.filter(function(l){ return l.id!==link.id; });
          saveState(); renderDynamic();
          setText("udGuestStatus","Link Khusus untuk "+link.name+" sudah dihapus.");
          document.getElementById("udGuestName").focus();
        });
      });
      list.appendChild(item);
    });
    if(!tampil) list.innerHTML='<div class="ud-empty">Tidak ada tamu yang cocok dengan pencarian atau saringan ini.</div>';
    setText("udGuestCount",draft.links.length+" Link Khusus dibuat"+(tampil!==draft.links.length?", "+tampil+" tampil":""));
    setText("udStatLinks",draft.links.length);
  }


  var kabarFilter="semua",lastDeletedKabar=null;
  function renderRsvp(){
    var account=currentAccount(),draft=currentDraft();
    if(!account||!draft) return;
    var counts={ya:0,ragu:0,tidak:0};
    var totalOrang=0;
    draft.rsvp.forEach(function(r){
      if(counts[r.status]!==undefined) counts[r.status]++;
      if(r.status==="ya") totalOrang+=Math.max(1,parseInt(r.partySize,10)||1);
    });
    var ucapanCount=draft.rsvp.filter(function(r){return r.message&&!r.hidden;}).length;
    var belumNames=[];
    if(draft.package==="Perak"){
      draft.links.forEach(function(l){
        if(!draft.rsvp.some(function(r){ return r.name===l.name; })) belumNames.push(l.name);
      });
    }
    setText("udStatHadir",counts.ya); setText("udStatRagu",counts.ragu); setText("udStatTidak",counts.tidak);
    setText("udStatUcapan",ucapanCount);
    setText("udTopKabarCount",draft.rsvp.length);
    setText("udTopKabarDetail",counts.ya+" hadir ("+totalOrang+" orang) · "+counts.ragu+" masih ragu · "+counts.tidak+" tidak hadir");
    setText("udTopUcapanCount",ucapanCount);
    var terbaru=draft.rsvp.filter(function(r){return r.message&&!r.hidden;})[0];
    setText("udTopUcapanDetail",terbaru?terbaru.name+": “"+terbaru.message+"”":"Doa terbaru dari tamu undanganmu");
    document.getElementById("udRsvpSummary").innerHTML=
      "<span>"+counts.ya+" hadir · "+totalOrang+" orang</span><span>"+counts.ragu+" masih ragu</span><span>"+
      counts.tidak+" tidak hadir</span><span>"+belumNames.length+" belum menjawab</span><span>"+
      ucapanCount+" ucapan tampil</span>";
    document.querySelectorAll("[data-kabar-filter]").forEach(function(b){
      b.setAttribute("aria-pressed",b.getAttribute("data-kabar-filter")===kabarFilter?"true":"false");
    });
    var labels={ya:"Hadir",ragu:"Masih ragu",tidak:"Tidak hadir"};
    var list=document.getElementById("udRsvpList");
    var tampil=draft.rsvp.filter(function(r){ return kabarFilter==="semua"||r.status===kabarFilter; });
    if(kabarFilter==="belum") tampil=[];
    list.innerHTML=tampil.length?"":'<p class="ud-sub">'+
      (kabarFilter==="belum"?"Lihat daftar belum menjawab di bawah ini.":
       draft.rsvp.length?"Tidak ada Kabar Kehadiran pada saringan ini.":"Belum ada Kabar Kehadiran masuk.")+"</p>";
    tampil.forEach(function(r){
      var el=document.createElement("div");
      el.className="rsvp-item"+(r.hidden?" tersembunyi":"");
      el.innerHTML='<b>'+esc(r.name)+'</b><span class="hadir-tag hadir-'+esc(r.status)+'">'+esc(labels[r.status])+'</span>'+
        (r.hidden&&r.message?'<span class="hadir-tag tag-sembunyi">Ucapan disembunyikan</span>':'')+
        '<p class="ud-sub" style="margin:4px 0">'+(r.status==="ya"?(r.partySize||1)+" orang · ":"")+
        (r.createdAt?"Masuk "+esc(TK.formatDateTime(r.createdAt)):"Waktu masuk belum tercatat")+'</p>'+
        (r.message?'<p>“'+esc(r.message)+'”</p>':'')+
        '<div class="rsvp-aksi">'+
        (r.message?'<button class="mini-btn kecil" type="button" data-rsvp-aksi="sembunyi">'+(r.hidden?"Tampilkan ucapan":"Sembunyikan ucapan")+'</button>'+
                   '<button class="mini-btn kecil bahaya" type="button" data-rsvp-aksi="hapus-ucapan">Hapus ucapan</button>':'')+
        '<button class="mini-btn kecil bahaya" type="button" data-rsvp-aksi="hapus">Hapus Kabar Kehadiran</button></div>';
      el.querySelectorAll("[data-rsvp-aksi]").forEach(function(btn){
        btn.addEventListener("click",function(){
          var aksi=btn.getAttribute("data-rsvp-aksi");
          var layananKabar=window.TepianKasihLayanan;
          function kabarKeDatabase(janji,berhasil){
            if(!layananKabar||!layananKabar.supabaseSiap()||!/^[0-9a-f-]{36}$/i.test(r.id)){
              setText("udRsvpStatus",berhasil); return;
            }
            janji.then(function(){ setText("udRsvpStatus",berhasil); })
            .catch(function(){
              setText("udRsvpStatus","Perubahan belum tersimpan. Periksa koneksi, lalu coba lagi ya.");
              muatUlangKabar();
            });
          }
          if(aksi==="sembunyi"){ r.hidden=!r.hidden; saveState(); renderDynamic();
            kabarKeDatabase(layananKabar.ubahBaris("kabar_kehadiran",
              "id=eq."+encodeURIComponent(r.id),{hidden:r.hidden}),
              "Ucapan "+r.name+(r.hidden?" disembunyikan dari undangan.":" ditampilkan lagi.")); }
          if(aksi==="hapus-ucapan"){ confirmDelete(btn,"ucapan "+r.name,function(){
            lastDeletedKabar={kind:"ucapan",id:r.id,message:r.message,hidden:r.hidden};
            r.message=""; r.hidden=false; saveState(); renderDynamic();
            kabarKeDatabase(layananKabar.ubahBaris("kabar_kehadiran",
              "id=eq."+encodeURIComponent(r.id),{pesan:"",hidden:false}),
              "Ucapan "+r.name+" sudah dihapus.");
            showKabarUndo("Ucapan "+r.name+" sudah dihapus.");
          }); return; }
          if(aksi==="hapus"){ confirmDelete(btn,"Kabar Kehadiran "+r.name,function(){
            lastDeletedKabar={kind:"kabar",item:clone(r)};
            draft.rsvp=draft.rsvp.filter(function(x){ return x.id!==r.id; });
            saveState(); renderDynamic();
            kabarKeDatabase(layananKabar.hapusBaris("kabar_kehadiran",
              "id=eq."+encodeURIComponent(r.id)),
              "Kabar Kehadiran "+r.name+" sudah dihapus.");
            showKabarUndo("Kabar Kehadiran "+r.name+" sudah dihapus.");
          }); return; }
        });
      });
      list.appendChild(el);
    });
    var belumBox=document.getElementById("udBelumKabar");
    if(belumBox){
      belumBox.innerHTML="<h4 class=\"ud-subjudul\">Belum memberi kabar ("+belumNames.length+")</h4>"+
        (draft.package!=="Perak"
          ?'<p class="ud-sub">Daftar tamu per nama tersedia dari Link Khusus paket Perak. Tamu link polosan tetap bisa mengirim Kabar Kehadiran dan tampil di daftar atas.</p>'
          :belumNames.length
            ?'<ul class="ud-belum-list">'+belumNames.map(function(n){ return "<li>"+esc(n)+"</li>"; }).join("")+"</ul>"
            :'<p class="ud-sub">Semua tamu Link Khusus sudah memberi kabar.</p>');
    }
  }
  function showKabarUndo(message){
    var status=document.getElementById("udRsvpStatus");
    if(!status) return;
    status.innerHTML=esc(message)+' <button class="mini-btn kecil" type="button" id="udKabarUndo">Urungkan</button>';
    var btn=document.getElementById("udKabarUndo");
    if(btn) btn.addEventListener("click",function(){
      var draft=currentDraft();
      if(!draft||!lastDeletedKabar) return;
      if(lastDeletedKabar.kind==="kabar"){
        if(!draft.rsvp.some(function(x){ return x.id===lastDeletedKabar.item.id; }))
          draft.rsvp.unshift(lastDeletedKabar.item);
      }else{
        var r=draft.rsvp.filter(function(x){ return x.id===lastDeletedKabar.id; })[0];
        if(r){ r.message=lastDeletedKabar.message; r.hidden=lastDeletedKabar.hidden; }
      }
      lastDeletedKabar=null; saveState(); renderDynamic();
      setText("udRsvpStatus","Penghapusan diurungkan ✓");
    });
  }

  function muatUlangKabar(){
    var account=currentAccount();
    if(!account) return;
    muatDraftDariDatabase(account.id).then(function(dariDb){
      if(!dariDb) return;
      TK.pasangAkunServer({id:account.id,name:account.name,email:account.email,
        slug:dariDb.row.slug},dariDb.draft);
      refreshState(); renderDynamic();
    }).catch(function(){});
  }
  function renderHelpList(draft){
    var list=document.getElementById("udHelpList");
    if(!list) return;
    var items=(draft.helpMessages||[]).slice().sort(function(a,b){
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
    if(!items.length){
      list.innerHTML='<p class="ud-sub">Belum ada pesan bantuan. Tulis pesanmu di atas, lalu kirim ke admin di sini atau lewat WhatsApp.</p>';
      return;
    }
    list.innerHTML=items.map(function(h){
      return '<article class="help-item"><div class="help-top">'+
        '<span class="help-tag '+(h.kind==="terima-jadi"?"terima":"tanya")+'">'+esc(helpKindLabel(h.kind))+'</span>'+
        '<span class="help-tag '+(h.reply?"sudah":"belum")+'">'+(h.reply?"Sudah dibalas admin":"Menunggu balasan admin")+'</span>'+
        (h.createdAt?'<small>'+esc(TK.formatDateTime(h.createdAt))+'</small>':"")+'</div>'+
        '<p>“'+esc(h.message)+'”</p>'+
        (h.reply?'<p class="help-reply"><b>Balasan admin:</b> '+esc(h.reply)+
          (h.repliedAt?'<br><small>'+esc(TK.formatDateTime(h.repliedAt))+'</small>':"")+'</p>':"")+
        '</article>';
    }).join("");
  }
  function renderHelp(){
    var account=currentAccount(),draft=currentDraft(),btn=document.getElementById("udHelpWaBtn");
    if(!account||!draft||!btn) return;
    renderHelpList(draft);
    var number=TK.getAdminWhatsapp();
    var kindEl=document.querySelector('input[name="udHelpKind"]:checked');
    var kind=kindEl?kindEl.value:"tanya";
    var extra=document.getElementById("udHelpMessage").value.trim();
    var tpl=templateById(draft.templateId);
    var priorityBox=document.getElementById("udPriorityNote");
    if(priorityBox){
      if(hasFeature(draft,"priority")){
        priorityBox.hidden=false;
        priorityBox.innerHTML="<span>Bantuan prioritas &amp; revisi didahulukan aktif untuk paket Emasmu.</span>";
      }else{
        priorityBox.hidden=false;
        priorityBox.innerHTML="<span>🔒 Bantuan prioritas &amp; revisi didahulukan terkunci di template kategori "+
          esc(draft.package)+". Fitur ini untuk template kategori Emas. Bantuan admin biasa tetap bisa dipakai.</span>"+
          '<button class="mini-btn kecil" type="button" data-priority-upgrade>Ubah Template</button>';
        priorityBox.querySelector("[data-priority-upgrade]").addEventListener("click",function(){
          featureLockPopup("Bantuan prioritas & revisi didahulukan","Emas");
        });
      }
    }
    var text="Halo admin TepianKasih, saya "+account.name+". "+
      (kind==="terima-jadi"
        ?"Saya minta dibantu sampai jadi (terima jadi) untuk undangan saya."
        :"Saya bingung cara pakai dashboard undangan saya, mohon dibantu ya.")+
      "\nUndangan: "+shortName(draft.content.bride,"")+" & "+shortName(draft.content.groom,"")+
      " · Template "+tpl.name+" · Paket "+draft.package+
      " · Status "+STATUS_LABEL[statusKey(draft)]+
      " · Masa aktif "+activeInfo(draft).summary+"."+
      (hasFeature(draft,"priority")?"\nPaket Emas: mohon bantuan prioritas & revisi didahulukan.":"")+
      (extra?"\n\n"+extra:"");
    if(number){
      btn.href="https://wa.me/"+number+"?text="+encodeURIComponent(text);
      btn.removeAttribute("aria-disabled");
      btn.style.opacity="";
      btn.textContent="Chat WhatsApp Admin";
      setText("udHelpLabel","Tombol langsung membuka WhatsApp admin 0815-2846-9182");
      setText("udHelpStatus","Tombol di atas langsung membuka WhatsApp admin dengan teks sesuai kebutuhanmu yang sudah terisi.");
    }else{
      btn.href="#";
      btn.setAttribute("aria-disabled","true");
      btn.style.opacity=".65";
      btn.textContent="Chat WhatsApp Admin";
      setText("udHelpLabel","Tombol membuka WhatsApp admin 0815-2846-9182");
      setText("udHelpStatus","Chat WhatsApp admin bisa dibuka lewat tombol di atas, atau hubungi 0815-2846-9182.");
    }
  }
  var latestUcapan=TK.latestUcapan;
  function renderNextStep(draft,key){
    var c=draft.content;
    var lengkap=!!(c.bride&&c.groom&&c.akadDate&&(c.resepsiVenue||c.akadVenue)&&(c.resepsiCity||c.akadCity));
    var step=2,title="Lengkapi isi undanganmu",
      text="Isi nama mempelai, tanggal, dan lokasi acara. Setiap perubahan langsung terlihat di pratinjau.",
      btn="Edit isi undangan",target="udEditCard";
    if(key==="habis"){ step=5; title="Masa aktif undanganmu sudah habis";
      text="Undangan untuk tamu sedang ditutup. Minta admin memperpanjang masa aktif supaya undangan bisa dibuka lagi.";
      btn="Minta bantuan admin"; target="udHelpCard"; }
    else if(key==="menunggu"){ step=4; title="Tinggal menunggu pembayaran lunas";
      text="Sebelum lunas belum ada link undangan. Setelah admin menandai lunas, hitung mundur masa aktif langsung berjalan dan link undangan baru dibuat untuk dibagikan.";
      btn="Lihat pembayaran"; target="udPaymentCard"; }
    else if(key==="sembunyi"){ step=5; title="Undanganmu sedang disembunyikan";
      text="Tamu belum bisa melihat isi undangan. Nyalakan sakelar terbit di ringkasan bila sudah siap dibagikan.";
      btn="Ke sakelar terbit"; target="udSummaryCard"; }
    else if(key==="aktif"||key==="selesai"){ step=5;
      if(draft.package==="Perak"&&draft.links.length){ title="Undangan siap dibagikan";
        text="Kamu sudah punya "+draft.links.length+" Link Khusus dan link polosan. Bagikan ke tamu, atau buat link baru untuk tamu lain.";
        btn="Bagikan Link"; }
      else if(draft.package==="Perak"){ title="Buat Link Khusus untuk tamu pertamamu";
        text="Pembayaran sudah lunas. Tulis nama tamu, buat Link Khususnya, lalu langsung bagikan. Link polosan juga sudah bisa dibagikan.";
        btn="Buat Link Khusus"; }
      else{ title="Bagikan link polosan undanganmu";
        text="Pembayaran sudah lunas, jadi link polosan sudah bisa dibagikan ke semua tamu. Link Khusus nama tamu hanya untuk paket Perak.";
        btn="Bagikan Link Polosan"; }
      target="udGuestCard"; }
    else if(!draft.templateChosen&&draft.payment==="belum"){ step=1; title="Pilih template dulu";
      text="Kamu belum memilih template. Klik template yang paling cocok, setelah itu baru edit isi undanganmu. Masa aktif berlaku setelah melakukan pembayaran.";
      btn="Pilih template"; target="udTemplateCard"; }
    else if(lengkap){ step=3; title="Lihat pratinjau, lalu lanjut bayar";
      text="Nama, tanggal, dan lokasi sudah terisi. Periksa pratinjau sekali lagi; masa aktif baru berjalan setelah pembayaran lunas.";
      btn="Lihat pratinjau"; target="udPreviewCard"; }
    setText("udNextTitle",title); setText("udNextText",text);
    var nextBtn=document.getElementById("udNextBtn");
    if(nextBtn){ nextBtn.textContent=btn; nextBtn.setAttribute("data-next-target",target); }
    setText("udStepShareTitle",draft.package==="Perak"?"Bagikan Link Khusus":"Bagikan link polosan");
    document.querySelectorAll(".ud-flow .ud-step").forEach(function(el,i){
      var no=i+1,note=el.querySelector("[data-step-note]");
      el.classList.toggle("selesai",no<step);
      if(no===step) el.setAttribute("aria-current","step"); else el.removeAttribute("aria-current");
      var badge=el.querySelector(".ud-step-no"); if(badge) badge.textContent=no<step?"✓":String(no);
      if(note){
        if(!note.dataset.desc) note.dataset.desc=note.textContent;
        note.textContent=(no<step?"Selesai · ":no===step?"Sekarang · ":"")+note.dataset.desc;
      }
    });
  }
  function syncPreviewPanel(){
    var panel=document.getElementById("udPreviewPanel"),host=document.getElementById("udPreviewPanelScreen"),
        screen=document.getElementById("udPreviewScreen");
    if(!panel||panel.hidden||!host||!screen) return;
    var clone=screen.cloneNode(true);
    clone.removeAttribute("id");
    clone.querySelectorAll("[id]").forEach(function(el){ el.removeAttribute("id"); });
    clone.querySelectorAll("button,a,input,textarea,select").forEach(function(el){
      el.setAttribute("tabindex","-1"); if(el.tagName==="BUTTON") el.disabled=true;
    });
    host.innerHTML=""; host.appendChild(clone);
  }
  function confirmDelete(btn,label,action){
    if(btn.getAttribute("data-confirm-hapus")==="1"){ action(); return; }
    var asli=btn.textContent;
    btn.setAttribute("data-confirm-hapus","1");
    btn.textContent="Yakin hapus "+label+"? Klik lagi";
    btn.setAttribute("aria-label","Konfirmasi hapus "+label+". Klik lagi untuk menghapus.");
    window.setTimeout(function(){
      if(document.body.contains(btn)&&btn.getAttribute("data-confirm-hapus")==="1"){
        btn.removeAttribute("data-confirm-hapus"); btn.textContent=asli; btn.removeAttribute("aria-label");
      }
    },5000);
  }
  var renderQueued=false;
  function scheduleRenderDynamic(){
    if(renderQueued) return; renderQueued=true;
    window.requestAnimationFrame(function(){ renderQueued=false; renderDynamic(); });
  }
  function renderDynamic(){
    var account=currentAccount(),draft=currentDraft();
    if(!account||!draft) return;
    var tpl=templateById(draft.templateId),c=draft.content;
    var brideShort=displayShort(draft,"bride"),groomShort=displayShort(draft,"groom");
    var names=brideShort+" & "+groomShort;
    var namesFull=fullNames(draft);
    var dateText=formatDate(c.akadDate,true);
    var location=locationSummary(draft);
    var key=statusKey(draft),limits=PACKAGES[draft.package];
    var totalOpens=draft.links.reduce(function(sum,l){ return sum+l.opens; },0);

    applyColors(dashboard,draft.colors);
    setText("udGreeting","Halo, "+shortName(account.name,"")+". Undanganmu siap diatur.");
    setText("udAccountAvatar",account.initial);
    setText("udAccountName",account.name);
    setText("udAccountEmail",account.email);
    var miniCover=document.getElementById("udMiniCover");
    if(miniCover){ miniCover.style.background=draft.colors.primary; miniCover.style.color=contrastColor(draft.colors.primary); }
    setText("udMiniNames",names);
    setText("udMiniDate",dateText);
    document.getElementById("udMiniOrn").innerHTML=ornamentSVG(ornamentOf(draft));
    var status=document.getElementById("udInviteStatus");
    var active=activeInfo(draft);
    status.textContent=STATUS_LABEL[key];
    status.className="ud-status"+(key==="aktif"?"":key==="habis"?" habis":" draft");
    setText("udInviteNames",namesFull);
    setText("udInviteIntro",
      key==="habis"?"Masa aktif undanganmu sudah habis dan undangan untuk tamu sudah ditutup. Hubungi admin TepianKasih untuk memperpanjangnya.":
      key==="aktif"?"Undanganmu sudah terbit dan siap dibagikan ke tamu. Hitung mundur masa aktifnya sedang berjalan; kamu tetap bisa mengubah isi dan warnanya.":
      key==="sembunyi"?"Undanganmu sudah dibayar tapi sedang disembunyikan. Hitung mundur masa aktif tetap berjalan; nyalakan sakelar terbit bila sudah siap dibagikan.":
      key==="menunggu"?"Pesananmu menunggu pembayaran. Masa aktif berlaku setelah melakukan pembayaran; hitung mundurnya belum berjalan selama belum lunas. Setelah admin menandai lunas, masa aktif langsung mulai dan undangan bisa diterbitkan.":
      "Undanganmu masih disusun. Lengkapi isinya, lihat pratinjau, lalu lanjut ke pembayaran. Masa aktif berlaku setelah melakukan pembayaran, jadi selama masih edit hitung mundurnya belum berjalan.");
    setText("udDataDate",dateText);
    setText("udDataTime",formatTime(c.akadTime));
    setText("udDataTemplate",draft.templateChosen?tpl.name+(tpl.tanpaWajah?" · Tanpa Wajah":""):"Belum dipilih");
    setText("udDataPackage",draft.package+": "+limits.priceText+" · masa aktif "+limits.activeMonths+" bulan");
    setText("udDataLocation",location);
    setText("udDataPayment",PAYMENT_LABEL[draft.payment]);
    setText("udDataActive",draft.package+" · "+active.summary);
    setText("udDataActiveStart",active.startText);
    setText("udDataActiveEnd",active.endText);
    setText("udDataActiveRemaining",active.remainingText);
    setText("udActiveHeadline",active.headline);
    setText("udActiveDetail",active.detail);
    setText("udDataOpens",draft.opens+" kali");
    setText("udDataLimits","Tamu "+draft.links.length+"/"+limitText(limits.guestLimit)+
      " · Foto "+draft.gallery.length+"/"+limits.photoLimit);
    renderNextStep(draft,key);
    setText("udStatLinks",draft.links.length);
    setText("udStatOpens",totalOpens);

    var toggle=document.getElementById("udPublishToggle");
    toggle.disabled=draft.payment!=="dibayar"||active.expired;
    toggle.setAttribute("aria-checked",draft.published&&!active.expired?"true":"false");
    setText("udPublishLabel",active.expired?"Undangan tertutup, masa aktif habis":
      draft.published?"Undangan terbit":"Undangan belum terbit");
    setText("udPublishNote",active.expired
      ?"Masa aktif berakhir pada "+active.endText+". Tamu hanya melihat keterangan bahwa undangan sudah ditutup. Admin bisa memperpanjang masa aktif dari panel admin."
      :draft.payment!=="dibayar"
      ?"Undangan baru bisa diterbitkan setelah pembayaran ditandai lunas oleh admin. Masa aktif berlaku setelah melakukan pembayaran, jadi hitung mundurnya belum berjalan."
      :draft.published?"Tamu yang membuka link undangan akan melihat undangan ini. Matikan sakelar untuk menyembunyikannya; hitung mundur masa aktif tetap berjalan."
      :"Undangan sedang disembunyikan. Tamu yang membuka link akan melihat pemberitahuan, bukan isi undangan. Hitung mundur masa aktif tetap berjalan.");

    document.getElementById("udPreviewOrn").innerHTML=ornamentSVG(ornamentOf(draft));
    setText("udPreviewCoverLabel",c.coverLabel||"Undangan pernikahan");
    setText("udPreviewGreeting",c.guestGreeting||"Kepada Yth. Bapak/Ibu/Saudara/i");
    setText("udPreviewOpenText",c.openButtonText||"Buka Undangan");
    document.getElementById("udPreviewScreen").style.fontFamily=fontFamilyOf(draft);
    setText("udPreviewBride",brideShort);
    setText("udPreviewGroom",groomShort);
    setText("udPreviewDate",dateText);
    setText("udPreviewGuest",draft.package==="Perak"&&draft.links.length?draft.links[0].name:draft.package==="Perak"?"Bapak Ahmad & Keluarga":"Bapak/Ibu/Saudara/i");
    var coverPrev=document.querySelector("#udPreviewScreen .ud-cover");
    if(coverPrev){
      var cpPrev=safeImageSrc(c.coverPhoto);
      var showCp=cpPrev&&!tpl.tanpaWajah;
      coverPrev.style.backgroundImage=showCp?"url("+cpPrev+")":"";
      coverPrev.classList.toggle("ada-foto-sampul",!!showCp);
    }
    var kurang=[];
    if(!c.bride.trim()) kurang.push("nama mempelai perempuan");
    if(!c.groom.trim()) kurang.push("nama mempelai laki-laki");
    if(!c.akadDate) kurang.push("tanggal akad");
    if(!c.akadVenue.trim()&&!c.resepsiVenue.trim()) kurang.push("nama lokasi acara");
    if(!c.akadCity.trim()&&!c.resepsiCity.trim()) kurang.push("kota acara");
    setText("udMissingNote",kurang.length?"Yang masih kurang: "+kurang.join(", ")+".":"Isi utama undangan sudah lengkap ✓");
    var previewBody=document.getElementById("udPreviewBody");
    var bannerPreview=active.expired
      ?'<div class="guest-banner">Masa aktif sudah habis: tamu yang membuka link hanya melihat keterangan undangan tertutup. Isi di bawah ini pratinjau untukmu.</div>'
      :draft.payment!=="dibayar"
      ?'<div class="guest-banner">Belum lunas: tamu belum bisa membuka undangan ini dan belum ada link undangan. Isi di bawah ini pratinjau untukmu, persis seperti yang akan dilihat tamu setelah lunas.</div>'
      :!draft.published
      ?'<div class="guest-banner">Undangan sedang disembunyikan: tamu yang membuka link hanya melihat keterangan disembunyikan. Isi di bawah ini pratinjau untukmu.</div>'
      :"";
    var rsvpPreview=c.showRsvp==="tidak"?""
      :'<div class="guest-rsvp"><h3>'+esc(c.rsvpTitle||"Kabar Kehadiran")+'</h3>'+
       (c.rsvpNote?'<p>'+esc(c.rsvpNote)+'</p>':"")+
       '<div class="guest-rsvp-actions" role="group" aria-label="Pilihan kehadiran (pratinjau)">'+
       ["Hadir","Masih ragu","Tidak hadir"].map(function(pilihan){
         return '<button class="feat-btn" type="button" data-preview-rsvp="'+pilihan+'" aria-pressed="false">'+pilihan+'</button>';
       }).join("")+'</div>'+
       '<div class="field"><label>Jumlah orang yang datang</label>'+
       '<select data-preview-party aria-label="Jumlah orang yang datang (pratinjau)">'+
       '<option value="1">1 orang</option><option value="2">2 orang</option><option value="3">3 orang</option>'+
       '<option value="4">4 orang</option><option value="5">5 orang atau lebih</option></select></div>'+
       '<div class="field"><label>Ucapan &amp; doa</label>'+
       '<textarea data-preview-wish placeholder="Tulis ucapan untuk kedua mempelai"></textarea></div>'+
       '<button class="btn" type="button" data-preview-send>Kirim Kabar Kehadiran</button></div>';
    previewBody.innerHTML=bannerPreview+
      invitationHTML(draft,{forGuest:true,latestUcapan:latestUcapan(draft)})+
      rsvpPreview+closingHTML(draft);
    document.getElementById("udPreviewWatermark").hidden=hasFeature(draft,"noWatermark")||active.expired;
    syncPreviewPanel();
    tickCountdowns();
    setText("udCountdownHint",c.showCountdown==="tidak"
      ?"Hitung mundur sedang disembunyikan dari undangan tamu. Bila ditampilkan lagi, hitung mundurnya mengikuti tanggal dan jam acara yang sudah kamu atur."
      :c.akadDate
        ?"Hitung mundur pernikahan mengikuti tanggal dan jam acara yang sudah kamu atur: "+
          formatDate(c.akadDate,true)+" pukul "+formatTime(c.akadTime)+
          ". Kalau tanggal atau jam acara diubah, hitung mundurnya otomatis ikut berubah, tidak perlu diatur terpisah. Pratinjau di samping dan undangan tamu memakai tanggal yang sama."
        :"Isi tanggal dan jam acara di atas, hitung mundur pernikahannya otomatis mengikuti tanggal dan jam itu. Kalau nanti diubah, hitung mundurnya ikut berubah sendiri.");
    setText("udPayNames",namesFull);
    setText("udPayTemplate",tpl.name);
    setText("udPayPackage",draft.package+": "+limits.priceText);
    setText("udPayActive",active.summary);
    setText("udPayDate",formatDate(c.akadDate,false));
    setText("udPayMethod",draft.paymentMethod);
    var selisihBayar=TK.waitingAmountOf(draft);
    setText("udPayTotal",draft.activePendingUpgrade&&draft.payment==="menunggu"
      ?TK.rupiah(selisihBayar)+" (selisih naik kategori template, "+TK.rupiah(TK.paidAmountOf(draft))+" sudah masuk)"
      :limits.priceText);
    var payBtn=document.getElementById("udPayBtn");
    payBtn.textContent=active.expired?"Masa aktif habis, minta admin memperpanjang":
      draft.payment==="dibayar"?"Sudah dibayar ✓ masa aktif berjalan":
      draft.payment==="menunggu"?"Menunggu pembayaran, kirim bukti ke admin":"Selesai, lanjut bayar";

    renderTemplates(); renderPackageRow(); renderPresets(); renderLocks(); renderFeatureAccess(); refreshTemplateLock(); renderWizard();
    renderGallery(); renderLinks(); renderRsvp(); renderHelp(); renderForm();
  }
  function markDraftSaved(message){
    saveState();
    var jam=new Date();
    var jamText=("0"+jam.getHours()).slice(-2)+"."+("0"+jam.getMinutes()).slice(-2)+"."+("0"+jam.getSeconds()).slice(-2);
    if(!TK.saveFailed){
      setText("udDraftStatus",message||"Perubahan tersimpan otomatis.");
      setText("udSavedNote","✓ Tersimpan otomatis pukul "+jamText+", sedang dikirim ke akunmu.");
    }
  }


  /* ---------- interaksi dashboard ---------- */
  document.getElementById("udLogoutBtn").addEventListener("click",logout);
  document.querySelectorAll("[data-ud-menu]").forEach(function(b){
    b.addEventListener("click",function(){ showUdPage(b.getAttribute("data-ud-menu")); });
  });
  document.querySelectorAll("[data-ud-target]").forEach(function(b){
    b.addEventListener("click",function(){
      setActiveMenu(b.getAttribute("data-ud-target")); scrollToPart(b.getAttribute("data-ud-target"));
    });
  });
  document.getElementById("udNextBtn").addEventListener("click",function(){
    var target=this.getAttribute("data-next-target")||"udEditCard";
    scrollToPart(target);
  });
  var previewFab=document.getElementById("udPreviewFab"),previewPanel=document.getElementById("udPreviewPanel");
  function setPreviewPanel(open,focus){
    previewPanel.hidden=!open;
    previewFab.setAttribute("aria-expanded",open?"true":"false");
    previewFab.setAttribute("aria-label",open?"Tutup pratinjau undangan":"Lihat pratinjau undangan"); previewFab.lastChild.textContent=open?"Tutup Pratinjau":"Lihat Pratinjau";
    if(open){ syncPreviewPanel(); if(focus) document.getElementById("udPreviewPanelClose").focus(); }
    else if(focus) previewFab.focus();
  }
  previewFab.addEventListener("click",function(){ setPreviewPanel(previewPanel.hidden,true); });
  window.addEventListener("resize",placePreviewCard);
  showUdPage(currentUdPage,{scroll:false});
  document.getElementById("udPreviewPanelClose").addEventListener("click",function(){ setPreviewPanel(false,true); });
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&!previewPanel.hidden&&!dashboard.hidden) setPreviewPanel(false,true);
  });
  function syncBottomNavViewport(){
    var vv=window.visualViewport;
    var offset=vv?Math.max(0,window.innerHeight-vv.height-vv.offsetTop):0;
    dashboard.style.setProperty("--ud-keyboard-offset",Math.round(offset)+"px");
  }
  if(window.visualViewport){
    window.visualViewport.addEventListener("resize",syncBottomNavViewport);
    window.visualViewport.addEventListener("scroll",syncBottomNavViewport);
  }
  window.addEventListener("resize",syncBottomNavViewport);
  syncBottomNavViewport();
  function applyContentEdit(draft,id,value){
    var key=FIELD_MAP[id],old=draft.content[key];
    if(["mapUrl","videoUrl","liveUrl","musicUrl","qrisImage","coverPhoto","bridePhoto","groomPhoto"].indexOf(key)<0)
      value=TK.tanpaPisahPanjang(value);
    draft.content[key]=value;
    /* kolom utama di atas ikut mengisi resepsi bila resepsi belum diubah sendiri */
    var pair={akadDate:"resepsiDate",akadVenue:"resepsiVenue",akadCity:"resepsiCity"}[key];
    if(pair&&(id==="udDate"||id==="udVenue"||id==="udCity")&&
       (!draft.content[pair]||draft.content[pair]===old))
      draft.content[pair]=value;
    /* nama panggilan yang masih sama dengan kata pertama nama lama ikut
       berubah, supaya sampul dan ringkasan tidak menampilkan nama lama.
       Nama panggilan yang memang ditulis beda tidak diganggu. */
    var shortKey={bride:"brideShort",groom:"groomShort"}[key];
    if(shortKey&&draft.content[shortKey]&&
       draft.content[shortKey].trim()===shortName(old,""))
      draft.content[shortKey]=shortName(value,"");
  }
  Object.keys(FIELD_MAP).forEach(function(id){
    var el=document.getElementById(id);
    if(!el) return;
    el.addEventListener("input",function(){
      var draft=currentDraft();
      if(!draft) return;
      applyContentEdit(draft,id,this.value);
      autoGrow(this);
      markDraftSaved("Perubahan tersimpan otomatis. Pratinjau langsung berubah.");
      scheduleRenderDynamic();
    });
    el.addEventListener("change",function(){
      var draft=currentDraft();
      if(!draft) return;
      applyContentEdit(draft,id,this.value);
      markDraftSaved("Perubahan tersimpan otomatis. Pratinjau langsung berubah.");
      scheduleRenderDynamic();
    });
  });
  document.querySelectorAll('input[name="udMusic"]').forEach(function(input){
    input.addEventListener("change",function(){
      var draft=currentDraft();
      if(!draft||!this.checked) return;
      stopMusic(); draft.content.music=this.value;
      markDraftSaved("Musik tersimpan otomatis."); renderDynamic();
      setText("udPreviewStatus",this.value==="tanpa"?"Pratinjau sekarang tanpa musik.":"Musik bisa diputar dari pratinjau.");
    });
  });
  document.getElementById("udContentForm").addEventListener("submit",function(e){
    e.preventDefault();
    var draftCek=currentDraft();
    if(draftCek){
      var masalah=[];
      [["udMapUrl","tautan peta"],["udVideoUrl","tautan video"],["udLiveUrl","tautan siaran langsung"],
       ["udMusicUrl","tautan musik"],["udCoverPhoto","tautan foto sampul"],["udQrisImage","tautan gambar QRIS"]
      ].forEach(function(pair){
        var v=document.getElementById(pair[0]).value.trim();
        if(v&&!/^https?:\/\/[^\s]+$/i.test(v)&&!/^data:image\//i.test(v)) masalah.push(pair[1]);
      });
      var nomor=document.getElementById("udBankNumber").value.replace(/\D/g,"");
      if(document.getElementById("udBankNumber").value.trim()&&nomor.length<5) masalah.push("nomor rekening atau e-wallet");
      if(masalah.length){
        setText("udDraftStatus","Periksa lagi: "+masalah.join(", ")+" belum tepat. Tautan harus diawali http:// atau https://.");
        return;
      }
    }
    markDraftSaved("Isi undangan tersimpan ✓");
    setText("udPreviewStatus","Isi undangan sudah tersimpan. Pratinjau memakai isi terbaru.");
  });
  document.getElementById("udResetContentBtn").addEventListener("click",function(){
    var account=currentAccount(),draft=currentDraft(),btn=this;
    if(!account||!draft) return;
    confirmDelete(btn,"isi editan dan mengosongkan undangan",function(){
    stopMusic();
    draft.content=clone(account.defaultDraft.content);
    markDraftSaved("Isi undangan sudah dikosongkan ✓");
    renderForm(); renderDynamic();
    });
  });
  var colorMap={udColorPrimary:"primary",udHexPrimary:"primary",udColorAccent:"accent",
    udHexAccent:"accent",udColorBackground:"background",udHexBackground:"background"};
  Object.keys(colorMap).forEach(function(id){
    var input=document.getElementById(id);
    input.addEventListener("input",function(){
      var draft=currentDraft(),color=normalizeHex(this.value);
      if(!draft||!color) return;
      draft.colors[colorMap[id]]=color; saveState();
      if(id.indexOf("udColor")===0) document.getElementById(id.replace("udColor","udHex")).value=color.toUpperCase();
      else document.getElementById(id.replace("udHex","udColor")).value=color;
      scheduleRenderDynamic();
      setText("udColorStatus","Warna langsung berubah di pratinjau dan tersimpan otomatis.");
    });
    input.addEventListener("blur",function(){
      if(!currentDraft()) return;
      if(!normalizeHex(this.value)){
        syncColorInputs();
        setText("udColorStatus","Kode warna belum tepat. Contoh yang benar: #123F33.");
      }
    });
  });
  document.getElementById("udSaveColorBtn").addEventListener("click",function(){
    saveState(); renderDynamic();
    setText("udColorStatus","Warna tersimpan ✓ Link undangan akan memakai warna ini.");
  });
  document.getElementById("udResetColorBtn").addEventListener("click",function(){
    var draft=currentDraft();
    if(!draft) return;
    var tpl=templateById(draft.templateId);
    draft.colors=clone(tpl.colors); saveState(); syncColorInputs(); renderDynamic();
    setText("udColorStatus","Warna dikembalikan ke bawaan template "+tpl.name+" dan tersimpan.");
  });
  document.querySelectorAll('input[name="udPaymentMethod"]').forEach(function(input){
    input.addEventListener("change",function(){
      var draft=currentDraft();
      if(!draft||!this.checked) return;
      draft.paymentMethod=this.value; saveState(); renderDynamic();
      setText("udPaymentStatus","Cara bayar diganti ke "+this.value+".");
    });
  });
  document.getElementById("udBackEditBtn").addEventListener("click",function(){
    setActiveMenu("udEditCard"); scrollToPart("udEditCard");
  });
  document.getElementById("udPayBtn").addEventListener("click",function(){
    var draft=currentDraft();
    if(!draft) return;
    if(draft.payment==="dibayar"){
      setText("udPaymentStatus",isActiveExpired(draft)
        ?"Masa aktif undanganmu sudah habis pada "+activeInfo(draft).endText+". Minta admin memperpanjang masa aktif supaya undangan tamu terbuka lagi."
        :"Undanganmu sudah dibayar. "+activeInfo(draft).detail+" Sakelar terbit ada di halaman Undangan.");
      return;
    }
    var c=draft.content,missing=[];
    if(!c.bride.trim()) missing.push(["udBride","nama mempelai wanita"]);
    if(!c.groom.trim()) missing.push(["udGroom","nama mempelai pria"]);
    if(!c.akadDate) missing.push(["udAkadDate","tanggal akad"]);
    if(!c.akadVenue.trim()&&!c.resepsiVenue.trim()) missing.push(["udAkadVenue","nama lokasi acara"]);
    if(!c.akadCity.trim()&&!c.resepsiCity.trim()) missing.push(["udAkadCity","kota acara"]);
    if(missing.length){
      setText("udPaymentStatus","Sebentar, "+missing[0][1]+" masih kosong. Lengkapi dulu ya, draftmu tetap tersimpan.");
      var kolomKosong=document.getElementById(missing[0][0]);
      setActiveMenu("udEditCard"); scrollToPart("udEditCard",{editStep:editStepOf(kolomKosong)});
      window.setTimeout(function(){ if(kolomKosong) kolomKosong.focus(); },500);
      return;
    }
    var payBtnEl=document.getElementById("udPayBtn");
    payBtnEl.disabled=true; payBtnEl.setAttribute("aria-busy","true");
    draft.payment="menunggu"; draft.published=false;
    if(!draft.activePendingUpgrade){ draft.paidAmount=0; draft.paidPackage=""; }
    TK.bumpRev(draft);
    saveState(); renderDynamic();
    window.setTimeout(function(){
      payBtnEl.disabled=false; payBtnEl.removeAttribute("aria-busy");
    },350);
    setText("udPaymentStatus","Pesananmu tercatat menunggu pembayaran. Bayar lewat "+draft.paymentMethod+" sesuai arahan admin di WhatsApp 0815-2846-9182, lalu kirim bukti bayarnya ke sana. Masa aktif "+PACKAGES[draft.package].activeMonths+" bulan baru berjalan setelah admin menandai pembayaranmu lunas, dan link undangan dibuat setelah itu.");
    var layananBayar=window.TepianKasihLayanan,akunBayar=currentAccount();
    if(layananBayar&&layananBayar.supabaseSiap()&&akunBayar){
      layananBayar.userSaatIni().then(function(user){
        if(!user) return;
        return layananBayar.simpanBaris("undangan",
          layananBayar.barisUndangan(draft,user.id,akunBayar.slug),{onConflict:"slug"})
        .then(function(rows){
          var undanganId=rows&&rows[0]?rows[0].id:null;
          return layananBayar.ambilBaris("pembayaran",
            "user_id=eq."+encodeURIComponent(user.id)+
            "&status=eq.menunggu&select=id&limit=1").then(function(ada){
            if(ada&&ada[0]) return ada;
            return layananBayar.simpanBaris("pembayaran",
              layananBayar.barisPembayaran(draft,undanganId,user.id,
                PACKAGES[draft.package].price,draft.paymentMethod));
          });
        });
      }).catch(function(){});
    }
  });
  document.getElementById("udPublishToggle").addEventListener("click",function(){
    var draft=currentDraft();
    if(!draft||draft.payment!=="dibayar"||isActiveExpired(draft)) return;
    draft.published=!draft.published;
    saveState(); renderDynamic();
    if(window.TepianKasihPopup) window.TepianKasihPopup.berhasil(
      draft.published?"Undangan diterbitkan":"Undangan disembunyikan",
      draft.published
        ?"Tamu yang membuka link undangan sekarang bisa melihat isi undanganmu."
        :"Tamu yang membuka link akan melihat pemberitahuan, bukan isi undangan. Hitung mundur masa aktif tetap berjalan.");
  });
  document.getElementById("udGuestForm").addEventListener("submit",function(e){
    e.preventDefault();
    var draft=currentDraft(),input=document.getElementById("udGuestName");
    var name=input.value.trim().replace(/\s+/g," ");
    if(!draft) return;
    if(isActiveExpired(draft)){
      setText("udGuestStatus","Masa aktif sudah habis, link tidak bisa dibuat. Minta admin memperpanjang masa aktif dulu ya.");
      return;
    }
    if(draft.payment!=="dibayar"){
      setText("udGuestStatus","🔒 Link belum bisa dibuat. Kamu belum membayar, jadi belum ada link undangan apa pun. Selesaikan pembayaran dulu ya.");
      scrollToPart("udPaymentCard"); return;
    }
    if(draft.package!=="Perak"){
      featureLockPopup("Link Khusus nama tamu","Perak",function(){ showUdPage("link"); });
      setText("udGuestStatus","🔒 Link Khusus nama tamu hanya untuk paket Perak. Paket "+draft.package+" memakai link polosan.");
      return;
    }
    if(!name){ setText("udGuestStatus","Tulis nama tamunya dulu ya."); input.focus(); return; }
    var result=addGuestLinks(draft,[name]);
    if(!result.added.length){
      setText("udGuestStatus",result.skipped[0]&&result.skipped[0].indexOf("batas")>=0
        ?"Batas tamu paket "+draft.package+" sudah penuh ("+PACKAGES[draft.package].guestLimit+" tamu). Pilih template kategori lebih tinggi untuk menambah tamu."
        :"Link untuk "+name+" sudah ada, tidak dibuat dobel.");
      return;
    }
    saveState(); input.value=""; renderDynamic();
    setText("udGuestStatus","Link Khusus untuk "+name+" sudah dibuat ✓ Nama itu akan tertulis di halaman pembuka undangan.");
    var firstShare=document.querySelector('#udGuestList [data-link-action="share"]');
    if(firstShare) firstShare.focus();
  });
  document.getElementById("udBulkBtn").addEventListener("click",function(){
    var draft=currentDraft(),ta=document.getElementById("udBulkGuests");
    if(!draft) return;
    if(isActiveExpired(draft)){
      setText("udBulkStatus","Masa aktif sudah habis, link tidak bisa dibuat. Minta admin memperpanjang masa aktif dulu ya.");
      return;
    }
    if(draft.payment!=="dibayar"){
      setText("udBulkStatus","🔒 Link belum bisa dibuat. Pembayaran belum lunas, jadi belum ada link undangan apa pun.");
      return;
    }
    if(draft.package!=="Perak"){
      featureLockPopup("Tambah banyak tamu Link Khusus","Perak",function(){ showUdPage("link"); });
      setText("udBulkStatus","🔒 Tambah banyak tamu Link Khusus hanya untuk paket Perak.");
      return;
    }
    var names=ta.value.split(/[\n;]+/).map(function(x){ return x.replace(/^\s*\d+[.)]\s*/,""); });
    if(!names.some(function(x){ return x.trim(); })){
      setText("udBulkStatus","Tempel daftar nama tamunya dulu ya, satu nama per baris.");
      ta.focus(); return;
    }
    var result=addGuestLinks(draft,names);
    saveState(); renderDynamic();
    if(result.added.length) ta.value="";
    setText("udBulkStatus",result.added.length+" link tamu dibuat"+
      (result.skipped.length?". Dilewati "+result.skipped.length+": "+result.skipped.slice(0,5).join(", ")+
        (result.skipped.length>5?", dan lainnya":"")+".":"."));
  });
  document.getElementById("udExportGuestsBtn").addEventListener("click",function(){
    var account=currentAccount(),draft=currentDraft();
    if(!account||!draft) return;
    if(isActiveExpired(draft)){
      setText("udBulkStatus","Masa aktif sudah habis, daftar link tidak bisa diunduh. Minta admin memperpanjang masa aktif dulu ya.");
      return;
    }
    if(draft.payment!=="dibayar"){
      setText("udBulkStatus","Belum ada link undangan karena pembayaran belum lunas, jadi daftar link belum bisa diunduh.");
      return;
    }
    if(!hasFeature(draft,"rsvpRecap")){
      featureLockPopup("Unduh rekap daftar tamu","Perak",function(){ showUdPage("link"); });
      return;
    }
    downloadFile("daftar-tamu-"+account.slug+".csv",toCSV(guestRows(account,draft)),"text/csv;charset=utf-8");
    setText("udBulkStatus","Daftar tamu dan linknya sudah diunduh ✓");
  });
  document.getElementById("udExportRsvpBtn").addEventListener("click",function(){
    var account=currentAccount(),draft=currentDraft();
    if(!account||!draft) return;
    if(!hasFeature(draft,"rsvpRecap")){
      featureLockPopup("Rekap Kabar Kehadiran","Perak",function(){ showUdPage("rsvp"); });
      setText("udRsvpStatus","🔒 Rekap Kabar Kehadiran terkunci di template kategori "+draft.package+". Fitur ini untuk template kategori Perak.");
      return;
    }
    var names=shortName(draft.content.bride,"")+" & "+shortName(draft.content.groom,"");
    downloadFile("kabar-kehadiran-"+account.slug+".csv",
      toCSV([["Undangan","Nama tamu","Kehadiran","Jumlah orang","Waktu masuk","Ucapan","Status ucapan"]].concat(rsvpRows(names,draft))),
      "text/csv;charset=utf-8");
    setText("udRsvpStatus","Rekap Kabar Kehadiran dan ucapan sudah diunduh ✓");
  });
  document.querySelectorAll('input[name="udHelpKind"]').forEach(function(input){
    input.addEventListener("change",renderHelp);
  });
  document.getElementById("udHelpMessage").addEventListener("input",renderHelp);
  document.getElementById("udHelpSendBtn").addEventListener("click",function(){
    var draft=currentDraft(),account=currentAccount();
    if(!draft||!account) return;
    var kindEl=document.querySelector('input[name="udHelpKind"]:checked');
    var kind=kindEl?kindEl.value:"tanya";
    var message=document.getElementById("udHelpMessage").value.trim();
    if(!message){
      message=kind==="terima-jadi"
        ?"Saya minta dibantu sampai jadi (terima jadi) untuk undangan saya."
        :"Saya bingung cara pakai dashboard undangan saya, mohon dibantu ya.";
    }
    var layananBantuan=window.TepianKasihLayanan;
    var btnBantuan=document.getElementById("udHelpSendBtn");
    btnBantuan.disabled=true;
    setText("udHelpStatus","Mengirim pesan bantuan ke admin…");
    layananBantuan.kirimPesanAdmin(account.id,message,kind).then(function(rows){
      var row=rows&&rows[0]?rows[0]:null;
      draft.helpMessages=draft.helpMessages||[];
      draft.helpMessages.unshift({id:row?String(row.id):uid("help"),kind:kind,
        message:message.slice(0,900),
        createdAt:row?String(row.created_at):new Date().toISOString(),
        reply:"",repliedAt:""});
      saveState();
      document.getElementById("udHelpMessage").value="";
      renderDynamic();
      setText("udHelpStatus","Pesan bantuanmu terkirim ke admin \u2713 Untuk jawaban cepat, kirim juga lewat tombol Chat WhatsApp Admin. Balasan admin tampil di daftar Pesan bantuanmu di bawah.");
    }).catch(function(){
      setText("udHelpStatus","Pesan belum terkirim. Periksa koneksi internetmu, atau kirim lewat tombol Chat WhatsApp Admin.");
    }).then(function(){ btnBantuan.disabled=false; });
  });
  document.getElementById("udHelpWaBtn").addEventListener("click",function(e){
    if(!TK.getAdminWhatsapp()){
      e.preventDefault();
      setText("udHelpStatus","Chat WhatsApp admin bisa dibuka lewat tombol di atas, atau hubungi 0815-2846-9182.");
    }
  });
  document.getElementById("udGalleryInput").addEventListener("change",function(){
    var draft=currentDraft(),input=this;
    if(!draft||!input.files||!input.files.length) return;
    var limits=PACKAGES[draft.package];
    var semua=Array.prototype.slice.call(input.files);
    var sisa=Math.max(0,limits.photoLimit-draft.gallery.length);
    var files=semua.slice(0,sisa),errors=[],added=0;
    if(semua.length>sisa)
      errors.push("Batas "+limits.photoLimit+" foto paket "+draft.package+
        " hanya menyisakan "+sisa+" tempat, jadi "+(semua.length-sisa)+" foto tidak diunggah.");
    if(!files.length){
      input.value="";
      setText("udGalleryStatus",errors.join(" "));
      return;
    }
    input.disabled=true;
    function selesai(){
      input.value=""; input.disabled=false;
      saveState(); renderDynamic();
      setText("udGalleryStatus",added+" foto tersimpan di galeri dan siap tampil ke tamu"+
        (errors.length?". "+errors.join(" "):" \u2713"));
    }
    function berikutnya(i){
      if(i>=files.length){ selesai(); return; }
      setText("udGalleryStatus","Mengunggah foto "+(i+1)+" dari "+files.length+
        ", dirapikan supaya tetap jernih\u2026");
      window.TepianKasihLayanan.uploadFoto(files[i]).then(function(hasil){
        if(draft.gallery.length<limits.photoLimit){ draft.gallery.push(hasil.url); added++; }
        saveState(); renderGallery();
        berikutnya(i+1);
      }).catch(function(err){
        errors.push(files[i].name+" belum berhasil diunggah. Periksa jaringan lalu coba lagi.");
        berikutnya(i+1);
      });
    }
    berikutnya(0);
  });

  /* Foto mempelai, sampul, dan QRIS diunggah dengan cara yang sama,
     URL hasilnya disimpan ke kolom masing masing. */
  document.querySelectorAll("[data-upload-foto]").forEach(function(input){
    input.addEventListener("change",function(){
      var draft=currentDraft(),kunci=input.getAttribute("data-upload-foto");
      var status=document.querySelector('[data-upload-status="'+kunci+'"]');
      if(!draft||!input.files||!input.files.length) return;
      var file=input.files[0];
      input.disabled=true;
      if(status) status.textContent="Mengunggah, dirapikan supaya tetap jernih\u2026";
      window.TepianKasihLayanan.uploadFoto(file,{qris:kunci==="qrisImage"}).then(function(hasil){
        draft.content[kunci]=hasil.url;
        input.value=""; input.disabled=false;
        markDraftSaved("Foto tersimpan dan langsung tampil di pratinjau.");
        renderForm(); renderDynamic();
        if(status) status.textContent="Foto tersimpan \u2713 Tampil di pratinjau dan undangan tamu.";
      }).catch(function(){
        input.value=""; input.disabled=false;
        if(status) status.textContent="Foto belum berhasil diunggah. Periksa jaringan lalu coba lagi, atau tempel tautan foto di kolom di atas.";
      });
    });
  });


  document.getElementById("udPreviewBody").addEventListener("click",function(e){
    var draft=currentDraft();
    var pilihan=e.target.closest("[data-preview-rsvp]");
    if(pilihan){
      document.querySelectorAll("#udPreviewBody [data-preview-rsvp]").forEach(function(b){
        b.setAttribute("aria-pressed",b===pilihan?"true":"false");
      });
      setText("udPreviewStatus","Pilihan kehadiran: "+pilihan.getAttribute("data-preview-rsvp")+
        ". Ini pratinjau, pilihan tamu asli akan masuk ke menu Kabar.");
      return;
    }
    if(e.target.closest("[data-preview-send]")){
      setText("udPreviewStatus","Ini pratinjau persis tampilan tamu. Kabar Kehadiran dan ucapan tamu asli akan tampil di menu Kabar dan dihitung di halaman Undangan.");
      return;
    }
    TK.handleInvitationAction(e,draft,"udPreviewStatus",draft?{draft:draft,guestName:"Kamu (preview)"}:null);
  });


  TK.registerDashboardRenderer(function(){
    refreshState();
    if(currentAccount()&&!dashboard.hidden) renderDynamic();
  });
  TK.onActiveTick(function(info){
    refreshState();
    var draft=currentDraft();
    if(draft&&!dashboard.hidden){
      var active=activeInfo(draft);
      setText("udDataActive",draft.package+" · "+active.summary);
      setText("udDataActiveStart",active.startText);
      setText("udDataActiveEnd",active.endText);
      setText("udDataActiveRemaining",active.remainingText);
      setText("udActiveHeadline",active.headline);
      setText("udActiveDetail",active.detail);
      setText("udPayActive",active.summary);
      if(info.signatureChanged) renderDynamic();
    }
  });
  document.addEventListener("tepiankasih:state-diganti",function(){
    refreshState();
    var ob=document.getElementById("onboardPopup");
    if(ob&&currentDraft()&&currentDraft().onboarded) ob.hidden=true;
    if(currentAccount()){
      dashboard.hidden=false;
      showUdPage(currentUdPage,{scroll:false});
      renderForm(); syncColorInputs(); renderDynamic();
    }else{
      pergiKeHalamanAkun();
    }
  });

  /* popup gembok, popup daftar, saringan kabar, alat link */
  document.getElementById("lockPopupCancel").addEventListener("click",function(){
    var cb=lockPopupState&&lockPopupState.onCancel;
    hideLockPopup();
    if(cb) cb();
  });
  document.getElementById("lockPopupUpgrade").addEventListener("click",function(){
    var cb=lockPopupState&&lockPopupState.onConfirm;
    hideLockPopup();
    if(cb) cb();
  });
  document.getElementById("lockPopup").addEventListener("click",function(e){
    if(e.target===this) document.getElementById("lockPopupCancel").click();
  });
  document.addEventListener("keydown",function(e){
    if(e.key!=="Escape") return;
    var lp=document.getElementById("lockPopup");
    if(lp&&!lp.hidden) document.getElementById("lockPopupCancel").click();
  });
  document.querySelectorAll("[data-goto-kabar]").forEach(function(b){
    b.addEventListener("click",function(){ showUdPage("rsvp"); });
  });
  document.querySelectorAll("[data-kabar-filter]").forEach(function(b){
    b.addEventListener("click",function(){
      kabarFilter=b.getAttribute("data-kabar-filter");
      renderRsvp();
    });
  });
  ["udGuestSearch","udGuestFilter"].forEach(function(id){
    var el=document.getElementById(id);
    if(el) el.addEventListener("input",function(){ renderLinks(); });
    if(el) el.addEventListener("change",function(){ renderLinks(); });
  });
  var shareTextEl=document.getElementById("udShareText");
  if(shareTextEl) shareTextEl.addEventListener("input",function(){
    var draft=currentDraft();
    if(!draft) return;
    draft.shareTextTemplate=this.value;
    saveState(); renderLinks();
    setText("udGuestStatus","Teks bagikan tersimpan otomatis. Pratinjaunya ada di atas daftar link.");
  });
  var obNoDate=document.getElementById("obNoDate");
  if(obNoDate) obNoDate.addEventListener("change",function(){
    document.getElementById("obDate").disabled=this.checked;
    if(this.checked) document.getElementById("obDate").value="";
  });
  document.getElementById("onboardLater").addEventListener("click",function(){
    var draft=currentDraft();
    document.getElementById("onboardPopup").hidden=true;
    if(draft){ draft.onboarded=true; saveState(); renderDynamic(); }
    /* popup tidak muncul lagi di login berikutnya; data tetap bisa
       dilengkapi kapan saja dari menu Edit */
    if(draft&&!draft.templateChosen){ afterOnboardRoute(); return; }
    if(pendingLockTemplate){ afterOnboardRoute(); return; }
    setText("udNextText",(choiceMessage?choiceMessage+" ":"")+
      "Data mempelai bisa dilengkapi kapan saja dari menu Edit. Langkah berikutnya tetap sama seperti di bawah ini.");
  });
  document.addEventListener("keydown",function(e){
    if(e.key!=="Escape") return;
    var ob=document.getElementById("onboardPopup");
    if(ob&&!ob.hidden) document.getElementById("onboardLater").click();
  });
  document.getElementById("onboardForm").addEventListener("submit",function(e){
    e.preventDefault();
    var draft=currentDraft();
    if(!draft) return;
    var groom=document.getElementById("obGroom").value.trim();
    var bride=document.getElementById("obBride").value.trim();
    var noDate=document.getElementById("obNoDate").checked;
    var date=document.getElementById("obDate").value;
    var roleEl=document.querySelector('input[name="obRole"]:checked');
    if(!groom||!bride){ setText("onboardStatus","Nama mempelai laki-laki dan perempuan perlu diisi."); return; }
    if(!noDate&&!date){ setText("onboardStatus","Isi tanggal pernikahan, atau centang Belum ada tanggal."); return; }
    if(!roleEl){ setText("onboardStatus","Pilih dulu: yang mendaftar ini mempelai laki-laki atau perempuan?"); return; }
    draft.content.groom=groom;
    draft.content.bride=bride;
    draft.content.groomShort=shortName(groom,"");
    draft.content.brideShort=shortName(bride,"");
    draft.content.akadDate=noDate?"":date;
    draft.content.resepsiDate=noDate?"":date;
    draft.registrantRole=roleEl.value;
    draft.onboarded=true;
    draft.content.groom=TK.tanpaPisahPanjang(draft.content.groom);
    draft.content.bride=TK.tanpaPisahPanjang(draft.content.bride);
    saveState();
    document.getElementById("onboardPopup").hidden=true;
    renderForm(); renderDynamic();
    if(window.TepianKasihPopup) window.TepianKasihPopup.berhasil(
      "Data mempelai tersimpan",
      "Data "+bride+" dan "+groom+" sudah masuk ke undanganmu. Lanjutkan edit langkah demi langkah dari dashboard.",
      {tombol:"Lanjut edit",onTutup:afterOnboardRoute});
    else afterOnboardRoute();
  });

  refreshState();
  var layananSesi=window.TepianKasihLayanan;
  var sesiMasihBerlaku=layananSesi&&layananSesi.penggunaDariSesi&&layananSesi.penggunaDariSesi();
  if(currentAccount()&&sesiMasihBerlaku&&sesiMasihBerlaku.id===currentAccount().id){
    /* tampilkan dulu salinan terakhir, lalu segarkan dari database */
    applyPendingChoice();
    showDashboard(false);
    if(!maybeOnboard()) afterOnboardRouteIfChoice();
    bukaAkunAsli("","").catch(function(){});
  }
  else{
    /* Baru selesai masuk atau daftar, atau kembali dari Google dan
       tautan verifikasi email: sesi yang tersimpan langsung membuka
       dashboard di sini. Halaman masuk hanya dituju bila memang
       belum ada sesi yang berlaku. */
    var layananAwal=window.TepianKasihLayanan;
    if(layananAwal&&layananAwal.supabaseSiap()&&layananAwal.sesiTersimpan()){
      bukaAkunAsli("","").catch(function(){ pergiKeHalamanAkun(); });
    }else{
      pergiKeHalamanAkun();
    }
  }
})();
