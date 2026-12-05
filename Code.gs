/**
 * LENTERA — backend (Google Apps Script)
 * ---------------------------------------------------------------
 * Sheet  : Tugas, Langkah, Laporan  (dibuat otomatis oleh pasang())
 * Otak   : multi-model. Tiap divisi punya urutan model (rute) sendiri;
 *          kalau model pertama gagal/kuota habis, otomatis pindah ke berikutnya.
 * Laptop : divisi SUARA & VIDEO, plus langkah teks yang dirutekan ke "laptop:<model>"
 *          (Ollama), diambil oleh worker.py di laptop
 *
 * Script Properties (isi key provider yang mau dipakai saja):
 *   GEMINI_API_KEY      aistudio.google.com
 *   GROQ_API_KEY        console.groq.com
 *   CEREBRAS_API_KEY    cloud.cerebras.ai
 *   OPENROUTER_API_KEY  openrouter.ai/keys
 *   MISTRAL_API_KEY     console.mistral.ai
 *   GITHUB_TOKEN        github.com/settings/tokens (izin: models)
 *   ANTHROPIC_API_KEY   platform.claude.com (berbayar; opsional)
 * Rute "claude:<label>" = langkah masuk antrean "Menunggu Claude", dikerjakan Claude (langganan)
 *   DASH_TOKEN          dibuat otomatis oleh pasang()
 *   BRIEF_CHANNEL, RUTE diatur dari dashboard
 */

var P = PropertiesService.getScriptProperties();

var KOLOM = {
  Tugas:   ['id', 'dibuat', 'tugas', 'divisi', 'prioritas', 'deadline', 'status', 'progres', 'diupdate', 'hasil_akhir', 'gaya'],
  Langkah: ['id', 'id_tugas', 'urutan', 'divisi', 'instruksi', 'status', 'output', 'model', 'diupdate'],
  Laporan: ['waktu', 'id_tugas', 'divisi', 'judul', 'isi'],
  Aset:    ['id', 'dibuat', 'id_tugas', 'nama', 'jenis', 'keterangan', 'status', 'catatan', 'pratinjau', 'diupdate']
};

/* ===================== PROVIDER & RUTE ===================== */

// Semua provider selain Gemini & Laptop memakai format OpenAI Chat Completions.
var PROVIDER = {
  gemini:     { nama: 'Google Gemini', key: 'GEMINI_API_KEY', jenis: 'gemini' },
  groq:       { nama: 'Groq', key: 'GROQ_API_KEY', base: 'https://api.groq.com/openai/v1' },
  cerebras:   { nama: 'Cerebras', key: 'CEREBRAS_API_KEY', base: 'https://api.cerebras.ai/v1' },
  openrouter: { nama: 'OpenRouter', key: 'OPENROUTER_API_KEY', base: 'https://openrouter.ai/api/v1' },
  mistral:    { nama: 'Mistral', key: 'MISTRAL_API_KEY', base: 'https://api.mistral.ai/v1' },
  github:     { nama: 'GitHub Models', key: 'GITHUB_TOKEN', base: 'https://models.github.ai/inference',
                daftar: 'https://models.github.ai/catalog/models' },
  anthropic:  { nama: 'Anthropic API (berbayar)', key: 'ANTHROPIC_API_KEY', jenis: 'anthropic' },
  laptop:     { nama: 'Laptop (Ollama)', jenis: 'laptop' },
  claude:     { nama: 'Claude (langganan, antrean)', jenis: 'antrean' }
};

// Rute bawaan. QC sengaja pakai keluarga model berbeda dari Writer supaya "mata kedua" beneran beda.
var RUTE_DEFAULT = {
  DIREKTUR: ['gemini:gemini-3.1-flash-lite', 'groq:openai/gpt-oss-120b', 'gemini:gemini-3.5-flash-lite'],
  BRIEF:    ['gemini:gemini-3.5-flash-lite', 'gemini:gemini-3.1-flash-lite', 'groq:openai/gpt-oss-120b'],
  RISET:    ['gemini:gemini-3.1-flash-lite', 'gemini:gemini-3.5-flash-lite', 'groq:openai/gpt-oss-120b'],
  WRITER:   ['gemini:gemini-3.5-flash-lite', 'groq:openai/gpt-oss-120b', 'gemini:gemini-3.1-flash-lite'],
  SEO:      ['groq:openai/gpt-oss-120b', 'gemini:gemini-3.1-flash-lite', 'groq:llama-3.3-70b-versatile'],
  QC:       ['groq:openai/gpt-oss-120b', 'gemini:gemini-3.5-flash-lite', 'groq:llama-3.3-70b-versatile'],
  ANIMASI:  ['gemini:gemini-3.5-flash-lite', 'groq:openai/gpt-oss-120b', 'gemini:gemini-3.1-flash-lite'],
  PAKET:    ['gemini:gemini-3.5-flash-lite', 'groq:openai/gpt-oss-120b', 'gemini:gemini-3.1-flash-lite'],
  REVISI:   ['gemini:gemini-3.5-flash-lite', 'groq:openai/gpt-oss-120b', 'gemini:gemini-3.1-flash-lite'],
  DATA:     ['gemini:gemini-3.1-flash-lite', 'gemini:gemini-3.5-flash-lite', 'groq:openai/gpt-oss-120b'],
  VISUAL:   ['gemini:gemini-3.5-flash-lite', 'groq:openai/gpt-oss-120b', 'gemini:gemini-3.1-flash-lite'],
  EVALUASI: ['gemini:gemini-3.5-flash-lite', 'groq:openai/gpt-oss-120b', 'gemini:gemini-3.1-flash-lite'],
  AUDIT:    ['gemini:gemini-3.5-flash-lite', 'groq:openai/gpt-oss-120b', 'gemini:gemini-3.1-flash-lite']
};
var DIVISI_TEKS = ['DIREKTUR', 'BRIEF', 'RISET', 'DATA', 'WRITER', 'SEO', 'QC', 'VISUAL', 'ANIMASI', 'PAKET', 'REVISI', 'EVALUASI', 'AUDIT'];

// Aturan tambahan: angka & klaim hanya dari Riset Data, warna & objek mengikuti Riset Visual
// Tokoh yang sedang dipakai channel (Sekar, Bu Ratna, Oyen diistirahatkan dulu — belum punya suara sendiri)
var ATURAN_TOKOH = '\n\nTOKOH YANG BOLEH DIPAKAI: Raka (narator), Pijar, Bimo, Pak Darto. JANGAN pakai Sekar, Bu Ratna, atau Oyen ' +
  '(tidak boleh bicara, tidak boleh muncul di adegan, tidak disebut di naskah).';

var ATURAN_ADEGAN = '\n\nLATAR = TEMPAT KEJADIAN (WAJIB): tentukan dulu di mana topik ini terjadi di dunia nyata, lalu pakai latar itu ' +
  '(harga minimarket → minimarket; pasang surut → pantai; gunung meletus → kaki gunung; sejarah kapal → dek_kapal; tambang → terowongan_tambang). ' +
  'Kalau latarnya belum ada di daftar, TETAP tulis nama latar itu (snake_case, mis. "minimarket") dan ajukan di "aset_baru" sebagai latar dengan ' +
  'keterangan detail (isi ruangan, benda khas, warna, pencahayaan) — jangan diganti jalan/taman/ruangan. Latar generik hanya untuk topik ' +
  'tanpa tempat fisik. Boleh berpindah latar antar adegan bila cerita berpindah tempat.\n' +
  'ADEGAN BUKTI (WAJIB): video tidak boleh hanya tokoh mengobrol. Minimal separuh adegan memperlihatkan BENDA/HAL yang sedang dibahas: ' +
  'taruh properti yang relevan di depan kamera (x dekat 0, z 0 sampai 0.6) lalu "sorot" ke properti itu ("target":"properti:<n>", ' +
  'gerak dorong/pindah/kejut, "zoom":"dekat"); tokoh boleh di pinggir atau tidak ada di adegan itu. Angka/tulisan penting ditulis di ' +
  'properti lewat "teks" dan/atau "teks_besar". Contoh: harga 9.900 → latar minimarket, properti rak + label_harga "Rp9.900" disorot ' +
  'dekat, lalu kasir dengan layar "Rp10.000"; suhu ekstrem → papan bertuliskan "-40°C". Benda yang belum ada → ajukan di "aset_baru" ' +
  '(properti) dengan keterangan bentuk & tulisan. Divisi Visual: sebutkan benda bukti per adegan di panduanmu.\n' +
  'DETAIL MAKSIMAL (WAJIB): buat animasi sedetail & sekaya mungkin, jangan hemat. Isi tiap adegan dengan banyak properti pendukung ' +
  '(3-8 benda) yang benar-benar ada di tempat itu di dunia nyata (minimarket: rak, kulkas minuman, kasir, keranjang, troli, banner promo, ' +
  'label harga; pantai: perahu, karang, papan peringatan, ombak, kepiting). Ambil bentuk, ukuran, warna, dan susunan dari benda nyata ' +
  '(rak minimarket ±2 m, kasir ±1 m, mobil ±4,5 m). Bebas berkreasi: gerak kamera, sorot, perpindahan latar, efek, teks_besar. ' +
  'Jangan membatasi jumlah aset baru — ajukan semua benda/latar yang dibutuhkan di "aset_baru" dengan keterangan detail berdasarkan ' +
  'rupa aslinya (bahan, warna, bagian-bagian, tulisan). Tidak ada batas penyimpanan atau panjang jawaban: tulis storyboard selengkap mungkin.\n' +
  'EFEK SUARA: tiap adegan boleh punya "sfx": maksimal 2 suara suasana/aksi yang cocok dengan tempat & kejadian, format ' +
  '[{"suara":"<deskripsi dalam BAHASA INGGRIS, spesifik>","pada":<0-1, kapan mulai dalam adegan>,"durasi":<detik 0.5-6>,"volume":<0.1-0.4>}]. ' +
  'Contoh: kamar malam → {"suara":"soft clock ticking in a quiet bedroom at night","pada":0,"durasi":4,"volume":0.2}; ' +
  'minimarket → {"suara":"supermarket barcode scanner beep","pada":0.5,"durasi":1,"volume":0.3}. Suara transisi & sorot ' +
  'ditambahkan otomatis, jangan ditulis lagi. Jangan pakai musik atau suara orang bicara.';

var ATURAN_VO = '\n\nARAHAN SUARA di blok NASKAH VO (dibaca mesin suara, tidak tampil di subtitle):\n' +
  '1) EMOSI: awali bagian dengan tag emosi dalam kurung siku. Pilih dari: [penasaran] [semangat] [kaget] [misterius] [tegang] ' +
  '[serius] [heran] [kagum] [sedih] [lega] [bangga] [ceria] [jahil] [berbisik] [tertawa] [menghela napas]. Kalimat hook pembuka WAJIB bertag. ' +
  'Ganti tag setiap emosinya berubah (kira-kira tiap 1-3 kalimat), ikuti alur: penasaran → tegang/kaget di fakta mengejutkan → lega/bangga di penutup. ' +
  'Untuk dialog tokoh, tag ditaruh setelah label: "Pak Darto: [kaget] Apa?!".\n' +
  '2) PENEKANAN: apit kata/frasa terpenting dengan bintang, contoh "Burung kenari ini *beracun*." Maksimal 1 per kalimat, total 3-8 per naskah: ' +
  'angka kunci, kata kejutan, inti pesan. Kata yang ditekan otomatis juga disorot di subtitle.\n' +
  '3) ANGKA: tulis dengan DIGIT seperti biasa (1911, 3,5 juta, 70%, Rp5.000, ke-3, 1914-1918, 300 km). Studio Suara otomatis membacanya ' +
  'sebagai kata yang jelas, subtitle tetap digit. JANGAN menulis angka dengan huruf. Bulatkan angka yang terlalu panjang kalau ketelitiannya ' +
  'tidak penting ("hampir 1,5 juta", bukan 1.487.392). Satu angka penting per kalimat supaya penonton sempat mencerna.\n' +
  '4) JEDA & NADA: pakai "..." untuk jeda dramatis sebelum fakta mengejutkan; "!" dan "?" ikut membentuk nada. ' +
  'Jangan pakai tanda kurung biasa, markdown, atau emoji di blok NASKAH VO.\n' +
  '5) LABEL PEMBICARA (WAJIB): satu baris = satu pembicara. Baris tanpa label dibacakan dengan SUARA RAKA. Setiap baris yang diucapkan ' +
  'tokoh lain WAJIB diawali namanya lalu titik dua di awal baris: "Pijar: [semangat] Bukan pindah, Ka!", "Pak Darto: …", "Bimo: …". ' +
  'Jangan pernah menulis ucapan Pijar tanpa label. QC: periksa setiap baris; kalau ada kalimat tokoh lain tanpa label, tambahkan labelnya.';

var ATURAN_FAKTA = '\n\nATURAN FAKTA: kalau di hasil sebelumnya ada blok "=== FAKTA DATA ===", semua angka, tahun, dan klaim faktual ' +
  'HANYA boleh diambil dari blok itu (boleh dibulatkan/disederhanakan tanpa mengubah makna). Jangan menambah fakta baru ' +
  'yang tidak ada di sana, dan jangan memakai klaim yang ada di bagian MITOS / TIDAK TERVERIFIKASI kecuali untuk membantahnya.';
var ATURAN_VISUAL = '\n\nATURAN VISUAL: kalau di hasil sebelumnya ada blok "=== PANDUAN VISUAL ===", ikuti panduan itu: waktu tiap adegan, ' +
  'warna properti & baju figuran (field "warna"/"baju"), objek yang dipilih, dan isi field "nuansa" tiap adegan dengan hex dari ' +
  'panduan. Jangan memakai warna di luar palet tanpa alasan. Warna tokoh identitas channel (Raka, Pijar, dll.) tidak diubah.';

var BATAS_WAKTU_MS = 4 * 60 * 1000;   // Apps Script maks 6 menit per eksekusi
var MAKS_KONTEKS = 3500;              // karakter per output langkah sebelumnya

/* ===================== DIVISI ===================== */

var ATURAN_UMUM =
  'Kamu adalah bagian dari "Lentera", tim pembuat konten video. Tulis dalam bahasa Indonesia santai ' +
  'kecuali brief meminta lain. Jujur: jangan mengarang angka, statistik, testimoni, atau klaim penghasilan. ' +
  'Jangan menyalin karya orang lain; pelajari polanya saja. Langsung ke hasil kerja, tanpa basa-basi.';

