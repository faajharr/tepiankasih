
(function(){
  "use strict";

  /* ============================================================
     TepianKasih, satu data bersama untuk form pesanan, dashboard
     user, Link Khusus, undangan tamu, dan panel admin contoh.
     Semua masih contoh lokal di browser ini: login Google dan
     pembayaran belum tersambung layanan asli.
     ============================================================ */
  var STORAGE_KEY = "tepiankasih-satu-data-v2";
  var OLD_DASHBOARD_KEY = "tepiankasih-dashboard-user-contoh-v1";
  var OLD_ADMIN_KEY = "tepiankasih-admin-contoh-v1";
  var PENDING_FORM_KEY = "tepiankasih-pesanan-form-v1";

  var PACKAGES = {
    Perunggu:{price:79000,priceText:"Rp79.000",rank:1,guestLimit:150,photoLimit:12,activeMonths:3,
      desc:"Masa aktif 3 bulan. Hingga 150 tamu, 12 foto, musik, kisah cinta, amplop digital."},
    Perak:{price:129000,priceText:"Rp129.000",rank:2,guestLimit:600,photoLimit:30,activeMonths:6,
      desc:"Masa aktif 6 bulan. Hingga 600 tamu, 30 foto, video, wishlist, konfirmasi hadiah."},
    Emas:{price:210000,priceText:"Rp210.000",rank:3,guestLimit:Infinity,photoLimit:80,activeMonths:12,
      desc:"Masa aktif 12 bulan. Tamu tanpa batas, 80 foto, siaran langsung, mode tanpa foto."}
  };
  /* nama paket lama hanya dipakai untuk memigrasikan data tersimpan */
  var PACKAGE_ALIASES = {Basic:"Perunggu",Premium:"Perak",Eksklusif:"Emas"};
  function normalizePackageName(value,fallback){
    var name=String(value||"").split(/[:\u2014(]/)[0].trim();
    if(PACKAGES[name]) return name;
    if(PACKAGE_ALIASES[name]) return PACKAGE_ALIASES[name];
    return PACKAGES[fallback]?fallback:"Perunggu";
  }
  var FEATURE_RANK = {wishlist:2,video:2,giftConfirm:2,bubble:2,autoScroll:2,rsvpRecap:2,bulkGuest:2,
    live:3,noPhoto:3,wide:3,noWatermark:3,priority:3};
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
  function effectiveTemplate(templateId,packageName){
    var tpl=templateById(templateId),pkg=normalizePackageName(packageName,"Perunggu");
    return packageRank(tpl.package)>packageRank(pkg)
      ? templateForPackage(pkg,tpl.tanpaWajah) : tpl;
  }
  function enforceTemplatePackage(inv){
    if(!inv) return null;
    inv.package=normalizePackageName(inv.package,"Perunggu");
    var tpl=effectiveTemplate(inv.templateId,inv.package);
    inv.templateId=tpl.id;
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
  var STATUS_LABEL = {draft:"Masih disusun",menunggu:"Menunggu pembayaran",dibayar:"Sudah dibayar contoh",
    aktif:"Aktif, sudah terbit",sembunyi:"Sudah dibayar, disembunyikan",selesai:"Selesai",
    habis:"Masa aktif habis"};
  var PAYMENT_LABEL = {belum:"Belum dibayar (contoh)",menunggu:"Menunggu pembayaran contoh",dibayar:"Sudah dibayar contoh"};

  function baseContent(over){
    var c = {
      bride:"",groom:"",brideParents:"",groomParents:"",
      verse:"Semoga Allah memberkahi kalian berdua, memberkahi atas kalian, dan mengumpulkan kalian dalam kebaikan.",
      opening:"Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada pernikahan kami.",
      closing:"Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Terima kasih atas perhatian dan doa yang tulus.",
      akadDate:"",akadTime:"08:00",akadVenue:"",akadCity:"",
      resepsiDate:"",resepsiTime:"11:00",resepsiEnd:"13:00",resepsiVenue:"",resepsiCity:"",
      mapUrl:"",music:"melayu",musicTitle:"",photo:"ornamen",
      story1Title:"Pertama bertemu",story1Text:"Di tepian sungai, sore yang biasa saja, ternyata tidak biasa.",
      story2Title:"Lamaran",story2Text:"Dengan restu kedua keluarga, niat baik itu disampaikan.",
      story3Title:"Menuju hari H",story3Text:"Dan kini, kami mengundang Bapak/Ibu/Saudara/i menjadi saksi.",
      bankName:"",bankNumber:"",bankHolder:"",showQris:"ya",
      wishlistText:"Set peralatan dapur\nSeprai & bed cover\nVoucher menginap semalam",
      videoUrl:"",liveUrl:"",noPhoto:"tidak",
      coverLabel:"Undangan pernikahan",guestGreeting:"Kepada Yth. Bapak/Ibu/Saudara/i",
      openButtonText:"Buka Undangan",brideShort:"",groomShort:"",bridePhoto:"",groomPhoto:"",
      salam:"Assalamu’alaikum warahmatullahi wabarakatuh",verseSource:"",
      countdownTitle:"Menghitung hari",galleryTitle:"Galeri kami",storyTitle:"Kisah cinta kami",
      giftTitle:"Amplop digital",giftNote:"Untuk tamu yang berhalangan hadir namun tetap ingin berbagi.",
      wishlistTitle:"Wishlist kado",videoTitle:"Video prewedding",liveTitle:"Siaran langsung acara",
      rsvpTitle:"Konfirmasi kehadiran",rsvpNote:"",closingTitle:"",
      showCountdown:"ya",showGallery:"ya",showStory:"ya",showGift:"ya",showRsvp:"ya",
      fontStyle:"klasik",ornamentStyle:"template",
      ewalletName:"",ewalletNumber:"",ewalletHolder:"",qrisImage:"",musicUrl:"",eventNote:""
    };
    if(over) Object.keys(over).forEach(function(k){ c[k]=over[k]; });
    return c;
  }
  var ACCOUNTS = {
    aisyah:{id:"aisyah",slug:"aisyah-rizky",name:"Aisyah Putri",email:"aisyah@contoh.id",initial:"A",
      defaultDraft:{templateId:"anyaman-songket",package:"Perak",
        content:baseContent({bride:"Aisyah Putri",groom:"Rizky Pratama",
          brideParents:"Putri dari Bapak H. Abdullah & Ibu Hj. Fatimah",
          groomParents:"Putra dari Bapak H. Muhammad & Ibu Hj. Aminah",
          akadDate:"2027-02-14",akadTime:"08:00",akadVenue:"Masjid Jami Sambas",akadCity:"Sambas",
          resepsiDate:"2027-02-14",resepsiTime:"11:00",resepsiEnd:"13:00",
          resepsiVenue:"Gedung Serbaguna Tepian Kapuas",resepsiCity:"Sambas",
          bankName:"BCA (contoh)",bankNumber:"1234567890",bankHolder:"Aisyah Putri (contoh)"}),
        colors:{primary:"#173d31",accent:"#c9a95c",background:"#fbf7ec"},
        links:[{id:"link-aisyah-1",name:"Bapak Ahmad & Keluarga",slug:"bapak-ahmad-keluarga",createdAt:"2026-12-19T10:00:00+07:00",opens:0,lastOpenedAt:""}],
        rsvp:[
          {id:"rsvp-a1",name:"Bapak Ahmad & Keluarga",status:"ya",message:"Barakallah, lancar sampai hari H.",hidden:false},
          {id:"rsvp-a2",name:"Kak Rina",status:"ya",message:"Selamat ya, akhirnya sampai juga di hari bahagia.",hidden:false},
          {id:"rsvp-a3",name:"Bang Dodi",status:"ragu",message:"InsyaAllah diusahakan hadir, nanti kukabari lagi.",hidden:false},
          {id:"rsvp-a4",name:"Ibu Sari",status:"ya",message:"Semoga sakinah, mawaddah, warahmah.",hidden:false},
          {id:"rsvp-a5",name:"Raka",status:"tidak",message:"Mohon maaf belum bisa hadir, doa terbaik untuk kalian.",hidden:false}
        ],
        gallery:[],wishlistChosen:{},giftConfirmations:[],
        helpMessages:[{id:"help-a1",kind:"tanya",
          message:"Kak, cara membuat link khusus untuk banyak tamu sekaligus bagaimana ya?",
          createdAt:"2026-12-19T13:00:00+07:00",reply:"",repliedAt:""}],
        paymentMethod:"Transfer bank",payment:"belum",published:false,opens:0,
        activeStartedAt:"",activeEndsAt:"",activePackageMonths:0,activePendingUpgrade:false},
      seedOrders:[]},
    fajar:{id:"fajar",slug:"fajar-nesa",name:"Fajar Maulana",email:"fajar@contoh.id",initial:"F",
      defaultDraft:{templateId:"nuansa-melayu",package:"Emas",
        content:baseContent({bride:"Nesa",groom:"Fajar Maulana",
          opening:"Dengan penuh syukur, kami mengundang Bapak/Ibu/Saudara/i untuk menyaksikan dan mendoakan langkah baru kami.",
          closing:"Kehadiran dan doa Bapak/Ibu/Saudara/i akan menjadi hadiah terindah bagi kami. Terima kasih sudah berkenan meluangkan waktu.",
          akadDate:"2027-03-20",akadTime:"09:00",akadVenue:"Gedung Serbaguna Tepian Kapuas",akadCity:"Pontianak",
          resepsiDate:"2027-03-20",resepsiTime:"11:00",resepsiEnd:"13:00",
          resepsiVenue:"Gedung Serbaguna Tepian Kapuas",resepsiCity:"Pontianak",
          music:"piano",photo:"senja"}),
        colors:{primary:"#0b2e25",accent:"#c9a95c",background:"#fbf7ec"},
        links:[{id:"link-fajar-1",name:"Keluarga Besar Sambas",slug:"keluarga-besar-sambas",createdAt:"2026-12-19T11:00:00+07:00",opens:0,lastOpenedAt:""}],
        rsvp:[
          {id:"rsvp-f1",name:"Kak Dina",status:"ya",message:"Siap hadir, ditunggu hari bahagianya.",hidden:false},
          {id:"rsvp-f2",name:"Bang Ilham",status:"ragu",message:"Masih menyesuaikan jadwal kerja.",hidden:false}
        ],
        gallery:[],wishlistChosen:{},giftConfirmations:[],helpMessages:[],
        paymentMethod:"QRIS",payment:"belum",published:false,opens:0,
        activeStartedAt:"",activeEndsAt:"",activePackageMonths:0,activePendingUpgrade:false}}
  };
  function seedOrders(){
    /* data lama yang sudah selesai: tanggalnya tetap, tidak mulai ulang saat halaman dibuka */
    return [{id:"order-dewi",source:"manual",pemesan:"Dewi",pria:"Andi",wanita:"Dewi",
      package:"Perunggu",templateId:"klasik-putih-emas",tanggal:"2026-12-27",kota:"Singkawang",catatan:"",
      payment:"dibayar",published:true,selesai:true,links:[],rsvp:[],opens:0,wishlistChosen:{},giftConfirmations:[],
      activeStartedAt:"2026-12-01T09:00:00+07:00",activeEndsAt:"2027-03-01T09:00:00+07:00",
      activePackageMonths:PACKAGES.Perunggu.activeMonths,activePendingUpgrade:false,
      createdAt:"2026-11-28T10:00:00+07:00"}];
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
      info.detail="Masa aktif berakhir pada "+info.endText+". Undangan untuk tamu sudah ditutup. Admin bisa memperpanjang masa aktif contoh dari panel admin.";
    }else if(paid&&start&&end){
      info.state="berjalan";
      info.remainingMs=Math.max(0,end.getTime()-now.getTime());
      info.remainingText=remainingText(info.remainingMs);
      info.headline="Hitung mundur masa aktif sedang berjalan";
      info.summary=months+" bulan · "+info.remainingText.toLowerCase();
      info.detail="Masa aktif "+months+" bulan dimulai "+info.startText+" dan berakhir "+info.endText+". "+info.remainingText+".";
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
         atau tanggal contoh tetap. Tidak pernah mulai ulang saat halaman dibuka. */
      start=validDateTime(saved&&saved.createdAt)||new Date("2026-12-01T09:00:00+07:00");
      end=addMonths(start,months);
      savedMonths=months;
    }
    if(start&&!end) end=addMonths(start,[3,6,12].indexOf(savedMonths)>=0?savedMonths:months);
    if(start&&end&&end.getTime()<=start.getTime())
      end=addMonths(start,[3,6,12].indexOf(savedMonths)>=0?savedMonths:months);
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
  function cleanStr(v,max){ return typeof v==="string"?v.slice(0,max||600):""; }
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
      if(typeof saved[k]==="string") c[k]=saved[k].slice(0,1200);
    });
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
          message:cleanStr(r.message,600),hidden:!!r.hidden};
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
    normalizeActivePeriod(d,saved);
    return d;
  }
  function normalizeOrder(saved){
    if(!saved||typeof saved!=="object") return null;
    var tpl=templateById(saved.templateId);
    if(saved.template&&typeof saved.template==="string"){
      var byName=templateByName(saved.template.split(/\s*[:\u2014(]/)[0].trim());
      if(byName) tpl=byName;
    }
    var pkg=normalizePackageName(saved.package,normalizePackageName(saved.paket,"Perunggu"));
    tpl=effectiveTemplate(tpl.id,pkg);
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
      pemesan:cleanStr(saved.pemesan,120),pria:cleanStr(saved.pria,120),wanita:cleanStr(saved.wanita,120),
      package:pkg,templateId:tpl.id,tanggal:cleanStr(saved.tanggal,20),kota:cleanStr(saved.kota,120),
      catatan:cleanStr(saved.catatan,600),payment:payment,published:published,selesai:selesai,
      links:normalizeLinks(saved.links),rsvp:normalizeRsvp(saved.rsvp),
      wishlistChosen:(saved.wishlistChosen&&typeof saved.wishlistChosen==="object"&&!Array.isArray(saved.wishlistChosen))?saved.wishlistChosen:{},
      giftConfirmations:Array.isArray(saved.giftConfirmations)?saved.giftConfirmations.filter(function(g){return g&&g.name;}):[],
      opens:Math.max(0,parseInt(saved.opens,10)||0),
      createdAt:String(saved.createdAt||new Date().toISOString())};
    normalizeActivePeriod(order,saved);
    if(saved.status==="habis"&&!isActiveExpired(order)){
      var habisPada=new Date(Date.now()-60000);
      order.activeStartedAt=addMonths(habisPada,-packageActiveMonths(pkg)).toISOString();
      order.activeEndsAt=habisPada.toISOString();
      order.activePackageMonths=packageActiveMonths(pkg);
    }
    return order;
  }
  function defaultState(){
    var accounts={};
    Object.keys(ACCOUNTS).forEach(function(id){ accounts[id]=clone(ACCOUNTS[id].defaultDraft); });
    return {version:2,session:null,accounts:accounts,orders:seedOrders(),settings:{adminWhatsapp:""}};
  }
  function migrateOld(state){
    var oldDash=null,oldAdmin=null;
    try{ oldDash=JSON.parse(localStorage.getItem(OLD_DASHBOARD_KEY)||"null"); }catch(e){}
    try{ oldAdmin=JSON.parse(localStorage.getItem(OLD_ADMIN_KEY)||"null"); }catch(e){}
    if(oldDash&&typeof oldDash==="object"){
      if(oldDash.session&&ACCOUNTS[oldDash.session]) state.session=oldDash.session;
      if(oldDash.accounts) Object.keys(ACCOUNTS).forEach(function(id){
        if(oldDash.accounts[id]) state.accounts[id]=normalizeDraft(ACCOUNTS[id],oldDash.accounts[id]);
      });
    }
    if(oldAdmin&&typeof oldAdmin==="object"){
      if(Array.isArray(oldAdmin.orders)){
        var kept=[];
        oldAdmin.orders.forEach(function(o){
          var order=normalizeOrder(o);
          if(!order) return;
          /* pesanan manual yang sama dengan akun dashboard tidak didobel */
          var dupe=Object.keys(ACCOUNTS).some(function(id){
            var c=state.accounts[id].content;
            return shortName(c.bride,"").toLowerCase()===shortName(order.wanita,"").toLowerCase()&&
                   shortName(c.groom,"").toLowerCase()===shortName(order.pria,"").toLowerCase();
          });
          if(!dupe) kept.push(order);
        });
        if(kept.length) state.orders=kept;
      }
      if(Array.isArray(oldAdmin.rsvp)){
        var target=state.accounts.aisyah;
        oldAdmin.rsvp.forEach(function(r){
          var item=normalizeRsvp([{name:r.nama,status:r.hadir,message:r.ucapan}])[0];
          if(item&&!target.rsvp.some(function(x){ return x.name===item.name&&x.message===item.message; }))
            target.rsvp.push(item);
        });
      }
      if(Array.isArray(oldAdmin.wish)){
        oldAdmin.wish.forEach(function(w){
          if(w&&w.terpilih&&w.nama) state.accounts.aisyah.wishlistChosen[String(w.nama).slice(0,120)]=String(w.oleh||"Tamu contoh").slice(0,120);
          if(w&&w.konfirmasi&&w.oleh) state.accounts.aisyah.giftConfirmations.push({name:String(w.oleh).slice(0,120),at:""});
        });
      }
    }
    return state;
  }
  function mergePendingFormOrders(state){
    var pending=[];
    try{ pending=JSON.parse(localStorage.getItem(PENDING_FORM_KEY)||"[]"); }catch(e){}
    if(!Array.isArray(pending)||!pending.length) return false;
    pending.forEach(function(p){
      var tpl=templateByName(p.templateNama)||templateById(null);
      var order=normalizeOrder({id:uid("order"),source:"form",pemesan:p.pemesan,pria:p.pria,wanita:p.wanita,
        package:p.paket,templateId:tpl.id,tanggal:p.tanggal,kota:p.kota,catatan:p.catatan,
        payment:"belum",published:false,createdAt:new Date().toISOString()});
      var dupe=state.orders.some(function(o){
        return o.source==="form"&&o.pemesan===order.pemesan&&o.pria===order.pria&&
               o.wanita===order.wanita&&o.templateId===order.templateId&&o.tanggal===order.tanggal;
      });
      if(order&&!dupe) state.orders.unshift(order);
    });
    try{ localStorage.removeItem(PENDING_FORM_KEY); }catch(e){}
    return true;
  }
  function loadState(){
    var saved=null;
    try{ saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||"null"); }catch(e){}
    var state;
    if(saved&&typeof saved==="object"&&saved.accounts){
      state=defaultState();
      if(saved.session&&ACCOUNTS[saved.session]) state.session=saved.session;
      Object.keys(ACCOUNTS).forEach(function(id){
        state.accounts[id]=normalizeDraft(ACCOUNTS[id],saved.accounts[id]);
      });
      if(Array.isArray(saved.orders))
        state.orders=saved.orders.map(normalizeOrder).filter(Boolean);
      if(saved.settings&&typeof saved.settings.adminWhatsapp==="string")
        state.settings.adminWhatsapp=normalizeWhatsapp(saved.settings.adminWhatsapp);
    }else{
      state=migrateOld(defaultState());
    }
    mergePendingFormOrders(state);
    return state;
  }
  var state=loadState();
  var saveFailed=false;
  function saveState(){
    try{
      localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
      saveFailed=false;
    }catch(e){
      saveFailed=true;
      setText("udDraftStatus","Penyimpanan perangkat ini penuh, perubahan terakhir belum tersimpan. Hapus beberapa foto galeri lalu coba lagi.");
    }
    notifyChanged();
  }
  saveState();

  function currentAccount(){ return state.session?ACCOUNTS[state.session]:null; }
  function currentDraft(){ return state.session?state.accounts[state.session]:null; }
  function invOfDraft(draft){ return draft; }
  function orderContent(order){
    return baseContent({bride:order.wanita,groom:order.pria,
      akadDate:order.tanggal,akadVenue:order.kota?"Lokasi di "+order.kota:"",akadCity:order.kota,
      resepsiDate:order.tanggal,resepsiVenue:order.kota?"Lokasi di "+order.kota:"",resepsiCity:order.kota});
  }
  function orderDraftLike(order){
    var pkg=normalizePackageName(order.package,"Perunggu");
    var tpl=effectiveTemplate(order.templateId,pkg);
    return {templateId:tpl.id,package:pkg,content:orderContent(order),
      colors:clone(tpl.colors),links:order.links,rsvp:order.rsvp,gallery:[],
      wishlistChosen:{},giftConfirmations:[],payment:order.payment,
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
    ewalletHolder:"eh",qrisImage:"qi",musicUrl:"murl",eventNote:"evn"};
  /* Link Khusus ringkas: hanya selisih dari contoh bawaan yang ikut terbawa,
     jadi link tamu untuk undangan contoh sangat pendek, dan editan user
     tetap terbawa tanpa mengulang seluruh isi undangan. */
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
  function encodePayload(draft,guestName,slug,accountSlug){
    var account=accountSlug?accountBySlug(accountSlug):null;
    var base=account?account.defaultDraft:null;
    var baseContentObj=base?base.content:baseContent({});
    var diff={};
    Object.keys(CONTENT_KEYS).forEach(function(k){
      var v=draft.content[k];
      if(typeof v==="string"&&v!==(baseContentObj[k]||"")) diff[CONTENT_KEYS[k]]=v.slice(0,900);
    });
    var pkg=normalizePackageName(draft.package,"Perunggu");
    var tpl=effectiveTemplate(draft.templateId,pkg);
    var baseTplId=base?base.templateId:tpl.id;
    var basePkg=base?normalizePackageName(base.package,"Perunggu"):pkg;
    var baseColors=base?base.colors:tpl.colors;
    var colorsSame=["primary","accent","background"].every(function(k){
      return String(draft.colors[k]).toLowerCase()===String(baseColors[k]).toLowerCase();
    });
    var payCode=draft.payment==="dibayar"?2:draft.payment==="menunggu"?1:0;
    function epoch36(v){ var d=validDateTime(v); return d?Math.floor(d.getTime()/1000).toString(36):""; }
    var payload=[3,guestName,account?account.id.charAt(0):"",
      tpl.id===baseTplId?"":TEMPLATES.indexOf(tpl),
      pkg===basePkg?"":pkg.charAt(1),
      Object.keys(diff).length?diff:"",
      colorsSame?"":[draft.colors.primary,draft.colors.accent,draft.colors.background],
      payCode||"",draft.published?1:"",
      epoch36(draft.activeStartedAt),epoch36(draft.activeEndsAt),
      draft.activePackageMonths||"",draft.activePendingUpgrade?1:"",
      draft.wishlistChosen&&Object.keys(draft.wishlistChosen).length?draft.wishlistChosen:""];
    while(payload.length>2&&(payload[payload.length-1]===""||payload[payload.length-1]===0)) payload.pop();
    return b64urlEncode(JSON.stringify(payload));
  }
  function sharedFromParts(tpl,pkg,content,colors,payment,published,as,ae,am,ap,guestName,wishlistChosen){
    tpl=effectiveTemplate(tpl.id,pkg);
    var shared={templateId:tpl.id,package:pkg,content:content,colors:colors,
      links:[],rsvp:[],gallery:[],wishlistChosen:wishlistChosen||{},giftConfirmations:[],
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
      if(!text||text.length>24000) return null;
      var payload=JSON.parse(b64urlDecode(text));
      if(Array.isArray(payload)&&payload[0]===3){
        var account=payload[2]?accountByCode(payload[2]):null;
        var base=account?account.defaultDraft:null;
        var content=base?clone(base.content):baseContent({});
        var diff=(payload[5]&&typeof payload[5]==="object")?payload[5]:{};
        Object.keys(CONTENT_KEYS).forEach(function(k){
          var v=diff[CONTENT_KEYS[k]];
          if(typeof v==="string") content[k]=v.slice(0,1200);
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
          payload[1],(payload[13]&&typeof payload[13]==="object"&&!Array.isArray(payload[13]))?payload[13]:{});
        shared.accountId=account?account.id:"";
        return shared;
      }
      /* link lama (format sebelumnya) tetap bisa dibuka */
      if(!payload||payload.v!==2||typeof payload.c!=="object") return null;
      var content2=baseContent({});
      Object.keys(CONTENT_KEYS).forEach(function(k){
        var v=payload.c[CONTENT_KEYS[k]];
        if(typeof v==="string") content2[k]=v.slice(0,1200);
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
    /* alamat halaman ini sendiri, supaya link tamu bisa dibuka di perangkat lain */
    try{
      if(/^https?:$/.test(window.location.protocol))
        return window.location.origin+window.location.pathname;
    }catch(e){}
    return "";
  }
  function guestUrl(slugUndangan,draft,link){
    return pageBaseUrl()+"?u="+encodePayload(draft,link.name,link.slug,slugUndangan);
  }
  function waText(draft,link,url){
    var bride=shortName(draft.content.bride,"Mempelai wanita");
    var groom=shortName(draft.content.groom,"Mempelai pria");
    return "Assalamu’alaikum warahmatullahi wabarakatuh.\n\n"+
      "Kepada Yth. "+link.name+"\n\n"+
      "Dengan memohon rahmat dan ridha Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di pernikahan kami, "+
      bride+" & "+groom+", pada "+formatDate(draft.content.akadDate,true)+".\n\n"+
      "Undangan khusus untuk Bapak/Ibu/Saudara/i bisa dibuka di sini:\n"+url+"\n\n"+
      "Merupakan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Terima kasih.";
  }

  /* ---------- isi undangan: dipakai preview dashboard & undangan tamu ---------- */
  function qrContohSVG(){
    return '<svg viewBox="0 0 90 90" fill="#123f33" aria-hidden="true"><rect x="0" y="0" width="30" height="30"/><rect x="5" y="5" width="20" height="20" fill="#fff"/><rect x="10" y="10" width="10" height="10"/><rect x="60" y="0" width="30" height="30"/><rect x="65" y="5" width="20" height="20" fill="#fff"/><rect x="70" y="10" width="10" height="10"/><rect x="0" y="60" width="30" height="30"/><rect x="5" y="65" width="20" height="20" fill="#fff"/><rect x="10" y="70" width="10" height="10"/><rect x="30" y="0" width="10" height="10"/><rect x="40" y="0" width="10" height="10"/><rect x="30" y="10" width="10" height="10"/><rect x="50" y="10" width="10" height="10"/><rect x="30" y="20" width="10" height="10"/><rect x="50" y="20" width="10" height="10"/><rect x="10" y="30" width="10" height="10"/><rect x="20" y="30" width="10" height="10"/><rect x="50" y="30" width="10" height="10"/><rect x="60" y="30" width="10" height="10"/><rect x="10" y="40" width="10" height="10"/><rect x="30" y="40" width="10" height="10"/><rect x="50" y="40" width="10" height="10"/><rect x="60" y="40" width="10" height="10"/><rect x="70" y="40" width="10" height="10"/><rect x="80" y="40" width="10" height="10"/><rect x="10" y="50" width="10" height="10"/><rect x="40" y="50" width="10" height="10"/><rect x="60" y="50" width="10" height="10"/><rect x="70" y="50" width="10" height="10"/><rect x="80" y="50" width="10" height="10"/><rect x="50" y="60" width="10" height="10"/><rect x="80" y="60" width="10" height="10"/><rect x="50" y="70" width="10" height="10"/><rect x="40" y="80" width="10" height="10"/><rect x="60" y="80" width="10" height="10"/><rect x="70" y="80" width="10" height="10"/></svg>';
  }
  function youtubeId(url){
    var m=String(url||"").match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    return m?m[1]:"";
  }
  function hasFeature(draft,feature){
    return packageRank(draft&&draft.package)>=(FEATURE_RANK[feature]||1);
  }
  function wishlistItems(draft){
    return String(draft.content.wishlistText||"").split(/\n+/)
      .map(function(x){ return x.trim(); }).filter(Boolean).slice(0,40);
  }
  function eventBlock(title,date,time,endTime,venue,city){
    var loc=[venue,city].filter(Boolean).join(", ")||"Lokasi menyusul";
    var timeText=formatTime(time)+(endTime?" – "+formatTime(endTime).replace(" WIB","")+" WIB":"");
    return '<div class="inv-event2"><h4>'+esc(title)+'</h4>'+
      '<p>'+esc(formatDate(date,true))+' · '+esc(timeText)+'</p><p>'+esc(loc)+'</p></div>';
  }
  function displayShort(draft,which){
    var c=draft.content;
    var panggilan=which==="bride"?c.brideShort:c.groomShort;
    if(panggilan&&panggilan.trim()) return panggilan.trim();
    return shortName(which==="bride"?c.bride:c.groom,which==="bride"?"Mempelai wanita":"Mempelai pria");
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
    var noPhoto=hasFeature(draft,"noPhoto")&&c.noPhoto==="ya";
    var html="";
    if(c.salam.trim()) html+='<div class="ud-salam">'+esc(c.salam.trim())+'</div>';
    if(c.verse.trim()) html+='<p class="inv-verse">“'+esc(c.verse.trim())+'”</p>'+
      (c.verseSource.trim()?'<p class="inv-verse-source">'+esc(c.verseSource.trim())+'</p>':'');
    html+='<p>'+esc(c.opening||"Teks pembuka belum ditulis.")+'</p>';
    html+='<div class="inv-sec"><div class="inv-couple2">'+
      '<div>'+(!noPhoto&&safeImageSrc(c.bridePhoto)?'<img class="inv-couple-photo" src="'+esc(safeImageSrc(c.bridePhoto))+'" alt="Foto '+esc(brideShort)+'">':'')+'<b>'+esc(c.bride||"Mempelai wanita")+'</b><small>'+esc(c.brideParents||"Mempelai wanita")+'</small></div>'+
      '<span class="amp" aria-hidden="true">&amp;</span>'+
      '<div>'+(!noPhoto&&safeImageSrc(c.groomPhoto)?'<img class="inv-couple-photo" src="'+esc(safeImageSrc(c.groomPhoto))+'" alt="Foto '+esc(groomShort)+'">':'')+'<b>'+esc(c.groom||"Mempelai pria")+'</b><small>'+esc(c.groomParents||"Mempelai pria")+'</small></div>'+
      '</div></div>';
    if(c.akadDate&&c.showCountdown!=="tidak"){
      html+='<div class="inv-sec"><h4>'+esc(c.countdownTitle||"Menghitung hari")+'</h4>'+
        '<div class="inv-count" data-countdown="'+esc(c.akadDate)+'T'+esc(/^\d{2}:\d{2}$/.test(c.akadTime)?c.akadTime:"08:00")+':00">'+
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
    }else if(c.showGallery!=="tidak"&&!noPhoto&&c.photo!=="tanpa"){
      var photo=PHOTOS[c.photo]||PHOTOS.ornamen;
      html+='<div class="ud-preview-photo '+esc(c.photo)+'"><span><b>'+esc(photo.title)+'</b><small>'+esc(photo.note)+'</small></span></div>';
    }
    if(c.music!=="tanpa"){
      var music=MUSIC[c.music]||MUSIC.melayu;
      html+='<div class="ud-music-row" data-music-row>'+
        '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>'+
        '<span class="ud-music-copy"><b>'+esc(c.musicTitle.trim()||music.title)+'</b><small>Musik contoh di undangan</small></span>'+
        '<button class="ud-music-btn" type="button" data-inv-action="musik" aria-pressed="false">Putar</button></div>';
    }
    var story=[[c.story1Title,c.story1Text],[c.story2Title,c.story2Text],[c.story3Title,c.story3Text]]
      .filter(function(x){ return x[0].trim()||x[1].trim(); });
    if(c.showStory!=="tidak"&&story.length){
      html+='<div class="inv-sec"><h4>'+esc(c.storyTitle||"Kisah cinta kami")+'</h4><ol class="inv-story">'+
        story.map(function(x){ return '<li><b>'+esc(x[0])+'</b><span>'+esc(x[1])+'</span></li>'; }).join("")+
        '</ol></div>';
    }
    if(c.showGift!=="tidak"&&(c.bankNumber.trim()||c.ewalletNumber.trim()||c.showQris==="ya")){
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
      if(c.showQris==="ya"){
        if(safeImageSrc(c.qrisImage)){
          html+='<img class="inv-qris-img" src="'+esc(safeImageSrc(c.qrisImage))+'" alt="Kode QRIS amplop digital">'+
            '<p style="margin:0">Pindai QRIS ini dari aplikasi pembayaran apa pun.</p>';
        }else{
          html+='<div class="inv-qr" aria-hidden="true">'+qrContohSVG()+'</div>'+
            '<p style="margin:0">QRIS contoh: di undangan asli tamu memindainya dari aplikasi pembayaran.</p>';
        }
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
        html+='<div class="inv-sec"><h4>'+esc(c.wishlistTitle||"Wishlist kado")+'</h4>'+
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
      '<p>'+esc(c.closing||"Teks penutup belum ditulis.")+'</p>'+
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
    var draft=currentDraft();
    if(draft&&!document.getElementById("dashboardUser").hidden){
      var info=activeInfo(draft);
      setText("udDataActive",draft.package+" · "+info.summary);
      setText("udDataActiveStart",info.startText);
      setText("udDataActiveEnd",info.endText);
      setText("udDataActiveRemaining",info.remainingText);
      setText("udActiveHeadline",info.headline);
      setText("udActiveDetail",info.detail);
      setText("udPayActive",info.summary);
    }
    if(typeof guestContext!=="undefined"&&guestContext&&isActiveExpired(guestContext.draft)){
      var closed=document.getElementById("guestClosed");
      if(closed&&closed.hidden&&typeof openGuestInvitation==="function"){
        var closedContext={};
        Object.keys(guestContext).forEach(function(k){ closedContext[k]=guestContext[k]; });
        closedContext.countOpen=false;
        openGuestInvitation(closedContext,lastGuestFocus);
      }else if(closed&&!closed.hidden){
        setText("guestClosedDetail","Masa aktif berakhir pada "+activeInfo(guestContext.draft).endText+".");
      }
    }
    var signature=Object.keys(state.accounts).map(function(id){
      return id+":"+(isActiveExpired(state.accounts[id])?"habis":"jalan");
    }).join("|")+"#"+state.orders.map(function(o){
      return o.id+":"+(isActiveExpired(o)?"habis":"jalan");
    }).join("|");
    if(lastExpiredSignature!==null&&signature!==lastExpiredSignature){
      if(draft&&!document.getElementById("dashboardUser").hidden&&typeof renderDynamic==="function")
        renderDynamic();
      notifyChanged();
    }
    lastExpiredSignature=signature;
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
      "BEGIN:VEVENT","UID:"+uid("acara")+"@tepiankasih.contoh",
      "DTSTAMP:"+stamp(c.akadDate,c.akadTime),
      "DTSTART:"+stamp(c.akadDate,c.akadTime),
      "DTEND:"+stamp(c.resepsiDate||c.akadDate,c.resepsiEnd||"13:00"),
      "SUMMARY:Pernikahan "+names,
      "LOCATION:"+[c.resepsiVenue||c.akadVenue,c.resepsiCity||c.akadCity].filter(Boolean).join(", "),
      "DESCRIPTION:Akad "+formatTime(c.akadTime)+", resepsi "+formatTime(c.resepsiTime)+".",
      "END:VEVENT","END:VCALENDAR"].join("\r\n");
    downloadFile("undangan-"+slugify(names)+".ics",ics,"text/calendar;charset=utf-8");
  }

  /* ---------- dashboard user ---------- */
  var dashboard=document.getElementById("dashboardUser");
  var navLoginBtn=document.getElementById("navLoginBtn");
  var loginOverlay=document.getElementById("loginOverlay");
  var guestOverlay=document.getElementById("guestOverlay");
  var adminPage=document.getElementById("admin");
  var landingParts=document.querySelectorAll("[data-landing]");
  var lastLoginFocus=null,lastGuestFocus=null,guestContext=null,guestRsvpChoice="";
  var currentRoute=null;
  var ADMIN_SESSION_KEY="tepiankasih-admin-contoh-sesi-v1";
  function adminLoggedIn(){
    try{ return sessionStorage.getItem(ADMIN_SESSION_KEY)==="1"; }catch(e){ return false; }
  }
  function setAdminLoggedIn(on){
    try{
      if(on) sessionStorage.setItem(ADMIN_SESSION_KEY,"1");
      else sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }catch(e){}
    var gate=document.getElementById("adminLoginGate");
    var content=document.getElementById("adminContent");
    if(gate) gate.hidden=!!on;
    if(content) content.hidden=!on;
  }

  /* Landing page tetap satu halaman; Dashboard User dan Admin ruang terpisah. */
  function routeFromHash(){
    var hash=String(window.location.hash||"").replace(/^#/,"").toLowerCase();
    if(hash==="dashboard"||hash==="dashboard-user") return "dashboard";
    if(hash==="admin") return "admin";
    return "beranda";
  }
  function applyRoute(options){
    options=options||{};
    var route=routeFromHash();
    var previous=currentRoute;
    var entered=previous!==route;
    currentRoute=route;
    closeMobileMenu();
    landingParts.forEach(function(el){ el.hidden=route!=="beranda"; });
    adminPage.hidden=route!=="admin";
    if(route==="admin") setAdminLoggedIn(adminLoggedIn());
    if(route==="dashboard"){
      if(currentAccount()){
        loginOverlay.hidden=true;
        dashboard.hidden=false;
        showUdPage(currentUdPage,{scroll:false});
        renderNav(); renderForm(); syncColorInputs(); renderDynamic();
      }else{
        dashboard.hidden=true;
        renderLoginAccounts();
        loginOverlay.hidden=false;
      }
      document.title=currentAccount()?dashboardTitle(currentUdPage):"Login Dashboard User TepianKasih";
    }else{
      dashboard.hidden=true;
      loginOverlay.hidden=true;
      document.title=route==="admin"
        ?(adminLoggedIn()?"Admin Contoh TepianKasih":"Login Admin Contoh TepianKasih")
        :"TepianKasih: Undangan Digital Melayu";
    }
    document.body.style.overflow=guestOverlay.hidden?"":"hidden";
    if(route==="admin"&&(entered||options.initial)) notifyChanged();
    if(options.scroll===false){
      if(options.focus&&route!=="beranda"){
        var focusHeading=route==="admin"?document.getElementById(adminLoggedIn()?"adminJudul":"adminLoginTitle"):
          currentAccount()?document.getElementById("udGreeting"):document.getElementById("loginTitle");
        if(focusHeading) window.setTimeout(function(){ focusHeading.focus({preventScroll:true}); },0);
      }
      return;
    }
    if(route!=="beranda"){
      if(entered||options.forceScroll) window.scrollTo({top:0,behavior:"auto"});
      if(options.focus){
        var heading=route==="admin"?document.getElementById(adminLoggedIn()?"adminJudul":"adminLoginTitle"):
          currentAccount()?document.getElementById("udGreeting"):document.getElementById("loginTitle");
        if(heading) window.setTimeout(function(){ heading.focus({preventScroll:true}); },0);
      }
      return;
    }
    var hash=String(window.location.hash||"").replace(/^#/,"");
    var target=hash&&hash!=="beranda"&&hash!=="atas"?document.getElementById(hash):null;
    if(target&&target.closest("[data-landing]")){
      window.setTimeout(function(){
        target.scrollIntoView({behavior:options.initial||window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
      },0);
    }else if(entered||options.forceScroll||hash==="beranda"||hash==="atas"||!hash){
      window.scrollTo({top:0,behavior:"auto"});
    }
  }
  function goRoute(hash,focus){
    if(window.location.hash===hash) applyRoute({forceScroll:true,focus:!!focus});
    else{
      window.location.hash=hash;
      if(focus) window.setTimeout(function(){ applyRoute({scroll:false,focus:true}); },0);
    }
  }
  window.addEventListener("hashchange",function(){ applyRoute({focus:true}); });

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
    if(routeFromHash()==="dashboard"&&currentAccount())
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
  function closeMobileMenu(){
    var menu=document.getElementById("navMenu"),toggle=document.getElementById("navToggle");
    if(menu) menu.classList.remove("open");
    if(toggle){ toggle.setAttribute("aria-expanded","false"); toggle.setAttribute("aria-label","Buka menu"); }
  }
  function renderNav(){
    var account=currentAccount();
    navLoginBtn.innerHTML="";
    if(account){
      navLoginBtn.innerHTML='<span class="ud-avatar" aria-hidden="true">'+esc(account.initial)+'</span><span>Dashboard</span>';
      navLoginBtn.setAttribute("aria-label","Buka dashboard undangan "+account.name);
      navLoginBtn.removeAttribute("aria-haspopup");
    }else{
      navLoginBtn.innerHTML='<svg class="google-g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg><span>Login Google</span>';
      navLoginBtn.setAttribute("aria-label","Login Google contoh");
      navLoginBtn.removeAttribute("aria-haspopup");
    }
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
  function openLogin(opener){
    lastLoginFocus=opener||document.activeElement;
    renderLoginAccounts(); setText("loginStatus","");
    goRoute("#dashboard",true);
    window.setTimeout(function(){
      var first=loginOverlay.querySelector(".login-account");
      if(first&&!loginOverlay.hidden) first.focus({preventScroll:true});
    },0);
  }
  function closeLogin(returnFocus){
    loginOverlay.hidden=true;
    if(guestOverlay.hidden) document.body.style.overflow="";
    if(routeFromHash()==="dashboard"&&!currentAccount()){
      goRoute("#beranda",false);
      if(returnFocus!==false) window.setTimeout(function(){ navLoginBtn.focus({preventScroll:true}); },0);
    }else if(returnFocus!==false&&lastLoginFocus&&document.contains(lastLoginFocus)){
      lastLoginFocus.focus();
    }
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
    if(routeFromHash()!=="dashboard"){
      window.location.hash="#dashboard";
      window.setTimeout(function(){ showDashboard(scroll); },0);
      return;
    }
    loginOverlay.hidden=true;
    dashboard.hidden=false;
    showUdPage("undangan",{scroll:false});
    document.title=dashboardTitle("undangan");
    renderNav(); renderForm(); syncColorInputs(); renderDynamic();
    if(scroll){
      window.scrollTo({top:0,behavior:"auto"});
      window.setTimeout(function(){ document.getElementById("udGreeting").focus({preventScroll:true}); },0);
    }
  }
  function logout(){
    stopMusic(); state.session=null; saveState();
    dashboard.hidden=true; loginOverlay.hidden=true; renderNav();
    goRoute("#beranda",false);
    window.setTimeout(function(){ navLoginBtn.focus({preventScroll:true}); },0);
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
        event.preventDefault();
        if(terkunci) return;
        openGuestInvitation({kind:"account",id:account.id,draft:draft,localDraft:draft,guestName:link.name,linkSlug:link.slug,countOpen:true},this);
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
  function addGuestLinks(draft,names){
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
  function helpKindLabel(kind){ return kind==="terima-jadi"?"Minta dibantu sampai jadi":"Tanya cara pakai"; }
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
  function latestUcapan(draft){
    for(var i=0;i<draft.rsvp.length;i++)
      if(draft.rsvp[i].message&&!draft.rsvp[i].hidden) return draft.rsvp[i].message;
    return "";
  }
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
    var dateText=formatDate(c.akadDate,true);
    var location=[c.resepsiVenue||c.akadVenue,c.resepsiCity||c.akadCity].filter(Boolean).join(", ")||"Lokasi menyusul";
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
    setText("udInviteNames",names);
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

    setText("udPayNames",names);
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
    if(!saveFailed) setText("udDraftStatus",message||"Perubahan tersimpan otomatis.");
  }

  /* ---------- interaksi dashboard ---------- */
  navLoginBtn.addEventListener("click",function(){
    closeMobileMenu();
    if(currentAccount()) goRoute("#dashboard",true);
    else openLogin(this);
  });
  document.getElementById("loginCloseBtn").addEventListener("click",function(e){
    e.preventDefault(); closeLogin(true);
  });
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
  Object.keys(FIELD_MAP).forEach(function(id){
    var el=document.getElementById(id);
    if(!el) return;
    el.addEventListener("input",function(){
      var draft=currentDraft();
      if(!draft) return;
      var key=FIELD_MAP[id],old=draft.content[key];
      draft.content[key]=this.value;
      autoGrow(this);
      /* kolom utama di atas ikut mengisi resepsi bila resepsi belum diubah sendiri */
      var pair={akadDate:"resepsiDate",akadVenue:"resepsiVenue",akadCity:"resepsiCity"}[key];
      if(pair&&(id==="udDate"||id==="udVenue"||id==="udCity")&&
         (!draft.content[pair]||draft.content[pair]===old))
        draft.content[pair]=this.value;
      markDraftSaved("Perubahan tersimpan otomatis. Preview langsung berubah.");
      scheduleRenderDynamic();
    });
    el.addEventListener("change",function(){
      var draft=currentDraft();
      if(!draft) return;
      draft.content[FIELD_MAP[id]]=this.value;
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
  function guestRows(account,draft){
    var active=activeInfo(draft);
    var rows=[["Nama tamu","Link khusus","Dibuka di browser ini","Terakhir dibuka","Teks WhatsApp siap kirim",
      "Masa aktif","Mulai aktif","Berakhir","Sisa masa aktif"]];
    draft.links.forEach(function(link){
      var terkunci=!linkAllowed(draft,link);
      var url=guestUrl(account.slug,draft,link);
      rows.push([link.name,
        terkunci?"Terkunci: di atas batas tamu paket "+draft.package:url,
        link.opens,link.lastOpenedAt?formatDate(link.lastOpenedAt.slice(0,10),false):"",
        terkunci?"":waText(draft,link,url),active.summary,active.startText,active.endText,active.remainingText]);
    });
    return rows;
  }
  function rsvpRows(namaUndangan,draft){
    var labels={ya:"Hadir",ragu:"Masih ragu",tidak:"Tidak hadir"};
    return draft.rsvp.map(function(r){
      return [namaUndangan,r.name,labels[r.status]||r.status,r.message,r.hidden?"Disembunyikan":"Tampil"];
    });
  }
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

  /* ---------- musik contoh ---------- */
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
      stopMusic(); setText(statusId,"Musik contoh dijeda."); return;
    }
    stopMusic();
    var music=MUSIC[kind]||MUSIC.tanpa;
    if(!music.notes.length){ setText(statusId,"Undangan ini dipilih tanpa musik."); return; }
    var AudioContextClass=window.AudioContext||window.webkitAudioContext;
    if(!AudioContextClass){ setText(statusId,"Perangkat ini belum bisa memutar musik contoh."); return; }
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
    setText(statusId,"Memutar musik contoh: "+music.title+".");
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
      setText(statusId,"Fitur ini terkunci di paket "+normalizePackageName(draft.package,"Perunggu")+
        ". Butuh paket "+packageForRank(FEATURE_RANK[fiturAksi])+".");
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
      if(localRef&&localRef.draft){
        localRef.draft.wishlistChosen[kado]=localRef.guestName||"Tamu";
        saveState();
        if(currentDraft()===localRef.draft) renderDynamic();
        refreshGuestSections();
        setText(statusId,"Kado “"+kado+"” ditandai sudah kamu pilih. Tamu lain tidak bisa memilih yang sama.");
      }else{
        setText(statusId,"Ini contoh dari link bersama, pilihan kado belum tercatat ke mempelai.");
      }
    }else if(action==="konfirmasi-hadiah"){
      if(localRef&&localRef.draft){
        var nama=localRef.guestName||"Tamu";
        if(!localRef.draft.giftConfirmations.some(function(g){ return g.name===nama; }))
          localRef.draft.giftConfirmations.push({name:nama,at:new Date().toISOString()});
        saveState();
        btn.setAttribute("aria-pressed","true");
        setText(statusId,"Terima kasih, konfirmasi kirim hadiahmu tercatat di browser ini ✓");
      }else{
        setText(statusId,"Ini contoh dari link bersama, konfirmasi belum terkirim ke mempelai.");
      }
    }else if(action==="gulir"){
      if(gulirTimer){ stopGulir(); setText(statusId,"Gulir otomatis berhenti."); return; }
      gulirBtn=btn;
      btn.setAttribute("aria-pressed","true"); btn.textContent="Berhenti gulir";
      gulirTimer=window.setInterval(function(){
        guestOverlay.scrollBy(0,2);
        if(guestOverlay.scrollTop+guestOverlay.clientHeight>=guestOverlay.scrollHeight-4) stopGulir();
      },30);
      setText(statusId,"Undangan bergulir sendiri. Klik lagi untuk berhenti.");
    }
  }
  document.getElementById("udPreviewBody").addEventListener("click",function(e){
    var draft=currentDraft();
    handleInvitationAction(e,draft,"udPreviewStatus",draft?{draft:draft,guestName:"Kamu (preview)"}:null);
  });

  /* ---------- undangan tamu dari link khusus ---------- */
  function refreshGuestSections(){
    if(!guestContext) return;
    var draft=guestContext.draft;
    var expired=isActiveExpired(draft);
    var hidden=draft.payment==="dibayar"&&!draft.published;
    var sections=document.getElementById("guestSections");
    if(expired){
      sections.innerHTML="";
      document.getElementById("guestClosingWrap").innerHTML="";
      document.querySelector(".guest-rsvp").hidden=true;
    }else if(hidden){
      sections.innerHTML='<div class="guest-hidden-note"><h3>Undangan sedang disembunyikan</h3>'+
        '<p>Mempelai sedang menyembunyikan undangan ini. Silakan hubungi mempelai untuk kabar terbaru.</p></div>';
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
    guestContext=context; guestRsvpChoice="";
    lastGuestFocus=opener||document.activeElement;
    applyColors(document.getElementById("guestCard"),draft.colors);
    var guestCard=document.getElementById("guestCard");
    guestCard.classList.toggle("terbelah",hasFeature(draft,"wide"));
    guestCard.classList.remove("terbuka");
    guestOverlay.querySelector(".guest-shell").classList.toggle("lebar",hasFeature(draft,"wide"));
    document.getElementById("guestWatermark").hidden=hasFeature(draft,"noWatermark")||isActiveExpired(draft);
    setText("guestBarTitle","Undangan untuk "+context.guestName);
    document.getElementById("guestOrn").innerHTML=ornamentSVG(ornamentOf(draft));
    guestCard.style.fontFamily=fontFamilyOf(draft);
    setText("guestCoverLabel",c.coverLabel||"Undangan pernikahan");
    setText("guestGreeting",c.guestGreeting||"Kepada Yth. Bapak/Ibu/Saudara/i");
    setText("guestOpenBtn",c.openButtonText||"Buka Undangan");
    setText("guestBride",displayShort(draft,"bride"));
    setText("guestGroom",displayShort(draft,"groom"));
    setText("guestDate",formatDate(c.akadDate,true));
    setText("guestName",context.guestName);
    var expired=isActiveExpired(draft);
    var active=activeInfo(draft);
    document.getElementById("guestClosedOrn").innerHTML=ornamentSVG(ornamentOf(draft));
    document.getElementById("guestClosed").hidden=!expired;
    document.getElementById("guestCover").hidden=expired;
    setText("guestClosedDetail",expired?"Masa aktif berakhir pada "+active.endText+".":"");
    var banner=document.getElementById("guestBanner");
    if(expired){
      banner.hidden=true; banner.textContent="";
    }else if(draft.payment!=="dibayar"){
      banner.hidden=false;
      banner.textContent="Preview contoh: undangan ini belum aktif karena belum ditandai lunas. Masa aktif berlaku setelah melakukan pembayaran, jadi hitung mundurnya belum berjalan. Isi teksnya ikut terbawa di link ini; foto unggahan tidak ikut.";
    }else if(!draft.published){
      banner.hidden=false;
      banner.textContent="Undangan ini sudah dibayar contoh, tapi sedang disembunyikan oleh mempelai. Masa aktifnya tetap berjalan sampai "+active.endText+".";
    }else{
      banner.hidden=true; banner.textContent="";
    }
    setText("guestNote",expired
      ?"Masa aktif undangan ini sudah habis."
      :context.kind==="shared"
      ?"Undangan contoh dari link khusus. RSVP dan ucapan dari perangkat ini belum kembali ke mempelai."
      :"Contoh undangan dari Link Khusus tamu TepianKasih.");
    refreshGuestSections();
    document.getElementById("guestBody").hidden=true;
    document.getElementById("guestWish").value="";
    setText("guestStatus","");
    document.querySelectorAll(".guest-rsvp-btn").forEach(function(b){ b.setAttribute("aria-pressed","false"); });
    guestOverlay.hidden=false; guestOverlay.scrollTop=0;
    document.body.style.overflow="hidden";
    if(context.countOpen&&context.localDraft&&!expired){
      context.localDraft.opens=(context.localDraft.opens||0)+1;
      var link=context.localDraft.links.filter(function(l){ return l.slug===context.linkSlug; })[0];
      if(link){ link.opens++; link.lastOpenedAt=new Date().toISOString(); }
      saveState();
      if(currentDraft()===context.localDraft) renderDynamic();
    }
    document.getElementById(expired?"guestCloseBtn":"guestOpenBtn").focus();
  }
  function closeGuestInvitation(){
    stopMusic();
    guestOverlay.hidden=true;
    document.body.style.overflow="";
    if(/[?&](undangan|d|u)=/.test(window.location.search)&&window.history&&window.history.replaceState){
      window.history.replaceState(null,"",window.location.pathname+"#beranda");
      applyRoute({scroll:false});
    }
    if(lastGuestFocus&&document.contains(lastGuestFocus)) lastGuestFocus.focus();
  }
  document.getElementById("guestCloseBtn").addEventListener("click",closeGuestInvitation);
  document.getElementById("guestOpenBtn").addEventListener("click",function(){
    if(guestContext&&isActiveExpired(guestContext.draft)) return;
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
  document.getElementById("guestSendBtn").addEventListener("click",function(){
    if(guestContext&&isActiveExpired(guestContext.draft)){
      setText("guestStatus","Masa aktif undangan sudah habis, RSVP dan ucapan sudah ditutup.");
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
      var existing=draft.rsvp.filter(function(r){ return r.name===guestContext.guestName; })[0];
      if(existing){
        if(guestRsvpChoice) existing.status=statusMap[guestRsvpChoice];
        if(wish){ existing.message=wish; existing.hidden=false; }
      }else{
        draft.rsvp.unshift({id:uid("rsvp"),name:guestContext.guestName,
          status:statusMap[guestRsvpChoice]||"ragu",message:wish,hidden:false});
      }
      saveState();
      if(currentDraft()===draft) renderDynamic();
      refreshGuestSections();
      setText("guestStatus","Terima kasih. RSVP dan ucapanmu tercatat di browser ini dan tampil di dashboard mempelai contoh ✓");
    }else{
      setText("guestStatus","Terima kasih. Ini contoh dari link bersama, jadi RSVP dan ucapanmu belum terkirim ke mempelai.");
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
  document.addEventListener("tepiankasih:pesanan-form",function(){
    if(mergePendingFormOrders(state)){ saveState(); }
  });
  window.addEventListener("storage",function(event){
    if(event.key===STORAGE_KEY){
      state=loadState();
      renderNav();
      applyRoute({scroll:false});
      notifyChanged();
    }
  });

  /* ---------- jembatan untuk panel admin: data yang sama persis ---------- */
  window.TepianKasih={
    storageKey:STORAGE_KEY,accounts:ACCOUNTS,templates:TEMPLATES,packages:PACKAGES,
    statusLabel:STATUS_LABEL,paymentLabel:PAYMENT_LABEL,
    getState:function(){ return state; },
    statusKey:statusKey,templateById:templateById,formatDate:formatDate,formatTime:formatTime,
    activeInfo:activeInfo,isActiveExpired:isActiveExpired,formatDateTime:formatDateTime,
    shortName:shortName,rupiah:rupiah,limitText:limitText,esc:esc,slugify:slugify,
    orderDraftLike:orderDraftLike,guestUrl:guestUrl,waText:waText,
    copyText:copyText,downloadFile:downloadFile,toCSV:toCSV,guestRows:guestRows,rsvpRows:rsvpRows,
    addGuestLinks:addGuestLinks,uid:uid,
    save:function(){ saveState(); if(currentAccount()) renderDynamic(); },
    setPayment:function(kind,id,payment){
      var inv=kind==="account"?state.accounts[id]:state.orders.filter(function(o){return o.id===id;})[0];
      if(!inv) return false;
      inv.payment=payment;
      if(payment==="dibayar"){
        startActivePeriod(inv,new Date());
        inv.published=true;
        inv.selesai=false;
      }else{
        inv.published=false;
        inv.activeStartedAt=""; inv.activeEndsAt="";
        inv.activePackageMonths=0; inv.activePendingUpgrade=false;
      }
      saveState();
      if(currentAccount()) renderDynamic();
      return true;
    },
    setPublished:function(kind,id,published){
      var inv=kind==="account"?state.accounts[id]:state.orders.filter(function(o){return o.id===id;})[0];
      if(!inv||inv.payment!=="dibayar"||isActiveExpired(inv)) return false;
      inv.published=!!published;
      saveState();
      if(currentAccount()) renderDynamic();
      return true;
    },
    extendActive:function(kind,id){
      var inv=kind==="account"?state.accounts[id]:state.orders.filter(function(o){return o.id===id;})[0];
      if(!inv||!extendActivePeriod(inv,new Date())) return false;
      saveState();
      if(currentAccount()) renderDynamic();
      return true;
    },
    openPreview:function(kind,id,opener){
      if(kind==="account"){
        var account=ACCOUNTS[id],draft=state.accounts[id];
        if(!account||!draft) return false;
        openGuestInvitation({kind:"account",id:id,draft:draft,localDraft:draft,
          guestName:draft.links.length?draft.links[0].name:"Bapak/Ibu/Saudara/i",
          linkSlug:draft.links.length?draft.links[0].slug:"",countOpen:false},opener||null);
        return true;
      }
      var order=state.orders.filter(function(o){return o.id===id;})[0];
      if(!order) return false;
      openGuestInvitation({kind:"order",id:id,draft:orderDraftLike(order),localDraft:order,
        guestName:order.links.length?order.links[0].name:"Bapak/Ibu/Saudara/i",
        linkSlug:order.links.length?order.links[0].slug:"",countOpen:false},opener||null);
      return true;
    },
    openOrderGuest:function(order,link,opener){
      openGuestInvitation({kind:"order",id:order.id,draft:orderDraftLike(order),localDraft:order,
        guestName:link.name,linkSlug:link.slug,countOpen:true},opener||null);
    },
    normalizeWhatsapp:normalizeWhatsapp,
    getAdminWhatsapp:function(){ return state.settings?state.settings.adminWhatsapp:""; },
    setAdminWhatsapp:function(value){
      var number=normalizeWhatsapp(value);
      if(value&&String(value).trim()&&!number) return null;
      state.settings.adminWhatsapp=number;
      saveState();
      if(currentAccount()) renderDynamic();
      return number;
    },
    helpKindLabel:helpKindLabel,
    resetAll:function(){
      try{
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(OLD_DASHBOARD_KEY);
        localStorage.removeItem(OLD_ADMIN_KEY);
        localStorage.removeItem(PENDING_FORM_KEY);
      }catch(e){}
      state=defaultState();
      saveState(); renderNav(); renderLoginAccounts();
      applyRoute({scroll:false});
      notifyChanged();
    }
  };

  /* ---------- gerbang login admin contoh (prototipe, bukan keamanan produksi) ---------- */
  (function(){
    var form=document.getElementById("adminLoginForm");
    if(!form) return;
    var input=document.getElementById("adminPassword");
    var error=document.getElementById("adminLoginError");
    var btn=document.getElementById("adminLoginBtn");
    var toggle=document.getElementById("adminPasswordToggle");
    var card=document.getElementById("adminGateCard");
    toggle.addEventListener("click",function(){
      var show=input.type==="password";
      input.type=show?"text":"password";
      toggle.textContent=show?"Sembunyikan":"Lihat";
      toggle.setAttribute("aria-pressed",show?"true":"false");
      input.focus();
    });
    input.addEventListener("input",function(){
      error.textContent=""; input.removeAttribute("aria-invalid");
    });
    form.addEventListener("submit",function(e){
      e.preventDefault();
      var value=input.value;
      if(!value){
        error.textContent="Kata sandinya belum diisi.";
        input.setAttribute("aria-invalid","true"); input.focus(); return;
      }
      btn.disabled=true; btn.setAttribute("aria-busy","true"); btn.textContent="Memeriksa…";
      window.setTimeout(function(){
        btn.disabled=false; btn.removeAttribute("aria-busy"); btn.textContent="Masuk panel admin";
        if(value==="kasih2026"){
          input.value=""; error.textContent="";
          setAdminLoggedIn(true);
          document.title="Admin Contoh TepianKasih";
          notifyChanged();
          window.scrollTo({top:0,behavior:"auto"});
          var h=document.getElementById("adminJudul");
          if(h) h.focus({preventScroll:true});
        }else{
          error.textContent="Kata sandi salah. Coba lagi ya.";
          input.setAttribute("aria-invalid","true");
          input.value=""; input.focus();
          if(card&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
            card.classList.remove("goyang"); void card.offsetWidth; card.classList.add("goyang");
          }
        }
      },280);
    });
    var logoutBtn=document.getElementById("adminLogoutBtn");
    if(logoutBtn) logoutBtn.addEventListener("click",function(){
      setAdminLoggedIn(false);
      document.title="Login Admin Contoh TepianKasih";
      window.scrollTo({top:0,behavior:"auto"});
      var t=document.getElementById("adminLoginTitle");
      if(t) t.focus({preventScroll:true});
      if(input) input.focus({preventScroll:true});
    });
  })();

  /* ---------- mulai ---------- */
  renderNav(); renderLoginAccounts();
  applyRoute({initial:true});

  var params=new URLSearchParams(window.location.search);
  if(params.get("u")||params.get("d")||params.get("undangan")||params.get("tamu")||window.location.hash==="#undangan-tamu"){
    var shared=decodePayload(params.get("u")||params.get("d")||"");
    var account=accountBySlug(params.get("undangan")||"")||
      (shared&&shared.accountId?ACCOUNTS[shared.accountId]:null);
    var guestName=params.get("nama")||(shared&&shared.guestName)||"Bapak/Ibu/Saudara/i";
    var linkSlug=slugify(params.get("tamu")||(shared&&shared.guestSlug)||guestName);
    if(account&&state.accounts[account.id].links.some(function(l){ return l.slug===linkSlug; })){
      /* dibuka di browser yang sama: pakai data terbaru & catat dibuka */
      var localDraft=state.accounts[account.id];
      openGuestInvitation({kind:"account",id:account.id,draft:localDraft,localDraft:localDraft,
        guestName:guestName,linkSlug:linkSlug,countOpen:true},null);
    }else if(shared){
      openGuestInvitation({kind:"shared",draft:shared,guestName:guestName,linkSlug:linkSlug,countOpen:false},null);
    }else if(account){
      var fallback=state.accounts[account.id];
      openGuestInvitation({kind:"account",id:account.id,draft:fallback,localDraft:fallback,
        guestName:guestName,linkSlug:linkSlug,countOpen:false},null);
    }
  }
})();
