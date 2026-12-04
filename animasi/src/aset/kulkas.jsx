import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Kulkas 2 pintu (freezer di atas) ±1,69 m, mengacu kulkas rumah tangga 2 pintu ±180 L:
 * lebar 0,68 m, dalam 0,68 m (termasuk pintu), kabin baja bercat perak, liner dalam plastik putih.
 * Depan (pintu) menghadap +X. Engsel di sisi +Z, pintu bawah berayun ke arah +Z.
 *
 * Bagian:
 *  - kabin: dinding samping, atas, belakang, sekat tengah (mullion), plinth + kisi kaki, kaki penyetel & roda
 *  - pintu freezer (diam) + pintu kulkas (bisa membuka): panel berbevel, gagang batang, karet seal (gasket),
 *    rak pintu berisi botol, toples, rak telur, kotak mentega bertutup
 *  - ruang dalam: rak kaca bertepi plastik, laci sayur (crisper), lampu + kenop termostat, saluran udara,
 *    wadah makanan, panci sayur, teko jus, yoghurt, keju, kue, karton telur
 *  - luar: label energi, magnet kulkas, daftar belanja, gambar anak, kalender di samping, tisu dapur magnet,
 *    kantong plastik tergantung, lap di gagang, keranjang buah & kotak tisu di atas
 *  - belakang: kondensor (pipa ular + kawat), kompresor, pipa tembaga, filter, wadah tetesan, kabel & steker
 *
 * Props tambahan (opsional):
 *   buka   : true/false atau 0..1 → paksa posisi pintu bawah (bawaan: membuka di detik 0,8, menutup lagi di akhir adegan > 4 dtk)
 *   warna  : warna badan (bawaan perak)
 */
export const meta = {
  nama: 'kulkas',
  jenis: 'properti',
  keterangan: 'kulkas 2 pintu ±1,7 m freezer di atas; pintu bawah membuka memperlihatkan rak pintu berisi botol & rak kaca berisi wadah makanan, lampu dalam menyala saat terbuka',
  ukuran: 1.85,
};

/* ---------- ukuran (meter) ---------- */
const W = 0.68;          // lebar (sumbu Z)
const XB = -0.34;        // belakang kabin
const XF = 0.28;         // muka depan kabin (pintu menempel di sini)
const DT = 0.06;         // tebal pintu
const T = 0.04;          // tebal dinding berinsulasi
const ZI = W / 2 - T;    // batas dalam dinding samping (0,30)
const YK = [0.105, 1.175];  // pintu kulkas
const YZ = [1.188, 1.69];   // pintu freezer
const YI = [0.14, 1.14];    // ruang dalam kulkas
const ATAS = 1.69;

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const halus = (p) => { const q = klem(p); return q * q * (3 - 2 * q); };
const keluarLentur = (p) => { const q = klem(p); const c1 = 0.9, c3 = c1 + 1; return 1 + c3 * Math.pow(q - 1, 3) + c1 * Math.pow(q - 1, 2); };

/* ---------- nada warna ---------- */
const nada = (hex, dl = 0, ds = 0) => {
  const c = new THREE.Color(hex); const h = {}; c.getHSL(h);
  c.setHSL(h.h, klem(h.s + ds), klem(h.l + dl));
  return '#' + c.getHexString();
};
const LINER = ['#f4f6f7', '#eceff1', '#f9fafb', '#e2e6e9', '#d8dde1'];
const KARET = ['#7a8189', '#6c737b', '#8b9198'];
const HITAM = ['#1d2024', '#2a2e33', '#353a40', '#14171a'];
const KROM = ['#e6e9ec', '#cfd4d9', '#f3f5f7'];
const TEMBAGA = ['#b8733d', '#a5652f', '#c98a52'];
const KACA = '#cfe9f2';

/* ---------- material & bentuk dasar ---------- */
const M = ({ c, r = 0.6, m = 0, e, ei = 1, op, sisi }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null || op > 0.6}
    side={sisi ? THREE.DoubleSide : THREE.FrontSide} />
);
const ud = (tipis) => (tipis ? { garisTipis: 0 } : undefined);
const K = ({ p = [0, 0, 0], s, c, r, m, rot, op, e, ei, tipis }) => (
  <mesh position={p} rotation={rot} userData={ud(tipis)}>
    <boxGeometry args={s} /><M c={c} r={r} m={m} op={op} e={e} ei={ei} />
  </mesh>
);
const S = ({ p = [0, 0, 0], r, rb, h, c, seg = 24, rot, rr, m, op, e, ei, tipis, buka }) => (
  <mesh position={p} rotation={rot} userData={ud(tipis)}>
    <cylinderGeometry args={[r, rb ?? r, h, seg, 1, !!buka]} /><M c={c} r={rr} m={m} op={op} e={e} ei={ei} sisi={buka} />
  </mesh>
);
const B = ({ p = [0, 0, 0], r, c, sc, rr, m, op, e, ei, seg = 24, tipis, rot }) => (
  <mesh position={p} scale={sc} rotation={rot} userData={ud(tipis)}>
    <sphereGeometry args={[r, seg, Math.max(8, Math.round(seg * 0.7))]} /><M c={c} r={rr} m={m} op={op} e={e} ei={ei} />
  </mesh>
);
const Kap = ({ p = [0, 0, 0], r, l, c, rot, rr, m, op, tipis }) => (
  <mesh position={p} rotation={rot} userData={ud(tipis)}>
    <capsuleGeometry args={[r, l, 6, 16]} /><M c={c} r={rr} m={m} op={op} />
  </mesh>
);
/* torus */
const To = ({ p = [0, 0, 0], R, t, c, rot, arc = Math.PI * 2, rr, m, op, seg = 32, tipis }) => (
  <mesh position={p} rotation={rot} userData={ud(tipis)}>
    <torusGeometry args={[R, t, 8, seg, arc]} /><M c={c} r={rr} m={m} op={op} />
  </mesh>
);

/* bidang menghadap +X (anak digambar di bidang XY lokal, +Z lokal = +X dunia, +X lokal = -Z dunia) */
const MukaX = ({ p, children }) => <group position={p} rotation={[0, Math.PI / 2, 0]}>{children}</group>;

/* panel persegi bersudut bulat dengan bevel (bidang XY, tebal di Z, berpusat) */
const bentukBulat = (w, h, r) => {
  const s = new THREE.Shape(); const a = w / 2, b = h / 2; const rr = Math.min(r, a * 0.9, b * 0.9);
  s.moveTo(-a + rr, -b); s.lineTo(a - rr, -b); s.quadraticCurveTo(a, -b, a, -b + rr);
  s.lineTo(a, b - rr); s.quadraticCurveTo(a, b, a - rr, b); s.lineTo(-a + rr, b);
  s.quadraticCurveTo(-a, b, -a, b - rr); s.lineTo(-a, -b + rr); s.quadraticCurveTo(-a, -b, -a + rr, -b);
  return s;
};
const PanelBulat = ({ p = [0, 0, 0], w, h, d, r = 0.02, bv = 0.006, c, rr = 0.4, m = 0, op, e, ei, rot, tipis }) => {
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(bentukBulat(w - 2 * bv, h - 2 * bv, r), {
      depth: Math.max(0.0005, d - 2 * bv), bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 3, curveSegments: 8,
    });
    g.translate(0, 0, -Math.max(0.0005, d - 2 * bv) / 2);
    return g;
  }, [w, h, d, r, bv]);
  return <mesh geometry={geo} position={p} rotation={rot} userData={ud(tipis)}><M c={c} r={rr} m={m} op={op} e={e} ei={ei} /></mesh>;
};

/* ---------- huruf 5x7 untuk tulisan cetak/timbul ---------- */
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
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
};
const Teks = ({ t, p = [0, 0, 0], d = 0.003, c = '#22262b', tebal = 0.0012, rata = 'tengah', e, ei = 0.8 }) => {
  const bagian = useMemo(() => {
    const kar = String(t ?? '').toUpperCase().split('');
    const total = kar.length * 6 * d - d;
    const x0 = rata === 'tengah' ? -total / 2 : rata === 'kanan' ? -total : 0;
    const out = [];
    kar.forEach((ch, ci) => {
      const g = HURUF[ch]; if (!g) return;
      const xc = x0 + ci * 6 * d;
      g.forEach((baris, r) => {
        let k = 0;
        while (k < 5) {
          if (baris[k] === '1') { let j = k; while (j < 5 && baris[j] === '1') j++; out.push({ x: xc + ((k + j) / 2) * d, y: (3 - r) * d, w: (j - k) * d, k: `${ci}-${r}-${k}` }); k = j; } else k++;
        }
      });
    });
    return out;
  }, [t, d, rata]);
  return (
    <group position={p}>
      {bagian.map((h) => (
        <mesh key={h.k} position={[h.x, h.y, tebal / 2]} userData={{ garisTipis: 0 }}>
          <boxGeometry args={[h.w - d * 0.1, d * 0.9, tebal]} /><M c={c} r={0.45} e={e} ei={ei} />
        </mesh>
      ))}
    </group>
  );
};
/* baris-baris tulisan kecil tak terbaca */
const Coretan = ({ x = 0, y = 0, z = 0.0008, lebar, baris, jarak = 0.012, seed = 0, c = '#5a6270', tebal = 0.0028 }) => (
  <group>
    {Array.from({ length: baris }).map((_, i) => {
      const L = lebar * (0.45 + acak(seed + i * 3) * 0.55);
      return <K key={i} p={[x - lebar / 2 + L / 2, y - i * jarak, z]} s={[L, tebal, 0.0008]} c={c} tipis />;
    })}
  </group>
);

/* ================== BOTOL & ISI ================== */
const profilBotol = (jenis, r, h) => {
  let pts;
  if (jenis === 'kaca') {          // botol kecap / sirup kaca berleher panjang
    pts = [[0, 0.002], [r * 0.85, 0], [r, 0.02 * h], [r, 0.55 * h], [r * 0.7, 0.66 * h], [r * 0.32, 0.74 * h], [r * 0.3, 0.92 * h], [r * 0.36, 0.93 * h], [0, 0.93 * h]];
  } else if (jenis === 'susu') {   // botol susu HDPE berbahu lebar
    pts = [[0, 0.002], [r * 0.85, 0], [r, 0.03 * h], [r, 0.68 * h], [r * 0.82, 0.8 * h], [r * 0.45, 0.88 * h], [r * 0.42, 0.93 * h], [0, 0.93 * h]];
  } else if (jenis === 'saus') {   // botol saus pencet
    pts = [[0, 0.002], [r * 0.9, 0], [r, 0.05 * h], [r * 1.04, 0.45 * h], [r * 0.95, 0.72 * h], [r * 0.55, 0.82 * h], [r * 0.5, 0.86 * h], [0, 0.86 * h]];
  } else {                         // botol PET berpinggang
    pts = [[0, 0.002], [r * 0.7, 0], [r * 0.95, 0.012 * h], [r, 0.04 * h], [r, 0.3 * h], [r * 0.92, 0.34 * h], [r, 0.38 * h], [r, 0.62 * h],
      [r * 0.75, 0.76 * h], [r * 0.4, 0.86 * h], [r * 0.34, 0.9 * h], [r * 0.4, 0.905 * h], [r * 0.34, 0.91 * h], [r * 0.34, 0.93 * h], [0, 0.93 * h]];
  }
  return pts.map(([x, y]) => new THREE.Vector2(x, y));
};
const Botol = ({ p, r, h, c, op, tutup = '#f2f2f2', label, label2, jenis = 'pet', isi, isiTinggi = 0.7, goyang = 0, tutupTinggi }) => {
  const geo = useMemo(() => new THREE.LatheGeometry(profilBotol(jenis, r, h), 28), [jenis, r, h]);
  const rn = jenis === 'kaca' ? r * 0.36 : jenis === 'susu' ? r * 0.45 : jenis === 'saus' ? r * 0.52 : r * 0.38;
  const yLeher = jenis === 'saus' ? 0.86 * h : 0.93 * h;
  const tt = tutupTinggi ?? (jenis === 'saus' ? h * 0.14 : h * 0.07);
  return (
    <group position={p} rotation={[goyang, 0, goyang * 0.6]}>
      <mesh geometry={geo}><M c={c} r={op ? 0.12 : 0.35} op={op} /></mesh>
      {/* isi cairan di botol bening */}
      {isi && <S p={[0, (h * isiTinggi) / 2 + 0.004, 0]} r={r * 0.9} h={h * isiTinggi} c={isi} rr={0.3} seg={20} />}
      {/* tutup ulir bergerigi */}
      {jenis === 'saus' ? (
        <group position={[0, yLeher, 0]}>
          <S p={[0, tt * 0.3, 0]} r={rn * 1.15} h={tt * 0.6} c={tutup} rr={0.4} seg={20} />
          <mesh position={[0, tt * 0.75, 0]}><coneGeometry args={[rn * 0.8, tt * 0.5, 16]} /><M c={tutup} r={0.4} /></mesh>
        </group>
      ) : (
        <group position={[0, yLeher, 0]}>
          <S p={[0, tt / 2, 0]} r={rn * 1.18} h={tt} c={tutup} rr={0.4} seg={20} />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <K key={i} p={[Math.cos(a) * rn * 1.18, tt / 2, Math.sin(a) * rn * 1.18]} rot={[0, -a, 0]} s={[0.002, tt * 0.8, 0.003]} c={nada(tutup, -0.08)} tipis />;
          })}
          <S p={[0, -0.003, 0]} r={rn * 1.25} h={0.004} c={nada(tutup, -0.05)} rr={0.4} seg={20} tipis />
        </group>
      )}
      {/* label melingkar */}
      {label && (
        <group>
          <S p={[0, h * 0.47, 0]} r={r * 1.012} h={h * 0.2} c={label} rr={0.55} seg={28} buka />
          {label2 && <S p={[0, h * 0.47, 0]} r={r * 1.018} h={h * 0.05} c={label2} rr={0.5} seg={28} buka tipis />}
        </group>
      )}
    </group>
  );
};

