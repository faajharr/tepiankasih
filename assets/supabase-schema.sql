-- ============================================================
-- TepianKasih, struktur database Supabase
-- Proyek: tepiankasih, region Singapura (ap-southeast-1)
-- Jalankan sekali di Supabase Dashboard, menu SQL Editor.
-- Berkas ini tidak berisi kunci apa pun. Kunci rahasia dan kata
-- sandi database tidak pernah ditaruh di web.
-- Isi tabel: user, undangan, tamu, kabar kehadiran, pembayaran,
-- mitra, komisi, pesanan bantuan admin, dan pesan bantuan.
-- Foto tidak disimpan di sini, hanya URL foto Cloudinary.
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- mitra ----------
-- kode adalah ID mitra yang tampil di link promosi, contoh
-- tepiankasih.id/?mitra=TK-SARI. Kolom mitra_id di tabel lain
-- mengacu ke kode ini dan boleh kosong untuk pembeli dari link biasa.
create table if not exists public.mitra (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  nama text not null,
  jenis text not null default 'Teman TepianKasih'
    check (jenis in ('Mitra penyedia pernikahan', 'Teman TepianKasih')),
  whatsapp text not null default '',
  kota text not null default '',
  email text not null default '',
  tujuan_pencairan text not null default '',
  nomor_pencairan text not null default '',
  status text not null default 'menunggu'
    check (status in ('menunggu', 'disetujui', 'ditolak', 'nonaktif')),
  komisi_persen numeric(5,2) not null default 20,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- user ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  full_name text not null default '',
  whatsapp text not null default '',
  role text not null default 'user' check (role in ('user', 'admin', 'mitra')),
  mitra_id text references public.mitra(kode) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- undangan ----------
create table if not exists public.undangan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  mitra_id text references public.mitra(kode) on delete set null,
  slug text not null unique,
  template_id text not null default 'klasik-putih-emas',
  paket text not null default 'Perunggu'
    check (paket in ('Perunggu', 'Perak', 'Emas')),
  content jsonb not null default '{}'::jsonb,
  colors jsonb not null default '{}'::jsonb,
  gallery jsonb not null default '[]'::jsonb,
  payment text not null default 'belum'
    check (payment in ('belum', 'menunggu', 'dibayar')),
  published boolean not null default false,
  active_started_at timestamptz,
  active_ends_at timestamptz,
  opens integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint undangan_gallery_array check (jsonb_typeof(gallery) = 'array'),
  constraint undangan_terbit_harus_lunas
    check (published = false or payment = 'dibayar')
);

-- Batas foto mengikuti paket: Perunggu 8, Perak 16, Emas 30.
create or replace function public.cek_batas_foto()
returns trigger language plpgsql as $$
declare batas integer;
begin
  batas := case new.paket when 'Emas' then 30 when 'Perak' then 16 else 8 end;
  if jsonb_array_length(coalesce(new.gallery, '[]'::jsonb)) > batas then
    raise exception 'Galeri melebihi batas % foto paket %', batas, new.paket;
  end if;
  return new;
end $$;
drop trigger if exists undangan_batas_foto on public.undangan;
create trigger undangan_batas_foto
  before insert or update on public.undangan
  for each row execute function public.cek_batas_foto();

-- ---------- tamu ----------
create table if not exists public.tamu (
  id uuid primary key default gen_random_uuid(),
  undangan_id uuid not null references public.undangan(id) on delete cascade,
  nama text not null,
  slug text not null,
  opens integer not null default 0,
  last_opened_at timestamptz,
  created_at timestamptz not null default now(),
  unique (undangan_id, slug)
);

