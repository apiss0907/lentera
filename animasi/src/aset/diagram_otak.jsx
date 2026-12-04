import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Diagram otak kartun bergaya relief ±1 m di atas alas pajang bundar (tinggi total ±1,65 m).
 *
 * Acuan benda nyata:
 *  - model anatomi otak untuk kelas/museum (skala ±7x): dua belahan otak besar dengan celah memanjang di tengah,
 *    lobus temporal menggembung di bawah samping, otak kecil berlipat halus (folia) di belakang-bawah,
 *    batang otak (pons + medula) yang menyambung ke sumsum tulang belakang
 *  - dibuat gaya kartun relief: lipatan (gyri) berupa alur timbul membulat dengan 4-5 nada biru, alur (sulci) lebih gelap,
 *    kilau putih kartun di puncak belahan
 *  - jalur saraf menyala: saraf kranial & akar saraf tulang belakang mengalir ke bawah, dibungkus selubung mielin
 *    bersegmen (celah nodus Ranvier ikut menyala), bercabang di permukaan alas dan berakhir di tonjolan sinaps
 *  - alas pajang: alas bundar dua tingkat (bevel), lis LED di alur, baut, kaki karet, skala derajat,
 *    tiang penyangga krom dengan mangkuk di bawah otak kecil, kabel daya + steker, sakelar, stiker seri (merek fiktif "NEURA")
 *  - label: pin penanda di lobus depan dengan tali ke kartu label kecil (teks dari props.teks / props.label),
 *    papan status di depan alas (RILEKS / AKTIF / ALARM!) + 3 LED status
 *
 * Arah: lobus depan (frontal) & papan status menghadap +X. Alas di y = 0.
 * Props: warna (warna otak, bawaan #4C8DF0), teks/label (isi kartu label), mode/status/denyut:
 *        'rileks'|'redup'|'tenang' → cahaya meredup & lambat, 'alarm'|'terang'|'panik' → menyala terang & cepat,
 *        lainnya → normal. intensitas (0..1) bisa menimpa kecerahan.
 * Gerak: denyut cahaya mengalir dari otak ke bawah, inti saraf bernapas, percik sinyal di permukaan otak,
 *        gelombang cincin di alas & di sekitar otak, LED berkedip, kartu label berayun pelan.
 */
export const meta = {
  nama: 'diagram_otak',
  jenis: 'properti',
  keterangan: 'diagram otak kartun relief biru ±1 m dengan lipatan timbul, jalur saraf menyala mengalir ke alas bundar, kartu label teks, denyut cahaya redup (rileks) / terang (alarm)',
  ukuran: 1.65,
};

/* ================= BANTUAN ================= */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const kurva = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])));
const ATAS = V(0, 1, 0);
const nada = (hex, dl, ds = 0) => '#' + new THREE.Color(hex).offsetHSL(0, ds, dl).getHexString();
const campur = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).getHexString();
const klem = (v, a, b) => Math.min(b, Math.max(a, v));

const TIPIS = { garisTipis: 0 };
const TETAP = { tetapMaterial: true, garisTipis: 0 };

const M = ({ c, r = 0.6, m = 0, e, ei = 0.4, op, ds }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} side={ds ? THREE.DoubleSide : THREE.FrontSide} />
);
/* material cahaya: tetap terang di semua gaya gambar */
const G = ({ c, op, sisi }) => (
  <meshBasicMaterial color={c} toneMapped={false} transparent={op != null} opacity={op ?? 1} depthWrite={op == null}
    side={sisi || THREE.FrontSide} />
);

const orientasi = (a, b) => {
  const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length() || 0.001;
  const q = new THREE.Quaternion().setFromUnitVectors(ATAS, d.clone().normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return { pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], rot: [e.x, e.y, e.z], len };
};
const Batang = ({ a, b, r = 0.01, r2, c, m = 0, rough = 0.5, seg = 12, ud, glow }) => {
  const o = orientasi(a, b);
  return (
    <mesh position={o.pos} rotation={o.rot} userData={ud}>
      <cylinderGeometry args={[r2 ?? r, r, o.len, seg]} />
      {glow ? <G c={c} /> : <M c={c} m={m} r={rough} />}
    </mesh>
  );
};
const Bola = ({ p, r, s, c, seg = 16, rough = 0.6, ud, glow, op, e, ei }) => (
  <mesh position={p} scale={s} userData={ud}>
    <sphereGeometry args={[r, seg, Math.max(6, Math.round(seg * 0.7))]} />
    {glow ? <G c={c} op={op} /> : <M c={c} r={rough} e={e} ei={ei} />}
  </mesh>
);
const Pipa = ({ k, r, c, seg = 48, rs = 8, ud, glow, op, rough = 0.55 }) => (
  <mesh userData={ud}>
    <tubeGeometry args={[k, seg, r, rs, false]} />
    {glow ? <G c={c} op={op} /> : <M c={c} r={rough} />}
  </mesh>
);
/* persegi membulat untuk extrude */
const bentukBulat = (w, h, r) => {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
};

/* ================= HURUF 5x7 ================= */
const HURUF = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
};
const susunTeks = (t, d) => {
  const kar = String(t ?? '').toUpperCase().split('');
  const total = kar.length * 6 * d - d;
  const x0 = -total / 2;
  const hasil = [];
  kar.forEach((ch, ci) => {
    const g = HURUF[ch];
    if (!g) return;
    const xc = x0 + ci * 6 * d;
    g.forEach((baris, r) => {
      const y = (3 - r) * d;
      let k = 0;
      while (k < 5) {
        if (baris[k] === '1') {
          let j = k; while (j < 5 && baris[j] === '1') j++;
          hasil.push({ x: xc + ((k + j) / 2) * d, y, w: (j - k) * d, k: `${ci}-${r}-${k}` });
          k = j;
        } else k++;
      }
    });
  });
  return hasil;
};
/* teks timbul datar di bidang XY lokal menghadap +Z */
const Teks = ({ t, d, c, tebal = 0.0015, tetap }) => {
  const isi = useMemo(() => susunTeks(t, d), [t, d]);
  return (
    <group>
      {isi.map((h) => (
        <mesh key={h.k} position={[h.x, h.y, tebal / 2]} userData={tetap ? TETAP : TIPIS}>
          <boxGeometry args={[h.w - d * 0.1, d * 0.9, tebal]} />
          {tetap ? <G c={c} /> : <M c={c} r={0.5} />}
        </mesh>
      ))}
    </group>
  );
};
const ukuranHuruf = (t, lebar, maks) => Math.min(maks, lebar / Math.max(1, String(t || '').length * 6));

