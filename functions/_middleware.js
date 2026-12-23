/* ============================================================
   Link undangan dan preview link per pasangan (WhatsApp,
   Telegram, dll).

   Berkas ini adalah Cloudflare Pages Function. Di proyek live
   (tepiankasih.pages.dev) berkas ini harus ditaruh di:
       functions/_middleware.js
   di akar proyek deploy, sejajar dengan index.html. Di folder
   preview ini ia disimpan di assets/functions/ supaya ikut
   terbawa, lalu disalin ke akar saat deploy.

   Bentuk link:
     link utama semua paket   /aisyah-rizky
     Link Khusus Perak/Emas   /aisyah-rizky=bapak-andi-dan-keluarga
   Perunggu hanya boleh link utama. Tambahan nama tamu yang
   dipaksakan pada Perunggu, contoh
   /aisyah-rizky=bapak-andi-dan-keluarga, langsung dibalas
   halaman 404 dari server, undangannya tidak ditampilkan.
   Link lama /?undangan=<slug> dan /?u=<isi terbawa> tetap
   dibuka; tambahan nama tamu pada Perunggu di link lama juga
   langsung 404.

   Saat link dibagikan, aplikasi chat mengambil halaman ini dari
   server sebelum JavaScript jalan, jadi nama mempelai dan foto
   sampul ditulis ke meta Open Graph dari server. Fungsi ini
   membaca undangan terbit dari database (aturan keamanan
   database hanya mengizinkan undangan yang sudah terbit, lunas,
   dan masa aktifnya belum habis).
   ============================================================ */

const SUPABASE_URL = "https://osvmjzousbabjvnfdhpf.supabase.co";
/* Kunci publik (publishable), sama dengan yang dipakai web.
   Akses data tetap dijaga aturan keamanan di database. */
const SUPABASE_KEY = "sb_publishable_3TGn1xyJu_XVy89Pty6fwg_pomIGCQn";
const GAMBAR_UMUM = "https://res.cloudinary.com/b8dp67qx/image/upload/v1798025403/tepiankasih/lwqgvqiy6nuz5eg5zjzh.jpg";
const SEGMEN_CADANGAN = new Set(["", "index.html", "404.html", "assets",
  "masuk", "daftar", "dashboard", "admin", "mitra", "demo",
  "lupa-kata-sandi", "favicon.svg", "robots.txt", "sitemap.xml"]);

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

function namaPendek(v) {
  const s = String(v || "").trim();
  return s ? s.split(/\s+/)[0] : "";
}

function tanggalIndonesia(v) {
  const m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return "";
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (isNaN(d)) return "";
  return HARI[d.getUTCDay()] + ", " + (+m[3]) + " " + BULAN[+m[2] - 1] + " " + m[1];
}