/* toples kaca bertutup logam */
const Toples = ({ p, r, h, isi, tutup, label, goyang = 0 }) => (
  <group position={p} rotation={[goyang, 0, goyang * 0.5]}>
    <S p={[0, h * 0.42, 0]} r={r * 0.9} h={h * 0.8} c={isi} rr={0.6} seg={20} />
    <S p={[0, h * 0.45, 0]} r={r} h={h * 0.9} c={KACA} rr={0.08} op={0.35} seg={24} />
    <S p={[0, h * 0.95, 0]} r={r * 1.04} h={h * 0.1} c={tutup} rr={0.35} m={0.5} seg={24} />
    <To p={[0, h * 0.9, 0]} rot={[Math.PI / 2, 0, 0]} R={r * 1.02} t={0.002} c={nada(tutup, -0.1)} m={0.5} rr={0.4} tipis />
    {label && <S p={[0, h * 0.45, 0]} r={r * 1.01} h={h * 0.32} c={label} rr={0.6} seg={24} buka />}
  </group>
);

/* wadah makanan plastik bertutup klip */
const Wadah = ({ p, w, h, d, isi, tutup, rot = 0, isiTinggi = 0.65, bulat }) => (
  <group position={p} rotation={[0, rot, 0]}>
    {bulat ? (
      <>
        <S p={[0, h / 2, 0]} r={w / 2} rb={w / 2 * 0.92} h={h} c="#eef3f4" op={0.55} rr={0.2} seg={28} />
        <S p={[0, (h * isiTinggi) / 2 + 0.003, 0]} r={w / 2 * 0.88} h={h * isiTinggi} c={isi} rr={0.8} seg={24} />
        <S p={[0, h + 0.005, 0]} r={w / 2 + 0.004} h={0.01} c={tutup} rr={0.45} seg={28} />
        <S p={[0, h + 0.011, 0]} r={w / 2 * 0.7} h={0.004} c={nada(tutup, 0.06)} rr={0.45} seg={28} tipis />
      </>
    ) : (
      <>
        <PanelBulat p={[0, h / 2, 0]} w={w} h={d} d={h} r={0.012} bv={0.003} rot={[Math.PI / 2, 0, 0]} c="#eef3f4" op={0.55} rr={0.2} />
        <K p={[0, (h * isiTinggi) / 2 + 0.003, 0]} s={[w * 0.9, h * isiTinggi, d * 0.88]} c={isi} r={0.85} />
        {/* gumpalan isi di permukaan */}
        {[0, 1, 2, 3].map((i) => (
          <B key={i} p={[(acak(i + w * 100) - 0.5) * w * 0.6, h * isiTinggi + 0.002, (acak(i + 7 + d * 100) - 0.5) * d * 0.6]} r={Math.min(w, d) * 0.12} sc={[1, 0.45, 1]} c={nada(isi, (acak(i) - 0.5) * 0.12)} rr={0.8} seg={12} />
        ))}
        <PanelBulat p={[0, h + 0.006, 0]} w={w + 0.008} h={d + 0.008} d={0.012} r={0.014} bv={0.003} rot={[Math.PI / 2, 0, 0]} c={tutup} rr={0.45} />
        <K p={[0, h + 0.0125, 0]} s={[w * 0.7, 0.003, d * 0.6]} c={nada(tutup, 0.07)} r={0.45} tipis />
        {/* klip pengunci 4 sisi */}
        {[[w / 2 + 0.005, 0, 0.03, Math.PI / 2], [-w / 2 - 0.005, 0, 0.03, Math.PI / 2], [0, d / 2 + 0.005, 0.03, 0], [0, -d / 2 - 0.005, 0.03, 0]].map(([x, z, l, ry], i) => (
          <K key={i} p={[x, h - 0.008, z]} rot={[0, ry, 0]} s={[l, 0.024, 0.004]} c={nada(tutup, -0.06)} r={0.45} />
        ))}
      </>
    )}
  </group>
);

/* ================== RUANG DALAM ================== */
const RakKaca = ({ y, x0 = -0.295, x1 = 0.135 }) => {
  const L = x1 - x0, xc = (x0 + x1) / 2;
  return (
    <group>
      <K p={[xc, y, 0]} s={[L, 0.006, 2 * ZI - 0.008]} c={KACA} r={0.05} op={0.32} />
      {/* tepi plastik depan & belakang */}
      <K p={[x1 - 0.008, y + 0.002, 0]} s={[0.018, 0.018, 2 * ZI - 0.006]} c={LINER[0]} r={0.35} />
      <K p={[x1 + 0.0015, y + 0.002, 0]} s={[0.002, 0.008, 2 * ZI - 0.04]} c="#9aa7b4" r={0.4} tipis />
      <K p={[x0 + 0.006, y + 0.006, 0]} s={[0.012, 0.022, 2 * ZI - 0.006]} c={LINER[3]} r={0.45} />
      {/* rel samping */}
      {[-1, 1].map((s) => <K key={s} p={[xc, y - 0.004, s * (ZI - 0.007)]} s={[L, 0.012, 0.012]} c={LINER[1]} r={0.45} />)}
    </group>
  );
};

const Sayur = () => (
  <group>
    {/* kubis */}
    <B p={[-0.07, 0.215, -0.19]} r={0.068} c="#8fc46a" rr={0.7} />
    {[0, 1, 2, 3, 4].map((i) => (
      <B key={i} p={[-0.07 + Math.cos(i * 1.3) * 0.03, 0.2 + i * 0.008, -0.19 + Math.sin(i * 1.3) * 0.03]} r={0.05} sc={[1.2, 0.55, 1.1]} rot={[i * 0.5, i, 0]} c={['#a6d47f', '#7bb257', '#b5dc90', '#94c86e', '#86bd60'][i]} rr={0.75} seg={16} />
    ))}
    {/* wortel */}
    {[0, 1, 2].map((i) => (
      <group key={'w' + i} position={[0.03 + i * 0.012, 0.165 + i * 0.012, -0.08 - i * 0.02]} rotation={[0.2 * i, 0.4 - i * 0.3, Math.PI / 2]}>
        <mesh><coneGeometry args={[0.014, 0.16, 14]} /><M c={['#f07b1e', '#e8701a', '#f38a2e'][i]} r={0.7} /></mesh>
        {[0, 1, 2].map((k) => <K key={k} p={[0.004 * (k - 1), 0.095, 0]} rot={[0, 0, (k - 1) * 0.4]} s={[0.004, 0.04, 0.002]} c="#4f9a3a" tipis />)}
        {[0, 1, 2, 3].map((k) => <To key={'g' + k} p={[0, -0.04 + k * 0.03, 0]} rot={[Math.PI / 2, 0, 0]} R={0.011 - k * 0.002} t={0.0012} c="#d1621a" tipis />)}
      </group>
    ))}
    {/* tomat */}
    {[[0.07, -0.24], [0.1, -0.2], [0.075, -0.16], [0.1, -0.25]].map(([x, z], i) => (
      <group key={'t' + i} position={[x, 0.178 + (i === 3 ? 0.04 : 0), z]}>
        <B r={0.03} sc={[1, 0.85, 1]} c={['#d93a2b', '#e04a35', '#c8301f', '#e2553c'][i]} rr={0.35} />
        {[0, 1, 2, 3, 4].map((k) => <K key={k} p={[Math.cos(k * 1.256) * 0.006, 0.026, Math.sin(k * 1.256) * 0.006]} rot={[0, -k * 1.256, 0]} s={[0.012, 0.002, 0.004]} c="#3f7f2e" tipis />)}
      </group>
    ))}
    {/* timun */}
    {[0, 1].map((i) => (
      <Kap key={'tm' + i} p={[-0.03 + i * 0.02, 0.17 + i * 0.03, -0.045 - i * 0.03]} rot={[0, 0.3 + i * 0.4, Math.PI / 2]} r={0.018} l={0.14} c={['#3d7a35', '#4a8a3f'][i]} rr={0.55} />
    ))}
    {/* cabai merah */}
    {[0, 1, 2, 3, 4].map((i) => (
      <Kap key={'c' + i} p={[-0.11 + i * 0.012, 0.155, -0.06 - acak(i) * 0.05]} rot={[0, acak(i + 3) * 2, Math.PI / 2]} r={0.005} l={0.05} c={i % 2 ? '#c4161c' : '#e02a1f'} rr={0.3} />
    ))}
  </group>
);
const Buah = () => (
  <group>
    {/* apel */}
    {[[-0.08, 0.1], [-0.02, 0.14], [-0.05, 0.2], [0.02, 0.09], [-0.09, 0.24]].map(([x, z], i) => (
      <group key={i} position={[x, 0.18 + (i === 4 ? 0.0 : 0), z]}>
        <B r={0.034} sc={[1, 0.92, 1]} c={['#c0262d', '#8fbf3a', '#d23a32', '#b51f27', '#a6c94a'][i]} rr={0.3} />
        <S p={[0, 0.033, 0]} r={0.0015} h={0.014} c="#5b3a1e" seg={6} tipis />
      </group>
    ))}
    {/* jeruk */}
    {[[0.07, 0.12], [0.08, 0.2], [0.04, 0.25]].map(([x, z], i) => (
      <group key={'j' + i} position={[x, 0.183, z]}>
        <B r={0.035} c={['#f59a1b', '#f7a52c', '#ee8e12'][i]} rr={0.65} />
        <B p={[0, 0.033, 0]} r={0.004} c="#5a7a2a" tipis />
      </group>
    ))}
    {/* anggur setangkai */}
    {Array.from({ length: 16 }).map((_, i) => {
      const lap = Math.floor(i / 5);
      return <B key={'a' + i} p={[0.0 + Math.cos(i * 2.4) * (0.03 - lap * 0.007), 0.165 + lap * 0.014, 0.2 + Math.sin(i * 2.4) * (0.03 - lap * 0.007)]} r={0.011} c={['#5b2a6e', '#6d3482', '#4c2260'][i % 3]} rr={0.25} seg={12} />;
    })}
  </group>
);

const Laci = ({ zc, isi }) => {
  const x0 = -0.145, x1 = 0.13, L = x1 - x0, xc = (x0 + x1) / 2, lebar = 0.288, y0 = 0.145, y1 = 0.365, H = y1 - y0;
  return (
    <group position={[0, 0, zc]}>
      <K p={[xc, y0 + 0.004, 0]} s={[L, 0.008, lebar]} c={LINER[1]} r={0.5} />
      {/* dinding bening */}
      {[-1, 1].map((s) => <K key={s} p={[xc, y0 + H / 2, s * (lebar / 2 - 0.003)]} s={[L, H, 0.005]} c="#e3f2ea" r={0.1} op={0.3} />)}
      <K p={[x0 + 0.003, y0 + H / 2, 0]} s={[0.005, H, lebar]} c="#e3f2ea" r={0.1} op={0.3} />
      {/* muka laci: bening kehijauan, pita buram, bibir pegangan */}
      <K p={[x1, y0 + H / 2 - 0.01, 0]} s={[0.008, H - 0.02, lebar]} c="#d6efe2" r={0.12} op={0.42} />
      <K p={[x1 + 0.005, y0 + 0.06, 0]} s={[0.002, 0.05, lebar - 0.03]} c="#f4fbf7" r={0.6} op={0.7} tipis />
      <K p={[x1 + 0.004, y1 - 0.012, 0]} s={[0.022, 0.024, lebar]} c={LINER[0]} r={0.35} />
      <K p={[x1 + 0.012, y1 - 0.02, 0]} s={[0.006, 0.006, lebar * 0.6]} c={LINER[3]} r={0.4} tipis />
      {/* ikon sayur timbul */}
      <B p={[x1 + 0.006, y0 + 0.14, -0.08]} r={0.012} sc={[0.3, 1, 1]} c="#7fbf6a" tipis />
      <K p={[x1 + 0.006, y0 + 0.155, -0.08]} s={[0.003, 0.012, 0.004]} c="#4f8f3c" tipis />
      {isi}
    </group>
  );
};

