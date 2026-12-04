# Lentera

Kantor AI untuk channel faceless **RAJAR** (Raka & Pijar): dari ide sampai video siap upload.

- `Code.gs`: backend di Google Apps Script. Berisi divisi AI, rute model, antrean tugas, dan Google Sheets.
- `lentera.html`: dashboard PWA, bisa dibuka di HP atau desktop.
- `worker.py`: worker di laptop. Tugasnya bikin suara (ElevenLabs), animasi (Remotion), efek suara, aset lewat Claude Code, dan render video.
- `animasi/`: proyek Remotion (gaya Hibrida, 2D, 3D, tokoh, properti, aset).
- `kantor-pixel.html`, `kantor-3d.html`, `kantor-src/`: visualisasi kantor 2D dan 3D.
- `branding/`, `desain_draft/`: aset channel dan draf desain.

## Menjalankan worker
1. Buat `config_lokal.json` di folder ini. File ini tidak ikut ke Git.
   ```json
   {"url": "https://script.google.com/macros/s/<ID_DEPLOY>/exec", "token": "<DASH_TOKEN>"}
   ```
2. Di folder `animasi`, jalankan `npm install`.
3. Jalankan `python worker.py`.

Kunci API (Gemini, Groq, ElevenLabs, dll.) disimpan di Script Properties Apps Script, bukan di repo ini.
