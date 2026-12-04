/*
 * Gerak tokoh identitas (deterministik dari waktu, aman untuk render per frame).
 * Diturunkan dari loop animasi di halaman interaktif Raka & Pijar, tanpa state/lerp antar-frame.
 */

const klem = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const halus = (p) => p * p * (3 - 2 * p);

// Mood/ekspresi (dari MOODS asli + sedih & marah)
const MOOD = {
  biasa: { browY: 0.25, browL: 0.12, browR: -0.12, eye: 1, pupil: 1, mouthRot: 0, smileW: 1, tail: { speed: 2.2, amp: 0.22, lift: 0.24, curl: -0.32, puff: 1 } },
  senang: { browY: 0.32, browL: -0.15, browR: 0.15, eye: 1.05, pupil: 1.05, mouthRot: 0, smileW: 1.3, tail: { speed: 11, amp: 0.3, lift: 0.28, curl: -0.2, puff: 1 } },
  iseng: { browY: 0.25, browL: -0.25, browR: -0.05, browLy: 0.06, eye: 0.7, pupil: 1, mouthRot: 0.28, smileW: 1.05, tail: { speed: 1.4, amp: 0.15, lift: 0.2, curl: -0.45, puff: 1 } },
  kaget: { browY: 0.36, browL: 0.1, browR: -0.1, eye: 1.18, pupil: 0.65, mouthRot: 0, smileW: 0.8, open: 0.55, tail: { speed: 38, amp: 0.035, lift: 0.36, curl: -0.03, puff: 1.2 } },
  sedih: { browY: 0.22, browL: 0.38, browR: -0.38, eye: 0.82, pupil: 1.1, mouthRot: 0, smileW: 0.8, cemberut: true, tail: { speed: 1, amp: 0.06, lift: -0.3, curl: -0.1, puff: 0.9 } },
  marah: { browY: 0.2, browL: -0.42, browR: 0.42, eye: 0.85, pupil: 0.8, mouthRot: 0, smileW: 0.7, cemberut: true, tail: { speed: 16, amp: 0.12, lift: 0.4, curl: -0.05, puff: 1.25 } },
};
const MOOD_AKSI = { kaget: 'kaget', sedih: 'sedih', tertawa: 'senang', menari: 'senang', melambai: 'senang', berpikir: 'iseng' };
// aksi sekali jalan: durasi detik dari awal adegan
const SEKALI = { lompat: 1.0, kaget: 0.9 };

// ---------- lip sync dari teks voice over ----------
function viseme(ch) {
  ch = (ch || ' ').toLowerCase();
  if ('a'.includes(ch)) return [1, 1.1];
  if ('o'.includes(ch)) return [0.85, 0.7];
  if ('u'.includes(ch)) return [0.55, 0.6];
  if ('ei'.includes(ch)) return [0.6, 1.3];
  if ('mbp'.includes(ch)) return [0.02, 0.95];
  if ('fvw'.includes(ch)) return [0.2, 0.9];
  if (/[a-z]/.test(ch)) return [0.3, 1];
  return [0, 1];
}
function bukaPada(kata, t) {
  for (let i = 0; i < kata.length; i++) {
    const [a, b, w] = kata[i];
    if (t < a) return [0, 1];
    if (t < b) {
      const huruf = String(w).replace(/[^a-zA-Z]/g, '') || ' ';
      const k = Math.min(huruf.length - 1, Math.floor(((t - a) / Math.max(0.01, b - a)) * huruf.length));
      return viseme(huruf[k]);
    }
  }
  return [0, 1];
}
/** Bukaan mulut [buka 0..1, lebar] pada detik t. kata = [[mulai, selesai, teks], ...] dari voice over. */
export function mulutVO(kata, t) {
  if (!kata || !kata.length) return [0.35 + 0.35 * Math.abs(Math.sin(t * 11) * Math.sin(t * 4.3)), 1]; // tanpa VO: gerak umum
  // rata-rata 3 titik supaya tidak berkedip-kedip antar huruf
  const s = [-0.035, 0, 0.035].map((d) => bukaPada(kata, t + d));
  return [(s[0][0] + 2 * s[1][0] + s[2][0]) / 4, (s[0][1] + 2 * s[1][1] + s[2][1]) / 4];
}

function kedip(t, fase) {
  const per = 3.1 + (fase % 1) * 1.6;
  const p = ((t + fase * 1.7) % per) / 0.15;
  return p < 1 ? Math.sin(p * Math.PI) : 0;
}