const Panci = ({ p }) => (
  <group position={p}>
    <S p={[0, 0.048, 0]} r={0.085} h={0.096} c="#b9bec4" m={0.75} rr={0.32} seg={36} />
    <To p={[0, 0.096, 0]} rot={[Math.PI / 2, 0, 0]} R={0.085} t={0.003} c="#cfd3d8" m={0.75} rr={0.3} seg={36} />
    {[0.02, 0.07].map((y, i) => <To key={i} p={[0, y, 0]} rot={[Math.PI / 2, 0, 0]} R={0.0855} t={0.0012} c="#a6abb1" m={0.7} rr={0.35} seg={36} tipis />)}
    {/* tutup kubah + kenop */}
    <mesh position={[0, 0.097, 0]} scale={[1, 0.22, 1]}><sphereGeometry args={[0.088, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c="#c7cbd0" m={0.75} r={0.28} /></mesh>
    <S p={[0, 0.122, 0]} r={0.012} rb={0.016} h={0.012} c={HITAM[1]} rr={0.5} />
    <S p={[0, 0.112, 0]} r={0.005} h={0.008} c={KROM[1]} m={0.7} rr={0.3} tipis />
    {/* telinga panci */}
    {[-1, 1].map((s) => (
      <group key={s} position={[0, 0.08, s * 0.098]}>
        <K s={[0.05, 0.012, 0.018]} c={HITAM[0]} r={0.5} />
        {[-1, 1].map((k) => <S key={k} p={[k * 0.02, 0, -s * 0.01]} r={0.003} h={0.004} rot={[Math.PI / 2, 0, 0]} c={KROM[1]} m={0.7} tipis />)}
      </group>
    ))}
  </group>
);

const Mangkuk = ({ p, r = 0.065, isi = '#e9c56a' }) => {
  const geo = useMemo(() => new THREE.LatheGeometry([[0.0, 0], [r * 0.45, 0], [r * 0.5, 0.006], [r * 0.85, r * 0.45], [r, r * 0.75], [r * 0.97, r * 0.76], [r * 0.82, r * 0.46], [r * 0.4, 0.01], [0, 0.01]].map(([x, y]) => new THREE.Vector2(x, y)), 32), [r]);
  return (
    <group position={p}>
      <mesh geometry={geo}><M c="#f3efe6" r={0.25} /></mesh>
      <To p={[0, r * 0.62, 0]} rot={[Math.PI / 2, 0, 0]} R={r * 0.9} t={0.002} c="#3d6fb6" tipis />
      <mesh position={[0, r * 0.62, 0]} scale={[1, 0.18, 1]}><sphereGeometry args={[r * 0.88, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c={isi} r={0.8} /></mesh>
      {/* plastik wrap */}
      <mesh position={[0, r * 0.75, 0]} scale={[1, 0.14, 1]}><sphereGeometry args={[r * 1.01, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c="#f4fbff" r={0.05} op={0.3} /></mesh>
      <B p={[r * 0.4, r * 0.78, r * 0.3]} r={0.008} sc={[1.6, 0.3, 0.5]} c="#ffffff" op={0.6} tipis />
    </group>
  );
};

const TekoJus = ({ p }) => (
  <group position={p}>
    <S p={[0, 0.075, 0]} r={0.05} h={0.145} c="#f39a2a" rr={0.5} seg={24} />
    <S p={[0, 0.1, 0]} r={0.055} rb={0.052} h={0.2} c={KACA} rr={0.06} op={0.32} seg={28} />
    <K p={[0.05, 0.19, 0]} rot={[0, 0, -0.5]} s={[0.025, 0.01, 0.03]} c={KACA} op={0.4} r={0.1} />
    <S p={[0, 0.205, 0]} r={0.057} h={0.016} c="#2f8f5b" rr={0.4} seg={28} />
    <S p={[0, 0.218, 0]} r={0.018} h={0.012} c="#26754a" rr={0.4} />
    <To p={[-0.06, 0.11, 0]} rot={[0, 0, Math.PI / 2]} R={0.045} t={0.007} arc={Math.PI} c={KACA} op={0.5} rr={0.1} />
    {/* bulir jeruk melayang */}
    {[0, 1, 2, 3, 4].map((i) => <B key={i} p={[Math.cos(i * 2.1) * 0.03, 0.04 + i * 0.022, Math.sin(i * 2.1) * 0.03]} r={0.006} sc={[1, 0.5, 1]} c="#ffc15a" tipis />)}
  </group>
);

const Yoghurt = ({ p, c, i }) => (
  <group position={p}>
    <S p={[0, 0.03, 0]} r={0.028} rb={0.022} h={0.06} c="#fbfbf8" rr={0.4} seg={20} />
    <S p={[0, 0.03, 0]} r={0.0284} rb={0.0224} h={0.026} c={c} rr={0.5} seg={20} buka />
    <S p={[0, 0.0615, 0]} r={0.03} h={0.003} c={KROM[i % 3]} m={0.6} rr={0.35} seg={20} />
    <B p={[0.008, 0.063, 0.006]} r={0.006} sc={[1, 0.2, 1]} c={c} tipis />
  </group>
);

const KueBerkubah = ({ p }) => (
  <group position={p}>
    <S p={[0, 0.005, 0]} r={0.085} h={0.01} c="#ffffff" rr={0.3} seg={32} />
    <S p={[0, 0.036, 0]} r={0.068} h={0.052} c="#f2b8c6" rr={0.7} seg={32} />
    <S p={[0, 0.064, 0]} r={0.069} h={0.006} c="#fff4f0" rr={0.7} seg={32} />
    {/* irisan yang sudah dimakan: sisi lapisan tampak */}
    <K p={[0.04, 0.036, 0.0]} s={[0.002, 0.05, 0.06]} c="#a4643a" tipis />
    {Array.from({ length: 8 }).map((_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return (
        <group key={i}>
          <B p={[Math.cos(a) * 0.055, 0.072, Math.sin(a) * 0.055]} r={0.008} c="#ffffff" sc={[1, 0.8, 1]} seg={12} />
          <B p={[Math.cos(a) * 0.055, 0.082, Math.sin(a) * 0.055]} r={0.006} c="#c0142a" rr={0.2} seg={12} />
        </group>
      );
    })}
    {/* kubah plastik */}
    <mesh position={[0, 0.01, 0]} scale={[1, 0.9, 1]}><sphereGeometry args={[0.086, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c="#f6fbff" r={0.05} op={0.22} /></mesh>
    <S p={[0, 0.09, 0]} r={0.012} h={0.012} c="#f6fbff" op={0.5} rr={0.1} />
  </group>
);

const KartonTelur = ({ p }) => (
  <group position={p}>
    <K p={[0, 0.03, 0]} s={[0.12, 0.06, 0.26]} c="#c9b99a" r={0.95} />
    <K p={[0, 0.062, 0]} s={[0.124, 0.006, 0.264]} c="#d6c7a8" r={0.95} />
    {Array.from({ length: 10 }).map((_, i) => (
      <B key={i} p={[(i % 2 ? 0.028 : -0.028), 0.065, -0.1 + Math.floor(i / 2) * 0.05]} r={0.022} sc={[1, 0.5, 1]} c={['#cfbf9f', '#c4b493'][i % 2]} rr={0.95} seg={14} />
    ))}
    <K p={[0.0625, 0.03, 0]} s={[0.002, 0.03, 0.16]} c="#e8dcc0" r={0.8} tipis />
    <Teks t="TELUR" p={[0.0632, 0.034, 0]} d={0.0026} c="#7a4a1e" />
  </group>
);

const Keju = ({ p }) => (
  <group position={p}>
    <S p={[0, 0.004, 0]} r={0.07} h={0.008} c="#f6f6f2" rr={0.3} seg={28} />
    <mesh position={[0, 0.03, 0]} rotation={[0, 0.4, 0]}>
      <cylinderGeometry args={[0.06, 0.06, 0.045, 3, 1, false, 0, Math.PI * 0.55]} /><M c="#f4c542" r={0.7} />
    </mesh>
    {[0, 1, 2, 3].map((i) => <B key={i} p={[0.015 + acak(i) * 0.02, 0.02 + acak(i + 4) * 0.02, 0.02 + acak(i + 9) * 0.02]} r={0.004} c="#d9a72a" tipis />)}
  </group>
);

const KotakMentega = ({ p, c = '#f3d24a' }) => (
  <group position={p}>
    <PanelBulat p={[0, 0.025, 0]} w={0.11} h={0.075} d={0.05} r={0.015} bv={0.004} rot={[Math.PI / 2, 0, 0]} c="#fcf6dc" rr={0.35} />
    <PanelBulat p={[0, 0.052, 0]} w={0.114} h={0.079} d={0.008} r={0.015} bv={0.003} rot={[Math.PI / 2, 0, 0]} c={c} rr={0.35} />
    <K p={[0, 0.057, 0]} s={[0.06, 0.002, 0.03]} c="#2d6db5" r={0.4} tipis />
  </group>
);

const KartonSusu = ({ p }) => (
  <group position={p}>
    <K p={[0, 0.09, 0]} s={[0.07, 0.18, 0.07]} c="#f7f7f2" r={0.55} />
    <K p={[0, 0.06, 0]} s={[0.072, 0.05, 0.072]} c="#2b6dc4" r={0.5} />
    {[-1, 1].map((s) => <K key={s} p={[0, 0.198, s * 0.017]} rot={[s * 0.85, 0, 0]} s={[0.07, 0.004, 0.05]} c="#eef0f0" r={0.55} />)}
    <K p={[0, 0.222, 0]} s={[0.07, 0.016, 0.006]} c="#e7e9e9" r={0.6} />
    <S p={[0, 0.19, 0.018]} r={0.012} h={0.012} rot={[0.85, 0, 0]} c="#2b6dc4" rr={0.4} />
  </group>
);

const RuangDalam = ({ lampu, nyala }) => {
  const terang = 0.08 + lampu * 0.25;
  const RAK = [0.378, 0.62, 0.86];
  return (
    <group>
      {/* ---- liner dinding: samping, belakang, lantai, langit-langit ---- */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <K p={[(XB + T + XF) / 2, (YI[0] + YI[1]) / 2, s * (ZI - 0.002)]} s={[XF - XB - T, YI[1] - YI[0], 0.004]} c={LINER[s > 0 ? 0 : 2]} r={0.4} e="#fff3d6" ei={terang} />
          {/* tonjolan penyangga rak (lis cetak) */}
          {[0.5, 0.62, 0.74, 0.86, 0.98].map((y, i) => (
            <K key={i} p={[-0.08, y - 0.012, s * (ZI - 0.008)]} s={[0.42, 0.01, 0.01]} c={LINER[3]} r={0.45} />
          ))}
          {/* alur vertikal cetakan */}
          {[-0.25, 0.1].map((x, i) => <K key={'v' + i} p={[x, 0.75, s * (ZI - 0.005)]} s={[0.006, 0.7, 0.004]} c={LINER[1]} r={0.5} tipis />)}
        </group>
      ))}
      <K p={[XB + T + 0.002, 0.72, 0]} s={[0.004, 0.84, 2 * ZI]} c={LINER[1]} r={0.4} e="#fff3d6" ei={terang} />
      <K p={[(XB + T + XF) / 2, YI[1] - 0.002, 0]} s={[XF - XB - T, 0.004, 2 * ZI]} c={LINER[2]} r={0.4} e="#fff3d6" ei={terang} />
      <K p={[0.07, YI[0] + 0.002, 0]} s={[0.42, 0.004, 2 * ZI]} c={LINER[3]} r={0.5} />
      {/* undakan kompresor di belakang bawah */}
      <K p={[-0.225, 0.29, 0]} s={[0.15, 0.04, 2 * ZI]} c={LINER[3]} r={0.5} />
      <K p={[-0.17, 0.205, 0]} s={[0.04, 0.17, 2 * ZI]} c={LINER[4]} r={0.5} />
      {/* talang & lubang buangan air embun */}
      <K p={[XB + T + 0.012, 0.32, 0]} s={[0.018, 0.012, 0.3]} c={LINER[4]} r={0.5} />
      <S p={[XB + T + 0.012, 0.327, 0]} r={0.009} h={0.002} c={HITAM[2]} tipis />
      {/* tutup saluran udara di dinding belakang, berkisi */}
      <group position={[XB + T + 0.006, 0.98, 0]}>
        <PanelBulat w={0.012} h={0.24} d={0.26} r={0.004} bv={0.003} c={LINER[0]} rr={0.4} />
        {Array.from({ length: 8 }).map((_, i) => <K key={i} p={[0.006, 0.08 - i * 0.016, 0]} s={[0.002, 0.006, 0.2]} c={LINER[4]} r={0.6} tipis />)}
        <Teks t="DINGINA" p={[0.0065, -0.1, 0]} d={0.0022} c="#9aa3ad" />
      </group>
      {/* ---- rak kaca ---- */}
      {RAK.map((y, i) => <RakKaca key={i} y={y} />)}

      {/* ---- laci sayur & buah ---- */}
      <Laci zc={-0.148} isi={<group position={[0, 0, 0.148]}><Sayur /></group>} />
      <Laci zc={0.148} isi={<group position={[0, 0, -0.148]}><Buah /></group>} />

      {/* ---- isi rak 1 (di atas penutup laci) ---- */}
      <group position={[0, RAK[0] + 0.003, 0]}>
        <Panci p={[-0.19, 0, -0.17]} />
        <Wadah p={[-0.03, 0, 0.13]} w={0.16} h={0.06} d={0.11} isi="#7b4a2a" tutup="#3fa46a" rot={0.05} />
        <Wadah p={[-0.035, 0.072, 0.13]} w={0.15} h={0.055} d={0.1} isi="#e9d57a" tutup="#ea6f9a" rot={-0.08} />
        <Mangkuk p={[0.06, 0, -0.13]} isi="#d98b3a" />
        <Wadah p={[-0.21, 0, 0.17]} w={0.11} h={0.055} d={0.11} isi="#f4f0e2" tutup="#4c8ed8" bulat />
        <KartonSusu p={[0.075, 0, 0.21]} />
      </group>
      {/* ---- isi rak 2 ---- */}
      <group position={[0, RAK[1] + 0.003, 0]}>
        <TekoJus p={[-0.2, 0, -0.2]} />
        {[0, 1, 2, 3].map((i) => <Yoghurt key={i} i={i} p={[0.07, 0, 0.04 + i * 0.062]} c={['#e94b6a', '#7c4bd1', '#f2a21c', '#3db06b'][i]} />)}
        <Wadah p={[-0.13, 0, 0.14]} w={0.17} h={0.07} d={0.12} isi="#6b3418" tutup="#d9433a" rot={0.1} />
        <Keju p={[0.04, 0, -0.12]} />
        <Botol p={[-0.25, 0, 0.0]} r={0.025} h={0.15} c="#b51d1d" jenis="saus" tutup="#f2f2f2" label="#f6e7c8" />
      </group>
      {/* ---- isi rak 3 ---- */}
      <group position={[0, RAK[2] + 0.003, 0]}>
        <KartonTelur p={[-0.16, 0, -0.14]} />
        <KueBerkubah p={[-0.06, 0, 0.17]} />
        <Toples p={[-0.24, 0, 0.13]} r={0.04} h={0.14} isi="#8aa83a" tutup="#c9a227" label="#f2e9cf" />
        <KotakMentega p={[0.06, 0, -0.06]} />
        <Wadah p={[0.07, 0, 0.06]} w={0.08} h={0.05} d={0.08} isi="#f5f1e6" tutup="#9a62c9" bulat />
      </group>

      {/* ---- rumah lampu + termostat di langit-langit ---- */}
      <group position={[0.02, YI[1] - 0.004, 0.14]}>
        <PanelBulat p={[0, -0.024, 0]} w={0.18} h={0.05} d={0.15} r={0.01} bv={0.004} rot={[0, Math.PI / 2, 0]} c={LINER[0]} rr={0.35} />
        {/* penutup lampu buram (bercahaya saat pintu terbuka) */}
        <mesh position={[-0.02, -0.05, -0.02]} scale={[1, 0.35, 1]}>
          <sphereGeometry args={[0.045, 24, 12]} />
          <meshStandardMaterial color={nyala ? '#fffbe8' : '#e6e8e8'} emissive="#fff1c2" emissiveIntensity={lampu * 2.2} roughness={0.3} transparent opacity={0.9} />
        </mesh>
        {/* kisi rumah lampu */}
        {[-1, 1].map((s) => <K key={s} p={[-0.02, -0.049, -0.02 + s * 0.05]} s={[0.07, 0.004, 0.004]} c={LINER[3]} tipis />)}
        {/* kenop termostat menghadap depan */}
        <group position={[0.09, -0.024, 0.04]}>
          <S rot={[0, 0, Math.PI / 2]} r={0.018} h={0.012} c={LINER[2]} rr={0.4} seg={24} />
          <K p={[0.007, 0, 0]} s={[0.006, 0.028, 0.006]} c={LINER[3]} r={0.4} />
          <K p={[0.0105, 0.01, 0]} s={[0.001, 0.008, 0.002]} c="#2f6fd0" tipis />
          {/* skala angka 1..7 */}
          {Array.from({ length: 7 }).map((_, i) => {
            const a = Math.PI * (0.15 + i * 0.12);
            return <K key={i} p={[-0.0045, Math.sin(a) * 0.0235 * 0.6 - 0.004, Math.cos(a) * 0.0235]} s={[0.001, 0.0016, 0.0035]} c={i < 3 ? '#2f6fd0' : '#d33b3b'} tipis />;
          })}
        </group>
        {/* tombol lampu (ditekan pintu) */}
        <K p={[0.09, -0.02, -0.06]} s={[0.012, 0.014, 0.014]} c={LINER[4]} r={0.4} />
      </group>
      {/* cahaya lampu dalam */}
      {lampu > 0.01 && <pointLight position={[0.05, 1.0, 0.1]} intensity={lampu * 1.4} distance={1.4} decay={1.6} color="#fff2cf" />}
    </group>
  );
};

/* ================== PINTU ================== */
/* gagang batang logam vertikal di bidang MukaX */
const Gagang = ({ u, y0, y1 }) => {
  const L = y1 - y0, yc = (y0 + y1) / 2;
  return (
    <group position={[u, yc, 0]}>
      {/* ceruk pegangan */}
      <PanelBulat p={[0, 0, 0.001]} w={0.05} h={L + 0.03} d={0.004} r={0.02} bv={0.0015} c="#9aa1a8" rr={0.35} m={0.4} tipis />
      {/* kaki penyangga */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0, s * (L / 2 - 0.02), 0]}>
          <S p={[0, 0, 0.016]} rot={[Math.PI / 2, 0, 0]} r={0.011} rb={0.014} h={0.03} c={KROM[1]} m={0.85} rr={0.25} />
          <S p={[0, 0, 0.0035]} rot={[Math.PI / 2, 0, 0]} r={0.018} h={0.003} c={KROM[2]} m={0.8} rr={0.25} tipis />
          <S p={[0, 0, 0.032]} rot={[Math.PI / 2, 0, 0]} r={0.004} h={0.004} c="#8e959c" m={0.6} tipis />
        </group>
      ))}
      {/* batang */}
      <Kap p={[0, 0, 0.036]} r={0.012} l={L} c={KROM[0]} m={0.85} rr={0.22} />
      {/* alur cengkeram */}
      {Array.from({ length: 6 }).map((_, i) => (
        <To key={i} p={[0, -L * 0.22 + i * L * 0.09, 0.036]} rot={[Math.PI / 2, 0, 0]} R={0.0123} t={0.0012} c={KROM[1]} m={0.8} rr={0.3} seg={20} tipis />
      ))}
    </group>
  );
};

/* lis kilap stainless (garis serat) di muka pintu */
const SeratLogam = ({ w, y0, y1, badan, seed }) => (
  <group>
    {Array.from({ length: 9 }).map((_, i) => {
      const u = 0.04 + (i / 8) * (w - 0.08);
      const L = (y1 - y0) * (0.55 + acak(seed + i) * 0.4);
      return <K key={i} p={[u, y0 + (y1 - y0) / 2 + (acak(seed + i + 20) - 0.5) * 0.1, 0.0006]} s={[0.012 + acak(seed + i + 5) * 0.03, L, 0.001]}
        c={nada(badan, (acak(seed + i + 9) - 0.5) * 0.06 + 0.02)} r={0.3} m={0.45} tipis />;
    })}
  </group>
);

const Magnet = ({ p, c, r = 0.013 }) => (
  <group position={p}>
    <S rot={[Math.PI / 2, 0, 0]} p={[0, 0, 0.004]} r={r} rb={r * 1.08} h={0.008} c={c} rr={0.3} seg={20} />
    <B p={[-r * 0.3, r * 0.3, 0.008]} r={r * 0.25} sc={[1, 1, 0.3]} c="#ffffff" op={0.7} tipis />
  </group>
);

const LabelEnergi = ({ p }) => (
  <group position={p}>
    <K s={[0.13, 0.18, 0.001]} p={[0, 0, 0.0005]} c="#fdfcf5" r={0.6} />
    <K p={[0, 0.075, 0.0012]} s={[0.13, 0.03, 0.001]} c="#1f3f7a" r={0.5} tipis />
    <Teks t="HEMAT" p={[0, 0.08, 0.0018]} d={0.0022} c="#ffffff" />
    <Teks t="ENERGI" p={[0, 0.068, 0.0018]} d={0.0016} c="#cfe0ff" />
    {['#1b9a3e', '#5cb531', '#c4d621', '#f5d000', '#f5a300', '#ea5b0c', '#d4111e'].map((c, i) => (
      <group key={i} position={[-0.058, 0.045 - i * 0.015, 0.0012]}>
        <K p={[(0.035 + i * 0.007) / 2, 0, 0]} s={[0.035 + i * 0.007, 0.011, 0.001]} c={c} r={0.5} tipis />
        <mesh position={[0.035 + i * 0.007 + 0.004, 0, 0]} rotation={[0, 0, -Math.PI / 2]} userData={{ garisTipis: 0 }}>
          <cylinderGeometry args={[0, 0.0065, 0.008, 3]} /><M c={c} />
        </mesh>
      </group>
    ))}
    {/* panah peringkat */}
    <K p={[0.045, 0.045, 0.002]} s={[0.03, 0.013, 0.001]} c="#111111" tipis />
    <Teks t="A+" p={[0.045, 0.044, 0.0026]} d={0.0016} c="#ffffff" />
    {/* bintang */}
    {[0, 1, 2, 3].map((i) => (
      <mesh key={'b' + i} position={[-0.04 + i * 0.022, -0.068, 0.0015]} rotation={[Math.PI / 2, 0, 0]} userData={{ garisTipis: 0 }}>
        <cylinderGeometry args={[0.007, 0.007, 0.001, 5]} /><M c={i < 3 ? '#e9b40c' : '#cfcfcf'} />
      </mesh>
    ))}
    <Coretan x={0} y={-0.08} lebar={0.11} baris={1} seed={4} tebal={0.002} />
  </group>
);

const DaftarBelanja = ({ p, kibar }) => (
  <group position={p} rotation={[0, 0, 0.06 + kibar * 0.4]}>
    <group position={[0, -0.075, 0]}>
      <K p={[0, 0, 0.0006]} s={[0.1, 0.15, 0.001]} c="#fffdf3" r={0.9} />
      {/* garis buku */}
      {Array.from({ length: 9 }).map((_, i) => <K key={i} p={[0, 0.058 - i * 0.014, 0.0013]} s={[0.094, 0.0012, 0.0008]} c="#a9c6e6" tipis />)}
      <K p={[-0.036, 0, 0.0013]} s={[0.0012, 0.15, 0.0008]} c="#e59a9a" tipis />
      <Teks t="BELANJA" p={[0.006, 0.062, 0.0014]} d={0.0018} c="#2a3f8f" />
      <Coretan x={0.008} y={0.044} lebar={0.06} baris={7} jarak={0.014} seed={12} c="#2a3f8f" tebal={0.0026} />
      {/* coretan selesai */}
      <K p={[0.006, 0.03, 0.0018]} s={[0.05, 0.0014, 0.0006]} c="#d22" tipis />
    </group>
    <Magnet p={[0, -0.006, 0]} c="#d8312a" />
  </group>
);

const GambarAnak = ({ p }) => (
  <group position={p} rotation={[0, 0, -0.05]}>
    <K p={[0, 0, 0.0006]} s={[0.19, 0.135, 0.001]} c="#ffffff" r={0.9} />
    {/* rumput */}
    <K p={[0, -0.055, 0.0012]} s={[0.18, 0.015, 0.0008]} c="#4caf3a" tipis />
    {/* rumah */}
    <K p={[-0.035, -0.025, 0.0012]} s={[0.06, 0.045, 0.0008]} c="#f2c14e" tipis />
    <mesh position={[-0.035, 0.012, 0.0014]} rotation={[Math.PI / 2, Math.PI / 4, 0]} scale={[1, 1, 0.55]} userData={{ garisTipis: 0 }}>
      <cylinderGeometry args={[0.045, 0.045, 0.0008, 4]} /><M c="#d9452f" />
    </mesh>
    <K p={[-0.035, -0.035, 0.0016]} s={[0.014, 0.025, 0.0008]} c="#7a4a26" tipis />
    {/* matahari */}
    <S p={[0.065, 0.045, 0.0012]} rot={[Math.PI / 2, 0, 0]} r={0.015} h={0.0008} c="#ffcc1a" tipis />
    {Array.from({ length: 8 }).map((_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return <K key={i} p={[0.065 + Math.cos(a) * 0.024, 0.045 + Math.sin(a) * 0.024, 0.0012]} rot={[0, 0, a]} s={[0.009, 0.002, 0.0008]} c="#ffb000" tipis />;
    })}
    {/* orang lidi */}
    <S p={[0.04, -0.005, 0.0013]} rot={[Math.PI / 2, 0, 0]} r={0.007} h={0.0008} c="#3a3a3a" tipis />
    <K p={[0.04, -0.025, 0.0013]} s={[0.002, 0.025, 0.0008]} c="#3a3a3a" tipis />
    <K p={[0.04, -0.018, 0.0013]} s={[0.022, 0.002, 0.0008]} rot={[0, 0, 0.2]} c="#3a3a3a" tipis />
    {[-1, 1].map((s) => <K key={s} p={[0.04 + s * 0.005, -0.043, 0.0013]} rot={[0, 0, s * 0.4]} s={[0.002, 0.016, 0.0008]} c="#3a3a3a" tipis />)}
    {/* awan biru */}
    {[0, 1, 2].map((i) => <S key={'aw' + i} p={[-0.07 + i * 0.012, 0.045 + (i % 2) * 0.004, 0.0012]} rot={[Math.PI / 2, 0, 0]} r={0.009} h={0.0008} c="#6fb6ef" tipis />)}
    <Magnet p={[-0.08, 0.06, 0]} c="#2f78d6" r={0.011} />
    <Magnet p={[0.08, 0.06, 0]} c="#f2b01c" r={0.011} />
  </group>
);

const MagnetBuah = ({ p, jenis }) => (
  <group position={p}>
    {jenis === 'stroberi' ? (
      <group>
        <mesh position={[0, 0, 0.007]} rotation={[0, 0, Math.PI]} scale={[1, 1, 0.45]}><coneGeometry args={[0.02, 0.035, 16]} /><M c="#dd2a3a" r={0.4} /></mesh>
        {[0, 1, 2, 3, 4].map((i) => <K key={i} p={[Math.cos(i * 1.25) * 0.008, 0.019 + Math.sin(i * 1.25) * 0.003, 0.009]} rot={[0, 0, i * 1.25]} s={[0.012, 0.004, 0.003]} c="#3c9a3a" tipis />)}
        {[0, 1, 2, 3, 4, 5].map((i) => <B key={'b' + i} p={[(acak(i) - 0.5) * 0.02, (acak(i + 3) - 0.6) * 0.02, 0.0105]} r={0.0013} c="#ffe37a" tipis />)}
      </group>
    ) : jenis === 'pisang' ? (
      <group>
        <To p={[0, 0.02, 0.006]} rot={[0, 0, Math.PI * 1.15]} R={0.03} t={0.007} arc={Math.PI * 0.7} c="#f5d33a" rr={0.5} />
        <B p={[-0.026, 0.004, 0.006]} r={0.004} c="#5a3d1b" tipis />
      </group>
    ) : (
      <group>
        <B p={[0, 0, 0.007]} r={0.017} sc={[1, 1, 0.45]} c="#f28a1a" rr={0.6} />
        <K p={[0.006, 0.019, 0.008]} rot={[0, 0, -0.5]} s={[0.012, 0.005, 0.002]} c="#3c9a3a" tipis />
      </group>
    )}
  </group>
);

/* huruf magnet anak-anak warna-warni */
const HurufMagnet = ({ p, t, c, rot = 0 }) => (
  <group position={p} rotation={[0, 0, rot]}>
    <K p={[0, 0, 0.003]} s={[0.03, 0.032, 0.006]} c={c} r={0.35} />
    <Teks t={t} p={[0, -0.0005, 0.006]} d={0.0036} c="#ffffff" tebal={0.002} />
  </group>
);

/* lap dapur yang disampirkan di gagang pintu kulkas */
const LapDapur = ({ ayun }) => (
  <group rotation={[ayun, 0, 0]}>
    {[-1, 1].map((s) => (
      <group key={s} position={[0, -0.09, 0.036 + s * 0.013]} rotation={[s * 0.06, 0, 0]}>
        <K s={[0.13, 0.18, 0.004]} c={s > 0 ? '#f3efe6' : '#ebe6db'} r={0.95} />
        {/* motif kotak-kotak */}
        {[-0.045, -0.015, 0.015, 0.045].map((u, i) => <K key={'v' + i} p={[u, 0, s * 0.0025]} s={[0.012, 0.18, 0.001]} c="#d64b4b" r={0.95} tipis />)}
        {[-0.06, -0.02, 0.02, 0.06].map((y, i) => <K key={'h' + i} p={[0, y, s * 0.003]} s={[0.13, 0.012, 0.001]} c="#c43d3d" r={0.95} tipis />)}
        <K p={[0, -0.088, s * 0.0025]} s={[0.13, 0.006, 0.001]} c="#b8b0a2" r={0.95} tipis />
      </group>
    ))}
    {/* lipatan di atas batang */}
    <S p={[0, 0, 0.036]} rot={[0, 0, Math.PI / 2]} r={0.016} h={0.13} c="#f0ebe0" rr={0.95} />
  </group>
);

const LayarSuhu = ({ p, frame, malam }) => {
  const kedip = Math.floor(frame / 15) % 2 === 0;
  const terang = malam ? 1.6 : 1.0;
  return (
    <group position={p}>
      <PanelBulat w={0.13} h={0.075} d={0.006} r={0.012} bv={0.0025} c="#15191d" rr={0.15} m={0.3} />
      <Teks t="-18" p={[-0.025, 0.007, 0.003]} d={0.0034} c="#57d6ff" e="#57d6ff" ei={terang} />
      <Teks t="4" p={[0.042, 0.007, 0.003]} d={0.0034} c="#57d6ff" e="#57d6ff" ei={terang} />
      <K p={[0.006, 0.007, 0.0032]} s={[0.0012, 0.03, 0.0008]} c="#2d3a44" tipis />
      {/* ikon kecil: kepingan salju, daun hemat, gembok */}
      {[0, 1, 2].map((k) => <K key={k} p={[-0.045, -0.022, 0.0034]} rot={[0, 0, (k * Math.PI) / 3]} s={[0.012, 0.0016, 0.0008]} c="#9fe3ff" e="#9fe3ff" ei={terang * 0.7} tipis />)}
      <B p={[-0.02, -0.022, 0.0034]} r={0.005} sc={[1.4, 0.8, 0.2]} c="#5ee08a" e="#5ee08a" ei={terang * 0.7} tipis />
      <K p={[0.005, -0.022, 0.0034]} s={[0.008, 0.007, 0.0008]} c="#ffb84d" e="#ffb84d" ei={terang * 0.7} tipis />
      {/* lampu status berkedip */}
      <B p={[0.05, -0.022, 0.0034]} r={0.003} sc={[1, 1, 0.3]} c={kedip ? '#7dff8a' : '#2b4a30'} e="#7dff8a" ei={kedip ? terang * 1.5 : 0} tipis />
      {/* tombol sentuh */}
      {[-0.03, 0, 0.03].map((u, i) => <S key={'t' + i} p={[u, -0.048, 0.001]} rot={[Math.PI / 2, 0, 0]} r={0.006} h={0.002} c="#bfc5cb" m={0.5} rr={0.3} tipis />)}
    </group>
  );
};

/* rak pintu (bak) di sisi dalam pintu, koordinat lokal pintu (x<0 menonjol ke dalam kabin) */
const BakPintu = ({ y, tinggiPagar, warna = '#bfe0f0', lebar = 0.52, zc = -0.34 }) => (
  <group position={[-0.085, y, zc]}>
    <K p={[0, -0.004, 0]} s={[0.104, 0.008, lebar]} c={LINER[1]} r={0.45} />
    {/* pagar depan bening */}
    <K p={[-0.05, tinggiPagar / 2, 0]} s={[0.006, tinggiPagar, lebar]} c={warna} r={0.1} op={0.45} />
    <K p={[-0.05, tinggiPagar, 0]} s={[0.012, 0.01, lebar + 0.004]} c={LINER[0]} r={0.35} />
    <K p={[-0.056, tinggiPagar * 0.45, 0]} s={[0.002, tinggiPagar * 0.25, lebar * 0.4]} c="#ffffff" op={0.6} r={0.3} tipis />
    {/* dinding samping */}
    {[-1, 1].map((s) => <K key={s} p={[0, tinggiPagar * 0.6, s * (lebar / 2 - 0.003)]} s={[0.104, tinggiPagar * 1.2, 0.006]} c={LINER[2]} r={0.45} />)}
    {/* sekat geser */}
    <K p={[-0.01, tinggiPagar * 0.4, lebar * 0.12]} s={[0.07, tinggiPagar * 0.8, 0.004]} c={warna} op={0.5} r={0.15} />
  </group>
);

const PintuKulkas = ({ sudut, badan, frame, wob, lampu }) => {
  const H = YK[1] - YK[0], yc = (YK[0] + YK[1]) / 2;
  const gw = wob;  // goyangan isi rak pintu
  return (
    <group position={[XF, 0, W / 2]} rotation={[0, -sudut, 0]}>
      {/* ---- cangkang pintu ---- */}
      <MukaX p={[DT / 2, yc, -W / 2]}>
        <PanelBulat w={W - 0.004} h={H} d={DT} r={0.018} bv={0.009} c={badan} rr={0.32} m={0.45} />
      </MukaX>
      {/* ---- muka luar ---- */}
      <MukaX p={[DT + 0.0005, 0, 0]}>
        <SeratLogam w={W} y0={YK[0] + 0.03} y1={YK[1] - 0.03} badan={badan} seed={3} />
        <Gagang u={0.625} y0={0.82} y1={1.12} />
        <group position={[0.625, 1.0, 0]}><LapDapur ayun={Math.sin(frame / 13) * 0.04 + gw * 1.5} /></group>
        <LabelEnergi p={[0.11, 1.03, 0]} />
        <DaftarBelanja p={[0.3, 0.98, 0]} kibar={gw * 2 + Math.sin(frame / 11) * 0.01} />
        <GambarAnak p={[0.38, 0.52, 0]} />
        <MagnetBuah p={[0.2, 0.75, 0]} jenis="stroberi" />
        <MagnetBuah p={[0.47, 0.8, 0]} jenis="pisang" />
        <MagnetBuah p={[0.13, 0.66, 0]} jenis="jeruk" />
        {['A', 'B', 'C', '1', '2'].map((t, i) => (
          <HurufMagnet key={i} t={t} p={[0.08 + i * 0.038, 0.27 + (acak(i) - 0.5) * 0.03, 0]} rot={(acak(i + 4) - 0.5) * 0.5}
            c={['#e5393b', '#2f8fe0', '#f2b21c', '#3bb34a', '#9a4bd1'][i]} />
        ))}
        {/* noda sidik jari dekat gagang */}
        {[0, 1, 2, 3].map((i) => (
          <B key={'sj' + i} p={[0.585 - acak(i) * 0.03, 0.78 + acak(i + 2) * 0.25, 0.0004]} r={0.009} sc={[0.8, 1.1, 0.05]} c={nada(badan, -0.05)} op={0.5} tipis />
        ))}
        {/* lis krom bawah + goresan sepatu */}
        <K p={[W / 2, YK[0] + 0.012, 0.0008]} s={[W - 0.04, 0.008, 0.002]} c={KROM[0]} m={0.8} r={0.25} tipis />
        {[0, 1, 2].map((i) => <K key={'g' + i} p={[0.25 + i * 0.09, YK[0] + 0.035 + acak(i) * 0.03, 0.0006]} rot={[0, 0, (acak(i + 7) - 0.5) * 0.4]} s={[0.03 + acak(i) * 0.03, 0.002, 0.001]} c={nada(badan, -0.12)} tipis />)}
      </MukaX>
      {/* ---- sisi dalam pintu ---- */}
      {/* liner putih */}
      <K p={[-0.002, yc, -W / 2]} s={[0.004, H - 0.01, W - 0.012]} c={LINER[2]} r={0.45} />
      {/* karet seal (gasket) bergelombang */}
      {[
        [yc, -0.018, 0.014, H - 0.03, 'v'], [yc, -W + 0.018, 0.014, H - 0.03, 'v'],
        [YK[0] + 0.018, -W / 2, W - 0.03, 0.014, 'h'], [YK[1] - 0.018, -W / 2, W - 0.03, 0.014, 'h'],
      ].map(([y, z, a, b, arah], i) => (
        <group key={i}>
          <K p={[-0.009, y, z]} s={[0.014, b, arah === 'v' ? a : a]} c={KARET[i % 3]} r={0.85} />
          <mesh position={[-0.015, y, z]} rotation={arah === 'v' ? [0, 0, 0] : [Math.PI / 2, 0, 0]} userData={{ garisTipis: 0 }}>
            <capsuleGeometry args={[0.005, (arah === 'v' ? b : a) - 0.012, 4, 8]} /><M c={KARET[(i + 1) % 3]} r={0.9} />
          </mesh>
        </group>
      ))}
      {/* sumbat liner (plug) yang masuk ke kabin */}
      <K p={[-0.02, yc, -W / 2]} s={[0.032, H - 0.07, W - 0.13]} c={LINER[0]} r={0.4} e="#fff3d6" ei={lampu * 0.12} />
      {[0.3, 0.6, 0.9].map((y, i) => <K key={'lp' + i} p={[-0.037, y, -W / 2]} s={[0.003, 0.006, W - 0.16]} c={LINER[3]} r={0.5} tipis />)}

      {/* ---- bak 1: botol tinggi ---- */}
      <BakPintu y={0.17} tinggiPagar={0.11} />
      <group position={[-0.085, 0.172, 0]}>
        <Botol p={[0, 0, -0.545]} r={0.043} h={0.33} c="#d6f0ff" op={0.35} isi="#bfe6ff" isiTinggi={0.62} tutup="#2b7bd1" label="#2b7bd1" label2="#ffffff" goyang={gw} />
        <Botol p={[0, 0, -0.445]} r={0.04} h={0.28} c="#f7a21b" tutup="#2f9a46" label="#ffffff" label2="#f05a1a" goyang={gw * 1.2} />
        <Botol p={[0, 0, -0.35]} r={0.04} h={0.3} c="#cfead2" op={0.4} isi="#5bb84f" isiTinggi={0.8} tutup="#1f6e2c" label="#c3262e" label2="#ffd23f" goyang={gw * 0.9} />
        <Botol p={[0, 0, -0.255]} r={0.042} h={0.25} c="#fafaf7" jenis="susu" tutup="#2a5fc0" label="#2a5fc0" label2="#ffffff" goyang={gw * 1.1} />
        <Botol p={[0, 0, -0.165]} r={0.032} h={0.24} c="#6a3c1e" op={0.75} jenis="kaca" tutup="#e8c13a" label="#f3e2b8" goyang={gw * 1.3} />
        <Botol p={[-0.01, 0, -0.1]} r={0.022} h={0.2} c="#5b2a12" op={0.85} jenis="kaca" tutup="#d11f1f" label="#ffe9a8" label2="#d11f1f" goyang={gw * 1.4} />
      </group>
      {/* ---- bak 2: toples & saus ---- */}
      <BakPintu y={0.53} tinggiPagar={0.085} warna="#cfe8d8" />
      <group position={[-0.085, 0.532, 0]}>
        <Toples p={[0, 0, -0.55]} r={0.036} h={0.1} isi="#b3122a" tutup="#d8d8d8" label="#fff1d6" goyang={gw} />
        <Toples p={[0, 0, -0.465]} r={0.034} h={0.12} isi="#7fa13a" tutup="#2f6f2f" label="#e9f2d0" goyang={gw * 1.2} />
        <Botol p={[0, 0, -0.38]} r={0.028} h={0.16} c="#e7342a" jenis="saus" tutup="#2b2b2b" label="#ffffff" label2="#2a8a3a" goyang={gw * 1.1} />
        <Botol p={[0, 0, -0.31]} r={0.028} h={0.15} c="#f7efc9" jenis="saus" tutup="#e1252d" label="#2f6fd0" goyang={gw} />
        <Toples p={[0, 0, -0.235]} r={0.04} h={0.09} isi="#5a3b22" tutup="#c9302c" label="#f6d56b" goyang={gw * 0.8} />
        <Botol p={[0, 0, -0.15]} r={0.024} h={0.17} c="#2a1a10" op={0.85} jenis="kaca" tutup="#f2f2f2" label="#ffd84a" label2="#c31f1f" goyang={gw * 1.3} />
      </group>
      {/* ---- bak 3: rak telur ---- */}
      <BakPintu y={0.76} tinggiPagar={0.05} warna="#f0e3c8" />
      <group position={[-0.085, 0.76, -0.34]}>
        {/* cetakan telur */}
        <K p={[0, 0.012, 0]} s={[0.1, 0.02, 0.48]} c={LINER[0]} r={0.4} />
        {Array.from({ length: 12 }).map((_, i) => {
          const baris = i % 2, kol = Math.floor(i / 2);
          const ada = i !== 7 && i !== 10;
          return (
            <group key={i} position={[baris ? -0.024 : 0.024, 0.022, -0.2 + kol * 0.08]}>
              <S p={[0, 0, 0]} r={0.022} rb={0.016} h={0.012} c={LINER[3]} rr={0.45} seg={16} />
              {ada && <B p={[0, 0.026, 0]} r={0.021} sc={[1, 1.3, 1]} rot={[gw * 0.5, 0, 0]} c={['#e9c9a3', '#f1d9bb', '#dfbb92', '#f6e6cf'][i % 4]} rr={0.55} seg={18} />}
            </group>
          );
        })}
      </group>
      {/* ---- bak 4: kotak mentega bertutup ---- */}
      <group position={[-0.085, 0.95, -0.34]}>
        <K p={[0, 0.0, 0]} s={[0.104, 0.008, 0.52]} c={LINER[1]} r={0.45} />
        <K p={[-0.05, 0.045, 0]} s={[0.006, 0.09, 0.52]} c={LINER[0]} r={0.4} />
        {[-1, 1].map((s) => <K key={s} p={[0, 0.045, s * 0.257]} s={[0.104, 0.09, 0.006]} c={LINER[2]} r={0.45} />)}
        <Teks t="DAIRY" p={[-0.054, 0.05, 0]} d={0.0035} c="#8fa0b0" />
        {/* tutup bening yang sedikit terangkat saat pintu bergoyang */}
        <group position={[0.045, 0.092, 0]} rotation={[0, 0, Math.max(0, gw) * 1.2]}>
          <K p={[-0.05, 0.0, 0]} s={[0.104, 0.006, 0.52]} c="#d8eef8" op={0.45} r={0.1} />
          <K p={[-0.1, -0.006, 0]} s={[0.008, 0.01, 0.2]} c={LINER[0]} r={0.4} />
        </group>
        <KotakMentega p={[0.0, 0.004, -0.13]} c="#f4cf3e" />
        <K p={[0.0, 0.02, 0.1]} s={[0.07, 0.03, 0.12]} c="#f7e68a" r={0.6} />
        <K p={[0.0, 0.036, 0.1]} s={[0.072, 0.004, 0.122]} c="#cdd6dc" m={0.6} r={0.3} tipis />
      </group>
      {/* bayangan rongga gagang di sisi dalam (engsel bawah) */}
      <K p={[0.01, YK[0] - 0.004, -0.03]} s={[0.05, 0.008, 0.05]} c={HITAM[1]} r={0.5} />
    </group>
  );
};

const PintuFreezer = ({ badan, frame, malam }) => {
  const H = YZ[1] - YZ[0], yc = (YZ[0] + YZ[1]) / 2;
  return (
    <group position={[XF, 0, W / 2]}>
      <MukaX p={[DT / 2, yc, -W / 2]}>
        <PanelBulat w={W - 0.004} h={H} d={DT} r={0.018} bv={0.009} c={nada(badan, 0.015)} rr={0.32} m={0.45} />
      </MukaX>
      <MukaX p={[DT + 0.0005, 0, 0]}>
        <SeratLogam w={W} y0={YZ[0] + 0.03} y1={YZ[1] - 0.03} badan={badan} seed={41} />
        <Gagang u={0.625} y0={1.22} y1={1.42} />
        {/* lencana merek */}
        <group position={[0.34, 1.625, 0]}>
          <PanelBulat p={[0, 0, 0.002]} w={0.16} h={0.03} d={0.004} r={0.012} bv={0.0015} c={KROM[0]} m={0.85} rr={0.2} />
          <Teks t="DINGINA" p={[0, -0.001, 0.004]} d={0.0032} c="#1f2a3a" />
        </group>
        <LayarSuhu p={[0.32, 1.48, 0.003]} frame={frame} malam={malam} />
        {/* brosur pesan-antar dengan magnet */}
        <group position={[0.15, 1.33, 0]} rotation={[0, 0, 0.08]}>
          <K p={[0, 0, 0.0006]} s={[0.09, 0.12, 0.001]} c="#ffd23c" r={0.85} />
          <K p={[0, 0.04, 0.0012]} s={[0.08, 0.025, 0.0008]} c="#d72d2d" tipis />
          <Teks t="PIZA" p={[0, 0.04, 0.0016]} d={0.003} c="#ffffff" />
          <S p={[0, 0.0, 0.0012]} rot={[Math.PI / 2, 0, 0]} r={0.02} h={0.0008} c="#e9a23b" tipis />
          {[0, 1, 2, 3, 4].map((i) => <S key={i} p={[Math.cos(i * 1.3) * 0.011, Math.sin(i * 1.3) * 0.011, 0.0016]} rot={[Math.PI / 2, 0, 0]} r={0.0035} h={0.0008} c="#c62828" tipis />)}
          <Teks t="0812" p={[0, -0.04, 0.0016]} d={0.0025} c="#1d1d1d" />
          <Magnet p={[0, 0.058, 0]} c="#3bb34a" r={0.011} />
        </group>
        {/* sedikit embun beku di tepi bawah */}
        {[0, 1, 2, 3, 4, 5].map((i) => <B key={'e' + i} p={[0.08 + i * 0.1, YZ[0] + 0.02, 0.0004]} r={0.012 + acak(i) * 0.01} sc={[1.6, 0.5, 0.05]} c="#e9f4f8" op={0.45} tipis />)}
      </MukaX>
    </group>
  );
};

/* ================== KABIN LUAR ================== */
const Kabin = ({ badan, lampu }) => {
  const sisi = nada(badan, -0.02);
  return (
    <group>
      {/* dinding samping */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <K p={[(XB + XF) / 2, (0.025 + ATAS) / 2, s * (W / 2 - T / 2)]} s={[XF - XB, ATAS - 0.025, T]} c={sisi} r={0.4} m={0.35} />
          {/* tepi lengkung depan & belakang (tekukan pelat) */}
          {[XF - 0.006, XB + 0.006].map((x, i) => (
            <S key={i} p={[x, (0.025 + ATAS) / 2, s * (W / 2 - 0.006)]} r={0.007} h={ATAS - 0.03} c={nada(badan, 0.04)} m={0.4} rr={0.35} seg={12} />
          ))}
          {/* kilap memanjang */}
          {[0, 1, 2].map((i) => (
            <K key={'k' + i} p={[-0.2 + i * 0.22, 0.95 + (acak(i + s) - 0.5) * 0.3, s * (W / 2 + 0.0006)]} s={[0.02 + acak(i + 3) * 0.03, 1.1 + acak(i) * 0.3, 0.001]} c={nada(badan, 0.05)} r={0.3} m={0.4} tipis />
          ))}
          {/* goresan & noda dekat lantai */}
          {[0, 1, 2, 3].map((i) => (
            <K key={'n' + i} p={[-0.25 + acak(i * 3 + s + 10) * 0.5, 0.06 + acak(i + s + 20) * 0.15, s * (W / 2 + 0.0007)]} rot={[0, 0, (acak(i + 30) - 0.5) * 0.6]}
              s={[0.02 + acak(i + 40) * 0.04, 0.003, 0.001]} c={nada(badan, -0.14)} tipis />
          ))}
          {/* lubang ventilasi kecil di bawah samping */}
          {Array.from({ length: 6 }).map((_, i) => (
            <K key={'vv' + i} p={[-0.25 + i * 0.03, 0.05, s * (W / 2 + 0.0008)]} s={[0.012, 0.03, 0.001]} c={HITAM[2]} tipis />
          ))}
        </group>
      ))}
      {/* atap */}
      <K p={[(XB + XF) / 2, ATAS - 0.02, 0]} s={[XF - XB, 0.04, W - 0.004]} c={nada(badan, 0.01)} r={0.4} m={0.35} />
      <S p={[XF - 0.006, ATAS - 0.006, 0]} rot={[Math.PI / 2, 0, 0]} r={0.007} h={W - 0.01} c={nada(badan, 0.04)} m={0.4} rr={0.35} seg={12} />
      {/* sekat tengah (mullion) dengan pipa pemanas anti-embun */}
      <K p={[(XB + XF) / 2, 1.18, 0]} s={[XF - XB, 0.08, 2 * ZI]} c={LINER[3]} r={0.45} />
      <K p={[XF - 0.002, 1.18, 0]} s={[0.006, 0.07, 2 * ZI]} c={nada(badan, 0.02)} m={0.4} r={0.35} />
      <K p={[XF + 0.0015, 1.18, 0]} s={[0.002, 0.01, 2 * ZI - 0.02]} c={KROM[1]} m={0.7} r={0.3} tipis />
      {/* dinding belakang */}
      <K p={[XB + T / 2, (0.27 + ATAS) / 2, 0]} s={[T, ATAS - 0.27, 2 * ZI]} c="#7d848c" r={0.6} m={0.3} />
      {/* lantai kabin kulkas */}
      <K p={[(-0.19 + XF) / 2, 0.12, 0]} s={[XF + 0.19, 0.04, 2 * ZI]} c={LINER[3]} r={0.5} />
      <K p={[XF - 0.003, 0.12, 0]} s={[0.006, 0.04, 2 * ZI]} c={nada(badan, 0.02)} m={0.4} r={0.35} />
      {/* rongga kompresor (belakang bawah) */}
      <K p={[-0.255, 0.28, 0]} s={[0.17, 0.02, 2 * ZI]} c="#5f666e" r={0.7} m={0.2} />
      <K p={[-0.18, 0.157, 0]} s={[0.02, 0.265, 2 * ZI]} c="#5f666e" r={0.7} m={0.2} />
      {/* plinth + kisi depan */}
      <K p={[0.04, 0.062, 0]} s={[0.42, 0.075, 2 * ZI]} c={HITAM[2]} r={0.7} />
      <group position={[XF - 0.018, 0.062, 0]}>
        <K s={[0.006, 0.072, 2 * ZI]} c={HITAM[1]} r={0.6} />
        {Array.from({ length: 6 }).map((_, i) => (
          <K key={i} p={[0.004, -0.028 + i * 0.011, 0]} rot={[0, 0, 0.5]} s={[0.012, 0.004, 2 * ZI - 0.03]} c={HITAM[i % 2 ? 0 : 2]} r={0.6} />
        ))}
        {/* sekrup kisi */}
        {[-1, 1].map((s) => <S key={s} p={[0.007, 0, s * 0.27]} rot={[0, 0, Math.PI / 2]} r={0.005} h={0.003} c={KROM[1]} m={0.7} tipis />)}
      </group>
      {/* ---- engsel (sisi +Z) ---- */}
      <group position={[XF, 0, W / 2]}>
        {/* engsel atas */}
        <K p={[0.01, ATAS + 0.004, -0.04]} s={[0.1, 0.008, 0.075]} c={HITAM[1]} r={0.5} />
        <PanelBulat p={[0.012, ATAS + 0.012, -0.04]} rot={[Math.PI / 2, 0, 0]} w={0.11} h={0.08} d={0.012} r={0.02} bv={0.004} c={nada(badan, 0.03)} rr={0.35} m={0.4} />
        {[-0.025, 0.02].map((x, i) => <S key={i} p={[x, ATAS + 0.019, -0.05]} r={0.005} h={0.003} c={KROM[1]} m={0.8} tipis />)}
        {/* engsel tengah */}
        <K p={[0.03, 1.1815, -0.035]} s={[0.07, 0.012, 0.07]} c={KROM[1]} m={0.75} r={0.3} />
        <S p={[0.04, 1.1815, -0.01]} r={0.007} h={0.03} c={KROM[0]} m={0.8} rr={0.25} />
        {/* engsel bawah */}
        <K p={[0.03, YK[0] - 0.006, -0.035]} s={[0.07, 0.012, 0.07]} c={KROM[1]} m={0.75} r={0.3} />
        <S p={[0.04, YK[0] - 0.003, -0.01]} r={0.007} h={0.02} c={KROM[0]} m={0.8} rr={0.25} />
      </group>
      {/* stopper pintu di sisi gagang */}
      <K p={[XF + 0.005, YK[0] - 0.006, -W / 2 + 0.03]} s={[0.012, 0.01, 0.03]} c={HITAM[0]} r={0.6} />
      {/* ---- kaki ---- */}
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* kaki penyetel depan */}
          <group position={[XF - 0.04, 0, s * 0.28]}>
            <S p={[0, 0.006, 0]} r={0.018} rb={0.02} h={0.012} c={HITAM[0]} rr={0.7} />
            <S p={[0, 0.018, 0]} r={0.006} h={0.014} c={KROM[1]} m={0.8} rr={0.3} seg={12} />
            <S p={[0, 0.024, 0]} r={0.011} h={0.006} c={HITAM[1]} rr={0.6} seg={6} />
          </group>
          {/* roda belakang */}
          <group position={[XB + 0.05, 0.016, s * 0.27]}>
            <S rot={[Math.PI / 2, 0, 0]} r={0.016} h={0.014} c={HITAM[0]} rr={0.7} />
            <S rot={[Math.PI / 2, 0, 0]} r={0.006} h={0.016} c="#8a9097" m={0.6} rr={0.4} seg={12} />
            <K p={[0, 0.012, 0]} s={[0.034, 0.008, 0.026]} c={HITAM[2]} r={0.6} />
          </group>
        </group>
      ))}
      {/* tepi depan kabin (bingkai pintu terbuka) dengan pita magnet */}
      {[-1, 1].map((s) => <K key={'f' + s} p={[XF - 0.001, (YI[0] + YI[1]) / 2, s * (ZI + T / 2)]} s={[0.004, YI[1] - YI[0], T - 0.006]} c={nada(badan, 0.03)} r={0.35} m={0.4} />)}
      <RuangDalam lampu={lampu} nyala={lampu > 0.01} />
    </group>
  );
};