function slugSederhana(v) {
  return String(v || "").toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/* bapak-andi-dan-keluarga menjadi Bapak Andi dan Keluarga */
function namaDariSlugTamu(slugTamu) {
  const kecil = new Set(["dan", "di", "ke", "dari", "untuk", "bin", "binti"]);
  return String(slugTamu || "").split("-").filter(Boolean).map((kata, i) =>
    i > 0 && kecil.has(kata) ? kata : kata.charAt(0).toUpperCase() + kata.slice(1)
  ).join(" ").slice(0, 120);
}

/* Alamat satu segmen seperti /aisyah-rizky atau
   /aisyah-rizky=bapak-andi-dan-keluarga. Alamat berkas dan
   halaman bawaan situs bukan link undangan. */
function linkUtamaDariAlamat(pathname) {
  const segmen = pathname.split("/").filter((s) => s !== "");
  if (segmen.length !== 1) return null;
  let mentah = segmen[0];
  try { mentah = decodeURIComponent(mentah); } catch (e) { /* pakai apa adanya */ }
  const pisah = mentah.indexOf("=");
  const slug = (pisah >= 0 ? mentah.slice(0, pisah) : mentah).trim().toLowerCase();
  if (!slug || SEGMEN_CADANGAN.has(slug) ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  const sisa = pisah >= 0 ? mentah.slice(pisah + 1).trim() : "";
  const slugTamu = sisa ? (slugSederhana(sisa) || "tamu") : "";
  return { slug, slugTamu, namaTamu: slugTamu ? namaDariSlugTamu(slugTamu) : "" };
}

/* Foto sampul dijadikan ukuran preview 1200x630 lewat Cloudinary
   supaya ringan diambil aplikasi chat. */
function gambarPreview(url, asal) {
  const s = String(url || "").trim();
  if (!/^https:\/\//i.test(s)) return GAMBAR_UMUM;
  const m = s.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/);
  if (m) {
    /* Buang pengaturan ukuran lama bila ada, lalu pasang ukuran preview. */
    const sisa = m[2].replace(/^[^/]*[_][^/]*\//, "");
    return m[1] + "c_fill,w_1200,h_630,g_auto,f_jpg,q_auto:good/" + sisa;
  }
  return s;
}

function pulihkanFoto(v) {
  const s = String(v || "");
  if (/^~tepiankasih\/[A-Za-z0-9_\-.]+$/.test(s))
    return "https://res.cloudinary.com/b8dp67qx/image/upload/" + s.slice(1);
  return s;
}

/* Isi undangan dari slug, dibaca dari database. Hasil kosong
   berarti undangan tidak terbaca tamu: belum terbit, belum
   lunas, masa aktif habis, atau slugnya memang tidak ada.
   Galat jaringan dibedakan supaya link yang sah tidak ikut
   menjadi 404 hanya karena database sesaat tidak menjawab. */
async function dariDatabase(slug) {
  const q = SUPABASE_URL + "/rest/v1/undangan?slug=eq." +
    encodeURIComponent(slug) +
    "&select=content,gallery,published,payment,active_ends_at,paket&limit=1";
  let res;
  try {
    res = await fetch(q, {
      headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY },
      cf: { cacheTtl: 300, cacheEverything: true }
    });
  } catch (e) {
    return { galat: true };
  }
  if (!res.ok) return { galat: true };
  const rows = await res.json().catch(() => null);
  if (!Array.isArray(rows)) return { galat: true };
  const row = rows[0];
  if (!row || !row.published || row.payment !== "dibayar") return null;
  if (row.active_ends_at && new Date(row.active_ends_at) < new Date()) return null;
  const c = row.content || {};
  const galeri = Array.isArray(row.gallery) ? row.gallery : [];
  return {
    paket: row.paket || "Perunggu",
    wanita: namaPendek(c.brideShort) || namaPendek(c.bride),
    pria: namaPendek(c.groomShort) || namaPendek(c.groom),
    tanggal: tanggalIndonesia(c.akadDate),
    foto: c.noPhoto ? "" : (c.coverPhoto || galeri[0] || "")
  };
}

/* Isi undangan dari link lama (?u=...), nama dan foto terbawa di alamat. */
function dariAlamat(u) {
  try {
    let b64 = String(u || "").replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    const payload = JSON.parse(decodeURIComponent(escape(atob(b64))));
    const diff = Array.isArray(payload)
      ? (payload[5] && typeof payload[5] === "object" ? payload[5] : {})
      : (payload && payload.c && typeof payload.c === "object" ? payload.c : {});
    return {
      wanita: namaPendek(diff.bs) || namaPendek(diff.b),
      pria: namaPendek(diff.gs) || namaPendek(diff.g),
      tanggal: tanggalIndonesia(diff.ad),
      foto: diff.np ? "" : pulihkanFoto(diff.cp || "")
    };
  } catch (e) {
    return null;
  }
}

async function ambilBerkas(context, url, jalur) {
  const tujuan = new URL(jalur, url.origin);
  if (context.env && context.env.ASSETS && context.env.ASSETS.fetch)
    return context.env.ASSETS.fetch(new Request(tujuan));
  return context.next(new Request(tujuan));
}

/* Balasan 404 betulan dengan halaman 404 TepianKasih, bukan
   pengalihan, supaya alamat paksaannya memang tidak ditemukan. */
async function halaman404(context, url) {
  try {
    const berkas = await ambilBerkas(context, url, "/404.html");
    if (berkas && berkas.ok) {
      const headers = new Headers(berkas.headers);
      headers.set("content-type", "text/html; charset=utf-8");
      headers.set("cache-control", "no-store");
      headers.delete("content-length");
      return new Response(berkas.body, { status: 404, headers });
    }
  } catch (e) { /* jatuh ke balasan polos di bawah */ }
  return new Response("Halaman tidak ditemukan.", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }
  });
}