function aturMulut(r, M, buka, lebar) {
  const m = r.mouth; if (!m) return;
  m.inner.visible = m.tongue.visible = buka > 0.08;
  m.smile.visible = buka <= 0.12;
  m.inner.scale.set(1.25 * lebar, 0.15 + buka * 0.95, 0.35);
  m.tongue.scale.set(1.2 * lebar, 0.3 + buka * 0.4, 0.4); m.tongue.position.y = -0.03 - buka * 0.04;
  m.smile.scale.x = M.smileW;
  m.smile.rotation.z = M.cemberut ? 0 : Math.PI;
  m.smile.position.y = M.cemberut ? -0.05 : 0.03;
  m.g.rotation.z = M.mouthRot;
  if (m.fang) m.fang.position.set(0.055, buka > 0.12 ? 0.12 * (0.15 + buka * 0.95) - 0.03 : -0.08, 0.04);
}

function aturWajah(r, M, t, fase, lihat) {
  const b = kedip(t, fase);
  (r.eyes || []).forEach((e) => { const dasar = e.userData.s0 ?? (e.userData.s0 = e.scale.x); e.scale.y = dasar * M.eye * (1 - b * 0.92); e.scale.x = dasar * (M.eye > 1.1 ? 1.08 : 1); });
  (r.pupils || []).forEach((pg) => { pg.position.x = lihat.x * 0.06; pg.position.y = lihat.y * 0.05; pg.scale.set(M.pupil, M.pupil, 1); });
  (r.brows || []).forEach((br, i) => {
    if (br.userData.y0 == null) br.userData.y0 = br.position.y;
    const dasarZ = br.userData.dasarZ ?? 0;
    br.position.y = br.userData.y0 + (M.browY - 0.25) + (i === 0 ? (M.browLy || 0) : 0);
    br.rotation.z = dasarZ + (i === 0 ? M.browL : M.browR) - (r.jenis === 'raka' ? 0 : (i === 0 ? 0.12 : -0.12));
  });
}

/**
 * Pasang pose untuk satu frame.
 * o = { t (detik dalam adegan), aksi, ekspresi, bergerak, lari, mulut: [buka, lebar] | null, fase }
 */