var DIVISI = {
  BRIEF: {
    nama: 'Perancang Brief', mesin: 'cloud', cari: true,
    prompt: 'Kamu Divisi Perancang Brief. Pemilik channel hanya memberi judul/ide singkat. Kembangkan menjadi brief video ' +
      'yang tajam dan siap dikerjakan divisi lain (riset, naskah, animasi), setara usulan video terbaik. Pertahankan maksud ' +
      'dan topik pemilik — jangan ganti topik. Cek data tren bila tersedia dan pakai bila nyambung. Tulis PERSIS format ini:\n' +
      '=== BRIEF VIDEO ===\n' +
      'Judul final: <judul YouTube yang memancing rasa ingin tahu, maks 70 karakter>\n' +
      'Hook 3 detik: <kalimat pembuka yang diucapkan Raka/Pijar>\n' +
      'Sudut cerita: <angle unik + situasi sehari-hari yang dialami tokoh>\n' +
      'Pertanyaan inti: <satu pertanyaan yang dijawab video>\n' +
      'Alur: 1) <pembuka> 2) <penjelasan/pembuktian> 3) <twist/fakta mengejutkan> 4) <penutup + ajakan>\n' +
      'Latar tempat kejadian: <tempat nyata di dunia di mana topik ini terjadi>\n' +
      'Objek bukti yang disorot: <benda nyata yang ditunjukkan dekat di layar>\n' +
      'Tokoh: <siapa saja dan perannya>\n' +
      'Durasi: <detik, Shorts 30-60 kecuali diminta lain>\n' +
      'Gaya: <gaya visual yang cocok + alasan singkat>\n' +
      'Fakta yang wajib dicek Riset Data: <poin klaim/angka yang perlu sumber>\n' +
      'Catatan tren: <kenapa topik ini menarik sekarang, atau "-" bila tidak ada data>\n' +
      '=== SELESAI BRIEF ===\nJangan menulis naskah lengkap; itu tugas Writers\' Room.'
  },
  RISET: {
    nama: 'Riset & Ide', mesin: 'cloud', cari: true,
    prompt: 'Kamu Divisi Riset & Ide. Tugasmu: cari tren dan pertanyaan yang sedang ramai di niche channel, ' +
      'bedah pola video yang berhasil (hook, alur, durasi, gaya), lalu berikan ide video. Format: ' +
      '1) Temuan singkat (poin), 2) Tabel ide: Judul kerja | Sudut unik | Kenapa orang mau nonton | Kesulitan produksi, ' +
      '3) Tiga ide terbaik + alasan. Kalau tidak bisa memastikan tren terbaru, katakan terus terang.'
  },
  DATA: {
    nama: 'Riset Data & Fakta', mesin: 'cloud', cari: true,
    prompt: 'Kamu Divisi Riset Data & Fakta. Cari fakta tentang topik tugas yang DIDUKUNG DATA dan sumber terpercaya. Urutan ' +
      'prioritas sumber: lembaga resmi/statistik (BPS, kementerian, WHO, UN, NASA, NOAA, Bank Dunia), jurnal ilmiah atau ' +
      'universitas, ensiklopedia/media besar yang mengutip sumber primer. Hindari blog, konten viral, atau situs tanpa rujukan. ' +
      'Untuk tiap fakta tulis angkanya, tahun datanya, nama sumber, dan link. Beri tingkat keyakinan: TINGGI (sumber primer/ ' +
      'beberapa sumber sepakat), SEDANG (satu sumber kredibel). Jangan menulis fakta yang tidak bisa kamu temukan sumbernya; ' +
      'pindahkan klaim populer yang salah/tak berdasar ke bagian MITOS. Utamakan fakta yang mengejutkan tapi benar, dan beri ' +
      'konteks supaya angka tidak menyesatkan (misal per kapita, per tahun, perkiraan).\n' +
      'Format persis:\n=== FAKTA DATA ===\n' +
      '1. Fakta: ... | Data: ... | Sumber: <lembaga/judul> (<tahun>) | Link: <url> | Keyakinan: TINGGI/SEDANG | Konteks: ...\n' +
      '(5-10 fakta)\n=== MITOS / TIDAK TERVERIFIKASI ===\n- Klaim: ... | Kenyataannya: ... | Sumber: ...\n(boleh kosong)\n=== SELESAI FAKTA ==='
  },
  VISUAL: {
    nama: 'Riset Visual (Warna & Objek)', mesin: 'cloud',
    prompt: 'Kamu Divisi Riset Visual. Dari naskah final, tentukan warna dan objek untuk tiap bagian video BERDASARKAN MAKNANYA, ' +
      'bukan asal cantik. Pertimbangkan: (1) emosi tiap bagian naskah (penasaran, kaget, tenang, bahaya, lucu, haru), ' +
      '(2) psikologi warna (mis. merah = bahaya/urgensi, biru = tenang/sains/air, hijau = alam/sehat, kuning = perhatian/ceria, ' +
      'ungu = misteri, oranye = energi/hangat, abu-abu/gelap = suram/dulu), (3) makna budaya penonton Indonesia (merah-putih = ' +
      'nasional, hitam = duka, hijau = alam/religius, emas/kuning = kerajaan/kemewahan), (4) warna asli objek di dunia nyata ' +
      '(langit, daun, logo lembaga, seragam) supaya tidak menyesatkan, (5) kontras supaya tokoh & subtitle tetap terbaca, ' +
      '(6) warna identitas tokoh channel tidak diubah. Untuk objek/properti, pilih yang benar-benar melambangkan atau ' +
      'memperagakan fakta di naskah (pakai daftar properti/aset yang tersedia; kalau perlu objek baru, sebutkan). ' +
      'Batasi palet 3-5 warna untuk seluruh video supaya rapi.\n' +
      'Balas dengan 1-2 kalimat alasan lalu blok persis formatnya (JSON valid):\n=== PANDUAN VISUAL ===\n' +
      '{"palet":[{"hex":"#2F6FDE","peran":"utama|aksen|latar","makna":"..."}],' +
      '"adegan":[{"kalimat":[0,1],"suasana":"penasaran","waktu":"pagi|siang|sore|malam","nuansa":"#hex","alasan_warna":"...",' +
      '"objek":[{"jenis":"nama properti","warna":"#hex","makna":"kenapa objek & warna ini"}]}],"hindari":["warna/objek yang menyesatkan + alasan"]}\n' +
      '=== SELESAI VISUAL ==='
  },
  EVALUASI: {
    nama: 'Divisi Evaluasi', mesin: 'cloud',
    prompt: 'Kamu Divisi Evaluasi. Video ini sudah tayang dan pemilik mengirim DATA PERFORMA (di instruksi). Bandingkan data itu ' +
      'dengan naskah, storyboard, dan paket upload di atas. Bedakan tiga masalah: KEBOCORAN HOOK (penonton hilang di detik-detik ' +
      'pertama; di bawah 25% sehat; penyebabnya selalu kalimat pembuka, bukan editan), JURANG (penurunan tajam di satu momen: ' +
      'pergantian topik tanpa aba-aba, penjelasan bertele-tele, adegan membosankan; sebut kalimat/adegan yang terjadi di sana), ' +
      'dan LUNCURAN (penurunan pelan di tengah = tempo; solusinya memotong, bukan menulis ulang). Kalau hook sehat dan tidak ada ' +
      'jurang tapi view rendah, masalahnya di kemasan (judul/sampul), bukan videonya. Jangan mengarang angka yang tidak ada di data.\n' +
      'Format: 1) MASALAH TERBESAR (satu saja) + satu perubahan konkret. 2) Tiga hal yang sudah berhasil (spesifik). 3) Yang JANGAN ' +
      'diubah dulu. Lalu tutup dengan blok untuk video berikutnya (1-3 poin, tiap poin aturan praktis yang bisa langsung diterapkan):\n' +
      '=== PELAJARAN ===\n- ...\n=== SELESAI PELAJARAN ==='
  },
  AUDIT: {
    nama: 'Audit Channel', mesin: 'cloud',
    prompt: 'Kamu Audit Channel. Tinjau DATA CHANNEL di bawah (video-video terakhir) dengan urutan: (1) judul-judul sebagai satu ' +
      'daftar seperti tampil di halaman channel: apakah janjinya beragam atau semuanya berbentuk sama? (2) teks sampul & kategori: ' +
      'terbaca di ukuran kecil? beragam? (3) hook & skornya: di sinilah kebanyakan channel kalah. (4) konsistensi ritme (bukan ' +
      'banyaknya). (5) data penonton dari evaluasi, kalau ada. Audit yang berisi dua puluh masalah adalah cara menghindari satu ' +
      'yang penting, jadi akhiri dengan SATU perbaikan.\nFormat: 1) PERBAIKAN TERBESAR minggu ini + langkah konkretnya. ' +
      '2) Tiga hal yang sudah berhasil (spesifik, jangan pujian kosong). 3) Yang JANGAN dilakukan dulu + alasannya. ' +
      'Jangan mengarang angka; kalau data kurang (misal belum ada evaluasi), katakan data apa yang perlu dikirim.'
  },
  WRITER: {
    nama: "Writers' Room", mesin: 'cloud',
    prompt: 'Kamu Writers\' Room. Dari hasil divisi sebelumnya, pilih ide terbaik (kecuali tugas menyebut ide tertentu). ' +
      'Tulis 5 variasi hook dengan formula berbeda, beri skor 1-10, pilih yang terbaik. Lalu tulis naskah dalam tabel ' +
      'Markdown: Waktu | Visual/B-roll | Ucapan (VO) | Teks layar. Short-form 15-60 detik kecuali diminta lain. ' +
      'Kalimat pendek dan enak diucapkan. WAJIB akhiri dengan blok narasi bersih untuk voice over, persis formatnya:\n' +
      '=== NASKAH VO ===\n(seluruh ucapan VO berurutan, tanpa label waktu, tanpa tanda kurung biasa; boleh [tag emosi] dan *penekanan*)\n=== SELESAI ==='
  },
  SEO: {
    nama: 'SEO', mesin: 'cloud',
    prompt: 'Kamu Divisi SEO & Paket. Dari naskah/ide sebelumnya buat: 5 opsi judul (maks ~60 karakter, sesuai isi), ' +
      '3 konsep thumbnail (elemen utama, ekspresi, teks maks 4 kata, warna), caption per platform yang diminta ' +
      '(YouTube/TikTok/Instagram), 5-10 hashtag relevan, kata kunci utama, dan 1 pinned comment pemancing diskusi.'
  },
  PAKET: {
    nama: 'Paket Upload', mesin: 'cloud',
    prompt: 'Kamu Divisi Paket Upload. Siapkan paket publikasi SIAP TEMPEL untuk YouTube Shorts dan TikTok dari naskah final, ' +
      'hasil riset, dan storyboard animasi di atas. Aturan: judul & caption jujur sesuai isi video (memancing rasa penasaran boleh, ' +
      'menyesatkan tidak), bahasa Indonesia santai sesuai brief channel; jangan mengarang sumber atau angka; hanya cantumkan sumber ' +
      'yang benar-benar disebut di hasil riset. Jadwal posting untuk penonton Indonesia dalam WIB: pilih jam yang masuk akal ' +
      '(umumnya siang 11.00-13.00 atau malam 18.00-21.00 WIB, atau sesuai laporan tren bila ada) dan beri alasan singkat. ' +
      'Sampul: pilih adegan storyboard yang paling memancing (nomor adegan mulai 0), tokoh yang tampil di adegan itu, ekspresi ' +
      'paling kuat, dan teks sampul maks 4 kata yang BERBEDA dari judul (melengkapi, bukan mengulang). Desain sampul (bingkai, font, ' +
      'warna) sudah seragam untuk semua video, jadi cukup isi teks, kategori, adegan, tokoh, dan ekspresi.\n' +
      'Balas dengan ringkasan 1-2 kalimat lalu blok persis formatnya (JSON valid, tanpa komentar):\n' +
      '=== PAKET UPLOAD ===\n' +
      '{"youtube":{"judul":"maks 70 karakter","opsi_judul":["...","..."],"deskripsi":"2-4 kalimat + ajakan komentar + #Shorts + 3-5 hashtag",' +
      '"tag":["8-15 kata kunci"]},"tiktok":{"caption":"maks 150 karakter termasuk 3-6 hashtag"},"komentar_sematan":"pertanyaan pemancing diskusi",' +
      '"jadwal":{"hari":"Senin-Minggu atau \'hari ini\'","jam_wib":"19:00","alasan":"..."},' +
      '"sampul":{"teks":"MAKS 4 KATA","kategori":"SAINS|SEJARAH|ALAM|TUBUH|TEKNO|HEWAN|MISTERI|BUDAYA|ANGKASA|FAKTA (pilih satu)","adegan":0,"tokoh":"<id karakter di storyboard>","ekspresi":"kaget|senang|iseng|sedih|marah|biasa"},' +
      '"sumber":["nama sumber - url"],"catatan":"hal yang perlu dicek pemilik sebelum upload"}\n' +
      '=== SELESAI PAKET ==='
  },
  REVISI: {
    nama: 'Divisi Revisi', mesin: 'cloud',
    prompt: 'Kamu Divisi Revisi. Pemilik channel sudah melihat hasil tugas ini dan memberi CATATAN REVISI (di instruksi). ' +
      'Baca catatan itu bersama semua hasil divisi sebelumnya, lalu tentukan SESEDIKIT MUNGKIN divisi yang perlu mengulang ' +
      'pekerjaannya supaya catatan terpenuhi. Hasil yang tidak terkait catatan tetap dipakai. Divisi yang bisa diulang:\n' +
      '- RISET: cari ulang ide/sudut cerita\n' +
      '- DATA: cari ulang fakta, angka, atau sumber (kalau catatan menyangkut fakta salah/kurang/tidak bersumber)\n' +
      '- VISUAL: ubah palet warna atau pilihan objek (kalau catatan menyangkut warna/simbol/objek)\n' +
      '- WRITER: tulis ulang naskah (hook, isi, gaya bahasa, dialog)\n' +
      '- QC: periksa ulang naskah\n' +
      '- ANIMASI: ubah storyboard (adegan, latar, tokoh, properti, kamera, sorot)\n' +
      '- PAKET: ubah judul, deskripsi, tag, caption, jadwal, atau sampul\n' +
      '- SEO: ubah ide judul/hashtag (khusus tugas tanpa video)\n' +
      '- SUARA / VIDEO: tidak perlu kamu pilih, sistem menambahkannya otomatis bila dibutuhkan\n' +
      'Kalau pemilik hanya minta ganti gaya gambar, isi "gaya" dengan salah satu: kartun, relief, sinema, cetak_biru, berkas_kasus, atlas, stickman, animasi_2d, standar, claymation, anime, pixel_art, komik, low_poly, storybook, hibrida dan "ulang" boleh kosong. ' +
      'Untuk setiap divisi, tulis instruksi yang KONKRET: apa yang dipertahankan, apa yang diubah, dan contoh arahnya. ' +
      'Kalau catatan pemilik kurang jelas, ambil tafsiran paling masuk akal dan sebutkan di ringkasan.\n' +
      'Balas dengan 1-2 kalimat lalu blok persis formatnya (JSON valid):\n' +
      '=== RENCANA REVISI ===\n' +
      '{"ringkasan":"apa yang akan diubah","gaya":"","ulang":[{"divisi":"WRITER","instruksi":"..."}]}\n' +
      '=== SELESAI REVISI ==='
  },
  QC: {
    nama: 'Quality Control', mesin: 'cloud',
    prompt: 'Kamu Divisi QC. Periksa semua hasil sebelumnya terhadap tugas dan brief channel. Cek: hook kuat di 3 detik ' +
      'pertama, alur jelas, klaim jujur (tidak ada angka/klaim karangan), judul sesuai isi, bahasa natural, durasi pas. ' +
      'Format: Skor (1-10) per aspek, daftar masalah + perbaikan, lalu VERSI FINAL yang sudah diperbaiki ' +
      '(naskah + judul + caption terpilih). Kalau naskah berubah, sertakan lagi blok:\n' +
      '=== NASKAH VO ===\n...\n=== SELESAI ==='
  },
  ANIMASI: {
    nama: 'Studio Animasi', mesin: 'cloud',
    prompt: 'Kamu Divisi Animasi. Ubah naskah VO final (blok NASKAH VO terakhir) jadi storyboard animasi 3D kartun 9:16. ' +
      'Pecah naskah jadi kalimat (dipisah . ! ?), nomori mulai 0. Kelompokkan 1-3 kalimat per adegan, berurutan, semua kalimat ' +
      'harus tercakup tanpa loncat. 6-12 adegan (boleh lebih; lebih banyak potongan = lebih hidup). Visual harus memperjelas ucapan, variasikan kamera & aksi.\n' +
      'Pilihan bawaan (latar & benda lain BOLEH, lihat LATAR & ADEGAN BUKTI):\n' +
      '- latar bawaan: jalan, kota, taman, ruangan, kamar, kelas (+ latar aset di daftar aset)\n- waktu: pagi, siang, sore, malam\n' +
      '- kamera: dekat, sedang, jauh; gerak_kamera: diam, zoom_in, zoom_out, geser_kiri, geser_kanan, naik, goyang\n' +
      '- sorot (opsional, untuk mengarahkan mata penonton ke SATU tokoh/benda yang penting atau sedang bergerak): ' +
      '{"target":"<id tokoh> atau properti:<nomor urut mulai 0>","gerak":"ikuti|dorong|pindah|kejut|putar|kibas",' +
      '"dari":0-1,"sampai":0-1,"zoom":"dekat|sedang|jauh"}. ikuti = kamera mengikuti objek yang bergerak (kendaraan lewat, tokoh lari); ' +
      'dorong = pelan mendekat untuk momen penting/emosional; pindah = dari gambar lebar pindah fokus ke objek; kejut = crash zoom ' +
      'cepat untuk reaksi kaget/punchline (isi "dari" = detik kejutan dibagi durasi adegan); putar = memutari objek untuk fakta/momen ' +
      'dramatis; kibas = pindah super cepat. Sekitar otomatis diredupkan dan objek diterangi. Pakai di adegan yang memang punya ' +
      'fokus (sekitar 1 dari 2-3 adegan), jangan setiap adegan; momen klimaks/fakta utama paling cocok dengan kejut atau dorong.\n' +
      '- aksi karakter: diam, bicara, jalan, lari, kaget, lompat, sedih, menunjuk, melambai, berpikir, tertawa, bawa, duduk\n' +
      '- ekspresi: biasa, senang, kaget, sedih, marah; hadap: depan, kanan, kiri, belakang, serong_kanan, serong_kiri\n' +
      '- kostum (tokoh 2D & hibrida; tulis di adegan untuk semua tokoh atau di tiap karakter): penambang, pelaut, bangsawan, ksatria, ' +
      'astronot, ilmuwan, petani, musim_dingin, detektif, samurai, dokter, pramuka, tanpa. Pakai kostum yang cocok dengan latar & zaman ' +
      'supaya tokoh tidak mencolok (mis. tambang→penambang, kapal→pelaut, istana→bangsawan, luar angkasa→astronot). ' +
      'Latar terowongan_tambang, dek_kapal, aula_kerajaan otomatis memberi kostum; tulis "tanpa" kalau ingin baju asli.\n' +
      '- properti jenis: truk, mobil, motor, kantong_sampah, tong_sampah, meja, kursi, papan, gelas, piring, hp, buku, pohon, kotak, uang, ' +
      'rak (rak minimarket berisi barang), label_harga (kartu harga besar), kasir (meja kasir + layar angka). Semua properti boleh punya ' +
      '"teks" (tulisan di benda, maks 12 karakter, mis. "Rp9.900", "1911", "-40°C"); rak/label_harga/kasir menampilkannya di label/layar.\n' +
      '- efek: musik; tanda di atas kepala: "!"\n' +
      'Aturan posisi: x antara -3 dan 3, karakter z 0. Kendaraan di latar jalan/kota pakai z -2.6. Jalan/lari wajib punya ke_x. ' +
      'Kendaraan boleh masuk/keluar layar pakai x dan ke_x (misal 9 ke 2). teks_besar opsional, maksimal 4 kata, untuk momen penting saja. ' +
      'Karakter: definisikan sekali di "karakter": baju_jenis (kaos, kemeja, jaket, hoodie, seragam), warna hex untuk baju, celana, kulit, ' +
      'rambut, sepatu; opsional dalam (warna kaos dalam jaket), dasi (warna, untuk seragam), topi (warna), kacamata (true). ' +
      'Sesuaikan baju dengan cerita (seragam untuk pelajar, kemeja untuk kerja, hoodie/kaos untuk santai). ' +
      'lalu pakai id-nya di tiap adegan. Pakai karakter yang sama sepanjang video.\n' +
      'Gaya gambar: isi "gaya" dengan gaya yang diminta pemilik (lihat "Gaya gambar" di tugas). Kalau pemilik tidak menentukan, ' +
      'pakai HIBRIDA sebagai gaya utama channel RAJAR (fakta & cerita). Pilih gaya lain hanya bila isi video jelas lebih cocok, dan tulis ' +
      'alasannya di "alasan_gaya": kartun (santai/lucu/komedi ringan), relief (sains/edukasi), sinema (drama/serius), ' +
      'cetak_biru (teknik/cara kerja), berkas_kasus (misteri/kriminal/fakta mengejutkan), atlas (sejarah/tempat/perjalanan), ' +
      'stickman (penjelasan sederhana/komedi), animasi_2d (anak-anak/ceria), claymation (hangat/lucu/kerajinan), ' +
      'anime (emosional/remaja/sekolah), pixel_art (game/teknologi/nostalgia), komik (aksi/fakta seru/hiperbola), ' +
      'low_poly (retro/teknologi/futuristik), storybook (dongeng/kisah inspiratif/anak), hibrida (fakta sejarah/sains/"kok bisa": ' +
      'latar 3D sinematik + tokoh 2D datar, cocok untuk tempat bersejarah, tambang, luar angkasa, kota), standar.\n' +
      'MESIN ANIMASI: gaya hibrida otomatis memakai mesin 3D untuk latar (isi "mesin":"3d"). Untuk gaya 2D (kartun, animasi_2d, komik, ' +
      'anime, stickman, storybook) isi "mesin":"2d". Mesin 2D = kartun vektor datar memakai tokoh ' +
      '2D asli Raka & Pijar (lebih rapi & ekspresif). Latar 2D yang tersedia: jalan, kota, taman, ruangan, kamar, kelas. Properti 2D: ' +
      'truk, truk_sampah, mobil, motor, kantong_sampah, tong_sampah, meja, kursi, papan, gelas, boba, piring, makanan, hp, buku, pohon, ' +
      'kotak, kardus, uang (plus aset2d di daftar aset bila ada). Benda/latar lain boleh ditulis, nanti diajukan sebagai aset baru. ' +
      'Di mesin 2D: x tokoh antara -2 dan 2 (jarak antar tokoh minimal 1.2), "kamera" dekat/sedang/jauh dan "sorot" tetap berlaku. ' +
      'Gaya stickman di mesin 2D = orang-orangan garis di kertas buku (tokoh tetap dikenali dari cirinya), cocok untuk penjelasan sederhana/komedi. ' +
      'Gaya cetak_biru, claymation, low_poly, relief, pixel_art otomatis dirender 3D (boleh untuk adegan sisipan). ' +
      'Gaya hibrida memakai latar & properti 3D (jadi aset yang belum ada diajukan sebagai aset 3D) dengan tokoh 2D Raka & Pijar; ' +
      'di hibrida taruh tokoh berdekatan (x antara -1.2 dan 1.2) supaya tokoh tampil besar di layar. ' +
      'Aset bertipe aset2d hanya untuk mesin 2D; model/aset 3D hanya untuk mesin 3D.\n' +
      'MODEL SUBTITLE: wajib isi "sub_model" (satu untuk seluruh video) sesuai tema & nada video:\n' +
      '- satu_kata: 1 kata besar di tengah, paling menahan mata. Untuk fakta cepat/"kok bisa"/misteri/hook kuat, video < 45 detik, ' +
      'dan adegan yang tidak bergantung pada wajah tokoh.\n' +
      '- kata_kunci: kata yang diucapkan membesar & berwarna. Untuk fakta mengejutkan, angka/data, perbandingan, punchline lucu.\n' +
      '- karaoke: 4 kata, kata aktif diberi kotak. Untuk penjelasan cara kerja/langkah-langkah/sains yang perlu dibaca utuh.\n' +
      '- bioskop: kalimat panjang tipis & kalem. Untuk sejarah serius, tragedi, kisah emosional, narasi dokumenter.\n' +
      '- balon_komik: huruf komik dalam balon. Untuk komedi, aksi, legenda heroik (cocok dengan gaya komik).\n' +
      '- kotak_krem: kotak krem ala merek RAJAR. Untuk tips santai, kehidupan sehari-hari, video ringan yang ramah.\n' +
      '- ikut_gaya: subtitle bawaan gaya gambar; pakai bila ragu.\n' +
      'Tulis alasannya singkat di "alasan_sub".\n' +
      'HOOK & SOROTAN (berlaku di model subtitle apa pun): 3 detik pertama otomatis memakai subtitle satu_kata supaya hook menonjol ' +
      '(isi "sub_hook":"kata_kunci" untuk versi lain, atau "tanpa" kalau model utama sudah cukup menonjol). ' +
      'Isi "kata_sorot": 3-8 kata penting persis seperti di naskah (angka, tahun, nama, istilah kunci, kata kejutan); ' +
      'kata itu tampil membesar, berwarna & bergetar. Untuk momen paling penting tambahkan juga teks_besar di adegannya.\n' +
      'CAMPURAN GAYA (opsional): "gaya" di atas adalah gaya UTAMA. Sebuah adegan boleh diberi "gaya" sendiri HANYA bila isi ' +
      'adegan itu benar-benar berganti suasana/jenis, misalnya kilas balik sejarah → storybook/atlas, cara kerja mesin → cetak_biru, ' +
      'bukti/kejanggalan → berkas_kasus, momen dramatis → sinema, lelucon singkat → komik/stickman. Pertimbangkan dulu isinya: ' +
      'banyak video justru lebih kuat dengan SATU gaya saja, jadi jangan mencampur hanya supaya ramai. Kalau mencampur: maksimal 2 ' +
      'gaya tambahan, maksimal sepertiga jumlah adegan, adegan pertama (hook) dan terakhir tetap gaya utama, dan isi "alasan_gaya" ' +
      'satu kalimat. Kalau pemilik menulis "satu gaya" / "jangan campur", jangan mencampur.\n' +
      'Balas HANYA dengan blok ini (JSON valid, tanpa komentar):\n' +
      '=== STORYBOARD ===\n{"mesin":"3d","gaya":"hibrida","alasan_gaya":"(isi bila memilih gaya selain hibrida atau mencampur gaya)","sub_model":"satu_kata","alasan_sub":"fakta cepat, hook kuat","kata_sorot":["1911","kenari","beracun"],"karakter":{"A":{"baju_jenis":"hoodie","baju":"#ff7a59","celana":"#3a4a6b","kulit":"#e8b98a","rambut":"#1e140d"}},' +
      '"adegan":[{"kalimat":[0,1],"latar":"jalan","waktu":"sore","kamera":"sedang","gerak_kamera":"zoom_in",' +
      '"karakter":[{"id":"A","x":0,"aksi":"kaget","ekspresi":"kaget","tanda":"!"}],"properti":[{"jenis":"truk","x":9,"ke_x":2,"z":-2.6,"hadap":"kiri"}],' +
      '"efek":["musik"],"teks_besar":"...","nuansa":"#hex dari panduan visual (opsional)"}]}\n=== SELESAI STORYBOARD ==='
  },
  SUARA: {
    nama: 'Studio Suara', mesin: 'laptop',
    prompt: 'Membuat voice over dari blok NASKAH VO terakhir (dikerjakan worker laptop).'
  },
  VIDEO: {
    nama: 'Studio Video', mesin: 'laptop',
    prompt: 'Merakit video 9:16 dari voice over + subtitle (dikerjakan worker laptop).'
  },
  GABUNG: {
    nama: 'Studio Gabung', mesin: 'laptop',
    prompt: 'Menggabungkan episode-episode seri cerita jadi 1 video panjang (vertikal 9:16 & horizontal 16:9) dengan kartu judul tiap episode (dikerjakan worker laptop).'
  }
};

var GAYA = {
  kartun: 'Kartun (toon hangat, garis tinta)', relief: 'Relief (2.5D pastel ala peta ilmiah)',
  sinema: 'Sinema (gelap dramatis, cahaya hangat, letterbox)', cetak_biru: 'Cetak Biru (gambar teknik garis putih di biru)',
  berkas_kasus: 'Berkas Kasus (foto bukti di papan detektif)', atlas: 'Atlas Perjalanan (peta tua sepia + kompas)',
  stickman: 'Stickman (tokoh garis di kertas buku)', animasi_2d: 'Animasi 2D (flat, outline tebal)', standar: '3D Standar',
  claymation: 'Claymation (plastisin stop motion)', anime: 'Anime (cel shading cerah)', pixel_art: 'Pixel Art (piksel retro game)',
  komik: 'Komik (outline tebal + titik halftone)', low_poly: 'Low-Poly Retro (bentuk bersegi, senja)', storybook: 'Storybook (buku cerita cat air)',
  hibrida: 'Hibrida (latar 3D sinematik + tokoh 2D)'
};

