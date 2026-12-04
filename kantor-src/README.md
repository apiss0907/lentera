# Sumber Kantor Lentera (2D & 3D)

`kantor-pixel.html` (2D) dan `kantor-3d.html` (3D "HD-2D") **dibangun** dari folder ini. Jangan edit kedua file HTML itu
langsung — edit sumbernya di sini lalu build ulang:

```
node kantor-src/build.js          # bangun 2D + 3D
node kantor-src/build.js --tanpa-3d   # cepat, 2D saja
```

Build butuh Node dan `animasi/node_modules` (Three.js 0.187 + esbuild) untuk versi 3D. Hasilnya dua file HTML mandiri
(jalan dari `file://`, tanpa internet, tanpa URL/token di dalam file).

| File | Isi |
|---|---|
| `dasar.js` | util, palet 31 warna, font pixel 3x5, ikon; `JAM_UJI` (`?jam=23` memaksa jam untuk uji siang/malam) |
| `sprite.js` | sprite pekerja, potret, Pijar, Oyen (digambar lewat kode) |
| `dunia.js` | denah, perabot, meja divisi, **`ASET_DEKOR`** (semua dekor & posisinya, dipakai 2D dan 3D), titik aktivitas, pathfinding, cek peta |
| `lingkungan.js` | kapal "LENTERA" & laut di sekeliling kantor: bentuk dek, lambung, dekor dek, laut beranimasi, mercusuar, camar |
| `gambar.js` | seni pixel lantai/dinding/perabot/dekor, benda dinamis (`DINAMIS`: monitor, jam, kanban, akuarium…) |
| `pekerja.js` | perilaku pekerja, aktivitas nganggur, Oyen & Pijar, efek, `perbaruiDunia`, `spriteUntuk` |
| `data.js` | API, Mode Demo, olah polling & laporan baru |
| `ui.js`, `ui.html`, `kantor.css` | HUD, toast, panel info, modal, form |
| `suara.js` | chiptune Web Audio |
| `render-2d.js` | kamera & render 2D |
| `render-3d.js` | adegan Three.js: tekstur dari gambar 2D yang sama, render target resolusi rendah + NearestFilter |

Parameter uji: `?demo=1` (Mode Demo), `?jam=22` (paksa jam), `?fps=1` (3D: tampilkan fps), `?tanpawebgl=1` (3D: uji pesan tanpa WebGL).