export function gerakkan(r, o) {
  if (r.jenis === 'pijar') return gerakPijar(r, o);
  const t = o.t, fase = o.fase || 0;
  const aksi = o.aksi || 'diam';
  const M = MOOD[o.ekspresi] || MOOD[MOOD_AKSI[aksi]] || MOOD.biasa;
  const bicara = !!o.mulut;
  let [buka, lebar] = o.mulut || [M.open || 0, 1];
  if (!bicara && aksi === 'tertawa') { buka = 0.45 + 0.35 * Math.abs(Math.sin(t * 9)); lebar = 1.15; }
  if (!bicara && M.open) buka = M.open;

  const napas = Math.sin((t + fase) * 2.2) * 0.015;
  let y = 0, sy = 1, sx = 1, rotY = 0, bodyRz = 0, condong = 0;
  let headRx = -buka * 0.06, headRz = Math.sin((t + fase) * 1.3) * 0.03, headRy = 0;
  const rest = r.restArm || 0.18;
  let aL = -rest + Math.sin(t * 2.2) * 0.03, aR = rest - Math.sin(t * 2.2) * 0.03, aLx = 0, aRx = 0;
  let kakiL = 0, kakiR = 0, lift = 0, tailBoost = 0;
  const lihat = { x: 0, y: 0 };

  if (bicara) { headRz += Math.sin(t * 4.5) * 0.05; aR = 0.5 + Math.sin(t * 3) * 0.15; aRx = -0.6 - buka * 0.3; }

  // jalan / lari
  if (o.bergerak) {
    const w = o.lari ? 14 : 8.5, amp = (o.lari ? 0.7 : 0.45) * (r.langkahKecil ? 0.5 : 1);
    const s = Math.sin(t * w);
    kakiL = s * amp; kakiR = -s * amp;
    aL = -rest - s * (o.lari ? 0.9 : 0.5) * 0.5; aR = rest - s * (o.lari ? 0.9 : 0.5) * 0.5;
    aLx = s * (o.lari ? 0.9 : 0.5); aRx = -s * (o.lari ? 0.9 : 0.5);
    y += Math.abs(Math.cos(t * w)) * (o.lari ? 0.12 : 0.06);
    condong = o.lari ? 0.18 : 0.05;
    tailBoost = o.lari ? 0.6 : 0.2;
  }

  const sekali = SEKALI[aksi];
  const p = sekali ? klem(t / sekali, 0, 1) : 0;
  const env = Math.min(1, t * 4);
  switch (aksi) {
    case 'melambai': aR = lerp(aR, 2.6 + Math.sin(t * 13) * 0.4, env); aRx = 0; headRz += 0.12 * env; bodyRz = -0.05 * env; break;
    case 'lompat': {
      const air = p > 0.18 && p < 0.82 ? Math.sin(((p - 0.18) / 0.64) * Math.PI) : 0;
      const sq = p < 0.18 ? Math.sin((p / 0.18) * Math.PI) * 0.2 : p >= 0.82 && p < 1 ? Math.sin(((p - 0.82) / 0.18) * Math.PI) * 0.16 : 0;
      lift = air * 1.1; y += lift; sy = 1 - sq + air * 0.05; sx = 1 + sq * 0.5;
      aL = lerp(aL, -2.6, air); aR = lerp(aR, 2.6, air); kakiL = kakiR = -air * 0.4; break;
    }
    case 'kaget': {
      const k = Math.sin(Math.min(1, p * 2.2) * Math.PI) * (p < 0.45 ? 1 : 0);
      y += k * 0.35; aL = lerp(aL, -1.3, 1 - p * 0.5); aR = lerp(aR, 1.3, 1 - p * 0.5); headRx -= 0.15; tailBoost = 0.3; break;
    }
    case 'sedih': headRx += 0.28; aL = -0.08; aR = 0.08; condong = -0.04; break;
    case 'menunjuk': aRx = -1.45; aR = 0.25 + Math.sin(t * 2) * 0.03; headRy = 0.15; break;
    case 'berpikir': aRx = -2.25; aR = 0.55; headRz += 0.12; headRx -= 0.08; lihat.x = 0.5; lihat.y = 0.6; break;
    case 'tertawa': headRx -= 0.22 + Math.abs(Math.sin(t * 9)) * 0.06; y += Math.abs(Math.sin(t * 9)) * 0.05; aL = -0.5; aR = 0.5; break;
    case 'menari': {
      const s = Math.sin(t * 8);
      bodyRz = s * 0.1; y += Math.abs(s) * 0.15; rotY += Math.sin(t * 4) * 0.4; headRz += -s * 0.12;
      aL = -1.6 - s; aR = 1.6 - s; kakiL = Math.max(0, s) * 0.4; kakiR = Math.max(0, -s) * 0.4; break;
    }
    case 'bawa': aLx = aRx = -1.15; aL = -0.25; aR = 0.25; break;
    case 'duduk': sy = 0.82; y -= 0.2; kakiL = kakiR = -1.2; break;
    default: break;
  }

  // terapkan
  r.root.position.y = y;
  r.root.rotation.y = rotY;
  r.root.rotation.z = bodyRz;
  r.root.rotation.x = condong;
  if (r.body) { r.body.scale.set(sx, sy + napas, sx); }
  if (r.headPivot) {
    if (r.headPivot.userData.y0 == null) r.headPivot.userData.y0 = r.headPivot.position.y;
    const y0 = r.headPivot.userData.y0;
    // Raka: rig berpusat di leher (y0 negatif); NPC: berpusat di telapak
    r.headPivot.position.y = r.jenis === 'raka' ? y0 - (1 - sy) * 2.3 + napas * 2 : y0 * (sy + napas);
    r.headPivot.rotation.set(headRx, headRy, headRz);
  }
  if (r.jenis === 'raka' && r.body) r.body.position.y = -(1 - sy) * 2.3;
  if (r.arms && r.arms.length) {
    r.arms[0].rotation.set(aLx, 0, aL);
    r.arms[1].rotation.set(aRx, 0, aR);
  }
  if (r.legs && r.legs.length) { r.legs[0].rotation.x = kakiL; r.legs[1].rotation.x = kakiR; }

  // ekor naga Raka
  if (r.tail && r.jenis === 'raka') {
    const TB = M.tail, sp = TB.speed + tailBoost * 12 + (aksi === 'menari' ? 6 : 0);
    const amp = TB.amp + tailBoost * 0.3 + buka * 0.12 + lift * 0.1;
    r.tail.forEach((g, i) => {
      g.rotation.y = TB.curl + Math.sin(t * sp - i * 0.65) * amp;
      g.rotation.x = TB.lift - lift * 0.08;
      g.scale.set(TB.puff, TB.puff, 1);
    });
  }
  // rambut berayun (gerak lanjutan sederhana)
  (r.locks || []).forEach((L) => {
    L.sw.rotation.x = (Math.sin(t * 1.7 + L.ph) * 0.04 + (o.bergerak ? Math.sin(t * (o.lari ? 14 : 8.5) * 2 + L.ph) * 0.06 : 0) - headRx * 0.4 + lift * 0.15) * L.flex;
    L.sw.rotation.z = (Math.cos(t * 1.3 + L.ph) * 0.03 - headRz * 0.5 - bodyRz * 0.5) * L.flex;
  });
  // kucing
  if (r.kucing) {
    r.tail.forEach((g, i) => { g.rotation.x = 0.28 + lift * 0.1; g.rotation.y = Math.sin((t + fase) * (o.bergerak ? 5 : 2) - i * 0.6) * 0.22; });
    r.catEars.forEach((e, i) => { e.rotation.x = Math.sin((t + fase) * 0.8 + i * 2) > 0.95 ? -0.4 : 0; });
    if (o.bergerak) r.kakiKucing.forEach((k, i) => { k.position.y = Math.max(0, Math.sin(t * 9 + i * Math.PI)) * 0.12; });
  }
  if (r.kumis) r.kumis.forEach((k, i) => { k.rotation.z = (i ? 0.35 : -0.35) + (bicara ? Math.sin(t * 9) * 0.06 * (i ? 1 : -1) : 0); });

  aturWajah(r, M, t, fase, lihat);
  aturMulut(r, M, buka, lebar);
}

