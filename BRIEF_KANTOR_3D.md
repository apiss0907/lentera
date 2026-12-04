# Brief lanjutan: perbaikan kantor pixel + versi 3D ("HD-2D")

Kamu (Claude Code) bekerja di folder `lentera`. Di sini sudah ada `kantor-pixel.html` (kantor pixel 2D yang kamu buat dari
`BRIEF_KANTOR_PIXEL.md`, sudah jalan dan teruji). Brief ini punya tiga bagian. Kerjakan **Bagian A dulu sampai beres**, lalu
**Bagian B**, lalu **Bagian C** (aset detail, untuk versi 2D *dan* 3D). Jangan bertanya balik kecuali benar-benar buntu. Semua aturan di `BRIEF_KANTOR_PIXEL.md` (data & API,
perilaku pekerja, animasi nganggur, panel klik, Mode Demo, tanpa URL/token di file, aset orisinal, bahasa Indonesia santai)
**tetap berlaku** untuk kedua bagian.

---

## Bagian A — perbaikan `kantor-pixel.html`

1. **Notifikasi menutupi panel info.** Toast (mis. "🎮 Mode Demo: data contoh berubah tiap ±15 detik.") muncul di pojok kanan
   atas tepat di atas kepala panel pekerja, jadi nama & potretnya tertutup. Pindahkan toast supaya tidak pernah menimpa panel
   (mis. di tengah atas, atau bergeser ke kiri panel saat panel terbuka; di HP di atas panel bawah). Uji dengan panel terbuka.
2. **Papan nama ruangan membingungkan.** Saat ini papan nama ("WRITERS' ROOM", "LOBI", "RISET", "STUDIO ANIMASI", dll.)
   menempel di dinding *bawah* ruangan sehingga terbaca seperti nama ruangan di bawahnya (mis. "LOBI" tampak di dinding
   Writers' Room). Taruh papan nama di **dinding atas bagian dalam ruangan masing-masing** (atau di atas pintunya, menghadap
   ke dalam ruangan itu), dan pastikan setiap ruangan punya tepat satu papan yang jelas milik ruangan itu.
3. **Tampilan awal di laptop terlalu kecil.** Di 1366×768 kantor hanya memakai ±55% lebar layar dan sisanya ruang biru
   kosong. "Lihat semua" harus memilih skala terbesar yang masih memuat seluruh kantor (boleh bilangan bulat; kalau skala
   bilangan bulat berikutnya terlalu besar, boleh memakai skala ×N lalu sedikit dipangkas/dipusatkan, asal piksel tetap
   tajam). Cek juga 1920×1080 dan 390×844.
4. Setelah ketiganya beres: screenshot ulang (laptop & HP), pastikan tidak ada error console.

---

## Bagian B — `kantor-3d.html`: kantor 3D pixel, karakter tetap 2D

Bangun **file baru `kantor-3d.html`** (jangan mengganti `kantor-pixel.html`; versi 2D tetap ada sebagai versi ringan untuk HP).
Gayanya **"HD-2D" / 2.5D**: ruangan & furnitur berupa model 3D bertekstur pixel art, sedangkan **semua karakter (pekerja,
Raka, Pijar, Oyen) tetap sprite pixel 2D** yang selalu menghadap kamera (billboard), dengan animasi frame yang sama seperti
versi 2D.

### B1. Pakai ulang logika versi 2D
Ambil dari `kantor-pixel.html` semua bagian yang bukan gambar: data & polling `api('list')`, Mode Demo, peta status →
perilaku pekerja, animasi nganggur, deteksi laporan baru + animasi pengantaran ke meja Direktur, panel info (pekerja,
Direktur, papan pengumuman) beserta aksi & konfirmasinya, form tugas baru, pengaturan koneksi, suara chiptune, sprite
karakter & potret. Denah ruangan, posisi meja, dan jalur jalan juga sama (grid tile yang sama dipakai untuk pathfinding);
hanya tampilannya yang menjadi 3D. Jangan menulis ulang logika dari nol kalau bisa disalin.