/* ================== BELAKANG: kondensor, kompresor, kabel ================== */
const XKOIL = XB - 0.032;
const Belakang = () => {
  const koil = useMemo(() => {
    const path = new THREE.CurvePath();
    const za = 0.25, y0 = 0.36, dy = 0.1, n = 11;
    for (let r = 0; r < n; r++) {
      const y = y0 + r * dy, s = r % 2 ? -1 : 1;
      path.add(new THREE.LineCurve3(new THREE.Vector3(XKOIL, y, -s * za), new THREE.Vector3(XKOIL, y, s * za)));
      if (r < n - 1) {
        path.add(new THREE.CubicBezierCurve3(
          new THREE.Vector3(XKOIL, y, s * za), new THREE.Vector3(XKOIL, y, s * (za + dy * 0.66)),
          new THREE.Vector3(XKOIL, y + dy, s * (za + dy * 0.66)), new THREE.Vector3(XKOIL, y + dy, s * za)));
      }
    }
    return new THREE.TubeGeometry(path, 900, 0.0045, 6, false);
  }, []);
  const pipa = useMemo(() => {
    const mk = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 60, r, 8, false);
    return {
      masuk: mk([[-0.25, 0.2, -0.12], [-0.3, 0.215, -0.17], [-0.355, 0.24, -0.23], [XKOIL, 0.3, -0.25], [XKOIL, 0.36, -0.25]], 0.0045),
      keluar: mk([[XKOIL, 1.36, 0.25], [XKOIL - 0.002, 1.33, 0.272], [XKOIL - 0.004, 0.8, 0.275], [XKOIL, 0.34, 0.27], [-0.355, 0.25, 0.24], [-0.33, 0.24, 0.215]], 0.0035),
      hisap: mk([[-0.24, 0.215, -0.06], [-0.24, 0.25, 0.0], [-0.22, 0.262, 0.08], [-0.195, 0.262, 0.14]], 0.006),
      kapiler: mk([[-0.33, 0.165, 0.215], [-0.3, 0.12, 0.2], [-0.27, 0.2, 0.18], [-0.22, 0.24, 0.17], [-0.195, 0.24, 0.16]], 0.0018),
      kabel: mk([[-0.21, 0.12, -0.02], [-0.3, 0.1, -0.03], [-0.38, 0.06, -0.06], [-0.42, 0.012, -0.1], [-0.5, 0.009, -0.06], [-0.58, 0.009, 0.05], [-0.6, 0.009, 0.14]], 0.0045),
    };
  }, []);
  return (
    <group>
      {/* koil kondensor + kawat pendingin */}
      <mesh geometry={koil}><M c={HITAM[0]} r={0.55} m={0.3} /></mesh>
      {Array.from({ length: 18 }).map((_, i) => (
        <S key={i} p={[XKOIL - 0.0075, 0.86, -0.27 + (i / 17) * 0.54]} r={0.0016} h={1.06} c={HITAM[i % 2 ? 1 : 3]} m={0.3} rr={0.5} seg={6} tipis />
      ))}
      {/* braket pemasangan koil */}
      {[[0.36, -0.29], [0.36, 0.29], [1.36, -0.29], [1.36, 0.29]].map(([y, z], i) => (
        <group key={i}>
          <K p={[(XB + XKOIL) / 2 - 0.004, y, z]} s={[0.04, 0.03, 0.012]} c={HITAM[2]} r={0.6} />
          <S p={[XB - 0.002, y, z]} rot={[0, 0, Math.PI / 2]} r={0.005} h={0.004} c={KROM[1]} m={0.7} tipis />
        </group>
      ))}
      {/* label spesifikasi */}
      <group position={[XB - 0.001, 1.53, -0.02]} rotation={[0, -Math.PI / 2, 0]}>
        <K p={[0, 0, 0.0006]} s={[0.22, 0.13, 0.001]} c="#d6dadf" r={0.35} m={0.5} />
        <K p={[0, 0.05, 0.0012]} s={[0.21, 0.022, 0.0008]} c="#1f3f7a" tipis />
        <Teks t="DINGINA" p={[-0.06, 0.05, 0.0016]} d={0.0022} c="#ffffff" />
        <Teks t="KL-2P180" p={[0.055, 0.05, 0.0016]} d={0.0016} c="#ffffff" />
        <Coretan x={-0.03} y={0.025} lebar={0.14} baris={6} jarak={0.012} seed={70} c="#3a4350" tebal={0.003} />
        {/* kode batang */}
        {Array.from({ length: 22 }).map((_, i) => <K key={i} p={[0.065 + i * 0.0018 - 0.02, -0.02, 0.0012]} s={[acak(i + 90) > 0.5 ? 0.0012 : 0.0006, 0.04, 0.0008]} c="#111" tipis />)}
        <Teks t="220V" p={[0.07, 0.015, 0.0016]} d={0.0018} c="#d22" />
      </group>
      {/* stiker peringatan */}
      <group position={[XB - 0.001, 1.18, 0.2]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0, 0.0006]} userData={{ garisTipis: 0 }}><cylinderGeometry args={[0.03, 0.03, 0.001, 3]} /><M c="#ffd21f" /></mesh>
      </group>
      {/* bantalan jarak dinding */}
      {[-0.2, 0.2].map((z, i) => (
        <group key={'bj' + i}>
          <K p={[XB - 0.035, ATAS - 0.04, z]} s={[0.07, 0.03, 0.03]} c={HITAM[1]} r={0.7} />
          <K p={[XB - 0.072, ATAS - 0.04, z]} s={[0.008, 0.04, 0.04]} c={HITAM[0]} r={0.8} />
        </group>
      ))}
      {/* kompresor di rongga */}
      <group position={[-0.255, 0.025, -0.06]}>
        <K p={[0, 0.006, 0]} s={[0.16, 0.012, 0.22]} c={HITAM[2]} r={0.6} m={0.3} />
        {[[-0.06, -0.08], [0.06, -0.08], [-0.06, 0.08], [0.06, 0.08]].map(([x, z], i) => (
          <group key={i} position={[x, 0.02, z]}>
            <S r={0.012} h={0.016} c={HITAM[3]} rr={0.9} seg={12} />
            <S p={[0, 0.012, 0]} r={0.006} h={0.008} c={KROM[1]} m={0.7} seg={6} tipis />
          </group>
        ))}
        <Kap p={[0, 0.11, 0]} r={0.068} l={0.05} c={HITAM[0]} m={0.35} rr={0.4} />
        <To p={[0, 0.1, 0]} rot={[Math.PI / 2, 0, 0]} R={0.069} t={0.004} c={HITAM[2]} m={0.4} rr={0.4} seg={36} tipis />
        {/* kotak relay & kapasitor */}
        <K p={[0.045, 0.09, 0.07]} s={[0.04, 0.05, 0.035]} c="#30353b" r={0.6} />
        <S p={[0.03, 0.1, 0.105]} r={0.012} h={0.04} c="#e9e9e2" rr={0.5} seg={14} />
        <K p={[0.06, 0.09, 0.072]} s={[0.002, 0.03, 0.02]} c="#f2f2f2" tipis />
        {/* stiker merek kompresor */}
        <K p={[0.067, 0.14, -0.02]} s={[0.002, 0.03, 0.05]} c="#e8e8e8" tipis />
      </group>
      {/* pipa tembaga */}
      <mesh geometry={pipa.masuk}><M c={TEMBAGA[0]} m={0.8} r={0.3} /></mesh>
      <mesh geometry={pipa.keluar}><M c={TEMBAGA[1]} m={0.8} r={0.3} /></mesh>
      <mesh geometry={pipa.hisap}><M c={TEMBAGA[2]} m={0.8} r={0.3} /></mesh>
      <mesh geometry={pipa.kapiler} userData={{ garisTipis: 0 }}><M c={TEMBAGA[0]} m={0.8} r={0.3} /></mesh>
      {/* filter pengering */}
      <S p={[-0.335, 0.2, 0.215]} rot={[0, 0, 0.3]} r={0.009} h={0.09} c={TEMBAGA[2]} m={0.8} rr={0.3} seg={14} />
      {/* wadah penguapan air embun */}
      <group position={[-0.26, 0.025, 0.17]}>
        <K p={[0, 0.003, 0]} s={[0.14, 0.006, 0.12]} c="#f1f1ec" r={0.5} />
        {[[0, 0.06, 0.14, 0.004], [0, -0.06, 0.14, 0.004]].map(([x, z, a, b], i) => <K key={i} p={[x, 0.025, z]} s={[a, 0.045, b]} c="#e9e9e2" r={0.5} />)}
        {[-1, 1].map((s) => <K key={s} p={[s * 0.07, 0.025, 0]} s={[0.004, 0.045, 0.12]} c="#e9e9e2" r={0.5} />)}
        <K p={[0, 0.02, 0]} s={[0.132, 0.002, 0.112]} c="#9fd3ea" r={0.1} op={0.6} />
      </group>
      {/* kabel daya + steker */}
      <mesh geometry={pipa.kabel}><M c={HITAM[0]} r={0.7} /></mesh>
      <group position={[-0.6, 0.016, 0.16]} rotation={[0, -0.3, 0]}>
        <K p={[0, 0, 0.02]} s={[0.035, 0.028, 0.05]} c={HITAM[1]} r={0.6} />
        {[0, 1, 2, 3].map((i) => <K key={i} p={[0, 0, 0.0 + i * 0.01]} s={[0.037, 0.03, 0.003]} c={HITAM[0]} r={0.7} tipis />)}
        <S p={[0, 0, 0.06]} rot={[Math.PI / 2, 0, 0]} r={0.022} h={0.018} c={HITAM[2]} r2={0.6} />
        {[-1, 1].map((s) => <S key={s} p={[s * 0.009, 0, 0.08]} rot={[Math.PI / 2, 0, 0]} r={0.0024} h={0.02} c={KROM[1]} m={0.85} rr={0.25} seg={10} />)}
      </group>
    </group>
  );
};

