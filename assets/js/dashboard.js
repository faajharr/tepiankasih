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
  var loginOverlay=document.getElementById("loginOverlay");
  if(!dashboard||!loginOverlay) return;

  /* Setiap tab dashboard adalah halaman sendiri: hanya halaman tab terpilih yang tampil. */
  var currentUdPage="undangan";
  var UD_PAGE_OF={udSummaryCard:"undangan",udTemplateCard:"edit",udEditCard:"edit",
    udColorCard:"edit",udPreviewCard:"preview",udPaymentCard:"preview",
    udGuestCard:"link",udRsvpCard:"rsvp",udHelpCard:"bantuan"};
  var UD_PAGE_TITLES={undangan:"Undangan",edit:"Edit",preview:"Preview",
    link:"Link",rsvp:"RSVP",bantuan:"Bantuan"};
  function dashboardTitle(page){
    return "Dashboard User TepianKasih: "+(UD_PAGE_TITLES[page]||UD_PAGE_TITLES.undangan);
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
    if(fab){ fab.classList.add("tersembunyi"); fab.setAttribute("aria-expanded","false"); }
    if(panel) panel.hidden=true;
    if(currentAccount())
      document.title=dashboardTitle(page);
    if(page==="edit"&&typeof autoGrowAll==="function")
      window.requestAnimationFrame(autoGrowAll);
    if(options.scroll!==false) window.scrollTo({top:0,behavior:"instant"});
  }
  function scrollToPart(id){
    var page=UD_PAGE_OF[id];
    if(page) showUdPage(page,{scroll:false});
    var el=document.getElementById(id);
    if(el) el.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
  }
  function setActiveMenu(id){
    var page=UD_PAGE_OF[id]||id;
    document.querySelectorAll("[data-ud-menu]").forEach(function(b){
      b.setAttribute("aria-current",b.getAttribute("data-ud-menu")===page?"true":"false");
    });
  }
  function renderLoginAccounts(){
    var wrap=document.getElementById("loginAccounts");
    wrap.innerHTML="";
    Object.keys(ACCOUNTS).forEach(function(id){
      var account=ACCOUNTS[id],draft=state.accounts[id],tpl=templateById(draft.templateId);
      var button=document.createElement("button");
      button.type="button"; button.className="login-account";
      button.innerHTML='<span class="ud-avatar" aria-hidden="true">'+esc(account.initial)+'</span>'+
        '<span><b>'+esc(account.name)+'</b><small>'+esc(account.email)+' · '+esc(tpl.name)+' · '+esc(STATUS_LABEL[statusKey(draft)])+'</small></span>'+
        '<span class="login-arrow" aria-hidden="true">›</span>';
      button.addEventListener("click",function(){ loginAs(id,button); });
      wrap.appendChild(button);
    });
  }
  function loginAs(id,button){
    if(!ACCOUNTS[id]) return;
    setText("loginStatus","Menyiapkan dashboard "+ACCOUNTS[id].name+"…");
    if(button) button.disabled=true;
    window.setTimeout(function(){
      state.session=id; saveState(); loginOverlay.hidden=true;
      document.title=dashboardTitle("undangan");
      showDashboard(true);
      if(button) button.disabled=false;
    },320);
  }
  function showDashboard(scroll){
    if(!currentAccount()) return;
    loginOverlay.hidden=true;
    dashboard.hidden=false;
    showUdPage("undangan",{scroll:false});
    document.title=dashboardTitle("undangan");
    renderForm(); syncColorInputs(); renderDynamic();
    if(scroll){
      window.scrollTo({top:0,behavior:"auto"});
      window.setTimeout(function(){ document.getElementById("udGreeting").focus({preventScroll:true}); },0);
    }
  }
  function showLogin(){
    dashboard.hidden=true;
    loginOverlay.hidden=false;
    renderLoginAccounts();
    document.title="Login Dashboard User TepianKasih";
  }
  function logout(){
    stopMusic(); state.session=null; saveState();
    window.location.href="../#beranda";
  }

  function renderTemplates(){
    var draft=currentDraft(),grid=document.getElementById("udTemplateGrid");
    if(!draft||!grid) return;
    grid.innerHTML="";
    TEMPLATES.forEach(function(tpl){
      var selected=draft.templateId===tpl.id;
      var terkunci=packageRank(tpl.package)>packageRank(draft.package);
      var button=document.createElement("button");
      button.type="button"; button.className="ud-template-option"+(terkunci?" terkunci":"");
      button.setAttribute("aria-pressed",selected?"true":"false");
      button.setAttribute("aria-label",(terkunci?"Template terkunci ":"Pilih template ")+tpl.name+", paket "+tpl.package+
        (terkunci?", butuh paket "+tpl.package:"")+
        ", masa aktif "+PACKAGES[tpl.package].activeMonths+" bulan setelah pembayaran lunas");
      button.innerHTML='<span class="ud-template-mini" style="background:'+tpl.colors.primary+';color:'+tpl.colors.accent+'">'+ornamentSVG(tpl.ornament)+'</span>'+
        '<span><b>'+esc(tpl.name)+'</b><small>'+esc(tpl.desc)+'</small>'+
        '<span class="ud-template-active">Paket '+esc(tpl.package)+' · masa aktif '+
          PACKAGES[tpl.package].activeMonths+' bulan</span>'+
        '<small>Masa aktif berlaku setelah melakukan pembayaran.</small>'+
        '<span class="ud-template-meta"><span class="paket-tag tag-'+tpl.package.toLowerCase()+'">'+esc(tpl.package)+'</span>'+
        (tpl.tanpaWajah?'<span class="paket-tag tag-tw">Tanpa Wajah</span>':'')+
        (terkunci?'<span class="paket-tag tag-terkunci">Terkunci · butuh '+esc(tpl.package)+'</span>':'')+
        (selected?'<span class="paket-tag tag-perak">Dipilih</span>':'')+'</span></span>';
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
    var tpl=templateById(draft.templateId);
    var note="";
    if(PACKAGES[tpl.package].rank>limits.rank){
      var cocok=templateForPackage(newPackage,tpl.tanpaWajah);
      draft.templateId=cocok.id;
      note=" Template "+tpl.name+" terkunci di paket "+newPackage+", jadi tampilan memakai "+cocok.name+
        ". Isi dan warna pilihanmu tidak dihapus.";
    }
    if(draft.links.length>limits.guestLimit)
      note+=" Link tamu di atas batas "+limitText(limits.guestLimit)+" tamu paket "+newPackage+
        " menjadi terkunci, tidak dihapus.";
    if(draft.gallery.length>limits.photoLimit)
      note+=" Foto di atas batas "+limits.photoLimit+" foto paket "+newPackage+
        " menjadi terkunci dan tidak tampil ke tamu, tidak dihapus.";
    if(limits.rank<PACKAGES[old].rank)
      note+=" Fitur paket di atas "+newPackage+" nonaktif; isinya tetap tersimpan bila nanti naik paket lagi.";
    if(wasExpired&&PACKAGES[newPackage].rank<PACKAGES[old].rank){
      draft.payment="menunggu"; draft.published=false;
      draft.activeStartedAt=""; draft.activeEndsAt="";
      draft.activePackageMonths=0; draft.activePendingUpgrade=false;
      note+=" Masa aktif paket lama sudah habis, jadi paket baru menunggu pembayaran contoh. Masa aktif berlaku setelah melakukan pembayaran; hitung mundurnya belum berjalan selama belum lunas.";
    }else if(draft.activePendingUpgrade&&draft.payment!=="dibayar"&&
       limits.activeMonths<=(draft.activePackageMonths||0)&&
       validDateTime(draft.activeEndsAt)&&validDateTime(draft.activeEndsAt).getTime()>Date.now()){
      draft.payment="dibayar"; draft.published=true; draft.activePendingUpgrade=false;
      note+=" Paket kembali ke yang sudah lunas, jadi undangan terbit lagi dan masa aktifnya tetap berjalan dari tanggal mulai sebelumnya.";
    }else if(draft.payment==="dibayar"&&PACKAGES[newPackage].rank>PACKAGES[old].rank){
      draft.payment="menunggu"; draft.published=false; draft.activePendingUpgrade=true;
      note+=" Karena paket naik, status kembali menunggu pembayaran selisih contoh dan undangan belum terbit lagi. Masa aktif "+limits.activeMonths+" bulan berlaku setelah pembayaran selisih ditandai lunas.";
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
    box.hidden=false;
    box.innerHTML="<span>Template "+esc(tpl.name)+" terkunci di paket "+esc(draft.package)+
      ". Template ini butuh paket "+esc(tpl.package)+"; paketmu tidak berubah diam-diam.</span>"+
      '<button class="mini-btn kecil" type="button" id="udTemplateUpgrade">Naik ke '+esc(tpl.package)+
      " untuk memakai template ini</button>";
    box.querySelector("#udTemplateUpgrade").addEventListener("click",function(){
      var msg=applyPackageChange(draft,tpl.package);
      if(msg===null){ setText("udTemplateStatus",packageRejectReason(draft,tpl.package)); renderDynamic(); return; }
      saveState();
      selectTemplate(tpl.id);
      setText("udTemplateStatus",msg+" Template "+tpl.name+" sekarang dipakai.");
    });
    setText("udTemplateStatus","Template "+tpl.name+" terkunci. Butuh paket "+tpl.package+
      "; paketmu sekarang "+draft.package+".");
  }
  function refreshTemplateLock(){
    var draft=currentDraft(),box=document.getElementById("udTemplateLock");
    if(!draft||!box||!pendingLockedTemplateId) return;
    var tpl=templateById(pendingLockedTemplateId);
    if(packageRank(tpl.package)<=packageRank(draft.package)){
      pendingLockedTemplateId=null; box.hidden=true; box.innerHTML=""; return;
    }
    box.hidden=false;
    box.innerHTML="<span>Template "+esc(tpl.name)+" terkunci di paket "+esc(draft.package)+
      ". Template ini butuh paket "+esc(tpl.package)+"; paketmu tidak berubah diam-diam.</span>"+
      '<button class="mini-btn kecil" type="button" id="udTemplateUpgrade">Naik ke '+esc(tpl.package)+
      " untuk memakai template ini</button>";
    box.querySelector("#udTemplateUpgrade").addEventListener("click",function(){
      var msg=applyPackageChange(draft,tpl.package);
      if(msg===null){ setText("udTemplateStatus",packageRejectReason(draft,tpl.package)); renderDynamic(); return; }
      saveState(); selectTemplate(tpl.id);
      setText("udTemplateStatus",msg+" Template "+tpl.name+" sekarang dipakai.");
    });
  }
  function selectTemplate(id){
    var draft=currentDraft(),tpl=templateById(id);
    if(!draft) return;
    if(packageRank(tpl.package)>packageRank(draft.package)){ showTemplateLock(tpl); return; }
    pendingLockedTemplateId=null;
    var lockBox=document.getElementById("udTemplateLock");
    if(lockBox){ lockBox.hidden=true; lockBox.innerHTML=""; }
    var note="";
    draft.templateId=tpl.id;
    draft.colors=clone(tpl.colors);
    saveState(); syncColorInputs(); renderDynamic();
    setActiveMenu("udEditCard");
    setText("udTemplateStatus","Template "+tpl.name+" dipilih."+note+
      " Paketmu "+draft.package+" dengan masa aktif "+PACKAGES[draft.package].activeMonths+" bulan. "+
      (draft.payment==="dibayar"&&!isActiveExpired(draft)
        ?activeInfo(draft).detail
        :draft.payment==="dibayar"
          ?"Masa aktifnya sudah habis; admin bisa memperpanjang contoh dari panel admin."
          :"Masa aktif berlaku setelah melakukan pembayaran. Selama masih edit atau belum lunas, hitung mundurnya belum berjalan.")+
      " Lanjut edit isi dan warnanya di bawah.");
    setText("udColorStatus","Warna awal mengikuti template "+tpl.name+".");
  }
  function renderPackageRow(){
    var draft=currentDraft(),row=document.getElementById("udPackageRow");
    if(!draft||!row) return;
    row.innerHTML="";
    Object.keys(PACKAGES).forEach(function(name){
      var pkg=PACKAGES[name],selected=draft.package===name;
      var label=document.createElement("label");
      label.className="ud-choice"; label.setAttribute("data-package",name);
      label.innerHTML='<input type="radio" name="udPackage" aria-label="Paket '+esc(name)+
        ', masa aktif '+pkg.activeMonths+' bulan setelah pembayaran lunas" value="'+esc(name)+'"'+(selected?" checked":"")+'>'+
        '<span><b>'+esc(name)+': '+esc(pkg.priceText)+'</b><small>'+esc(pkg.desc)+
        ' Masa aktif berlaku setelah melakukan pembayaran.</small></span>';
      label.querySelector("input").addEventListener("change",function(){
        var msg=applyPackageChange(draft,name);
        if(msg===null){
          setText("udTemplateStatus",packageRejectReason(draft,name));
          renderDynamic(); return;
        }
        saveState(); renderDynamic();
        setText("udTemplateStatus",msg);
      });
      row.appendChild(label);
    });
    var limits=PACKAGES[draft.package];
    setText("udPackageNote","Paket "+draft.package+": masa aktif "+limits.activeMonths+" bulan, tamu "+
      draft.links.length+" dari "+limitText(limits.guestLimit)+
      ", foto "+draft.gallery.length+" dari "+limits.photoLimit+
      ". Masa aktif berlaku setelah melakukan pembayaran. "+
      (draft.payment==="dibayar"?activeInfo(draft).detail:
        "Selama masih edit atau pembayaran belum lunas, hitung mundurnya belum berjalan.")+
      " Template dan fitur di atas paket "+draft.package+" terkunci; naikkan paket dulu bila ingin memakainya.");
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
        setText("udColorStatus","Paduan "+preset.name+" dipakai di preview dan tersimpan otomatis.");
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
    udMusicUrl:"musicUrl",udFontStyle:"fontStyle",udOrnamentStyle:"ornamentStyle"};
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
      if(el&&document.activeElement!==el) el.value=draft.content[FIELD_MAP[id]]||"";
    });
    document.querySelectorAll('input[name="udMusic"]').forEach(function(input){
      input.checked=input.value===draft.content.music;
    });
    document.querySelectorAll('input[name="udPhoto"]').forEach(function(input){
      input.checked=input.value===draft.content.photo;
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
          note.innerHTML="<span>Fitur ini terkunci di paket "+esc(draft.package)+". Butuh paket "+esc(need)+
            ". Isi yang sudah ditulis tidak dihapus.</span>"+
            '<button class="mini-btn kecil" type="button" data-upgrade="'+esc(need)+'">Naik ke '+esc(need)+"</button>";
          note.querySelector("[data-upgrade]").addEventListener("click",function(){
            var msg=applyPackageChange(draft,need);
            if(msg===null){ setText("udTemplateStatus",packageRejectReason(draft,need)); renderDynamic(); return; }
            saveState(); renderDynamic(); setText("udTemplateStatus",msg);
            scrollToPart("udEditCard");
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
    var templateAktif=Object.keys(PACKAGES).filter(function(n){ return PACKAGES[n].rank<=rank; }).join(" & ");
    items.push({label:"Template "+templateAktif,need:null});
    items.push({label:PACKAGES[draft.package].photoLimit+" foto · tamu "+
      limitText(PACKAGES[draft.package].guestLimit),need:null});
    [["video","Video prewedding"],["wishlist","Wishlist kado"],["giftConfirm","Konfirmasi kirim hadiah"],
     ["bubble","Gelembung ucapan melayang"],["autoScroll","Gulir otomatis"],
     ["bulkGuest","Impor tamu massal & rekap CSV"],["live","Siaran langsung acara"],
     ["noPhoto","Mode tanpa foto"],["wide","Tampilan layar lebar terbelah"],
     ["noWatermark","Tanpa watermark"],["priority","Bantuan prioritas & revisi didahulukan"]
    ].forEach(function(f){
      items.push({label:f[1],need:hasFeature(draft,f[0])?null:packageForRank(FEATURE_RANK[f[0]])});
    });
    Object.keys(PACKAGES).forEach(function(name){
      if(PACKAGES[name].rank>rank){
        items.push({label:"Template "+name,need:name});
        items.push({label:PACKAGES[name].photoLimit+" foto · tamu "+limitText(PACKAGES[name].guestLimit),need:name});
      }
    });
    box.innerHTML="<h4>Fitur paket "+esc(draft.package)+"</h4>"+
      '<p class="ud-sub" style="margin-bottom:0">Yang bertanda terkunci tidak aktif di undangan tamu, '+
      "preview, editor, maupun Link Khusus. Isinya tetap tersimpan bila nanti naik paket.</p>"+
      '<div class="ud-feature-grid">'+items.map(function(item){
        return '<div class="ud-feature-item'+(item.need?" terkunci":"")+'"><span>'+
          (item.need?"Terkunci · ":"Aktif · ")+esc(item.label)+
          (item.need?" · butuh "+esc(item.need):"")+"</span>"+
          (item.need?'<button class="mini-btn kecil" type="button" data-feature-upgrade="'+esc(item.need)+
            '">Naik ke '+esc(item.need)+"</button>":"")+"</div>";
      }).join("")+"</div>";
    box.querySelectorAll("[data-feature-upgrade]").forEach(function(btn){
      btn.addEventListener("click",function(){
        var need=btn.getAttribute("data-feature-upgrade");
        var msg=applyPackageChange(draft,need);
        if(msg===null){ setText("udTemplateStatus",packageRejectReason(draft,need)); renderDynamic(); return; }
        saveState(); renderDynamic(); setText("udTemplateStatus",msg);
      });
    });
  }
  function renderGallery(){
    var draft=currentDraft(),grid=document.getElementById("udGalleryGrid");
    if(!draft||!grid) return;
    var limits=PACKAGES[draft.package];
    setText("udGalleryNote","Foto terunggah "+draft.gallery.length+" dari "+limits.photoLimit+
      " foto paket "+draft.package+". Foto hanya tersimpan di browser ini."+
      (draft.gallery.length>limits.photoLimit
        ?" Foto di atas batas terkunci dan tidak tampil ke tamu, tapi tidak dihapus. Naikkan paket untuk menampilkannya lagi."
        :""));
    grid.innerHTML=draft.gallery.length?"":'<p class="ud-limit-note">Belum ada foto unggahan. Preview memakai foto atau ornamen contoh di bawah.</p>';
    draft.gallery.forEach(function(src,i){
      var terkunci=i>=limits.photoLimit;
      var fig=document.createElement("figure");
      if(terkunci) fig.className="terkunci";
      fig.innerHTML='<img src="'+esc(safeImageSrc(src))+'" alt="Foto galeri unggahan '+(i+1)+(terkunci?" (terkunci, di atas batas paket)":"")+'">'+
        (terkunci?'<span class="foto-terkunci">Terkunci</span>':"")+
        '<button type="button">Hapus</button>';
      fig.querySelector("button").addEventListener("click",function(){
        var btn=this;
        confirmDelete(btn,"foto ini",function(){
          draft.gallery.splice(i,1); saveState(); renderDynamic();
          setText("udGalleryStatus","Foto "+(i+1)+" sudah dihapus dari galeri.");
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
  function renderLinks(){
    var account=currentAccount(),draft=currentDraft(),list=document.getElementById("udGuestList");
    if(!account||!draft||!list) return;
    var limits=PACKAGES[draft.package];
    setText("udGuestCount",draft.links.length+" Link Khusus dibuat");
    setText("udStatLinks",draft.links.length);
    setText("udGuestLimitNote","Link tamu "+draft.links.length+" dari "+limitText(limits.guestLimit)+
      " tamu paket "+draft.package+". Status undangan: "+STATUS_LABEL[statusKey(draft)]+
      ". Masa aktif: "+activeInfo(draft).summary+
      (draft.payment==="dibayar"?".":". Masa aktif berlaku setelah melakukan pembayaran."));
    list.innerHTML="";
    if(!draft.links.length){
      list.innerHTML='<div class="ud-empty">Belum ada link khusus. Tulis nama tamu di atas, lalu klik Buat link.</div>';
      return;
    }
    draft.links.forEach(function(link){
      var terkunci=!linkAllowed(draft,link);
      var url=guestUrl(account.slug,draft,link);
      var created=new Date(link.createdAt);
      var createdText=isNaN(created.getTime())?"":created.getDate()+" "+MONTHS[created.getMonth()]+" "+created.getFullYear();
      var item=document.createElement("article");
      item.className="ud-link-item"+(terkunci?" terkunci":"");
      item.innerHTML='<div class="ud-link-top"><h4>'+esc(link.name)+'</h4><small>'+(createdText?"Dibuat "+esc(createdText):"Link khusus tamu")+'</small></div>'+
        '<div class="ud-link-meta">'+(terkunci?'<span>Terkunci · di atas batas '+limitText(limits.guestLimit)+
          ' tamu paket '+esc(draft.package)+'</span>':"")+
        '<span>Dibuka '+link.opens+' kali di perangkat ini</span>'+
        (link.lastOpenedAt?'<span>Terakhir dibuka '+esc(formatDate(link.lastOpenedAt.slice(0,10),false))+'</span>':'')+'</div>'+
        '<code class="ud-link-url">'+esc(terkunci
          ?"Link terkunci karena di atas batas tamu paket "+draft.package+". Naikkan paket untuk membukanya lagi; link tidak dihapus."
          :url)+'</code>'+
        '<div class="ud-link-actions">'+
        '<a class="mini-btn solid" href="'+esc(terkunci?"#":url)+'" data-link-action="open"'+
          (terkunci?' aria-disabled="true" tabindex="-1" style="opacity:.55;pointer-events:none"':"")+'>Buka undangan</a>'+
        '<button class="mini-btn" type="button" data-link-action="share"'+(terkunci?" disabled":"")+'>Bagikan</button>'+
        '<button class="mini-btn" type="button" data-link-action="copy"'+(terkunci?" disabled":"")+'>Salin link</button>'+
        '<button class="mini-btn" type="button" data-link-action="wa"'+(terkunci?" disabled":"")+'>Salin teks WhatsApp</button>'+
        (terkunci?'<button class="mini-btn" type="button" data-link-action="upgrade">Naik ke '+
          (draft.package==="Perunggu"?"Perak":"Emas")+"</button>":"")+
        '<button class="mini-btn bahaya" type="button" data-link-action="delete">Hapus</button></div>';
      var upgradeBtn=item.querySelector('[data-link-action="upgrade"]');
      if(upgradeBtn) upgradeBtn.addEventListener("click",function(){
        var need=draft.package==="Perunggu"?"Perak":"Emas";
        var msg=applyPackageChange(draft,need);
        if(msg===null){ setText("udGuestStatus",packageRejectReason(draft,need)); renderDynamic(); return; }
        saveState(); renderDynamic(); setText("udGuestStatus",msg);
      });
      item.querySelector('[data-link-action="open"]').addEventListener("click",function(event){
        if(terkunci){ event.preventDefault(); return; }
        /* buka undangan tamu di halaman ini; kalau gagal, biarkan tautan
           berjalan ke alamat Link Khusus yang membawa nama tamu */
        var terbuka=openGuestInvitation({kind:"account",id:account.id,draft:draft,localDraft:draft,guestName:link.name,linkSlug:link.slug,countOpen:true},this);
        if(terbuka) event.preventDefault();
      });
      item.querySelector('[data-link-action="share"]').addEventListener("click",function(){
        shareGuestLink(account,draft,link,url);
      });
      item.querySelector('[data-link-action="copy"]').addEventListener("click",function(){
        copyText(url).then(function(ok){
          setText("udGuestStatus",ok?"Link khusus untuk "+link.name+" tersalin ✓":"Link belum bisa disalin otomatis. Tekan lama link di atas lalu salin manual ya.");
        });
      });
      item.querySelector('[data-link-action="wa"]').addEventListener("click",function(){
        copyText(waText(draft,link,url)).then(function(ok){
          setText("udGuestStatus",ok?"Teks WhatsApp untuk "+link.name+" tersalin ✓ Tinggal tempel ke chat tamu itu."
            :"Teks WhatsApp belum bisa disalin otomatis di perangkat ini.");
        });
      });
      item.querySelector('[data-link-action="delete"]').addEventListener("click",function(){
        var btn=this;
        confirmDelete(btn,"link "+link.name,function(){
          draft.links=draft.links.filter(function(l){ return l.id!==link.id; });
          saveState(); renderDynamic();
          setText("udGuestStatus","Link khusus untuk "+link.name+" sudah dihapus.");
          document.getElementById("udGuestName").focus();
        });
      });
      list.appendChild(item);
    });
    var terlihat=list.querySelectorAll(".ud-link-item").length;
    setText("udGuestCount",terlihat+" Link Khusus dibuat");
    setText("udStatLinks",terlihat);
  }
  function renderRsvp(){
    var account=currentAccount(),draft=currentDraft();
    if(!account||!draft) return;
    var counts={ya:0,ragu:0,tidak:0};
    draft.rsvp.forEach(function(r){ if(counts[r.status]!==undefined) counts[r.status]++; });
    setText("udStatHadir",counts.ya); setText("udStatRagu",counts.ragu); setText("udStatTidak",counts.tidak);
    setText("udStatUcapan",draft.rsvp.filter(function(r){return r.message&&!r.hidden;}).length);
    document.getElementById("udRsvpSummary").innerHTML=
      "<span>"+counts.ya+" hadir</span><span>"+counts.ragu+" masih ragu</span><span>"+counts.tidak+" tidak hadir</span>"+
      "<span>"+draft.rsvp.filter(function(r){return r.message&&!r.hidden;}).length+" ucapan tampil</span>";
    var labels={ya:"Hadir",ragu:"Masih ragu",tidak:"Tidak hadir"};
    var list=document.getElementById("udRsvpList");
    list.innerHTML=draft.rsvp.length?"":'<p class="ud-sub">Belum ada RSVP masuk.</p>';
    draft.rsvp.forEach(function(r){
      var el=document.createElement("div");
      el.className="rsvp-item"+(r.hidden?" tersembunyi":"");
      el.innerHTML='<b>'+esc(r.name)+'</b><span class="hadir-tag hadir-'+esc(r.status)+'">'+esc(labels[r.status])+'</span>'+
        (r.hidden&&r.message?'<span class="hadir-tag tag-sembunyi">Ucapan disembunyikan</span>':'')+
        (r.message?'<p>“'+esc(r.message)+'”</p>':'')+
        '<div class="rsvp-aksi">'+
        (r.message?'<button class="mini-btn kecil" type="button" data-rsvp-aksi="sembunyi">'+(r.hidden?"Tampilkan ucapan":"Sembunyikan ucapan")+'</button>'+
                   '<button class="mini-btn kecil bahaya" type="button" data-rsvp-aksi="hapus-ucapan">Hapus ucapan</button>':'')+
        '<button class="mini-btn kecil bahaya" type="button" data-rsvp-aksi="hapus">Hapus RSVP</button></div>';
      el.querySelectorAll("[data-rsvp-aksi]").forEach(function(btn){
        btn.addEventListener("click",function(){
          var aksi=btn.getAttribute("data-rsvp-aksi");
          if(aksi==="sembunyi"){ r.hidden=!r.hidden; setText("udRsvpStatus","Ucapan "+r.name+(r.hidden?" disembunyikan dari undangan.":" ditampilkan lagi.")); }
          if(aksi==="hapus-ucapan"){ confirmDelete(btn,"ucapan "+r.name,function(){ r.message=""; r.hidden=false; saveState(); renderDynamic(); setText("udRsvpStatus","Ucapan "+r.name+" sudah dihapus."); }); return; }
          if(aksi==="hapus"){ confirmDelete(btn,"RSVP "+r.name,function(){
            draft.rsvp=draft.rsvp.filter(function(x){ return x.id!==r.id; });
            saveState(); renderDynamic();
            setText("udRsvpStatus","RSVP "+r.name+" sudah dihapus.");
          }); return; }
          saveState(); renderDynamic();
        });
      });
      list.appendChild(el);
    });
  }
  function renderHelp(){
    var account=currentAccount(),draft=currentDraft(),btn=document.getElementById("udHelpWaBtn");
    if(!account||!draft||!btn) return;
    var number=state.settings?state.settings.adminWhatsapp:"";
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
        priorityBox.innerHTML="<span>Bantuan prioritas &amp; revisi didahulukan terkunci di paket "+
          esc(draft.package)+". Butuh paket Emas. Bantuan admin biasa tetap bisa dipakai.</span>"+
          '<button class="mini-btn kecil" type="button" data-priority-upgrade>Naik ke Emas</button>';
        priorityBox.querySelector("[data-priority-upgrade]").addEventListener("click",function(){
          var msg=applyPackageChange(draft,"Emas");
          if(msg===null){ setText("udHelpStatus",packageRejectReason(draft,"Emas")); renderDynamic(); return; }
          saveState(); renderDynamic(); setText("udHelpStatus",msg);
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
      setText("udHelpLabel","Nomor admin sudah diatur, tombol langsung membuka WhatsApp");
      setText("udHelpStatus","Nomor WhatsApp admin sudah diatur ✓ Tombol di atas langsung membuka WhatsApp dengan teks sesuai kebutuhanmu yang sudah terisi.");
    }else{
      btn.href="#";
      btn.setAttribute("aria-disabled","true");
      btn.style.opacity=".65";
      btn.textContent="Chat WhatsApp Admin (nomor belum diatur)";
      setText("udHelpLabel","Contoh tampilan: nomor WhatsApp admin belum diatur");
      setText("udHelpStatus","Nomor WhatsApp admin belum diatur, jadi chat belum bisa dibuka. Admin: buka panel admin, isi nomor di Pengaturan WhatsApp admin, lalu simpan. Setelah itu tombol ini langsung membuka WhatsApp.");
    }
  }
  var latestUcapan=TK.latestUcapan;
  function renderNextStep(draft,key){
    var c=draft.content;
    var lengkap=!!(c.bride&&c.groom&&c.akadDate&&(c.resepsiVenue||c.akadVenue)&&(c.resepsiCity||c.akadCity));
    var step=2,title="Lengkapi isi undanganmu",
      text="Isi nama mempelai, tanggal, dan lokasi acara. Setiap perubahan langsung terlihat di preview.",
      btn="Edit isi undangan",target="udEditCard";
    if(key==="habis"){ step=5; title="Masa aktif undanganmu sudah habis";
      text="Undangan untuk tamu sedang ditutup. Minta admin memperpanjang masa aktif supaya undangan bisa dibuka lagi.";
      btn="Minta bantuan admin"; target="udHelpCard"; }
    else if(key==="menunggu"){ step=4; title="Tinggal menunggu pembayaran lunas";
      text="Masa aktif berlaku setelah melakukan pembayaran. Setelah admin menandai lunas, hitung mundur langsung berjalan dan undangan bisa diterbitkan.";
      btn="Lihat pembayaran"; target="udPaymentCard"; }
    else if(key==="sembunyi"){ step=5; title="Undanganmu sedang disembunyikan";
      text="Tamu belum bisa melihat isi undangan. Nyalakan sakelar terbit di ringkasan bila sudah siap dibagikan.";
      btn="Ke sakelar terbit"; target="udSummaryCard"; }
    else if(key==="aktif"||key==="selesai"){ step=5;
      if(draft.links.length){ title="Undangan siap dibagikan";
        text="Kamu sudah punya "+draft.links.length+" Link Khusus. Bagikan ke tamu, atau buat link baru untuk tamu lain.";
        btn="Bagikan Link Khusus"; }
      else{ title="Buat Link Khusus untuk tamu pertamamu";
        text="Tulis nama tamu, buat linknya, lalu langsung bagikan lewat WhatsApp atau aplikasi lain.";
        btn="Buat Link Khusus"; }
      target="udGuestCard"; }
    else if(lengkap){ step=3; title="Lihat preview, lalu lanjut bayar";
      text="Nama, tanggal, dan lokasi sudah terisi. Periksa preview sekali lagi; masa aktif baru berjalan setelah pembayaran lunas.";
      btn="Lihat preview"; target="udPreviewCard"; }
    setText("udNextTitle",title); setText("udNextText",text);
    var nextBtn=document.getElementById("udNextBtn");
    if(nextBtn){ nextBtn.textContent=btn; nextBtn.setAttribute("data-next-target",target); }
    document.querySelectorAll(".ud-flow .ud-step").forEach(function(el,i){
      var no=i+1,note=el.querySelector("[data-step-note]");
      el.classList.toggle("selesai",no<step);
      if(no===step) el.setAttribute("aria-current","step"); else el.removeAttribute("aria-current");
      var badge=el.querySelector(".ud-step-no"); if(badge) badge.textContent=no<step?"✓":String(no);
      if(note) note.textContent=no<step?"Selesai":no===step?"Sekarang":"Belum";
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
      key==="sembunyi"?"Undanganmu sudah dibayar contoh tapi sedang disembunyikan. Hitung mundur masa aktif tetap berjalan; nyalakan sakelar terbit bila sudah siap dibagikan.":
      key==="menunggu"?"Pesananmu menunggu pembayaran contoh. Masa aktif berlaku setelah melakukan pembayaran; hitung mundurnya belum berjalan selama belum lunas. Setelah admin menandai lunas, masa aktif langsung mulai dan undangan bisa diterbitkan.":
      "Undanganmu masih disusun. Lengkapi isinya, lihat preview, lalu lanjut ke pembayaran contoh. Masa aktif berlaku setelah melakukan pembayaran, jadi selama masih edit hitung mundurnya belum berjalan.");
    setText("udDataDate",dateText);
    setText("udDataTime",formatTime(c.akadTime));
    setText("udDataTemplate",tpl.name+(tpl.tanpaWajah?" · Tanpa Wajah":""));
    setText("udDataPackage",draft.package+": "+limits.priceText+" · masa aktif "+limits.activeMonths+" bulan");
    setText("udDataLocation",location);
    setText("udDataPayment",PAYMENT_LABEL[draft.payment]);
    setText("udDataActive",draft.package+" · "+active.summary);
    setText("udDataActiveStart",active.startText);
    setText("udDataActiveEnd",active.endText);
    setText("udDataActiveRemaining",active.remainingText);
    setText("udActiveHeadline",active.headline);
    setText("udActiveDetail",active.detail);
    setText("udDataOpens",draft.opens+" kali di perangkat ini");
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
      ?"Masa aktif berakhir pada "+active.endText+". Tamu hanya melihat keterangan bahwa undangan sudah ditutup. Admin bisa memperpanjang masa aktif contoh dari panel admin."
      :draft.payment!=="dibayar"
      ?"Undangan baru bisa diterbitkan setelah pembayaran ditandai lunas oleh admin (contoh). Masa aktif berlaku setelah melakukan pembayaran, jadi hitung mundurnya belum berjalan."
      :draft.published?"Tamu yang membuka link khusus akan melihat undangan ini. Matikan sakelar untuk menyembunyikannya; hitung mundur masa aktif tetap berjalan."
      :"Undangan sedang disembunyikan. Tamu yang membuka link akan melihat pemberitahuan, bukan isi undangan. Hitung mundur masa aktif tetap berjalan.");

    document.getElementById("udPreviewOrn").innerHTML=ornamentSVG(ornamentOf(draft));
    setText("udPreviewCoverLabel",c.coverLabel||"Undangan pernikahan");
    setText("udPreviewGreeting",c.guestGreeting||"Kepada Yth. Bapak/Ibu/Saudara/i");
    setText("udPreviewOpenText",c.openButtonText||"Buka Undangan");
    document.getElementById("udPreviewScreen").style.fontFamily=fontFamilyOf(draft);
    setText("udPreviewBride",brideShort);
    setText("udPreviewGroom",groomShort);
    setText("udPreviewDate",dateText);
    setText("udPreviewGuest",draft.links.length?draft.links[0].name:"Bapak Ahmad & Keluarga");
    var previewBody=document.getElementById("udPreviewBody");
    previewBody.innerHTML=invitationHTML(draft,{latestUcapan:latestUcapan(draft)})+closingHTML(draft);
    document.getElementById("udPreviewWatermark").hidden=hasFeature(draft,"noWatermark");
    syncPreviewPanel();
    tickCountdowns();

    setText("udPayNames",namesFull);
    setText("udPayTemplate",tpl.name);
    setText("udPayPackage",draft.package+": "+limits.priceText);
    setText("udPayActive",active.summary);
    setText("udPayDate",formatDate(c.akadDate,false));
    setText("udPayMethod",draft.paymentMethod);
    setText("udPayTotal",limits.priceText);
    var payBtn=document.getElementById("udPayBtn");
    payBtn.textContent=active.expired?"Masa aktif habis, minta admin memperpanjang contoh":
      draft.payment==="dibayar"?"Sudah dibayar contoh ✓ masa aktif berjalan":
      draft.payment==="menunggu"?"Menunggu pembayaran contoh, klik untuk mengingatkan":"Selesai, lanjut bayar (contoh)";

    renderTemplates(); renderPackageRow(); renderPresets(); renderLocks(); renderFeatureAccess(); refreshTemplateLock();
    renderGallery(); renderLinks(); renderRsvp(); renderHelp(); renderForm();
  }
  function markDraftSaved(message){
    saveState();
    if(!TK.saveFailed) setText("udDraftStatus",message||"Perubahan tersimpan otomatis.");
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
    previewFab.setAttribute("aria-label",open?"Tutup preview undangan":"Lihat preview undangan"); previewFab.lastChild.textContent=open?"Tutup Preview":"Lihat Preview";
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
      markDraftSaved("Perubahan tersimpan otomatis. Preview langsung berubah.");
      scheduleRenderDynamic();
    });
    el.addEventListener("change",function(){
      var draft=currentDraft();
      if(!draft) return;
      applyContentEdit(draft,id,this.value);
      markDraftSaved("Perubahan tersimpan otomatis. Preview langsung berubah.");
      scheduleRenderDynamic();
    });
  });
  document.querySelectorAll('input[name="udMusic"]').forEach(function(input){
    input.addEventListener("change",function(){
      var draft=currentDraft();
      if(!draft||!this.checked) return;
      stopMusic(); draft.content.music=this.value;
      markDraftSaved("Musik contoh tersimpan otomatis."); renderDynamic();
      setText("udPreviewStatus",this.value==="tanpa"?"Preview sekarang tanpa musik.":"Musik contoh bisa diputar dari preview.");
    });
  });
  document.querySelectorAll('input[name="udPhoto"]').forEach(function(input){
    input.addEventListener("change",function(){
      var draft=currentDraft();
      if(!draft||!this.checked) return;
      draft.content.photo=this.value;
      markDraftSaved("Pilihan foto contoh tersimpan otomatis."); renderDynamic();
    });
  });
  document.getElementById("udContentForm").addEventListener("submit",function(e){
    e.preventDefault();
    markDraftSaved("Isi undangan tersimpan ✓");
    setText("udPreviewStatus","Isi undangan sudah tersimpan. Preview memakai isi terbaru.");
  });
  document.getElementById("udResetContentBtn").addEventListener("click",function(){
    var account=currentAccount(),draft=currentDraft(),btn=this;
    if(!account||!draft) return;
    confirmDelete(btn,"isi editan dan kembali ke contoh awal",function(){
    stopMusic();
    draft.content=clone(account.defaultDraft.content);
    markDraftSaved("Isi undangan dikembalikan ke contoh awal dan tersimpan otomatis.");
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
      setText("udColorStatus","Warna langsung berubah di preview dan tersimpan otomatis.");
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
    setText("udColorStatus","Warna tersimpan ✓ Link khusus tamu akan memakai warna ini.");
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
      setText("udPaymentStatus","Cara bayar contoh diganti ke "+this.value+".");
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
        ?"Masa aktif undanganmu sudah habis pada "+activeInfo(draft).endText+". Minta admin memperpanjang masa aktif contoh dari panel admin supaya undangan tamu terbuka lagi."
        :"Undanganmu sudah ditandai dibayar contoh. "+activeInfo(draft).detail+" Sakelar terbit ada di halaman Undangan.");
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
      setActiveMenu("udEditCard"); scrollToPart("udEditCard");
      window.setTimeout(function(){ document.getElementById(missing[0][0]).focus(); },500);
      return;
    }
    var payBtnEl=document.getElementById("udPayBtn");
    payBtnEl.disabled=true; payBtnEl.setAttribute("aria-busy","true");
    draft.payment="menunggu"; draft.published=false;
    saveState(); renderDynamic();
    window.setTimeout(function(){
      payBtnEl.disabled=false; payBtnEl.removeAttribute("aria-busy");
    },350);
    setText("udPaymentStatus","Ini contoh tampilan dan belum tersambung pembayaran, jadi belum ada transaksi atau uang yang berpindah. Pesananmu ditandai menunggu pembayaran contoh. Masa aktif berlaku setelah melakukan pembayaran; selama belum lunas hitung mundur "+PACKAGES[draft.package].activeMonths+" bulan belum berjalan. Begitu admin menandainya lunas dari panel admin, hitung mundurnya langsung mulai.");
  });
  document.getElementById("udPublishToggle").addEventListener("click",function(){
    var draft=currentDraft();
    if(!draft||draft.payment!=="dibayar"||isActiveExpired(draft)) return;
    draft.published=!draft.published;
    saveState(); renderDynamic();
  });
  document.getElementById("udGuestForm").addEventListener("submit",function(e){
    e.preventDefault();
    var draft=currentDraft(),input=document.getElementById("udGuestName");
    var name=input.value.trim().replace(/\s+/g," ");
    if(!draft) return;
    if(!name){ setText("udGuestStatus","Tulis nama tamunya dulu ya."); input.focus(); return; }
    var result=addGuestLinks(draft,[name]);
    if(!result.added.length){
      setText("udGuestStatus",result.skipped[0]&&result.skipped[0].indexOf("batas")>=0
        ?"Batas tamu paket "+draft.package+" sudah penuh ("+PACKAGES[draft.package].guestLimit+" tamu). Naikkan paket untuk menambah tamu."
        :"Link untuk "+name+" sudah ada, tidak dibuat dobel.");
      return;
    }
    saveState(); input.value=""; renderDynamic();
    setText("udGuestStatus","Link khusus untuk "+name+" sudah dibuat ✓ Nama itu akan tertulis di halaman pembuka undangan.");
    var firstShare=document.querySelector('#udGuestList [data-link-action="share"]');
    if(firstShare) firstShare.focus();
  });
  document.getElementById("udBulkBtn").addEventListener("click",function(){
    var draft=currentDraft(),ta=document.getElementById("udBulkGuests");
    if(!draft) return;
    if(!hasFeature(draft,"bulkGuest")){
      setText("udBulkStatus","Impor tamu massal terkunci di paket "+draft.package+". Butuh paket Perak.");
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
    if(!hasFeature(draft,"rsvpRecap")){
      setText("udBulkStatus","Unduh rekap daftar tamu terkunci di paket "+draft.package+". Butuh paket Perak.");
      return;
    }
    downloadFile("daftar-tamu-"+account.slug+".csv",toCSV(guestRows(account,draft)),"text/csv;charset=utf-8");
    setText("udBulkStatus","Daftar tamu dan linknya diunduh sebagai CSV ✓");
  });
  document.getElementById("udExportRsvpBtn").addEventListener("click",function(){
    var account=currentAccount(),draft=currentDraft();
    if(!account||!draft) return;
    if(!hasFeature(draft,"rsvpRecap")){
      setText("udRsvpStatus","Rekap RSVP terkunci di paket "+draft.package+". Butuh paket Perak.");
      return;
    }
    var names=shortName(draft.content.bride,"")+" & "+shortName(draft.content.groom,"");
    downloadFile("rsvp-"+account.slug+".csv",
      toCSV([["Undangan","Nama tamu","Kehadiran","Ucapan","Status ucapan"]].concat(rsvpRows(names,draft))),
      "text/csv;charset=utf-8");
    setText("udRsvpStatus","RSVP dan ucapan diunduh sebagai CSV ✓");
  });
  document.querySelectorAll('input[name="udHelpKind"]').forEach(function(input){
    input.addEventListener("change",renderHelp);
  });
  document.getElementById("udHelpMessage").addEventListener("input",renderHelp);
  document.getElementById("udHelpWaBtn").addEventListener("click",function(e){
    if(!(state.settings&&state.settings.adminWhatsapp)){
      e.preventDefault();
      setText("udHelpStatus","Nomor WhatsApp admin belum diatur, jadi chat belum bisa dibuka. Admin: buka panel admin, isi nomor di Pengaturan WhatsApp admin, lalu simpan. Setelah itu tombol ini langsung membuka WhatsApp.");
    }
  });
  document.getElementById("udGalleryInput").addEventListener("change",function(){
    var draft=currentDraft(),input=this;
    if(!draft||!input.files||!input.files.length) return;
    var limits=PACKAGES[draft.package];
    var files=Array.prototype.slice.call(input.files);
    var done=0,added=0,errors=[];
    setText("udGalleryStatus","Mengolah foto…");
    function finish(){
      input.value="";
      saveState(); renderDynamic();
      setText("udGalleryStatus",added+" foto ditambahkan ke galeri"+
        (errors.length?". "+errors.join(" "):" ✓"));
    }
    function next(){
      if(done>=files.length){ finish(); return; }
      var file=files[done++];
      if(draft.gallery.length>=limits.photoLimit){
        errors.push("Batas "+limits.photoLimit+" foto paket "+draft.package+" sudah penuh.");
        finish(); return;
      }
      if(!/^image\//.test(file.type)){ errors.push(file.name+" bukan foto."); next(); return; }
      var reader=new FileReader();
      reader.onload=function(){
        var img=new Image();
        img.onload=function(){
          var max=900,scale=Math.min(1,max/Math.max(img.width,img.height));
          var canvas=document.createElement("canvas");
          canvas.width=Math.max(1,Math.round(img.width*scale));
          canvas.height=Math.max(1,Math.round(img.height*scale));
          canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
          var dataUrl=canvas.toDataURL("image/jpeg",0.72);
          var total=draft.gallery.reduce(function(sum,g){ return sum+g.length; },0)+dataUrl.length;
          if(total>1800000){
            errors.push("Penyimpanan browser ini hampir penuh, foto terakhir tidak ditambahkan.");
          }else{
            draft.gallery.push(dataUrl); added++;
          }
          next();
        };
        img.onerror=function(){ errors.push(file.name+" tidak bisa dibaca."); next(); };
        img.src=reader.result;
      };
      reader.onerror=function(){ errors.push(file.name+" tidak bisa dibaca."); next(); };
      reader.readAsDataURL(file);
    }
    next();
  });


  document.getElementById("udPreviewBody").addEventListener("click",function(e){
    var draft=currentDraft();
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
    if(currentAccount()){
      loginOverlay.hidden=true;
      dashboard.hidden=false;
      showUdPage(currentUdPage,{scroll:false});
      renderForm(); syncColorInputs(); renderDynamic();
    }else{
      showLogin();
    }
  });

  refreshState();
  if(currentAccount()) showDashboard(false);
  else showLogin();
})();
