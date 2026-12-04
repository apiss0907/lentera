# Brief: "Kantor Lentera" — visualisasi kantor pixel art 16-bit

Kamu (Claude Code) bekerja di folder `lentera` milik pemilik. Bangun **satu file baru `kantor-pixel.html`** di folder ini:
visualisasi sistem Lentera sebagai **kantor sungguhan yang dilihat dari atas (top-down / sedikit 3/4)** bergaya
**pixel art 16-bit klasik (era konsol SNES/Mega Drive)**. Ini **bukan game dengan karakter pemain**: tidak ada avatar
pemilik, tidak ada kontrol jalan. Pemilik hanya **mengamati** kantor: menggeser & **zoom in/zoom out** ke tiap ruangan,
lalu **mengklik pekerja** untuk melihat dia sedang mengerjakan apa. Para pekerja (1 per divisi) bergerak dan bekerja
sendiri secara *live* mengikuti data asli dari backend.

Kerjakan sampai selesai dan teruji. Jangan bertanya balik kecuali benar-benar buntu; ambil keputusan desain sendiri.

---

## 1. Aturan teknis wajib

- **Satu file HTML mandiri** (`kantor-pixel.html`): HTML + CSS + JS dalam satu file, **tanpa CDN/library luar, tanpa file gambar luar**.
  Semua sprite & tile digambar sendiri lewat kode (array piksel/palet → canvas, atau path pixel di offscreen canvas). Boleh
  menyimpan sprite sebagai string peta piksel (mis. tiap karakter = indeks palet).
- Harus jalan dibuka langsung dari disk (`file://`) di Chrome/Edge laptop **dan** di browser HP.
- Render ke `<canvas>` resolusi internal rendah (mis. **320×180** atau 384×216), diskalakan bilangan bulat dengan
  `image-rendering: pixelated` dan `imageSmoothingEnabled = false`. Jangan ada piksel kabur/anti-alias di dunia game.
- Loop game `requestAnimationFrame`, gerak berbasis delta time, target 60 fps, ringan di HP.
- **Jangan pernah menulis URL Web App atau token di dalam file.** Ambil dari `localStorage` (lihat §4).
- Karakter, logo, dan semua aset harus **orisinal**. Jangan meniru sprite/karakter/tileset dari game yang ada
  (Pokémon, Final Fantasy, Zelda, Stardew, dll). "Bergaya 16-bit" = palet terbatas, outline gelap, shading 2–3 tingkat,
  dithering sesekali, tile 16×16 — bukan menyalin.
- Bahasa UI: Indonesia santai, sesuai dashboard (`lentera.html`).

## 2. Kantor

**Denah kantor** (tile 16×16, kira-kira 48×32 tile), dinding, pintu, lantai berbeda tiap ruangan, papan nama ruangan pixel:
- **Lobi** + **meja Direktur** di tengah (tempat semua laporan dikumpulkan; tumpukan kertas di mejanya bertambah sesuai
  jumlah laporan hari ini).
- **Ruang Riset** (rak buku, papan tulis): Riset & Ide, Riset Data & Fakta, Riset Visual, Pemantau Tren.
- **Writers' Room** (meja tulis, PC): Writers' Room, Story Writer, Quality Control, Divisi Revisi.
- **Studio Animasi** (meja gambar, monitor besar): Studio Animasi, Paket Upload / SEO.
- **Ruang Laptop** (PC besar/server berkedip, kabel): Studio Suara (bilik rekaman dengan mic), Studio Video, Studio Gabung.
  Lampu ruangan ini menyala hanya kalau worker laptop aktif (ada langkah divisi SUARA/VIDEO/GABUNG berstatus
  `Di Laptop`/`Dikerjakan`, atau `diupdate` < 5 menit); kalau tidak, ruangan redup.
- **Ruang Strategi** (meja rapat, grafik di dinding): Perencana Konten, Divisi Evaluasi, Audit Channel.
- **Papan pengumuman** di lobi: Usulan video + Ide cerita (bisa diklik, lihat §3).
- Dekorasi: tanaman pot, dispenser air, pantry kecil, kucing **Oyen** (oranye, orisinal) yang berkeliaran, jendela
  dengan langit mengikuti jam asli (pagi/siang/sore/malam), lampu meja menyala saat malam.

**Kamera (inti interaksi):**
- Tampilan awal: seluruh kantor terlihat (zoom keseluruhan).
- **Zoom**: roda mouse (berpusat di kursor) dan **pinch dua jari** di HP; tombol **＋ / －** dan **⤢ Lihat semua** di pojok.
  Zoom hanya pada kelipatan skala bilangan bulat (atau render ulang ke skala bilangan bulat) supaya piksel tetap tajam;
  transisi zoom dihaluskan (ease) tapi hasil akhirnya pixel-perfect.