/* ================== HIASAN LUAR SAMPING & ATAS ================== */
/* kalender bermagnet di sisi +Z */
const Kalender = () => (
  <group position={[-0.06, 1.1, W / 2 + 0.001]}>
    <K p={[0, 0, 0.0006]} s={[0.22, 0.32, 0.001]} c="#fdfdf9" r={0.9} />
    {/* gambar pemandangan */}
    <K p={[0, 0.1, 0.0012]} s={[0.2, 0.1, 0.0008]} c="#8ec9f0" tipis />
    <K p={[0, 0.07, 0.0016]} s={[0.2, 0.04, 0.0008]} c="#4f9e45" tipis />
    {[-0.05, 0.03].map((x, i) => (
      <mesh key={i} position={[x, 0.09 + i * 0.006, 0.0014]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.6]} userData={{ garisTipis: 0 }}>
        <cylinderGeometry args={[0.05 - i * 0.012, 0.05 - i * 0.012, 0.0008, 3]} /><M c={i ? '#5c7f9c' : '#6d8fab'} />
      </mesh>
    ))}
    <S p={[0.07, 0.125, 0.0016]} rot={[Math.PI / 2, 0, 0]} r={0.011} h={0.0008} c="#ffd34a" tipis />
    {/* judul bulan */}
    <K p={[0, 0.032, 0.0012]} s={[0.2, 0.024, 0.0008]} c="#c62f2f" tipis />
    <Teks t="NOVEMBER" p={[0, 0.032, 0.0016]} d={0.0022} c="#ffffff" />
    {/* kisi tanggal 7x5 */}
    {Array.from({ length: 35 }).map((_, i) => {
      const kol = i % 7, bar = Math.floor(i / 7);
      const x = -0.087 + kol * 0.029, y = 0.0 - bar * 0.028;
      const minggu = kol === 0;
      const tanda = i === 9 || i === 23;
      return (
        <group key={i}>
          <K p={[x, y, 0.0012]} s={[0.026, 0.025, 0.0008]} c={minggu ? '#fde7e7' : '#f3f3ee'} tipis />
          <K p={[x - 0.006, y + 0.006, 0.0016]} s={[0.007, 0.004, 0.0006]} c={minggu ? '#c62f2f' : '#4a4f57'} tipis />
          {tanda && <To p={[x, y, 0.0018]} R={0.011} t={0.0012} c="#e0251b" tipis seg={20} />}
        </group>
      );
    })}
    {/* penjepit magnet di atas */}
    <K p={[0, 0.165, 0.004]} s={[0.12, 0.018, 0.008]} c="#2c2f34" r={0.5} />
    <S p={[0, 0.172, 0.0035]} rot={[Math.PI / 2, 0, 0]} r={0.003} h={0.006} c={KROM[0]} m={0.7} tipis />
  </group>
);