-- ---------- kabar kehadiran dan ucapan ----------
create table if not exists public.kabar_kehadiran (
  id uuid primary key default gen_random_uuid(),
  undangan_id uuid not null references public.undangan(id) on delete cascade,
  tamu_id uuid references public.tamu(id) on delete set null,
  nama text not null,
  status text not null default 'ragu' check (status in ('ya', 'ragu', 'tidak')),
  pesan text not null default '',
  party_size integer not null default 1 check (party_size between 1 and 20),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- pembayaran ----------
create table if not exists public.pembayaran (
  id uuid primary key default gen_random_uuid(),
  undangan_id uuid references public.undangan(id) on delete set null,
  user_id uuid references public.profiles(id) on delete set null,
  mitra_id text references public.mitra(kode) on delete set null,
  paket text not null check (paket in ('Perunggu', 'Perak', 'Emas')),
  jumlah integer not null check (jumlah >= 0),
  metode text not null default '',
  status text not null default 'belum'
    check (status in ('belum', 'menunggu', 'lunas', 'gagal')),
  bukti_url text not null default '',
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- komisi mitra, 20 persen setelah lunas ----------
create table if not exists public.komisi (
  id uuid primary key default gen_random_uuid(),
  mitra_id text not null references public.mitra(kode) on delete cascade,
  pembayaran_id uuid not null unique references public.pembayaran(id) on delete cascade,
  undangan_id uuid references public.undangan(id) on delete set null,
  persen numeric(5,2) not null default 20,
  jumlah integer not null check (jumlah >= 0),
  status text not null default 'siap' check (status in ('siap', 'sudah', 'batal')),
  cair_at timestamptz,
  created_at timestamptz not null default now()
);

create or replace function public.buat_komisi_dari_pembayaran()
returns trigger language plpgsql security definer set search_path = public as $$
declare persen numeric(5,2);
begin
  if new.status = 'lunas' and new.mitra_id is not null then
    select komisi_persen into persen from public.mitra where kode = new.mitra_id;
    insert into public.komisi (mitra_id, pembayaran_id, undangan_id, persen, jumlah)
    values (new.mitra_id, new.id, new.undangan_id, coalesce(persen, 20),
            round(new.jumlah * coalesce(persen, 20) / 100.0)::integer)
    on conflict (pembayaran_id) do nothing;
  end if;
  return new;
end $$;
drop trigger if exists pembayaran_buat_komisi on public.pembayaran;
create trigger pembayaran_buat_komisi
  after insert or update of status on public.pembayaran
  for each row execute function public.buat_komisi_dari_pembayaran();

-- ---------- pesanan dibantu admin ----------
create table if not exists public.pesanan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  mitra_id text references public.mitra(kode) on delete set null,
  pemesan text not null,
  kontak text not null default '',
  pria text not null default '',
  wanita text not null default '',
  template_id text not null default '',
  paket text not null default 'Perunggu'
    check (paket in ('Perunggu', 'Perak', 'Emas')),
  tanggal date,
  kota text not null default '',
  catatan text not null default '',
  status text not null default 'baru'
    check (status in ('baru', 'diproses', 'selesai', 'batal')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- pesan bantuan ----------
create table if not exists public.pesan_bantuan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  undangan_id uuid references public.undangan(id) on delete set null,
  kind text not null default 'tanya' check (kind in ('tanya', 'terima-jadi')),
  message text not null,
  reply text not null default '',
  replied_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- profil otomatis setelah daftar Google atau formulir ----------
-- Nama, WhatsApp, dan ID mitra diambil dari data pendaftaran.
-- ID mitra yang tidak dikenal atau kosong disimpan sebagai kosong.
create or replace function public.buat_profil_user_baru()
returns trigger language plpgsql security definer set search_path = public as $$
declare kode_mitra text;
begin
  kode_mitra := nullif(trim(coalesce(new.raw_user_meta_data ->> 'mitra_id', '')), '');
  if kode_mitra is not null and not exists (
       select 1 from public.mitra where kode = kode_mitra) then
    kode_mitra := null;
  end if;
  insert into public.profiles (id, email, full_name, whatsapp, mitra_id)
  values (new.id, coalesce(new.email, ''),
          coalesce(new.raw_user_meta_data ->> 'full_name',
                   new.raw_user_meta_data ->> 'name', ''),
          coalesce(new.raw_user_meta_data ->> 'whatsapp', ''),
          kode_mitra)
  on conflict (id) do update
    set email = excluded.email,
        full_name = case when excluded.full_name <> '' then excluded.full_name
                         else public.profiles.full_name end,
        mitra_id = coalesce(public.profiles.mitra_id, excluded.mitra_id),
        updated_at = now();
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.buat_profil_user_baru();

-- ---------- updated_at otomatis ----------
create or replace function public.sentuh_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
do $$
declare t text;
begin
  foreach t in array array['mitra','profiles','undangan','pembayaran','pesanan'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_updated_at', t);
    execute format('create trigger %I before update on public.%I
                    for each row execute function public.sentuh_updated_at()',
                   t || '_updated_at', t);
  end loop;
end $$;

-- ---------- keamanan baris ----------
alter table public.mitra enable row level security;
alter table public.profiles enable row level security;
alter table public.undangan enable row level security;
alter table public.tamu enable row level security;
alter table public.kabar_kehadiran enable row level security;
alter table public.pembayaran enable row level security;
alter table public.komisi enable row level security;
alter table public.pesanan enable row level security;
alter table public.pesan_bantuan enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'admin');
$$;

-- Profil: pemilik dan admin.
drop policy if exists profiles_baca on public.profiles;
create policy profiles_baca on public.profiles for select
  using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_ubah on public.profiles;
create policy profiles_ubah on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- Undangan terbit boleh dibaca tamu, sisanya pemilik dan admin.
drop policy if exists undangan_baca on public.undangan;
create policy undangan_baca on public.undangan for select
  using ((published and payment = 'dibayar'
          and (active_ends_at is null or active_ends_at > now()))
         or user_id = auth.uid() or public.is_admin());
drop policy if exists undangan_tulis on public.undangan;
create policy undangan_tulis on public.undangan for all
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- Tamu dan kabar mengikuti pemilik undangan. Tamu undangan terbit
-- boleh mengirim kabar kehadiran tanpa login.
drop policy if exists tamu_pemilik on public.tamu;
create policy tamu_pemilik on public.tamu for all
  using (exists (select 1 from public.undangan u
                 where u.id = tamu.undangan_id
                   and (u.user_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.undangan u
                 where u.id = tamu.undangan_id
                   and (u.user_id = auth.uid() or public.is_admin())));
drop policy if exists kabar_kirim on public.kabar_kehadiran;
create policy kabar_kirim on public.kabar_kehadiran for insert
  with check (exists (select 1 from public.undangan u
                      where u.id = kabar_kehadiran.undangan_id
                        and u.published and u.payment = 'dibayar'));
drop policy if exists kabar_pemilik on public.kabar_kehadiran;
create policy kabar_pemilik on public.kabar_kehadiran for select
  using (exists (select 1 from public.undangan u
                 where u.id = kabar_kehadiran.undangan_id
                   and (u.user_id = auth.uid() or public.is_admin())));

-- Pembayaran: pemilik membaca, admin yang menandai lunas.
drop policy if exists pembayaran_baca on public.pembayaran;
create policy pembayaran_baca on public.pembayaran for select
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists pembayaran_buat on public.pembayaran;
create policy pembayaran_buat on public.pembayaran for insert
  with check (user_id = auth.uid() or public.is_admin());
drop policy if exists pembayaran_admin on public.pembayaran;
create policy pembayaran_admin on public.pembayaran for update
  using (public.is_admin()) with check (public.is_admin());

-- Mitra: pendaftaran masuk sebagai menunggu, admin menyetujui.
-- Mitra membaca data dan komisinya sendiri.
drop policy if exists mitra_daftar on public.mitra;
create policy mitra_daftar on public.mitra for insert
  with check (status = 'menunggu');
drop policy if exists mitra_baca on public.mitra;
create policy mitra_baca on public.mitra for select
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists mitra_admin on public.mitra;
create policy mitra_admin on public.mitra for update
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists komisi_baca on public.komisi;
create policy komisi_baca on public.komisi for select
  using (public.is_admin() or exists (
    select 1 from public.mitra m
    where m.kode = komisi.mitra_id and m.user_id = auth.uid()));
drop policy if exists komisi_admin on public.komisi;
create policy komisi_admin on public.komisi for update
  using (public.is_admin()) with check (public.is_admin());

-- Pesanan dan bantuan: pemilik dan admin.
drop policy if exists pesanan_buat on public.pesanan;
create policy pesanan_buat on public.pesanan for insert with check (true);
drop policy if exists pesanan_baca on public.pesanan;
create policy pesanan_baca on public.pesanan for select
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists bantuan_pemilik on public.pesan_bantuan;
create policy bantuan_pemilik on public.pesan_bantuan for all
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create index if not exists undangan_user_idx on public.undangan (user_id);
create index if not exists undangan_mitra_idx on public.undangan (mitra_id);
create index if not exists tamu_undangan_idx on public.tamu (undangan_id);
create index if not exists kabar_undangan_idx on public.kabar_kehadiran (undangan_id);
create index if not exists pembayaran_mitra_idx on public.pembayaran (mitra_id);
create index if not exists komisi_mitra_idx on public.komisi (mitra_id);

-- ---------- tambahan dashboard mitra ----------
-- Mitra membaca pembeli dari link promosinya sendiri: undangan dan
-- pembayaran yang mitra_id-nya sama dengan kode mitra miliknya.
-- Isi undangan tidak ditampilkan di dashboard mitra, hanya nama
-- mempelai, paket, dan status pembayaran yang diringkas di web.
create or replace function public.kode_mitra_saya()
returns text language sql stable security definer set search_path = public as $$
  select kode from public.mitra where user_id = auth.uid() limit 1;
$$;
drop policy if exists undangan_mitra_baca on public.undangan;
create policy undangan_mitra_baca on public.undangan for select
  using (mitra_id is not null and mitra_id = public.kode_mitra_saya());
drop policy if exists pembayaran_mitra_baca on public.pembayaran;
create policy pembayaran_mitra_baca on public.pembayaran for select
  using (mitra_id is not null and mitra_id = public.kode_mitra_saya());

-- Permintaan pencairan komisi dari dashboard mitra.
create table if not exists public.permintaan_pencairan (
  id uuid primary key default gen_random_uuid(),
  mitra_id text not null references public.mitra(kode) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  jumlah integer not null check (jumlah >= 0),
  status text not null default 'menunggu'
    check (status in ('menunggu', 'ditransfer', 'ditolak')),
  catatan text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.permintaan_pencairan enable row level security;
drop policy if exists pencairan_mitra_buat on public.permintaan_pencairan;
create policy pencairan_mitra_buat on public.permintaan_pencairan for insert
  with check (mitra_id = public.kode_mitra_saya());
drop policy if exists pencairan_baca on public.permintaan_pencairan;
create policy pencairan_baca on public.permintaan_pencairan for select
  using (mitra_id = public.kode_mitra_saya() or public.is_admin());
drop policy if exists pencairan_admin on public.permintaan_pencairan;
create policy pencairan_admin on public.permintaan_pencairan for update
  using (public.is_admin()) with check (public.is_admin());
create index if not exists pencairan_mitra_idx on public.permintaan_pencairan (mitra_id);

-- ---------- tambahan: tindakan tamu, moderasi, hitung buka ----------
-- Jalankan bagian ini sekali di SQL Editor bila database sudah ada.
-- Pilihan kado anti-dobel dan konfirmasi amplop digital dari tamu.
create table if not exists public.tindakan_tamu (
  id uuid primary key default gen_random_uuid(),
  undangan_id uuid not null references public.undangan(id) on delete cascade,
  kind text not null check (kind in ('kado', 'hadiah')),
  item text not null default '',
  nama text not null default 'Tamu undangan',
  created_at timestamptz not null default now()
);
alter table public.tindakan_tamu enable row level security;
drop policy if exists tindakan_kirim on public.tindakan_tamu;
create policy tindakan_kirim on public.tindakan_tamu for insert
  with check (exists (select 1 from public.undangan u
                      where u.id = tindakan_tamu.undangan_id
                        and u.published and u.payment = 'dibayar'));
drop policy if exists tindakan_baca on public.tindakan_tamu;
create policy tindakan_baca on public.tindakan_tamu for select
  using (exists (select 1 from public.undangan u
                 where u.id = tindakan_tamu.undangan_id
                   and (u.user_id = auth.uid() or public.is_admin()
                        or (u.published and u.payment = 'dibayar'))));
create index if not exists tindakan_undangan_idx
  on public.tindakan_tamu (undangan_id);

-- Ucapan tampil boleh dibaca tamu undangan terbit; pemilik dan admin
-- boleh menyembunyikan, mengubah, dan menghapus Kabar Kehadiran.
drop policy if exists kabar_baca_tamu on public.kabar_kehadiran;
create policy kabar_baca_tamu on public.kabar_kehadiran for select
  using (hidden = false and exists (
    select 1 from public.undangan u
    where u.id = kabar_kehadiran.undangan_id
      and u.published and u.payment = 'dibayar'
      and (u.active_ends_at is null or u.active_ends_at > now())));
drop policy if exists kabar_moderasi on public.kabar_kehadiran;
create policy kabar_moderasi on public.kabar_kehadiran for update
  using (exists (select 1 from public.undangan u
                 where u.id = kabar_kehadiran.undangan_id
                   and (u.user_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.undangan u
                 where u.id = kabar_kehadiran.undangan_id
                   and (u.user_id = auth.uid() or public.is_admin())));
drop policy if exists kabar_hapus on public.kabar_kehadiran;
create policy kabar_hapus on public.kabar_kehadiran for delete
  using (exists (select 1 from public.undangan u
                 where u.id = kabar_kehadiran.undangan_id
                   and (u.user_id = auth.uid() or public.is_admin())));

-- Admin mengubah status pesanan form (baru, diproses, selesai, batal).
drop policy if exists pesanan_admin on public.pesanan;
create policy pesanan_admin on public.pesanan for update
  using (public.is_admin()) with check (public.is_admin());

-- Hitung link dibuka tamu tanpa memberi tamu hak mengubah undangan.
create or replace function public.catat_buka_undangan(p_slug text, p_tamu_slug text default '')
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  update public.undangan set opens = opens + 1
   where slug = p_slug and published and payment = 'dibayar'
     and (active_ends_at is null or active_ends_at > now())
   returning id into v_id;
  if v_id is not null and coalesce(p_tamu_slug, '') <> '' then
    update public.tamu
       set opens = opens + 1, last_opened_at = now()
     where undangan_id = v_id and slug = p_tamu_slug;
  end if;
end $$;
grant execute on function public.catat_buka_undangan(text, text) to anon, authenticated;

-- ---------- tambahan dashboard mitra v2 ----------
-- Jalankan bagian ini sekali di SQL Editor bila database sudah ada.
-- Mitra menyimpan nama, WhatsApp, kota, dan tujuan pencairannya
-- sendiri dari menu Bantuan. Kolom kode, status, jenis, email, dan
-- persen komisi tetap hanya bisa diubah admin.
alter table public.mitra
  add column if not exists tujuan_pencairan text not null default '',
  add column if not exists nomor_pencairan text not null default '';

create or replace function public.jaga_kolom_mitra()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.kode := old.kode;
    new.user_id := old.user_id;
    new.jenis := old.jenis;
    new.email := old.email;
    new.status := old.status;
    new.komisi_persen := old.komisi_persen;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;
drop trigger if exists mitra_jaga_kolom on public.mitra;
create trigger mitra_jaga_kolom
  before update on public.mitra
  for each row execute function public.jaga_kolom_mitra();

drop policy if exists mitra_ubah_sendiri on public.mitra;
create policy mitra_ubah_sendiri on public.mitra for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------- tambahan dashboard admin v2 ----------
-- Jalankan bagian ini sekali di SQL Editor bila database sudah ada.
-- Rekening bank dan QRIS tujuan pembayaran user, diubah admin dari
-- menu Atur dan tampil di menu bayar dashboard user. Hanya satu
-- baris (id = 1). User yang sudah masuk boleh membaca tujuannya,
-- hanya admin yang boleh mengubahnya.
create table if not exists public.pengaturan_pembayaran (
  id integer primary key check (id = 1),
  nama_bank text not null default '',
  nomor_rekening text not null default '',
  atas_nama text not null default '',
  qris_nama text not null default '',
  qris_url text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.pengaturan_pembayaran enable row level security;
drop policy if exists pengaturan_bayar_baca on public.pengaturan_pembayaran;
create policy pengaturan_bayar_baca on public.pengaturan_pembayaran for select
  using (auth.uid() is not null);
drop policy if exists pengaturan_bayar_admin on public.pengaturan_pembayaran;
create policy pengaturan_bayar_admin on public.pengaturan_pembayaran for all
  using (public.is_admin()) with check (public.is_admin());
insert into public.pengaturan_pembayaran (id) values (1)
  on conflict (id) do nothing;

-- Template tambahan dari menu admin. Web membaca tag fitur baku di
-- kolom fitur lalu menyesuaikan katalog, Pilih Template, dan menu
-- edit user. Isi template tidak disimpan sebagai kode yang
-- dijalankan, hanya data aman dan tag bakunya. Publik hanya bisa
-- membaca template aktif, yang bisa menambah, mengubah,
-- menonaktifkan, dan menghapus hanya admin.
create table if not exists public.template_tambahan (
  id text primary key,
  nama text not null,
  paket text not null check (paket in ('Perunggu','Perak','Emas')),
  keterangan text not null default '',
  ornamen text not null default 'melur',
  gaya_huruf text not null default 'klasik',
  warna jsonb not null default '{}'::jsonb,
  fitur jsonb not null default '[]'::jsonb,
  demo_html text not null default '',
  gambar_sampul text not null default '',
  lagu_url text not null default '',
  judul_lagu text not null default '',
  aset jsonb not null default '[]'::jsonb,
  nama_file text not null default '',
  sumber text not null default 'manual' check (sumber in ('manual','file')),
  aktif boolean not null default true,
  terhapus boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.template_tambahan
  add column if not exists demo_html text not null default '',
  add column if not exists gambar_sampul text not null default '',
  add column if not exists lagu_url text not null default '',
  add column if not exists judul_lagu text not null default '',
  add column if not exists aset jsonb not null default '[]'::jsonb,
  add column if not exists nama_file text not null default '',
  add column if not exists sumber text not null default 'manual';
alter table public.template_tambahan enable row level security;
drop policy if exists template_tambahan_baca on public.template_tambahan;
create policy template_tambahan_baca on public.template_tambahan for select
  using (aktif = true and terhapus = false);
drop policy if exists template_tambahan_admin on public.template_tambahan;
create policy template_tambahan_admin on public.template_tambahan for all
  using (public.is_admin()) with check (public.is_admin());