var PROMPT_DIREKTUR =
  'Kamu Direktur Lentera. Pecah tugas dari pemilik menjadi langkah berurutan untuk divisi berikut:\n' +
  '- RISET: riset tren & ide\n- WRITER: hook & naskah (+ blok NASKAH VO)\n- SEO: judul, thumbnail, caption, hashtag\n' +
  '- QC: cek kualitas & versi final\n- ANIMASI: storyboard animasi 3D kartun dari naskah final\n' +
  '- SUARA: voice over (butuh naskah dari WRITER/QC)\n' +
  '- VIDEO: rakit video dari voice over + animasi (butuh SUARA sebelumnya)\n' +
  '- DATA: fakta berbasis data + sumber resmi (otomatis ditambahkan sebelum WRITER; pakai juga untuk tugas riset fakta)\n' +
  '- VISUAL: panduan warna & objek berdasarkan makna (otomatis ditambahkan sebelum ANIMASI)\n' +
  '- PAKET: paket upload siap pakai (judul, deskripsi, tag, caption TikTok, jadwal posting, sampul). Otomatis ditambahkan untuk ' +
  'video, jadi untuk tugas video tidak perlu SEO; SEO hanya untuk tugas tanpa video\n' +
  'Aturan: pakai divisi seperlunya saja (tugas kecil cukup 1-2 langkah). SUARA hanya jika diminta voice over atau video. ' +
  'VIDEO hanya jika diminta video jadi, dan harus didahului SUARA. Kalau ada VIDEO, taruh ANIMASI setelah naskah final ' +
  '(setelah QC) dan sebelum SUARA, kecuali pemilik minta tanpa animasi. QC sebaiknya sebelum SUARA. Maksimal 7 langkah. ' +
  'Instruksi tiap langkah harus spesifik. Balas HANYA JSON: ' +
  '{"ringkasan":"...","langkah":[{"divisi":"RISET","instruksi":"..."}]}';

/* ===================== SETUP ===================== */

/** Jalankan SEKALI dari editor Apps Script. */
function pasang() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(KOLOM).forEach(function (nama) {
    var sh = ss.getSheetByName(nama) || ss.insertSheet(nama);
    if (sh.getLastRow() === 0) {
      sh.appendRow(KOLOM[nama]);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, KOLOM[nama].length).setFontWeight('bold');
    }
  });
  if (!P.getProperty('DASH_TOKEN')) P.setProperty('DASH_TOKEN', Utilities.getUuid().replace(/-/g, '').slice(0, 20));
  var ada = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'jalankanKantor'; });
  if (!ada) ScriptApp.newTrigger('jalankanKantor').timeBased().everyMinutes(1).create();
  Logger.log('Siap. DASH_TOKEN = ' + P.getProperty('DASH_TOKEN'));
  var aktif = Object.keys(PROVIDER).filter(function (k) { return PROVIDER[k].key && providerAktif_(k); });
  Logger.log(aktif.length ? 'Provider aktif: ' + aktif.join(', ') : 'PERINGATAN: belum ada API key provider di Script Properties.');
}

/** Tes rute semua divisi teks dari editor (lihat Execution log). */
function tesAI() {
  DIVISI_TEKS.forEach(function (d) {
    try {
      var r = tesRute_(d);
      Logger.log(d + ' → ' + r.model + ' (' + r.ms + ' ms): ' + r.teks + (r.gagal.length ? '\n   gagal dulu: ' + r.gagal.join(' | ') : ''));
    } catch (err) { Logger.log(d + ' → GAGAL: ' + err.message); }
  });
}

/* ===================== WEB API ===================== */

function doGet(e) { return tangani_(e.parameter || {}); }

function doPost(e) {
  var data = {};
  try { data = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'Body bukan JSON' }); }
  return tangani_(data);
}

function tangani_(d) {
  if (!d.token || d.token !== P.getProperty('DASH_TOKEN')) return json_({ ok: false, error: 'Token salah' });
  try {
    switch (d.action) {
      case 'list':          return json_(daftar_());
      case 'tambah':        return json_(tambahTugas_(d));
      case 'ulang':         return json_(ulangTugas_(d.id));
      case 'hapus':         return json_(hapusTugas_(d.id));
      case 'revisi':        return json_(mintaRevisi_(d.id, d.catatan));
      case 'evaluasi':      return json_(mintaEvaluasi_(d));
      case 'audit':         return json_(mintaAudit_());
      case 'auditMingguan': return json_(aturAuditMingguan_(!!d.aktif));
      case 'hapusPelajaran': P.deleteProperty('PELAJARAN'); return json_({ ok: true });
      case 'brief':         P.setProperty('BRIEF_CHANNEL', String(d.brief || '').slice(0, 4000)); return json_({ ok: true });
      case 'jalankan':      jalankanKantor(); return json_({ ok: true });
      case 'simpanRute':    return json_(simpanRute_(d.rute));
      case 'tesRute':       return json_(tesRute_(d.divisi, d.rute));
      case 'daftarModel':   return json_(daftarModel_(d.provider));
      case 'jobLaptop':     return json_(ambilJobLaptop_());
      case 'laptopSelesai': return json_(laptopSelesai_(d));
      case 'jobClaude':     return json_(ambilJobClaude_());
      case 'claudeSelesai': return json_(laptopSelesai_(d));
      case 'lepasKlaim':    return json_(lepasKlaim_());
      case 'claudeTunda':   return json_(claudeTunda_(d));
      case 'simpanTren':    return json_(simpanTren_(d));
      case 'pantau':        return json_(mintaPantau_());
      case 'rencana':       return json_(mintaRencana_());
      case 'gambar':        return json_(gambar_(d.id));
      case 'video':         return json_(videoPotong_(d.id, d.mulai));
      case 'ideCerita':     return json_(mintaIdeCerita_());
      case 'seriBuat':      return json_(seriBuat_(d.id));
      case 'seriBuang':     return json_(seriBuang_(d.id));
      case 'seriGabung':    return json_(seriGabung_(d.id));
      case 'lengkapiVideo': return json_(lengkapiVideo_(d.id));
      case 'usulanJadikan': return json_(usulanJadikan_(d.id));
      case 'usulanBuang':   return json_(usulanBuang_(d.id));
      case 'ajukanAset':    return json_(ajukanAset_(d));
      case 'putusAset':     return json_(putusAset_(d));
      case 'jobAset':       return json_(jobAset_());
      case 'asetSelesai':   return json_(asetSelesai_(d));
      case 'asetTunda':     return json_(asetTunda_(d));
      case 'asetUlang':     return json_(asetUlang_(d));
      case 'videoUlang':    return json_(videoUlang_(d.id));
      case 'jeda':          return json_(jedaTugas_(d.id, d.nilai !== false));
      case 'jedaSemua':     P.setProperty('JEDA_SEMUA', d.nilai ? '1' : '0'); return json_({ ok: true, jedaSemua: !!d.nilai });
      case 'asetOtomatis':  P.setProperty('ASET_OTOMATIS', d.nilai ? '1' : '0'); return json_({ ok: true });
      case 'modelLaptop':   P.setProperty('MODEL_3D', JSON.stringify(d.model || {}).slice(0, 4000)); return json_({ ok: true });
      default:              return json_({ ok: false, error: 'Aksi tidak dikenal' });
    }
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function daftar_() {
  var tugas = baca_('Tugas').rows.reverse().slice(0, 60);
  var ids = {};
  tugas.forEach(function (t) { ids[t.id] = true; });
  var langkah = baca_('Langkah').rows.filter(function (l) { return ids[l.id_tugas]; });
  var laporan = baca_('Laporan').rows.reverse().slice(0, 40);
  [tugas, langkah, laporan].forEach(function (arr) { arr.forEach(function (o) { delete o._row; }); });
  return {
    ok: true, tugas: tugas, langkah: langkah, laporan: laporan,
    brief: P.getProperty('BRIEF_CHANNEL') || '',
    divisi: Object.keys(DIVISI).map(function (k) { return { kode: k, nama: DIVISI[k].nama, mesin: DIVISI[k].mesin }; }),
    provider: Object.keys(PROVIDER).map(function (k) {
      return { kode: k, nama: PROVIDER[k].nama, aktif: providerAktif_(k) };
    }),
    rute: ruteTersimpan_(),
    tren: trenSetelan_(), trenStatus: P.getProperty('TREN_STATUS') || '',
    trenVideo: JSON.parse(P.getProperty('TREN_VIDEO') || '[]'),
    aset: daftarAset_(), asetOtomatis: P.getProperty('ASET_OTOMATIS') === '1', jedaSemua: jedaSemua_(),
    pelajaran: JSON.parse(P.getProperty('PELAJARAN') || '[]'), auditMingguan: !!P.getProperty('AUDIT_TRIGGER'),
    usulan: bacaUsulan_().filter(function (u) { return u.status === 'baru'; }), usulanStatus: P.getProperty('USULAN_STATUS') || '',
    seri: daftarSeri_(), ceritaStatus: P.getProperty('CERITA_STATUS') || ''
  };
}

/* ===================== RUTE MODEL ===================== */

function providerAktif_(kode) {
  var p = PROVIDER[kode];
  if (!p) return false;
  return (p.jenis === 'laptop' || p.jenis === 'antrean') ? true : !!P.getProperty(p.key);
}

/** Rute lengkap per divisi teks (tersimpan digabung default). */
function ruteTersimpan_() {
  var simpan = {};
  try { simpan = JSON.parse(P.getProperty('RUTE') || '{}'); } catch (e) {}
  var out = {};
  DIVISI_TEKS.forEach(function (d) { out[d] = (simpan[d] && simpan[d].length) ? simpan[d] : RUTE_DEFAULT[d]; });
  return out;
}

/** Rute yang benar-benar bisa dipakai: buang provider yang key-nya belum diisi. */
function ruteAktif_(divisi) {
  var r = ruteTersimpan_()[divisi] || RUTE_DEFAULT.WRITER;
  return r.filter(function (e) { return providerAktif_(String(e).split(':')[0]); });
}

function cekEntri_(e) {
  e = String(e || '').trim();
  var i = e.indexOf(':');
  if (i < 1 || i === e.length - 1) throw new Error('Format salah "' + e + '" (harus provider:model)');
  var prov = e.slice(0, i);
  if (!PROVIDER[prov]) throw new Error('Provider tidak dikenal: ' + prov);
  return e;
}

function simpanRute_(rute) {
  if (!rute || typeof rute !== 'object') return { ok: false, error: 'Rute kosong' };
  var bersih = {};
  DIVISI_TEKS.forEach(function (d) {
    if (!rute[d]) return;
    var daftar = rute[d].map(cekEntri_).filter(function (e, i, a) { return a.indexOf(e) === i; }).slice(0, 8);
    if (d === 'DIREKTUR' && daftar.some(bukanLangsung_)) {
      throw new Error('Direktur harus pakai model cloud langsung (bukan laptop:/claude:)');
    }
    if (daftar.length) bersih[d] = daftar;
  });
  P.setProperty('RUTE', JSON.stringify(bersih));
  return { ok: true, rute: ruteTersimpan_() };
}

function tesRute_(divisi, ruteCoba) {
  var rute = ruteCoba ? ruteCoba.map(cekEntri_) : ruteAktif_(divisi);
  rute = rute.filter(function (e) { return !bukanLangsung_(e); });
  var mulai = Date.now();
  var r = panggilRute_(rute, 'Jawab sangat singkat dalam bahasa Indonesia.',
    'Sebutkan satu ide judul video pendek tentang kehidupan mahasiswa. Satu baris saja.', { suhu: 0.7 });
  return { ok: true, model: r.model, teks: potong_(r.teks, 300), ms: Date.now() - mulai, gagal: r.gagal };
}

function daftarModel_(kode) {
  var p = PROVIDER[kode];
  if (!p || p.jenis === 'laptop') return { ok: false, error: 'Provider ini tidak punya daftar model online' };
  var key = P.getProperty(p.key);
  if (!key) return { ok: false, error: 'Isi ' + p.key + ' di Script Properties dulu' };
  var res, data, ids = [];
  if (p.jenis === 'gemini') {
    res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200',
      { headers: { 'x-goog-api-key': key }, muteHttpExceptions: true });
    data = JSON.parse(res.getContentText() || '{}');
    ids = (data.models || []).filter(function (m) {
      return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0;
    }).map(function (m) { return String(m.name).replace('models/', ''); });
  } else {
    res = UrlFetchApp.fetch(p.daftar || (p.base + '/models'),
      { headers: { Authorization: 'Bearer ' + key }, muteHttpExceptions: true });
    data = JSON.parse(res.getContentText() || '{}');
    var arr = Array.isArray(data) ? data : (data.data || data.models || []);
    ids = arr.map(function (m) { return m.id || m.name; }).filter(Boolean);
    if (kode === 'openrouter') ids = ids.filter(function (id) { return /:free$/.test(id); });
  }
  if (res.getResponseCode() !== 200) return { ok: false, error: 'HTTP ' + res.getResponseCode() };
  ids.sort();
  return { ok: true, models: ids.map(function (id) { return kode + ':' + id; }) };
}

function tambahTugas_(d) {
  var teks = String(d.tugas || '').trim();
  if (!teks) return { ok: false, error: 'Tugas kosong' };
  var divisi = String(d.divisi || 'AUTO').toUpperCase();
  if (divisi !== 'AUTO' && !DIVISI[divisi]) return { ok: false, error: 'Divisi tidak dikenal' };
  var gaya = String(d.gaya || '').toLowerCase();
  if (gaya && gaya !== 'auto' && !GAYA[gaya]) return { ok: false, error: 'Gaya tidak dikenal' };
  if (gaya === 'auto') gaya = '';
  pastikanKolom_('Tugas');
  var id = 'T' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyMMddHHmmss');
  tambahBaris_('Tugas', {
    id: id, dibuat: new Date(), tugas: teks, divisi: divisi, prioritas: d.prioritas || 'Normal',
    deadline: d.deadline || '', status: 'Baru', progres: '', diupdate: new Date(), hasil_akhir: '', gaya: gaya
  });
  return { ok: true, id: id };
}

function ulangTugas_(id) {
  baca_('Langkah').rows.forEach(function (l) {
    if (l.id_tugas === id && l.status !== 'Selesai') ubah_('Langkah', l._row, { status: 'Menunggu', model: '', diupdate: new Date() });
  });
  var t = cariTugas_(id);
  if (!t) return { ok: false, error: 'Tugas tidak ada' };
  var adaLangkah = baca_('Langkah').rows.some(function (l) { return l.id_tugas === id; });
  ubah_('Tugas', t._row, { status: adaLangkah ? 'Dikerjakan' : 'Baru', diupdate: new Date() });
  if (adaLangkah) segarkanTugas_(id);
  return { ok: true };
}

/* ===================== HOOK, EVALUASI & AUDIT =====================
 * Diadaptasi dari youtube-agent-skill (MIT, github.com/Jakeschincariol/youtube-agent-skill):
 * 21 rumus hook, skor hook 5 sifat (dibuat ulang untuk bahasa Indonesia), analisis retensi, audit satu perbaikan.
 */

var RUMUS_HOOK =
  '\n\nRUMUS HOOK (hook = 1-3 kalimat pertama; untuk Shorts, 3 detik pertama menentukan orang lanjut atau geser). ' +
  'Hook harus: (a) langsung menepati janji judul di kalimat pertama, (b) membuka pertanyaan yang belum terjawab, ' +
  '(c) memberi tanda jawabannya memang ada. Aturan: satu ide saja; angka/nama spesifik mengalahkan kata besar ("1 dari 3 orang" > ' +
  '"banyak sekali"); 9-24 kata; JANGAN buka dengan perkenalan, salam, atau ajakan subscribe. Pilih 5 rumus BERBEDA dari daftar ini, ' +
  'sebut nama rumusnya di tiap hook:\n' +
  '1 Statistik: angka mengejutkan, lalu akibatnya (angka wajib dari FAKTA DATA)\n' +
  '2 Hasil orang lain: hasil tokoh/lembaga bernama, lalu mekanismenya (jangan mengarang)\n' +
  '3 Kesalahan: sebut kesalahan yang mungkin sedang penonton lakukan/percayai\n' +
  '4 Membalik anggapan: anggapan umum, lalu dibantah dengan bukti\n' +
  '5 Pengungkapan: janji menunjukkan sesuatu yang spesifik, lalu tunjukkan cepat\n' +
  '6 Paling: yang ter- di kategorinya, sebut apa yang dikalahkan\n' +
  '7 Jam: batasi waktu jawabannya ("dalam 30 detik...") dan tepati\n' +
  '8 Percobaan: "kalau kamu melakukan X selama Y, ini yang terjadi" dengan taruhan nyata\n' +
  '9 Pertanyaan: pertanyaan persis yang diketik penonton di pencarian\n' +
  '10 Sebelum-sesudah: dua keadaan, satu potongan di antaranya (butuh visual)\n' +
  '11 Bedah: membongkar sesuatu yang nyata, sebut berapa yang dibedah\n' +
  '12 Gabungan: dua hal bernama digabung jadi satu hasil\n' +
  '13 Peringatan: kerugian yang sebentar lagi dialami penonton (harus nyata)\n' +
  '14 Daftar: jumlah pasti di kalimat pertama, tiap item berbeda jenis\n' +
  '15 Bukti dulu: tunjukkan buktinya dulu, jelaskan kemudian\n' +
  '16 Orang dalam: informasi dari dalam sebuah sistem (jangan mengaku akses yang tidak ada)\n' +
  '17 Mustahil: klaim yang terdengar tidak mungkin, buktikan dalam beberapa detik\n' +
  '18 Perbandingan: dua pilihan bernama, satu pemenang, sebut yang kalah\n' +
  '19 Asal-usul: dari mana sesuatu sebenarnya berasal\n' +
  '20 Tenggat: sesuatu berubah pada tanggal tertentu (hanya tanggal nyata)\n' +
  '21 Sapa langsung: sebut penonton yang dituju di 6 kata pertama, makin sempit makin kuat\n' +
  'Struktur setelah hook: satu kalimat "video ini akan..." lalu langsung masuk; satu ide per ketukan dengan apa yang tampil ' +
  'di layar; tepati janji hook secara eksplisit; tutup dengan SATU ajakan saja.';

var KATA_ISI = ['jadi', 'nah', 'sebenarnya', 'sebenernya', 'banget', 'sih', 'dong', 'guys', 'halo', 'hai', 'selamat', 'datang',
  'subscribe', 'channel', 'kali', 'aja', 'pokoknya', 'gitu'];
var KATA_KABUR = ['luar', 'biasa', 'gila', 'keren', 'rahasia', 'dahsyat', 'terbaik', 'ajaib', 'heboh', 'wow', 'mengejutkan',
  'menakjubkan', 'viral', 'paling', 'super'];

/** Skor hook 0-100 untuk 5 sifat (spesifik, menyapa, taruhan, penasaran, ringkas). Vonis = 60% rata-rata + 40% sifat terlemah.
 *  Seperti aslinya: skor rendah = alasan merevisi, skor tinggi bukan jaminan viral. */
function skorHook_(t) {
  t = String(t || '').replace(/^(?:Pak |Bu |Kak )?[A-Z][a-z]+(?: [A-Z][a-z]+)?:\s*/gm, '').trim();
  var w = t.toLowerCase().match(/[a-z0-9'%.,]+/g) || [];
  var hitung = function (re) { return (t.match(re) || []).length; };
  var angka = hitung(/\b\d[\d.,]*\s?(%|persen|ribu|juta|miliar|triliun|km|kg|meter|derajat|°)?|\b(se|dua|tiga|empat|lima|sepuluh|seratus|seribu)(per\w+|ratus|ribu|juta)\b|\b\d+\s?(detik|menit|jam|hari|minggu|bulan|tahun)\b/gi);
  var kabur = w.filter(function (x) { return KATA_KABUR.indexOf(x) >= 0; }).length;
  var isi = w.filter(function (x) { return KATA_ISI.indexOf(x) >= 0; }).length;
  var nama = t.split(/\s+/).slice(1).filter(function (x) { return /^[A-Z]/.test(x); }).length;
  var klem = function (x) { return Math.max(0, Math.min(100, Math.round(x))); };
  var p = {
    SPESIFIK: klem(34 + angka * 22 - kabur * 16 - isi * 5 + Math.min(18, nama * 6)),
    MENYAPA: klem(26 + hitung(/\b(kamu|kalian|lu|lo|elo|anda|mu)\b/gi) * 20 +
      (/\b(kamu|kalian|lu|lo|elo|anda)\b/i.test(t.split(/\s+/).slice(0, 6).join(' ')) ? 30 : 0)),
    TARUHAN: klem(22 + hitung(/\b(rugi|hilang|kehilangan|buang|gagal|bahaya|berbahaya|mati|tewas|risiko|salah|keliru|jangan|berhenti|rusak|terlambat|punah|meledak|sakit|racun)\b/gi) * 26 + (angka ? 14 : 0)),
    PENASARAN: klem(24 + hitung(/\b(kenapa|mengapa|gimana|bagaimana|apa|siapa|ternyata|padahal|tapi|tetapi|kecuali|hampir|alasan|sebenarnya|diam-diam)\b/gi) * 17 +
      (/\?\s*$/.test(t) ? 18 : 0) - (/\b(karena|sehingga|artinya|yaitu)\b/i.test(t) ? 18 : 0)),
    RINGKAS: (function (n) { return n === 0 ? 0 : n >= 9 && n <= 24 ? 100 : n < 9 ? Math.max(30, 100 - (9 - n) * 11) : Math.max(10, 100 - (n - 24) * 7); })(w.length)
  };
  var v = Object.keys(p).map(function (k) { return p[k]; });
  var vonis = Math.round(0.6 * v.reduce(function (a, b) { return a + b; }, 0) / v.length + 0.4 * Math.min.apply(null, v));
  var lemah = Object.keys(p).sort(function (a, b) { return p[a] - p[b]; })[0];
  var SARAN = { SPESIFIK: 'ganti satu kata sifat dengan angka, nama, atau tanggal', MENYAPA: 'pakai "kamu" di 6 kata pertama',
    TARUHAN: 'sebut apa ruginya kalau penonton tetap seperti sekarang', PENASARAN: 'buang separuh kalimat yang menjawab dirinya sendiri',
    RINGKAS: 'buat 9-24 kata' };
  return { sifat: p, vonis: vonis, kelas: vonis >= 72 ? 'KUAT' : vonis >= 55 ? 'CUKUP' : 'LEMAH', lemah: lemah, saran: SARAN[lemah], hook: t };
}

/** Hook = 1-2 kalimat pertama blok NASKAH VO (maks 30 kata). */
function hookDariNaskah_(teks) {
  var m = /=+\s*NASKAH VO\s*=+([\s\S]*?)=+\s*SELESAI\s*=+/i.exec(String(teks || ''));
  if (!m) return '';
  var bersih = m[1].replace(/\[[^\]\n]*\]|\*/g, '').replace(/^\s*(?:Pak |Bu |Kak )?[A-Z][a-z]+(?: [A-Z][a-z]+)?:\s*/gm, '').replace(/\s+/g, ' ').trim();
  var kal = bersih.match(/[^.!?]+[.!?]*/g) || [bersih];
  var h = kal[0];
  if (h.split(' ').length < 9 && kal[1]) h += ' ' + kal[1];
  return h.split(' ').slice(0, 30).join(' ').trim();
}

function panelHook_(s) {
  return '\n\n=== SKOR HOOK OTOMATIS ===\nHook: ' + s.hook + '\n' + Object.keys(s.sifat).map(function (k) {
    return k + ' ' + s.sifat[k];
  }).join(' · ') + '\nVONIS ' + s.vonis + ' (' + s.kelas + ') · terlemah: ' + s.lemah + ' → ' + s.saran +
    '\n(Skor rendah = alasan merevisi; skor tinggi bukan jaminan viral.)\n=== SELESAI SKOR ===';
}

/* ---------- retensi ---------- */

/** Port retention.py: dari CSV ekspor YouTube Studio (posisi, % menonton) → kebocoran hook, jurang, luncuran. */
function analisisRetensi_(csv, durasi) {
  var rows = [];
  String(csv || '').split(/\r?\n/).forEach(function (baris) {
    var nums = baris.split(/[,;\t]/).map(function (c) {
      c = c.trim().replace(/%/g, '').replace(/"/g, '');
      return c === '' || isNaN(Number(c)) ? null : Number(c);
    }).filter(function (n) { return n !== null; });
    if (nums.length >= 2) rows.push([nums[0], nums[1]]);
  });
  if (rows.length < 8) return null;
  var xs = rows.map(function (r) { return r[0]; }), ys = rows.map(function (r) { return r[1]; });
  if (Math.max.apply(null, ys) <= 1.5) ys = ys.map(function (y) { return y * 100; });   // 0-1 → persen
  var pctAxis = Math.max.apply(null, xs) <= 100.5 && !(durasi && Math.max.apply(null, xs) > durasi * 0.9 && Math.max.apply(null, xs) <= durasi * 1.1);
  if (Math.max.apply(null, xs) <= 1.01) { xs = xs.map(function (x) { return x * 100; }); pctAxis = true; }
  var detik = function (x) { return pctAxis ? (durasi ? x / 100 * durasi : null) : x; };
  var awal = ys[0] || 100;
  var batasDetik = durasi && durasi <= 75 ? 3 : 30;                       // Shorts: 3 detik pertama
  var batas = pctAxis ? (durasi ? batasDetik / durasi * 100 : 10) : batasDetik;
  var akhirHook = awal;
  for (var k = 0; k < xs.length; k++) if (xs[k] <= batas) akhirHook = Math.min(akhirHook, ys[k]);
  var turun = [];
  for (var i = 1; i < xs.length; i++) turun.push({ laju: (ys[i - 1] - ys[i]) / (xs[i] - xs[i - 1] || 1), dari: xs[i - 1], ke: xs[i], hilang: ys[i - 1] - ys[i] });
  var jurang = turun.slice().sort(function (a, b) { return b.laju - a.laju; }).slice(0, 5).filter(function (d) { return d.hilang > 0.8; })
    .map(function (d) { return { dari: d.dari, hilang: Math.round(d.hilang * 10) / 10, detik: detik(d.dari) }; });
  var tengah = turun.filter(function (d) { return d.dari > batas; });
  return {
    titik: rows.length, awal: awal, akhir: ys[ys.length - 1], kebocoranHook: Math.round((awal - akhirHook) * 10) / 10,
    batasHookDetik: batasDetik, jurang: jurang, luncuran: tengah.length ? Math.round(tengah.reduce(function (a, d) { return a + d.laju; }, 0) / tengah.length * 1000) / 1000 : 0,
    sumbuPersen: pctAxis
  };
}

/** Kalimat naskah yang kira-kira sedang diucapkan pada detik tertentu (perkiraan dari proporsi kata). */
function kalimatPada_(naskah, detik, durasi) {
  var kal = String(naskah || '').replace(/^(?:Pak |Bu |Kak )?[A-Z][a-z]+(?: [A-Z][a-z]+)?:\s*/gm, '').replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*/g) || [];
  if (!kal.length || detik == null || !durasi) return '';
  var total = kal.join(' ').split(' ').length, jalan = 0, target = detik / durasi * total;
  for (var i = 0; i < kal.length; i++) { jalan += kal[i].trim().split(' ').length; if (jalan >= target) return kal[i].trim(); }
  return kal[kal.length - 1].trim();
}

/** Pemilik mengirim data performa video → langkah Divisi Evaluasi di ujung tugas. */
function mintaEvaluasi_(d) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t = cariTugas_(d.id);
    if (!t) return { ok: false, error: 'Tugas tidak ada' };
    var ls = baca_('Langkah').rows.filter(function (l) { return l.id_tugas === d.id; });
    if (ls.some(function (l) { return l.status !== 'Selesai'; })) return { ok: false, error: 'Tunggu tugas selesai dulu' };
    var naskahL = ls.filter(function (l) { return /=+\s*NASKAH VO/i.test(l.output || ''); }).sort(function (a, b) { return b.urutan - a.urutan; })[0];
    var m = naskahL && /=+\s*NASKAH VO\s*=+([\s\S]*?)=+\s*SELESAI\s*=+/i.exec(naskahL.output);
    var naskah = m ? m[1].trim() : '';
    var durasi = Number(d.durasi) || (naskah ? Math.round(naskah.split(/\s+/).length / 2.6) : 0);
    var r = d.csv ? analisisRetensi_(d.csv, durasi) : null;
    if (d.csv && !r) return { ok: false, error: 'CSV retensi tidak terbaca (butuh minimal 8 baris angka: posisi, % menonton)' };
    if (!r && !String(d.angka || '').trim()) return { ok: false, error: 'Isi CSV retensi atau angka performa dulu' };
    var data = 'DATA PERFORMA dari pemilik (' + (d.platform || 'YouTube') + '):\n';
    if (r) {
      data += 'Retensi: mulai ' + r.awal + '% → akhir ' + r.akhir + '%. KEBOCORAN HOOK (' + r.batasHookDetik + ' detik pertama): ' +
        r.kebocoranHook + '% hilang [' + (r.kebocoranHook < 25 ? 'sehat' : r.kebocoranHook < 40 ? 'bocor' : 'parah') + '].\n' +
        'JURANG (penurunan paling tajam):\n' + (r.jurang.length ? r.jurang.map(function (j) {
          var kal = kalimatPada_(naskah, j.detik, durasi);
          return '- di ' + (j.detik != null ? Math.round(j.detik * 10) / 10 + ' dtk' : j.dari + '%') + ': -' + j.hilang + '%' +
            (kal ? ' · kira-kira saat kalimat: "' + kal.slice(0, 140) + '"' : '');
        }).join('\n') : '- tidak ada jurang berarti') + '\nLUNCURAN rata-rata di tengah: ' + r.luncuran + ' per satuan posisi.\n';
    }
    if (String(d.angka || '').trim()) data += 'Angka lain: ' + String(d.angka).slice(0, 1500) + '\n';
    if (durasi) data += 'Durasi video: ' + durasi + ' detik' + (d.durasi ? '' : ' (perkiraan dari panjang naskah)') + '.\n';
    var n = ls.reduce(function (a, l) { return Math.max(a, Number(l.urutan) || 0); }, 0) + 1;
    tambahBaris_('Langkah', { id: d.id + '-' + n, id_tugas: d.id, urutan: n, divisi: 'EVALUASI', instruksi: data.slice(0, 4500),
      status: 'Menunggu', output: '', model: '', diupdate: new Date() });
    ubah_('Tugas', t._row, { status: 'Dikerjakan', diupdate: new Date() });
    tambahLaporan_(d.id, 'EVALUASI', 'Data performa diterima', data.slice(0, 600));
    segarkanTugas_(d.id);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/** Pelajaran dari Divisi Evaluasi disimpan & dibagikan ke divisi lain (umpan balik dari penonton nyata). */
function simpanPelajaran_(idTugas, teks) {
  var m = /=+\s*PELAJARAN\s*=+([\s\S]*?)=+\s*SELESAI PELAJARAN\s*=+/i.exec(String(teks || ''));
  if (!m) return;
  var poin = m[1].split(/\n/).map(function (x) { return x.replace(/^[-*•\d.)\s]+/, '').trim(); }).filter(function (x) { return x.length > 8; }).slice(0, 3);
  if (!poin.length) return;
  var semua = JSON.parse(P.getProperty('PELAJARAN') || '[]');
  poin.forEach(function (p) { semua.unshift({ waktu: new Date().toISOString(), tugas: idTugas, poin: p.slice(0, 300) }); });
  P.setProperty('PELAJARAN', JSON.stringify(semua.slice(0, 15)));
}

function pelajaranTeks_() {
  var semua = JSON.parse(P.getProperty('PELAJARAN') || '[]');
  if (!semua.length) return '';
  return '\n\nPELAJARAN DARI PENONTON NYATA (hasil evaluasi video sebelumnya, terbaru di atas; terapkan bila relevan):\n' +
    semua.slice(0, 10).map(function (x) { return '- ' + x.poin; }).join('\n');
}

/* ---------- audit channel ---------- */

/** Audit otomatis tiap Minggu jam 20.00 (waktu skrip). Dilewati kalau sejak audit terakhir tidak ada video baru selesai. */
function aturAuditMingguan_(aktif) {
  var lama = P.getProperty('AUDIT_TRIGGER');
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'auditMingguan' && (!lama || t.getUniqueId() === lama)) ScriptApp.deleteTrigger(t);
  });
  P.deleteProperty('AUDIT_TRIGGER');
  if (aktif) {
    var t = ScriptApp.newTrigger('auditMingguan').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(20).create();
    P.setProperty('AUDIT_TRIGGER', t.getUniqueId());
  }
  return { ok: true, aktif: !!aktif };
}