- **Geser**: drag mouse / drag satu jari. Batasi agar tidak keluar dari peta.
- **Klik/tap ruangan** (di area kosong ruangan) → kamera meluncur & zoom ke ruangan itu.
- Daftar ruangan juga tersedia sebagai deretan tombol kecil (Lobi, Riset, Writers' Room, Studio Animasi, Ruang Laptop,
  Strategi) untuk lompat cepat.
- Kalau ada laporan baru masuk, tampilkan notifikasi; klik notifikasinya → kamera ke divisi pengirim.

**Pekerja (NPC)** — satu per divisi, masing-masing desain berbeda (warna baju, rambut, aksesori sesuai tugas: kacamata
untuk QC, headphone untuk Studio Suara, baret untuk Animasi, dll). Tokoh channel jadi cameo: **Raka** (anak laki-laki,
rambut jabrik, hoodie oranye) sebagai Direktur, **Pijar** (maskot bulat oranye kecil berbaling-baling) melayang di
dekat papan pengumuman. Nama kecil muncul di atas kepala saat di-zoom dekat atau di-hover. Kode divisi & nama:

```
DIREKTUR/AUTO: Direktur          RISET: Riset & Ide            DATA: Riset Data & Fakta
VISUAL: Riset Visual             TREN: Pemantau Tren           WRITER: Writers' Room
STORY: Story Writer              QC: Quality Control           REVISI: Divisi Revisi
ANIMASI: Studio Animasi          PAKET / SEO: Paket Upload     SUARA: Studio Suara
VIDEO: Studio Video              GABUNG: Studio Gabung         RENCANA: Perencana Konten
EVALUASI: Divisi Evaluasi        AUDIT: Audit Channel
```

**Perilaku pekerja mengikuti data asli** (status langkah terbaru divisi itu), jalan dengan pathfinding grid (BFS/A*),
animasi jalan 4 arah 2–4 frame:
| Status langkah | Perilaku |
|---|---|
| `Dikerjakan` | duduk di mejanya, animasi mengetik/menggambar, gelembung "…" beranimasi, layar monitor berkedip |
| `Menunggu` | berdiri santai / ambil kopi di pantry, ikon jam pasir kecil |
| `Menunggu Laptop` / `Di Laptop` | berjalan ke Ruang Laptop dan bekerja di PC besar |
| `Menunggu Claude` | berdiri di depan "terminal Claude" bercahaya ungu |
| `Menunggu Aset` | ikon kotak "?" di atas kepala |
| `Selesai` (baru, < 2 menit) | ikon "!" kuning, lalu **berjalan membawa kertas ke meja Direktur**, menaruhnya (tumpukan bertambah), kembali ke mejanya |
| `Gagal` | ikon "!" merah + keringat, gemetar kecil |
| tidak ada tugas | **nganggur**: pilih acak dari daftar animasi santai di bawah (lihat "Animasi nganggur") |

**Animasi nganggur** (pekerja yang tidak punya langkah aktif). Tiap pekerja menjalankan rangkaian aktivitas acak
berdurasi 5–20 detik, berpindah dengan berjalan ke lokasi aktivitasnya; jangan semua pekerja melakukan hal yang sama
pada saat bersamaan. Minimal 12 aktivitas, masing-masing dengan animasi sprite sendiri (bukan sekadar ikon):
- menguap & meregangkan tangan di kursinya; berputar-putar di kursi kantor;
- ambil kopi/teh di pantry (tuang, tiup, minum, uap mengepul); ambil camilan dari kulkas;
- mengobrol berdua/bertiga di dispenser air (gelembung "♪", "haha", "?!", emoji pixel bergantian, saling mengangguk);
- main ping-pong / lempar bola kertas ke tempat sampah (kadang masuk ✨, kadang meleset lalu dipungut);
- menyiram tanaman pot; membaca buku di rak Ruang Riset; mencoret-coret papan tulis;
- main game di HP sambil bersandar di dinding; mendengarkan musik dengan headphone sambil kepala bergoyang;
- tidur di meja dengan gelembung "Zzz" (lebih sering saat malam menurut jam asli);
- mengelus/bermain dengan kucing Oyen (Oyen mendekat, mendengkur "♥"); Oyen sendiri punya idle: tidur di atas
  printer, mengejar titik cahaya, meregang, berjalan di atas keyboard pekerja yang sedang pergi;
