Folder Template TepianKasih

Folder ini khusus file template dan demo yang tampil saat user melihat demo template dari landing page.

Isi folder
1. contoh-melati-tepian.html adalah contoh file template yang sudah ada tag fitur dan penanda bagian isi.
2. melati-tepian/gambar-sampul.jpg adalah gambar sampul contoh yang sudah dipisahkan.
3. melati-tepian/elemen-bunga.jpg adalah elemen bunga contoh yang sudah dipisahkan.
4. melati-tepian/foto-kisah.jpg adalah foto kisah contoh yang sudah dipisahkan.
5. bunga-putih-perak.html adalah file template Bunga Putih Perak dari demo yang sudah ada, sudah diberi tag fitur dan penanda bagian isi. Tulisan GANTI_LINK_CLOUDINARY di dalamnya wajib diganti link Cloudinary asli sebelum file lulus unggah admin, dan web melaporkan barisnya satu per satu.

Cara membuat template baru
1. Buat template dan demonya sampai fiks dulu.
2. Pisahkan gambar sampul, elemen, foto contoh, dan lagu dari file template.
3. Unggah gambar dan lagu ke Cloudinary.
4. Ganti semua gambar dan lagu di file template dengan link Cloudinary.
5. Gambar yang diterima cuma PNG, JPG, dan WebP. Link gambar Cloudinary harus berakhir .jpg, .jpeg, .png, atau .webp.
6. Format SVG ditolak, termasuk file .svg, gambar SVG dari link, data:image/svg, dan elemen svg yang menempel di file template.
7. Beri keterangan tepiankasih-template di awal file berisi nama, paket, keterangan, warna-utama, warna-aksen, warna-latar, ornamen, gaya-huruf, gambar-sampul, gambar-elemen, lagu, judul-lagu, dan tag-fitur.
8. Beri penanda bagian dengan data-bagian dan penanda isi dengan data-isi.
9. Masuk admin, buka menu Template, lalu unggah file template HTML.
10. Web membaca tag, memeriksa penanda isi, memeriksa link gambar dan lagu Cloudinary, lalu menunjukkan baris yang salah kalau ada eror.
11. Kalau lulus, periksa pratinjau demo, lalu simpan. Template muncul di katalog, demo bisa dibuka user, Pilih Template dan menu edit user menyesuaikan dari tag.

Tag fitur yang sah
sampul-foto, foto-mempelai, foto-penutup, kisah, kisah-foto, galeri, lagu, unggah-lagu, amplop, qris, kabar-kehadiran, ucapan, hitung-mundur, peta, dress-code, video, siaran-langsung, daftar-kado, konfirmasi-hadiah, mode-tanpa-foto, link-khusus, gelembung-ucapan, gulir-otomatis, impor-tamu, rekap-kehadiran, layar-lebar, bantuan-prioritas, copyright-ada, copyright-tidak-ada, atur-warna-terbuka, atur-warna-terkunci.
Paket Perak dan Emas memakai juga konfirmasi-hadiah, gelembung-ucapan, gulir-otomatis, impor-tamu, dan rekap-kehadiran. Paket Emas memakai juga siaran-langsung, layar-lebar, bantuan-prioritas, copyright-tidak-ada, dan atur-warna-terbuka. Perunggu dan Perak memakai copyright-ada dan atur-warna-terkunci.

Penanda bagian yang dipakai
sampul, mempelai, acara, hitung-mundur, kisah, galeri, lagu, video, amplop, daftar-kado, kabar-kehadiran, ucapan, peta, dress-code, penutup.

Penanda isi yang dipakai
nama-wanita, nama-pria, tanggal-acara, nama-tamu, foto-sampul, foto-mempelai, foto-kisah, foto-penutup, galeri, peta, ucapan.

Keamanan file dan gambar
1. File template hanya bisa diunggah admin.
2. File template tidak boleh berisi script, iframe, form, perintah klik, pengalihan halaman, atau file luar selain link gambar dan lagu Cloudinary.
3. Demo file tampil di bingkai terpisah tanpa izin menjalankan kode, jadi file yang rusak tidak bisa menyentuh data user atau login.
4. Gambar user yang diunggah cuma diterima PNG, JPG, dan WebP asli. Web memeriksa tanda format di awal berkas, lalu menggambar ulang gambar jadi JPG bersih atau QRIS jadi PNG bersih sebelum naik ke Cloudinary.
5. SVG, GIF, HEIC, gambar menyamar, dan berkas bukan gambar asli ditolak.

Yang harus dipindahkan ke web asli
1. Menu admin Template dengan unggah file, pemeriksaan tag, penanda isi, link Cloudinary, laporan eror per baris, dan pratinjau demo aman.
2. Folder template ini, contoh file template, panduan format, dan gambar contoh yang sudah dipisahkan.
3. Pembaca tag fitur yang sama untuk katalog, demo, Pilih Template, menu edit user, slot foto, kunci paket, copyright, dan Atur Warna.
4. Bingkai demo aman untuk demo dari file, termasuk aturan hanya gambar PNG/JPG/WebP dan lagu dari Cloudinary yang boleh tampil.
5. Pemeriksaan gambar user cuma PNG, JPG, dan WebP asli, tolak SVG dan format lain, gambar ulang bersih sebelum unggah ke Cloudinary.
6. Tabel template_tambahan di Supabase dengan kolom demo_html, gambar_sampul, lagu_url, judul_lagu, aset, nama_file, dan sumber, lalu aturan keamanan baca publik hanya template aktif dan ubah hanya admin.
7. Sambungan web asli untuk membaca template aktif dari Supabase ke katalog, demo, Pilih Template, dan menu edit, serta menyimpan, mengubah, menonaktifkan, dan menghapus template dari admin ke Supabase.
8. Folder dan preset Cloudinary khusus aset template, lalu unggah gambar dan lagu contoh ke sana dan ganti tulisan GANTI_LINK_CLOUDINARY di contoh file dengan link aslinya.
9. Uji di web asli dan link tes: unggah file benar, unggah file salah, tag salah, penanda kurang, link gambar salah, link lagu salah, gambar SVG ditolak, gambar WebP asli diterima, PNG/JPG palsu ditolak, katalog, demo landing page, Pilih Template, menu edit Kisah berfoto, lebar HP, dan mode gelap paksa.
10. Setelah semua lulus, baru template dari file dipakai untuk user asli. Sebelum itu, template tambahan di preview ini masih tersimpan di perangkat admin.
