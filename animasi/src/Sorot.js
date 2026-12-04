/*
 * Sorot kamera: kamera mengarahkan mata penonton ke satu tokoh/benda yang sedang bergerak.
 * Storyboard per adegan:
 *   "sorot": { "target": "A" | "properti:0" | "<jenis properti>",
 *              "gerak": "ikuti" | "dorong" | "pindah" | "kejut" | "putar" | "kibas",
 *              "dari": 0..1, "sampai": 0..1, "zoom": "dekat" | "sedang" | "jauh", "redup": true }
 *  ikuti  : kamera mengikuti objek yang bergerak (tracking shot), sedikit tertinggal supaya halus
 *  dorong : kamera pelan mendekat ke objek (dolly in) dari dari→sampai
 *  pindah : kamera berpindah fokus dari gambar lebar ke objek (pan + rack focus)
 *  kejut  : crash zoom cepat ke objek di detik "dari" + guncangan
 *  putar  : kamera memutari objek (orbit) untuk momen dramatis
 *  kibas  : pindah fokus super cepat (whip pan), cocok untuk reaksi kaget
 */
import { posisiKarakter } from './Karakter.jsx';
import { TOKOH, adaTokoh } from './tokoh/Tokoh.jsx';
import { MODEL, adaModel } from './Model.jsx';
import { ASET, adaAset } from './AsetBuatan.jsx';

// tinggi/ukuran kira-kira benda bawaan (meter) supaya kamera tahu harus mundur seberapa jauh
const UKURAN = { truk: 3.2, truk_sampah: 3.2, mobil: 2, motor: 1.4, pohon: 3.5, papan: 1.8, meja: 1.2, kursi: 1.1, tong_sampah: 1.1 };
// titik bidik khusus [tinggi pusat, tinggi bingkai] untuk benda yang bagian pentingnya di atas (label, layar kasir)
const FOKUS = { label_harga: [1.1, 2.4], rak: [1.1, 3.2], rak_minimarket: [1.1, 3.2], kasir: [1.3, 2.2] };
const PANJANG = { truk: 6, truk_sampah: 6, mobil: 4.2, motor: 2, meja: 1.6, papan: 2.2 };

const klem = (v, a, b) => Math.max(a, Math.min(b, v));
const halus = (p) => p * p * (3 - 2 * p);
const lerp = (a, b, k) => a + (b - a) * k;

function tinggiTokoh(cfg = {}, t = {}) {
  const dasar = adaTokoh(cfg.tokoh) ? TOKOH[cfg.tokoh].tinggi : adaModel(cfg.model) ? MODEL[cfg.model].tinggi || 1.75 : 1.75;
  return dasar * (cfg.tinggi || 1) * (t.skala || 1);
}

/** Posisi dunia target (titik yang dibidik) pada frame tertentu. */
export function posisiTarget(data, karakter, target, frame, durasi) {
  if (target == null) return null;
  const tok = (data.karakter || []).find((t) => t.id === target);
  if (tok) {
    const cfg = karakter[tok.id] || {};
    const p = posisiKarakter(tok, frame, durasi);
    const h = tinggiTokoh(cfg, tok);
    const melayang = adaTokoh(cfg.tokoh) && TOKOH[cfg.tokoh].melayang;
    return { x: p.x, y: melayang ? melayang + 0.15 : h * 0.72, z: p.z || 0, h: Math.max(0.5, melayang ? 0.6 : h) };
  }
  const props = data.properti || [];
  let p = null;
  const m = String(target).match(/^properti:(\d+)$/);
  if (m) p = props[+m[1]];
  if (!p) p = props.find((q) => q.jenis === target);
  if (!p) return null;
  const x0 = p.x ?? 0;
  let x = x0;
  if (p.ke_x != null) {
    const mulai = p.mulai ?? 0;
    x = x0 + (p.ke_x - x0) * halus(klem((frame / Math.max(1, durasi) - mulai) / Math.max(0.05, 1 - mulai), 0, 1));
  }
  const s = p.skala || 1;
  const u = (UKURAN[p.jenis] || (adaAset(p.jenis) && ASET[p.jenis].meta.ukuran) || (adaModel(p.jenis) && MODEL[p.jenis].tinggi) || 0.8) * s;
  const l = (PANJANG[p.jenis] || (adaAset(p.jenis) && ASET[p.jenis].meta.ukuran) || u) * s;
  const f = FOKUS[p.jenis] || (p.teks ? [p.teks_y ?? 1.6, 2.2] : null);
  if (f) return { x, y: (p.y ?? 0) + f[0] * s, z: p.z ?? 0, h: f[1] * s, l: f[1] * s };
  return { x, y: (p.y ?? 0) + u * 0.4, z: p.z ?? 0, h: Math.max(0.8, u), l };
}