function gerakPijar(r, o) {
  const t = o.t + (o.fase || 0);
  const M = MOOD[o.ekspresi] || MOOD[MOOD_AKSI[o.aksi]] || MOOD.biasa;
  const bicara = !!o.mulut;
  const buka = bicara ? o.mulut[0] : 0;
  r.rig.position.y = Math.sin(t * 2) * 0.25 + (bicara ? 0.2 : 0) + (o.aksi === 'lompat' ? Math.sin(klem(o.t, 0, 1) * Math.PI) * 1.2 : 0);
  r.rig.position.x = Math.sin(t * 0.7) * 0.3;
  r.rig.rotation.z = Math.sin(t * 1.4) * 0.08 + (o.aksi === 'menari' ? Math.sin(t * 8) * 0.25 : 0);
  r.rig.rotation.y = o.aksi === 'menari' ? t * 3 : Math.sin(t * 0.6) * 0.15;
  r.ears[0].rotation.z = 0.15 + Math.sin(t * 3) * 0.12;
  r.ears[1].rotation.z = -0.9 + Math.sin(t * 3 + 1) * 0.1; // telinga kanan terlipat
  r.sprout.rotation.z = Math.sin(t * 2.3) * 0.2;
  const kepak = o.aksi === 'melambai' ? 2.4 + Math.sin(t * 13) * 0.4 : 0.35 + Math.sin(t * (bicara ? 9 : 4)) * 0.25;
  r.arms[0].rotation.z = -0.35 - Math.sin(t * 4) * 0.25;
  r.arms[1].rotation.z = kepak;
  r.scarfTail.rotation.z = Math.sin(t * 2.6) * 0.18;
  r.rings.forEach((g, i) => { const s = 1 + Math.sin(t * 3 + i * 1.5) * 0.08; g.scale.set(s, s, 1); g.material.opacity = 0.6 + Math.sin(t * 3 + i) * 0.25; });
  r.halo.material.opacity = 0.6 + Math.sin(t * 4) * 0.2 + buka * 0.3;
  const b = kedip(o.t, o.fase || 0.3);
  r.eyes.forEach((e) => { e.scale.y = M.eye * (1 - b * 0.92); });
  r.pupils.forEach((pg) => pg.scale.set(M.pupil, M.pupil, 1));
  r.smile.visible = buka < 0.3;
  r.mulutO.visible = buka >= 0.3;
  r.mulutO.scale.set(0.8 + buka * 0.5, 0.6 + buka * 0.9, 1);
}