/* ================= DIMENSI (meter) ================= */
const OY = 1.08;                   // pusat otak besar
const HA = 0.5, HB = 0.34, HC = 0.25, HZ = 0.165;    // belahan: jari-jari x, y, z & geser z
const TL = { x: 0.06, y: 0.84, z: 0.26, a: 0.28, b: 0.13, c: 0.15 };   // lobus temporal
const CB = { x: -0.33, y: 0.83, a: 0.19, b: 0.12, c: 0.3 };            // otak kecil
const ATAS_ALAS = 0.12;            // permukaan atas alas
const YS = ATAS_ALAS + 0.007;      // tinggi jalur saraf di atas alas

/* titik di permukaan belahan (s = +1 kanan/+Z, -1 kiri/-Z) */
const hemi = (s, th, ph, k = 1) => [
  HA * k * Math.sin(th) * Math.cos(ph),
  OY + HB * k * Math.cos(th),
  s * (HZ + HC * k * Math.sin(th) * Math.sin(ph)),
];
/* rotasi supaya sumbu +Y lokal = normal permukaan elipsoid */
const rotNormal = (p, cx, cy, cz, a, b, c) => {
  const n = V((p[0] - cx) / (a * a), (p[1] - cy) / (b * b), (p[2] - cz) / (c * c)).normalize();
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(ATAS, n));
  return [e.x, e.y, e.z];
};

/* ================= DATA GEOMETRI (deterministik, dibuat sekali) ================= */
/* lipatan otak besar: jalan acak berbenih di permukaan belahan */
const buatGyri = (s, n, seed) => {
  const out = [];
  for (let g = 0; g < n; g++) {
    const s0 = seed + g * 31;
    // awal tersebar rata di kisi 8 x 14 (+ geser acak) supaya tidak ada bidang polos
    const gi = g % 8, gj = Math.floor(g / 8) % 14;
    let th = 0.14 + (gi + acak(s0)) * (1.95 / 8);
    let ph = -0.6 + (gj + acak(s0 + 1)) * ((Math.PI + 1.2) / 14);
    let h = acak(s0 + 2) * Math.PI * 2;
    const langkah = 8 + Math.floor(acak(s0 + 3) * 7);
    const pts = [];
    for (let st = 0; st < langkah; st++) {
      pts.push(hemi(s, th, ph, 1.004));
      h += (acak(s0 + 10 + st) - 0.5) * 1.7;
      th = klem(th + Math.cos(h) * 0.15, 0.1, 2.2);
      ph = klem(ph + (Math.sin(h) * 0.15) / Math.max(0.35, Math.sin(th)), -0.7, Math.PI + 0.7);
    }
    out.push({ k: kurva(pts), a: pts[0], b: pts[pts.length - 1], i: s0, r: 0.019 + acak(s0 + 4) * 0.011, x0: pts[0][0] });
  }
  return out;
};
const GYRI = [...buatGyri(1, 120, 11), ...buatGyri(-1, 120, 5003)];

/* lipatan lobus temporal: punggung memanjang depan-belakang di sisi luar */
const GYRI_TEMPORAL = [1, -1].flatMap((s) => [1.25, 1.55, 1.85, 2.15].map((th, j) => {
  const pts = Array.from({ length: 11 }).map((_, q) => {
    const ph = 0.25 + q * 0.25;
    const t2 = th + Math.sin(q * 1.3 + j * 2 + (s > 0 ? 0 : 1)) * 0.09;
    return [TL.x + TL.a * 1.004 * Math.sin(t2) * Math.cos(ph), TL.y + TL.b * 1.004 * Math.cos(t2), s * (TL.z + TL.c * 1.004 * Math.sin(t2) * Math.sin(ph))];
  });
  return { k: kurva(pts), a: pts[0], b: pts[pts.length - 1], i: 900 + j + (s > 0 ? 0 : 10), r: 0.017 + (j % 2) * 0.004 };
}));

/* folia otak kecil: busur mendatar rapat */
const FOLIA = Array.from({ length: 12 }).map((_, j) => {
  const th = 0.55 + j * 0.17;
  const pts = Array.from({ length: 20 }).map((__, q) => {
    const ph = 0.95 + q * (4.4 / 19);
    const st = Math.sin(th);
    return [CB.x + CB.a * 1.01 * st * Math.cos(ph), CB.y + CB.b * 1.01 * Math.cos(th), CB.c * 1.01 * st * Math.sin(ph)];
  });
  return { k: kurva(pts), i: j };
});

/* celah memanjang (fisura longitudinal) di antara belahan */
const FISURA = kurva(Array.from({ length: 13 }).map((_, i) => {
  const x = -0.46 + i * (0.92 / 12);
  const y = OY + HB * Math.sqrt(Math.max(0, 1 - (x / HA) ** 2 - (HZ / HC) ** 2)) + 0.004;
  return [x, y, 0];
}));
/* fisura lateral (Sylvian) & sulkus sentral, kiri-kanan */
const SYLVIAN = [1, -1].map((s) => kurva([[1.95, 0.35], [1.85, 0.7], [1.78, 1.05], [1.72, 1.4], [1.6, 1.75], [1.45, 2.0]].map(([th, ph]) => hemi(s, th, ph, 1.012))));
const SENTRAL = [1, -1].map((s) => kurva([[0.2, 1.55], [0.45, 1.45], [0.7, 1.58], [0.95, 1.5], [1.2, 1.62], [1.42, 1.55]].map(([th, ph]) => hemi(s, th, ph, 1.012))));

