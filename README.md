# Kalistra LMS

Ruang kuis perkalian kelas 3 SD. Frontend Svelte dan TypeScript, API Elysia di Bun, Supabase Auth dan PostgreSQL.

- [Kelas online](https://kalistra-web.onrender.com/) menggunakan email untuk guru dan username untuk siswa. Guru baru perlu memverifikasi email jika diminta.
- [Demo lokal](https://kalistra-web.onrender.com/?demo=1) memakai penyimpanan browser yang sama untuk bermain peran sebagai guru dan siswa. Gunakan satu browser dan profil yang sama. Data ini tidak tersinkron ke kelas online.

## Mencoba dari awal

1. Dari **Dashboard**, pilih **+ Buat kuis** atau buka **Deploy Kuis**. Beri nama, pilih paket, jumlah soal, satu atau dua kesempatan serta tanggal dan jam tutup dalam WIB. Catatan bisa dikosongkan. Simpan draf untuk dilanjutkan, atau terbitkan ke semua siswa.
2. Di kelas online, buka **Siswa → Tambah siswa**. Isi nama dan nomor absen lalu pilih **Buat akun**. Unduh kartu dan serahkan sandinya secara terpisah. Kata sandi hanya tampil saat dibuat atau direset.
3. Buka [halaman siswa](https://kalistra-web.onrender.com/?siswa=1) di perangkat atau profil browser lain. Masukkan username di kartu dan kata sandi dari guru. Khusus demo lokal, pilih **Coba jadi siswa** lalu gunakan salah satu nama contoh sebagai sandi. Pilih **Mulai kuis** dan isi jawaban. **Simpan & keluar** akan mempertahankan percobaan yang sama.
4. Sesudah semua soal terjawab, pilih **Kumpulkan** lalu konfirmasi. Pilih **Lihat jawaban** di layar hasil atau di **Nilai Saya → judul kuis → percobaan**. Tampilan **Yang salah** mempertahankan nomor asli. Pilih **Semua soal** untuk memeriksa seluruh jawaban. **Cara menghitung** menunjukkan baris titik dan penjumlahan berulang.
5. Di demo pilih **Kembali ke guru**. Guru membuka **Hasil Kuis** dan memilih salah satu nilai untuk melihat soal, jawaban siswa dan kunci dari percobaan itu. Tombol perbarui ada di bagian atas. CSV berisi nilai setiap percobaan dan nilai terbaik.
6. Gunakan **Kuis Saya** untuk mengubah draf, menduplikasi, menutup, atau membuka kembali kuis. Penutupan menjeda akses siswa dan tetap menyimpan hasil.

## Ruang siswa

[Kelas demo siswa](https://kalistra-web.onrender.com/?demo=siswa) langsung menampilkan pilihan nama. Gunakan profil browser yang sama dengan demo guru supaya daftar kuis dan nilai tersedia. Untuk kelas online, buka [login siswa](https://kalistra-web.onrender.com/?siswa=1) lalu gunakan kartu dari guru. Siswa tidak perlu email atau kode kelas.

- **Beranda** menampilkan semua kuis yang dibagikan, ringkasan profil dan stiker. Tugas yang masih perlu dikirim diurutkan mulai dari tenggat terdekat. Ketuk maskot untuk mendapat semangat.
- **Kuis Saya** mengelompokkan tugas menurut tenggat WIB (**Hari ini** dan **Mendatang**), status pengumpulan dan kesempatan **Susulan**. **Terlewat** hanya berisi kuis siswa yang sudah ditutup tanpa pengumpulan. Kuis yang berakhir sebelum siswa bergabung berlabel **Arsip** dan muncul di **Semua** serta **Ditutup**.
- **Saat mengerjakan kuis**, teman dari **Profilku** memberi semangat berdasarkan jumlah soal yang terisi. Ketuk maskot atau **Tos!** untuk menyapanya. Setelah kiriman berhasil, maskot menyambut siswa sesuai jumlah jawaban benar. Nilai susulan tetap mengikuti batas yang berlaku.
- **Nilai Saya** menampilkan nilai tiap percobaan, jumlah benar, rata-rata dan nilai terbaik. Server memeriksa kelas dan pemilik percobaan setiap kali pembahasan diminta. Siswa hanya dapat melihat soal, jawaban dan kunci percobaan miliknya yang sudah dikirim, termasuk setelah kuis ditutup atau diralat. Membuka pembahasan tidak mengurangi kesempatan.
- **Profilku** menyediakan lima maskot. Di kelas online, pilihan siswa tersimpan di akun dan berlaku di semua perangkat. Saat siswa pertama kali membuka versi baru, pilihan lama di browser ini ikut tersimpan jika belum ada pilihan di akun. Di kelas demo, pilihan hanya tersimpan di browser. Stiker dihitung dari hasil yang sudah dikirim.

## Monitoring dan notifikasi

- Di **Dashboard**, kartu progres menghitung semua kuis yang dibagikan, termasuk yang sudah ditutup. Klik nama siswa dengan kuis yang belum terkumpul atau buka **Monitoring** untuk meninjau satu kuis. Pilih kartu status untuk menyaring daftar. Jumlah soal terisi mengikuti jawaban yang tersimpan. Satu percobaan terkumpul sudah cukup meski siswa sedang mencoba lagi.
- Lonceng guru menampilkan percakapan dengan pesan baru serta kuis yang masih perlu ditindaklanjuti. Setelah tenggat, siswa yang belum mengumpulkan masuk daftar tindak lanjut lagi meski pernah diingatkan sebelumnya. Progres tidak menunjukkan apakah siswa sedang online.
- Guru bisa membuka percakapan per siswa atau memilih penerima lewat **Ingatkan siswa**. Saat kuis ditutup, pilih **Tanya kendala**. Periksa nama yang terpilih dan isi pesan sebelum menekan tombol kirim. Sistem mengecek ulang kelompok penerima saat menyimpan. Kuis yang sudah ditutup tetap terkunci.
- Lonceng siswa memberi tahu tentang kuis baru, perubahan waktu, kuis yang dibuka lagi, dan pesan dari guru. Siswa juga bisa membuka **Hubungi guru** di kartu kuis. Ketik pesan hingga 240 karakter atau pilih **Balasan cepat** dan sesuaikan teksnya. Tekan **Kirim ke guru** untuk mengirim. Siswa tetap bisa menulis pesan setelah kuis ditutup.
- Notifikasi hanya muncul di dalam Kalistra. Kelas online diperbarui saat kembali ke halaman, lewat tombol perbarui, dan berkala sekitar 22 detik saat halaman aktif di luar formulir guru. Untuk mencoba dua peran, gunakan [Monitoring demo](https://kalistra-web.onrender.com/?demo=1#/monitoring) dan [siswa demo](https://kalistra-web.onrender.com/?demo=siswa) di dua tab pada profil browser yang sama.
- Riwayat per kuis dan siswa dibatasi 40 pesan. Saat penuh, pesan lama yang sudah dibaca diganti lebih dahulu. Batas tiap pengirim adalah 8 pesan belum dibaca. Percakapan ikut disimpan saat kuis masuk Sampah dan kembali tersedia saat kuis dipulihkan. Gunakan data contoh dan hindari informasi pribadi karena akun siswa masih memakai sandi prototipe.

## Tenggat dan penutupan otomatis

Waktu kelas memakai WIB (UTC+7). Tenggat disimpan sebagai waktu UTC pada data kuis. Guru dapat memilih tanggal dan jam, dengan pilihan cepat hari ini, besok atau tujuh hari lagi. Jam awal adalah 23.59 WIB hari ini. Jika waktu itu sudah lewat, formulir memilih hari berikutnya.

Kuis yang diterbitkan sebelum ada kolom tenggat berakhir pukul 23.59 WIB pada tanggal pembuatannya. Tanggal pembuatan dan tenggat ditampilkan terpisah. Status dihitung dari jam server saat membaca kuis dan memproses tindakan siswa. Tidak perlu tugas terjadwal atau perubahan struktur tabel. Demo lokal menggunakan jam perangkat.

Saat tenggat tercapai, server mengunci pengerjaan. Jawaban yang belum dikirim tersimpan tanpa diberi nilai otomatis. **Perpanjang waktu** menggeser tenggat biasa untuk seluruh kelas dan mempertahankan progres serta jumlah kesempatan. Guru juga bisa menutup kuis lebih awal.

### Kesempatan susulan

1. Setelah tenggat asli berlalu, buka **Kuis Saya → Ditutup → Buka susulan**. Pilih tanggal dan jam akhir dalam WIB, lalu tekan **Konfirmasi susulan**. Tidak ada susulan otomatis.
2. Siswa yang belum pernah mengumpulkan, termasuk siswa yang baru bergabung, dapat memulai atau melanjutkan kuis dan mengirim satu kali. Mereka mendapat pemberitahuan melalui lonceng. Siswa yang sudah mengirim tetap memiliki hasil sebelumnya.
3. Guru bisa memilih **Atur susulan** atau **Tutup susulan**. Server menutup susulan saat batas waktunya tercapai. Tenggat asli tetap tercatat.
4. **Hasil Kuis** dan file CSV mencatat waktu pengumpulan sebagai **Tepat waktu** atau **Terlambat**, beserta nilai asli dan nilai akhir. Ringkasan kelas hanya menghitung peserta aktif.

## Dashboard dan perubahan kuis

- Halaman guru menampilkan kuis aktif, draf, jumlah siswa dan rata-rata nilai terbaik per siswa untuk setiap kuis yang sudah dikumpulkan. Progres siswa menunjukkan jumlah kuis aktif yang sudah dikumpulkan minimal sekali. Kuis di Sampah tidak dihitung.
- Klik **Kelas 3 SD** untuk kembali ke Dashboard. Gunakan nama halaman pada jejak navigasi, tombol Kembali atau Maju di browser, atau simpan alamat halaman. Tautan rincian hasil tetap memerlukan akses guru di kelas yang sama.
- **Kuis Saya → Ralat kuis** dapat mengubah nama, catatan, paket, jumlah soal dan kesempatan pada kuis aktif atau ditutup tanpa mengganti ID kuis. Siswa yang sedang mengerjakan tetap memakai soal dan petunjuk awal. Percobaan baru mengikuti versi terbaru. Batas kesempatan berlaku pada kuis yang sama dan tidak bisa dikurangi jika siswa sudah memulai percobaan kedua. Ralat soal tidak mengubah batas waktu. Jika tenggat diralat, waktu baru berlaku untuk seluruh siswa, termasuk yang sudah mulai.
- Versi dan jumlah soal disimpan untuk setiap percobaan. **Hasil Kuis** menampilkan nilai dan pembahasan sesuai versi saat siswa mulai. Percobaan dari sebelum fitur ralat otomatis menggunakan versi 1.
- **Hapus** memindahkan kuis ke **Sampah** setelah konfirmasi. Siswa tidak bisa membuka atau mengirim kuis selama ada di Sampah. **Urungkan** atau **Sampah → Pulihkan kuis** mengembalikan status, progres dan nilai. Hanya guru pemilik kuis yang dapat menghapusnya permanen. Buka **Kuis Saya → Sampah → Hapus permanen**, periksa judul, centang konfirmasi, lalu pilih **Ya, hapus permanen**. Kuis tersebut beserta jawaban, nilai dan pesannya tidak bisa dipulihkan.
- Ilustrasi bereaksi terhadap gerakan penunjuk dan fokus kolom formulir. Saat sandi ditampilkan, karakternya memalingkan wajah. Animasi menghormati preferensi pengurangan gerak perangkat.

## Aturan penilaian

- Satu paket berisi sepuluh faktor dari 1 sampai 10. Faktor kanan menentukan paket. Tidak ada soal dengan urutan angka yang sama persis dalam satu percobaan. Urutan terbalik dihitung sebagai dua bentuk soal berbeda, misalnya 2 × 5 dan 5 × 2. Generator menghindari bentuk terbalik jika ada pilihan lain.
- Minimal 10 soal. Maksimal 10 untuk satu paket, 20 untuk dua, dan 25 untuk tiga paket atau lebih. Terdapat 1.023 kombinasi paket, termasuk 968 yang mendukung 25 soal. Semua paket terpilih mendapat bagian merata. Sisa dibagi satu per satu mulai dari nomor paket terkecil. Contohnya 25 soal dengan ×1, ×5 dan ×10 mendapat 9, 8 dan 8.
- Setiap percobaan baru diacak. Melanjutkan percobaan yang belum terkumpul mempertahankan soal yang sama. Nilai adalah persentase benar dibulatkan ke bilangan bulat terdekat. Rata-rata kelas memakai nilai terbaik siswa yang sudah mengumpulkan. Pengumpulan tepat waktu bernilai maksimal 100. Untuk susulan, server membatasi nilai akhir dengan `Math.min(nilaiAsli, 80)`. Nilai asli 100 menjadi 80 dan nilai 70 tetap 70.
- Kemudahan paket merupakan aturan prototipe yang bisa dievaluasi bersama guru. Mudah meliputi ×1, ×2, ×5 dan ×10. Sedang meliputi ×3, ×4 dan ×6. Sulit meliputi ×7, ×8 dan ×9. Tanpa soal sulit, label sedang dipakai saat jumlah soal sedang lebih besar daripada mudah. Jika ada soal sulit, label sedang berlaku saat setidaknya separuh soal mudah. Selain itu labelnya sulit.

## Kartu masuk siswa

- Guru bisa memilih **Siswa → Kartu** pada baris siswa mana pun, termasuk akun lama. **Unduh PNG** menyimpan gambar berukuran 1680 × 1080 piksel di perangkat guru. **Bagikan** membuka pilihan aplikasi jika perangkat dapat membagikan file. Jika tidak, unduh lalu lampirkan gambar lewat pesan pribadi.
- Gambar dibuat di peramban. Kartu memuat nama, kelas, nomor absen, username dan QR yang hanya membuka halaman masuk siswa. Siswa masih harus mengetik sandi. Bagikan satu per satu kepada siswa atau orang tuanya dan hindari grup kelas.
- Setelah **Buat akun** atau **Reset sandi**, bagian terpisah menampilkan sandi satu kali. **Salin sandi** hanya menyalin sandi. **Cetak dengan sandi** menambahkan slip pribadi yang bisa dipotong dan diserahkan langsung. **Cetak kartu** dan file PNG selalu tanpa sandi. Jika ada orang lain yang mengetahui sandi, segera reset.
- Saat membuat akun, sistem mengundi satu dari lima maskot yang paling sedikit dibagikan sebagai maskot awal di kelas. Pilihan siswa selanjutnya bebas dan tidak mengubah pembagian awal siswa lain. Guru melihat pilihan terbaru di Dashboard, Siswa, Monitoring, Hasil Kuis dan kartu setelah data diperbarui. Klik **Perbarui data** untuk langsung memeriksa perubahan. Unduh atau cetak ulang jika ingin memperbarui salinan lama.
- Untuk mencoba tanpa akun, buka [contoh kartu di kelas demo](https://kalistra-web.onrender.com/?demo=1#/siswa). Kartu demo ditandai khusus dan hanya mengarah ke demo.

## Batas prototipe

Guru masuk lewat Supabase Auth. Server memeriksa identitas dan kepemilikan kelas untuk setiap tindakan. Lima akun contoh hanya berlaku di demo lokal. Gunakan data fiktif untuk demonstrasi.

- **Buat akun** membuat username dari nama pertama dan nomor absen, misalnya `rani01`. Jika sudah dipakai, sistem menambahkan angka. Nomor absen unik dalam satu kelas. Nama tampilan boleh sama.
- **Edit** memperbarui nama atau absen. Username tetap agar kartu yang dibagikan masih berlaku. Kuis, nilai, profil dan pesan menggunakan ID siswa yang tetap.
- **Reset sandi** membuat sandi baru dan mengganti kunci sesi. Sandi dan sesi lama langsung ditolak pada permintaan berikutnya. Sandi yang ditampilkan sekali berlaku sampai direset. Sandi disimpan sebagai hash Argon2id. Jaga kerahasiaan cetakan dan salinan clipboard.
- **Hapus akun** menonaktifkan akses, membuang hash sandi dan kunci sesi, serta membebaskan nomor absen. Identitas lama tetap di basis data untuk riwayat. Hasil Kuis memuat arsip nilai dan percakapan. Akun baru tidak mewarisi riwayat akun lama.
- **Masuk siswa** memeriksa sandi di server lalu membuat JWT selama 12 jam di tab tersebut. Server memeriksa hash token yang masih aktif dan tanda tangan JWT. Keluar mencabut sesi itu di server saat terhubung. Pembatas percobaan masuk berlaku per proses API. Untuk banyak instans, gunakan pembatas bersama.
- Siswa baru dapat melihat arsip kuis yang berakhir sebelum mereka bergabung. Kuis tersebut tidak dihitung sebagai tunggakan. Jika guru membuka susulan, siswa baru yang belum mengirim juga mendapat kesempatan.

API online membuat soal saat siswa memulai, menghitung nilai, dan membuka rincian hanya kepada guru pemilik kelas setelah percobaan dikumpulkan. Perubahan memakai pemeriksaan revisi untuk mencegah penulisan bersamaan menimpa hasil. Kuis baru tidak bergantung pada tabel questions. Tabel lama tetap tersimpan. Endpoint Bank Soal lama sudah dihentikan.

## Pengembangan

Gunakan Bun dan dua terminal dari akar proyek.

~~~sh
bun install --frozen-lockfile
bun run dev
~~~

Demo bisa dipakai tanpa variabel lingkungan. Untuk kelas online lokal, buat berkas .env di akar berisi VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY dan VITE_API_URL=http://localhost:3000. Gunakan alamat http://localhost:5173. Di backend/.env atur SUPABASE_URL dan SUPABASE_SECRET_KEY. Kunci rahasia hanya berada di backend. Jangan unggah kedua berkas konfigurasi itu ke Git.

Untuk **proyek Supabase baru**, jalankan semua migrasi di folder supabase/migrations berurutan satu kali. Tabel LMS memakai RLS dan akses server. Untuk proyek lama, jalankan hanya migrasi yang belum terpasang sebelum memperbarui API. Migrasi `student_mascots_and_quiz_trash` mengisi maskot awal siswa aktif mengikuti undian kartu sebelumnya.

~~~sh
cd backend
bun install --frozen-lockfile
bun index.ts
~~~

## Verifikasi

~~~sh
bun run check
bun run build
bun test tests/
cd backend
bun test
./node_modules/.bin/tsc --noEmit
~~~

Render membangun static site dari akar proyek dengan bun install --frozen-lockfile && bun run build dan menerbitkan dist. Web service API memakai direktori backend, menjalankan bun index.ts dan membaca PORT dari lingkungan. Sesuaikan daftar origin di backend/index.ts saat mengganti domain frontend.
