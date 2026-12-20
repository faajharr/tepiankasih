(function(){
  "use strict";

  /* ---------- data template ---------- */
  var HARGA = { Perunggu:"Rp49.000", Perak:"Rp99.000", Emas:"Rp149.000" };
  var MASA_AKTIF = { Perunggu:3, Perak:6, Emas:12 };
  function masaAktifText(paket){ return "masa aktif " + MASA_AKTIF[paket] + " bulan"; }
  var TEMPLATES = [
    { id:"klasik-putih-emas", nama:"Klasik Putih Emas", paket:"Perunggu", gaya:"double", pola:"melur",
      desc:"Putih bersih berbingkai garis emas tipis. Klasik, sopan, dan aman untuk segala acara.",
      bg:"#fbf7ec", ink:"#3a3428", accent:"#b9924c", soft:"#8a7a55", btnInk:"#fffdf6" },
    { id:"biru-samudra", nama:"Biru Samudra", paket:"Perunggu", gaya:"standar", pola:"senja",
      desc:"Biru samudra yang tenang dengan lengkung ombak lembut. Sejuk seperti angin dari tepian.",
      bg:"#17384a", ink:"#eef4f2", accent:"#7fb0a5", soft:"#bcd4cc", btnInk:"#102a38" },
    { id:"sage-garden", nama:"Sage Garden", paket:"Perak", gaya:"standar", pola:"rebung",
      desc:"Hijau sage teduh dengan ornamen daun dan pucuk rebung. Seperti taman kecil yang menenangkan.",
      bg:"#dde3cf", ink:"#123f33", accent:"#6f8260", soft:"#5d6657", btnInk:"#fbf7ec" },
    { id:"terracotta-senja", nama:"Terracotta Senja", paket:"Perak", gaya:"polos", pola:"larat",
      desc:"Terracotta hangat seperti langit senja di tepian sungai, berornamen awan larat yang mengalir.",
      bg:"#f3e2d3", ink:"#7a3a20", accent:"#b85c38", soft:"#9a5a3c", btnInk:"#fff7ec" },
    { id:"hitam-emas-mewah", nama:"Hitam Emas Mewah", paket:"Emas", gaya:"double", pola:"songket",
      desc:"Hitam pekat beranyam emas songket. Megah dan berwibawa untuk resepsi malam.",
      bg:"#171512", ink:"#f3ecd9", accent:"#c9a95c", soft:"#e7d6ae", btnInk:"#171512" },
    { id:"nuansa-melayu", nama:"Nuansa Melayu", paket:"Emas", gaya:"arch", pola:"istana",
      desc:"Zamrud dalam, bingkai gerbang istana Melayu, dan detail emas songket di setiap sudut. Yang paling istimewa.",
      bg:"#0b2e25", ink:"#f3ecd9", accent:"#c9a95c", soft:"#e7d6ae", btnInk:"#0b2e25" },
    /* Koleksi Tanpa Wajah, tanpa foto/wajah, ornamen & tipografi saja */
    { id:"gerbang-istana", nama:"Gerbang Istana", paket:"Perunggu", gaya:"arch", pola:"gerbang", tanpaWajah:true,
      desc:"Tanpa foto mempelai. Gerbang istana Melayu berbingkai lengkung jadi wajah undangannya, khidmat dan bersih.",
      bg:"#eef0e2", ink:"#123f33", accent:"#8a9a7b", soft:"#5d6657", btnInk:"#fbf7ec" },
    { id:"anyaman-songket", nama:"Anyaman Songket", paket:"Perak", gaya:"double", pola:"anyaman", tanpaWajah:true,
      desc:"Tanpa foto mempelai. Anyaman songket emas memenuhi sampul, nama kalian tampil sebagai tipografi utama.",
      bg:"#173d31", ink:"#f3ecd9", accent:"#c9a95c", soft:"#e7d6ae", btnInk:"#0b2e25" },
    { id:"melur-awan-larat", nama:"Melur & Awan Larat", paket:"Emas", gaya:"arch", pola:"melur-larat", tanpaWajah:true,
      desc:"Tanpa foto mempelai. Melur di tengah pusaran awan larat, dibingkai lengkung istana. Paling anggun di koleksinya.",
      bg:"#2c2118", ink:"#f6ecd7", accent:"#d9b26a", soft:"#ecd9ae", btnInk:"#2c2118" }
  ];

  function polaCSS(t){
    if(t.pola==="songket"||t.pola==="istana"||t.pola==="anyaman")
      return "opacity:.16;background:repeating-linear-gradient(45deg,"+t.accent+" 0 1px,transparent 1px 14px),repeating-linear-gradient(-45deg,"+t.accent+" 0 1px,transparent 1px 14px)";
    if(t.pola==="rebung")
      return "opacity:.35;background:linear-gradient(45deg,transparent 49%,"+t.accent+" 50%,transparent 51%) 0 0/22px 18px repeat-x,linear-gradient(-45deg,transparent 49%,"+t.accent+" 50%,transparent 51%) 0 0/22px 18px repeat-x;background-position:bottom";
    if(t.pola==="larat"||t.pola==="melur-larat")
      return "opacity:.28;background:radial-gradient(circle at 18px 18px,transparent 12px,"+t.accent+" 13px,transparent 14px) 0 0/44px 44px repeat";
    if(t.pola==="senja")
      return "background:linear-gradient(180deg,rgba(224,164,88,.55),rgba(184,92,56,.25) 55%,rgba(11,46,37,.65))";
    if(t.pola==="gerbang")
      return "opacity:.3;background:repeating-linear-gradient(90deg,transparent 0 26px,"+t.accent+" 26px 27px,transparent 27px 54px)";
    return "opacity:.5;background:radial-gradient(circle at 50% 0,transparent 34px,"+t.accent+" 35px,transparent 36px) 0 0/72px 40px repeat-x";
  }

  /* ornamen khas tiap sampul, digambar inline (tanpa aset luar) */
  function ornamenSVG(t){
    var s = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"';
    var isi = "";
    if(t.pola==="melur"||t.pola==="melur-larat"){
      isi = '<circle cx="32" cy="32" r="5"/>' +
        '<path d="M32 8c5 7 5 13 0 19-5-6-5-12 0-19Z"/><path d="M32 56c-5-7-5-13 0-19 5 6 5 12 0 19Z"/>' +
        '<path d="M8 32c7-5 13-5 19 0-6 5-12 5-19 0Z"/><path d="M56 32c-7 5-13 5-19 0 6-5 12-5 19 0Z"/>' +
        '<path d="M15 15c8 1 12 5 14 12-7-2-11-6-14-12Z"/><path d="M49 49c-8-1-12-5-14-12 7 2 11 6 14 12Z"/>' +
        '<path d="M49 15c-1 8-5 12-12 14 2-7 6-11 12-14Z"/><path d="M15 49c1-8 5-12 12-14-2 7-6 11-12 14Z"/>';
      if(t.pola==="melur-larat")
        isi += '<path d="M6 58c8-6 14 2 20-3M38 9c6-5 12 3 20-3" opacity=".7"/>';
    } else if(t.pola==="gerbang"||t.pola==="istana"){
      isi = '<path d="M14 58V30c0-11 8-16 18-22 10 6 18 11 18 22v28"/>' +
        '<path d="M21 58V32c0-8 5-12 11-16 6 4 11 8 11 16v26"/>' +
        '<path d="M8 58h48M32 8V4"/><circle cx="32" cy="34" r="3.5"/>';
    } else if(t.pola==="songket"||t.pola==="anyaman"){
      isi = '<path d="M32 6 54 32 32 58 10 32Z"/><path d="M32 16 45 32 32 48 19 32Z"/>' +
        '<circle cx="32" cy="32" r="4"/><path d="M32 6v-3M32 61v-3M10 32H7M57 32h-3"/>';
    } else if(t.pola==="rebung"){
      isi = '<path d="M32 6 46 34H18Z"/><path d="M32 20 41 38H23Z"/><path d="M14 58l8-16 8 16M34 58l8-16 8 16"/>';
    } else if(t.pola==="senja"){
      isi = '<path d="M14 44a18 18 0 0 1 36 0"/><path d="M6 44h52M12 52c6-4 12 3 18 0s12 3 18 0 8-2 10 0M18 59c5-3 10 2 15 0s10 2 15 0"/>';
    } else { /* awan larat */
      isi = '<path d="M10 44c-4-10 6-18 14-13 7 4 5 14-2 15-6 1-9-6-4-10"/>' +
        '<path d="M54 20c4 10-6 18-14 13-7-4-5-14 2-15 6-1 9 6 4 10"/>' +
        '<path d="M14 56c10-7 26-7 36 0" opacity=".7"/>';
    }
    return '<svg viewBox="0 0 64 64" '+s+' aria-hidden="true">'+isi+'</svg>';
  }

  /* satu tanggal contoh yang sama di hero, katalog, fitur, dashboard, dan preview */
  var coverTarget = new Date(2027,1,14);
  var HARI_C=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
  var BULAN_C=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  var tglSampul = (HARI_C[coverTarget.getDay()]+" · "+coverTarget.getDate()+" "+
    BULAN_C[coverTarget.getMonth()]+" "+coverTarget.getFullYear()).toUpperCase();

  var grid = document.getElementById("tplGrid");
  var tplSelect = document.getElementById("fTemplate");
  var paketSelect = document.getElementById("fPaket");

  TEMPLATES.forEach(function(t,i){
    var card = document.createElement("article");
    card.className = "tpl";
    card.dataset.paket = t.paket;
    card.dataset.tanpaWajah = t.tanpaWajah ? "1" : "";
    card.innerHTML =
      /* halaman awal undangan beneran, di dalam bingkai telepon */
      '<div class="tpl-phone"><div class="tpl-cover gaya-'+t.gaya+'" style="background:'+t.bg+';color:'+t.ink+'">' +
        '<span class="pattern" style="'+polaCSS(t)+'"></span><span class="tpl-frame"></span>' +
        (t.tanpaWajah ? '<span class="tw-badge">Tanpa Wajah</span>' : '') +
        '<span class="sc-kicker">Undangan Pernikahan</span>' +
        '<span class="sc-orn" style="color:'+t.accent+'">'+ornamenSVG(t)+'</span>' +
        '<div class="sc-names">Aisyah<span class="amp" style="color:'+t.accent+'">&amp;</span>Rizky</div>' +
        '<div class="sc-date">'+tglSampul+'</div>' +
        '<div class="sc-guest">' +
          '<span class="kepada">Kepada Yth. Bapak/Ibu/Saudara/i</span>' +
          '<span class="tamu">Bapak Ahmad &amp; Keluarga</span>' +
          '<span class="sc-open" style="background:'+t.accent+';color:'+t.btnInk+'" aria-hidden="true">✉ Buka Undangan</span>' +
        '</div>' +
      '</div></div>' +
      /* nama, paket, harga, aksi, di bawah bingkai telepon */
      '<div class="tpl-meta">' +
        '<div class="tpl-top"><h3>'+t.nama+'</h3>' +
          '<span class="tpl-tags"><span class="paket-tag tag-'+t.paket.toLowerCase()+'">'+t.paket+'</span>' +
          (t.tanpaWajah ? '<span class="paket-tag tag-tw">Tanpa Wajah</span>' : '') + '</span></div>' +
        '<p>'+t.desc+'</p>' +
        '<div class="tpl-price">'+HARGA[t.paket]+' <span>· paket '+t.paket+'</span>' +
          '<span class="tpl-active">Masa aktif '+MASA_AKTIF[t.paket]+' bulan. Masa aktif berlaku setelah melakukan pembayaran.</span></div>' +
        '<div class="tpl-actions">' +
          '<a class="btn ghost lihat" href="assets/demo.html?template='+t.id+'">Lihat Contoh</a>' +
          '<a class="btn terra pilih" href="assets/dashboard.html?pilih='+t.id+'">Pilih Template Ini</a>' +
        '</div>' +
      '</div>';
    grid.appendChild(card);

    var opt = document.createElement("option");
    opt.value = t.nama + " (" + t.paket + (t.tanpaWajah ? ", Tanpa Wajah" : "") + ")";
    opt.textContent = t.nama + " · " + t.paket;
    opt.dataset.paket = t.paket;
    opt.dataset.nama = t.nama;
    opt.dataset.tanpaWajah = t.tanpaWajah ? "1" : "";
    opt.dataset.baseText = opt.textContent;
    tplSelect.appendChild(opt);
  });
  /* dropdown urut per paket: Perunggu, Perak, lalu Emas */
  Array.prototype.slice.call(tplSelect.options).sort(function(a,b){
    var r={Perunggu:1,Perak:2,Emas:3};
    return r[a.dataset.paket]-r[b.dataset.paket]||a.dataset.nama.localeCompare(b.dataset.nama);
  }).forEach(function(o){ tplSelect.appendChild(o); });
  tplSelect.value = "Anyaman Songket (Perak, Tanpa Wajah)";

  /* ---------- filter + geser katalog ---------- */
  var countEl = document.getElementById("tplCount");
  var dotsEl = document.getElementById("tplDots");
  var barFill = document.getElementById("tplBarFill");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function visibleCards(){
    return Array.prototype.filter.call(grid.querySelectorAll(".tpl"), function(c){ return !c.hidden; });
  }
  function currentIndex(){
    var cards = visibleCards();
    if(!cards.length) return 0;
    var step = cards[0].offsetWidth + 16;
    var idx = Math.round(grid.scrollLeft / step);
    return Math.max(0, Math.min(cards.length-1, idx));
  }
  function syncProgress(){
    var cards = visibleCards(), idx = currentIndex();
    cards.forEach(function(c,j){ c.classList.toggle("is-active", j===idx); });
    Array.prototype.forEach.call(dotsEl.children, function(d,j){
      d.setAttribute("aria-current", j===idx ? "true" : "false");
    });
    barFill.style.width = (cards.length ? ((idx+1)/cards.length*100) : 0) + "%";
  }
  function buildDots(){
    dotsEl.innerHTML = "";
    visibleCards().forEach(function(card,j){
      var d = document.createElement("button");
      d.type = "button";
      d.setAttribute("aria-label", "Ke template " + (j+1) + ": " + card.querySelector("h3").textContent);
      d.addEventListener("click", function(){
        grid.scrollTo({ left: card.offsetLeft - grid.offsetLeft - 16, behavior: reduceMotion ? "auto" : "smooth" });
      });
      dotsEl.appendChild(d);
    });
  }
  var scrollRaf = null;
  grid.addEventListener("scroll", function(){
    if(scrollRaf) return;
    scrollRaf = requestAnimationFrame(function(){ scrollRaf = null; syncProgress(); });
  }, { passive:true });

  function setFilter(f){
    document.querySelectorAll(".filter").forEach(function(b){
      var aktif=b.dataset.filter===f;
      b.setAttribute("aria-pressed", aktif ? "true" : "false");
      if(!b.dataset.labelAsli) b.dataset.labelAsli=b.innerHTML;
      b.innerHTML=(aktif?"✓ ":"")+b.dataset.labelAsli;
    });
    var n = 0;
    grid.querySelectorAll(".tpl").forEach(function(card){
      var show = (f==="semua") ||
                 (f==="tanpa-wajah" ? card.dataset.tanpaWajah==="1" : card.dataset.paket===f);
      card.hidden = !show;
      if(show) n++;
    });
    grid.scrollLeft = 0; /* geseran kembali ke awal tiap ganti filter */
    buildDots();
    syncProgress();
    countEl.textContent =
      f==="tanpa-wajah" ? "Koleksi Tanpa Wajah: " + n + " template, tanpa foto mempelai." :
      f==="semua" ? "Menampilkan " + n + " template, termasuk Koleksi Tanpa Wajah. Masa aktif berlaku setelah melakukan pembayaran." :
      "Menampilkan " + n + " template paket " + f + " dengan " + masaAktifText(f) + ". Masa aktif berlaku setelah melakukan pembayaran.";
  }
  document.querySelectorAll(".filter").forEach(function(btn){
    btn.addEventListener("click", function(){ setFilter(btn.dataset.filter); });
  });
  /* menu navigasi "Tanpa Wajah" langsung membuka koleksinya */
  document.querySelectorAll("[data-goto-filter]").forEach(function(link){
    link.addEventListener("click", function(){ setFilter(link.dataset.gotoFilter); });
  });
  setFilter("semua");

/* ---------- pilih template / paket ---------- */
  function paketValue(paket){
    if(paket==="Perunggu") return "Perunggu · Rp49.000";
    if(paket==="Emas") return "Emas · Rp149.000";
    return "Perak · Rp99.000";
  }
  function pilihTemplate(i, scroll){
    var nama=TEMPLATES[i].nama;
    for(var j=0;j<tplSelect.options.length;j++)
      if(tplSelect.options[j].dataset.nama===nama){ tplSelect.selectedIndex=j; break; }
    selaraskanPaketTemplate("template");
    if(scroll) document.getElementById("pesan").scrollIntoView({behavior:"smooth",block:"start"});
  }
  /* Lihat Contoh membuka demo terpisah, Pilih Template Ini membawa
     pilihan ke dashboard: daftar, lengkapi data, template langsung terpasang */
  document.querySelectorAll(".pilih-paket").forEach(function(btn){
    btn.addEventListener("click", function(){
      var paket=btn.dataset.paket.split(/[\u2014·]/)[0].trim();
      window.location.href = "assets/dashboard.html?paket=" + encodeURIComponent(paket);
    });
  });
  var RANK_PAKET = {Perunggu:1, Perak:2, Emas:3};
  function paketTerpilih(){ return paketSelect.value.split(/[:\u2014·]/)[0].trim(); }
  function selaraskanPaketTemplate(sumber){
    var opt = tplSelect.options[tplSelect.selectedIndex];
    if(!opt) return;
    var paket = paketTerpilih();
    Array.prototype.forEach.call(tplSelect.options,function(o){
      var terkunci = RANK_PAKET[o.dataset.paket] > RANK_PAKET[paket];
      o.disabled = false;
      o.textContent = o.dataset.baseText + (terkunci ? " · 🔒 terkunci, butuh " + o.dataset.paket : "");
    });
    var terkunci = RANK_PAKET[opt.dataset.paket] > RANK_PAKET[paket];
    var hint = document.getElementById("fPaketHint");
    var naik = document.getElementById("fUpgradePaket");
    if(hint){
      hint.textContent = terkunci
        ? "🔒 Template " + opt.dataset.nama + " terkunci di paket " + paket + " (" + HARGA[paket] + "). Template ini butuh paket " +
          opt.dataset.paket + " (" + HARGA[opt.dataset.paket] + "); paket dan harga tidak berubah diam-diam. Naikkan paket dulu bila ingin memakainya. " +
          "Masa aktif berlaku setelah melakukan pembayaran."
        : "Paket "+paket+" ("+masaAktifText(paket)+") dengan template "+opt.dataset.nama+
          (opt.dataset.tanpaWajah==="1"?" (Koleksi Tanpa Wajah, tanpa foto mempelai)":"")+
          ", sudah cocok. Fitur di atas paket "+paket+" terkunci. Masa aktif berlaku setelah melakukan pembayaran; selama masih memilih atau mengedit, hitung mundurnya belum berjalan.";
    }
    if(naik){
      naik.hidden = !terkunci;
      naik.textContent = terkunci ? "Naik ke " + opt.dataset.paket + " untuk memakai template ini" : "Naik paket";
      naik.dataset.paket = terkunci ? opt.dataset.paket : "";
    }
    tplSelect.setAttribute("aria-invalid", terkunci ? "true" : "false");
  }
  document.getElementById("fUpgradePaket").addEventListener("click", function(){
    if(!this.dataset.paket) return;
    paketSelect.value = paketValue(this.dataset.paket);
    selaraskanPaketTemplate("paket");
  });
  tplSelect.addEventListener("change", function(){ selaraskanPaketTemplate("template"); });
  paketSelect.addEventListener("change", function(){ selaraskanPaketTemplate("paket"); });
  selaraskanPaketTemplate("paket");
  (function(){
    var pilih=new URLSearchParams(window.location.search).get("pilih");
    if(!pilih) return;
    for(var i=0;i<TEMPLATES.length;i++) if(TEMPLATES[i].id===pilih){
      paketSelect.value=paketValue(TEMPLATES[i].paket);
      pilihTemplate(i,false);
      try{ localStorage.setItem("tepiankasih-template-pilihan-v1",
        JSON.stringify({templateId:TEMPLATES[i].id,at:Date.now()})); }catch(e){}
      break;
    }
  })();

  /* ---------- pratinjau ---------- */
  var overlay = document.getElementById("overlay");
  var inv = document.getElementById("inv");
  var currentTpl = 3, lastFocus = null, cdTimer = null;

  /* tanggal contoh yang sama: Minggu, 14 Februari 2027 pukul 08.00 */
  var target = new Date(2027,1,14,8,0,0,0);
  var HARI=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
  var BULAN=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  var tglPanjang = HARI[target.getDay()]+", "+target.getDate()+" "+BULAN[target.getMonth()]+" "+target.getFullYear();
  document.getElementById("invDate").textContent =
    (HARI[target.getDay()]+" · "+target.getDate()+" "+BULAN[target.getMonth()]+" "+target.getFullYear()).toUpperCase();
  document.getElementById("invAkad").textContent = tglPanjang+" · 08.00 WIB";
  document.getElementById("invResepsi").textContent = tglPanjang+" · 11.00 sampai 13.00 WIB";
  function tickCountdown(){
    var diff = Math.max(0, target - new Date());
    var d = Math.floor(diff/864e5), h = Math.floor(diff/36e5)%24,
        m = Math.floor(diff/6e4)%60, s = Math.floor(diff/1e3)%60;
    /* angka hari di landing sama persis dengan hitung mundur undangan */
    document.getElementById("bentoDays").textContent = d;
    document.getElementById("cdD").textContent = d;
    document.getElementById("cdH").textContent = h;
    document.getElementById("cdM").textContent = m;
    document.getElementById("cdS").textContent = s;
  }

  tickCountdown();
  setInterval(tickCountdown, 1000);
  var contohLevel = 2;
  function terapkanKunciContoh(level, paket){
    contohLevel = level;
    document.querySelectorAll("#invFeatures .feat").forEach(function(f){
      var needLevel = +f.dataset.level;
      var terkunci = needLevel > level;
      var needPaket = needLevel >= 3 ? "Emas" : "Perak";
      f.hidden = false;
      f.classList.toggle("terkunci", terkunci);
      f.querySelectorAll("button").forEach(function(btn){
        if(!btn.classList.contains("feat-upgrade")) btn.disabled = terkunci;
      });
      var lama = f.querySelector(".feat-lock");
      if(lama) lama.remove();
      if(terkunci){
        var judul = f.querySelector("h4") ? f.querySelector("h4").textContent.replace(/Contoh$/,"").trim() : "Fitur ini";
        var lock = document.createElement("div");
        lock.className = "feat-lock";
        lock.innerHTML = "<span>" + judul + " terkunci di paket " + paket + ". Butuh paket " + needPaket + ".</span>" +
          '<button class="feat-btn feat-upgrade" type="button">Naik ke ' + needPaket + "</button>";
        lock.querySelector(".feat-upgrade").addEventListener("click", function(){
          paketSelect.value = paketValue(needPaket);
          tplSelect.selectedIndex = currentTpl;
          selaraskanPaketTemplate("paket");
          closePreview();
          document.getElementById("pesan").scrollIntoView({behavior:"smooth",block:"start"});
        });
        f.appendChild(lock);
      }
    });
  }
  function openPreview(i, opener){
    window.location.href = "assets/demo.html?template=" + TEMPLATES[i].id;
    return;
    currentTpl = i; lastFocus = opener || null;
    var t = TEMPLATES[i];
    document.getElementById("previewTitle").textContent = "Contoh: " + t.nama;
    var tag = document.getElementById("previewTag");
    tag.className = "paket-tag tag-" + t.paket.toLowerCase();
    inv.style.setProperty("--inv-bg", t.bg);
    inv.style.setProperty("--inv-ink", t.ink);
    inv.style.setProperty("--inv-accent", t.accent);
    inv.style.setProperty("--inv-soft", t.soft);
    inv.querySelector(".inv-cover .pattern").style.cssText = polaCSS(t);
    tag.textContent = t.paket + (t.tanpaWajah ? " · Tanpa Wajah" : "");
    /* fitur contoh mengikuti paket template ini */
    var level = t.paket==="Emas" ? 3 : t.paket==="Perak" ? 2 : 1;
    document.getElementById("invPaketLabel").textContent =
      "Paket " + t.paket + " · " + masaAktifText(t.paket) + " setelah pembayaran lunas";
    document.getElementById("galeriCaption").textContent =
      "Hingga " + (level===3 ? 80 : level===2 ? 30 : 12) + " foto prewedding tampil penuh layar.";
    terapkanKunciContoh(level, t.paket);
    document.getElementById("invWatermark").hidden = level >= 3;
    document.getElementById("invFeatures").classList.remove("tanpa-foto");
    var tfBtn = document.getElementById("tanpaFotoBtn");
    tfBtn.setAttribute("aria-pressed","false");
    tfBtn.textContent = "Aktifkan mode tanpa foto";
    stopGulir();
    overlay.classList.add("show");
    document.body.style.overflow = "hidden";
    tickCountdown();
    cdTimer = setInterval(tickCountdown, 1000);
    document.getElementById("closePreview").focus();
  }
  function closePreview(){
    stopGulir();
    if(typeof stopMusikContoh==="function") stopMusikContoh();
    overlay.classList.remove("show");
    document.body.style.overflow = "";
    if(cdTimer){ clearInterval(cdTimer); cdTimer = null; }
    if(lastFocus) lastFocus.focus();
  }
  terapkanKunciContoh(2, "Perak");
  document.getElementById("closePreview").addEventListener("click", closePreview);
  document.getElementById("previewBack").addEventListener("click", closePreview);
  document.getElementById("previewPick").addEventListener("click", function(){
    closePreview(); pilihTemplate(currentTpl, true);
  });
  overlay.addEventListener("click", function(e){ if(e.target===overlay) closePreview(); });
  document.addEventListener("keydown", function(e){
    if(!overlay.classList.contains("show")) return;
    if(e.key==="Escape"){ closePreview(); return; }
    if(e.key!=="Tab") return;
    var focusables=Array.prototype.filter.call(
      overlay.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled])'),
      function(el){ return el.offsetParent!==null; });
    if(!focusables.length) return;
    var first=focusables[0],last=focusables[focusables.length-1];
    if(e.shiftKey&&document.activeElement===first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey&&document.activeElement===last){ e.preventDefault(); first.focus(); }
  });


  /* ---------- menu garis tiga di lebar sempit ---------- */
  var navToggle = document.getElementById("navToggle");
  var navMenu = document.getElementById("navMenu");
  function setMenu(open){
    navMenu.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navToggle.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
  }
  navToggle.addEventListener("click", function(){
    setMenu(!navMenu.classList.contains("open"));
  });
  navMenu.querySelectorAll("a").forEach(function(link){
    link.addEventListener("click", function(){ setMenu(false); });
  });
  document.addEventListener("click", function(e){
    if(navMenu.classList.contains("open") && !e.target.closest("header")) setMenu(false);
  });
  document.addEventListener("keydown", function(e){
    if(e.key==="Escape" && navMenu.classList.contains("open")){
      setMenu(false);
      navToggle.focus();
    }
  });
  window.addEventListener("resize", function(){
    if(window.innerWidth > 1100 && navMenu.classList.contains("open")) setMenu(false);
  });

  /* ---------- interaksi bento & fitur contoh ---------- */
  var doorBtn = document.getElementById("doorBtn");
  doorBtn.addEventListener("click", function(){
    var card = document.getElementById("cardTransisi");
    var open = card.classList.toggle("open");
    doorBtn.setAttribute("aria-pressed", open ? "true" : "false");
    doorBtn.textContent = open ? "Tutup gerbangnya" : "Coba buka gerbangnya";
  });
  document.getElementById("detailDemo").addEventListener("click", function(){
    openPreview(7, this); /* Anyaman Songket, paket Perak */
  });

  var musikBtn = document.getElementById("musikBtn");
  var musikCtx=null,musikTimer=null,musikIdx=0;
  var musikNotes=[392,440,523.25,587.33,523.25,440];
  function stopMusikContoh(){
    if(musikTimer) clearInterval(musikTimer);
    musikTimer=null;
    document.getElementById("musikRow").classList.remove("playing");
    musikBtn.setAttribute("aria-pressed","false");
    musikBtn.textContent="Putar";
  }
  musikBtn.addEventListener("click", function(){
    if(musikTimer){ stopMusikContoh(); return; }
    var AC=window.AudioContext||window.webkitAudioContext;
    if(!AC){ musikBtn.textContent="Putar"; return; }
    if(!musikCtx) musikCtx=new AC();
    if(musikCtx.state==="suspended") musikCtx.resume();
    function note(){
      var osc=musikCtx.createOscillator(),gain=musikCtx.createGain();
      osc.type="triangle"; osc.frequency.value=musikNotes[musikIdx%musikNotes.length]; musikIdx++;
      gain.gain.setValueAtTime(0.0001,musikCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.1,musikCtx.currentTime+0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001,musikCtx.currentTime+0.48);
      osc.connect(gain); gain.connect(musikCtx.destination);
      osc.start(); osc.stop(musikCtx.currentTime+0.5);
    }
    document.getElementById("musikRow").classList.add("playing");
    musikBtn.setAttribute("aria-pressed","true");
    musikBtn.textContent="Jeda";
    note(); musikTimer=setInterval(note,540);
  });

  document.querySelectorAll(".rsvp-btn").forEach(function(btn){
    btn.addEventListener("click", function(){
      document.querySelectorAll(".rsvp-btn").forEach(function(b){
        b.setAttribute("aria-pressed", b===btn ? "true" : "false");
      });
      document.getElementById("rsvpStatus").textContent =
        btn.dataset.rsvp === "Hadir"
          ? "Terima kasih, kehadiran Bapak Ahmad & Keluarga tercatat. Sampai jumpa di hari bahagia."
          : "Terima kasih sudah memberi kabar. Doa Bapak/Ibu tetap sampai kepada kedua mempelai.";
    });
  });

  document.getElementById("salinRekening").addEventListener("click", function(){
    var teks = "Contoh amplop digital TepianKasih, bukan nomor rekening asli.";
    var status = document.getElementById("amplopStatus");
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(teks).then(
        function(){ status.textContent = "Tersalin, ini hanya contoh, jangan dipakai untuk transfer ya."; },
        function(){ status.textContent = "Ini hanya contoh tampilan, bukan nomor asli."; });
    } else {
      status.textContent = "Ini hanya contoh tampilan, bukan nomor asli.";
    }
  });

  var konfirmasiBtn = document.getElementById("konfirmasiBtn");
  konfirmasiBtn.addEventListener("click", function(){
    var on = konfirmasiBtn.getAttribute("aria-pressed") !== "true";
    konfirmasiBtn.setAttribute("aria-pressed", on ? "true" : "false");
    document.getElementById("konfirmasiStatus").textContent = on
      ? "Terima kasih, konfirmasi kiriman Bapak/Ibu sudah diteruskan ke mempelai."
      : "";
  });

  document.querySelectorAll(".wish-btn").forEach(function(btn){
    btn.addEventListener("click", function(){
      var li = btn.closest("li");
      var nama = li.querySelector("span").textContent;
      var on = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.textContent = on ? "Kalian pilih ini" : "Pilih ini";
      li.classList.toggle("sudah", on);
      document.getElementById("wishStatusPreview").textContent = on
        ? nama + " ditandai atas nama Bapak Ahmad & Keluarga, tamu lain tidak akan memilih yang sama."
        : "";
    });
  });

  document.getElementById("videoBtn").addEventListener("click", function(){
    document.getElementById("videoStatus").textContent =
      "Ini panel contoh. Di undangan asli, video prewedding kalian diputar langsung di sini.";
  });
  document.getElementById("siaranBtn").addEventListener("click", function(){
    if(contohLevel < 3){ document.getElementById("siaranStatus").textContent = "Siaran langsung terkunci di paket ini. Butuh paket Emas."; return; }
    document.getElementById("siaranStatus").textContent =
      "Ini contoh. Di undangan Emas asli, tombol ini membuka tautan siaran langsung acara.";
  });

  var tanpaFotoBtn = document.getElementById("tanpaFotoBtn");
  tanpaFotoBtn.addEventListener("click", function(){
    if(contohLevel < 3) return;
    var on = document.getElementById("invFeatures").classList.toggle("tanpa-foto");
    tanpaFotoBtn.setAttribute("aria-pressed", on ? "true" : "false");
    tanpaFotoBtn.textContent = on ? "Tampilkan foto lagi" : "Aktifkan mode tanpa foto";
  });

  document.getElementById("kalenderBtn").addEventListener("click", function(){
    function pad(n){ return (n<10?"0":"")+n; }
    function stamp(d){
      return d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+"T"+pad(d.getHours())+pad(d.getMinutes())+"00";
    }
    var selesai = new Date(target.getTime() + 5*36e5);
    var ics = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//TepianKasih//Contoh Undangan//ID",
      "BEGIN:VEVENT","UID:contoh-aisyah-rizky@tepiankasih","DTSTART:"+stamp(target),
      "DTEND:"+stamp(selesai),"SUMMARY:Pernikahan Aisyah & Rizky (contoh)",
      "LOCATION:Gedung Serbaguna Tepian Kapuas, Sambas","END:VEVENT","END:VCALENDAR"].join("\r\n");
    var blob = new Blob([ics], {type:"text/calendar;charset=utf-8"});
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "pernikahan-aisyah-rizky.ics";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 2000);
    document.getElementById("petaStatus").textContent = "Berkas kalender contoh terunduh, tinggal dibuka untuk menyimpan tanggalnya.";
  });
  document.getElementById("petaBtn").addEventListener("click", function(){
    document.getElementById("petaStatus").textContent =
      "Membuka petunjuk arah ke Gedung Serbaguna Tepian Kapuas, Sambas di tab baru.";
    window.open("https://www.google.com/maps/search/?api=1&query="+
      encodeURIComponent("Gedung Serbaguna Tepian Kapuas, Sambas"),"_blank","noopener");
  });

  var gulirTimer = null;
  var gulirBtn = document.getElementById("gulirBtn");
  var previewScroll = document.querySelector(".preview-scroll");
  function stopGulir(){
    if(gulirTimer){ clearInterval(gulirTimer); gulirTimer = null; }
    if(gulirBtn){
      gulirBtn.setAttribute("aria-pressed","false");
      gulirBtn.textContent = "Mulai gulir otomatis";
    }
  }
  gulirBtn.addEventListener("click", function(){
    if(gulirTimer){ stopGulir(); return; }
    gulirBtn.setAttribute("aria-pressed","true");
    gulirBtn.textContent = "Berhenti menggulir";
    gulirTimer = setInterval(function(){
      previewScroll.scrollTop += 1;
      if(previewScroll.scrollTop + previewScroll.clientHeight >= previewScroll.scrollHeight - 2) stopGulir();
    }, 24);
  });
  ["wheel","touchstart"].forEach(function(ev){
    previewScroll.addEventListener(ev, function(){ if(gulirTimer) stopGulir(); }, {passive:true});
  });

  /* ---------- marquee ---------- */
  var kata = ["Link Khusus Nama Tamu Perak","Kabar Kehadiran & Ucapan","Amplop Digital & QRIS","Rekap Kabar Kehadiran","Daftar Kado Anti-Dobel","Koleksi Tanpa Wajah","Musik Latar","Hitung Mundur"];
  var seg = kata.map(function(k){ return "<span>"+k+" <i>✦</i></span>"; }).join("");
  document.getElementById("marqueeTrack").innerHTML = seg + seg;

  /* ---------- form pesanan ---------- */
  var form = document.getElementById("orderForm");
  var result = document.getElementById("result");
  var resultText = document.getElementById("resultText");
  var copyStatus = document.getElementById("copyStatus");

  function val(id){
    var v=document.getElementById(id).value.trim();
    return window.TepianKasih&&window.TepianKasih.tanpaPisahPanjang
      ?window.TepianKasih.tanpaPisahPanjang(v):v;
  }
  function check(id, errId){
    var ok = val(id).length > 0;
    document.getElementById(errId).classList.toggle("show", !ok);
    document.getElementById(id).setAttribute("aria-invalid", ok ? "false" : "true");
    return ok;
  }
  ["fNama","fKontak","fPria","fWanita"].forEach(function(id){
    document.getElementById(id).addEventListener("input", function(){
      document.getElementById("e"+id.slice(1)).classList.remove("show");
    });
  });

  var pesananSudahDibuat=false;
  var tandaPesananTerakhir="";
  function bangunTeksPesanan(simpan){
    var e={preventDefault:function(){}};
    var optAwal = tplSelect.options[tplSelect.selectedIndex];
    if(optAwal && RANK_PAKET[optAwal.dataset.paket] > RANK_PAKET[paketTerpilih()]){
      selaraskanPaketTemplate("template");
      if(simpan) document.getElementById("fUpgradePaket").focus();
      return false;
    }
    var ok = [check("fNama","eNama"), check("fKontak","eKontak"), check("fPria","ePria"), check("fWanita","eWanita")];
    if(ok.indexOf(false) !== -1){
      if(!simpan) return false;
      var firstBad = ["fNama","fKontak","fPria","fWanita"][ok.indexOf(false)];
      document.getElementById(firstBad).focus();
      return;
    }
    var tgl = val("fTanggal");
    var tglTeks = "Belum ditentukan";
    if(tgl){
      var d = new Date(tgl + "T00:00:00");
      if(!isNaN(d)) tglTeks = HARI[d.getDay()]+", "+d.getDate()+" "+BULAN[d.getMonth()]+" "+d.getFullYear();
    }
    var baris = [
      "Halo TepianKasih, saya ingin memesan undangan digital.",
      "",
      "Nama pemesan : " + val("fNama"),
      "Kontak pemesan : " + val("fKontak"),
      "Mempelai pria : " + val("fPria"),
      "Mempelai wanita : " + val("fWanita"),
      "Tanggal acara : " + tglTeks,
      "Kota acara : " + (val("fKota") || "-"),
      "Paket : " + paketSelect.value + " · " + masaAktifText(paketTerpilih()),
      "Template : " + tplSelect.value,
      "Masa aktif : " + MASA_AKTIF[paketTerpilih()] + " bulan. Masa aktif berlaku setelah melakukan pembayaran; hitung mundur mulai setelah pembayaran ditandai lunas."
    ];
    if(val("fCatatan")) baris.push("Catatan : " + val("fCatatan"));
    baris.push("", "Mohon info langkah berikutnya. Terima kasih.");
    resultText.value = baris.join("\n");
    if(simpan&&tandaPesananTerakhir===resultText.value){
      /* isian sama persis dengan pesanan sebelumnya: jangan buat dobel */
      result.classList.add("show");
      copyStatus.textContent="Pesanan dengan isian yang sama sudah tercatat, tidak dibuat dobel. Ubah isiannya bila ini pesanan yang berbeda.";
      result.scrollIntoView({behavior:"smooth", block:"nearest"});
      return true;
    }
    if(simpan) try{
      var optTpl = tplSelect.options[tplSelect.selectedIndex];
      var pesanan = {
        pemesan: val("fNama"), kontak: val("fKontak"), pria: val("fPria"), wanita: val("fWanita"),
        tanggal: tgl, kota: val("fKota"), catatan: val("fCatatan"),
        paket: paketSelect.value.split(/[:\u2014·]/)[0].trim(),
        templateNama: optTpl ? optTpl.dataset.nama : "",
        templatePaket: optTpl ? optTpl.dataset.paket : ""
      };
      var antre = JSON.parse(localStorage.getItem("tepiankasih-pesanan-form-v1") || "[]");
      if(!Array.isArray(antre)) antre = [];
      antre.push(pesanan);
      localStorage.setItem("tepiankasih-pesanan-form-v1", JSON.stringify(antre.slice(-20)));
      document.dispatchEvent(new CustomEvent("tepiankasih:pesanan-form"));
      tandaPesananTerakhir=resultText.value;
    }catch(err){}
    result.classList.add("show");
    if(simpan) copyStatus.textContent = "";
    pesananSudahDibuat=true;
    if(simpan) result.scrollIntoView({behavior:"smooth", block:"nearest"});
    return true;
  }
  form.addEventListener("submit", function(e){
    e.preventDefault();
    bangunTeksPesanan(true);
  });
  /* teks pesanan selalu mengikuti isian terbaru, tidak basi */
  form.addEventListener("input", function(){
    copyStatus.textContent="";
    if(pesananSudahDibuat && !(val("fNama") && val("fKontak") && val("fPria") && val("fWanita")))
      resultText.value="";
    if(pesananSudahDibuat && val("fNama") && val("fKontak") && val("fPria") && val("fWanita")){
      var optCek=tplSelect.options[tplSelect.selectedIndex];
      if(!(optCek && RANK_PAKET[optCek.dataset.paket] > RANK_PAKET[paketTerpilih()]))
        bangunTeksPesanan(false);
    }
  });
  form.addEventListener("change", function(){
    if(pesananSudahDibuat) form.dispatchEvent(new Event("input",{bubbles:true}));
  });
  function teksPesananTerbaru(){
    /* selalu bangun ulang dari isian form terbaru supaya tidak ada teks basi
       yang terkirim, tersalin, atau terunduh */
    if(!pesananSudahDibuat){ copyStatus.textContent="Buat teks pesanannya dulu ya."; return false; }
    if(!bangunTeksPesanan(false)){
      copyStatus.textContent="Isian form belum lengkap atau template terkunci di paket terpilih, jadi teks lama tidak dikirim. Periksa formnya dulu ya.";
      return false;
    }
    return true;
  }
  document.getElementById("kirimAdminBtn").addEventListener("click", function(){
    if(!teksPesananTerbaru()) return;
    var nomor=window.TepianKasih&&window.TepianKasih.getAdminWhatsapp?window.TepianKasih.getAdminWhatsapp():"";
    if(nomor){
      window.open("https://wa.me/"+nomor+"?text="+encodeURIComponent(resultText.value),"_blank","noopener");
      copyStatus.textContent="WhatsApp admin dibuka dengan teks pesananmu ✓";
    }else{
      document.getElementById("copyBtn").click();
      copyStatus.textContent="Nomor WhatsApp admin belum diatur di contoh ini, jadi teks pesanan disalin. Kirimkan ke kontak admin yang kamu terima ya.";
    }
  });

  document.getElementById("copyBtn").addEventListener("click", function(){
    if(!teksPesananTerbaru()) return;
    function done(){ copyStatus.textContent = "Tersalin ✓"; }
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(resultText.value).then(done, function(){ fallback(); });
    } else fallback();
    function fallback(){
      resultText.focus(); resultText.select();
      try{ document.execCommand("copy"); done(); }
      catch(err){ copyStatus.textContent = "Salin manual dari kotak teks di atas ya."; }
    }
  });

  document.getElementById("downloadBtn").addEventListener("click", function(){
    if(!teksPesananTerbaru()) return;
    var blob = new Blob([resultText.value], {type:"text/plain;charset=utf-8"});
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "pesanan-tepiankasih.txt";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 2000);
  });

  /* ---------- reveal & tahun ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduce || !("IntersectionObserver" in window)){
    document.querySelectorAll(".rv").forEach(function(el){ el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){ en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, {threshold:.12});
    document.querySelectorAll(".rv").forEach(function(el){ io.observe(el); });
  }
})();

(function(){
  "use strict";
  /* Rute lama di root tidak lagi merender dashboard atau admin di index.
     Index khusus landing, jadi arahkan ke file halamannya masing masing.
     Link Khusus tamu (?u=...) tetap dibuka sebagai undangan tamu. */
  function legacyRoute(){
    var params=new URLSearchParams(window.location.search);
    if(params.get("u")||params.get("d")||params.get("undangan")) return false;
    var hash=String(window.location.hash||"").replace(/^#\/?/,"").replace(/\/+$/,"").toLowerCase();
    if(hash==="dashboard"||hash==="dashboard-user"){
      window.location.replace("assets/dashboard.html");
      return true;
    }
    if(hash==="admin"){
      window.location.replace("assets/admin.html");
      return true;
    }
    return false;
  }
  if(legacyRoute()) return;
  window.addEventListener("hashchange",legacyRoute);
  var TK=window.TepianKasih;
  var btn=document.getElementById("navLoginBtn");
  if(!TK||!btn) return;
  function renderNavLogin(){
    var account=TK.currentAccount();
    if(account){
      btn.innerHTML='<span class="ud-avatar" aria-hidden="true">'+TK.esc(account.initial)+'</span><span>Dashboard</span>';
      btn.setAttribute("aria-label","Buka dashboard undangan "+account.name);
    }else{
      btn.innerHTML='<svg class="google-g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg><span>Login Google</span>';
      btn.setAttribute("aria-label","Login Google contoh");
    }
    btn.removeAttribute("aria-haspopup");
  }
  btn.addEventListener("click",function(){
    window.location.href="assets/dashboard.html";
  });
  document.addEventListener("tepiankasih:state-diganti",renderNavLogin);
  window.addEventListener("pageshow",renderNavLogin);
  renderNavLogin();
})();
