(function(){
  "use strict";

  /* ============================================================
     TepianKasih, satu data bersama untuk form pesanan, dashboard
     user, Link Khusus, undangan tamu, dan panel admin.
     Foto user tersimpan sebagai URL Cloudinary. Akun dibuat lewat
     formulir daftar atau Google di layanan.js dan tercatat di
     database Supabase; tidak ada akun atau data bawaan di web ini.
     ============================================================ */
  var STORAGE_KEY = "tepiankasih-satu-data-v2";
  var OLD_DASHBOARD_KEY = "tepiankasih-dashboard-user-contoh-v1";
  var OLD_ADMIN_KEY = "tepiankasih-admin-contoh-v1";
  var PENDING_FORM_KEY = "tepiankasih-pesanan-form-v1";

  var PACKAGES = {
    Perunggu:{price:49000,priceText:"Rp49.000",rank:1,guestLimit:150,photoLimit:8,activeMonths:3,
      desc:"Masa aktif 3 bulan. Link polosan setelah lunas, 150 nama tamu, 8 foto, musik, kisah cinta, amplop digital, mode tanpa foto."},
    Perak:{price:99000,priceText:"Rp99.000",rank:2,guestLimit:600,photoLimit:16,activeMonths:6,
      desc:"Masa aktif 6 bulan. Hingga 600 Link Khusus nama tamu, 16 foto, video, daftar kado, konfirmasi hadiah."},
    Emas:{price:149000,priceText:"Rp149.000",rank:3,guestLimit:Infinity,photoLimit:30,activeMonths:12,
      desc:"Masa aktif 12 bulan. Link polosan setelah lunas, daftar tamu tanpa batas nama, 30 foto, siaran langsung, tanpa watermark."}
  };
  /* nama paket lama hanya dipakai untuk memigrasikan data tersimpan */
  var PACKAGE_ALIASES = {Basic:"Perunggu",Premium:"Perak",Eksklusif:"Emas"};
  function normalizePackageName(value,fallback){
    var name=String(value||"").split(/[:\u2014(]/)[0].trim();
    if(PACKAGES[name]) return name;
    if(PACKAGE_ALIASES[name]) return PACKAGE_ALIASES[name];
    return PACKAGES[fallback]?fallback:"Perunggu";
  }
  /* Mode tanpa foto fitur Perunggu (rank 1), jadi naik dan tetap
     bisa dipakai di Perak dan Emas. */
  var FEATURE_RANK = {noPhoto:1,wishlist:2,video:2,giftConfirm:2,bubble:2,autoScroll:2,rsvpRecap:2,bulkGuest:2,
    live:3,wide:3,noWatermark:3,priority:3};
  function packageRank(name){ return PACKAGES[normalizePackageName(name,"Perunggu")].rank; }
  function packageForRank(rank){
    return Object.keys(PACKAGES).filter(function(name){ return PACKAGES[name].rank===rank; })[0]||"Emas";
  }
  function templateForPackage(packageName,preferTanpaWajah){
    var pkg=normalizePackageName(packageName,"Perunggu");
    var cocok=TEMPLATES.filter(function(t){ return t.package===pkg; });
    if(preferTanpaWajah){
      var tw=cocok.filter(function(t){ return t.tanpaWajah; })[0];
      if(tw) return tw;
    }
    return cocok[0]||TEMPLATES[0];
  }
  /* Tidak ada pilihan paket terpisah: paket selalu mengikuti kategori
     template yang dipilih. Template Perunggu berarti paket Perunggu
     Rp49.000, Perak Rp99.000, Emas Rp149.000. Data lama yang paketnya
     berbeda dari templatenya diselaraskan ke kategori templatenya. */
  function effectiveTemplate(templateId,packageName){
    return templateById(templateId);
  }
  function enforceTemplatePackage(inv){
    if(!inv) return null;
    var tpl=templateById(inv.templateId);
    inv.templateId=tpl.id;
    inv.package=tpl.package;
    return tpl;
  }
  function linkAllowed(draft,link){
    var limit=PACKAGES[normalizePackageName(draft.package,"Perunggu")].guestLimit;
    if(limit===Infinity||!draft.links||draft.links.length<=limit) return true;
    var sorted=draft.links.slice().sort(function(a,b){
      var ta=Date.parse(a.createdAt)||0,tb=Date.parse(b.createdAt)||0;
      if(ta!==tb) return ta-tb;
      return String(a.id).localeCompare(String(b.id));
    });
    return sorted.slice(0,limit).some(function(l){ return l.id===link.id; });
  }
  var TEMPLATES = [
    {id:"klasik-putih-emas",name:"Klasik Putih Emas",package:"Perunggu",ornament:"melur",desc:"Putih bersih berbingkai emas tipis.",colors:{primary:"#fbf7ec",accent:"#b9924c",background:"#fffdf6"}},
    {id:"biru-samudra",name:"Biru Samudra",package:"Perunggu",ornament:"senja",desc:"Biru tenang seperti angin dari tepian.",colors:{primary:"#17384a",accent:"#7fb0a5",background:"#eef4f2"}},
    {id:"sage-garden",name:"Sage Garden",package:"Perak",ornament:"rebung",desc:"Hijau sage teduh dengan pucuk rebung.",colors:{primary:"#dde3cf",accent:"#6f8260",background:"#fbf7ec"}},
    {id:"terracotta-senja",name:"Terracotta Senja",package:"Perak",ornament:"awan",desc:"Hangat seperti langit senja di tepian sungai.",colors:{primary:"#f3e2d3",accent:"#b85c38",background:"#fff7ec"}},
    {id:"hitam-emas-mewah",name:"Hitam Emas Mewah",package:"Emas",ornament:"songket",desc:"Hitam pekat beranyam emas songket.",colors:{primary:"#171512",accent:"#c9a95c",background:"#fbf7ec"}},
    {id:"nuansa-melayu",name:"Nuansa Melayu",package:"Emas",ornament:"gerbang",desc:"Zamrud dalam dan gerbang istana Melayu.",colors:{primary:"#0b2e25",accent:"#c9a95c",background:"#fbf7ec"}},
    {id:"gerbang-istana",name:"Gerbang Istana",package:"Perunggu",ornament:"gerbang",desc:"Tanpa foto, gerbang istana jadi pusat sampul.",colors:{primary:"#eef0e2",accent:"#8a9a7b",background:"#fbf7ec"},tanpaWajah:true},
    {id:"anyaman-songket",name:"Anyaman Songket",package:"Perak",ornament:"songket",desc:"Tanpa foto, anyaman songket emas memenuhi sampul.",colors:{primary:"#173d31",accent:"#c9a95c",background:"#fbf7ec"},tanpaWajah:true},
    {id:"melur-awan-larat",name:"Melur & Awan Larat",package:"Emas",ornament:"melur",desc:"Tanpa foto, melur di tengah awan larat.",colors:{primary:"#2c2118",accent:"#d9b26a",background:"#fbf7ec"},tanpaWajah:true}
  ];
  var PRESETS = [
    {name:"Zamrud Songket",desc:"Zamrud dalam dan emas hangat.",colors:{primary:"#123f33",accent:"#c9a95c",background:"#fbf7ec"}},
    {name:"Melur Putih Emas",desc:"Bersih, lembut, dan sopan.",colors:{primary:"#fbf7ec",accent:"#b9924c",background:"#fffdf6"}},
    {name:"Terracotta Senja",desc:"Hangat seperti cahaya sore.",colors:{primary:"#8a3d20",accent:"#e0a458",background:"#fff3e4"}},
    {name:"Sage Teduh",desc:"Hijau muda yang menenangkan.",colors:{primary:"#dde3cf",accent:"#5f7355",background:"#fbf7ec"}},
    {name:"Hitam Emas",desc:"Mewah untuk resepsi malam.",colors:{primary:"#171512",accent:"#c9a95c",background:"#f7efe0"}},
    {name:"Biru Samudra",desc:"Sejuk dan tenang di mata.",colors:{primary:"#17384a",accent:"#7fb0a5",background:"#eef4f2"}}
  ];
  var MUSIC = {
    melayu:{title:"Instrumental Melayu lembut",notes:[392,440,523.25,587.33,523.25,440],type:"triangle"},
    piano:{title:"Piano romantis",notes:[261.63,329.63,392,523.25,392,329.63],type:"sine"},
    akustik:{title:"Akustik hangat",notes:[329.63,392,493.88,587.33,493.88,392],type:"triangle"},
    tanpa:{title:"Tanpa musik",notes:[],type:"sine"}
  };
  var PHOTOS = {
    ornamen:{title:"Ornamen melur",note:"Tanpa foto wajah, tetap anggun."},
    senja:{title:"Foto senja tepian",note:"Suasana hangat di tepi sungai."},
    taman:{title:"Foto taman sage",note:"Hijau teduh dan menenangkan."},
    tanpa:{title:"Tanpa foto",note:"Fokus pada nama dan ornamen template."}
  };
  var STATUS_LABEL = {draft:"Masih disusun",menunggu:"Menunggu pembayaran",dibayar:"Sudah dibayar",
    aktif:"Aktif, sudah terbit",sembunyi:"Sudah dibayar, disembunyikan",selesai:"Selesai",
    habis:"Masa aktif habis"};
  var PAYMENT_LABEL = {belum:"Belum dibayar",menunggu:"Menunggu pembayaran",dibayar:"Sudah dibayar"};

  function baseContent(over){
    var c = {
      bride:"",groom:"",brideParents:"",groomParents:"",
      verse:"Semoga Allah memberkahi kalian berdua, memberkahi atas kalian, dan mengumpulkan kalian dalam kebaikan.",
      opening:"Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada pernikahan kami.",
      closing:"Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Terima kasih atas perhatian dan doa yang tulus.",
      akadDate:"",akadTime:"08:00",akadVenue:"",akadCity:"",
      resepsiDate:"",resepsiTime:"11:00",resepsiEnd:"13:00",resepsiVenue:"",resepsiCity:"",
      mapUrl:"",music:"melayu",musicTitle:"",photo:"ornamen",
      story1Title:"",story1Text:"",story2Title:"",story2Text:"",story3Title:"",story3Text:"",
      bankName:"",bankNumber:"",bankHolder:"",showQris:"ya",
      wishlistText:"",
      videoUrl:"",liveUrl:"",noPhoto:"tidak",
      coverLabel:"Undangan pernikahan",guestGreeting:"Kepada Yth. Bapak/Ibu/Saudara/i",
      openButtonText:"Buka Undangan",brideShort:"",groomShort:"",bridePhoto:"",groomPhoto:"",
      salam:"Assalamu’alaikum warahmatullahi wabarakatuh",verseSource:"",
      countdownTitle:"Menghitung hari",galleryTitle:"Galeri kami",storyTitle:"Kisah cinta kami",
      giftTitle:"Amplop digital",giftNote:"Untuk tamu yang berhalangan hadir namun tetap ingin berbagi.",
      wishlistTitle:"Daftar kado",videoTitle:"Video prewedding",liveTitle:"Siaran langsung acara",
      rsvpTitle:"Kabar Kehadiran",rsvpNote:"",closingTitle:"",
      showCountdown:"ya",showGallery:"ya",showStory:"ya",showGift:"ya",showRsvp:"ya",
      fontStyle:"klasik",ornamentStyle:"template",
      ewalletName:"",ewalletNumber:"",ewalletHolder:"",qrisImage:"",musicUrl:"",eventNote:"",coverPhoto:""
    };
    if(over) Object.keys(over).forEach(function(k){ c[k]=over[k]; });
    return c;
  }
  /* Akun asli yang sudah masuk di perangkat ini. Kosong saat pertama
     dibuka; terisi setelah daftar atau masuk lewat formulir/Google. */
  var ACCOUNTS = {};
  function blankDraft(){
    var tpl=templateById("anyaman-songket");
    return {templateId:tpl.id,package:tpl.package,content:baseContent({}),
      colors:clone(tpl.colors),links:[],mitraId:"",onboarded:false,templateChosen:false,
      registrantRole:"",shareTextTemplate:"",rsvp:[],gallery:[],wishlistChosen:{},
      giftConfirmations:[],helpMessages:[],paymentMethod:"Transfer bank",payment:"belum",
      published:false,opens:0,paidAmount:0,paidPackage:"",rev:0,
      activeStartedAt:"",activeEndsAt:"",activePackageMonths:0,activePendingUpgrade:false};
  }
  function buatAkun(id,info){
    info=info||{};
    var nama=String(info.name||"Pengguna TepianKasih").slice(0,120);
    ACCOUNTS[id]={id:id,
      slug:info.slug||(slugify(nama)+"-"+String(id).replace(/[^a-z0-9]/gi,"").slice(0,6).toLowerCase()),
      name:nama,email:String(info.email||"").slice(0,160),
      initial:(nama.trim().charAt(0)||"T").toUpperCase(),defaultDraft:blankDraft()};
    return ACCOUNTS[id];
  }

  /* ---------- alat bantu umum ---------- */
  function clone(v){ return JSON.parse(JSON.stringify(v)); }
  function esc(v){ return String(v==null?"":v).replace(/[&<>"']/g,function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function slugify(v){
    var s=String(v||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")
      .replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
    return s||"tamu";
  }
  function validHex(v){ return /^#[0-9a-f]{6}$/i.test(String(v||"")); }
  function normalizeHex(v){
    var t=String(v||"").trim();
    if(t && t.charAt(0)!=="#") t="#"+t;
    return validHex(t)?t.toLowerCase():null;
  }
  function contrastColor(hex){
    if(!validHex(hex)) return "#20261f";
    var r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255;
    function ch(v){ return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4); }
    return (.2126*ch(r)+.7152*ch(g)+.0722*ch(b))>.42?"#20261f":"#fbf7ec";
  }
  function applyColors(el,colors){
    if(!el||!colors) return;
    el.style.setProperty("--ud-primary",colors.primary);
    el.style.setProperty("--ud-primary-ink",contrastColor(colors.primary));
    el.style.setProperty("--ud-accent",colors.accent);
    el.style.setProperty("--ud-accent-ink",contrastColor(colors.accent));
    el.style.setProperty("--ud-bg",colors.background);
    el.style.setProperty("--ud-bg-ink",contrastColor(colors.background));
  }
  function ornamentSVG(type){
    var inner="";
    if(type==="gerbang") inner='<path d="M14 58V30c0-11 8-16 18-22 10 6 18 11 18 22v28"/><path d="M21 58V32c0-8 5-12 11-16 6 4 11 8 11 16v26"/><path d="M8 58h48M32 8V4"/><circle cx="32" cy="34" r="3.5"/>';
    else if(type==="songket") inner='<path d="M32 6 54 32 32 58 10 32Z"/><path d="M32 16 45 32 32 48 19 32Z"/><circle cx="32" cy="32" r="4"/><path d="M32 6v-3M32 61v-3M10 32H7M57 32h-3"/>';
    else if(type==="rebung") inner='<path d="M32 6 46 34H18Z"/><path d="M32 20 41 38H23Z"/><path d="M14 58l8-16 8 16M34 58l8-16 8 16"/>';
    else if(type==="senja") inner='<path d="M14 44a18 18 0 0 1 36 0"/><path d="M6 44h52M12 52c6-4 12 3 18 0s12 3 18 0 8-2 10 0M18 59c5-3 10 2 15 0s10 2 15 0"/>';
    else if(type==="awan") inner='<path d="M10 44c-4-10 6-18 14-13 7 4 5 14-2 15-6 1-9-6-4-10"/><path d="M54 20c4 10-6 18-14 13-7-4-5-14 2-15 6-1 9 6 4 10"/><path d="M14 56c10-7 26-7 36 0" opacity=".7"/>';
    else inner='<circle cx="32" cy="32" r="5"/><path d="M32 8c5 7 5 13 0 19-5-6-5-12 0-19Z"/><path d="M32 56c-5-7-5-13 0-19 5 6 5 12 0 19Z"/><path d="M8 32c7-5 13-5 19 0-6 5-12 5-19 0Z"/><path d="M56 32c-7 5-13 5-19 0 6-5 12-5 19 0Z"/><path d="M15 15c8 1 12 5 14 12-7-2-11-6-14-12Z"/><path d="M49 49c-8-1-12-5-14-12 7 2 11 6 14 12Z"/><path d="M49 15c-1 8-5 12-12 14 2-7 6-11 12-14Z"/><path d="M15 49c1-8 5-12 12-14-2 7-6 11-12 14Z"/>';
    return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">'+inner+'</svg>';
  }
  var DAYS=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
  var MONTHS=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  function parseDate(v){
    var p=String(v||"").split("-");
    if(p.length!==3) return null;
    var d=new Date(Number(p[0]),Number(p[1])-1,Number(p[2]));
    return isNaN(d.getTime())?null:d;
  }
  function formatDate(v,withDay){
    var d=parseDate(v);
    if(!d) return "Tanggal menyusul";
    var t=d.getDate()+" "+MONTHS[d.getMonth()]+" "+d.getFullYear();
    return withDay?DAYS[d.getDay()]+", "+t:t;
  }
  function formatTime(v){
    return /^\d{2}:\d{2}$/.test(String(v||""))?v.replace(":",".")+" WIB":"Waktu menyusul";
  }
  function shortName(v,fb){ var f=String(v||"").trim().split(/\s+/)[0]; return f||fb; }
  function templateById(id){
    for(var i=0;i<TEMPLATES.length;i++) if(TEMPLATES[i].id===id) return TEMPLATES[i];
    return TEMPLATES[7];
  }
  function templateByName(name){
    for(var i=0;i<TEMPLATES.length;i++) if(TEMPLATES[i].name===name) return TEMPLATES[i];
    return null;
  }
  function accountBySlug(slug){
    for(var id in ACCOUNTS) if(ACCOUNTS[id].slug===slug) return ACCOUNTS[id];
    return null;
  }
  function rupiah(n){ return "Rp"+String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,"."); }
  function limitText(n){ return n===Infinity?"tanpa batas":String(n); }
  /* ---------- masa aktif: mulai hanya saat pembayaran ditandai lunas ---------- */
  function validDateTime(v){
    if(!v||typeof v!=="string") return null;
    var d=new Date(v);
    return isNaN(d.getTime())?null:d;
  }
  function addMonths(date,months){
    var d=new Date(date.getTime());
    var day=d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth()+months);
    var lastDay=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
    d.setDate(Math.min(day,lastDay));
    return d;
  }
  function packageActiveMonths(packageName){
    return PACKAGES[normalizePackageName(packageName,"Perunggu")].activeMonths;
  }
  function formatDateTime(v){
    var d=v instanceof Date?v:validDateTime(v);
    if(!d) return "Belum ditentukan";
    try{
      var parts=new Intl.DateTimeFormat("id-ID",{timeZone:"Asia/Jakarta",day:"numeric",month:"long",
        year:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(d);
      var map={};
      parts.forEach(function(p){ map[p.type]=p.value; });
      return map.day+" "+map.month+" "+map.year+" pukul "+map.hour+"."+map.minute+" WIB";
    }catch(e){
      function pad(n){ return (n<10?"0":"")+n; }
      return d.getDate()+" "+MONTHS[d.getMonth()]+" "+d.getFullYear()+
        " pukul "+pad(d.getHours())+"."+pad(d.getMinutes());
    }
  }
  function remainingText(ms){
    if(ms<=0) return "Sudah habis";
    var totalMinutes=Math.ceil(ms/60000);
    var days=Math.floor(totalMinutes/1440);
    var hours=Math.floor((totalMinutes%1440)/60);
    var minutes=totalMinutes%60;
    if(days>0) return "Sisa "+days+" hari"+(hours?" "+hours+" jam":"");
    if(hours>0) return "Sisa "+hours+" jam"+(minutes?" "+minutes+" menit":"");
    if(minutes>1) return "Sisa "+minutes+" menit";
    return "Sisa kurang dari 1 menit";
  }
  function isActiveExpired(inv,now){
    if(!inv||inv.payment!=="dibayar") return false;
    var end=validDateTime(inv.activeEndsAt);
    return !!end&&end.getTime()<=(now?now.getTime():Date.now());
  }
  function activeInfo(inv,now){
    now=now||new Date();
    var months=packageActiveMonths(inv&&inv.package);
    var start=validDateTime(inv&&inv.activeStartedAt);
    var end=validDateTime(inv&&inv.activeEndsAt);
    var paid=!!inv&&inv.payment==="dibayar";
    var pendingUpgrade=!!inv&&inv.activePendingUpgrade&&!paid&&!!start&&!!end;
    var expired=paid&&!!end&&end.getTime()<=now.getTime();
    var info={months:months,startedAt:start,endsAt:end,expired:expired,pendingUpgrade:pendingUpgrade,
      state:"belum",headline:"Masa aktif belum berjalan",
      summary:months+" bulan · belum berjalan",
      detail:"Masa aktif berlaku setelah melakukan pembayaran. Hitung mundur mulai setelah admin menandai pembayaran lunas, jadi waktu memilih template dan mengedit tidak mengurangi masa aktif.",
      startText:"Belum mulai",endText:"Ditentukan setelah pembayaran lunas",
      remainingText:"Belum berjalan",remainingMs:0};
    if(start) info.startText=formatDateTime(start);
    if(end) info.endText=formatDateTime(end);
    if(expired){
      info.state="habis";
      info.headline="Masa aktif sudah habis";
      info.summary=months+" bulan · masa aktif habis";
      info.remainingText="Sudah habis";
      info.detail="Masa aktif berakhir pada "+info.endText+". Undangan untuk tamu sudah ditutup. Admin bisa memperpanjang masa aktif dari panel admin.";
    }else if(paid&&start&&end){
      info.state="berjalan";
      info.remainingMs=Math.max(0,end.getTime()-now.getTime());
      info.remainingText=remainingText(info.remainingMs);
      /* sisa bisa lebih panjang dari masa aktif paket hanya bila admin
         memperpanjangnya; sebutkan supaya tidak terlihat bertentangan */
      var diperpanjang=end.getTime()>addMonths(start,months).getTime()+86400000;
      info.headline="Hitung mundur masa aktif sedang berjalan";
      info.summary=months+" bulan"+(diperpanjang?" + perpanjangan":"")+" · "+info.remainingText.toLowerCase();
      info.detail="Masa aktif "+months+" bulan dimulai "+info.startText+
        (diperpanjang?", sudah diperpanjang admin,":"")+" dan berakhir "+info.endText+". "+info.remainingText+".";
    }else if(paid&&!end){
      /* tautan lama dari sebelum masa aktif dicatat: jangan tiba-tiba ditutup */
      info.state="berjalan";
      info.headline="Masa aktif sedang berjalan";
      info.summary=months+" bulan · sedang berjalan";
      info.remainingText="Sedang berjalan";
      info.startText=start?info.startText:"Sudah dimulai sebelum masa aktif dicatat";
      info.endText="Belum tercatat di tautan lama";
      info.detail="Undangan ini sudah ditandai lunas. Tanggal berakhir belum tercatat di tautan lama ini.";
    }else if(pendingUpgrade){
      info.state="menunggu-upgrade";
      info.remainingMs=Math.max(0,end.getTime()-now.getTime());
      info.remainingText=end.getTime()>now.getTime()?remainingText(info.remainingMs):"Sudah melewati tanggal berakhir lama";
      info.headline="Menunggu pembayaran selisih paket";
      info.summary=months+" bulan · menunggu pembayaran selisih";
      info.detail="Masa aktif berlaku setelah melakukan pembayaran. Paket baru "+months+
        " bulan berlaku setelah pembayaran selisih ditandai lunas; tanggal berakhir akan menyesuaikan dari tanggal mulai "+info.startText+".";
    }
    return info;
  }
  function normalizeActivePeriod(inv,saved){
    var months=packageActiveMonths(inv.package);
    var savedMonths=parseInt(saved&&saved.activePackageMonths,10);
    var start=validDateTime(saved&&saved.activeStartedAt);
    var end=validDateTime(saved&&saved.activeEndsAt);
    var pendingUpgrade=!!(saved&&saved.activePendingUpgrade&&inv.payment!=="dibayar"&&start&&end);
    if(inv.payment==="dibayar"&&!start){
      /* data lama yang sudah lunas: mulai dari tanggal pesanan tersimpan,
         atau tanggal tetap. Tidak pernah mulai ulang saat halaman dibuka. */
      start=validDateTime(saved&&saved.createdAt)||new Date("2026-12-01T09:00:00+07:00");
      end=addMonths(start,months);
      savedMonths=months;
    }
    if(start&&!end) end=addMonths(start,[3,6,12].indexOf(savedMonths)>=0?savedMonths:months);
    if(start&&end&&end.getTime()<=start.getTime())
      end=addMonths(start,[3,6,12].indexOf(savedMonths)>=0?savedMonths:months);
    /* paket mengikuti kategori template: bila data lama menyimpan masa
       aktif paket lain (misalnya label Perak 6 bulan tetapi berakhir
       12 bulan sisa paket Emas sebelumnya), tanggal berakhir diselaraskan
       ke masa aktif paket sekarang dari tanggal mulai yang sama.
       Perpanjangan admin tidak ikut terhapus karena perpanjangan tetap
       mencatat bulan paket yang sama. Menunggu selisih naik paket juga
       tidak diubah: tanggal berakhir lama memang masih berlaku. */
    if(inv.payment==="dibayar"&&start&&end&&
       [3,6,12].indexOf(savedMonths)>=0&&savedMonths!==months){
      end=addMonths(start,months);
      savedMonths=months;
    }
    if(inv.payment!=="dibayar"&&!pendingUpgrade){
      inv.activeStartedAt=""; inv.activeEndsAt="";
      inv.activePackageMonths=0; inv.activePendingUpgrade=false;
      return inv;
    }
    inv.activeStartedAt=start?start.toISOString():"";
    inv.activeEndsAt=end?end.toISOString():"";
    inv.activePackageMonths=[3,6,12].indexOf(savedMonths)>=0?savedMonths:months;
    inv.activePendingUpgrade=pendingUpgrade;
    return inv;
  }
  function startActivePeriod(inv,now){
    now=now||new Date();
    var months=packageActiveMonths(inv.package);
    var start=validDateTime(inv.activeStartedAt);
    var end=validDateTime(inv.activeEndsAt);
    if(start&&end&&end.getTime()>now.getTime()){
      if(inv.activePendingUpgrade||months>(inv.activePackageMonths||0)){
        var adjusted=addMonths(start,months);
        if(adjusted.getTime()<=now.getTime()) adjusted=addMonths(now,months);
        if(adjusted.getTime()>end.getTime()) inv.activeEndsAt=adjusted.toISOString();
      }else if([3,6,12].indexOf(inv.activePackageMonths)>=0&&inv.activePackageMonths!==months){
        /* sisa masa aktif paket lain yang lebih panjang tidak boleh ikut
           terbawa: Perak tetap berakhir 6 bulan dari mulai, bukan 12 */
        var selaras=addMonths(start,months);
        if(selaras.getTime()<=now.getTime()){
          inv.activeStartedAt=now.toISOString();
          selaras=addMonths(now,months);
        }
        inv.activeEndsAt=selaras.toISOString();
      }
      inv.activePackageMonths=months;
    }else{
      inv.activeStartedAt=now.toISOString();
      inv.activeEndsAt=addMonths(now,months).toISOString();
      inv.activePackageMonths=months;
    }
    inv.activePendingUpgrade=false;
    return inv;
  }
  function extendActivePeriod(inv,now){
    if(!inv||inv.payment!=="dibayar") return false;
    now=now||new Date();
    var months=packageActiveMonths(inv.package);
    var start=validDateTime(inv.activeStartedAt);
    var end=validDateTime(inv.activeEndsAt);
    var wasExpired=!end||end.getTime()<=now.getTime();
    if(!start||wasExpired) inv.activeStartedAt=now.toISOString();
    inv.activeEndsAt=addMonths(wasExpired?now:end,months).toISOString();
    inv.activePackageMonths=months;
    inv.activePendingUpgrade=false;
    inv.selesai=false;
    if(wasExpired) inv.published=true;
    return true;
  }
  function statusKey(inv){
    if(isActiveExpired(inv)) return "habis";
    if(inv.selesai) return "selesai";
    if(inv.payment==="dibayar") return inv.published?"aktif":"sembunyi";
    if(inv.payment==="menunggu") return "menunggu";
    return "draft";
  }
  function packageForMonths(months){
    return months===12?"Emas":months===6?"Perak":months===3?"Perunggu":"";
  }
  /* Catatan pembayaran: paidAmount adalah uang yang sudah masuk
     untuk paket berjalan. Saat naik paket, yang ditunggu hanya selisihnya,
     bukan harga penuh paket baru. Pesanan manual lama tidak dihitung
     sebagai pendapatan. */
  function normalizePaymentRecord(inv,saved,manual){
    inv.rev=Math.max(0,parseInt(saved&&saved.rev,10)||0);
    var savedPaid=parseInt(saved&&saved.paidAmount,10);
    var savedPkg=saved&&PACKAGES[saved.paidPackage]?saved.paidPackage:"";
    if(manual&&!(savedPaid>0)){ inv.paidAmount=0; inv.paidPackage=""; return inv; }
    /* sudah lunas berarti harga paket sekarang yang masuk: catatan lama
       yang masih Rp0 atau masih menyebut paket sebelumnya diselaraskan,
       supaya total pendapatan dan rincian per paket tidak bertentangan */
    if(!manual&&inv.payment==="dibayar"){
      inv.paidAmount=PACKAGES[inv.package].price; inv.paidPackage=inv.package;
      return inv;
    }
    if(saved&&typeof saved.paidAmount!=="undefined"&&isFinite(savedPaid)&&savedPaid>=0){
      inv.paidAmount=savedPaid;
      inv.paidPackage=savedPkg||(savedPaid?inv.package:"");
      return inv;
    }
    if(inv.payment==="dibayar"){
      inv.paidAmount=PACKAGES[inv.package].price; inv.paidPackage=inv.package;
    }else if(inv.activePendingUpgrade){
      var oldPkg=packageForMonths(inv.activePackageMonths);
      inv.paidPackage=oldPkg;
      inv.paidAmount=oldPkg?PACKAGES[oldPkg].price:0;
    }else{ inv.paidAmount=0; inv.paidPackage=""; }
    return inv;
  }
  function paidAmountOf(inv){
    if(!inv) return 0;
    /* lunas selalu berarti harga paket sekarang sudah masuk, kecuali
       pesanan manual yang memang tidak dihitung sebagai pendapatan */
    if(inv.payment==="dibayar"&&inv.source!=="manual")
      return PACKAGES[normalizePackageName(inv.package,"Perunggu")].price;
    if(typeof inv.paidAmount==="number"&&isFinite(inv.paidAmount)) return Math.max(0,inv.paidAmount);
    if(inv.payment==="dibayar") return PACKAGES[normalizePackageName(inv.package,"Perunggu")].price;
    if(inv.activePendingUpgrade){
      var oldPkg=packageForMonths(inv.activePackageMonths);
      return oldPkg?PACKAGES[oldPkg].price:0;
    }
    return 0;
  }
  function waitingAmountOf(inv){
    /* belum lunas mencakup masih disusun (belum) dan menunggu pembayaran:
       keduanya belum masuk, yang naik paket hanya ditunggu selisihnya */
    if(!inv||inv.payment==="dibayar") return 0;
    var price=PACKAGES[normalizePackageName(inv.package,"Perunggu")].price;
    return Math.max(0,price-paidAmountOf(inv));
  }
  function bumpRev(inv){ if(inv) inv.rev=(parseInt(inv.rev,10)||0)+1; }
  function safeUrl(v){
    var t=String(v||"").trim();
    return /^https?:\/\/[^\s]+$/i.test(t)?t:"";
  }
  function safeImageSrc(v){
    var t=String(v||"").trim();
    if(/^data:image\/(png|jpeg|jpg|gif|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(t)) return t;
    return safeUrl(t);
  }
  function uid(prefix){ return prefix+"-"+Date.now()+"-"+Math.random().toString(36).slice(2,7); }
  function normalizeWhatsapp(value){
    var digits=String(value||"").replace(/\D/g,"");
    if(digits.indexOf("6208")===0) digits="62"+digits.slice(3);
    else if(digits.indexOf("08")===0) digits="62"+digits.slice(1);
    else if(digits.indexOf("8")===0) digits="62"+digits;
    return /^628\d{7,12}$/.test(digits)?digits:"";
  }
  function setText(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; }
  function notifyChanged(){ document.dispatchEvent(new CustomEvent("tepiankasih:data-berubah")); }

  /* ---------- normalisasi & migrasi data lama ---------- */
  /* tanda pisah panjang tidak dipakai di teks situs, termasuk isi lama
     yang tersimpan: diganti koma atau kata sampai sesuai konteksnya */
  function tanpaPisahPanjang(v){
    return String(v==null?"":v)
      .replace(/(\d)\s*\u2013\s*(\d)/g,"$1 sampai $2")
      .replace(/\s*\u2014\s*/g,", ")
      .replace(/\s*\u2013\s*/g,", ");
  }
  function cleanStr(v,max){ return typeof v==="string"?tanpaPisahPanjang(v).slice(0,max||600):""; }
  function normalizeContent(saved,defaults){
    var c=clone(defaults);
    if(!saved||typeof saved!=="object") return c;
    /* isi lama: date/time/venue/city menjadi akad, resepsi mengikuti */
    if(typeof saved.date==="string"&&saved.date&&!saved.akadDate){
      c.akadDate=saved.date; c.resepsiDate=saved.date;
    }
    if(typeof saved.time==="string"&&saved.time&&!saved.akadTime) c.akadTime=saved.time;
    if(typeof saved.venue==="string"&&saved.venue&&!saved.akadVenue){
      c.akadVenue=saved.venue; c.resepsiVenue=saved.venue;
    }
    if(typeof saved.city==="string"&&saved.city&&!saved.akadCity){
      c.akadCity=saved.city; c.resepsiCity=saved.city;
    }
    Object.keys(c).forEach(function(k){
      if(typeof saved[k]!=="string") return;
      /* foto unggahan tersimpan sebagai data gambar yang panjang: jangan
         dipotong, nanti foto sampul rusak setelah halaman dimuat ulang */
      var isImageField=["coverPhoto","bridePhoto","groomPhoto","qrisImage"].indexOf(k)>=0;
      c[k]=isImageField&&saved[k].length<900000&&safeImageSrc(saved[k])
        ?saved[k]:tanpaPisahPanjang(saved[k]).slice(0,1200);
    });
    /* Isian kisah dan kado bawaan lama bukan data mempelai, jadi tidak
       ikut tampil di undangan user yang belum menulisnya sendiri. */
    if(c.story1Title==="Pertama bertemu"&&c.story2Title==="Lamaran"&&c.story3Title==="Menuju hari H"&&
       c.story1Text.indexOf("Di tepian sungai")===0){
      c.story1Title=c.story1Text=c.story2Title=c.story2Text=c.story3Title=c.story3Text="";
    }
    if(c.wishlistText==="Set peralatan dapur\nSeprai & bed cover\nVoucher menginap semalam") c.wishlistText="";
    if(!MUSIC[c.music]) c.music="melayu";
    if(!PHOTOS[c.photo]) c.photo="ornamen";
    if(c.showQris!=="tidak") c.showQris="ya";
    if(c.noPhoto!=="ya") c.noPhoto="tidak";
    ["showCountdown","showGallery","showStory","showGift","showRsvp"].forEach(function(k){ if(c[k]!=="tidak") c[k]="ya"; });
    if(["klasik","modern","sederhana"].indexOf(c.fontStyle)<0) c.fontStyle="klasik";
    if(["template","melur","awan","songket","gerbang","bintang"].indexOf(c.ornamentStyle)<0) c.ornamentStyle="template";
    return c;
  }
  function normalizeLinks(saved){
    if(!Array.isArray(saved)) return [];
    return saved.filter(function(l){ return l&&typeof l.name==="string"&&l.name.trim(); })
      .map(function(l){
        return {id:String(l.id||uid("link")),name:l.name.slice(0,120),
          slug:slugify(l.slug||l.name),createdAt:String(l.createdAt||new Date().toISOString()),
          opens:Math.max(0,parseInt(l.opens,10)||0),lastOpenedAt:String(l.lastOpenedAt||"")};
      });
  }
  function normalizeRsvp(saved){
    if(!Array.isArray(saved)) return [];
    return saved.filter(function(r){ return r&&typeof r.name==="string"&&r.name.trim(); })
      .map(function(r){
        return {id:String(r.id||uid("rsvp")),name:r.name.slice(0,120),
          status:["ya","ragu","tidak"].indexOf(r.status)>=0?r.status:"ragu",
          message:cleanStr(r.message,600),hidden:!!r.hidden,
          partySize:Math.min(20,Math.max(1,parseInt(r.partySize,10)||1)),
          createdAt:String(r.createdAt||"")};
      });
  }
  function paymentFromText(text){
    var t=String(text||"").toLowerCase();
    if(t.indexOf("sudah dibayar")>=0||t.indexOf("lunas")>=0) return "dibayar";
    if(t.indexOf("menunggu pembayaran")>=0) return "menunggu";
    return "belum";
  }
  function normalizeDraft(account,saved){
    var d=clone(account.defaultDraft);
    if(!saved||typeof saved!=="object") return d;
    if(templateById(saved.templateId).id===saved.templateId) d.templateId=saved.templateId;
    var tpl=templateById(d.templateId);
    d.package=normalizePackageName(saved.package,account.defaultDraft.package);
    enforceTemplatePackage(d);
    d.content=normalizeContent(saved.content,d.content);
    if(saved.colors&&typeof saved.colors==="object"){
      ["primary","accent","background"].forEach(function(k){
        var col=normalizeHex(saved.colors[k]);
        if(col) d.colors[k]=col;
      });
    }
    if(Array.isArray(saved.links)) d.links=normalizeLinks(saved.links);
    if(Array.isArray(saved.rsvp)) d.rsvp=normalizeRsvp(saved.rsvp);
    if(Array.isArray(saved.gallery)){
      d.gallery=saved.gallery.filter(function(g){
        return typeof g==="string"&&g.length<900000&&!!safeImageSrc(g);
      }).slice(0,80);
    }
    if(saved.wishlistChosen&&typeof saved.wishlistChosen==="object"&&!Array.isArray(saved.wishlistChosen)){
      d.wishlistChosen={};
      Object.keys(saved.wishlistChosen).slice(0,40).forEach(function(k){
        d.wishlistChosen[k.slice(0,120)]=cleanStr(saved.wishlistChosen[k],120);
      });
    }
    if(Array.isArray(saved.giftConfirmations)){
      d.giftConfirmations=saved.giftConfirmations.filter(function(g){ return g&&g.name; })
        .map(function(g){ return {name:cleanStr(g.name,120),at:String(g.at||"")}; });
    }
    if(Array.isArray(saved.helpMessages)){
      d.helpMessages=saved.helpMessages.filter(function(h){ return h&&typeof h.message==="string"&&h.message.trim(); })
        .map(function(h){
          return {id:String(h.id||uid("help")),
            kind:h.kind==="terima-jadi"?"terima-jadi":"tanya",
            message:h.message.slice(0,900),
            createdAt:String(h.createdAt||new Date().toISOString()),
            reply:cleanStr(h.reply,900),repliedAt:String(h.repliedAt||"")};
        }).slice(0,60);
    }
    if(typeof saved.paymentMethod==="string"&&saved.paymentMethod) d.paymentMethod=saved.paymentMethod;
    if(["belum","menunggu","dibayar"].indexOf(saved.payment)>=0) d.payment=saved.payment;
    else if(typeof saved.paymentStatus==="string") d.payment=paymentFromText(saved.paymentStatus);
    /* undangan tidak pernah terbit sebelum dibayar */
    d.published=d.payment==="dibayar"&&saved.published!==false;
    d.opens=Math.max(0,parseInt(saved.opens,10)||0);
    d.onboarded=!!saved.onboarded;
    d.templateChosen=typeof saved.templateChosen==="boolean"?saved.templateChosen:!!saved.onboarded;
    d.registrantRole=["pria","wanita"].indexOf(saved.registrantRole)>=0?saved.registrantRole:"";
    /* data mempelai yang sudah lengkap (misalnya diisi lewat menu
       Edit) tidak memunculkan popup lengkapi data lagi di setiap
       masuk. Undangan yang masih kosong menampilkan popup itu
       sekali setelah daftar. */
    var isiSudahDiisi=d.content.bride!==account.defaultDraft.content.bride||
      d.content.groom!==account.defaultDraft.content.groom||
      d.content.akadDate!==account.defaultDraft.content.akadDate;
    if(!d.onboarded&&isiSudahDiisi&&d.content.bride.trim()&&d.content.groom.trim()&&d.content.akadDate){
      var namaAkun=shortName(account.name,"").toLowerCase();
      if(!d.registrantRole&&namaAkun===shortName(d.content.bride,"").toLowerCase()) d.registrantRole="wanita";
      if(!d.registrantRole&&namaAkun===shortName(d.content.groom,"").toLowerCase()) d.registrantRole="pria";
      if(d.registrantRole) d.onboarded=true;
    }
    d.mitraId=(window.TepianKasihLayanan?window.TepianKasihLayanan.bersihMitraId(saved.mitraId):"")||
      (window.TepianKasihLayanan?window.TepianKasihLayanan.mitraIdDariUrl():"");
    d.shareTextTemplate=cleanStr(saved.shareTextTemplate,1200);
    normalizeActivePeriod(d,saved);
    normalizePaymentRecord(d,saved,false);
    return d;
  }
  function normalizeOrder(saved){
    if(!saved||typeof saved!=="object") return null;
    var tpl=templateById(saved.templateId);
    if(saved.template&&typeof saved.template==="string"){
      var byName=templateByName(saved.template.split(/\s*[:\u2014(]/)[0].trim());
      if(byName) tpl=byName;
    }
    tpl=effectiveTemplate(tpl.id);
    var pkg=tpl.package;
    var payment=["belum","menunggu","dibayar"].indexOf(saved.payment)>=0?saved.payment:"belum";
    var published=!!saved.published, selesai=!!saved.selesai;
    if(typeof saved.status==="string"){
      if(saved.status==="aktif"){ payment="dibayar"; published=true; }
      else if(saved.status==="selesai"){ payment="dibayar"; published=true; selesai=true; }
      else if(saved.status==="menunggu") payment="menunggu";
      else if(saved.status==="sembunyi"){ payment="dibayar"; published=false; }
      else if(saved.status==="habis"){ payment="dibayar"; published=true; }
    }
    if(payment!=="dibayar") published=false;
    var order={id:String(saved.id||uid("order")),source:saved.source==="form"?"form":"manual",
      pemesan:cleanStr(saved.pemesan,120),kontak:cleanStr(saved.kontak,120),pria:cleanStr(saved.pria,120),wanita:cleanStr(saved.wanita,120),
      package:pkg,templateId:tpl.id,tanggal:cleanStr(saved.tanggal,20),kota:cleanStr(saved.kota,120),
      catatan:cleanStr(saved.catatan,600),payment:payment,published:published,selesai:selesai,
      links:normalizeLinks(saved.links),rsvp:normalizeRsvp(saved.rsvp),
      wishlistChosen:(saved.wishlistChosen&&typeof saved.wishlistChosen==="object"&&!Array.isArray(saved.wishlistChosen))?saved.wishlistChosen:{},
      giftConfirmations:Array.isArray(saved.giftConfirmations)?saved.giftConfirmations.filter(function(g){return g&&g.name;}):[],
      opens:Math.max(0,parseInt(saved.opens,10)||0),
      mitraId:window.TepianKasihLayanan?window.TepianKasihLayanan.bersihMitraId(saved.mitraId):"",
      createdAt:String(saved.createdAt||new Date().toISOString())};
    normalizeActivePeriod(order,saved);
    if(saved.status==="habis"&&!isActiveExpired(order)){
      var habisPada=new Date(Date.now()-60000);
      order.activeStartedAt=addMonths(habisPada,-packageActiveMonths(pkg)).toISOString();
      order.activeEndsAt=habisPada.toISOString();
      order.activePackageMonths=packageActiveMonths(pkg);
    }
    normalizePaymentRecord(order,saved,order.source==="manual");
    return order;
  }
  function defaultState(){
    return {version:3,session:null,profiles:{},accounts:{},orders:[],
      settings:{adminWhatsapp:"6281528469182"}};
  }
  function mergePendingFormOrders(state){
    var pending=[];
    try{ pending=JSON.parse(localStorage.getItem(PENDING_FORM_KEY)||"[]"); }catch(e){}
    if(!Array.isArray(pending)||!pending.length) return false;
    pending.forEach(function(p){
      var tpl=templateByName(p.templateNama)||templateById(null);
      var order=normalizeOrder({id:uid("order"),source:"form",pemesan:p.pemesan,pria:p.pria,wanita:p.wanita,
        package:p.paket,templateId:tpl.id,tanggal:p.tanggal,kota:p.kota,catatan:p.catatan,kontak:p.kontak||"",mitraId:p.mitraId||"",
        payment:"belum",published:false,createdAt:new Date().toISOString()});
      var dupe=state.orders.some(function(o){
        return o.source==="form"&&o.pemesan===order.pemesan&&o.kontak===order.kontak&&
               o.pria===order.pria&&o.wanita===order.wanita&&o.templateId===order.templateId&&
               o.package===order.package&&o.tanggal===order.tanggal&&o.kota===order.kota&&
               o.catatan===order.catatan;
      });
      if(order&&!dupe) state.orders.unshift(order);
    });
    try{ localStorage.removeItem(PENDING_FORM_KEY); }catch(e){}
    return true;
  }
  function loadState(){
    var saved=null;
    try{ saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||"null"); }catch(e){}
    var state=defaultState();
    if(saved&&typeof saved==="object"){
      if(saved.profiles&&typeof saved.profiles==="object"){
        Object.keys(saved.profiles).forEach(function(id){
          var info=saved.profiles[id];
          if(!info||typeof info!=="object") return;
          buatAkun(id,info);
          state.profiles[id]={name:ACCOUNTS[id].name,email:ACCOUNTS[id].email,slug:ACCOUNTS[id].slug};
          state.accounts[id]=normalizeDraft(ACCOUNTS[id],
            saved.accounts?saved.accounts[id]:null);
        });
      }
      if(saved.session&&ACCOUNTS[saved.session]) state.session=saved.session;
      if(Array.isArray(saved.orders))
        state.orders=saved.orders.map(normalizeOrder).filter(Boolean);
      if(saved.settings&&typeof saved.settings.adminWhatsapp==="string"&&saved.settings.adminWhatsapp)
        state.settings.adminWhatsapp=normalizeWhatsapp(saved.settings.adminWhatsapp)||"6281528469182";
    }
    mergePendingFormOrders(state);
    return state;
  }
  var state=loadState();
  var saveFailed=false;
  function saveState(){
    try{
      var tersimpan=JSON.parse(localStorage.getItem(STORAGE_KEY)||"null");
      if(tersimpan&&tersimpan.accounts) Object.keys(ACCOUNTS).forEach(function(id){
        var lama=tersimpan.accounts[id],kini=state.accounts[id];
        if(lama&&kini){
          if(lama.onboarded) kini.onboarded=true;
          if(lama.templateChosen) kini.templateChosen=true;
        }
      });
    }catch(e){}
    try{
      localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
      saveFailed=false;
    }catch(e){
      saveFailed=true;
      setText("udDraftStatus","Perubahan terakhir belum tersimpan. Coba lagi sebentar ya.");
    }
    notifyChanged();
  }
  saveState();

  function currentAccount(){ return state.session?ACCOUNTS[state.session]||null:null; }
  function currentDraft(){ return state.session?state.accounts[state.session]||null:null; }
  /* Akun hasil daftar/masuk asli dibuka di dashboard. Undangan kosong
     dibuat sekali; editan lama akun yang sama tidak ditimpa. */
  function daftarkanAkun(info){
    if(!info||!info.id) return null;
    var id=String(info.id);
    if(!ACCOUNTS[id]) buatAkun(id,info);
    else{
      if(info.name) ACCOUNTS[id].name=String(info.name).slice(0,120);
      if(info.email) ACCOUNTS[id].email=String(info.email).slice(0,160);
      ACCOUNTS[id].initial=(ACCOUNTS[id].name.trim().charAt(0)||"T").toUpperCase();
    }
    if(!state.accounts[id]) state.accounts[id]=clone(ACCOUNTS[id].defaultDraft);
    if(info.mitraId&&!state.accounts[id].mitraId)
      state.accounts[id].mitraId=window.TepianKasihLayanan?
        window.TepianKasihLayanan.bersihMitraId(info.mitraId):"";
    state.profiles[id]={name:ACCOUNTS[id].name,email:ACCOUNTS[id].email,slug:ACCOUNTS[id].slug};
    state.session=id;
    saveState();
    return ACCOUNTS[id];
  }
  function keluarAkun(){ state.session=null; saveState(); }
  function invOfDraft(draft){ return draft; }
  function orderContent(order){
    return baseContent({bride:order.wanita,groom:order.pria,
      akadDate:order.tanggal,akadVenue:order.kota?"Lokasi di "+order.kota:"",akadCity:order.kota,
      resepsiDate:order.tanggal,resepsiVenue:order.kota?"Lokasi di "+order.kota:"",resepsiCity:order.kota});
  }
  function orderDraftLike(order){
    var tpl=effectiveTemplate(order.templateId);
    var pkg=tpl.package;
    return {id:order.id,templateId:tpl.id,package:pkg,content:orderContent(order),
      colors:clone(tpl.colors),links:order.links,rsvp:order.rsvp,gallery:[],
      wishlistChosen:order.wishlistChosen||{},giftConfirmations:order.giftConfirmations||[],
      payment:order.payment,paidAmount:paidAmountOf(order),paidPackage:order.paidPackage||"",
      rev:parseInt(order.rev,10)||0,
      published:order.published,selesai:order.selesai,opens:order.opens,
      activeStartedAt:order.activeStartedAt||"",activeEndsAt:order.activeEndsAt||"",
      activePackageMonths:order.activePackageMonths||0,
      activePendingUpgrade:!!order.activePendingUpgrade};
  }

  /* ---------- link khusus: isi teks ikut terbawa di alamat ---------- */
  var CONTENT_KEYS={bride:"b",groom:"g",brideParents:"bp",groomParents:"gp",verse:"v",
    opening:"o",closing:"c",akadDate:"ad",akadTime:"at",akadVenue:"av",akadCity:"ac",
    resepsiDate:"rd",resepsiTime:"rt",resepsiEnd:"re",resepsiVenue:"rv",resepsiCity:"rc",
    mapUrl:"mu",music:"ms",musicTitle:"mt",photo:"ph",
    story1Title:"s1t",story1Text:"s1",story2Title:"s2t",story2Text:"s2",
    story3Title:"s3t",story3Text:"s3",bankName:"bn",bankNumber:"bno",bankHolder:"bh",
    showQris:"qr",wishlistText:"wl",videoUrl:"vu",liveUrl:"lu",noPhoto:"np",
    coverLabel:"cl",guestGreeting:"gg",openButtonText:"ob",brideShort:"bs",groomShort:"gs",
    bridePhoto:"bph",groomPhoto:"gph",salam:"sa",verseSource:"vs",
    countdownTitle:"ct",galleryTitle:"gt",storyTitle:"st",giftTitle:"gift",giftNote:"gn",
    wishlistTitle:"wt",videoTitle:"vt",liveTitle:"lt",rsvpTitle:"rt2",rsvpNote:"rn",
    closingTitle:"clt",showCountdown:"sc",showGallery:"sg",showStory:"ss",showGift:"sgo",
    showRsvp:"sr",fontStyle:"fs",ornamentStyle:"os",ewalletName:"en",ewalletNumber:"eno",
    ewalletHolder:"eh",qrisImage:"qi",musicUrl:"murl",eventNote:"evn",coverPhoto:"cp"};
  /* Link Khusus ringkas: hanya isi yang sudah diisi user yang ikut
     terbawa, jadi link tamu tetap pendek. */
  function b64urlEncode(text){
    return btoa(unescape(encodeURIComponent(text)))
      .replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  }
  function b64urlDecode(text){
    var b64=String(text||"").replace(/-/g,"+").replace(/_/g,"/");
    while(b64.length%4) b64+="=";
    return decodeURIComponent(escape(atob(b64)));
  }
  function accountCodeBySlug(slug){
    for(var id in ACCOUNTS) if(ACCOUNTS[id].slug===slug) return id.charAt(0);
    return "";
  }
  function accountByCode(code){
    for(var id in ACCOUNTS) if(id.charAt(0)===code) return ACCOUNTS[id];
    return null;
  }
  /* URL foto Cloudinary dipendekkan di dalam link tamu, lalu
     dipulihkan utuh saat undangan dibuka. Foto lama berupa data
     gambar tetap tidak ikut karena terlalu panjang. */
  function ringkasFotoUrl(v){
    var m=String(v||"").match(/^https:\/\/res\.cloudinary\.com\/b8dp67qx\/image\/upload\/(?:[^/]+\/)?(?:v\d+\/)?(tepiankasih\/[^\s]+)$/);
    return m?"~"+m[1]:v;
  }
  function pulihkanFotoUrl(v){
    var s=String(v||"");
    if(s.charAt(0)==="~"&&/^~tepiankasih\/[A-Za-z0-9_\-.]+$/.test(s))
      return "https://res.cloudinary.com/b8dp67qx/image/upload/f_auto,q_auto:good,c_limit,w_1920/"+s.slice(1);
    return s;
  }
  function encodePayload(draft,guestName,slug,accountSlug){
    var account=accountSlug?accountBySlug(accountSlug):null;
    var base=account?account.defaultDraft:null;
    var baseContentObj=base?base.content:baseContent({});
    var diff={};
    Object.keys(CONTENT_KEYS).forEach(function(k){
      var v=draft.content[k];
      if(typeof v!=="string"||v===(baseContentObj[k]||"")) return;
      /* foto lama berupa data gambar tidak ikut di link karena terlalu
         panjang. URL foto Cloudinary dan tautan foto biasa tetap ikut. */
      if(/^data:image\//i.test(v)) return;
      diff[CONTENT_KEYS[k]]=ringkasFotoUrl(v).slice(0,900);
    });
    var tpl=effectiveTemplate(draft.templateId);
    var pkg=tpl.package;
    var baseTplId=base?base.templateId:tpl.id;
    var basePkg=base?normalizePackageName(base.package,"Perunggu"):pkg;
    var baseColors=base?base.colors:tpl.colors;
    var colorsSame=["primary","accent","background"].every(function(k){
      return String(draft.colors[k]).toLowerCase()===String(baseColors[k]).toLowerCase();
    });
    var payCode=draft.payment==="dibayar"?2:draft.payment==="menunggu"?1:0;
    function epoch36(v){ var d=validDateTime(v); return d?Math.floor(d.getTime()/1000).toString(36):""; }
    var payload=[3,guestName,account?"u"+account.id:(draft.id?"o"+draft.id:""),
      account?TEMPLATES.indexOf(tpl):(tpl.id===baseTplId?"":TEMPLATES.indexOf(tpl)),
      account?pkg.charAt(1):(pkg===basePkg?"":pkg.charAt(1)),
      Object.keys(diff).length?diff:"",
      account&&!colorsSame?[draft.colors.primary,draft.colors.accent,draft.colors.background]:(colorsSame?"":[draft.colors.primary,draft.colors.accent,draft.colors.background]),
      payCode||"",draft.published?1:"",
      epoch36(draft.activeStartedAt),epoch36(draft.activeEndsAt),
      draft.activePackageMonths||"",draft.activePendingUpgrade?1:"",
      draft.wishlistChosen&&Object.keys(draft.wishlistChosen).length?draft.wishlistChosen:"",
      parseInt(draft.rev,10)||"",
      (draft.gallery||[]).filter(function(g){ return /^https?:\/\//.test(g); })
        .slice(0,PACKAGES[pkg].photoLimit).map(ringkasFotoUrl),
      draft.mitraId||""];
    while(payload.length>2&&(payload[payload.length-1]===""||payload[payload.length-1]===0)) payload.pop();
    return b64urlEncode(JSON.stringify(payload));
  }
  function sharedFromParts(tpl,pkg,content,colors,payment,published,as,ae,am,ap,guestName,wishlistChosen,gallery,mitraId){
    tpl=effectiveTemplate(tpl.id);
    var shared={templateId:tpl.id,package:tpl.package,content:content,colors:colors,
      links:[],rsvp:[],gallery:Array.isArray(gallery)?gallery:[],mitraId:mitraId||"",wishlistChosen:wishlistChosen||{},giftConfirmations:[],
      payment:payment,published:payment==="dibayar"&&published!==false,opens:0,
      activeStartedAt:validDateTime(as)?as:"",activeEndsAt:validDateTime(ae)?ae:"",
      activePackageMonths:[3,6,12].indexOf(parseInt(am,10))>=0?parseInt(am,10):0,
      activePendingUpgrade:!!ap,
      guestName:cleanStr(guestName,120),guestSlug:slugify(guestName||"tamu")};
    if(shared.payment!=="dibayar"&&
       !(shared.activePendingUpgrade&&shared.activeStartedAt&&shared.activeEndsAt)){
      shared.activeStartedAt=""; shared.activeEndsAt="";
      shared.activePackageMonths=0; shared.activePendingUpgrade=false;
    }
    return shared;
  }
  function decodePayload(text){
    try{
      if(!text) return null;
      /* link yang sempat tersalin lewat chat bisa kena spasi atau
         ter-encode sekali lagi, rapikan dulu sebelum dibaca */
      text=String(text).replace(/\s+/g,"");
      try{ text=decodeURIComponent(text); }catch(e){}
      text=text.replace(/ /g,"+");
      if(!text||text.length>24000) return null;
      var payload=JSON.parse(b64urlDecode(text));
      if(Array.isArray(payload)&&payload[0]===3){
        var kodeAkun=payload[2]&&String(payload[2]).charAt(0)==="u"?String(payload[2]).slice(1):"";
        var account=kodeAkun?ACCOUNTS[kodeAkun]||null:null;
        var base=null;
        var content=base?clone(base.content):baseContent({});
        var diff=(payload[5]&&typeof payload[5]==="object")?payload[5]:{};
        Object.keys(CONTENT_KEYS).forEach(function(k){
          var v=diff[CONTENT_KEYS[k]];
          if(typeof v==="string") content[k]=pulihkanFotoUrl(tanpaPisahPanjang(v).slice(0,1200));
        });
        if(!MUSIC[content.music]) content.music="melayu";
        if(!PHOTOS[content.photo]) content.photo="ornamen";
        var tpl=(payload[3]===""||payload[3]==null)
          ?templateById(base?base.templateId:null)
          :TEMPLATES[parseInt(payload[3],10)]||templateById(null);
        var pkg=payload[4]==="e"?"Perunggu":payload[4]==="r"?"Perak":payload[4]==="m"?"Emas"
          :(base?normalizePackageName(base.package,"Perunggu"):"Perunggu");
        var colors=clone(base?base.colors:tpl.colors);
        if(Array.isArray(payload[6])){
          ["primary","accent","background"].forEach(function(k,i){
            var col=normalizeHex(payload[6][i]);
            if(col) colors[k]=col;
          });
        }
        function from36(v){
          if(!v||typeof v!=="string") return "";
          var n=parseInt(v,36);
          return isFinite(n)&&n>0?new Date(n*1000).toISOString():"";
        }
        var shared=sharedFromParts(tpl,pkg,content,colors,
          payload[7]===2?"dibayar":payload[7]===1?"menunggu":"belum",
          !!payload[8],from36(payload[9]),from36(payload[10]),payload[11],!!payload[12],
          payload[1],(payload[13]&&typeof payload[13]==="object"&&!Array.isArray(payload[13]))?payload[13]:{},
          Array.isArray(payload[15])?payload[15].filter(function(g){ return typeof g==="string"; })
            .map(pulihkanFotoUrl).filter(function(g){ return !!safeImageSrc(g); }):[],
          typeof payload[16]==="string"?payload[16]:"");
        shared.accountId=kodeAkun||(account?account.id:"");
        shared.orderId=payload[2]&&String(payload[2]).charAt(0)==="o"?String(payload[2]).slice(1):"";
        shared.rev=Math.max(0,parseInt(payload[14],10)||0);
        return shared;
      }
      /* link lama (format sebelumnya) tetap bisa dibuka */
      if(!payload||payload.v!==2||typeof payload.c!=="object") return null;
      var content2=baseContent({});
      Object.keys(CONTENT_KEYS).forEach(function(k){
        var v=payload.c[CONTENT_KEYS[k]];
        if(typeof v==="string") content2[k]=tanpaPisahPanjang(v).slice(0,1200);
      });
      if(!MUSIC[content2.music]) content2.music="melayu";
      if(!PHOTOS[content2.photo]) content2.photo="ornamen";
      var tpl2=templateById(payload.t);
      var colors2=clone(tpl2.colors);
      if(Array.isArray(payload.col)){
        ["primary","accent","background"].forEach(function(k,i){
          var col=normalizeHex(payload.col[i]);
          if(col) colors2[k]=col;
        });
      }
      var pkg2=normalizePackageName(payload.p,"Perunggu");
      var shared2=sharedFromParts(tpl2,pkg2,content2,colors2,
        ["belum","menunggu","dibayar"].indexOf(payload.pay)>=0?payload.pay:"belum",
        payload.pub!==false,payload.as||"",payload.ae||"",payload.am,!!payload.ap,
        payload.g,{});
      shared2.guestSlug=slugify(payload.gs||payload.g||"tamu");
      return shared2;
    }catch(e){ return null; }
  }
  function pageBaseUrl(){
    /* Link tamu selalu menuju landing page, walau dibuat dari dashboard atau admin. */
    try{
      if(/^https?:$/.test(window.location.protocol)){
        var path=window.location.pathname;
        if(/\/assets\/(dashboard|admin)\.html$/i.test(path))
          path=path.replace(/\/assets\/(dashboard|admin)\.html$/i,"/");
        path=path.replace(/\/index\.html$/i,"/");
        return window.location.origin+path;
      }
    }catch(e){}
    return document.body&&document.body.getAttribute("data-page")==="landing"?"":"../index.html";
  }
  function guestUrl(slugUndangan,draft,link){
    /* Nama tamu dan slug undangan ikut ditulis terang di alamat sebagai
       cadangan: kalau isi terbawa (?u=) gagal dibaca di perangkat tamu,
       undangan tetap terbuka dengan nama tamu yang benar, bukan landing
       polos tanpa nama. */
    var plain=!link||link.plain||!link.name;
    if(slugUndangan){
      /* Link resmi pendek: isi undangan dibaca dari database saat
         tamu membukanya, jadi selalu yang terbaru dan link lama
         berhenti begitu undangan disembunyikan atau masa aktif habis. */
      var resmi=pageBaseUrl()+"?undangan="+encodeURIComponent(slugUndangan);
      if(!plain) resmi+="&nama="+encodeURIComponent(link.name)+
        (link.slug?"&tamu="+encodeURIComponent(link.slug):"");
      return resmi;
    }
    var url=pageBaseUrl()+"?u="+encodePayload(draft,plain?"":link.name,plain?"":link.slug,slugUndangan);
    if(!plain) url+="&nama="+encodeURIComponent(link.name);
    if(!plain&&link.slug) url+="&tamu="+encodeURIComponent(link.slug);
    return url;
  }
  function waText(draft,link,url){
    var bride=shortName(draft.content.bride,"Mempelai wanita");
    var groom=shortName(draft.content.groom,"Mempelai pria");
    if(!link||link.plain||!link.name){
      return "Assalamu’alaikum warahmatullahi wabarakatuh.\n\n"+
        "Kepada Yth. Bapak/Ibu/Saudara/i\n\n"+
        "Dengan memohon rahmat dan ridha Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di pernikahan kami, "+
        bride+" & "+groom+", pada "+formatDate(draft.content.akadDate,true)+".\n\n"+
        "Undangan kami bisa dibuka di sini:\n"+url+"\n\n"+
        "Merupakan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Terima kasih.";
    }
    return "Assalamu’alaikum warahmatullahi wabarakatuh.\n\n"+
      "Kepada Yth. "+link.name+"\n\n"+
      "Dengan memohon rahmat dan ridha Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di pernikahan kami, "+
      bride+" & "+groom+", pada "+formatDate(draft.content.akadDate,true)+".\n\n"+
      "Undangan khusus untuk Bapak/Ibu/Saudara/i bisa dibuka di sini:\n"+url+"\n\n"+
      "Merupakan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Terima kasih.";
  }

  /* ---------- isi undangan: dipakai preview dashboard & undangan tamu ---------- */
  function youtubeId(url){
    var m=String(url||"").match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    return m?m[1]:"";
  }
  function hasFeature(draft,feature){
    return packageRank(draft&&draft.package)>=(FEATURE_RANK[feature]||1);
  }
  /* Aturan link: sebelum lunas belum ada link apa pun. Setelah lunas semua
     paket bisa link polosan. Link Khusus nama tamu hanya paket Perak. */
  function canPlainLink(draft){ return !!draft&&draft.payment==="dibayar"&&!isActiveExpired(draft); }
  function canNamedLink(draft){
    return !!draft&&draft.payment==="dibayar"&&!isActiveExpired(draft)&&
      normalizePackageName(draft.package,"Perunggu")==="Perak";
  }
  /* Isi peraga katalog template. Hanya untuk melihat tampilan
     template, bukan akun dan tidak pernah masuk dashboard user. */
  function exampleDraft(templateId){
    var tpl=templateById(templateId);
    var base=blankDraft();
    base.templateId=tpl.id; base.package=tpl.package; base.colors=clone(tpl.colors);
    base.content=baseContent({bride:"Aisyah Putri",groom:"Rizky Pratama",
      brideParents:"Putri dari Bapak H. Abdullah & Ibu Hj. Fatimah",
      groomParents:"Putra dari Bapak H. Muhammad & Ibu Hj. Aminah",
      akadDate:"2027-02-14",akadTime:"08:00",akadVenue:"Masjid Jami Sambas",akadCity:"Sambas",
      resepsiDate:"2027-02-14",resepsiTime:"11:00",resepsiEnd:"13:00",
      resepsiVenue:"Gedung Serbaguna Tepian Kapuas",resepsiCity:"Sambas",
      story1Title:"Pertama bertemu",story1Text:"Di tepian sungai, sore yang biasa saja, ternyata tidak biasa.",
      story2Title:"Lamaran",story2Text:"Dengan restu kedua keluarga, niat baik itu disampaikan.",
      story3Title:"Menuju hari H",story3Text:"Dan kini, kami mengundang Bapak/Ibu/Saudara/i menjadi saksi.",
      wishlistText:"Set peralatan dapur\nSeprai & bed cover\nVoucher menginap semalam"});
    base.payment="dibayar"; base.published=true; base.links=[]; base.onboarded=true; base.templateChosen=true;
    base.activeStartedAt=new Date().toISOString();
    base.activeEndsAt=addMonths(new Date(base.activeStartedAt),PACKAGES[tpl.package].activeMonths).toISOString();
    base.activePackageMonths=PACKAGES[tpl.package].activeMonths;
    return base;
  }
  function wishlistItems(draft){
    return String(draft.content.wishlistText||"").split(/\n+/)
      .map(function(x){ return x.trim(); }).filter(Boolean).slice(0,40);
  }
  function eventBlock(title,date,time,endTime,venue,city){
    var loc=[venue,city].filter(Boolean).join(", ")||"Lokasi menyusul";
    var timeText=formatTime(time)+(endTime?" sampai "+formatTime(endTime).replace(" WIB","")+" WIB":"");
    return '<div class="inv-event2"><h4>'+esc(title)+'</h4>'+
      '<p>'+esc(formatDate(date,true))+' · '+esc(timeText)+'</p><p>'+esc(loc)+'</p></div>';
  }
  function displayShort(draft,which){
    var c=draft.content;
    var panggilan=which==="bride"?c.brideShort:c.groomShort;
    if(panggilan&&panggilan.trim()) return panggilan.trim();
    return shortName(which==="bride"?c.bride:c.groom,which==="bride"?"Mempelai wanita":"Mempelai pria");
  }
  /* Nama lengkap untuk ringkasan dashboard dan pantauan admin, supaya
     perubahan nama mempelai dari editor terlihat apa adanya. Sampul
     undangan tetap memakai nama panggilan lewat displayShort. */
  function fullNames(draft){
    var c=(draft&&draft.content)||{};
    return (String(c.bride||"").trim()||"Mempelai wanita")+" & "+
      (String(c.groom||"").trim()||"Mempelai pria");
  }
  /* Lokasi ringkasan menyebut akad dan resepsi bila tempatnya beda,
     supaya perubahan lokasi mana pun dari editor terlihat benar. */
  function locationSummary(draft){
    var c=(draft&&draft.content)||{};
    var akad=[c.akadVenue,c.akadCity].filter(Boolean).join(", ");
    var resepsi=[c.resepsiVenue,c.resepsiCity].filter(Boolean).join(", ");
    if(akad&&resepsi&&akad!==resepsi) return "Akad di "+akad+" · Resepsi di "+resepsi;
    return akad||resepsi||"Lokasi menyusul";
  }
  function latestUcapan(draft){
    var rsvp=(draft&&draft.rsvp)||[];
    for(var i=0;i<rsvp.length;i++)
      if(rsvp[i].message&&!rsvp[i].hidden) return rsvp[i].message;
    return "";
  }
  function fontFamilyOf(draft){
    return draft.content.fontStyle==="modern"?"'Palatino Linotype',Palatino,Georgia,serif":
      draft.content.fontStyle==="sederhana"?"'Segoe UI',system-ui,-apple-system,sans-serif":"Georgia,'Times New Roman',serif";
  }
  function ornamentOf(draft){
    var style=draft.content.ornamentStyle;
    return style&&style!=="template"?style:templateById(draft.templateId).ornament;
  }
  function invitationHTML(draft,opts){
    opts=opts||{};
    var c=draft.content;
    var brideShort=displayShort(draft,"bride");
    var groomShort=displayShort(draft,"groom");
    var tplNow=templateById(draft.templateId);
    var noPhoto=!!tplNow.tanpaWajah||(hasFeature(draft,"noPhoto")&&c.noPhoto==="ya");
    var html="";
    if(c.salam.trim()) html+='<div class="ud-salam">'+esc(c.salam.trim())+'</div>';
    if(c.verse.trim()) html+='<p class="inv-verse">“'+esc(c.verse.trim())+'”</p>'+
      (c.verseSource.trim()?'<p class="inv-verse-source">'+esc(c.verseSource.trim())+'</p>':'');
    if(c.opening.trim()) html+='<p>'+esc(c.opening.trim())+'</p>';
    html+='<div class="inv-sec"><div class="inv-couple2">'+
      '<div>'+(!noPhoto&&safeImageSrc(c.bridePhoto)?'<img class="inv-couple-photo" src="'+esc(safeImageSrc(c.bridePhoto))+'" alt="Foto '+esc(brideShort)+'">':'')+'<b>'+esc(c.bride||"Mempelai wanita")+'</b>'+(c.brideParents.trim()?'<small>'+esc(c.brideParents.trim())+'</small>':'')+'</div>'+
      '<span class="amp" aria-hidden="true">&amp;</span>'+
      '<div>'+(!noPhoto&&safeImageSrc(c.groomPhoto)?'<img class="inv-couple-photo" src="'+esc(safeImageSrc(c.groomPhoto))+'" alt="Foto '+esc(groomShort)+'">':'')+'<b>'+esc(c.groom||"Mempelai pria")+'</b>'+(c.groomParents.trim()?'<small>'+esc(c.groomParents.trim())+'</small>':'')+'</div>'+
      '</div></div>';
    /* hitung mundur mengikuti tanggal dan jam acara yang diatur user,
       tanpa pengaturan terpisah: tanggal atau jam acara diubah, hitung
       mundurnya otomatis ikut berubah */
    if(c.akadDate&&c.showCountdown!=="tidak"){
      var jamAcara=/^\d{2}:\d{2}$/.test(c.akadTime)?c.akadTime:"08:00";
      html+='<div class="inv-sec"><h4>'+esc(c.countdownTitle||"Menghitung hari")+'</h4>'+
        '<p class="inv-count-target">Menuju akad nikah, '+esc(formatDate(c.akadDate,true))+
        ' pukul '+esc(formatTime(jamAcara))+'</p>'+
        '<div class="inv-count" data-countdown="'+esc(c.akadDate)+'T'+esc(jamAcara)+':00">'+
        '<div><b data-cd="d">0</b><span>Hari</span></div><div><b data-cd="h">0</b><span>Jam</span></div>'+
        '<div><b data-cd="m">0</b><span>Menit</span></div><div><b data-cd="s">0</b><span>Detik</span></div></div></div>';
    }
    html+='<div class="inv-sec">'+
      eventBlock("Akad Nikah",c.akadDate,c.akadTime,"",c.akadVenue,c.akadCity)+
      eventBlock("Resepsi",c.resepsiDate||c.akadDate,c.resepsiTime,c.resepsiEnd,c.resepsiVenue||c.akadVenue,c.resepsiCity||c.akadCity)+
      '<div class="inv-actions">'+
      '<a class="inv-btn solid" href="'+esc(safeUrl(c.mapUrl)||("https://www.google.com/maps/search/?api=1&query="+encodeURIComponent([c.resepsiVenue||c.akadVenue,c.resepsiCity||c.akadCity].filter(Boolean).join(", "))))+'" target="_blank" rel="noopener">Petunjuk arah</a>'+
      '<button class="inv-btn" type="button" data-inv-action="kalender">Simpan ke kalender</button>'+
      '</div>'+(c.eventNote.trim()?'<p>'+esc(c.eventNote.trim())+'</p>':'')+'</div>';
    if(c.showGallery!=="tidak"&&!noPhoto&&draft.gallery&&draft.gallery.length){
      var fotoTampil=draft.gallery.map(safeImageSrc).filter(Boolean)
        .slice(0,PACKAGES[normalizePackageName(draft.package,"Perunggu")].photoLimit);
      html+='<div class="inv-sec"><h4>'+esc(c.galleryTitle||"Galeri kami")+'</h4><div class="inv-gallery">'+
        fotoTampil.map(function(g,i){
          return '<img src="'+esc(g)+'" alt="Foto galeri '+(i+1)+' '+esc(brideShort)+' dan '+esc(groomShort)+'">';
        }).join("")+'</div></div>';
    }
    if(c.music!=="tanpa"){
      var music=MUSIC[c.music]||MUSIC.melayu;
      html+='<div class="ud-music-row" data-music-row>'+
        '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>'+
        '<span class="ud-music-copy"><b>'+esc(c.musicTitle.trim()||music.title)+'</b><small>Musik latar undangan</small></span>'+
        '<button class="ud-music-btn" type="button" data-inv-action="musik" aria-pressed="false">Putar</button></div>';
    }
    var story=[[c.story1Title,c.story1Text],[c.story2Title,c.story2Text],[c.story3Title,c.story3Text]]
      .filter(function(x){ return x[0].trim()||x[1].trim(); });
    if(c.showStory!=="tidak"&&story.length){
      html+='<div class="inv-sec"><h4>'+esc(c.storyTitle||"Kisah cinta kami")+'</h4><ol class="inv-story">'+
        story.map(function(x){ return '<li><b>'+esc(x[0])+'</b><span>'+esc(x[1])+'</span></li>'; }).join("")+
        '</ol></div>';
    }
    if(c.showGift!=="tidak"&&(c.bankNumber.trim()||c.ewalletNumber.trim()||(c.showQris==="ya"&&safeImageSrc(c.qrisImage)))){
      html+='<div class="inv-sec"><h4>'+esc(c.giftTitle||"Amplop digital")+'</h4>'+
        (c.giftNote.trim()?'<p>'+esc(c.giftNote.trim())+'</p>':'')+'<div class="inv-envelope">';
      if(c.bankNumber.trim()){
        html+='<div class="bank">'+esc(c.bankName||"Amplop digital")+'</div>'+
          '<div class="num">'+esc(c.bankNumber)+'</div>'+
          (c.bankHolder.trim()?'<div>a.n. '+esc(c.bankHolder)+'</div>':'')+
          '<div class="inv-actions"><button class="inv-btn" type="button" data-inv-action="salin-rekening">Salin nomor</button></div>';
      }
      if(c.ewalletNumber.trim()){
        html+='<div class="bank">'+esc(c.ewalletName||"E-wallet")+'</div>'+
          '<div class="num">'+esc(c.ewalletNumber)+'</div>'+
          (c.ewalletHolder.trim()?'<div>a.n. '+esc(c.ewalletHolder)+'</div>':'')+
          '<div class="inv-actions"><button class="inv-btn" type="button" data-inv-action="salin-ewallet">Salin nomor e-wallet</button></div>';
      }
      if(c.showQris==="ya"&&safeImageSrc(c.qrisImage)){
        html+='<img class="inv-qris-img" src="'+esc(safeImageSrc(c.qrisImage))+'" alt="Kode QRIS amplop digital">'+
          '<p style="margin:0">Pindai QRIS ini dari aplikasi pembayaran apa pun.</p>';
      }
      html+='</div>';
      if(hasFeature(draft,"giftConfirm")){
        html+='<div class="inv-actions"><button class="inv-btn" type="button" data-inv-action="konfirmasi-hadiah" aria-pressed="false">Saya sudah mengirim</button></div>';
      }
      html+='</div>';
    }
    if(hasFeature(draft,"wishlist")){
      var items=wishlistItems(draft);
      if(items.length){
        html+='<div class="inv-sec"><h4>'+esc(c.wishlistTitle||"Daftar kado")+'</h4>'+
          '<p>Pilih kado dari daftar kami. Yang sudah dipilih tamu lain langsung ditandai.</p>'+
          '<ul class="inv-wish">'+items.map(function(item){
            var oleh=draft.wishlistChosen&&draft.wishlistChosen[item];
            return '<li'+(oleh?' class="sudah"':'')+'><span>'+esc(item)+
              (oleh?'<small>Sudah dipilih oleh '+esc(oleh)+'</small>':'')+'</span>'+
              (oleh?'<button class="inv-btn" type="button" disabled>Sudah dipilih</button>'
                   :'<button class="inv-btn" type="button" data-inv-action="pilih-kado" data-kado="'+esc(item)+'">Pilih ini</button>')+
              '</li>';
          }).join("")+'</ul></div>';
      }
    }
    if(hasFeature(draft,"video")&&!noPhoto&&safeUrl(c.videoUrl)){
      var vid=youtubeId(c.videoUrl);
      html+='<div class="inv-sec"><h4>'+esc(c.videoTitle||"Video prewedding")+'</h4>';
      if(vid){
        html+='<div class="inv-video"><iframe src="https://www.youtube-nocookie.com/embed/'+esc(vid)+
          '" title="Video prewedding '+esc(brideShort)+' dan '+esc(groomShort)+
          '" loading="lazy" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>';
      }else{
        html+='<div class="inv-video"><span class="play" aria-hidden="true">▶</span></div>'+
          '<div class="inv-actions"><a class="inv-btn solid" href="'+esc(safeUrl(c.videoUrl))+'" target="_blank" rel="noopener">Buka video</a></div>';
      }
      html+='</div>';
    }
    if(hasFeature(draft,"live")&&safeUrl(c.liveUrl)){
      html+='<div class="inv-sec"><h4>'+esc(c.liveTitle||"Siaran langsung acara")+'</h4>'+
        '<p>Keluarga jauh tetap bisa menyaksikan akad dari mana pun berada.</p>'+
        '<div class="inv-actions"><a class="inv-btn solid" href="'+esc(safeUrl(c.liveUrl))+'" target="_blank" rel="noopener">Buka siaran langsung</a></div></div>';
    }
    if(hasFeature(draft,"bubble")&&opts.latestUcapan){
      html+='<div class="inv-sec"><span class="inv-bubble">“'+esc(opts.latestUcapan)+'”</span></div>';
    }
    if(opts.forGuest&&hasFeature(draft,"autoScroll")){
      html+='<div class="inv-actions"><button class="inv-btn" type="button" data-inv-action="gulir" aria-pressed="false">Gulir otomatis</button></div>';
    }
    return html;
  }
  function closingHTML(draft){
    var c=draft.content;
    var names=displayShort(draft,"bride")+" & "+displayShort(draft,"groom");
    return '<div class="ud-closing"><div class="ud-closing-orn" aria-hidden="true">'+ornamentSVG(ornamentOf(draft))+'</div>'+
      (c.closingTitle.trim()?'<p><b>'+esc(c.closingTitle.trim())+'</b></p>':'')+
      (c.closing.trim()?'<p>'+esc(c.closing.trim())+'</p>':'')+
      '<p><b>'+esc(names)+'</b></p></div>';
  }
  function tickCountdowns(){
    document.querySelectorAll("[data-countdown]").forEach(function(el){
      var target=new Date(el.getAttribute("data-countdown"));
      var diff=Math.max(0,target-new Date());
      var vals={d:Math.floor(diff/864e5),h:Math.floor(diff/36e5)%24,m:Math.floor(diff/6e4)%60,s:Math.floor(diff/1e3)%60};
      Object.keys(vals).forEach(function(k){
        var node=el.querySelector('[data-cd="'+k+'"]');
        if(node) node.textContent=vals[k];
      });
    });
  }
  window.setInterval(tickCountdowns,1000);
  var lastExpiredSignature=null;
  var activeTickHandlers=[];
  function invByKindId(kind,id){
    if(kind==="account") return state.accounts[id]||null;
    return state.orders.filter(function(o){ return o.id===id; })[0]||null;
  }
  function tickActivePeriods(){
    document.querySelectorAll("[data-active-kind][data-active-id][data-active-field]").forEach(function(el){
      var inv=invByKindId(el.getAttribute("data-active-kind"),el.getAttribute("data-active-id"));
      if(!inv) return;
      var info=activeInfo(inv);
      var field=el.getAttribute("data-active-field");
      var text=field==="summary"?info.summary:
        field==="detail"?info.detail:
        field==="remaining"?info.remainingText:
        field==="start"?info.startText:
        field==="end"?info.endText:info.headline;
      if(el.textContent!==text) el.textContent=text;
    });
    var signature=Object.keys(state.accounts).map(function(id){
      return id+":"+(isActiveExpired(state.accounts[id])?"habis":"jalan");
    }).join("|")+"#"+state.orders.map(function(o){
      return o.id+":"+(isActiveExpired(o)?"habis":"jalan");
    }).join("|");
    var signatureChanged=lastExpiredSignature!==null&&signature!==lastExpiredSignature;
    lastExpiredSignature=signature;
    activeTickHandlers.forEach(function(handler){
      try{ handler({signatureChanged:signatureChanged}); }catch(e){}
    });
    if(signatureChanged) notifyChanged();
  }
  window.setInterval(tickActivePeriods,1000);

  function copyText(text){
    if(navigator.clipboard&&navigator.clipboard.writeText){
      return navigator.clipboard.writeText(text).then(function(){return true;},function(){return fallbackCopy(text);});
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text){
    var ta=document.createElement("textarea");
    ta.value=text; ta.setAttribute("readonly","");
    ta.style.position="fixed"; ta.style.opacity="0";
    document.body.appendChild(ta); ta.select();
    var ok=false;
    try{ ok=document.execCommand("copy"); }catch(e){ ok=false; }
    ta.remove();
    return ok;
  }
  function downloadFile(name,content,type){
    var blob=new Blob([content],{type:type||"text/plain;charset=utf-8"});
    var a=document.createElement("a");
    a.href=URL.createObjectURL(blob); a.download=name;
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(function(){ URL.revokeObjectURL(a.href); },2000);
  }
  function csvCell(v){
    var t=String(v==null?"":v);
    return '"'+t.replace(/"/g,'""')+'"';
  }
  function toCSV(rows){
    return "\ufeff"+rows.map(function(r){ return r.map(csvCell).join(";"); }).join("\r\n");
  }
  function downloadICS(draft){
    var c=draft.content;
    function stamp(date,time){
      return String(date||"").replace(/-/g,"")+"T"+String(time||"08:00").replace(":","")+"00";
    }
    var names=shortName(c.bride,"Mempelai wanita")+" & "+shortName(c.groom,"Mempelai pria");
    var ics=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//TepianKasih//Undangan//ID",
      "BEGIN:VEVENT","UID:"+uid("acara")+"@tepiankasih",
      "DTSTAMP:"+stamp(c.akadDate,c.akadTime),
      "DTSTART:"+stamp(c.akadDate,c.akadTime),
      "DTEND:"+stamp(c.resepsiDate||c.akadDate,c.resepsiEnd||"13:00"),
      "SUMMARY:Pernikahan "+names,
      "LOCATION:"+[c.resepsiVenue||c.akadVenue,c.resepsiCity||c.akadCity].filter(Boolean).join(", "),
      "DESCRIPTION:Akad "+formatTime(c.akadTime)+", resepsi "+formatTime(c.resepsiTime)+".",
      "END:VEVENT","END:VCALENDAR"].join("\r\n");
    downloadFile("undangan-"+slugify(names)+".ics",ics,"text/calendar;charset=utf-8");
  }

  /* ---------- bantuan bersama dashboard dan admin ---------- */
  function addGuestLinks(draft,names){
    if(draft&&isActiveExpired(draft))
      return {added:[],skipped:(names||[]).filter(function(x){return String(x||"").trim();})
        .map(function(x){ return String(x).trim()+" (masa aktif sudah habis, link tidak dibuat)"; })};
    if(!draft||draft.payment!=="dibayar")
      return {added:[],skipped:(names||[]).filter(function(x){return String(x||"").trim();})
        .map(function(x){ return String(x).trim()+" (link belum dibuat, pembayaran belum lunas)"; })};
    if(normalizePackageName(draft.package,"Perunggu")!=="Perak")
      return {added:[],skipped:(names||[]).filter(function(x){return String(x||"").trim();})
        .map(function(x){ return String(x).trim()+" (Link Khusus nama tamu hanya untuk paket Perak)"; })};
    var limits=PACKAGES[draft.package];
    var added=[],skipped=[];
    var existing={};
    draft.links.forEach(function(l){ existing[l.name.toLowerCase()]=true; });
    names.forEach(function(raw){
      var name=String(raw||"").trim().replace(/\s+/g," ").slice(0,120);
      if(!name) return;
      if(existing[name.toLowerCase()]){ skipped.push(name+" (sudah ada)"); return; }
      if(draft.links.length>=limits.guestLimit){ skipped.push(name+" (batas paket penuh)"); return; }
      var base=slugify(name),slug=base,counter=2;
      while(draft.links.some(function(l){ return l.slug===slug; })){ slug=base+"-"+counter; counter++; }
      draft.links.unshift({id:uid("link"),name:name,slug:slug,createdAt:new Date().toISOString(),opens:0,lastOpenedAt:""});
      existing[name.toLowerCase()]=true;
      added.push(name);
    });
    return {added:added,skipped:skipped};
  }
  function helpKindLabel(kind){ return kind==="terima-jadi"?"Minta dibantu sampai jadi":"Tanya cara pakai"; }
  function guestRows(account,draft){
    var active=activeInfo(draft);
    var rows=[["Nama tamu","Link khusus","Dibuka tamu (kali)","Terakhir dibuka","Teks WhatsApp siap kirim",
      "Masa aktif","Mulai aktif","Berakhir","Sisa masa aktif"]];
    var habis=isActiveExpired(draft);
    draft.links.forEach(function(link){
      var terkunci=!linkAllowed(draft,link);
      var boleh=draft.payment==="dibayar"&&!habis&&draft.published&&!terkunci&&
        normalizePackageName(draft.package,"Perunggu")==="Perak";
      var url=boleh?guestUrl(account.slug,draft,link):"";
      rows.push([link.name,
        draft.payment!=="dibayar"?"Belum dibuat: pembayaran belum lunas":
        habis?"Tertutup: masa aktif sudah habis":
        !draft.published?"Tertutup: undangan sedang disembunyikan":
        normalizePackageName(draft.package,"Perunggu")!=="Perak"?"Terkunci: Link Khusus nama tamu hanya untuk paket Perak":
        terkunci?"Terkunci: di atas batas tamu paket "+draft.package:url,
        link.opens,link.lastOpenedAt?formatDate(link.lastOpenedAt.slice(0,10),false):"",
        boleh?waText(draft,link,url):"",active.summary,active.startText,active.endText,active.remainingText]);
    });
    return rows;
  }
  function rsvpRows(namaUndangan,draft){
    var labels={ya:"Hadir",ragu:"Masih ragu",tidak:"Tidak hadir"};
    return draft.rsvp.map(function(r){
      return [namaUndangan,r.name,labels[r.status]||r.status,r.partySize||1,r.createdAt?formatDateTime(r.createdAt):"",r.message,r.hidden?"Disembunyikan":"Tampil"];
    });
  }

  /* ---------- data dari database ----------
     Baris undangan, tamu, kabar, bantuan, pembayaran, dan tindakan
     tamu dari database diubah jadi bentuk draft yang sama dengan
     yang dipakai dashboard, admin, dan undangan tamu. Database yang
     jadi sumber kebenaran; salinan di perangkat ini hanya cadangan
     tampilan supaya halaman tetap cepat dibuka. */
  function draftDariBaris(row,extra){
    extra=extra||{};
    var tpl=templateById(row&&row.template_id);
    var akunPalsu={defaultDraft:blankDraft()};
    var pembayaran=Array.isArray(extra.pembayaran)?extra.pembayaran:[];
    var lunas=pembayaran.filter(function(x){ return x.status==="lunas"; });
    var terakhir=pembayaran.slice().sort(function(a,b){
      return String(b.created_at||"").localeCompare(String(a.created_at||""));
    })[0];
    var wishlist={},hadiah=[];
    (extra.tindakan||[]).forEach(function(t){
      if(t.kind==="kado"&&t.item) wishlist[String(t.item).slice(0,120)]=cleanStr(t.nama,120);
      if(t.kind==="hadiah"&&t.nama) hadiah.push({name:cleanStr(t.nama,120),at:String(t.created_at||"")});
    });
    var kabar=(extra.kabar||[]).slice().sort(function(a,b){
      return String(b.created_at||"").localeCompare(String(a.created_at||""));
    });
    /* satu nama satu kabar terbaru, kiriman ulang tidak dobel */
    var terlihat={},rsvp=[];
    kabar.forEach(function(k){
      var kunci=String(k.nama||"").trim().toLowerCase();
      if(!kunci||terlihat[kunci]) return;
      terlihat[kunci]=true;
      rsvp.push({id:String(k.id),name:String(k.nama).slice(0,120),
        status:["ya","ragu","tidak"].indexOf(k.status)>=0?k.status:"ragu",
        message:cleanStr(k.pesan,600),hidden:!!k.hidden,
        partySize:Math.min(20,Math.max(1,parseInt(k.party_size,10)||1)),
        createdAt:String(k.created_at||"")});
    });
    var d=normalizeDraft(akunPalsu,{
      templateId:tpl.id,package:row.paket,content:row.content||{},
      colors:row.colors||{},gallery:Array.isArray(row.gallery)?row.gallery:[],
      payment:row.payment,published:!!row.published,
      activeStartedAt:row.active_started_at||"",activeEndsAt:row.active_ends_at||"",
      activePackageMonths:packageActiveMonths(row.paket),
      activePendingUpgrade:row.payment!=="dibayar"&&!!row.active_started_at,
      mitraId:row.mitra_id||"",opens:parseInt(row.opens,10)||0,
      links:(extra.tamu||[]).map(function(t){
        return {id:String(t.id),name:t.nama,slug:t.slug,
          createdAt:String(t.created_at||""),opens:parseInt(t.opens,10)||0,
          lastOpenedAt:String(t.last_opened_at||"")};
      }),
      rsvp:rsvp,wishlistChosen:wishlist,giftConfirmations:hadiah,
      helpMessages:(extra.bantuan||[]).map(function(h){
        return {id:String(h.id),kind:h.kind,message:h.message,
          createdAt:String(h.created_at||""),reply:h.reply||"",
          repliedAt:String(h.replied_at||"")};
      }),
      paymentMethod:(terakhir&&terakhir.metode)||"Transfer bank",
      paidAmount:lunas.reduce(function(sum,x){ return sum+(parseInt(x.jumlah,10)||0); },0),
      paidPackage:lunas.length?lunas[lunas.length-1].paket:"",
      onboarded:true,templateChosen:true
    });
    d.serverId=row.id||"";
    d.serverSlug=row.slug||"";
    d.serverUpdatedAt=String(row.updated_at||"");
    return d;
  }
  /* Pasang akun + draft dari database tanpa mengubah sesi masuk.
     Isian khusus perangkat ini (sudah melengkapi data, pilihan
     template, teks bagikan) dipertahankan. */
  function pasangAkunServer(info,draftServer){
    if(!info||!info.id) return null;
    var id=String(info.id);
    var lama=state.accounts[id];
    if(!ACCOUNTS[id]) buatAkun(id,info);
    else{
      if(info.name) ACCOUNTS[id].name=String(info.name).slice(0,120);
      if(info.email) ACCOUNTS[id].email=String(info.email).slice(0,160);
      ACCOUNTS[id].initial=(ACCOUNTS[id].name.trim().charAt(0)||"T").toUpperCase();
    }
    if(info.slug) ACCOUNTS[id].slug=String(info.slug);
    if(info.createdAt) ACCOUNTS[id].createdAt=String(info.createdAt);
    if(draftServer){
      if(lama){
        draftServer.onboarded=!!(lama.onboarded||draftServer.onboarded);
        draftServer.templateChosen=!!(lama.templateChosen||draftServer.templateChosen);
        draftServer.registrantRole=lama.registrantRole||draftServer.registrantRole||"";
        draftServer.shareTextTemplate=lama.shareTextTemplate||"";
        if(!draftServer.mitraId&&lama.mitraId) draftServer.mitraId=lama.mitraId;
      }
      state.accounts[id]=draftServer;
    }else if(!state.accounts[id]){
      state.accounts[id]=clone(ACCOUNTS[id].defaultDraft);
    }
    state.profiles[id]={name:ACCOUNTS[id].name,email:ACCOUNTS[id].email,slug:ACCOUNTS[id].slug};
    saveState();
    return ACCOUNTS[id];
  }
  /* Pesanan form dari database menggantikan antrean lokal yang sama,
     supaya admin melihat pesanan asli dari perangkat mana pun. */
  function pasangPesananServer(rows){
    var dariServer=(rows||[]).map(function(r){
      var tpl=templateById(r.template_id);
      var order=normalizeOrder({id:String(r.id),source:"form",
        pemesan:r.pemesan,kontak:r.kontak,pria:r.pria,wanita:r.wanita,
        package:r.paket,templateId:tpl.id,tanggal:r.tanggal||"",kota:r.kota,
        catatan:r.catatan,mitraId:r.mitra_id||"",payment:"belum",
        published:false,createdAt:String(r.created_at||"")});
      if(order){ order.serverStatus=r.status||"baru"; order.server=true; }
      return order;
    }).filter(Boolean);
    var kunci=function(o){
      return [o.pemesan,o.kontak,o.pria,o.wanita,o.templateId,o.tanggal].join("|").toLowerCase();
    };
    var kunciServer={};
    dariServer.forEach(function(o){ kunciServer[kunci(o)]=true; });
    var lokal=state.orders.filter(function(o){
      return !o.server&&!(o.source==="form"&&kunciServer[kunci(o)]);
    });
    state.orders=dariServer.concat(lokal);
    saveState();
    return dariServer.length;
  }

  /* ---------- jembatan antarhalaman: satu data yang sama ---------- */
  var dashboardRenderer=null;
  var guestOpener=null;
  function renderDashboard(){
    if(dashboardRenderer){
      try{ dashboardRenderer(); }catch(e){}
    }
  }
  function openGuestInvitation(context,opener){
    if(!guestOpener||!context||!context.draft) return false;
    try{
      guestOpener(context,opener||null);
      return true;
    }catch(e){
      /* pemanggil memakai jalan cadangan membuka link undangannya */
      return false;
    }
  }
  window.TepianKasih={
    storageKey:STORAGE_KEY,accounts:ACCOUNTS,templates:TEMPLATES,packages:PACKAGES,
    presets:PRESETS,music:MUSIC,featureRank:FEATURE_RANK,months:MONTHS,
    statusLabel:STATUS_LABEL,paymentLabel:PAYMENT_LABEL,
    getState:function(){ return state; },
    get saveFailed(){ return saveFailed; },
    saveState:saveState,currentAccount:currentAccount,currentDraft:currentDraft,
    daftarkanAkun:daftarkanAkun,keluarAkun:keluarAkun,blankDraft:blankDraft,
    draftDariBaris:draftDariBaris,pasangAkunServer:pasangAkunServer,
    pasangPesananServer:pasangPesananServer,
    clone:clone,esc:esc,slugify:slugify,validHex:validHex,normalizeHex:normalizeHex,
    contrastColor:contrastColor,applyColors:applyColors,ornamentSVG:ornamentSVG,
    formatDate:formatDate,formatTime:formatTime,formatDateTime:formatDateTime,
    shortName:shortName,templateById:templateById,templateByName:templateByName,
    templateForPackage:templateForPackage,effectiveTemplate:effectiveTemplate,
    normalizePackageName:normalizePackageName,packageRank:packageRank,packageForRank:packageForRank,
    rupiah:rupiah,limitText:limitText,activeInfo:activeInfo,isActiveExpired:isActiveExpired,
    paidAmountOf:paidAmountOf,waitingAmountOf:waitingAmountOf,bumpRev:bumpRev,tanpaPisahPanjang:tanpaPisahPanjang,
    validDateTime:validDateTime,addMonths:addMonths,tickCountdowns:tickCountdowns,
    statusKey:statusKey,safeUrl:safeUrl,safeImageSrc:safeImageSrc,uid:uid,
    normalizeWhatsapp:normalizeWhatsapp,setText:setText,notifyChanged:notifyChanged,
    orderDraftLike:orderDraftLike,decodePayload:decodePayload,accountBySlug:accountBySlug,
    guestUrl:guestUrl,waText:waText,hasFeature:hasFeature,canPlainLink:canPlainLink,canNamedLink:canNamedLink,exampleDraft:exampleDraft,displayShort:displayShort,
    fullNames:fullNames,locationSummary:locationSummary,latestUcapan:latestUcapan,
    fontFamilyOf:fontFamilyOf,ornamentOf:ornamentOf,invitationHTML:invitationHTML,
    closingHTML:closingHTML,copyText:copyText,downloadFile:downloadFile,toCSV:toCSV,
    downloadICS:downloadICS,linkAllowed:linkAllowed,
    addGuestLinks:addGuestLinks,guestRows:guestRows,rsvpRows:rsvpRows,helpKindLabel:helpKindLabel,
    registerDashboardRenderer:function(fn){ dashboardRenderer=fn; },
    registerGuestOpener:function(fn){ guestOpener=fn; },
    renderDashboard:renderDashboard,openGuestInvitation:openGuestInvitation,
    onActiveTick:function(fn){ if(typeof fn==="function") activeTickHandlers.push(fn); },
    save:function(){ saveState(); if(currentAccount()) renderDashboard(); },
    setPayment:function(kind,id,payment){
      var inv=kind==="account"?state.accounts[id]:state.orders.filter(function(o){return o.id===id;})[0];
      if(!inv) return false;
      inv.payment=payment;
      bumpRev(inv);
      if(payment==="dibayar"){
        startActivePeriod(inv,new Date());
        inv.published=true;
        inv.selesai=false;
        inv.paidAmount=PACKAGES[normalizePackageName(inv.package,"Perunggu")].price;
        inv.paidPackage=normalizePackageName(inv.package,"Perunggu");
      }else{
        inv.published=false;
        inv.activeStartedAt=""; inv.activeEndsAt="";
        inv.activePackageMonths=0; inv.activePendingUpgrade=false;
        inv.paidAmount=0; inv.paidPackage="";
      }
      saveState();
      if(currentAccount()) renderDashboard();
      return true;
    },
    setPublished:function(kind,id,published){
      var inv=kind==="account"?state.accounts[id]:state.orders.filter(function(o){return o.id===id;})[0];
      if(!inv||inv.payment!=="dibayar"||isActiveExpired(inv)) return false;
      inv.published=!!published;
      bumpRev(inv);
      saveState();
      if(currentAccount()) renderDashboard();
      return true;
    },
    extendActive:function(kind,id){
      var inv=kind==="account"?state.accounts[id]:state.orders.filter(function(o){return o.id===id;})[0];
      if(!inv||!extendActivePeriod(inv,new Date())) return false;
      bumpRev(inv);
      saveState();
      if(currentAccount()) renderDashboard();
      return true;
    },
    openPreview:function(kind,id,opener){
      if(kind==="account"){
        var account=ACCOUNTS[id],draft=state.accounts[id];
        if(!account||!draft) return false;
        return openGuestInvitation({kind:"account",id:id,draft:draft,localDraft:draft,preview:true,
          guestName:draft.links.length?draft.links[0].name:"Bapak/Ibu/Saudara/i",
          linkSlug:draft.links.length?draft.links[0].slug:"",countOpen:false},opener||null);
      }
      var order=state.orders.filter(function(o){return o.id===id;})[0];
      if(!order) return false;
      return openGuestInvitation({kind:"order",id:id,draft:orderDraftLike(order),localDraft:order,preview:true,
        guestName:order.links.length?order.links[0].name:"Bapak/Ibu/Saudara/i",
        linkSlug:order.links.length?order.links[0].slug:"",countOpen:false},opener||null);
    },
    openOrderGuest:function(order,link,opener){
      return openGuestInvitation({kind:"order",id:order.id,draft:orderDraftLike(order),localDraft:order,
        guestName:link.name,linkSlug:link.slug,countOpen:true},opener||null);
    },
    /* alamat undangan untuk tombol preview admin: jalan cadangan kalau
       tampilan undangan di halaman yang sama gagal dibuka */
    previewUrl:function(kind,id){
      var invCek=kind==="account"?state.accounts[id]:state.orders.filter(function(o){return o.id===id;})[0];
      if(!invCek||invCek.payment!=="dibayar") return "";
      if(kind==="account"){
        var account=ACCOUNTS[id],draft=state.accounts[id];
        if(!account||!draft) return "";
        return guestUrl(account.slug,draft,
          draft.links.length?draft.links[0]:{name:"Bapak/Ibu/Saudara/i",slug:"tamu"});
      }
      var order=state.orders.filter(function(o){return o.id===id;})[0];
      if(!order) return "";
      return guestUrl("",orderDraftLike(order),
        order.links.length?order.links[0]:{name:"Bapak/Ibu/Saudara/i",slug:"tamu"});
    },
    getAdminWhatsapp:function(){
      return (window.TepianKasihLayanan&&window.TepianKasihLayanan.whatsappAdmin)||"6281528469182";
    },
    resetAll:function(){
      try{
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(OLD_DASHBOARD_KEY);
        localStorage.removeItem(OLD_ADMIN_KEY);
        localStorage.removeItem(PENDING_FORM_KEY);
      }catch(e){}
      Object.keys(ACCOUNTS).forEach(function(id){ delete ACCOUNTS[id]; });
      state=defaultState();
      saveState();
      document.dispatchEvent(new CustomEvent("tepiankasih:state-diganti"));
      notifyChanged();
    }
  };

  document.addEventListener("tepiankasih:pesanan-form",function(){
    if(mergePendingFormOrders(state)){ saveState(); }
  });
  window.addEventListener("storage",function(event){
    if(event.key===STORAGE_KEY){
      state=loadState();
      document.dispatchEvent(new CustomEvent("tepiankasih:state-diganti"));
      notifyChanged();
    }
  });
})();