### B2. Teknis 3D
- Library: **Three.js** yang sudah ada di `animasi/node_modules/three` (versi 0.187). File harus tetap **satu file mandiri
  yang jalan dari `file://` tanpa internet**, jadi Three.js harus **ditanam langsung** di dalam `<script>` (bukan import
  modul dari file lain — Chrome memblokir module import di `file://`). Saran: bundel `three.cjs` dengan esbuild yang ada di
  `animasi/node_modules` (format IIFE, minify) lalu tempel hasilnya ke `<script>`; pastikan lisensi MIT Three.js ikut
  dicantumkan dalam komentar.
- **Pixel tetap tajam**: render scene ke `WebGLRenderTarget` resolusi rendah (mis. lebar ±480 px, tinggi menyesuaikan rasio
  layar), lalu tampilkan ke layar penuh dengan filter `NearestFilter` (tanpa antialias). Tekstur semua `NearestFilter`,
  tanpa mipmap. Hasilnya harus terlihat seperti pixel art, bukan game 3D halus.
- **Tekstur & model dibuat lewat kode**: tekstur pixel kecil (16×16 / 32×32) digambar ke canvas (lantai kayu, karpet, ubin,
  dinding, rak buku, monitor, papan tulis, dll., palet sama dengan versi 2D). Model dari kotak/primitif sederhana (meja,
  kursi, rak, server, sofa, tanaman, meja ping-pong, papan pengumuman, terminal Claude ungu). Dinding cukup tinggi ±1,5 tile.
- **Cahaya**: cahaya ambient hangat + cahaya arah sesuai jam asli (pagi/siang/sore kekuningan, malam gelap kebiruan dengan
  lampu meja & layar monitor sebagai `PointLight` kecil yang menyala). Ruang Laptop: lampu server berkedip; redup kalau worker
  laptop tidak aktif (aturan sama seperti versi 2D). Bayangan: aktif di laptop (shadow map kecil, mis. 1024), **mati** di mode
  hemat.
- **Sprite karakter**: `Sprite`/plane billboard dengan tekstur dari sprite sheet versi 2D, ukuran piksel konsisten dengan
  tekstur dunia, bayangan bulat sederhana di kaki. Ikon status (…, jam pasir, "!", "?", "Zzz") tetap di atas kepala.
- **Dinding tidak menghalangi**: dinding yang berada di antara kamera dan ruangan yang sedang dilihat dibuat pendek/transparan
  (cutaway), seperti game simulasi.

### B3. Kamera & interaksi
- Kamera perspektif sempit (FOV ±30°) atau ortografis, sudut miring ±45–55° ke bawah.
- **Zoom**: roda mouse / pinch, tombol ＋ / － / ⤢ Lihat semua. Zoom = kamera mendekat/menjauh dengan halus.
- **Geser**: drag satu jari/mouse. **Putar**: tombol ⟲ / ⟳ memutar 90° per klik (4 sudut) dengan animasi halus; di laptop juga
  drag klik-kanan atau tombol Q/E.
- Klik ruangan → kamera meluncur ke ruangan itu. Tombol lompat cepat ke tiap ruangan seperti versi 2D.
- Klik pekerja/Raka/papan pengumuman → panel yang sama seperti versi 2D (raycast ke sprite; hitbox sedikit diperbesar).

### B4. Performa & HP
- Target 60 fps di laptop, ≥30 fps di HP kelas menengah. **Mode hemat** otomatis di HP (resolusi render lebih rendah, tanpa
  bayangan, lampu titik dibatasi), bisa dinyalakan/dimatikan manual di ⚙️.
- Kalau WebGL tidak tersedia, tampilkan pesan dan tautan ke `kantor-pixel.html`.