function auditMingguan() {
  var terakhir = Number(P.getProperty('AUDIT_TERAKHIR') || 0);
  var baru = baca_('Tugas').rows.some(function (t) {
    return t.status === 'Selesai' && t.divisi !== 'AUDIT' && new Date(t.diupdate).getTime() > terakhir;
  });
  if (!baru) return;
  mintaAudit_();
}

function mintaAudit_() {
  P.setProperty('AUDIT_TERAKHIR', String(Date.now()));
  return tambahTugas_({ tugas: 'Audit channel: tinjau video-video terakhir dan beri SATU perbaikan paling penting.', divisi: 'AUDIT', prioritas: 'Normal' });
}

function auditTeks_() {
  var tugas = baca_('Tugas').rows.filter(function (t) { return t.status === 'Selesai' && t.divisi !== 'AUDIT'; })
    .sort(function (a, b) { return new Date(b.diupdate) - new Date(a.diupdate); });
  var semua = baca_('Langkah').rows;
  var baris = [];
  tugas.forEach(function (t) {
    if (baris.length >= 10) return;
    var ls = semua.filter(function (l) { return l.id_tugas === t.id && l.status === 'Selesai'; }).sort(function (a, b) { return b.urutan - a.urutan; });
    if (!ls.some(function (l) { return l.divisi === 'VIDEO' || l.divisi === 'PAKET'; })) return;
    var cari = function (re) { for (var i = 0; i < ls.length; i++) { var m = re.exec(ls[i].output || ''); if (m) return m; } return null; };
    var pk = cari(/=+\s*PAKET UPLOAD\s*=+([\s\S]*?)=+\s*SELESAI PAKET\s*=+/i), paket = {};
    try { paket = pk ? jsonPertama_(pk[1].replace(/```(json)?/g, '').replace(/,\s*([}\]])/g, '$1')) : {}; } catch (e) {}
    var skor = cari(/VONIS (\d+) \((\w+)\)/);
    var hook = cari(/Hook: (.+)/);
    var ev = ls.filter(function (l) { return l.divisi === 'EVALUASI'; })[0];
    baris.push('- ' + Utilities.formatDate(new Date(t.diupdate), 'Asia/Jakarta', 'dd MMM') + ' | judul: ' +
      ((paket.youtube || {}).judul || potong_(t.tugas, 80)) + ' | sampul: ' + ((paket.sampul || {}).teks || '-') + ' [' + ((paket.sampul || {}).kategori || '-') + ']' +
      ' | gaya: ' + (t.gaya || 'auto') + ' | hook: ' + (hook ? '"' + potong_(hook[1], 120) + '"' : '-') + (skor ? ' (skor ' + skor[1] + ' ' + skor[2] + ')' : '') +
      ' | evaluasi: ' + (ev ? potong_(String(ev.output).replace(/\s+/g, ' '), 260) : 'belum ada data penonton'));
  });
  return '\n\nDATA CHANNEL (video terakhir, terbaru di atas; tanggal = selesai dibuat, bukan tanggal upload):\n' +
    (baris.length ? baris.join('\n') : '- belum ada video selesai') + pelajaranTeks_();
}

/* ===================== REVISI ===================== */

var URUT_REVISI = ['RISET', 'DATA', 'WRITER', 'QC', 'VISUAL', 'ANIMASI', 'PAKET', 'SEO', 'SUARA', 'VIDEO'];

/** Pemilik minta revisi: tambahkan langkah Divisi Revisi di ujung tugas yang sudah selesai. */
function mintaRevisi_(id, catatan) {
  catatan = String(catatan || '').trim();
  if (!catatan) return { ok: false, error: 'Tulis dulu catatan revisinya' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t = cariTugas_(id);
    if (!t) return { ok: false, error: 'Tugas tidak ada' };
    var ls = baca_('Langkah').rows.filter(function (l) { return l.id_tugas === id; });
    if (ls.some(function (l) { return l.status !== 'Selesai'; })) return { ok: false, error: 'Tunggu tugas selesai dulu sebelum revisi' };
    var n = ls.reduce(function (m, l) { return Math.max(m, Number(l.urutan) || 0); }, 0) + 1;
    var ke = ls.filter(function (l) { return l.divisi === 'REVISI'; }).length + 1;
    tambahBaris_('Langkah', {
      id: id + '-' + n, id_tugas: id, urutan: n, divisi: 'REVISI', instruksi: 'Revisi ke-' + ke + ' dari pemilik: ' + catatan.slice(0, 1500),
      status: 'Menunggu', output: '', model: '', diupdate: new Date()
    });
    ubah_('Tugas', t._row, { status: 'Dikerjakan', diupdate: new Date() });
    tambahLaporan_(id, 'REVISI', 'Revisi ke-' + ke + ' diminta', catatan.slice(0, 600));
    segarkanTugas_(id);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/** Baca rencana Divisi Revisi, lengkapi divisi yang terdampak, lalu antrekan sebagai langkah baru. */
function terapkanRevisi_(t, l, teks, semua) {
  var m = /=+\s*RENCANA REVISI\s*=+([\s\S]*?)=+\s*SELESAI REVISI\s*=+/i.exec(String(teks));
  var o = parseJSON_(m ? m[1] : teks);
  var lama = semua.filter(function (x) { return x.id_tugas === t.id; });
  var adaVideo = lama.some(function (x) { return x.divisi === 'VIDEO'; });
  var instr = {};
  (o.ulang || []).forEach(function (u) {
    var d = String(u && u.divisi || '').toUpperCase();
    if (URUT_REVISI.indexOf(d) >= 0 && d !== 'SUARA' && d !== 'VIDEO') instr[d] = String(u.instruksi || '').slice(0, 1500);
  });
  var gaya = String(o.gaya || '').trim();
  if (gaya && GAYA[gaya] && gaya !== t.gaya) {
    pastikanKolom_('Tugas');
    ubah_('Tugas', t._row, { gaya: gaya });
  } else gaya = '';
  var ringkas = String(o.ringkasan || 'Sesuaikan dengan catatan revisi pemilik.');
  var ikut = function (d, alasan) { if (!(d in instr)) instr[d] = alasan + ' Catatan revisi: ' + ringkas; };
  if (instr.RISET != null) ikut('DATA', 'Perbarui fakta & sumber sesuai ide/sudut baru.');
  if (instr.DATA != null) ikut('WRITER', 'Perbarui naskah dengan fakta & sumber terbaru.');
  if (instr.WRITER != null) ikut('QC', 'Periksa naskah versi revisi.');
  var sampulSaja = false;
  if (adaVideo) {
    var naskahBerubah = instr.WRITER != null || instr.QC != null;
    if (naskahBerubah) ikut('VISUAL', 'Sesuaikan panduan warna & objek dengan naskah revisi.');
    if (instr.VISUAL != null) ikut('ANIMASI', 'Terapkan panduan visual terbaru ke storyboard.');
    if (naskahBerubah) {
      ikut('ANIMASI', 'Sesuaikan storyboard dengan naskah revisi (pertahankan yang masih cocok).');
      ikut('SUARA', 'Buat ulang voice over dari naskah revisi.');
    }
    if (naskahBerubah || instr.ANIMASI != null) ikut('PAKET', 'Sesuaikan paket upload dan sampul dengan video revisi.');
    if (naskahBerubah || instr.ANIMASI != null || gaya) ikut('VIDEO', 'Render ulang video.');
    else if (instr.PAKET != null) { instr.VIDEO = '[SAMPUL SAJA] Render ulang sampul & paket, video lama dipakai.'; sampulSaja = true; }
    delete instr.SEO;
  } else {
    ['VISUAL', 'ANIMASI', 'PAKET', 'SUARA', 'VIDEO'].forEach(function (d) { delete instr[d]; });
  }
  var urut = URUT_REVISI.filter(function (d) { return d in instr; });
  if (!urut.length) throw new Error('Divisi Revisi tidak menemukan langkah yang perlu diulang. Tulis catatan yang lebih spesifik.');
  var n = Number(l.urutan);
  urut.forEach(function (d, i) {
    tambahBaris_('Langkah', {
      id: t.id + '-' + (n + i + 1), id_tugas: t.id, urutan: n + i + 1, divisi: d, instruksi: 'REVISI: ' + instr[d],
      status: 'Menunggu', output: '', model: '', diupdate: new Date()
    });
  });
  return ringkas + (gaya ? '\nGaya gambar diganti ke: ' + GAYA[gaya] : '') + '\n\nDiulang: ' +
    urut.map(function (d) { return DIVISI[d].nama + (d === 'VIDEO' && sampulSaja ? ' (sampul saja)' : ''); }).join(' → ');
}

function hapusTugas_(id) {
  ['Langkah', 'Tugas'].forEach(function (nama) {
    var tb = baca_(nama);
    var key = nama === 'Tugas' ? 'id' : 'id_tugas';
    tb.rows.filter(function (r) { return r[key] === id; }).reverse()
      .forEach(function (r) { tb.sh.deleteRow(r._row); });
  });
  return { ok: true };
}

/* ===================== PEMANTAU TREN ===================== */
// Cari video outlier (view jauh di atas median channel-nya sendiri) di niche pemilik,
// bedah hook 30 detik pertamanya dengan Gemini, lalu jadikan laporan + bahan ide Direktur.
// Butuh layanan lanjutan "YouTube Data API v3" (Services → YouTube) di editor Apps Script.

var TREN_DEFAULT = { kata: [], channel: [], format: 'short', hari: 14, wilayah: 'ID', bahasa: 'id', jam: 7 };
var KOLOM_TREN = ['tanggal', 'video_id', 'judul', 'channel', 'subscriber', 'views', 'median_channel', 'skor',
  'umur_hari', 'durasi_detik', 'sumber', 'url', 'hook'];
var BATAS_TREN_MS = 280000;

var PROMPT_TREN =
  'Kamu Pemantau Tren Lentera. Kamu dapat daftar video OUTLIER (skor = view dibagi median view channel-nya; ' +
  'skor 3+ artinya idenya terbukti, bukan karena channel-nya besar) beserta bedah hook 30 detik pertamanya. ' +
  'Tulis laporan ringkas berbahasa Indonesia:\n' +
  '1. POLA TOPIK: 3-5 topik/sudut yang sedang menang\n' +
  '2. POLA HOOK: 3-5 pola kalimat/visual pembuka yang berulang, beri contoh nyata dari data\n' +
  '3. POLA FORMAT: durasi, gaya visual, struktur, judul\n' +
  '4. 5 IDE VIDEO untuk channel pemilik (sesuai brief), tiap ide: judul, hook 1 kalimat, kenapa berpotensi (rujuk outlier mana)\n' +
  'Jangan mengarang angka; pakai data yang diberikan.';

function trenSetelan_() {
  var s = {};
  try { s = JSON.parse(P.getProperty('TREN') || '{}'); } catch (e) {}
  var o = {};
  Object.keys(TREN_DEFAULT).forEach(function (k) { o[k] = s[k] != null ? s[k] : TREN_DEFAULT[k]; });
  return o;
}

function simpanTren_(d) {
  var bersih = function (a, n) {
    return (Array.isArray(a) ? a : String(a || '').split('\n')).map(function (x) { return String(x).trim(); })
      .filter(String).slice(0, n);
  };
  var o = {
    kata: bersih(d.kata, 8), channel: bersih(d.channel, 10),
    format: ['short', 'panjang', 'semua'].indexOf(d.format) >= 0 ? d.format : 'short',
    hari: Math.min(60, Math.max(3, Number(d.hari) || 14)),
    wilayah: /^[A-Z]{2}$/.test(String(d.wilayah || '')) ? d.wilayah : 'ID',
    bahasa: /^[a-z]{2}$/.test(String(d.bahasa || '')) ? d.bahasa : 'id',
    jam: isNaN(parseInt(d.jam, 10)) ? 7 : Math.min(23, Math.max(0, parseInt(d.jam, 10)))
  };
  P.setProperty('TREN', JSON.stringify(o));
  aturTriggerTren_(o);
  return { ok: true, tren: o };
}

function aturTriggerTren_(o) {
  var lama = P.getProperty('TREN_TRIGGER');
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'pantauTren' && t.getUniqueId() === lama) ScriptApp.deleteTrigger(t);
  });
  P.deleteProperty('TREN_TRIGGER');
  if (o.kata.length || o.channel.length) {
    var t = ScriptApp.newTrigger('pantauTren').timeBased().everyDays(1).atHour(o.jam).create();
    P.setProperty('TREN_TRIGGER', t.getUniqueId());
  }
}

/** Dari dashboard: jalankan pemantauan di latar (tidak menunggu). */
function mintaPantau_() {
  var o = trenSetelan_();
  if (!o.kata.length && !o.channel.length) return { ok: false, error: 'Isi kata kunci atau channel acuan dulu' };
  ScriptApp.newTrigger('pantauTren').timeBased().after(1000).create();
  P.setProperty('TREN_STATUS', 'Sedang memantau… (' + new Date().toISOString() + ')');
  return { ok: true };
}

function pantauTren(e) {
  // Hapus pemicu sekali-jalan (bukan pemicu harian)
  if (e && e.triggerUid && e.triggerUid !== P.getProperty('TREN_TRIGGER')) {
    ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getUniqueId() === e.triggerUid) ScriptApp.deleteTrigger(t); });
  }
  try {
    var r = pantauTren_();
    P.setProperty('TREN_STATUS', r.ok ? 'Selesai: ' + r.jumlah + ' video dicek, ' + r.outlier + ' outlier' : 'Gagal: ' + r.error);
    if (r.ok && r.jumlah) { try { mintaRencana_(); } catch (e2) {} }   // Perencana Konten menyusun usulan dari laporan ini
    return r;
  } catch (err) {
    P.setProperty('TREN_STATUS', 'Gagal: ' + err.message);
    tambahLaporan_('', 'TREN', 'Pemantau Tren gagal', String(err.message));
    throw err;
  }
}

function pantauTren_() {
  var o = trenSetelan_();
  if (!o.kata.length && !o.channel.length) return { ok: false, error: 'Isi kata kunci atau channel acuan dulu' };
  var mulai = Date.now();
  var sejak = new Date(Date.now() - o.hari * 864e5);
  var kandidat = {};

  o.kata.forEach(function (q) {
    var p = { q: q, type: 'video', order: 'viewCount', publishedAfter: sejak.toISOString(), maxResults: 25,
      regionCode: o.wilayah, relevanceLanguage: o.bahasa };
    if (o.format === 'short') p.videoDuration = 'short';
    if (o.format === 'panjang') p.videoDuration = 'medium';
    (YouTube.Search.list('snippet', p).items || []).forEach(function (it) {
      if (it.id && it.id.videoId && !kandidat[it.id.videoId]) kandidat[it.id.videoId] = '🔎 ' + q;
    });
  });

  var acuan = cariChannel_(o.channel);
  var upAcuan = uploadTerbaru_(acuan.map(function (c) { return c.uploads; }), 25);
  acuan.forEach(function (c) {
    (upAcuan[c.uploads] || []).forEach(function (id) { if (!kandidat[id]) kandidat[id] = '📺 ' + c.judul; });
  });

  var video = detailVideo_(Object.keys(kandidat));
  var daftar = Object.keys(video).map(function (id) { return video[id]; }).filter(function (v) {
    return new Date(v.terbit) >= sejak && cocokFormat_(v.durasi, o.format);
  });

  // Median view tiap channel (dari ~30 upload terakhir, format yang sama)
  var chIds = {};
  daftar.forEach(function (v) { chIds[v.channelId] = true; });
  var med = medianChannel_(Object.keys(chIds).slice(0, 80), o.format);

  daftar.forEach(function (v) {
    var m = med[v.channelId] || { median: 0, n: 0, subs: 0 };
    v.median = m.median;
    v.subs = m.subs;
    v.umur = Math.max(1, Math.round((Date.now() - new Date(v.terbit)) / 864e5));
    // Channel dengan <5 video lama belum punya median yang bisa dipercaya: pakai patokan subscriber
    var dasar = m.n >= 5 ? Math.max(m.median, 500) : Math.max(m.subs * 0.1, 2000);
    v.skor = Math.round((v.views / dasar) * 10) / 10;
    if (m.n < 5) v.median = 'channel baru (' + m.n + ' video lama)';
    v.sumber = kandidat[v.id];
  });
  daftar.sort(function (a, b) { return b.skor - a.skor || b.views - a.views; });
  var atas = daftar.slice(0, 15);
  var outlier = atas.filter(function (v) { return v.skor >= 3; }).length;

  // Bedah hook 30 detik pertama untuk 5 teratas
  atas.slice(0, 5).forEach(function (v) {
    if (Date.now() - mulai > BATAS_TREN_MS - 60000) return;
    try { v.hook = bedahHook_(v); } catch (err) { v.hook = '(gagal dibedah: ' + potong_(err.message, 80) + ')'; }
  });

  var sh = pastikanSheet_('Tren', KOLOM_TREN);
  var tgl = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  atas.forEach(function (v) {
    sh.appendRow([tgl, sel_(v.id), sel_(v.judul), sel_(v.channel), v.subs, v.views, v.median, v.skor, v.umur,
      v.durasi, sel_(v.sumber), 'https://youtu.be/' + v.id, sel_(v.hook || '')]);
  });
  P.setProperty('TREN_VIDEO', JSON.stringify(atas.slice(0, 10).map(function (v) {
    return { id: v.id, judul: potong_(v.judul, 90), channel: potong_(v.channel, 40), views: v.views, skor: v.skor, umur: v.umur };
  })));

  if (!atas.length) {
    tambahLaporan_('', 'TREN', 'Laporan tren ' + tgl, 'Tidak ada video yang cocok. Coba kata kunci lain atau perpanjang rentang hari.');
    return { ok: true, jumlah: 0, outlier: 0 };
  }
  var data = atas.map(function (v, i) {
    return (i + 1) + '. "' + v.judul + '" — ' + v.channel + ' (' + v.subs + ' subscriber)\n   ' + v.views + ' view, median channel ' +
      v.median + ', skor ' + v.skor + 'x, umur ' + v.umur + ' hari, durasi ' + v.durasi + ' dtk, sumber ' + v.sumber +
      (v.hook ? '\n   HOOK: ' + v.hook : '');
  }).join('\n');
  var laporan;
  try {
    laporan = panggilRute_(ruteAktif_('RISET'), PROMPT_TREN + briefTeks_(), 'DATA OUTLIER (' + tgl + '):\n' + data, { suhu: 0.6 }).teks;
  } catch (err) {
    laporan = '(Ringkasan AI gagal: ' + potong_(err.message, 120) + ')\n\n' + data;
  }
  if (!laporan) laporan = data; // rute dioper ke laptop/Claude: simpan data mentah saja
  P.setProperty('TREN_TERAKHIR', JSON.stringify({ tanggal: tgl, isi: potong_(laporan, 6000) }));
  tambahLaporan_('', 'TREN', 'Laporan tren ' + tgl + ' · ' + outlier + ' outlier', laporan);
  return { ok: true, jumlah: daftar.length, outlier: outlier };
}

function cocokFormat_(detik, format) {
  if (format === 'short') return detik > 0 && detik <= 180;
  if (format === 'panjang') return detik > 180;
  return true;
}

function durasiDetik_(iso) {
  var m = String(iso || '').match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || [];
  return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0);
}

/** Terima @handle, URL channel, atau ID UC... → [{id, judul, uploads}] */
function cariChannel_(daftar) {
  var out = [];
  daftar.forEach(function (c) {
    var s = String(c).trim(), p = { maxResults: 1 };
    var id = s.match(/(UC[\w-]{22})/), h = s.match(/@([\w.\-]+)/);
    if (id) p.id = id[1]; else p.forHandle = h ? h[1] : s.replace(/^.*\//, '');
    try {
      var it = (YouTube.Channels.list('snippet,contentDetails', p).items || [])[0];
      if (it) out.push({ id: it.id, judul: it.snippet.title, uploads: it.contentDetails.relatedPlaylists.uploads });
    } catch (err) {}
  });
  return out;
}

function uploadTerbaru_(playlists, n) {
  var out = {};
  playlists.forEach(function (pl) {
    try {
      out[pl] = (YouTube.PlaylistItems.list('contentDetails', { playlistId: pl, maxResults: n }).items || [])
        .map(function (it) { return it.contentDetails.videoId; });
    } catch (err) { out[pl] = []; }
  });
  return out;
}

function detailVideo_(ids) {
  var out = {};
  for (var i = 0; i < ids.length; i += 50) {
    var r = YouTube.Videos.list('snippet,statistics,contentDetails', { id: ids.slice(i, i + 50).join(','), maxResults: 50 });
    (r.items || []).forEach(function (v) {
      out[v.id] = {
        id: v.id, judul: v.snippet.title, channelId: v.snippet.channelId, channel: v.snippet.channelTitle,
        terbit: v.snippet.publishedAt, views: +((v.statistics || {}).viewCount || 0),
        durasi: durasiDetik_((v.contentDetails || {}).duration)
      };
    });
  }
  return out;
}

function medianChannel_(chIds, format) {
  var cache = CacheService.getScriptCache(), out = {}, perlu = [];
  chIds.forEach(function (id) {
    var c = cache.get('med2_' + format + '_' + id);
    if (c) out[id] = JSON.parse(c); else perlu.push(id);
  });
  for (var i = 0; i < perlu.length; i += 50) {
    var chs = YouTube.Channels.list('contentDetails,statistics', { id: perlu.slice(i, i + 50).join(','), maxResults: 50 }).items || [];
    var pl = {};
    chs.forEach(function (c) { pl[c.contentDetails.relatedPlaylists.uploads] = c; });
    var up = uploadTerbaru_(Object.keys(pl), 30);
    var semuaId = [];
    Object.keys(up).forEach(function (k) { semuaId = semuaId.concat(up[k]); });
    var det = detailVideo_(semuaId);
    Object.keys(pl).forEach(function (k) {
      var c = pl[k];
      var vs = up[k].map(function (id) { return det[id]; }).filter(function (v) {
        return v && (Date.now() - new Date(v.terbit)) > 2 * 864e5; // video terlalu baru belum stabil
      });
      var sama = vs.filter(function (v) { return cocokFormat_(v.durasi, format); });
      if (sama.length >= 5) vs = sama;
      var arr = vs.map(function (v) { return v.views; }).sort(function (a, b) { return a - b; });
      var m = arr.length ? (arr.length % 2 ? arr[(arr.length - 1) / 2] : (arr[arr.length / 2 - 1] + arr[arr.length / 2]) / 2) : 0;
      out[c.id] = { median: Math.round(m), n: arr.length, subs: +((c.statistics || {}).subscriberCount || 0) };
      cache.put('med2_' + format + '_' + c.id, JSON.stringify(out[c.id]), 21600);
    });
  }
  return out;
}

/** Gemini menonton 30 detik pertama video YouTube publik. */
function bedahHook_(v) {
  var rute = ruteAktif_('RISET').filter(function (e) { return e.indexOf('gemini:') === 0; });
  var key = P.getProperty(PROVIDER.gemini.key);
  if (!rute.length || !key) throw new Error('butuh model Gemini di rute RISET');
  var model = rute[0].slice(7);
  var body = {
    contents: [{ role: 'user', parts: [
      { fileData: { fileUri: 'https://www.youtube.com/watch?v=' + v.id }, videoMetadata: { startOffset: '0s', endOffset: '30s' } },
      { text: 'Bedah HOOK video ini (judul: "' + v.judul + '"). Jawab ringkas maks 70 kata, format: ' +
        'Ucapan/teks pembuka: "..." | Visual pembuka: ... | Jenis hook: ... | Kenapa bikin lanjut nonton: ...' }
    ] }],
    generationConfig: { temperature: 0.3 }
  };
  var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
    method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key },
    payload: JSON.stringify(body), muteHttpExceptions: true
  });
  var data = {};
  try { data = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  if (res.getResponseCode() !== 200) throw new Error(res.getResponseCode() + ' ' + String((data.error && data.error.message) || ''));
  var cand = (data.candidates || [])[0] || {};
  return ((cand.content || {}).parts || []).map(function (p) { return p.text || ''; }).join('').trim().replace(/\s+/g, ' ');
}

var ASET_BARU_TEKS = '\n\nASET BARU: kalau cerita butuh benda, tokoh, atau latar penting yang TIDAK ada di daftar mana pun ' +
  '(misal kapal_laut, piramida, dinosaurus, luar_angkasa), tetap pakai nama barunya (snake_case) di storyboard dan jelaskan di ' +
  '"aset_baru": [{"nama":"kapal_laut","jenis":"properti|karakter|latar","keterangan":"bentuk, bagian-bagian, warna, ukuran kira-kira ' +
  'dalam meter, bagian yang bergerak"}]. Aset baru dibuat Claude Code setelah disetujui pemilik. Maksimal 3 aset baru per video; ' +
  'kalau aset yang sudah ada cukup mewakili, pakai yang ada.';

/** Daftar model 3D jadi (.glb) & aset buatan yang ada di laptop, dikirim worker saat mulai. */
function modelTeks_() {
  var m = {};
  try { m = JSON.parse(P.getProperty('MODEL_3D') || '{}'); } catch (e) {}
  var nama = Object.keys(m).filter(function (k) { return m[k] && m[k].jenis; });
  var tokoh = nama.filter(function (k) { return m[k].tipe === 'tokoh'; });
  nama = nama.filter(function (k) { return m[k].tipe !== 'tokoh'; });
  var teksTokoh = tokoh.length ? '\n\nTOKOH IDENTITAS CHANNEL (WAJIB dipakai, jangan pakai karakter bawaan untuk mereka): di "karakter" isi ' +
    '{"tokoh":"<nama>"} tanpa baju/warna. Raka adalah tokoh utama & narator: muncul di hampir semua adegan, aksi "bicara" saat ia ' +
    'menyampaikan narasi (mulutnya mengikuti voice over). Pijar menemani Raka (melayang) dan cocok untuk menjelaskan fakta. ' +
    'Tokoh lain dipakai sesuai cerita. Ekspresi yang didukung: biasa, senang, iseng, kaget, sedih, marah. Aksi tambahan: menari, bawa, duduk.\n' +
    tokoh.map(function (k) { return '- ' + k + ': ' + (m[k].keterangan || ''); }).join('\n') +
    ((m._suara || []).length ? '\nBaris naskah berlabel "Nama: ..." adalah dialog tokoh itu: tampilkan tokoh tersebut di adegan kalimat ' +
      'itu (mulutnya otomatis bergerak mengikuti suaranya; aksi bicara tidak wajib). Kalimat tanpa label adalah narasi Raka.' : '') : '';
  if (!nama.length) return ASET_BARU_TEKS + teksTokoh;
  return ASET_BARU_TEKS + teksTokoh + '\n\nASET TAMBAHAN YANG SUDAH ADA DI LAPTOP: selain bawaan, kamu boleh memakai ini. Model (.glb) untuk tokoh: isi "model":"<nama>" ' +
    'di "karakter"; aset tokoh buatan: isi "aset":"<nama>" di "karakter"; benda: "jenis":"<nama>" di "properti"; latar: "latar":"<nama>". ' +
    'Pakai hanya jika cocok dengan cerita, aksi yang tidak ada di daftar akan diam.\n' +
    nama.map(function (k) {
      return '- ' + k + ' (' + (m[k].tipe || 'model') + ' ' + m[k].jenis + '): ' + (m[k].keterangan || '') + (m[k].aksi && m[k].aksi.length ? '; aksi: ' + m[k].aksi.join(', ') : '');
    }).join('\n');
}

/** Tokoh yang punya suara sendiri (dikirim worker dari SUARA_TOKOH) → aturan dialog untuk Writer/QC. */
function suaraTeks_() {
  var m = {};
  try { m = JSON.parse(P.getProperty('MODEL_3D') || '{}'); } catch (e) {}
  var s = m._suara || [];
  if (!s.length) return '';
  return '\n\nDIALOG TOKOH: narasi utama dibacakan Raka (tulis TANPA label). Tokoh yang punya suara sendiri: ' + s.join(', ') + '. ' +
    'Kalau mereka bicara, tulis di baris sendiri di dalam blok NASKAH VO dengan format "Nama: ucapan" (contoh: "' + s[0] + ': ...!"). ' +
    'Hanya tokoh di daftar itu yang boleh diberi dialog (tokoh lain akan terdengar seperti Raka). Dialog pendek dan secukupnya, ' +
    'sekitar 1-3 baris per video, untuk menghidupkan cerita; inti fakta tetap disampaikan Raka.';
}

/** Laporan tren terakhir (≤10 hari) untuk Direktur/Riset/Writer. */
/* ===================== PERENCANA KONTEN ===================== */
// Mengubah laporan Pemantau Tren jadi usulan tugas video yang siap jalan (menunggu pemilik klik "Jadikan tugas").
var PROMPT_RENCANA =
  'Kamu Perencana Konten Lentera. Ubah laporan Pemantau Tren (data outlier YouTube nyata) menjadi 6 usulan video untuk channel ' +
  'pemilik. Saring: hanya ide yang cocok dengan niche/brief channel; jangan ulangi topik yang sudah pernah dibuat; hindari ide yang ' +
  'mirip dengan yang ditolak pemilik; fakta harus bisa diverifikasi dari sumber resmi. Utamakan latar yang sudah tersedia bila cocok.\n' +
  'Beri tiga skor 0-100 yang JUJUR (jangan semua tinggi; bedakan dengan tegas):\n' +
  '- outlier_x: angka skor outlier (x rata-rata channel) dari video DATA yang jadi rujukan; 0 bila tidak ada rujukan langsung. ' +
  'Skor tren dihitung sistem dari angka ini, jadi isi persis sesuai data.\n' +
  '- skor_niche: seberapa cocok dengan brief channel & pelajaran penonton (fakta/sejarah/sains "kok bisa" = tinggi; lifestyle umum = rendah)\n' +
  '- skor_produksi: seberapa mudah dibuat dengan latar/aset yang ada & fakta yang jelas\n' +
  'Gaya bawaan channel adalah hibrida; sarankan gaya lain hanya bila isi jelas lebih cocok. Latar: pilih dari DAFTAR LATAR TERSEDIA; ' +
  'kalau tidak ada yang cocok tulis nama latar ASLI tempat kejadian topik (mis. minimarket, pantai) — akan dibuat otomatis; jangan memaksa latar generik.\n' +
  'Balas HANYA JSON: {"usulan":[{"judul":"maks 60 karakter","hook":"1 kalimat pembuka","sudut":"1-2 kalimat cerita/penjelasan",' +
  '"gaya":"hibrida|kartun|komik|anime|stickman|storybook|cetak_biru|sinema","latar":"nama latar",' +
  '"durasi":"misal 45 detik","alasan":"kenapa sedang naik, sebut outlier yang jadi rujukan","rujukan":"judul video outlier",' +
  '"outlier_x":0,"skor_niche":0,"skor_produksi":0}]}';

function bacaUsulan_() {
  try { return JSON.parse(P.getProperty('USULAN') || '[]'); } catch (e) { return []; }
}
function simpanUsulan_(arr) { P.setProperty('USULAN', JSON.stringify(arr.slice(0, 24))); }
function levelSkor_(n) { return n >= 78 ? 'tinggi' : n >= 60 ? 'sedang' : 'rendah'; }
// latar yang benar-benar ada: bawaan + aset latar buatan di laptop
var LATAR_BAWAAN = ['jalan', 'kota', 'taman', 'ruangan', 'kamar', 'kelas'];
function daftarLatar_() {
  var m = {};
  try { m = JSON.parse(P.getProperty('MODEL_3D') || '{}'); } catch (e) {}
  return LATAR_BAWAAN.concat(Object.keys(m).filter(function (k) { return m[k] && m[k].jenis === 'latar'; }));
}

function mintaRencana_() {
  ScriptApp.newTrigger('rencanakanKonten').timeBased().after(1000).create();
  P.setProperty('USULAN_STATUS', 'Sedang menyusun usulan… (' + new Date().toISOString() + ')');
  return { ok: true };
}

function rencanakanKonten(e) {
  if (e && e.triggerUid) ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getUniqueId() === e.triggerUid) ScriptApp.deleteTrigger(t); });
  try {
    var r = rencanakanKonten_();
    P.setProperty('USULAN_STATUS', r.ok ? 'Selesai: ' + r.jumlah + ' usulan baru (' + r.tinggi + ' skor tinggi)' : 'Gagal: ' + r.error);
  } catch (err) {
    P.setProperty('USULAN_STATUS', 'Gagal: ' + err.message);
  }
}

function rencanakanKonten_() {
  var tren = trenTeks_();
  if (!tren) return { ok: false, error: 'Belum ada laporan Pemantau Tren 10 hari terakhir. Klik "Pantau sekarang" dulu.' };
  var sudah = baca_('Tugas').rows.reverse().slice(0, 40).map(function (t) { return '- ' + potong_(t.tugas, 110); }).join('\n');
  var lama = bacaUsulan_();
  var ditolak = lama.filter(function (u) { return u.status === 'dibuang'; }).slice(0, 15).map(function (u) { return '- ' + u.judul; }).join('\n');
  var user = tren +
    '\n\nTOPIK YANG SUDAH PERNAH DIBUAT (jangan diulang):\n' + (sudah || '-') +
    '\n\nIDE YANG DITOLAK PEMILIK (hindari yang mirip):\n' + (ditolak || '-') +
    pelajaranTeks_() + '\n\nDAFTAR LATAR TERSEDIA: ' + daftarLatar_().join(', ');
  var latarAda = daftarLatar_();
  var h = panggilRute_(ruteAktif_('RISET'), PROMPT_RENCANA + briefTeks_(), user, { suhu: 0.7 });
  if (!h.teks) return { ok: false, error: 'Rute RISET dioper ke laptop/Claude; Perencana butuh model cloud di rute RISET' };
  var o = parseJSON_(h.teks);
  var klem = function (v) { v = Math.round(Number(v) || 0); return Math.max(0, Math.min(100, v)); };
  var baru = (o.usulan || []).slice(0, 8).map(function (u, i) {
    // skor tren dihitung dari data outlier nyata (skala log: 3x ≈ 47, 10x ≈ 65, 30x ≈ 82, 100x = 100), bukan perkiraan AI
    var x = Number(u.outlier_x) || 0, st = klem(x >= 1 ? 30 + 70 * Math.log(x) / Math.log(100) : 25);
    var latar = String(u.latar || '').toLowerCase().trim(), latarBaru = latar && latarAda.indexOf(latar) < 0;
    var sn = klem(u.skor_niche), sp = klem(Number(u.skor_produksi) - (latarBaru ? 5 : 0));
    var total = Math.round(st * 0.45 + sn * 0.35 + sp * 0.2);
    return {
      id: 'U' + Date.now().toString(36) + i, dibuat: new Date().toISOString(), status: 'baru',
      judul: potong_(u.judul, 90), hook: potong_(u.hook, 220), sudut: potong_(u.sudut, 400),
      gaya: GAYA[String(u.gaya || '').toLowerCase()] && String(u.gaya).toLowerCase() !== 'hibrida' ? String(u.gaya).toLowerCase() : '',
      latar: potong_(latar, 60), latarBaru: !!latarBaru, outlierX: x, durasi: potong_(u.durasi, 30), alasan: potong_(u.alasan, 400), rujukan: potong_(u.rujukan, 120),
      skor: { tren: st, niche: sn, produksi: sp, total: total, level: levelSkor_(total) }
    };
  }).sort(function (a, b) { return b.skor.total - a.skor.total; });
  // label dibandingkan antar-usulan: 2 teratas = tinggi, 2 berikutnya = sedang, sisanya rendah (skor kecil tetap rendah)
  baru.forEach(function (u, i) {
    var t = u.skor.total;
    u.skor.level = i < 2 && t >= 65 ? 'tinggi' : i < 4 && t >= 50 ? 'sedang' : 'rendah';
  });
  // usulan lama yang belum diputuskan diganti yang baru; riwayat dipakai/dibuang disimpan untuk belajar
  simpanUsulan_(baru.concat(lama.filter(function (u) { return u.status !== 'baru'; })));
  var tinggi = baru.filter(function (u) { return u.skor.level === 'tinggi'; }).length;
  tambahLaporan_('', 'RENCANA', 'Usulan video · ' + baru.length + ' ide (' + tinggi + ' skor tinggi)',
    baru.map(function (u, i) {
      return (i + 1) + '. [' + u.skor.total + ' · ' + u.skor.level + '] ' + u.judul + '\n   Hook: ' + u.hook + '\n   Alasan: ' + u.alasan;
    }).join('\n\n'));
  return { ok: true, jumlah: baru.length, tinggi: tinggi };
}

function usulanJadikan_(id) {
  var arr = bacaUsulan_(), u = arr.filter(function (x) { return x.id === id; })[0];
  if (!u) return { ok: false, error: 'Usulan tidak ditemukan' };
  var teks = 'Buat 1 video: ' + u.judul + '\nHook: ' + u.hook + '\nSudut cerita: ' + u.sudut +
    (u.latar ? '\nLatar disarankan: ' + u.latar : '') + (u.durasi ? '\nDurasi: ' + u.durasi : '') +
    '\nKenapa sedang naik: ' + u.alasan + (u.rujukan ? ' (rujukan: ' + u.rujukan + ')' : '');
  var r = tambahTugas_({ tugas: teks, divisi: 'AUTO', gaya: u.gaya || '', prioritas: u.skor.level === 'tinggi' ? 'Tinggi' : 'Normal' });
  if (!r.ok) return r;
  u.status = 'dipakai'; u.idTugas = r.id;
  simpanUsulan_(arr);
  return { ok: true, id: r.id };
}

function usulanBuang_(id) {
  var arr = bacaUsulan_(), u = arr.filter(function (x) { return x.id === id; })[0];
  if (!u) return { ok: false, error: 'Usulan tidak ditemukan' };
  u.status = 'dibuang';
  simpanUsulan_(arr.filter(function (x) { return x.status === 'baru'; }).concat(arr.filter(function (x) { return x.status !== 'baru'; })));
  return { ok: true };
}

function trenTeks_() {
  var t = {};
  try { t = JSON.parse(P.getProperty('TREN_TERAKHIR') || '{}'); } catch (e) {}
  if (!t.isi || (Date.now() - new Date(t.tanggal)) > 10 * 864e5) return '';
  return '\n\nLAPORAN PEMANTAU TREN ' + t.tanggal + ' (data nyata outlier YouTube, pakai sebagai acuan ide & hook):\n' + t.isi;
}

function pastikanSheet_(nama, kolom) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(nama);
  if (!sh) {
    sh = ss.insertSheet(nama);
    sh.appendRow(kolom);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, kolom.length).setFontWeight('bold');
  }
  return sh;
}


/* ===================== ASET 3D (DIBUAT CLAUDE CODE) ===================== */
// Alur: worker menemukan aset di storyboard yang belum ada → ajukanAset → pemilik setujui di dashboard
// (atau otomatis) → worker menjalankan Claude Code di laptop → asetSelesai (+ gambar pratinjau) → video lanjut.

function sheetAset_() { return pastikanSheet_('Aset', KOLOM.Aset); }

function ajukanAset_(d) {
  sheetAset_();
  var l = baca_('Langkah').rows.filter(function (x) { return x.id === d.id_langkah; })[0];
  if (!l) return { ok: false, error: 'Langkah tidak ada' };
  var ada = baca_('Aset').rows;
  var otomatis = P.getProperty('ASET_OTOMATIS') === '1';
  var baru = 0;
  (d.aset || []).slice(0, 5).forEach(function (a) {
    var nama = String(a.nama || '').toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
    if (!nama) return;
    var jenis = ['properti', 'karakter', 'latar'].indexOf(a.jenis) >= 0 ? a.jenis : 'properti';
    // Nama yang sama sedang diproses (tugas lain)? cukup ikut menunggu yang itu
    var sama = ada.filter(function (x) { return x.nama === nama && ['Diajukan', 'Disetujui', 'Dikerjakan'].indexOf(x.status) >= 0; })[0];
    if (sama) {
      if (String(sama.id_tugas).split(',').indexOf(l.id_tugas) < 0) ubah_('Aset', sama._row, { id_tugas: sama.id_tugas + ',' + l.id_tugas });
      return;
    }
    tambahBaris_('Aset', {
      id: 'A' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyMMddHHmmss') + baru,
      dibuat: new Date(), id_tugas: l.id_tugas, nama: nama, jenis: jenis, keterangan: potong_(String(a.keterangan || ''), 600),
      status: otomatis ? 'Disetujui' : 'Diajukan', catatan: '', pratinjau: '', diupdate: new Date()
    });
    baru++;
  });
  ubah_('Langkah', l._row, { status: 'Menunggu Aset', diupdate: new Date() });
  tambahLaporan_(l.id_tugas, 'ANIMASI', 'Studio Animasi mengajukan aset baru',
    (d.aset || []).map(function (a) { return '• ' + a.nama + ' (' + a.jenis + '): ' + (a.keterangan || ''); }).join('\n') +
    (otomatis ? '\nDisetujui otomatis, dikerjakan Claude Code di laptop.' : '\nMenunggu persetujuan di dashboard (tab Tugas → Aset).'));
  cekAsetTugas_(l.id_tugas);
  return { ok: true, baru: baru };
}

function putusAset_(d) {
  sheetAset_();
  var a = baca_('Aset').rows.filter(function (x) { return x.id === d.id; })[0];
  if (!a) return { ok: false, error: 'Aset tidak ada' };
  if (a.status !== 'Diajukan' && !(a.status === 'Gagal' && d.setuju)) return { ok: false, error: 'Aset sudah ' + a.status };
  ubah_('Aset', a._row, { status: d.setuju ? 'Disetujui' : 'Ditolak', catatan: potong_(String(d.catatan || a.catatan || ''), 600), diupdate: new Date() });
  String(a.id_tugas).split(',').forEach(cekAsetTugas_);
  return { ok: true };
}

/** Worker mengambil satu aset yang sudah disetujui untuk dikerjakan Claude Code. */
function jobAset_() {
  sheetAset_();
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (jedaSemua_()) return { ok: true, job: null };
    try { cekTundaAset_(); } catch (e) {}
    var ta = bacaTundaAset_(), now = Date.now();
    var jeda = {};
    baca_('Tugas').rows.forEach(function (t) { if (t.status === 'Dijeda') jeda[t.id] = 1; });
    var a = baca_('Aset').rows.filter(function (x) {
      var ids = String(x.id_tugas).split(',').filter(String);
      return x.status === 'Disetujui' && !(ta[x.id] && now < ta[x.id].coba) &&
        !(ids.length && ids.every(function (i) { return jeda[i]; }));   // aset milik tugas yang dijeda ikut menunggu
    })[0];
    if (!a) return { ok: true, job: null };
    ubah_('Aset', a._row, { status: 'Dikerjakan', diupdate: new Date() });
    var t = cariTugas_(String(a.id_tugas).split(',')[0]);
    return { ok: true, job: { id: a.id, nama: a.nama, jenis: a.jenis, keterangan: a.keterangan, catatan: a.catatan,
      gaya: t ? t.gaya || '' : '', tugas: t ? potong_(t.tugas, 300) : '' } };
  } finally {
    lock.releaseLock();
  }
}

function asetSelesai_(d) {
  sheetAset_();
  var a = baca_('Aset').rows.filter(function (x) { return x.id === d.id; })[0];
  if (!a) return { ok: false, error: 'Aset tidak ada' };
  var url = '';
  if (d.file && d.file.base64) {
    var f = folderKantor_().createFile(Utilities.newBlob(Utilities.base64Decode(d.file.base64), d.file.mime || 'image/png', 'aset_' + a.nama + '.png'));
    url = f.getId();
  }
  var ta = bacaTundaAset_(); if (ta[a.id]) { delete ta[a.id]; P.setProperty('TUNDA_ASET', JSON.stringify(ta)); }
  ubah_('Aset', a._row, { status: d.gagal ? 'Gagal' : 'Selesai', catatan: potong_(String(d.catatan || ''), 2000), pratinjau: url, diupdate: new Date() });
  tambahLaporan_(String(a.id_tugas).split(',')[0], 'ANIMASI', 'Claude Code ' + (d.gagal ? 'gagal membuat' : 'selesai membuat') + ' aset ' + a.nama,
    potong_(String(d.catatan || ''), 600));
  String(a.id_tugas).split(',').forEach(cekAsetTugas_);
  return { ok: true };
}

/* ---------- Aset saat token Claude habis: tahan & coba lagi, maks 5 jam lalu video jalan tanpa aset itu ---------- */
function bacaTundaAset_() { try { return JSON.parse(P.getProperty('TUNDA_ASET') || '{}'); } catch (e) { return {}; } }

function asetTunda_(d) {
  sheetAset_();
  var a = baca_('Aset').rows.filter(function (x) { return x.id === d.id; })[0];
  if (!a) return { ok: false, error: 'Aset tidak ada' };
  var o = bacaTundaAset_(), now = Date.now(), x = o[a.id] || { mulai: now };
  x.coba = now + TUNDA_ULANG_MS; o[a.id] = x; P.setProperty('TUNDA_ASET', JSON.stringify(o));
  ubah_('Aset', a._row, { status: 'Disetujui', catatan: 'Ditahan: token Claude habis, dibuat lagi setelah limit reset', diupdate: new Date() });
  return { ok: true };
}

function cekTundaAset_() {
  var o = bacaTundaAset_(), ids = Object.keys(o);
  if (!ids.length) return;
  var rows = baca_('Aset').rows, now = Date.now(), tugas = {};
  ids.forEach(function (id) {
    var a = rows.filter(function (x) { return x.id === id; })[0];
    if (!a || a.status !== 'Disetujui') { delete o[id]; return; }
    if (now - o[id].mulai >= TUNDA_MAKS_MS) {
      ubah_('Aset', a._row, { status: 'Gagal', catatan: 'Dilewati: token Claude belum kembali setelah 5 jam', diupdate: new Date() });
      String(a.id_tugas).split(',').forEach(function (t) { tugas[t] = 1; });
      delete o[id];
    }
  });
  P.setProperty('TUNDA_ASET', JSON.stringify(o));
  Object.keys(tugas).forEach(cekAsetTugas_);
}

/** Aset yang gagal karena limit dicoba lagi (nama: daftar nama aset, atau kosong = semua yang gagal karena limit). */
function asetUlang_(d) {
  sheetAset_();
  var nama = d.nama || null, n = [];
  baca_('Aset').rows.forEach(function (a) {
    if (a.status !== 'Gagal') return;
    if (nama ? nama.indexOf(a.nama) < 0 : !/limit/i.test(String(a.catatan))) return;
    ubah_('Aset', a._row, { status: 'Disetujui', catatan: 'Dicoba lagi', diupdate: new Date() });
    n.push(a.nama);
  });
  return { ok: true, diulang: n };
}

/** Render ulang video sebuah tugas: langkah VIDEO kembali menunggu aset, lalu jalan begitu semua aset beres. */
function videoUlang_(id) {
  var l = baca_('Langkah').rows.filter(function (x) { return x.id_tugas === id && x.divisi === 'VIDEO'; })[0];
  if (!l) return { ok: false, error: 'Tugas ini tidak punya langkah video' };
  ubah_('Langkah', l._row, { status: 'Menunggu Aset', diupdate: new Date() });
  var t = cariTugas_(id); if (t) ubah_('Tugas', t._row, { status: 'Menunggu Aset', diupdate: new Date() });
  tambahLaporan_(id, 'VIDEO', 'Video dirender ulang', 'Menunggu aset yang dibuat ulang, lalu render lagi.');
  cekAsetTugas_(id);
  return { ok: true };
}

/** Kalau semua aset tugas ini sudah beres (selesai/ditolak/gagal), lanjutkan langkah video yang menunggu. */
function cekAsetTugas_(idTugas) {
  if (!idTugas) return;
  var aset = baca_('Aset').rows.filter(function (x) { return String(x.id_tugas).split(',').indexOf(idTugas) >= 0; });
  var masih = aset.some(function (x) { return ['Diajukan', 'Disetujui', 'Dikerjakan'].indexOf(x.status) >= 0; });
  var ls = baca_('Langkah').rows.filter(function (x) { return x.id_tugas === idTugas && x.status === 'Menunggu Aset'; });
  if (!masih) ls.forEach(function (l) { ubah_('Langkah', l._row, { status: 'Menunggu', diupdate: new Date() }); });
  segarkanTugas_(idTugas);
}

function daftarAset_() {
  var sh = SpreadsheetApp.getActive().getSheetByName('Aset');
  if (!sh) return [];
  return baca_('Aset').rows.slice(-30).reverse().map(function (a) {
    return { id: a.id, nama: a.nama, jenis: a.jenis, keterangan: a.keterangan, status: a.status, catatan: potong_(String(a.catatan || ''), 300),
      pratinjau: a.pratinjau, id_tugas: a.id_tugas, diupdate: a.diupdate };
  });
}

/* ===================== MESIN KANTOR ===================== */

/** Dipanggil trigger tiap 1 menit. */
function jalankanKantor() {
  // nama file Sheet ikut nama baru (sekali saja)
  try { var ss = SpreadsheetApp.getActiveSpreadsheet(); if (ss && ss.getName() === 'Kantor AI') ss.rename('Lentera'); } catch (e) {}
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  var mulai = Date.now();
  if (jedaSemua_()) { lock.releaseLock(); return; }
  try {
    try { cekTundaClaude_(); cekTundaAset_(); } catch (e) {}
    rencanakanTugasBaru_(mulai);
    while (Date.now() - mulai < BATAS_WAKTU_MS) {
      var job = langkahCloudBerikut_();
      if (!job) break;
      kerjakanLangkah_(job);
    }
  } finally {
    lock.releaseLock();
  }
}

function rencanakanTugasBaru_(mulai) {
  var baru = baca_('Tugas').rows.filter(function (t) { return t.status === 'Baru'; });
  for (var i = 0; i < baru.length && Date.now() - mulai < BATAS_WAKTU_MS; i++) {
    var t = baru[i];
    try {
      var rencana;
      if (t.divisi && t.divisi !== 'AUTO') {
        rencana = { ringkasan: 'Langsung ke ' + DIVISI[t.divisi].nama, langkah: [{ divisi: t.divisi, instruksi: t.tugas }] };
      } else {
        var ruteDir = ruteAktif_('DIREKTUR').filter(function (e) { return !bukanLangsung_(e); });
        var r = panggilRute_(ruteDir, PROMPT_DIREKTUR + briefTeks_() + trenTeks_() + pelajaranTeks_(), tugasTeks_(t), { json: true, suhu: 0.3 });
        rencana = bersihkanRencana_(parseJSON_(r.teks), t.tugas);
        tambahLaporan_(t.id, 'DIREKTUR', 'Rencana kerja dibuat (' + r.model + ')', rencana.ringkasan + '\n\n' +
          rencana.langkah.map(function (l, n) { return (n + 1) + '. ' + DIVISI[l.divisi].nama + ': ' + l.instruksi; }).join('\n'));
      }
      rencana.langkah.forEach(function (l, n) {
        tambahBaris_('Langkah', {
          id: t.id + '-' + (n + 1), id_tugas: t.id, urutan: n + 1, divisi: l.divisi, instruksi: l.instruksi,
          status: 'Menunggu', output: '', model: '', diupdate: new Date()
        });
      });
      ubah_('Tugas', t._row, { status: 'Dikerjakan', diupdate: new Date() });
      segarkanTugas_(t.id);
    } catch (err) {
      ubah_('Tugas', t._row, { status: 'Gagal', hasil_akhir: 'Direktur gagal: ' + err.message, diupdate: new Date() });
      tambahLaporan_(t.id, 'DIREKTUR', 'Gagal membuat rencana', String(err.message));
    }
  }
}

function bersihkanRencana_(o, teksTugas) {
  // Catatan: dulu rencana dipotong 7 langkah SEBELUM langkah wajib disisipkan, sehingga VIDEO/PAKET di ujung bisa hilang
  // (29 Nov: tugas video selesai di Studio Suara tanpa video & paket). Sekarang duplikat dibuang & batasnya longgar.
  var dilihat = {};
  var langkah = (o && o.langkah || []).filter(function (l) {
    var k = String(l && l.divisi || '').toUpperCase();
    if (!DIVISI[k] || ['REVISI', 'EVALUASI', 'AUDIT', 'GABUNG'].indexOf(k) >= 0 || dilihat[k]) return false;
    dilihat[k] = true; return true;
  })
    .map(function (l) { return { divisi: String(l.divisi).toUpperCase(), instruksi: String(l.instruksi || '') }; })
    .slice(0, 12);
  if (!langkah.length) throw new Error('Rencana kosong dari Direktur');
  var kode = function () { return langkah.map(function (l) { return l.divisi; }); };
  // Channel ini isinya video: setiap tugas AUTO otomatis sampai Studio Video, kecuali pemilik bilang tidak perlu video
  if (kode().indexOf('VIDEO') < 0 && !o.tanpa_video && !tanpaVideo_(teksTugas)) {
    langkah.push({ divisi: 'VIDEO', instruksi: 'Rakit video final dari animasi, voice over, dan subtitle.' });
  }
  // VIDEO wajib didahului SUARA
  var iv = langkah.map(function (l) { return l.divisi; }).indexOf('VIDEO');
  var is = langkah.map(function (l) { return l.divisi; }).indexOf('SUARA');
  if (iv >= 0 && (is < 0 || is > iv)) {
    if (is > iv) langkah.splice(is, 1);
    langkah.splice(iv, 0, { divisi: 'SUARA', instruksi: 'Buat voice over dari naskah final.' });
  }
  // Video tanpa animasi → sisipkan ANIMASI sebelum SUARA (kecuali pemilik minta tanpa animasi)
  if (kode().indexOf('VIDEO') >= 0 && kode().indexOf('ANIMASI') < 0 && !o.tanpa_animasi) {
    langkah.splice(kode().indexOf('SUARA'), 0, { divisi: 'ANIMASI', instruksi: 'Buat storyboard animasi dari naskah VO final.' });
  }
  // Video → paket upload otomatis (menggantikan SEO), tepat sebelum SUARA supaya sampul bisa dirender bersama video
  if (kode().indexOf('VIDEO') >= 0 && !o.tanpa_paket) {
    var lama = kode().indexOf('PAKET');
    var seo = kode().indexOf('SEO');
    var instr = lama >= 0 ? langkah[lama].instruksi : (seo >= 0 ? langkah[seo].instruksi : 'Siapkan paket upload YouTube Shorts & TikTok.');
    if (lama >= 0) langkah.splice(lama, 1);
    if (kode().indexOf('SEO') >= 0) langkah.splice(kode().indexOf('SEO'), 1);
    langkah.splice(kode().indexOf('SUARA'), 0, { divisi: 'PAKET', instruksi: instr });
  }
  // Naskah → fakta harus berbasis data dulu (setelah RISET bila ada)
  if (kode().indexOf('WRITER') >= 0 && kode().indexOf('DATA') < 0 && !o.tanpa_data) {
    langkah.splice(kode().indexOf('WRITER'), 0, { divisi: 'DATA', instruksi: 'Kumpulkan fakta berbasis data + sumber untuk topik ini.' });
  }
  // Judul/ide singkat dari pemilik → kembangkan jadi brief dulu (usulan video & brief panjang dilewati)
  var ib = kode().indexOf('BRIEF');
  if (ib >= 0) langkah.splice(ib, 1);
  if (kode().indexOf('VIDEO') >= 0 && perluBrief_(teksTugas)) {
    langkah.unshift({ divisi: 'BRIEF', instruksi: 'Kembangkan judul/ide pemilik jadi brief video lengkap.' });
  }
  // Animasi → panduan warna & objek dulu
  if (kode().indexOf('ANIMASI') >= 0 && kode().indexOf('VISUAL') < 0 && !o.tanpa_visual) {
    langkah.splice(kode().indexOf('ANIMASI'), 0, { divisi: 'VISUAL', instruksi: 'Tentukan palet warna & objek tiap adegan berdasarkan makna naskah final.' });
  }
  return { ringkasan: String(o.ringkasan || ''), langkah: langkah };
}

/** Tugas video yang hanya berisi judul/ide singkat (bukan usulan video, bukan brief yang sudah ditulis panjang). */
function perluBrief_(teks) {
  teks = String(teks || '');
  if (/^\s*Hook\s*:|Sudut cerita\s*:|\[GABUNG\]|BRIEF VIDEO/im.test(teks)) return false;
  return teks.replace(/\s+/g, ' ').trim().length < 280;
}

/** Langkah cloud berikutnya: tugas berprioritas tinggi dulu, langkah berurutan. */
function langkahCloudBerikut_() {
  var urut = { Tinggi: 0, Normal: 1, Rendah: 2 };
  var tugas = baca_('Tugas').rows.filter(function (t) { return t.status === 'Dikerjakan'; })
    .sort(function (a, b) {
      var pa = a.prioritas in urut ? urut[a.prioritas] : 1, pb = b.prioritas in urut ? urut[b.prioritas] : 1;
      return pa - pb;
    });
  if (!tugas.length) return null;
  var semua = baca_('Langkah').rows;
  for (var i = 0; i < tugas.length; i++) {
    var next = langkahBerikutnya_(semua, tugas[i].id);
    if (next && next.status === 'Menunggu' && !diLaptop_(next) && !diClaude_(next)) {
      return { tugas: tugas[i], langkah: next, semua: semua };
    }
  }
  return null;
}

function langkahBerikutnya_(semua, idTugas) {
  return semua.filter(function (l) { return l.id_tugas === idTugas && l.status !== 'Selesai'; })
    .sort(function (a, b) { return a.urutan - b.urutan; })[0] || null;
}

/** Langkah ini dikerjakan laptop? (divisi laptop, atau langkah teks yang dialihkan ke laptop:<model>) */
function diLaptop_(l) {
  return DIVISI[l.divisi].mesin === 'laptop' || String(l.model || '').indexOf('laptop:') === 0;
}

/** Langkah ini menunggu dikerjakan Claude (langganan) lewat antrean? */
function diClaude_(l) {
  return String(l.model || '').indexOf('claude:') === 0;
}

/** Entri rute yang tidak menjawab langsung (dioper ke laptop / antrean Claude). */
function bukanLangsung_(e) {
  return String(e).indexOf('laptop:') === 0 || String(e).indexOf('claude:') === 0;
}

function buatPrompt_(t, l, semua) {
  var div = DIVISI[l.divisi];
  return {
    system: ATURAN_UMUM + '\n\n' + div.prompt + briefTeks_() +
      (['BRIEF', 'RISET', 'WRITER', 'PAKET'].indexOf(l.divisi) >= 0 ? trenTeks_() : '') +
      (l.divisi === 'ANIMASI' || l.divisi === 'VISUAL' ? modelTeks_() : '') +
      (['WRITER', 'QC'].indexOf(l.divisi) >= 0 ? suaraTeks_() : '') +
      (['WRITER', 'QC', 'PAKET', 'SEO', 'REVISI'].indexOf(l.divisi) >= 0 ? ATURAN_FAKTA : '') +
      (l.divisi === 'ANIMASI' ? ATURAN_VISUAL : '') +
      (l.divisi === 'WRITER' ? RUMUS_HOOK : '') +
      (['ANIMASI', 'VISUAL'].indexOf(l.divisi) >= 0 ? ATURAN_ADEGAN : '') +
      (['BRIEF', 'RISET', 'WRITER', 'QC', 'REVISI', 'ANIMASI', 'VISUAL'].indexOf(l.divisi) >= 0 ? ATURAN_TOKOH : '') +
      (['WRITER', 'QC', 'REVISI'].indexOf(l.divisi) >= 0 ? ATURAN_VO : '') +
      (['WRITER', 'QC', 'ANIMASI', 'PAKET'].indexOf(l.divisi) >= 0 ? aturanSeri_(t) : '') +
      (l.divisi === 'QC' ? '\n\nKalau ada SKOR HOOK OTOMATIS dengan vonis LEMAH, perbaiki hook-nya sesuai saran sifat terlemah ' +
        'sebelum menulis NASKAH VO final.' : '') +
      (['BRIEF', 'RISET', 'WRITER', 'VISUAL', 'ANIMASI', 'PAKET'].indexOf(l.divisi) >= 0 ? pelajaranTeks_() : '') +
      (l.divisi !== 'BRIEF' && /BRIEF VIDEO/.test(konteksSebelumnya_(semua, l)) ? '\n\nIkuti BRIEF VIDEO dari Perancang Brief sebagai arahan utama (judul, hook, sudut, latar, objek bukti).' : '') +
      (l.divisi === 'AUDIT' ? auditTeks_() : ''),
    user: tugasTeks_(t) + '\n\nINSTRUKSI UNTUKMU:\n' + l.instruksi + konteksSebelumnya_(semua, l)
  };
}

function kerjakanLangkah_(job) {
  var l = job.langkah, t = job.tugas, div = DIVISI[l.divisi];
  ubah_('Langkah', l._row, { status: 'Dikerjakan', diupdate: new Date() });
  try {
    var pr = buatPrompt_(t, l, job.semua);
    var rute = ruteAktif_(l.divisi);
    if (l.model === 'cadangan') rute = rute.filter(function (e) { return !bukanLangsung_(e); });
    var r = panggilRute_(rute, pr.system, pr.user, { cari: !!div.cari });
    if (r.oper) {
      // Semua model cloud di depannya gagal / rute memang mulai dari laptop atau Claude → oper ke antrean
      ubah_('Langkah', l._row, { status: 'Menunggu', model: r.oper, diupdate: new Date() });
      tambahLaporan_(t.id, l.divisi, div.nama + ' dioper ke ' + (r.oper.indexOf('claude:') === 0 ? 'Claude' : 'laptop') + ' (' + r.oper + ')',
        r.gagal.length ? 'Model cloud gagal: ' + potong_(r.gagal.join(' | '), 400) : 'Sesuai rute');
    } else {
      if (l.divisi === 'REVISI') {
        var rev = terapkanRevisi_(t, l, r.teks, job.semua);   // lempar error kalau rencana tidak bisa dibaca
        ubah_('Langkah', l._row, { status: 'Selesai', output: r.teks, model: r.model, diupdate: new Date() });
        tambahLaporan_(t.id, 'REVISI', 'Rencana revisi dibuat (' + r.model + ')', rev);
      } else {
      if (l.divisi === 'WRITER' || l.divisi === 'QC') {
        var hk = hookDariNaskah_(r.teks);
        if (hk) r.teks += panelHook_(skorHook_(hk));
      }
      if (l.divisi === 'EVALUASI') simpanPelajaran_(t.id, r.teks);
      var cad = l.model === 'cadangan';
      ubah_('Langkah', l._row, { status: 'Selesai', output: r.teks, model: r.model, diupdate: new Date() });
      tambahLaporan_(t.id, l.divisi, div.nama + ' selesai (langkah ' + l.urutan + ', ' + r.model + (cad ? ' — AI cadangan, token Claude habis' : '') + ')', potong_(r.teks, 600));
      }
    }
  } catch (err) {
    ubah_('Langkah', l._row, { status: 'Gagal', output: 'Error: ' + err.message, diupdate: new Date() });
    tambahLaporan_(t.id, l.divisi, div.nama + ' gagal', String(err.message));
  }
  segarkanTugas_(t.id);
}

/** Hitung ulang status & progres tugas dari langkah-langkahnya. */
function segarkanTugas_(idTugas) {
  var t = cariTugas_(idTugas);
  if (!t) return;
  var ls = baca_('Langkah').rows.filter(function (l) { return l.id_tugas === idTugas; })
    .sort(function (a, b) { return a.urutan - b.urutan; });
  if (!ls.length) return;
  var selesai = ls.filter(function (l) { return l.status === 'Selesai'; });
  var ubahan = { progres: selesai.length + '/' + ls.length, diupdate: new Date() };
  if (ls.some(function (l) { return l.status === 'Gagal'; })) {
    ubahan.status = 'Gagal';
  } else if (selesai.length === ls.length && !t.divisi_langsung && (!t.divisi || t.divisi === 'AUTO') && !tanpaVideo_(t.tugas) &&
             ls.some(function (l) { return l.divisi === 'ANIMASI'; }) && !ls.some(function (l) { return l.divisi === 'VIDEO'; }) &&
             !/\[GABUNG\]/.test(String(t.tugas))) {
    // pengaman: rencana selesai tanpa video → otomatis tambah langkah yang kurang (Paket, Studio Video) lalu lanjut
    lengkapiVideo_(idTugas);
    return;
  } else if (selesai.length === ls.length) {
    ubahan.status = 'Selesai';
    ubahan.hasil_akhir = selesai[selesai.length - 1].output;
    if (t.status !== 'Selesai') tambahLaporan_(idTugas, 'DIREKTUR', 'Tugas selesai ✅', potong_(t.tugas, 200));
  } else if (t.status === 'Dijeda') {
    // dijeda: langkah yang sedang jalan boleh selesai, tapi langkah berikutnya tidak dimulai
  } else {
    var next = langkahBerikutnya_(ls, idTugas);
    ubahan.status = next.status === 'Menunggu Aset' ? 'Menunggu Aset'
      : diClaude_(next) ? 'Menunggu Claude' : (diLaptop_(next) ? 'Menunggu Laptop' : 'Dikerjakan');
  }
  ubah_('Tugas', t._row, ubahan);
}

/* ===================== LAPTOP ===================== */

// Dipanggil worker saat baru nyala: langkah yang masih "Di Laptop/Di Claude" pasti ditinggal worker lama
// (ditutup/Ctrl+C/laptop mati di tengah kerja) → kembalikan ke antrean supaya dikerjakan ulang.
function lepasKlaim_() {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var ids = {};
  try {
    baca_('Langkah').rows.forEach(function (l) {
      if (l.status === 'Di Laptop' || l.status === 'Di Claude') {
        ubah_('Langkah', l._row, { status: 'Menunggu', diupdate: new Date() });
        ids[l.id_tugas] = 1;
      }
    });
  } finally { lock.releaseLock(); }
  Object.keys(ids).forEach(function (id) { segarkanTugas_(id); });
  return { ok: true, dilepas: Object.keys(ids) };
}

/* ---------- Token Claude habis: tahan, coba lagi berkala, maks 5 jam lalu pindah ke AI cadangan ---------- */
var TUNDA_MAKS_MS = 5 * 3600 * 1000;     // sesuai jendela reset limit Claude
var TUNDA_ULANG_MS = 20 * 60 * 1000;     // jarak coba ulang

function bacaTunda_() { try { return JSON.parse(P.getProperty('TUNDA_CLAUDE') || '{}'); } catch (e) { return {}; } }
function simpanTunda_(o) { P.setProperty('TUNDA_CLAUDE', JSON.stringify(o)); }
function hapusTunda_(id) { var o = bacaTunda_(); if (o[id]) { delete o[id]; simpanTunda_(o); } }
function tertahan_(id) { var x = bacaTunda_()[id]; return !!(x && Date.now() < x.coba); }

function claudeTunda_(d) {
  var l = baca_('Langkah').rows.filter(function (x) { return x.id === d.id; })[0];
  if (!l) return { ok: false, error: 'Langkah tidak ada' };
  var o = bacaTunda_(), now = Date.now(), x = o[l.id] || { mulai: now, kali: 0 };
  x.kali++; x.coba = now + TUNDA_ULANG_MS; if (d.langsung) x.langsung = true; o[l.id] = x; simpanTunda_(o);
  ubah_('Langkah', l._row, { status: 'Menunggu', diupdate: new Date() });
  if (x.kali === 1 && !x.langsung) tambahLaporan_(l.id_tugas, l.divisi, DIVISI[l.divisi].nama + ' ditahan — token Claude habis',
    'Dicoba lagi tiap 20 menit. Kalau sampai 5 jam token belum kembali, pindah ke AI cadangan.\n' + potong_(String(d.alasan || ''), 300));
  segarkanTugas_(l.id_tugas);
  cekTundaClaude_();
  return { ok: true };
}

/** Langkah yang sudah ditahan ≥5 jam (atau gagal bukan karena limit) → kerjakan dengan AI cadangan di rute. */
function cekTundaClaude_() {
  var o = bacaTunda_(), ids = Object.keys(o);
  if (!ids.length) return;
  var semua = baca_('Langkah').rows, now = Date.now(), ubah = false;
  ids.forEach(function (id) {
    var l = semua.filter(function (x) { return x.id === id; })[0];
    if (!l || l.status === 'Selesai' || !diClaude_(l)) { delete o[id]; ubah = true; return; }
    if (o[id].langsung || now - o[id].mulai >= TUNDA_MAKS_MS) {
      ubah_('Langkah', l._row, { status: 'Menunggu', model: 'cadangan', diupdate: new Date() });
      tambahLaporan_(l.id_tugas, l.divisi, DIVISI[l.divisi].nama + ' pindah ke AI cadangan',
        o[id].langsung ? 'Claude Code error (bukan limit), langsung dikerjakan AI cadangan.' : 'Token Claude belum kembali setelah 5 jam.');
      delete o[id]; ubah = true;
      segarkanTugas_(l.id_tugas);
    }
  });
  if (ubah) simpanTunda_(o);
}

/* ---------- Jeda ---------- */
function jedaSemua_() { return P.getProperty('JEDA_SEMUA') === '1'; }

/** Jeda / lanjutkan satu tugas. Langkah yang sedang dikerjakan dibiarkan selesai; langkah berikutnya menunggu. */
function jedaTugas_(id, jeda) {
  var t = cariTugas_(id);
  if (!t) return { ok: false, error: 'Tugas tidak ditemukan' };
  if (jeda) {
    if (t.status === 'Selesai' || t.status === 'Gagal') return { ok: false, error: 'Tugas ini sudah ' + t.status.toLowerCase() };
    if (t.status === 'Dijeda') return { ok: true };
    ubah_('Tugas', t._row, { status: 'Dijeda', diupdate: new Date() });
    tambahLaporan_(id, 'DIREKTUR', 'Tugas dijeda ⏸', 'Langkah yang sedang jalan dibiarkan selesai, sisanya menunggu sampai dilanjutkan.');
  } else {
    if (t.status !== 'Dijeda') return { ok: true };
    var ada = baca_('Langkah').rows.some(function (l) { return l.id_tugas === id; });
    ubah_('Tugas', t._row, { status: ada ? 'Dikerjakan' : 'Baru', diupdate: new Date() });
    tambahLaporan_(id, 'DIREKTUR', 'Tugas dilanjutkan ▶', '');
    if (ada) segarkanTugas_(id);
  }
  return { ok: true };
}

function ambilJobLaptop_() { return ambilJob_('laptop'); }
function ambilJobClaude_() { return ambilJob_('claude'); }

function ambilJob_(target) {
  var claude = target === 'claude';
  if (jedaSemua_()) return { ok: true, job: null };
  if (claude) { try { cekTundaClaude_(); } catch (e) {} }
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var semua = baca_('Langkah').rows;
    var tugas = baca_('Tugas').rows.filter(function (t) { return t.status === (claude ? 'Menunggu Claude' : 'Menunggu Laptop'); });
    for (var i = 0; i < tugas.length; i++) {
      var next = langkahBerikutnya_(semua, tugas[i].id);
      if (next && next.status === 'Menunggu' && (claude ? diClaude_(next) && !tertahan_(next.id) : diLaptop_(next))) {
        ubah_('Langkah', next._row, { status: claude ? 'Di Claude' : 'Di Laptop', diupdate: new Date() });
        var konteks = semua.filter(function (l) { return l.id_tugas === next.id_tugas && l.urutan < next.urutan && l.status === 'Selesai'; })
          .sort(function (a, b) { return a.urutan - b.urutan; })
          .map(function (l) { return { divisi: l.divisi, output: l.output }; });
        var job = { id: next.id, id_tugas: next.id_tugas, divisi: next.divisi, instruksi: next.instruksi, tugas: tugas[i].tugas, konteks: konteks, gaya: tugas[i].gaya || '' };
        if (next.divisi === 'VIDEO' && SpreadsheetApp.getActive().getSheetByName('Aset')) {
          // aset yang ditolak/gagal untuk tugas ini tidak diajukan ulang (adegan tetap jalan tanpa aset itu)
          job.aset_lewati = baca_('Aset').rows.filter(function (a) {
            return String(a.id_tugas).split(',').indexOf(next.id_tugas) >= 0 && (a.status === 'Ditolak' || a.status === 'Gagal');
          }).map(function (a) { return a.nama; });
        }
        if (DIVISI[next.divisi].mesin !== 'laptop') {
          // Langkah teks untuk model lokal: kirim prompt lengkap
          var pr = buatPrompt_(tugas[i], next, semua);
          job.jenis = 'teks';
          job.model = String(next.model).slice(String(next.model).indexOf(':') + 1);
          job.system = pr.system;
          job.user = pr.user;
        }
        return { ok: true, job: job };
      }
    }
    return { ok: true, job: null };
  } finally {
    lock.releaseLock();
  }
}

function laptopSelesai_(d) {
  var l = baca_('Langkah').rows.filter(function (x) { return x.id === d.id; })[0];
  if (!l) return { ok: false, error: 'Langkah tidak ada' };
  var output = String(d.output || '');
  if (d.file && d.file.base64) {
    var folder = folderKantor_();
    var blob = Utilities.newBlob(Utilities.base64Decode(d.file.base64), d.file.mime || 'application/octet-stream', d.file.nama || 'hasil');
    var f = folder.createFile(blob);
    output += (output ? '\n' : '') + 'File: ' + f.getUrl();
  }
  // lampiran tambahan (sampul, paket teks) → baris "<Label>: <url>"
  (d.files || []).slice(0, 4).forEach(function (x) {
    if (!x || !x.base64) return;
    var g = folderKantor_().createFile(Utilities.newBlob(Utilities.base64Decode(x.base64), x.mime || 'application/octet-stream', x.nama || 'lampiran'));
    output += '\n' + (x.label || 'Lampiran') + ': ' + g.getUrl() + (x.mime && x.mime.indexOf('image/') === 0 ? ' [id:' + g.getId() + ']' : '');
  });
  var gagal = !!d.gagal;
  var pref = diClaude_(l) ? 'claude:' : 'laptop:';
  var model = d.model ? (String(d.model).indexOf(':') > 0 ? String(d.model) : pref + d.model) : (bukanLangsung_(l.model) ? l.model : 'laptop');
  hapusTunda_(l.id);
  ubah_('Langkah', l._row, { status: gagal ? 'Gagal' : 'Selesai', output: output, model: model, diupdate: new Date() });
  tambahLaporan_(l.id_tugas, l.divisi, DIVISI[l.divisi].nama + (gagal ? ' gagal' : ' selesai'), potong_(output, 600));
  segarkanTugas_(l.id_tugas);
  return { ok: true };
}

/* ===================== STORY WRITER ===================== */
// Memberi ide cerita pendek (kisah nyata/sejarah/legenda/misteri ATAU fiksi orisinal Raka & Pijar) dalam bentuk SERI:
// bersambung (1 cerita dipecah jadi episode) atau kompilasi (cerita lepas satu tema). Tiap episode = 1 Shorts,
// lalu semua episode digabung Studio Gabung jadi 1 video panjang (9:16 dan 16:9).
var PROMPT_CERITA =
  'Kamu Story Writer Lentera. Beri 4 ide SERI cerita pendek untuk channel pemilik (lihat brief). Campur jenisnya: ' +
  'kisah nyata (sejarah, legenda, misteri, peristiwa unik yang bisa diverifikasi) dan fiksi orisinal (petualangan/komedi/misteri ' +
  'dengan tokoh Raka, Pijar, Bimo, Pak Darto). Untuk tiap seri pilih bentuk yang paling cocok:\n' +
  '- "bersambung": satu cerita besar dipecah 3-5 episode; tiap episode punya konflik kecil dan diakhiri cliffhanger, ' +
  'episode 2 dst dibuka dengan rekap 1 kalimat; episode terakhir menuntaskan cerita.\n' +
  '- "kompilasi": 3-5 cerita lepas satu tema; tiap episode utuh sendiri, urutkan dari yang menarik ke paling mengejutkan.\n' +
  'Tiap episode 40-60 detik. Kisah nyata wajib berbasis fakta yang bisa dicek; fiksi boleh bebas tapi jangan menyamar jadi fakta. ' +
  'Hindari topik yang sudah pernah dibuat & ide yang ditolak pemilik. Pakai latar yang tersedia bila cocok.\n' +
  'Balas HANYA JSON: {"seri":[{"judul":"judul seri maks 50 karakter","jenis":"nyata|fiksi","bentuk":"bersambung|kompilasi",' +
  '"alasan_bentuk":"1 kalimat","ringkasan":"2 kalimat premis","gaya":"hibrida|kartun|komik|anime|storybook|sinema|stickman",' +
  '"latar":"latar utama","tokoh":["raka","pijar"],"episode":[{"judul":"maks 45 karakter","hook":"kalimat pembuka","isi":"1-2 kalimat ' +
  'apa yang terjadi","penutup":"cliffhanger atau penutup"}]}]}';

function bacaSeri_() { try { return JSON.parse(P.getProperty('SERI') || '[]'); } catch (e) { return []; } }
function simpanSeri_(arr) { P.setProperty('SERI', JSON.stringify(arr.slice(0, 20))); }

/** Daftar seri untuk dashboard: ide baru + seri yang sedang/sudah diproduksi (dengan status tiap episode). */
function daftarSeri_() {
  var arr = bacaSeri_();
  if (!arr.length) return [];
  var tugas = {};
  baca_('Tugas').rows.forEach(function (t) { tugas[t.id] = t.status; });
  return arr.filter(function (s) { return s.status !== 'dibuang'; }).map(function (s) {
    var o = JSON.parse(JSON.stringify(s));
    (o.episode || []).forEach(function (e) { e.statusTugas = e.idTugas ? (tugas[e.idTugas] || 'Hilang') : ''; });
    if (o.idGabung) o.statusGabung = tugas[o.idGabung] || 'Hilang';
    return o;
  });
}

function mintaIdeCerita_() {
  ScriptApp.newTrigger('susunIdeCerita').timeBased().after(1000).create();
  P.setProperty('CERITA_STATUS', 'Story Writer sedang menulis ide… (' + new Date().toISOString() + ')');
  return { ok: true };
}

function susunIdeCerita(e) {
  if (e && e.triggerUid) ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getUniqueId() === e.triggerUid) ScriptApp.deleteTrigger(t); });
  try {
    var r = susunIdeCerita_();
    P.setProperty('CERITA_STATUS', r.ok ? 'Selesai: ' + r.jumlah + ' ide seri baru' : 'Gagal: ' + r.error);
  } catch (err) {
    P.setProperty('CERITA_STATUS', 'Gagal: ' + err.message);
  }
}

function susunIdeCerita_() {
  var lama = bacaSeri_();
  var sudah = baca_('Tugas').rows.reverse().slice(0, 40).map(function (t) { return '- ' + potong_(t.tugas, 100); }).join('\n');
  var ditolak = lama.filter(function (s) { return s.status === 'dibuang'; }).slice(0, 12).map(function (s) { return '- ' + s.judul; }).join('\n');
  var user = trenTeks_() + '\n\nTOPIK YANG SUDAH PERNAH DIBUAT:\n' + (sudah || '-') + '\n\nIDE SERI YANG DITOLAK PEMILIK:\n' + (ditolak || '-') +
    pelajaranTeks_() + '\n\nDAFTAR LATAR TERSEDIA: ' + daftarLatar_().join(', ');
  var h = panggilRute_(ruteAktif_('WRITER'), PROMPT_CERITA + briefTeks_(), user, { suhu: 0.9 });
  if (!h.teks) return { ok: false, error: 'Rute WRITER dioper ke laptop/Claude; Story Writer butuh model cloud di rute WRITER' };
  var o = parseJSON_(h.teks);
  var baru = (o.seri || []).slice(0, 6).map(function (x, i) {
    var g = String(x.gaya || '').toLowerCase();
    return {
      id: 'S' + Date.now().toString(36) + i, dibuat: new Date().toISOString(), status: 'baru',
      judul: potong_(x.judul, 70), jenis: x.jenis === 'fiksi' ? 'fiksi' : 'nyata', bentuk: x.bentuk === 'kompilasi' ? 'kompilasi' : 'bersambung',
      alasanBentuk: potong_(x.alasan_bentuk, 200), ringkasan: potong_(x.ringkasan, 400),
      gaya: GAYA[g] && g !== 'hibrida' ? g : '', latar: potong_(x.latar, 50), tokoh: (x.tokoh || []).slice(0, 4).map(String),
      episode: (x.episode || []).slice(0, 5).map(function (e2) {
        return { judul: potong_(e2.judul, 60), hook: potong_(e2.hook, 200), isi: potong_(e2.isi, 300), penutup: potong_(e2.penutup, 200) };
      })
    };
  }).filter(function (x) { return x.episode.length >= 2; });
  simpanSeri_(baru.concat(lama.filter(function (s) { return s.status !== 'baru'; })));
  tambahLaporan_('', 'STORY', 'Ide cerita · ' + baru.length + ' seri', baru.map(function (x, i) {
    return (i + 1) + '. ' + x.judul + ' [' + x.jenis + ' · ' + x.bentuk + ', ' + x.episode.length + ' episode]\n   ' + x.ringkasan;
  }).join('\n\n'));
  return { ok: true, jumlah: baru.length };
}

/** Buat 1 tugas video per episode (Direktur tetap merencanakan tiap episode). */
function seriBuat_(id) {
  var arr = bacaSeri_(), s = arr.filter(function (x) { return x.id === id; })[0];
  if (!s) return { ok: false, error: 'Seri tidak ditemukan' };
  if (s.status !== 'baru') return { ok: false, error: 'Seri ini sudah diproduksi' };
  var n = s.episode.length;
  s.episode.forEach(function (e, k) {
    var teks = '[SERI:' + s.id + '|' + (k + 1) + '/' + n + '] Buat 1 video Shorts, episode ' + (k + 1) + ' dari ' + n +
      ' seri "' + s.judul + '" (' + (s.jenis === 'fiksi' ? 'CERITA FIKSI' : 'KISAH NYATA') + ', ' + s.bentuk + ').\n' +
      'Premis seri: ' + s.ringkasan + '\nJudul episode: ' + e.judul + '\nHook: ' + e.hook + '\nIsi: ' + e.isi +
      '\nPenutup: ' + e.penutup + (s.latar ? '\nLatar utama: ' + s.latar : '') + (s.tokoh.length ? '\nTokoh: ' + s.tokoh.join(', ') : '');
    var r = tambahTugas_({ tugas: teks, divisi: 'AUTO', gaya: s.gaya || '', prioritas: 'Normal' });
    if (r.ok) e.idTugas = r.id;
    Utilities.sleep(1100);   // id tugas berbasis detik: jaga supaya tidak bentrok
  });
  s.status = 'produksi';
  simpanSeri_(arr);
  return { ok: true };
}

function seriBuang_(id) {
  var arr = bacaSeri_(), s = arr.filter(function (x) { return x.id === id; })[0];
  if (!s) return { ok: false, error: 'Seri tidak ditemukan' };
  s.status = 'dibuang';
  simpanSeri_(arr);
  return { ok: true };
}

/** Semua episode selesai → tugas GABUNG untuk worker laptop. */
function seriGabung_(id) {
  var arr = bacaSeri_(), s = arr.filter(function (x) { return x.id === id; })[0];
  if (!s) return { ok: false, error: 'Seri tidak ditemukan' };
  var status = {};
  baca_('Tugas').rows.forEach(function (t) { status[t.id] = t.status; });
  var belum = s.episode.filter(function (e) { return !e.idTugas || status[e.idTugas] !== 'Selesai'; });
  if (belum.length) return { ok: false, error: belum.length + ' episode belum selesai' };
  var data = { judul: s.judul, jenis: s.jenis, bentuk: s.bentuk, ringkasan: s.ringkasan,
    episode: s.episode.map(function (e) { return { id: e.idTugas, judul: e.judul }; }) };
  var r = tambahTugas_({ tugas: 'Gabung seri "' + s.judul + '" jadi 1 video panjang (9:16 & 16:9).\n[GABUNG]' + JSON.stringify(data),
    divisi: 'GABUNG', prioritas: 'Normal' });
  if (!r.ok) return r;
  s.idGabung = r.id; s.status = 'digabung';
  simpanSeri_(arr);
  return { ok: true, id: r.id };
}

/** Pemilik secara eksplisit tidak minta video (riset/naskah/ide saja). */
function tanpaVideo_(teks) {
  return /tanpa video|bukan video|gak usah video|nggak usah video|tidak perlu video|naskah saja|naskahnya saja|riset saja|ide saja|cuma (riset|naskah|ide)/i
    .test(String(teks || ''));
}

/** Tugas video yang rencananya terpotong (tanpa PAKET/VIDEO): tambahkan langkah yang kurang di belakang lalu lanjutkan. */
function lengkapiVideo_(id) {
  var t = cariTugas_(id);
  if (!t) return { ok: false, error: 'Tugas tidak ditemukan' };
  var ls = baca_('Langkah').rows.filter(function (l) { return l.id_tugas === id; }).sort(function (a, b) { return a.urutan - b.urutan; });
  var ada = ls.map(function (l) { return l.divisi; });
  var tambah = [];
  if (ada.indexOf('ANIMASI') < 0) return { ok: false, error: 'Tugas ini belum punya storyboard animasi' };
  if (ada.indexOf('SUARA') < 0) tambah.push({ divisi: 'SUARA', instruksi: 'Buat voice over dari naskah final.' });
  if (ada.indexOf('PAKET') < 0) tambah.push({ divisi: 'PAKET', instruksi: 'Siapkan paket upload YouTube Shorts & TikTok.' });
  if (ada.indexOf('VIDEO') < 0) tambah.push({ divisi: 'VIDEO', instruksi: 'Rakit video final dari animasi, voice over, dan subtitle.' });
  if (!tambah.length) return { ok: false, error: 'Langkah video sudah lengkap' };
  var n = ls.length;
  tambah.forEach(function (l) {
    n++;
    tambahBaris_('Langkah', { id: id + '-' + n, id_tugas: id, urutan: n, divisi: l.divisi, instruksi: l.instruksi,
      status: 'Menunggu', output: '', model: '', diupdate: new Date() });
  });
  ubah_('Tugas', t._row, { status: 'Dikerjakan', diupdate: new Date() });
  segarkanTugas_(id);
  tambahLaporan_(id, 'DIREKTUR', 'Rencana dilengkapi', 'Ditambahkan: ' + tambah.map(function (l) { return DIVISI[l.divisi].nama; }).join(', '));
  return { ok: true, ditambah: tambah.map(function (l) { return l.divisi; }) };
}

/** Aturan tambahan untuk episode seri (dari penanda [SERI:...] di teks tugas). */
function aturanSeri_(t) {
  var m = String(t.tugas || '').match(/^\[SERI:([^|\]]+)\|(\d+)\/(\d+)\]/);
  if (!m) return '';
  var k = Number(m[2]), n = Number(m[3]), fiksi = /CERITA FIKSI/.test(t.tugas), kompilasi = /, kompilasi\)/.test(t.tugas);
  return '\n\nMODE CERITA (episode ' + k + '/' + n + ' sebuah seri): tulis sebagai CERITA dengan alur awal-konflik-akhir, bukan daftar fakta. ' +
    'Pakai dialog antar tokoh (baris berlabel "Nama: ...") bila membantu, narasi tetap oleh Raka. ' +
    (kompilasi ? 'Seri kompilasi: episode ini utuh sendiri. '
      : (k > 1 ? 'Buka dengan rekap 1 kalimat episode sebelumnya. ' : '') +
        (k < n ? 'Akhiri dengan cliffhanger dan ajakan menonton episode ' + (k + 1) + '. ' : 'Ini episode terakhir: tuntaskan cerita. ')) +
    (fiksi ? 'Ini CERITA FIKSI: aturan fakta hanya berlaku untuk fakta dunia nyata yang disebut; sebut di deskripsi bahwa ini cerita fiksi. '
      : 'Ini KISAH NYATA: semua kejadian, nama, dan tahun harus sesuai sumber. ') +
    'Judul paket upload diberi penanda bagian, misal "(Bagian ' + k + '/' + n + ')".';
}

/** Kirim gambar hasil (sampul, perbandingan gaya, pratinjau aset) ke dashboard sebagai base64. Hanya file di folder Lentera. */
function gambar_(id) {
  var f = DriveApp.getFileById(String(id || ''));
  var akar = folderKantor_().getId(), milik = false, it = f.getParents();
  while (it.hasNext()) if (it.next().getId() === akar) milik = true;
  if (!milik) return { ok: false, error: 'Bukan file Lentera' };
  var b = f.getBlob();
  if (b.getBytes().length > 3500000) b = f.getThumbnail() || b;   // gambar sangat besar: pakai thumbnail Drive
  return { ok: true, mime: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
}

/** Pratinjau video di dashboard: kirim file video hasil (milik Lentera) per potongan 6 MB sebagai base64. */
function videoPotong_(id, mulai) {
  var f = DriveApp.getFileById(String(id || ''));
  var akar = folderKantor_().getId(), milik = false, it = f.getParents();
  while (it.hasNext()) if (it.next().getId() === akar) milik = true;
  if (!milik) return { ok: false, error: 'Bukan file Lentera' };
  var b = f.getBlob().getBytes(), m = Math.max(0, Number(mulai) || 0), POT = 6 * 1024 * 1024;
  return { ok: true, mime: f.getMimeType() || 'video/mp4', total: b.length, mulai: m,
    data: Utilities.base64Encode(b.slice(m, Math.min(b.length, m + POT))) };
}

function folderKantor_() {
  var id = P.getProperty('FOLDER_ID');
  if (id) {
    try {
      var lama = DriveApp.getFolderById(id);
      if (lama.getName() === 'Kantor AI - Hasil') lama.setName('Lentera - Hasil');   // ganti nama sekali (dulu "Kantor AI")
      return lama;
    } catch (e) {}
  }
  var f = DriveApp.createFolder('Lentera - Hasil');
  P.setProperty('FOLDER_ID', f.getId());
  return f;
}

/* ===================== AI (MULTI-MODEL) ===================== */

/**
 * Coba model satu per satu sesuai rute. Hasil:
 *   { teks, model, gagal[] }            → berhasil di cloud
 *   { oper: 'laptop:<model>' | 'claude:<label>', gagal[] } → masuk antrean laptop / Claude
 */
function panggilRute_(rute, system, user, opt) {
  opt = opt || {};
  if (!rute || !rute.length) throw new Error('Rute kosong / belum ada API key untuk model di rute ini');
  var gagal = [];
  for (var i = 0; i < rute.length; i++) {
    var e = String(rute[i]), k = e.indexOf(':');
    var prov = e.slice(0, k), model = e.slice(k + 1), p = PROVIDER[prov];
    if (!p) { gagal.push(e + ': provider tidak dikenal'); continue; }
    if (p.jenis === 'laptop' || p.jenis === 'antrean') return { oper: e, gagal: gagal };
    var key = P.getProperty(p.key);
    if (!key) { gagal.push(e + ': key kosong'); continue; }
    try {
      var teks = p.jenis === 'gemini' ? gemini_(key, model, system, user, opt)
        : p.jenis === 'anthropic' ? anthropic_(key, model, system, user, opt)
        : openaiCompat_(p, key, model, system, user, opt);
      return { teks: teks, model: e, gagal: gagal };
    } catch (err) {
      gagal.push(e + ': ' + err.message);
    }
  }
  throw new Error('Semua model gagal → ' + gagal.join(' | '));
}

function gemini_(key, model, system, user, opt) {
  var body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: user }] }],
    generationConfig: { temperature: opt.suhu != null ? opt.suhu : 0.8 }   // batas keluaran = bawaan model (sudah maksimal)
  };
  if (opt.json) body.generationConfig.responseMimeType = 'application/json';
  var pakaiCari = opt.cari && !opt.json;
  if (pakaiCari) body.tools = [{ google_search: {} }];
  var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
    method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key },
    payload: JSON.stringify(body), muteHttpExceptions: true
  });
  var code = res.getResponseCode();
  var data = {};
  try { data = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  if (code !== 200) {
    // Pencarian Google tidak tersedia/kuota habis → coba lagi tanpa pencarian
    if (pakaiCari && code !== 404) return gemini_(key, model, system, user, { suhu: opt.suhu, json: false, cari: false });
    throw new Error(code + ' ' + String((data.error && data.error.message) || '').slice(0, 160));
  }
  var cand = (data.candidates || [])[0] || {};
  var teks = ((cand.content || {}).parts || []).map(function (p) { return p.text || ''; }).join('').trim();
  if (!teks) throw new Error('jawaban kosong (' + (cand.finishReason || '?') + ')');
  // halaman yang benar-benar dibuka pencarian Google → dicatat supaya fakta bisa dicek pemilik
  var web = ((cand.groundingMetadata || {}).groundingChunks || []).map(function (c) { return c.web; }).filter(Boolean);
  if (pakaiCari && web.length) {
    var seen = {};
    teks += '\n\nHalaman yang dibuka saat riset (Google Search):\n' + web.filter(function (w) {
      var k = w.title || w.uri; if (seen[k]) return false; seen[k] = 1; return true;
    }).slice(0, 12).map(function (w) { return '- ' + (w.title || '') + ' ' + (w.uri || ''); }).join('\n');
  }
  return teks;
}

/** Claude lewat Anthropic Messages API (berbayar per token). */
function anthropic_(key, model, system, user, opt) {
  var res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({
      model: model, max_tokens: 32000,
      system: system + (opt.json ? '\n\nBalas hanya dengan JSON yang valid, tanpa teks lain.' : ''),
      messages: [{ role: 'user', content: user }]
    }),
    muteHttpExceptions: true
  });
  var code = res.getResponseCode();
  var data = {};
  try { data = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  if (code !== 200) throw new Error(code + ' ' + String((data.error && data.error.message) || '').slice(0, 160));
  var teks = (data.content || []).filter(function (b) { return b.type === 'text'; })
    .map(function (b) { return b.text; }).join('').trim();
  if (!teks) throw new Error('jawaban kosong (' + (data.stop_reason || '?') + ')');
  return teks;
}

function openaiCompat_(p, key, model, system, user, opt) {
  var body = {
    model: model,
    messages: [{ role: 'system', content: system }, { role: 'user', content: potong_(user, 14000) }],
    temperature: opt.suhu != null ? opt.suhu : 0.8
  };
  if (opt.json) body.response_format = { type: 'json_object' };
  var res = UrlFetchApp.fetch(p.base + '/chat/completions', {
    method: 'post', contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + key, 'HTTP-Referer': 'https://kantor-ai.local', 'X-Title': 'Lentera' },
    payload: JSON.stringify(body), muteHttpExceptions: true
  });
  var code = res.getResponseCode();
  var data = {};
  try { data = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  // Sebagian model tidak mendukung mode JSON → ulangi tanpa itu (Direktur tetap diminta balas JSON lewat prompt)
  if (code === 400 && opt.json) return openaiCompat_(p, key, model, system, user, { suhu: opt.suhu });
  if (code !== 200) {
    var msg = (data.error && (data.error.message || data.error)) || data.message || '';
    throw new Error(code + ' ' + String(typeof msg === 'string' ? msg : JSON.stringify(msg)).slice(0, 160));
  }
  var teks = (((data.choices || [])[0] || {}).message || {}).content || '';
  // Model "reasoning" kadang menyisipkan <think>…</think>
  teks = String(teks).replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  if (!teks) throw new Error('jawaban kosong');
  return teks;
}

/* ===================== UTIL ===================== */

function briefTeks_() {
  var b = P.getProperty('BRIEF_CHANNEL');
  return b ? '\n\nBRIEF CHANNEL (acuan semua keputusan):\n' + b : '';
}

function tugasTeks_(t) {
  return 'TUGAS DARI PEMILIK:\n' + t.tugas + '\nPrioritas: ' + t.prioritas + (t.deadline ? '\nDeadline: ' + t.deadline : '') +
    (t.gaya && GAYA[t.gaya] ? '\nGaya gambar: ' + t.gaya + ' — ' + GAYA[t.gaya] : '');
}

// Tambah kolom baru di header sheet lama (misal kolom gaya)
function pastikanKolom_(nama) {
  var sh = SpreadsheetApp.getActive().getSheetByName(nama);
  var lebar = Math.max(1, sh.getLastColumn());
  var head = sh.getRange(1, 1, 1, lebar).getValues()[0];
  KOLOM[nama].forEach(function (k, i) {
    if (head[i] !== k) sh.getRange(1, i + 1).setValue(k).setFontWeight('bold');
  });
}

function konteksSebelumnya_(semua, l) {
  var prev = semua.filter(function (x) { return x.id_tugas === l.id_tugas && x.urutan < l.urutan && x.status === 'Selesai'; })
    .sort(function (a, b) { return a.urutan - b.urutan; });
  // setelah revisi: tiap divisi cukup hasil terbarunya (versi lama tidak membingungkan model)
  var akhir = {};
  prev.forEach(function (x) { akhir[x.divisi] = x.urutan; });
  prev = prev.filter(function (x) { return akhir[x.divisi] === x.urutan; });
  if (!prev.length) return '';
  return '\n\nHASIL DIVISI SEBELUMNYA:\n' + prev.map(function (x) {
    return '--- ' + DIVISI[x.divisi].nama + ' ---\n' + intiOutput_(x);
  }).join('\n\n');
}

/** Bagian output yang diteruskan ke divisi berikutnya: blok data utuh untuk Riset Data & Riset Visual
 *  (daftar halaman pencarian di bawahnya tidak ikut), selain itu bagian akhir output. */
function intiOutput_(x) {
  var pola = { BRIEF: /=+\s*BRIEF VIDEO\s*=+[\s\S]*?=+\s*SELESAI BRIEF\s*=+/i, DATA: /=+\s*FAKTA DATA\s*=+[\s\S]*?=+\s*SELESAI FAKTA\s*=+/i, VISUAL: /=+\s*PANDUAN VISUAL\s*=+[\s\S]*?=+\s*SELESAI VISUAL\s*=+/i };
  var m = pola[x.divisi] && pola[x.divisi].exec(String(x.output || ''));
  return m ? potong_(m[0], 7000) : potongAkhir_(x.output, MAKS_KONTEKS);
}

function parseJSON_(s) {
  s = String(s).replace(/\x60\x60\x60json|\x60\x60\x60/g, '');
  var a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('Direktur tidak membalas JSON');
  return JSON.parse(s.slice(a, b + 1));
}

function jsonPertama_(s) {
  // Ambil objek JSON pertama yang utuh (AI kadang menambah '}' atau teks lain di belakangnya)
  s = String(s); var a = s.indexOf('{'), d = 0, str = false, esc = false;
  if (a < 0) throw new Error('Tidak ada JSON');
  for (var i = a; i < s.length; i++) {
    var c = s[i];
    if (str) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === '{') d++; else if (c === '}' && --d === 0) return JSON.parse(s.slice(a, i + 1));
  }
  throw new Error('JSON tidak lengkap');
}

function potong_(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n) + '…' : s; }
// Simpan bagian akhir (versi final & blok NASKAH VO biasanya di akhir)
function potongAkhir_(s, n) { s = String(s || ''); return s.length > n ? '…' + s.slice(s.length - n) : s; }

function cariTugas_(id) { return baca_('Tugas').rows.filter(function (t) { return t.id === id; })[0] || null; }

function tambahLaporan_(idTugas, divisi, judul, isi) {
  tambahBaris_('Laporan', { waktu: new Date(), id_tugas: idTugas, divisi: divisi, judul: judul, isi: isi });
}

function baca_(nama) {
  var sh = SpreadsheetApp.getActive().getSheetByName(nama);
  if (!sh) throw new Error('Sheet ' + nama + ' belum ada. Jalankan pasang() dulu.');
  var v = sh.getDataRange().getValues();
  var head = v.shift() || [];
  var rows = v.map(function (r, i) {
    var o = { _row: i + 2 };
    head.forEach(function (h, k) { o[h] = r[k] instanceof Date ? r[k].toISOString() : r[k]; });
    return o;
  });
  return { sh: sh, head: head, rows: rows };
}

function tambahBaris_(nama, obj) {
  var sh = SpreadsheetApp.getActive().getSheetByName(nama);
  sh.appendRow(KOLOM[nama].map(function (k) { return obj[k] != null ? sel_(obj[k]) : ''; }));
}

function ubah_(nama, row, obj) {
  var sh = SpreadsheetApp.getActive().getSheetByName(nama);
  Object.keys(obj).forEach(function (k) {
    var c = KOLOM[nama].indexOf(k);
    if (c >= 0) sh.getRange(row, c + 1).setValue(sel_(obj[k]));
  });
}

// Batas sel Google Sheets 50.000 karakter. Teks berawalan = + - @ (rumus) atau yang mirip angka/tanggal
// seperti "4/4" dipaksa jadi teks supaya tidak diubah Sheets.
function sel_(v) {
  if (typeof v !== 'string') return v;
  if (v.length > 49000) v = v.slice(0, 49000) + '…';
  return /^[=+\-@]|^[\d\s\/.:,]+$/.test(v) ? "'" + v : v;
}