- olahraga kecil (push-up / lompat-lompat) di lobi; melihat ke luar jendela.
Variasi per kepribadian: tiap divisi punya 3–4 aktivitas favorit (mis. Studio Suara sering bersenandung dengan
headphone, Riset sering membaca, Animasi sering mencoret papan tulis, QC sering merapikan meja). Saat jam kerja malam
(22.00–06.00) lebih banyak yang tidur/menguap; pagi lebih banyak yang ngopi. Begitu pekerja dapat tugas baru, dia
menghentikan aktivitasnya (mis. kaget "!" kecil, menaruh cangkir) lalu berjalan kembali ke mejanya. Kalau pekerja yang
sedang nganggur diklik, panel info menyebut aktivitasnya ("Lagi ngopi di pantry ☕ — belum ada tugas").

Setiap **laporan baru** (baris baru di `laporan`) memicu animasi pengantaran ke Direktur oleh divisi pengirimnya + toast
kecil gaya RPG di pojok ("📨 Writers' Room mengirim laporan: …").

## 3. Klik pekerja → panel info

Klik/tap pekerja (hitbox sedikit lebih besar dari sprite supaya mudah di HP) → kamera sedikit mendekat ke dia dan muncul
**panel info gaya kotak dialog JRPG** (bingkai pixel, potret wajah pixel 32×32 si pekerja; di laptop panel di samping
kanan, di HP panel di bawah yang bisa ditutup). Isinya:
- Nama divisi + status sekarang (badge warna) + sejak kapan (dari `diupdate`, format "5 menit lalu").
- **Sedang mengerjakan**: judul tugas (dari `tugas.tugas`, penanda `[SERI:…]`/`[GABUNG]{…}` disembunyikan) +
  `instruksi` langkahnya + model yang dipakai (`model`).
- **Hasil terakhir**: `output` langkah terakhir divisi itu, di area yang bisa di-scroll (teks panjang dan URL panjang
  dipatahkan, tidak keluar kotak; URL jadi link).
- **Riwayat singkat**: 5 langkah terakhir divisi itu (tugas, status, waktu).
- Tombol aksi kecil: **Ulangi tugas** (hanya kalau tugasnya `Gagal`) → `api('ulang', {id: <id tugas>})` dengan konfirmasi
  "Yakin? Ya / Tidak". Selain itu tidak ada aksi lain di panel pekerja.

Klik **meja Direktur / Raka** → panel rekap: jumlah tugas per status (Dikerjakan / Antre laptop-Claude / Selesai / Gagal),
daftar tugas aktif dengan progres (`progres`), dan 5 laporan terbaru (klik untuk membaca isinya).

Klik **papan pengumuman / Pijar** → panel berisi:
- **Usulan video**: judul + label skor 🟢 tinggi / 🟡 sedang / ⚪ rendah (`u.skor.level`), bisa dibuka untuk melihat hook
  & alasan, tombol **Jadikan tugas** (`api('usulanJadikan', {id})`) / **Buang** (`api('usulanBuang', {id})`).
- **Ide cerita**: label Kisah nyata/Fiksi + Bersambung/Kompilasi + daftar episode beserta statusnya, tombol
  **Buat episode** (`api('seriBuat', {id})`, hanya status `baru`) / **Buang** (`api('seriBuang', {id})`) /
  **Gabung jadi video panjang** (`api('seriGabung', {id})`, hanya bila semua `episode[].statusTugas === 'Selesai'`).

Semua aksi yang mengubah data wajib konfirmasi dulu. Setelah sukses: efek kecil (bintang/partikel) + pesan, lalu muat
ulang data. Kalau gagal: pesan error yang ramah. Esc / tombol ✕ menutup panel. Untuk memberi tugas baru, sediakan
tombol kecil "📝 Tugas baru" di pojok yang membuka form pixel sederhana (textarea + prioritas) →
`api('tambah', {tugas, divisi:'AUTO', prioritas, deadline:'', gaya:''})`.

## 4. Data & API (sama persis dengan `lentera.html`)

```js
var url = localStorage.getItem('kantorai.url'), token = localStorage.getItem('kantorai.token');
function api(action, data) {
  return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(Object.assign({ action: action, token: token }, data || {})) })
    .then(r => r.json()).then(j => { if (!j.ok) throw new Error(j.error || 'Gagal'); return j; });
}
```
Kalau `url`/`token` kosong: tampilkan dialog pengaturan di dalam game (input URL & token, simpan ke `localStorage`
dengan kunci yang sama) **dan** sediakan **Mode Demo** dengan data contoh buatan sendiri supaya game tetap bisa dicoba.