/**
 * Hitung kamera sorot. base = { pos:{x,y,z}, look:{x,y,z} } kamera biasa.
 * Hasil: { pos, look, w (0..1 kekuatan sorot), T (target) } atau null kalau tidak ada sorot.
 */
export function hitungSorot(data, karakter, frame, durasi, base, faktor = 1) {
  const s = data.sorot;
  if (!s || s.target == null) return null;
  const T0 = posisiTarget(data, karakter, s.target, frame, durasi);
  if (!T0) return null;
  const gerak = s.gerak || 'ikuti';
  const a = klem(s.dari ?? 0, 0, 1), b = klem(s.sampai ?? 1, a, 1);
  const pr = frame / Math.max(1, durasi);
  const fa = a * durasi;

  // target sedikit tertinggal untuk 'ikuti' supaya kamera terasa dipegang operator
  let T = T0;
  if (gerak === 'ikuti') {
    const t1 = posisiTarget(data, karakter, s.target, Math.max(0, frame - 4), durasi);
    const t2 = posisiTarget(data, karakter, s.target, Math.max(0, frame - 8), durasi);
    T = { ...T0, x: (T0.x * 2 + t1.x + t2.x) / 4, z: (T0.z * 2 + t1.z + t2.z) / 4 };
  }
  const zoom = s.zoom || (gerak === 'kejut' || gerak === 'dorong' ? 'dekat' : 'sedang');
  const zf = { dekat: 0.6, sedang: 1, jauh: 1.7 }[zoom] || 1;
  // jarak supaya tinggi benda muat, dan untuk benda panjang (kendaraan) lebarnya muat di layar vertikal 9:16
  const jarak = Math.max({ dekat: 1.75, sedang: 3, jauh: 5.5 }[zoom] * Math.max(0.6, T.h / 1.6), T.l ? T.l * 1.9 * zf : 0) * faktor;
  let C = { x: T.x, y: T.y + jarak * 0.16, z: T.z + jarak };
  let w = 0, guncang = 0;

  switch (gerak) {
    case 'dorong': w = halus(klem((pr - a) / Math.max(0.05, b - a), 0, 1)); break;
    case 'pindah': w = halus(klem((pr - a) / 0.2, 0, 1)); C = { x: lerp(base.pos.x, T.x, 0.85), y: lerp(base.pos.y, C.y, 0.6), z: lerp(base.pos.z, C.z, 0.55) }; break;
    case 'kibas': w = halus(klem((frame - fa) / 6, 0, 1)); C = { x: lerp(base.pos.x, T.x, 0.9), y: lerp(base.pos.y, C.y, 0.5), z: lerp(base.pos.z, C.z, 0.5) }; break;
    case 'kejut': {
      const f = frame - fa;
      w = f < 0 ? 0 : 1 - Math.pow(1 - klem(f / 5, 0, 1), 3);
      if (f > 4) guncang = Math.exp(-(f - 4) / 7) * 0.06;
      break;
    }
    case 'putar': {
      w = halus(klem((pr - a) / 0.12, 0, 1));
      const sudut = lerp(-0.7, 0.7, halus(klem((pr - a) / Math.max(0.05, b - a), 0, 1)));
      C = { x: T.x + Math.sin(sudut) * jarak * 1.3, y: T.y + jarak * 0.3, z: T.z + Math.cos(sudut) * jarak * 1.3 };
      break;
    }
    default: // ikuti
      w = halus(klem((pr - a) / 0.1, 0, 1));
      break;
  }
  if (pr > b && gerak !== 'dorong' && gerak !== 'kejut') w *= halus(klem(1 - (pr - b) / 0.12, 0, 1)); // kembali ke gambar lebar
  const pos = {
    x: lerp(base.pos.x, C.x, w) + Math.sin(frame * 2.3) * guncang,
    y: lerp(base.pos.y, C.y, w) + Math.cos(frame * 1.9) * guncang,
    z: lerp(base.pos.z, C.z, w),
  };
  const look = { x: lerp(base.look.x, T.x, w), y: lerp(base.look.y, T.y, w), z: lerp(base.look.z, T.z, w) };
  return { pos, look, w: s.redup === false ? 0 : w, T };
}