/* sumsum tulang belakang: dari batang otak turun ke simpul di alas */
const SUMSUM = kurva([[-0.12, 0.66, 0], [-0.13, 0.5, 0], [-0.115, 0.36, 0], [-0.085, 0.22, 0], [-0.065, 0.15, 0], [-0.06, ATAS_ALAS + 0.01, 0]]);
const HUB = [-0.06, ATAS_ALAS, 0];

/* saraf kranial turun dari bawah otak ke alas */
const titikAlas = (a, r, y = YS) => [r * Math.cos(a), y, r * Math.sin(a)];
const DEG = Math.PI / 180;
const KRANIAL_DEF = [
  { p: [0.27, 0.83, 0.12], a: 40 * DEG },
  { p: [0.27, 0.83, -0.12], a: -40 * DEG },
  { p: [0.05, 0.73, 0.27], a: 88 * DEG },
  { p: [0.05, 0.73, -0.27], a: -88 * DEG },
  { p: [-0.36, 0.75, 0.19], a: 140 * DEG },
  { p: [-0.36, 0.75, -0.19], a: -140 * DEG },
];
const KRANIAL = KRANIAL_DEF.map((d, i) => {
  const e = titikAlas(d.a, 0.3);
  const m1 = [d.p[0] * 1.02, d.p[1] - 0.14, d.p[2] * 1.05];
  const m2 = [(d.p[0] + e[0]) / 2 * 1.1, 0.36, (d.p[2] + e[2]) / 2 * 1.15];
  const m3 = [e[0] * 0.92, 0.17, e[2] * 0.92];
  return { k: kurva([d.p, m1, m2, m3, e]), a: d.a, e, i };
});
/* akar saraf tulang belakang (kiri-kanan di 4 ruas) */
const AKAR = [0.22, 0.4, 0.58, 0.76].flatMap((t, j) => [1, -1].map((s) => {
  const p = SUMSUM.getPointAt(t);
  const a = s * (112 + j * 18) * DEG;
  const e = titikAlas(a, 0.19 - j * 0.015);
  const m1 = [p.x + 0.015, p.y - 0.03, s * 0.07];
  const m2 = [(p.x + e[0]) / 2, (p.y + YS) / 2 - 0.02, s * Math.max(0.11, Math.abs(e[2]) * 0.9)];
  return { k: kurva([[p.x, p.y, p.z], m1, m2, e]), a, e, i: 20 + j * 2 + (s > 0 ? 0 : 1), t };
}));

/* cabang di permukaan alas: tiap ujung saraf bercabang 2-3 & berakhir di tonjolan sinaps */
const CABANG = [...KRANIAL, ...AKAR].flatMap((n, ni) => {
  const sg = Math.sign(n.a) || 1;
  const r0 = Math.hypot(n.e[0], n.e[2]);
  const daftar = ni < KRANIAL.length
    ? [{ da: 0.16, r: 0.425 }, { da: 0.03, r: 0.44 }, { da: -0.1, r: 0.4 }]
    : [{ da: 0.12, r: r0 + 0.1 }, { da: -0.05, r: r0 + 0.08 }];
  return daftar.map((b, bi) => {
    const a1 = n.a + sg * b.da;
    const mid = titikAlas((n.a + a1) / 2 + sg * 0.03 * (bi - 1), (r0 + b.r) / 2);
    const ujung = titikAlas(a1, b.r);
    return { k: kurva([n.e, mid, ujung]), ujung, i: 100 + ni * 5 + bi };
  });
});

/* selubung mielin bersegmen di saraf kranial (celah = nodus Ranvier) */
const MIELIN = KRANIAL.flatMap((n) => {
  const L = n.k.getLength();
  const jml = Math.floor(L / 0.068);
  const out = [];
  for (let j = 1; j < jml - 1; j++) {
    const t = (j + 0.5) / jml;
    const p = n.k.getPointAt(t);
    const tg = n.k.getTangentAt(t).normalize();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(ATAS, tg));
    out.push({ p: p.toArray(), rot: [e.x, e.y, e.z], len: (L / jml) * 0.48, i: n.i * 50 + j });
  }
  return out;
});

/* titik percik sinyal di permukaan otak */
const PERCIK = Array.from({ length: 34 }).map((_, k) => {
  const s = k % 2 ? 1 : -1;
  const th = 0.25 + acak(k + 600) * 1.6, ph = 0.1 + acak(k + 700) * 2.9;
  return { p: hemi(s, th, ph, 1.045), i: k };
});

/* pin penanda & kartu label */
const PIN = hemi(1, 0.62, 0.55, 1.0);
const PIN_N = rotNormal(PIN, 0, OY, HZ, HA, HB, HC);
const PIN_UJUNG = hemi(1, 0.62, 0.55, 1.05);
const TAG = [0.3, 1.62, 0.42];

/* ================= MODE CAHAYA ================= */
const modeDari = (p) => {
  const s = String(p.mode ?? p.status ?? p.denyut ?? p.keadaan ?? p.cahaya ?? '').toLowerCase();
  if (/alarm|terang|panik|tegang|bahaya|stres|takut|marah|siaga|nyala/.test(s)) return 'alarm';
  if (/rileks|relaks|redup|tenang|santai|lemas|tidur|lega|kalem/.test(s)) return 'rileks';
  return 'normal';
};
const MODE = {
  rileks: { k: 0.22, per: 120, kata: 'RILEKS', led: 0 },
  normal: { k: 0.6, per: 60, kata: 'AKTIF', led: 1 },
  alarm: { k: 1, per: 22, kata: 'ALARM!', led: 2 },
};
const REDUP = '#1d3570', SEDANG = '#3f9bff', PANAS = '#eefaff';
const cahaya = (t) => (t < 0.5 ? campur(REDUP, SEDANG, t * 2) : campur(SEDANG, PANAS, (t - 0.5) * 2));