`api('list')` (polling tiap 20 detik; jangan lebih sering) mengembalikan:
```
tugas:   [{id, dibuat, tugas, divisi, prioritas, deadline, status, progres, diupdate, hasil_akhir, gaya}]
langkah: [{id, id_tugas, urutan, divisi, instruksi, status, output, model, diupdate}]
laporan: [{waktu, id_tugas, divisi, judul, isi}]
usulan:  [{id, judul, hook, alasan, latar, durasi, gaya, skor:{level:'tinggi'|'sedang'|'rendah', total, tren, niche, produksi}}]
usulanStatus: string
seri:    [{id, judul, jenis:'nyata'|'fiksi', bentuk:'bersambung'|'kompilasi', ringkasan, alasanBentuk, status:'baru'|'produksi'|'digabung',
           episode:[{judul, hook, isi, penutup, idTugas, statusTugas}], idGabung, statusGabung}]
ceritaStatus: string
```
Status tugas/langkah: `Menunggu`, `Dikerjakan`, `Menunggu Laptop`, `Di Laptop`, `Menunggu Claude`, `Menunggu Aset`,
`Selesai`, `Gagal`. Teks `tugas` bisa diawali penanda seperti `[SERI:…|1/3]` atau berisi `[GABUNG]{json}` — sembunyikan
penanda itu saat ditampilkan. Output langkah bisa sangat panjang dan berisi URL panjang: pecah per halaman dialog,
patahkan kata panjang. Bandingkan hasil polling dengan sebelumnya untuk mendeteksi perubahan status & laporan baru
(simpan id/waktu yang sudah dilihat di memori; laporan yang sudah ada saat game pertama dibuka **tidak** dianimasikan).

## 5. Tampilan & rasa

- Palet hangat ala gaya pemilik: dasar krem/kayu (#FAF3E3, #F1E4C8, #D9C7A3), outline espresso (#2B1E16), aksen tomat
  (#FF5A36), mustard (#FFC23D), kobalt (#2F5BFF), matcha (#8CC26B). Total ≤ 32 warna di dunia game.
- Layar muat singkat: logo "LENTERA" pixel besar, lalu langsung masuk ke tampilan kantor (tombol Mode Demo kalau belum ada koneksi).
- HUD kecil di atas: jam asli, jumlah tugas aktif, indikator koneksi (hijau/merah), ikon 📨 berisi jumlah laporan baru.
- Efek suara chiptune dibuat dengan **Web Audio API** (oscillator square/triangle): klik/blip panel, "ding" laporan masuk,
  jingle sukses. Default **OFF** di HP sampai pemilik menyalakan; hormati tombol mute.
- Musik latar opsional: loop chiptune pendek buatan sendiri (bisa dimatikan).
- `prefers-reduced-motion`: kurangi efek partikel/goyang.
- Responsif: canvas memenuhi layar; di HP potret panel info muncul dari bawah, di laptop dari samping kanan.
- Tombol pojok: ＋ / － / ⤢ Lihat semua, 📝 Tugas baru, 🔊 suara, ⚙️ koneksi, ↩ dashboard biasa (`lentera.html`).

## 6. Integrasi kecil ke dashboard

Di `lentera.html`, tambahkan satu tombol/link **"🎮 Kantor"** di header (dekat tombol ↻) yang membuka `kantor-pixel.html`.
Ubah seminimal mungkin dan jangan mengubah perilaku lain. Setelah itu salin `lentera.html` juga ke `kantor-ai.html`
**hanya kalau file itu ada** di folder ini.

## 7. Uji sebelum selesai

1. Buka `kantor-pixel.html` di **Mode Demo**: pastikan zoom (roda & pinch), geser, klik ruangan, klik pekerja → panel
   info, panel Direktur, papan pengumuman, animasi pekerja tiap status, dan animasi pengantaran laporan (picu dengan data
   demo yang berubah tiap ±15 detik) semuanya bekerja.
   Kalau ada Chrome/Edge headless atau Node di laptop, ambil screenshot dan periksa sendiri hasilnya (ketajaman piksel,
   tidak ada teks keluar kotak).
2. Periksa tidak ada error di console.
3. Ukuran tampilan HP (mis. 390×844) dan laptop (1366×768): panel, tombol, dan teks terbaca serta mudah di-tap.
4. Jangan memanggil aksi yang mengubah data sungguhan selama pengujian (cukup Mode Demo). `api('list')` boleh.

Akhiri dengan ringkasan singkat untuk pemilik: cara membuka, cara zoom/geser, dan apa saja yang bisa diklik.