/* tisu dapur bermagnet + kantong plastik di sisi -Z */
const SisiKiri = ({ frame }) => {
  const ayun = Math.sin(frame / 17) * 0.03;
  return (
    <group position={[0, 0, -W / 2 - 0.001]} rotation={[0, Math.PI, 0]}>
      {/* dudukan tisu gulung */}
      <group position={[0.06, 1.38, 0]}>
        <K p={[0, 0, 0.004]} s={[0.3, 0.035, 0.008]} c="#e8e8e3" r={0.4} />
        {[-1, 1].map((s) => <K key={s} p={[s * 0.145, -0.025, 0.04]} s={[0.008, 0.06, 0.075]} c="#dcdcd5" r={0.4} />)}
        <S p={[0, -0.04, 0.065]} rot={[0, 0, Math.PI / 2]} r={0.056} h={0.27} c="#fbfbf7" rr={0.95} seg={32} />
        <S p={[0, -0.04, 0.065]} rot={[0, 0, Math.PI / 2]} r={0.018} h={0.274} c="#b99470" rr={0.9} seg={16} />
        {/* lembar menjuntai, sedikit bergoyang */}
        <group position={[0, -0.04, 0.121]} rotation={[ayun, 0, 0]}>
          <K p={[0, -0.07, 0]} s={[0.26, 0.14, 0.002]} c="#fdfdf9" r={0.95} />
          {[0, 1, 2].map((i) => <K key={i} p={[-0.08 + i * 0.08, -0.07, 0.0015]} s={[0.04, 0.03, 0.0005]} c="#bfe3d3" tipis />)}
          <K p={[0, -0.1, 0.0012]} s={[0.26, 0.0015, 0.0005]} c="#d9d9d2" tipis />
        </group>
      </group>
      {/* kait magnet + kantong kresek berisi kantong */}
      <group position={[-0.12, 0.9, 0]}>
        <S p={[0, 0, 0.005]} rot={[Math.PI / 2, 0, 0]} r={0.016} h={0.01} c="#2f78d6" rr={0.3} />
        <To p={[0, -0.022, 0.02]} rot={[0, Math.PI / 2, 0]} R={0.013} t={0.0025} arc={Math.PI * 1.3} c={KROM[0]} m={0.8} />
        <group position={[0, -0.03, 0.03]} rotation={[ayun * 0.6, 0, ayun]}>
          <To p={[0, -0.01, 0]} rot={[0, 0, 0]} R={0.02} t={0.004} arc={Math.PI} c="#e5e9ec" rr={0.6} />
          <B p={[0, -0.14, 0.02]} r={0.1} sc={[0.85, 1.15, 0.55]} c="#eef1f3" rr={0.55} op={0.92} />
          <B p={[-0.02, -0.17, 0.06]} r={0.05} sc={[1, 0.8, 0.5]} c="#df4a3f" rr={0.55} />
          <B p={[0.03, -0.12, 0.065]} r={0.04} sc={[1, 0.8, 0.5]} c="#3a8fd8" rr={0.55} />
          {[0, 1, 2].map((i) => <K key={i} p={[-0.04 + i * 0.04, -0.06, 0.055]} rot={[0, 0, (i - 1) * 0.3]} s={[0.004, 0.08, 0.002]} c="#d6dadd" tipis />)}
        </group>
      </group>
      {/* stiker kecil "JANGAN DIBUKA LAMA" */}
      <group position={[0.05, 0.62, 0]}>
        <K p={[0, 0, 0.0006]} s={[0.16, 0.05, 0.001]} c="#fff4c2" r={0.8} />
        <Teks t="TUTUP RAPAT" p={[0, 0.002, 0.0012]} d={0.0022} c="#b0261c" />
      </group>
    </group>
  );
};

