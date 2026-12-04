# Lentera — Panduan Pasang (versi 2: multi-model)

```
Dashboard PWA (lentera.html)  ──►  Apps Script (Code.gs) + Google Sheet
                                        │  Direktur, Riset, Writer, SEO, QC
                                        │  tiap divisi punya urutan model sendiri:
                                        │  Gemini · Groq · Cerebras · OpenRouter · Mistral · GitHub Models
                                        ▼
                               Laptop (worker.py): Studio Suara + Studio Video
                               + langkah teks "laptop:<model>" lewat Ollama
                               edge-tts (gratis) + ffmpeg → hasil diupload ke Drive
```

## 1. API key gratis (isi yang mau dipakai saja, minimal satu)
| Provider | Ambil key di | Nama Script Property |
|---|---|---|
| Google Gemini | aistudio.google.com → Get API key | `GEMINI_API_KEY` |
| Groq | console.groq.com → API Keys | `GROQ_API_KEY` |
| Cerebras | cloud.cerebras.ai → API Keys | `CEREBRAS_API_KEY` |
| OpenRouter (model `:free`) | openrouter.ai/keys | `OPENROUTER_API_KEY` |
| Mistral | console.mistral.ai (tier Experiment) | `MISTRAL_API_KEY` |
| GitHub Models | github.com/settings/tokens (fine-grained, izin **Models: read**) | `GITHUB_TOKEN` |

Jangan sambungkan billing/kartu di provider mana pun kalau mau tetap gratis — tanpa billing,
kuota habis cuma bikin error 429, bukan tagihan. Cek syarat tiap provider sendiri:
beberapa free tier boleh memakai data prompt untuk melatih model.

## 2. Backend (Apps Script)
1. Buat Google Sheet baru, misal **"Lentera"** → *Ekstensi → Apps Script*.
2. Hapus isi `Code.gs`, tempel isi file **Code.gs** dari paket ini, simpan.
3. *Setelan project (ikon gerigi) → Script Properties* → tambahkan key dari tabel di atas.
4. Pilih fungsi **`pasang`** → *Run* → izinkan akses. Buka *Execution log*, salin **DASH_TOKEN**.
5. Jalankan **`tesAI`**: log menampilkan model mana yang menjawab untuk tiap divisi.
6. *Deploy → New deployment → Web app* → Execute as: **Me**, Who has access: **Anyone** → salin **URL /exec**.

> Tiap kali mengubah `Code.gs`: *Deploy → Manage deployments → Edit → Version: New version*.
> Kalau ada model bawaan yang tidak tersedia di akunmu, ganti lewat dashboard (lihat bagian Model AI).

## 3. Dashboard
1. Taruh **lentera.html** di repo GitHub Pages dashboard, lalu tambahkan link/menu ke halaman itu.
2. Buka halamannya → tab **Pengaturan** → isi URL /exec + token → *Simpan & sambungkan*.
3. Isi **Brief channel** (niche, penonton, platform, gaya, hal yang dihindari) → *Simpan brief*.

## Model AI (Pengaturan → 🧠 Model AI)
- **Chip provider** hijau = key sudah terisi.
- **Urutan model per divisi**: satu baris satu model, format `provider:model`. Baris pertama dicoba dulu;
  kalau gagal/kuota habis, turun ke baris berikutnya. Model dari provider yang key-nya kosong otomatis dilewati.
- **Tes**: mencoba urutan itu sekarang dan menampilkan model mana yang menjawab + yang dilewati.
- **Lihat model**: daftar model yang benar-benar tersedia di akunmu (OpenRouter hanya yang `:free`).
  Klik dulu kotak divisi, lalu ketuk model → otomatis ditambahkan. Tekan **Simpan urutan model**.
- Ide susunan: Riset → Gemini (bisa pakai Google Search); Writer → model yang paling enak gaya bahasanya;
  QC → model dari *keluarga berbeda* dengan Writer supaya kesalahannya ketahuan; Direktur → model cepat & patuh JSON.
- `laptop:<model>` (misal `laptop:qwen3:8b`) = langkah teks dikerjakan Ollama di laptop: gratis tanpa kuota,
  tapi laptop harus nyala dan worker jalan. Taruh di baris terakhir sebagai cadangan, atau baris pertama
  kalau mau semuanya lokal. Direktur tidak bisa ke laptop.

## 4. Laptop (voice over + video + model lokal)
Untuk model lokal (opsional): install Ollama dari ollama.com, lalu `ollama pull qwen3:8b`
(atau model lain yang kuat di laptopmu). Nama model setelah `laptop:` harus sama persis dengan nama di Ollama.

```
pip install edge-tts
# ffmpeg: Windows → winget install ffmpeg   |   Mac → brew install ffmpeg
```
1. Buka **worker.py**, isi `WEBAPP_URL` dan `TOKEN` di bagian PENGATURAN.
2. (Opsional) buat folder `aset/` di sebelah worker.py, isi `bg.mp4` atau `bg.jpg` sebagai background video.
3. Jalankan `python worker.py`. Biarkan jalan selama mau memproses tugas suara/video.
   Suara bisa diganti ke cewek: `KANTOR_SUARA=id-ID-GadisNeural`.

## 5. Coba
Kirim tugas dari dashboard, misal:
> Bikin 1 video Shorts 30 detik tentang culture shock kuliah di Taiwan, sampai jadi video.

Direktur akan menyusun langkah → divisi teks jalan otomatis tiap ±1 menit → status berubah
**Menunggu Laptop** → worker membuat voice over & video → link Drive muncul di langkahnya.

## Catatan
- Kuota gratis terbatas per hari. Kalau habis, langkah jadi **Gagal** dengan pesan 429 → tekan **Ulangi** besoknya, atau isi key Groq sebagai cadangan.
- Free tier Gemini boleh dipakai Google untuk meningkatkan produknya, jadi jangan kirim data pribadi/rahasia.
- Video versi 1 = background + voice over + subtitle besar (gaya faceless). Animasi/B-roll menyusul di versi berikutnya.