### B5. Integrasi
- Di `kantor-pixel.html` tambahkan tombol kecil "🧊 3D" (dan di `kantor-3d.html` tombol "🟫 2D") untuk berpindah versi.
- Di `lentera.html`, tombol "🎮 Kantor" tetap membuka versi 2D; tambahkan pilihan kecil ke versi 3D tanpa mengubah perilaku
  lain dashboard (dashboard sekarang punya tema Kafe/Malam — jangan merusaknya).

### B6. Uji sebelum selesai
1. Mode Demo di 1366×768, 1920×1080, dan 390×844: zoom, geser, putar 4 sudut, klik ruangan, klik pekerja → panel, papan
   pengumuman, panel Direktur, animasi status & nganggur, animasi pengantaran laporan, siang vs malam (paksa jam lewat
   variabel uji).
2. Piksel tajam (zoom ke screenshot: tidak ada tepi kabur), dinding cutaway bekerja, tidak ada error console.
3. Ukur fps kasar di mode normal dan hemat; catat ukuran file akhir.
4. Jangan memanggil aksi yang mengubah data sungguhan selama pengujian (Mode Demo saja; `api('list')` boleh).

Akhiri (setelah Bagian C) dengan ringkasan singkat untuk pemilik: apa yang diperbaiki di versi 2D, cara membuka versi 3D,
kontrol (zoom/geser/putar), aset dekor yang ditambahkan, dan perbedaan versi 2D vs 3D (mana yang cocok untuk HP).

---

## Bagian C — aset detail supaya kantor terlihat ramai & hidup (versi 2D dan 3D)

Kantor sekarang masih terasa kosong: lantai luas, meja sedikit, dinding polos. Tambahkan **banyak aset kecil yang detail**
sehingga tiap ruangan terasa dipakai orang sungguhan — tetap pixel art orisinal dengan palet yang sama, dibuat lewat kode.
Setiap aset dibuat **dua bentuk**: sprite/tile 2D untuk `kantor-pixel.html` dan model sederhana bertekstur pixel (atau
billboard/decal untuk benda kecil) untuk `kantor-3d.html`. Simpan definisinya di satu tempat (mis. objek `ASET_DEKOR`) supaya
kedua versi memakai daftar & posisi yang sama.

### C1. Isi tiap ruangan (minimal; boleh lebih)
- **Meja pekerja (semua ruangan)**: tiap meja dipersonalisasi sesuai divisinya — monitor dengan isi layar berbeda (kode,
  naskah, timeline video, grafik, gelombang suara), keyboard & mouse, cangkir/mug dengan uap, tumpukan kertas/map, sticky
  note warna-warni di monitor, tanaman kaktus mini, figur kecil, lampu meja, foto berbingkai, kabel menjuntai, tas di kursi.
- **Lobi**: meja resepsionis, sofa tamu + meja kopi dengan majalah, rak piala/plakat (mis. "100 Subscriber pertama" —
  teks orisinal), jam dinding besar (jarumnya mengikuti jam asli), logo LENTERA besar di dinding, karpet, pot tanaman besar,
  dispenser air galon, tempat payung, kotak surat/rak laporan di dekat meja Direktur.
- **Ruang Riset**: rak buku penuh (punggung buku beragam warna & tinggi), tangga rak, globe, papan tulis penuh coretan &
  diagram, papan gabus dengan foto + benang merah, tumpukan buku di lantai, kaca pembesar, lampu baca, peta dunia di dinding.
- **Writers' Room**: papan storyboard dengan kartu-kartu adegan, mesin ketik antik sebagai pajangan, keranjang sampah penuh
  bola kertas, papan "Hook terbaik minggu ini", kamus tebal, rak arsip naskah, bantal duduk/beanbag.
- **Studio Animasi**: meja gambar miring dengan pen tablet, monitor ganda, rak figur & maket tokoh (Raka/Pijar mini), papan
  palet warna, lampu sorot, roll kertas sketsa, rak kertas, poster karya (gambar orisinal), cat & kuas.