/* keranjang buah anyaman & kotak tisu di atas kulkas */
const HiasanAtas = () => {
  const keranjang = useMemo(() => new THREE.LatheGeometry(
    [[0, 0.004], [0.09, 0.0], [0.1, 0.01], [0.13, 0.08], [0.125, 0.082], [0.094, 0.014], [0, 0.014]].map(([x, y]) => new THREE.Vector2(x, y)), 36), []);
  return (
    <group position={[0, ATAS, 0]}>
      {/* taplak renda */}
      <S p={[-0.05, 0.0015, 0.1]} r={0.16} h={0.003} c="#f6f0e2" rr={0.95} seg={40} />
      {Array.from({ length: 20 }).map((_, i) => {
        const a = (i / 20) * Math.PI * 2;
        return <S key={i} p={[-0.05 + Math.cos(a) * 0.165, 0.0015, 0.1 + Math.sin(a) * 0.165]} r={0.012} h={0.003} c="#f1e9d6" rr={0.95} seg={10} tipis />;
      })}
      {/* keranjang */}
      <group position={[-0.05, 0.003, 0.1]}>
        <mesh geometry={keranjang}><M c="#b98745" r={0.9} sisi /></mesh>
        {Array.from({ length: 24 }).map((_, i) => {
          const a = (i / 24) * Math.PI * 2;
          return <K key={i} p={[Math.cos(a) * 0.116, 0.045, Math.sin(a) * 0.116]} rot={[0, -a, -0.42 * 0]} s={[0.004, 0.075, 0.012]} c={['#a8763a', '#c49352', '#9b6b33'][i % 3]} r={0.9} />;
        })}
        {[0.025, 0.05, 0.072].map((y, i) => <To key={'r' + i} p={[0, y, 0]} rot={[Math.PI / 2, 0, 0]} R={0.1 + y * 0.42} t={0.0045} c={['#c99b5a', '#a7773d', '#d1a565'][i]} rr={0.9} seg={36} />)}
        <To p={[0, 0.082, 0]} rot={[Math.PI / 2, 0, 0]} R={0.13} t={0.007} c="#9b6b33" rr={0.9} seg={36} />
        {/* jeruk */}
        {[[-0.04, 0.05, 0.03], [0.04, 0.05, 0.02], [0.0, 0.05, -0.05], [0.0, 0.1, 0.0], [0.06, 0.06, -0.05]].map(([x, y, z], i) => (
          <group key={'j' + i} position={[x, y, z]}>
            <B r={0.036} c={['#f59a1b', '#f3a12a', '#ec8d14', '#f7aa35', '#e98a10'][i]} rr={0.7} />
            <B p={[0, 0.034, 0]} r={0.004} c="#4d6e24" tipis />
          </group>
        ))}
        {/* pisang setandan */}
        <group position={[-0.03, 0.11, 0.01]} rotation={[0.2, 0.6, 0]}>
          {[0, 1, 2, 3].map((i) => (
            <To key={i} p={[0, 0, (i - 1.5) * 0.024]} rot={[0, 0, Math.PI * 1.05 + i * 0.05]} R={0.1} t={0.016} arc={Math.PI * 0.45} c={['#f3d23b', '#efcb2e', '#f6da4f', '#e9c428'][i]} rr={0.55} seg={20} />
          ))}
          <S p={[-0.005, 0.098, 0]} rot={[0.0, 0, 0.3]} r={0.008} h={0.04} c="#6b8a2a" />
        </group>
      </group>
      {/* kotak tisu */}
      <group position={[-0.12, 0, -0.19]} rotation={[0, 0.15, 0]}>
        <K p={[0, 0.045, 0]} s={[0.24, 0.09, 0.12]} c="#7cc0e8" r={0.7} />
        {[-0.08, -0.04, 0, 0.04, 0.08].map((x, i) => <K key={i} p={[x, 0.045, 0.0605]} s={[0.012, 0.088, 0.001]} c="#ffffff" tipis />)}
        {[-0.08, -0.04, 0, 0.04, 0.08].map((x, i) => <K key={'b' + i} p={[x, 0.045, -0.0605]} s={[0.012, 0.088, 0.001]} c="#ffffff" tipis />)}
        <K p={[0, 0.0905, 0]} s={[0.15, 0.001, 0.04]} c="#4a90bd" tipis />
        <mesh position={[0, 0.115, 0]} rotation={[0, 0, 0.1]} scale={[1, 1.3, 0.35]}>
          <sphereGeometry args={[0.04, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c="#ffffff" r={0.95} sisi />
        </mesh>
      </group>
      {/* debu tipis di atap belakang */}
      {[0, 1, 2, 3].map((i) => <K key={'d' + i} p={[-0.28 + acak(i) * 0.05, 0.0006, -0.25 + i * 0.16]} s={[0.05, 0.001, 0.08]} c="#a9aea9" op={0.35} tipis />)}
    </group>
  );
};

/* kabut dingin yang mengalir keluar saat pintu terbuka */
const Kabut = ({ frame, fps, kuat }) => {
  if (kuat < 0.15) return null;
  return (
    <group>
      {Array.from({ length: 14 }).map((_, i) => {
        const p = ((frame / fps) * 0.45 + acak(i)) % 1;
        const r = 0.035 + p * 0.07;
        const y = Math.max(r * 0.4, 0.16 + acak(i + 5) * 0.4 - p * 0.3);
        return (
          <mesh key={i} position={[XF + 0.04 + p * 0.35, y, -0.24 + acak(i + 9) * 0.46]} scale={[1.4, 0.6, 1]} userData={{ tetapMaterial: true }}>
            <sphereGeometry args={[r, 14, 10]} />
            <meshBasicMaterial color="#eef8ff" transparent opacity={kuat * Math.sin(p * Math.PI) * 0.2} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ================== KOMPONEN UTAMA ================== */
export default function Kulkas(props) {
  const frame = props.frame || 0;
  const fps = props.fps || 30;
  const durasi = props.durasi || fps * 6;
  const badan = props.warna || '#c3c9cf';
  const paksa = props.buka;

  // posisi pintu bawah (0 = tutup, 1 = terbuka ±108°) — deterministik dari frame
  const bukaDi = (f) => {
    if (paksa != null) return typeof paksa === 'boolean' ? (paksa ? 1 : 0) : klem(+paksa || 0);
    const t = f / fps;
    const buka = t <= 0.8 ? 0 : keluarLentur((t - 0.8) / 0.75);
    const lama = durasi / fps;
    const tutup = lama > 4 ? halus((t - (lama - 1.5)) / 0.8) : 0;
    return buka * (1 - tutup);
  };
  const b = bukaDi(frame);
  const sudut = b * 1.88;

  // isi rak pintu bergoyang mengikuti percepatan pintu (konvolusi kecepatan dengan sinus teredam)
  let wob = 0;
  for (let k = 0; k < 30; k++) {
    const v = bukaDi(frame - k) - bukaDi(frame - k - 1);
    wob += v * Math.exp(-k / 7) * Math.sin(k * 0.8 + 0.4);
  }
  wob = klem(wob * 3.5, -0.18, 0.18);

  // lampu dalam menyala saat pintu terbuka (berkedip sebentar saat baru menyala)
  const nyala = b > 0.04;
  let kedip = 1;
  if (paksa == null) {
    const k = frame - Math.round(0.86 * fps);
    const pola = [1, 0.25, 0.9, 0.35, 1, 0.8];
    if (k >= 0 && k < pola.length) kedip = pola[k];
  }
  const lampu = nyala ? kedip * (props.malam ? 1.3 : 1) : 0;

  return (
    <group>
      {/* bayangan kontak */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0012, 0]} userData={{ tetapMaterial: true }}>
        <planeGeometry args={[0.78, 0.76]} /><meshBasicMaterial color="#000000" transparent opacity={0.18} depthWrite={false} />
      </mesh>
      {/* pantulan cahaya kulkas di lantai saat terbuka */}
      {lampu > 0.01 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[XF + 0.35, 0.0016, 0]} userData={{ tetapMaterial: true }}>
          <circleGeometry args={[0.35, 32]} /><meshBasicMaterial color="#fff3c8" transparent opacity={0.12 * lampu} depthWrite={false} />
        </mesh>
      )}

      <Kabin badan={badan} lampu={lampu} />
      <Belakang />
      <Kalender />
      <SisiKiri frame={frame} />
      <HiasanAtas />
      <PintuFreezer badan={badan} frame={frame} malam={props.malam} />
      <PintuKulkas sudut={sudut} badan={badan} frame={frame} wob={wob} lampu={lampu} />
      <Kabut frame={frame} fps={fps} kuat={b} />
    </group>
  );
}