function pasangPreview(response, url, info, namaTamu, pakaiBase) {
  const tipe = response.headers.get("content-type") || "";
  if (!tipe.includes("text/html")) return response;
  let penulis = new HTMLRewriter();
  if (pakaiBase) {
    /* Alamat link utama bukan di akar, jadi berkas gaya dan
       script yang ditulis relatif harus berangkat dari akar. */
    penulis = penulis.on("head", {
      element(el) { el.prepend('<base href="/">', { html: true }); }
    });
  }
  if (!info || (!info.wanita && !info.pria)) return penulis.transform(response);

  const pasangan = [info.wanita, info.pria].filter(Boolean).join(" & ");
  const judul = "Undangan Pernikahan " + pasangan;
  const deskripsi =
    (namaTamu ? "Kepada Yth. " + namaTamu + ". " : "") +
    "Undangan online pernikahan " + pasangan +
    (info.tanggal ? " pada " + info.tanggal : "") +
    ". Buka untuk melihat waktu dan tempat acara, serta menyampaikan kabar kehadiran.";
  const gambar = gambarPreview(info.foto, url.origin);
  const alamat = url.origin + url.pathname + url.search;

  const gantiMeta = (nilai) => ({
    element(el) { el.setAttribute("content", nilai); }
  });
  return penulis
    .on('meta[property="og:title"]', gantiMeta(judul))
    .on('meta[property="og:description"]', gantiMeta(deskripsi))
    .on('meta[property="og:url"]', gantiMeta(alamat))
    .on('meta[property="og:image"]', gantiMeta(gambar))
    .on('meta[name="twitter:title"]', gantiMeta(judul))
    .on('meta[name="twitter:description"]', gantiMeta(deskripsi))
    .on('meta[name="twitter:image"]', gantiMeta(gambar))
    .on('meta[name="description"]', gantiMeta(deskripsi))
    .on("title", {
      element(el) { el.setInnerContent(judul + " | TepianKasih"); }
    })
    .transform(response);
}

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  if (request.method !== "GET" && request.method !== "HEAD") {
    return context.next();
  }
  const utama = linkUtamaDariAlamat(url.pathname);
  const halamanUtama = url.pathname === "/" || url.pathname === "/index.html";
  const slug = url.searchParams.get("undangan") || (utama ? utama.slug : "");
  const terbawa = url.searchParams.get("u") || "";
  if (!utama && (!halamanUtama || (!slug && !terbawa))) {
    return context.next();
  }

  const slugTamu = (utama && utama.slugTamu) ||
    slugSederhana(url.searchParams.get("tamu") || "");
  const namaTamu = (url.searchParams.get("nama") || "").trim().slice(0, 80) ||
    (utama ? utama.namaTamu : "") ||
    (slugTamu ? namaDariSlugTamu(slugTamu) : "");
  /* Nama tamu khusus bisa dipaksakan lewat tambahan =nama di
     alamat utama maupun lewat parameter link lama. */
  const khusus = !!(slugTamu || namaTamu);

  let info = null;
  if (slug) info = await dariDatabase(slug);
  else if (terbawa) info = dariAlamat(terbawa);

  /* Perunggu hanya link utama: tambahan nama tamu langsung 404.
     Link khusus yang undangannya tidak terbaca tamu juga 404,
     sama seperti alamat yang memang tidak ada. */
  if (khusus && slug && !(info && info.galat) &&
      (!info || info.paket === "Perunggu")) {
    return halaman404(context, url);
  }

  const infoPreview = info && !info.galat ? info : null;
  if (utama) {
    /* Link utama disajikan dari halaman undangan yang sama
       tanpa mengubah alamat yang dibagikan. */
    const response = await ambilBerkas(context, url, "/index.html");
    return pasangPreview(response, url, infoPreview, namaTamu, true);
  }
  const response = await context.next();
  if (!infoPreview) return response;
  return pasangPreview(response, url, infoPreview, namaTamu, false);
}