/* ================= OTAK ================= */
const Otak = ({ base, frame, k, per, alarm }) => {
  const sulkus = nada(base, -0.15, -0.06);
  const TONE = [base, nada(base, 0.05), nada(base, -0.04), nada(base, 0.09, -0.08), nada(base, 0.02, 0.05)];
  const kecil = nada(base, -0.1, -0.03);
  const kilau = nada(base, 0.28, -0.1);
  const batang = nada(base, -0.07, -0.08);
  return (
    <group>
      {/* ---- bentuk utama: dua belahan otak besar (warna alur gelap) ---- */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[0, OY, s * HZ]} scale={[HA, HB, HC]}>
          <sphereGeometry args={[1, 48, 32]} /><M c={sulkus} r={0.75} />
        </mesh>
      ))}
      {/* lobus temporal */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[TL.x, TL.y, s * TL.z]} scale={[TL.a, TL.b, TL.c]}>
          <sphereGeometry args={[1, 36, 24]} /><M c={nada(sulkus, 0.02)} r={0.75} />
        </mesh>
      ))}
      {/* ---- lipatan timbul (gyri) + ujung membulat ---- */}
      {GYRI.map((g) => {
        const c = TONE[Math.floor(acak(g.i + 7) * TONE.length)];
        return (
          <group key={g.i}>
            <Pipa k={g.k} r={g.r} c={c} seg={44} rs={8} rough={0.55} />
            <Bola p={g.a} r={g.r} c={c} seg={10} />
            <Bola p={g.b} r={g.r} c={c} seg={10} />
          </group>
        );
      })}
      {GYRI_TEMPORAL.map((g) => {
        const c = TONE[g.i % TONE.length];
        return (
          <group key={g.i}>
            <Pipa k={g.k} r={g.r} c={c} seg={36} rs={8} />
            <Bola p={g.a} r={g.r} c={c} seg={10} />
            <Bola p={g.b} r={g.r} c={c} seg={10} />
          </group>
        );
      })}
      {/* alur utama yang lebih dalam */}
      <Pipa k={FISURA} r={0.016} c={nada(sulkus, -0.08)} seg={40} />
      {SYLVIAN.map((kv, j) => <Pipa key={`sy${j}`} k={kv} r={0.012} c={nada(sulkus, -0.06)} seg={30} rs={6} />)}
      {SENTRAL.map((kv, j) => <Pipa key={`se${j}`} k={kv} r={0.01} c={nada(sulkus, -0.05)} seg={30} rs={6} />)}
      {/* kilau kartun di puncak belahan */}
      {[1, -1].flatMap((s) => [[0.42, 0.75, 0.07, 0.022], [0.62, 1.05, 0.035, 0.012], [0.3, 1.25, 0.025, 0.01]].map(([th, ph, w, h], j) => {
        const p = hemi(s, th, ph, 1.07);
        return (
          <mesh key={`${s}${j}`} position={p} rotation={rotNormal(p, 0, OY, s * HZ, HA, HB, HC)} scale={[w, 0.006, h]} userData={TIPIS}>
            <sphereGeometry args={[1, 16, 8]} /><M c={kilau} r={0.3} e={kilau} ei={0.25} />
          </mesh>
        );
      }))}

      {/* ---- otak kecil (cerebellum) + folia ---- */}
      <mesh position={[CB.x, CB.y, 0]} scale={[CB.a, CB.b, CB.c]}>
        <sphereGeometry args={[1, 40, 28]} /><M c={kecil} r={0.75} />
      </mesh>
      {FOLIA.map((f) => <Pipa key={f.i} k={f.k} r={0.011} c={TONE[(f.i + 2) % TONE.length]} seg={48} rs={6} />)}
      {/* lekuk tengah otak kecil (vermis) */}
      {Array.from({ length: 6 }).map((_, j) => {
        const th = 0.7 + j * 0.3;
        return <Bola key={j} p={[CB.x + CB.a * 1.0 * Math.sin(th) * -1, CB.y + CB.b * Math.cos(th), 0]} r={0.022} s={[1, 0.7, 1.6]} c={nada(kecil, 0.04)} seg={12} />;
      })}

      {/* ---- batang otak: otak tengah, pons, medula ---- */}
      <Batang a={[-0.08, 0.9, 0]} b={[-0.12, 0.64, 0]} r={0.05} r2={0.062} c={batang} seg={24} rough={0.65} />
      <Bola p={[-0.065, 0.76, 0]} r={0.062} s={[1, 1.05, 1.25]} c={nada(batang, 0.04)} seg={24} />
      {[-0.025, 0, 0.025].map((dz, j) => (
        <Batang key={j} a={[-0.02, 0.79, dz * 2.2]} b={[-0.02, 0.73, dz * 2.2]} r={0.006} c={nada(batang, 0.1)} seg={6} ud={TIPIS} />
      ))}
      {/* piramida medula */}
      {[1, -1].map((s) => <Bola key={s} p={[-0.075, 0.67, s * 0.025]} r={0.022} s={[1, 2.2, 1]} c={nada(batang, 0.06)} seg={12} />)}

      {/* ---- percik sinyal di permukaan ---- */}
      {PERCIK.map((q) => {
        const kd = Math.max(0, Math.sin(((frame / per) * 6 + acak(q.i) * 6.28) * (alarm ? 1.6 : 1)));
        const sk = (0.25 + k * 0.75) * (0.4 + kd * 0.9);
        return (
          <mesh key={q.i} position={q.p} scale={sk} userData={TETAP}>
            <sphereGeometry args={[0.012, 10, 8]} /><G c={cahaya(0.35 + k * 0.65 * kd)} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ================= JALUR SARAF ================= */
const Saraf = ({ frame, k, per, alarm }) => {
  const napas = 0.82 + 0.18 * Math.sin((frame / per) * Math.PI * 2);
  const inti = cahaya(k * napas);
  const inti2 = cahaya(Math.min(1, k * napas + 0.12));
  const MIE = ['#a9c8ff', '#bcd4ff', '#93b8f6', '#c7dcff'];
  /* manik denyut berjalan dari atas ke bawah */
  const Denyut = ({ kv, i, n = 3, r = 0.013, geser = 0 }) => (
    <>
      {Array.from({ length: n }).map((_, b) => {
        const t = (((frame / per) + acak(i) + b / n + geser) % 1 + 1) % 1;
        const p = kv.getPointAt(t);
        const sel = Math.sin(Math.PI * t);
        const sk = (0.55 + 0.6 * k) * (0.5 + 0.5 * sel);
        const p2 = kv.getPointAt(Math.max(0, t - 0.035));
        return (
          <group key={b}>
            <mesh position={p.toArray()} scale={sk} userData={TETAP}>
              <sphereGeometry args={[r, 12, 10]} /><G c={cahaya(0.55 + 0.45 * k)} />
            </mesh>
            <mesh position={p.toArray()} scale={sk * 1.9} userData={TETAP}>
              <sphereGeometry args={[r, 12, 10]} /><G c={alarm ? '#ff8a5c' : SEDANG} op={0.12 + 0.2 * k} />
            </mesh>
            <mesh position={p2.toArray()} scale={sk * 0.65} userData={TETAP}>
              <sphereGeometry args={[r, 10, 8]} /><G c={cahaya(0.45 + 0.4 * k)} op={0.7} />
            </mesh>
          </group>
        );
      })}
    </>
  );
  return (
    <group>
      {/* ---- sumsum tulang belakang: inti menyala + ruas tulang relief ---- */}
      <Pipa k={SUMSUM} r={0.03} c={inti} seg={40} rs={12} glow ud={TETAP} />
      {[0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.82].map((t, j) => {
        const p = SUMSUM.getPointAt(t);
        const tg = SUMSUM.getTangentAt(t).normalize();
        const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), tg));
        return (
          <group key={j} position={p.toArray()} rotation={[e.x, e.y, e.z]}>
            <mesh><torusGeometry args={[0.038, 0.013, 10, 28]} /><M c={['#d9e3f5', '#c6d3ec', '#e4ebf7'][j % 3]} r={0.55} /></mesh>
            {/* taju tulang ke belakang */}
            <mesh position={[0, -0.045, 0]} rotation={[0, 0, 0]}><boxGeometry args={[0.018, 0.04, 0.02]} /><M c="#c0cde6" r={0.6} /></mesh>
          </group>
        );
      })}

      {/* ---- saraf kranial: inti menyala + selubung mielin bersegmen ---- */}
      {KRANIAL.map((n) => (
        <group key={n.i}>
          <Pipa k={n.k} r={0.012} c={inti2} seg={50} rs={8} glow ud={TETAP} />
          <Denyut kv={n.k} i={n.i} n={3} r={0.02} />
          {/* ganglion di pangkal */}
          <Bola p={n.k.getPointAt(0.04).toArray()} r={0.022} s={[1, 1.2, 1]} c={nada('#8fb4f0', 0.02)} seg={14} />
        </group>
      ))}
      {MIELIN.map((m) => (
        <mesh key={m.i} position={m.p} rotation={m.rot} userData={TIPIS}>
          <capsuleGeometry args={[0.0175, m.len, 4, 12]} /><M c={MIE[m.i % MIE.length]} r={0.45} />
        </mesh>
      ))}

      {/* ---- akar saraf tulang belakang ---- */}
      {AKAR.map((n) => (
        <group key={n.i}>
          <Pipa k={n.k} r={0.0095} c={inti2} seg={30} rs={6} glow ud={TETAP} />
          <Bola p={n.k.getPointAt(0.18).toArray()} r={0.014} s={[1.3, 1, 1]} c="#a6c3f2" seg={12} />
          <Denyut kv={n.k} i={n.i} n={2} r={0.015} />
        </group>
      ))}
      {/* denyut di sumsum (turun) */}
      <Denyut kv={SUMSUM} i={3} n={4} r={0.02} />

      {/* ---- cabang di permukaan alas + tonjolan sinaps ---- */}
      {CABANG.map((c) => (
        <group key={c.i}>
          <Pipa k={c.k} r={0.0085} c={inti} seg={20} rs={6} glow ud={TETAP} />
          <Denyut kv={c.k} i={c.i} n={1} r={0.01} geser={0.5} />
          {/* tonjolan sinaps: kubah + cincin */}
          <mesh position={[c.ujung[0], ATAS_ALAS + 0.004, c.ujung[2]]} userData={TIPIS}>
            <sphereGeometry args={[0.022, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c="#9cbcf2" r={0.45} />
          </mesh>
          <mesh position={[c.ujung[0], ATAS_ALAS + 0.012, c.ujung[2]]} scale={0.6 + 0.6 * k * napas} userData={TETAP}>
            <sphereGeometry args={[0.012, 12, 8]} /><G c={cahaya(0.4 + 0.6 * k * napas)} />
          </mesh>
          <mesh position={[c.ujung[0], ATAS_ALAS + 0.004, c.ujung[2]]} rotation={[-Math.PI / 2, 0, 0]} userData={TIPIS}>
            <torusGeometry args={[0.026, 0.0035, 6, 20]} /><M c="#3c4f8e" r={0.5} m={0.3} />
          </mesh>
        </group>
      ))}

      {/* ---- simpul pusat (pleksus) di dasar sumsum ---- */}
      <group position={HUB}>
        <mesh position={[0, 0.008, 0]}><cylinderGeometry args={[0.07, 0.08, 0.016, 24]} /><M c="#33477f" r={0.5} m={0.2} /></mesh>
        <mesh position={[0, 0.017, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={TETAP}>
          <torusGeometry args={[0.055, 0.006, 8, 32]} /><G c={inti2} />
        </mesh>
        {Array.from({ length: 8 }).map((_, j) => {
          const a = (j / 8) * Math.PI * 2;
          return <Bola key={j} p={[Math.cos(a) * 0.072, 0.012, Math.sin(a) * 0.072]} r={0.006} c="#aab6cc" seg={8} ud={TIPIS} />;
        })}
      </group>
    </group>
  );
};

/* ================= ALAS PAJANG ================= */
const PROFIL_ALAS = [
  [0, 0.012], [0.545, 0.012], [0.56, 0.022], [0.56, 0.06], [0.55, 0.068], [0.528, 0.068], [0.528, 0.078],
  [0.505, 0.08], [0.5, 0.09], [0.5, 0.108], [0.49, 0.117], [0.472, 0.12], [0, 0.12],
].map(([r, y]) => new THREE.Vector2(r, y));

const Alas = ({ frame, k, per, mode, alarm }) => {
  const napas = 0.82 + 0.18 * Math.sin((frame / per) * Math.PI * 2);
  const led = cahaya(k * napas);
  const NAVY = ['#1e2a52', '#26346a', '#2f4080', '#222f5e', '#1a2448'];
  const BAUT = ['#b9c2d0', '#9aa5b6', '#cfd6e0'];
  const kedip = Math.sin(frame / 4) > 0;
  /* gelombang cincin keluar dari simpul pusat */
  const gel = [0, 0.5].map((g) => ((frame / per + g) % 1 + 1) % 1);
  return (
    <group>
      {/* bentuk utama: alas dua tingkat dibubut */}
      <mesh><latheGeometry args={[PROFIL_ALAS, 72]} /><M c={NAVY[0]} r={0.55} m={0.15} /></mesh>
      {/* lis LED di alur antar tingkat */}
      <mesh position={[0, 0.073, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TETAP}>
        <torusGeometry args={[0.53, 0.0045, 8, 96]} /><G c={led} />
      </mesh>
      {/* pita aksen di sisi tingkat bawah */}
      <mesh position={[0, 0.026, 0]}><cylinderGeometry args={[0.5615, 0.5615, 0.006, 72, 1, true]} /><M c={NAVY[2]} r={0.4} m={0.4} /></mesh>
      <mesh position={[0, 0.056, 0]}><cylinderGeometry args={[0.5615, 0.5615, 0.004, 72, 1, true]} /><M c={NAVY[2]} r={0.4} m={0.4} /></mesh>
      {/* kaki karet */}
      {Array.from({ length: 6 }).map((_, j) => {
        const a = (j / 6) * Math.PI * 2 + 0.3;
        return (
          <mesh key={j} position={[Math.cos(a) * 0.47, 0.006, Math.sin(a) * 0.47]}>
            <cylinderGeometry args={[0.035, 0.04, 0.012, 20]} /><M c="#14161c" r={0.95} />
          </mesh>
        );
      })}
      {/* baut di sisi tingkat bawah (lewati area LED status depan) */}
      {Array.from({ length: 24 }).map((_, j) => {
        const a = (j / 24) * Math.PI * 2 + Math.PI / 24;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.2) return null;
        return (
          <group key={j} rotation={[0, -a, 0]}>
            <mesh position={[0.562, 0.041, 0]} rotation={[0, 0, Math.PI / 2]} userData={TIPIS}>
              <cylinderGeometry args={[0.009, 0.009, 0.006, 6]} /><M c={BAUT[j % 3]} r={0.3} m={0.85} />
            </mesh>
            <mesh position={[0.5655, 0.041, 0]} userData={TIPIS}><boxGeometry args={[0.001, 0.002, 0.011]} /><M c="#4a5260" r={0.5} m={0.6} /></mesh>
          </group>
        );
      })}

      {/* ---- permukaan atas: pelat bertatah, cincin relief, skala derajat ---- */}
      <mesh position={[0, ATAS_ALAS + 0.0015, 0]}><cylinderGeometry args={[0.445, 0.445, 0.003, 72]} /><M c={NAVY[1]} r={0.7} /></mesh>
      {/* ubin heksagon relief berselang-seling di cincin dalam */}
      {Array.from({ length: 30 }).map((_, j) => {
        const a = (j / 30) * Math.PI * 2;
        const r = j % 2 ? 0.335 : 0.36;
        return (
          <mesh key={j} position={[Math.cos(a) * r, ATAS_ALAS + 0.004, Math.sin(a) * r]} rotation={[0, -a, 0]} userData={TIPIS}>
            <cylinderGeometry args={[0.019, 0.021, 0.004, 6]} /><M c={NAVY[(j * 7) % 5]} r={0.65} />
          </mesh>
        );
      })}
      {[0.12, 0.25, 0.445].map((r, j) => (
        <mesh key={j} position={[0, ATAS_ALAS + 0.003, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}>
          <torusGeometry args={[r, 0.0035, 6, 96]} /><M c={NAVY[2 + (j % 2)]} r={0.5} m={0.25} />
        </mesh>
      ))}
      {Array.from({ length: 72 }).map((_, j) => {
        const a = (j / 72) * Math.PI * 2;
        const pj = j % 6 === 0 ? 0.018 : 0.009;
        return (
          <mesh key={j} position={[Math.cos(a) * 0.458, ATAS_ALAS + 0.001, Math.sin(a) * 0.458]} rotation={[0, -a, 0]} userData={TIPIS}>
            <boxGeometry args={[pj, 0.002, 0.0025]} /><M c="#8796bf" r={0.6} />
          </mesh>
        );
      })}
      {/* gelombang cincin denyut di permukaan */}
      {gel.map((g, j) => (
        <mesh key={j} position={[HUB[0], ATAS_ALAS + 0.006, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.1 + g * 3.4, 0.1 + g * 3.4, 1]} userData={TETAP}>
          <torusGeometry args={[0.12, 0.003, 6, 72]} /><G c={alarm ? '#ff9a6a' : SEDANG} op={(1 - g) * (0.15 + 0.55 * k)} />
        </mesh>
      ))}

      {/* ---- tiang penyangga krom + mangkuk di bawah otak kecil ---- */}
      <group position={[-0.32, ATAS_ALAS, 0]}>
        <mesh position={[0, 0.008, 0]}><cylinderGeometry args={[0.04, 0.048, 0.016, 28]} /><M c="#aeb6c2" r={0.25} m={0.9} /></mesh>
        <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.011, 0.011, 0.58, 20]} /><M c="#d7dce3" r={0.18} m={0.95} /></mesh>
        <mesh position={[0, 0.17, 0]}><cylinderGeometry args={[0.016, 0.016, 0.02, 20]} /><M c="#8d96a3" r={0.3} m={0.9} /></mesh>
        <mesh position={[0, 0.56, 0]} rotation={[Math.PI, 0, 0]}>
          <sphereGeometry args={[0.07, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2.6]} /><M c="#c9cfd8" r={0.2} m={0.9} ds />
        </mesh>
        <mesh position={[0, 0.592, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.058, 0.006, 8, 32]} /><M c="#e6e9ee" r={0.2} m={0.9} /></mesh>
        {/* bantalan karet di mangkuk */}
        <mesh position={[0, 0.593, 0]}><cylinderGeometry args={[0.05, 0.05, 0.006, 24]} /><M c="#20242c" r={0.9} /></mesh>
      </group>

      {/* ---- papan status di depan (+X) ---- */}
      <group position={[0.4, ATAS_ALAS, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.012, 0]}><boxGeometry args={[0.3, 0.024, 0.07]} /><M c={NAVY[3]} r={0.5} m={0.3} /></mesh>
        <group position={[0, 0.06, 0]} rotation={[-0.55, 0, 0]}>
          {/* rangka & muka papan */}
          <mesh><extrudeGeometry args={[bentukBulat(0.31, 0.1, 0.012), { depth: 0.01, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 }]} /><M c="#2f4080" r={0.4} m={0.4} /></mesh>
          <mesh position={[0, 0, 0.0135]}><boxGeometry args={[0.28, 0.074, 0.002]} /><M c="#e9eef7" r={0.55} /></mesh>
          <mesh position={[0, 0.03, 0.0148]}><boxGeometry args={[0.28, 0.012, 0.001]} /><M c="#4c8df0" r={0.5} /></mesh>
          <group position={[0.018, -0.006, 0.0148]}>
            <Teks t={MODE[mode].kata} d={ukuranHuruf(MODE[mode].kata, 0.2, 0.0072)} c={alarm ? '#d22b1f' : '#1b2650'} />
          </group>
          {/* ikon otak mini di kiri papan */}
          <group position={[-0.11, -0.006, 0.0155]}>
            <mesh scale={[1.2, 0.8, 0.25]}><sphereGeometry args={[0.016, 14, 10]} /><M c="#4c8df0" r={0.5} /></mesh>
            {[-1, 0, 1].map((q) => (
              <mesh key={q} position={[q * 0.007, 0.003 * (q % 2 ? -1 : 1), 0.004]} rotation={[0, 0, 0.6 * q]} userData={TIPIS}>
                <torusGeometry args={[0.005, 0.0012, 4, 10, Math.PI]} /><M c="#e9eef7" r={0.5} />
              </mesh>
            ))}
          </group>
          {/* sekrup sudut */}
          {[[-0.142, 0.038], [0.142, 0.038], [-0.142, -0.038], [0.142, -0.038]].map(([x, y], j) => (
            <mesh key={j} position={[x, y, 0.0135]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}>
              <cylinderGeometry args={[0.0045, 0.0045, 0.002, 12]} /><M c={BAUT[j % 3]} r={0.3} m={0.85} />
            </mesh>
          ))}
          {/* teks kecil belakang papan: merek fiktif */}
          <group position={[0, 0, -0.0035]} rotation={[0, Math.PI, 0]}>
            <Teks t="NEURA LAB" d={0.004} c="#8796bf" />
          </group>
        </group>
      </group>

      {/* ---- tiga LED status di sisi depan: hijau rileks / biru aktif / merah alarm ---- */}
      {['#29d65f', '#3f9bff', '#ff3b30'].map((w, j) => {
        const a = (j - 1) * 0.07;
        const nyala = MODE[mode].led === j && (j !== 2 || kedip);
        return (
          <group key={j} rotation={[0, -a, 0]}>
            <mesh position={[0.561, 0.041, 0]} rotation={[0, 0, Math.PI / 2]} userData={TIPIS}>
              <cylinderGeometry args={[0.011, 0.011, 0.006, 16]} /><M c="#3a4150" r={0.3} m={0.8} />
            </mesh>
            <mesh position={[0.565, 0.041, 0]} userData={TETAP}>
              <sphereGeometry args={[0.0075, 12, 10]} /><G c={nyala ? w : campur(w, '#1a1d24', 0.75)} />
            </mesh>
          </group>
        );
      })}

      {/* ---- belakang: sakelar, stiker seri, kabel daya + steker ---- */}
      <group rotation={[0, Math.PI - 0.35, 0]}>
        <mesh position={[0.561, 0.04, 0]}><boxGeometry args={[0.008, 0.026, 0.04]} /><M c="#15181f" r={0.6} /></mesh>
        <mesh position={[0.567, 0.044, 0]} rotation={[0, 0, 0.25]} userData={TIPIS}><boxGeometry args={[0.006, 0.012, 0.03]} /><M c={alarm ? '#ff5a4a' : '#e8e8e8'} r={0.5} /></mesh>
      </group>
      <group rotation={[0, Math.PI + 0.3, 0]}>
        <mesh position={[0.561, 0.041, 0]}><boxGeometry args={[0.002, 0.024, 0.09]} /><M c="#e9e4d6" r={0.8} /></mesh>
        <group position={[0.5625, 0.044, 0]} rotation={[0, Math.PI / 2, 0]}>
          <Teks t="NR-07" d={0.0022} c="#30333a" tebal={0.0008} />
        </group>
        {Array.from({ length: 14 }).map((_, j) => (
          <mesh key={j} position={[0.5625, 0.032, -0.035 + j * 0.0052]} userData={TIPIS}>
            <boxGeometry args={[0.0008, 0.008, j % 3 ? 0.0012 : 0.0024]} /><M c="#1d1f24" r={0.8} />
          </mesh>
        ))}
      </group>
      <group>
        <Pipa k={KABEL} r={0.006} c="#15171c" seg={40} rs={8} rough={0.85} />
        <mesh position={[-0.558, 0.03, -0.12]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.011, 0.009, 0.02, 14]} /><M c="#22252c" r={0.8} /></mesh>
        <group position={KABEL_UJUNG}>
          <mesh rotation={[0, -0.7, 0]}><boxGeometry args={[0.05, 0.022, 0.032]} /><M c="#1b1d22" r={0.7} /></mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[-0.032 * Math.cos(0.7), 0, s * 0.008 - 0.032 * Math.sin(0.7)]} rotation={[0, -0.7, Math.PI / 2]} userData={TIPIS}>
              <cylinderGeometry args={[0.0025, 0.0025, 0.02, 8]} /><M c="#c9a646" r={0.3} m={0.9} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};
const KABEL = kurva([[-0.565, 0.03, -0.12], [-0.6, 0.02, -0.14], [-0.66, 0.008, -0.2], [-0.74, 0.007, -0.3], [-0.78, 0.007, -0.42], [-0.86, 0.007, -0.48]]);
const KABEL_UJUNG = [-0.89, 0.012, -0.5];

/* ================= PIN & KARTU LABEL ================= */
const KartuLabel = ({ teks, frame, base, alarm }) => {
  const ayun = Math.sin(frame / 22) * 0.06;
  const isi = String(teks ?? 'OTAK');
  const d = ukuranHuruf(isi, 0.15, 0.0085);
  const tepi = nada(base, -0.08);
  return (
    <group>
      {/* pin: kepala bulat merah tertancap di lobus depan */}
      <Batang a={PIN} b={PIN_UJUNG} r={0.003} c="#cfd5dd" m={0.9} rough={0.2} seg={8} ud={TIPIS} />
      <mesh position={PIN_UJUNG} rotation={PIN_N}><sphereGeometry args={[0.016, 16, 12]} /><M c={alarm ? '#ff3b30' : '#e2493f'} r={0.3} /></mesh>
      {/* tali penanda ke kartu */}
      <Batang a={PIN_UJUNG} b={[TAG[0] - 0.02, TAG[1] - 0.05, TAG[2] - 0.11]} r={0.0022} c="#e8ecf2" rough={0.6} seg={6} ud={TIPIS} />
      <group position={TAG} rotation={[0, Math.PI / 2 - 0.25, ayun]} scale={1.45}>
        {/* lubang & cincin gantung */}
        <mesh position={[-0.085, 0.0, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}>
          <torusGeometry args={[0.009, 0.0022, 8, 16]} /><M c="#c9cfd8" m={0.9} r={0.2} />
        </mesh>
        {/* kartu: bingkai warna otak + muka kertas */}
        <mesh position={[0, 0, -0.004]}><extrudeGeometry args={[bentukBulat(0.18, 0.066, 0.012), { depth: 0.008, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 }]} /><M c={tepi} r={0.45} /></mesh>
        {[1, -1].map((s) => (
          <group key={s} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
            <mesh position={[0.006, 0, 0.0065]}><boxGeometry args={[0.155, 0.05, 0.002]} /><M c="#fbf7ec" r={0.7} /></mesh>
            <mesh position={[-0.072, 0, 0.0072]}><boxGeometry args={[0.004, 0.05, 0.001]} /><M c={base} r={0.6} /></mesh>
            <group position={[0.008, -0.002, 0.0077]}>
              <Teks t={isi} d={d} c="#1b2650" />
            </group>
            {/* garis bawah tipis */}
            <mesh position={[0.008, -0.02, 0.0077]}><boxGeometry args={[0.12, 0.0015, 0.0008]} /><M c={base} r={0.6} /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/* ================= HALO & GELOMBANG DI SEKITAR OTAK ================= */
const Halo = ({ frame, k, per, alarm }) => {
  const napas = 0.75 + 0.25 * Math.sin((frame / per) * Math.PI * 2);
  const g = ((frame / per) % 1 + 1) % 1;
  const warna = alarm ? '#ff6a45' : SEDANG;
  return (
    <group>
      <mesh position={[-0.02, OY - 0.04, 0]} scale={[0.62, 0.46, 0.55]} userData={TETAP}>
        <sphereGeometry args={[1, 32, 24]} /><G c={warna} op={0.03 + 0.11 * k * napas} sisi={THREE.BackSide} />
      </mesh>
      {k > 0.3 && (
        <mesh position={[0, OY - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.95 + g * 0.5, 0.75 + g * 0.45, 1]} userData={TETAP}>
          <torusGeometry args={[0.55, 0.005, 6, 80]} /><G c={warna} op={(1 - g) * 0.6 * k} />
        </mesh>
      )}
    </group>
  );
};

/* ================= KOMPONEN UTAMA ================= */
const NAMA_WARNA = {
  biru: '#4C8DF0', blue: '#4C8DF0', merah: '#e2564a', red: '#e2564a', hijau: '#3fbf6a', green: '#3fbf6a',
  ungu: '#8a6cf0', purple: '#8a6cf0', pink: '#f07fb0', merah_muda: '#f07fb0', kuning: '#f2c21b', oranye: '#ff8a3a', jingga: '#ff8a3a',
};
const rapikanWarna = (w) => {
  if (!w) return '#4C8DF0';
  const s = String(w).trim();
  if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(s)) return s;
  return NAMA_WARNA[s.toLowerCase()] || '#4C8DF0';
};
export default function DiagramOtak(props) {
  const frame = props.frame || 0;
  const mode = modeDari(props);
  const cfg = MODE[mode];
  const k = props.intensitas != null ? klem(Number(props.intensitas) || 0, 0, 1) : cfg.k;
  const per = cfg.per;
  const alarm = mode === 'alarm';
  const base = rapikanWarna(props.warna);
  const goyang = Math.sin(frame / 40) * 0.004 + (alarm ? Math.sin(frame / 2.5) * 0.0025 : 0);
  return (
    <group>
      <Alas frame={frame} k={k} per={per} mode={mode} alarm={alarm} />
      <Saraf frame={frame} k={k} per={per} alarm={alarm} />
      <group position={[0, goyang, 0]}>
        <Otak base={base} frame={frame} k={k} per={per} alarm={alarm} />
        <KartuLabel teks={props.teks ?? props.label} frame={frame} base={base} alarm={alarm} />
        <Halo frame={frame} k={k} per={per} alarm={alarm} />
      </group>
    </group>
  );
}