- **Ruang Laptop & Bilik Suara**: rak server dengan banyak LED berkedip acak, kabel di lantai yang diikat rapi/berantakan,
  UPS, kipas angin berputar, laptop besar "WORKER" dengan layar log bergulir, terminal Claude ungu, bilik suara dengan panel
  busa akustik, mic berkaki + pop filter, headphone tergantung, lampu "ON AIR" yang menyala saat Studio Suara bekerja.
- **Ruang Strategi**: meja rapat panjang dengan laptop & catatan, proyektor + layar berisi grafik naik, papan kanban
  (kolom Ide / Produksi / Selesai) yang **jumlah kartunya mengikuti jumlah tugas asli** per status, whiteboard rencana
  minggu ini, jam dinding, kursi-kursi yang tidak rapi.
- **Pantry**: kulkas (pintu sesekali dibuka pekerja), mesin kopi dengan uap, microwave, wastafel & piring, toples camilan,
  kotak donat/pizza di meja, galon, papan "Jangan lupa cuci gelas".
- **Area santai**: meja ping-pong + bola, rak boardgame, bean bag, konsol game retro di depan TV kecil, akuarium dengan ikan
  berenang, tempat tidur & mangkuk makan Oyen, mainan kucing.
- **Detail umum**: jendela dengan pemandangan kota/pohon di luar (ikut siang/malam, lampu gedung menyala malam), tirai/blind,
  AC dinding, stopkontak & kabel, tempat sampah, tanda keluar darurat hijau, poster motivasi (teks orisinal), kalender dinding
  (tanggal asli hari ini), lampu gantung, ventilasi, karpet & keset di pintu, noda/ubin retak sesekali, pot tanaman gantung.

### C2. Benda yang ikut hidup
- Uap kopi mengepul, LED server berkedip acak, kipas berputar, ikan akuarium berenang, jarum jam bergerak, monitor
  menampilkan animasi kecil saat pekerjanya `Dikerjakan` (dan screensaver saat nganggur), lampu "ON AIR", tumpukan kertas di
  meja Direktur bertambah sesuai jumlah laporan hari ini, kanban Ruang Strategi mengikuti data, kalender & jam sesuai waktu asli.
- Animasi nganggur dari brief sebelumnya harus memakai aset ini (ambil donat dari kotak, main konsol, buka kulkas,
  memberi makan ikan/Oyen, membaca buku dari rak, dll.).

### C3. Aturan
- **Jalur jalan tetap lega**: aset tidak boleh memblokir pathfinding; benda di lantai yang bisa dilewati (karpet, kabel,
  keset) ditandai bukan penghalang. Pastikan setiap meja, pantry, dan meja Direktur masih bisa dicapai.
- **Ramai tapi rapi terbaca**: kepadatan tinggi di tepi ruangan & di atas meja, tengah ruangan tetap untuk lalu-lalang;
  pekerja, ikon status, dan papan nama harus tetap paling menonjol (aset dekor sedikit lebih kalem warnanya).
- Variasi: jangan copy-paste meja yang sama persis — acak isi meja dengan seed tetap per divisi supaya konsisten tiap dibuka.
- Semua teks di poster/plakat/papan orisinal dan berbahasa Indonesia; tidak ada logo/merek/karakter milik pihak lain.
- **Performa**: 2D — gambar dekor statis ke layer/canvas cache sekali, animasi kecil saja yang digambar tiap frame. 3D —
  gabungkan geometri dekor statis (merge/instancing), satu atlas tekstur dekor, benda kecil sebagai decal/billboard; mode hemat
  di HP mengurangi dekor kecil yang jauh dari kamera. Target fps di Bagian B tetap berlaku.
- Uji ulang seperti Bagian A/B: screenshot tiap ruangan (zoom dekat) di kedua versi, pastikan tidak ada pekerja yang macet
  karena terhalang dekor, dan tidak ada error console.
