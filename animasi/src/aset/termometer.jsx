import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Termometer peraga raksasa (±1,17 m) bergaya termometer taman/stasiun cuaca, merek fiktif "STASIUN KUTUB".
 *
 * Acuan benda nyata:
 *  - papan kayu berbingkai dengan pelat email putih bercetak skala, disekrup kuningan
 *  - pipa kaca kapiler dengan reservoir (bola) di bawah, dijepit klem kuningan; cairan alkohol diwarnai BIRU
 *  - skala Celsius +30 … -30, garis tiap 2°, angka tiap 10°, garis 0 tebal, daerah beku diberi warna es
 *  - atap kecil pelindung, dua tiang, dudukan balok kayu berkaki, papan keterangan "DI BAWAH 0°C"
 *  - cuaca dingin: salju di atap & dudukan, tetes es, bunga es di pelat, kerikil
 *
 * Dua muka identik: muka utama menghadap +X, muka kedua -X (tetap terbaca dari kedua sisi).
 * Gerak (deterministik dari frame): cairan turun dari +16° ke -18°, penunjuk geser ikut turun, bunga es tumbuh
 * setelah lewat 0°, serpih salju jatuh, tetes air menitik dari tetes es, papan gantung kecil berayun.
 * Props: warna (warna cairan, bawaan biru), malam, frame, fps, durasi.
 */
export const meta = {
  nama: 'termometer',
  jenis: 'properti',
  keterangan: 'termometer peraga besar ±1 m bercairan biru yang turun di bawah garis 0, skala angka, papan DI BAWAH 0°C, salju & es',
  ukuran: 1.19,
};

const PI = Math.PI;
const acak = (i) => { const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const halus = (p) => p * p * (3 - 2 * p);

/* ---------- palet ---------- */
const KAYU = ['#8a5a33', '#9c6b3f', '#7a4c2a', '#a87a4c', '#6b4224', '#93623a'];
const SERAT = ['#5a361c', '#b98d5e', '#4c2e18'];
const KUNINGAN = ['#c9a24a', '#e0bd66', '#a98536', '#8f6f2a'];
const EMAIL = '#f6f3e8';
const NAVY = '#14233f';
const ES = ['#d8eefb', '#c3e3f7', '#eaf7ff', '#aed6f2'];
const SALJU = ['#f7fbff', '#e8f1fa', '#ffffff', '#dbe8f5'];
const BATU = ['#8b9098', '#6f747d', '#a3a8af', '#7d756c'];

/* ---------- tata letak (meter; koordinat lokal: muka ke +Z) ---------- */
const T_MIN = -30, T_MAKS = 30;
const Y_MIN = 0.385, Y_MAKS = 0.945;
const yT = (t) => Y_MIN + ((t - T_MIN) / (T_MAKS - T_MIN)) * (Y_MAKS - Y_MIN);
const Y_BOLA = 0.292;
const Y_PUNCAK_PIPA = 0.99;
const ZP = 0.036;     // permukaan pelat email
const ZC = ZP + 0.0014; // cetakan
const ZT = 0.055;     // sumbu pipa kaca (rapat ke pelat supaya tidak menutupi angka)
const LEBAR = 1.2;    // pengali lebar badan; pipa kaca diskalakan balik supaya tetap bulat

/* ================= bahan & bentuk dasar ================= */
/* kekuatan pendar dilebur ke warna emissive: gaya toon/clay hanya menyalin warnanya, bukan emissiveIntensity */
const pendar = (e, ei) => (e ? `#${new THREE.Color(e).multiplyScalar(Math.min(1, ei)).getHexString()}` : '#000000');

const M = ({ c, r = 0.65, m = 0, e, ei = 0.4, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={pendar(e, ei)}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null} />
);

const Kotak = ({ p, s, c, rot, ...m }) => (
  <mesh position={p} rotation={rot}><boxGeometry args={s} /><M c={c} {...m} /></mesh>
);

const Bola = ({ p, r, c, s, seg = 14, ...m }) => (
  <mesh position={p} scale={s}><sphereGeometry args={[r, seg, Math.max(8, seg - 4)]} /><M c={c} {...m} /></mesh>
);

const Silinder = ({ p, r, r2, h, c, rot, seg = 24, ...m }) => (
  <mesh position={p} rotation={rot}><cylinderGeometry args={[r, r2 ?? r, h, seg]} /><M c={c} {...m} /></mesh>
);

/* balok bertepi bevel */
const Balok = ({ p, w, h, d, c, rot, b = 0.006, ...m }) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    const x = w / 2 - b, y = h / 2 - b;
    s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0005, d - 2 * b), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2 });
    g.center();
    return g;
  }, [w, h, d, b]);
  return <mesh position={p} rotation={rot} geometry={geo}><M c={c} {...m} /></mesh>;
};

/* sekrup kuningan berkepala belah (menghadap +Z) */
const Sekrup = ({ p, i = 0, r = 0.007 }) => (
  <group position={p}>
    <Silinder p={[0, 0, 0]} r={r * 1.25} h={0.002} c={KUNINGAN[3]} rot={[PI / 2, 0, 0]} seg={16} m={0.4} r2={r * 1.25} />
    <Bola p={[0, 0, 0.001]} r={r} s={[1, 1, 0.55]} c={KUNINGAN[i % 3]} m={0.5} />
    <Kotak p={[0, 0, 0.001 + r * 0.55]} s={[r * 1.4, r * 0.24, 0.001]} c="#4a3812" rot={[0, 0, acak(i + 7) * PI]} />
  </group>
);

/* ================= huruf garis (kisi 4 x 6) ================= */
const O8 = [[1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0]];
const GLIF = {
  A: [4, [[[0, 0], [0, 4], [2, 6], [4, 4], [4, 0]], [[0, 2.5], [4, 2.5]]]],
  B: [4, [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]], [[3, 3], [4, 2], [4, 1], [3, 0], [0, 0]]]],
  C: [4, [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1]]]],
  D: [4, [[[0, 0], [0, 6], [2.5, 6], [4, 4.5], [4, 1.5], [2.5, 0], [0, 0]]]],
  E: [3.5, [[[3.5, 6], [0, 6], [0, 0], [3.5, 0]], [[0, 3], [2.8, 3]]]],
  H: [4, [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]]],
  I: [1, [[[0.5, 0], [0.5, 6]]]],
  K: [4, [[[0, 0], [0, 6]], [[4, 6], [0, 2.4]], [[1.4, 3.6], [4, 0]]]],
  N: [4, [[[0, 0], [0, 6], [4, 0], [4, 6]]]],
  S: [4, [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 4], [1, 3], [3, 3], [4, 2], [4, 1], [3, 0], [1, 0], [0, 1]]]],
  T: [4, [[[0, 6], [4, 6]], [[2, 6], [2, 0]]]],
  U: [4, [[[0, 6], [0, 1], [1, 0], [3, 0], [4, 1], [4, 6]]]],
  W: [5.4, [[[0, 6], [1.2, 0], [2.7, 4], [4.2, 0], [5.4, 6]]]],
  P: [4, [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]]]],
  0: [4, [O8]],
  1: [2.4, [[[0, 4.6], [1.6, 6], [1.6, 0]]]],
  2: [4, [[[0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [0, 0], [4, 0]]]],
  3: [4, [[[0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3], [1.4, 3]], [[3, 3], [4, 2], [4, 1], [3, 0], [1, 0], [0, 1]]]],
  '-': [2.6, [[[0, 3], [2.6, 3]]]],
  '+': [3, [[[0, 3], [3, 3]], [[1.5, 1.5], [1.5, 4.5]]]],
  '°': [2, [[[0.5, 4], [1.5, 4], [2, 4.5], [2, 5.5], [1.5, 6], [0.5, 6], [0, 5.5], [0, 4.5], [0.5, 4]]]],
  ' ': [1.8, []],
};

const Teks = ({ t, p, h, c = NAVY, tebal = 0.14, d = 0.0022, rata = 'tengah', e, ei }) => {
  const kar = t.split('').filter((k) => GLIF[k]);
  const sela = 1.7;
  const total = kar.reduce((n, k) => n + GLIF[k][0] + sela, 0) - sela;
  const u = h / 6;
  const w = h * tebal;
  let x = rata === 'kanan' ? -total : rata === 'kiri' ? 0 : -total / 2;
  const isi = [];
  kar.forEach((k, ik) => {
    GLIF[k][1].forEach((garis, ig) => {
      garis.forEach((pt, j) => {
        const ax = (x + pt[0]) * u, ay = (pt[1] - 3) * u;
        isi.push(
          <mesh key={`${ik}-${ig}-${j}t`} position={[ax, ay, 0]} rotation={[PI / 2, 0, 0]}>
            <cylinderGeometry args={[w / 2, w / 2, d, 10]} /><M c={c} e={e} ei={ei} />
          </mesh>
        );
        if (j === garis.length - 1) return;
        const bx = (x + garis[j + 1][0]) * u, by = (garis[j + 1][1] - 3) * u;
        isi.push(
          <mesh key={`${ik}-${ig}-${j}g`} position={[(ax + bx) / 2, (ay + by) / 2, 0]} rotation={[0, 0, Math.atan2(by - ay, bx - ax)]}>
            <boxGeometry args={[Math.hypot(bx - ax, by - ay), w, d * 0.96]} /><M c={c} e={e} ei={ei} />
          </mesh>
        );
      });
    });
    x += GLIF[k][0] + sela;
  });
  return <group position={p}>{isi}</group>;
};

/* kepingan salju 6 lengan */
const Keping = ({ p, r, c = '#2f79c9', rot = 0, d = 0.0016, e }) => (
  <group position={p} rotation={[0, 0, rot]}>
    {[0, 1, 2].map((k) => (
      <group key={k} rotation={[0, 0, (k * PI) / 3]}>
        <Kotak p={[0, 0, 0]} s={[r * 2, r * 0.14, d]} c={c} e={e} />
        {[-1, 1].map((s) => [-1, 1].map((q) => (
          <Kotak key={`${s}${q}`} p={[s * r * 0.64, q * r * 0.14, 0]} s={[r * 0.4, r * 0.11, d]} c={c} rot={[0, 0, s * q * 0.8]} e={e} />
        )))}
      </group>
    ))}
    <Silinder p={[0, 0, 0]} r={r * 0.2} h={d * 1.2} c={c} rot={[PI / 2, 0, 0]} seg={6} />
  </group>
);

/* tetes es runcing menggantung dari titik p */
const TetesEs = ({ p, panjang, r = 0.006 }) => (
  <group position={p}>
    <mesh position={[0, -panjang / 2, 0]} rotation={[PI, 0, 0]}>
      <coneGeometry args={[r, panjang, 9]} /><M c={ES[2]} r={0.12} e="#7fb4dc" ei={0.18} />
    </mesh>
    <Bola p={[0, 0, 0]} r={r * 1.15} s={[1, 0.55, 1]} c={ES[0]} r2={0} />
  </group>
);

/* ================= dudukan, tiang, atap ================= */
const Dudukan = () => (
  <group>
    {/* dua kaki melintang depan-belakang */}
    {[-0.195, 0.195].map((x, i) => (
      <group key={i} position={[x, 0, 0]}>
        <Balok p={[0, 0.032, 0]} w={0.07} h={0.036} d={0.36} c={KAYU[i ? 2 : 4]} b={0.008} r={0.85} />
        {[-0.155, 0.155].map((z, j) => (
          <group key={j} position={[0, 0, z]}>
            <Balok p={[0, 0.008, 0]} w={0.078} h={0.016} d={0.055} c="#2c2f35" b={0.004} r={0.9} />
            {/* sepatu logam di ujung kaki */}
            <Balok p={[0, 0.034, j ? 0.014 : -0.014]} w={0.076} h={0.042} d={0.026} c={KUNINGAN[2]} b={0.004} m={0.45} r={0.4} />
            <Silinder p={[0, 0.056, j ? 0.014 : -0.014]} r={0.007} h={0.005} c={KUNINGAN[1]} seg={6} m={0.5} />
          </group>
        ))}
        {/* serat kayu di atas kaki */}
        {[0, 1, 2, 3, 4].map((k) => (
          <Kotak key={k} p={[-0.022 + k * 0.011, 0.0505, (acak(i * 9 + k) - 0.5) * 0.16]} s={[0.0022, 0.001, 0.05 + acak(k + i) * 0.08]} c={SERAT[k % 3]} />
        ))}
      </group>
    ))}
    {/* palang bawah */}
    <Balok p={[0, 0.038, 0]} w={0.34} h={0.028} d={0.07} c={KAYU[0]} b={0.006} r={0.85} />
    {[0, 1, 2, 3, 4, 5].map((k) => (
      <Kotak key={k} p={[-0.13 + k * 0.052, 0.0525, (acak(k + 31) - 0.5) * 0.05]} s={[0.036 + acak(k) * 0.03, 0.001, 0.0022]} c={SERAT[k % 3]} />
    ))}
  </group>
);

const Tiang = ({ x, i }) => (
  <group position={[x, 0, 0]}>
    <Balok p={[0, 0.575, 0]} w={0.04} h={1.05} d={0.064} c={KAYU[i ? 5 : 0]} b={0.007} r={0.82} />
    {/* serat & mata kayu di kedua muka + sisi luar */}
    {[1, -1].map((s) => (
      <group key={s}>
        {Array.from({ length: 11 }, (_, k) => (
          <Kotak key={k} p={[(acak(k * 3 + i * 17 + s) - 0.5) * 0.022, 0.11 + k * 0.088 + acak(k + i) * 0.02, s * 0.0325]}
            s={[0.0022, 0.035 + acak(k * 5 + i) * 0.05, 0.001]} c={SERAT[(k + i) % 3]} />
        ))}
        <Bola p={[0.003, 0.47 + i * 0.31, s * 0.032]} r={0.007} s={[0.8, 1.4, 0.2]} c={SERAT[2]} />
        {[0.235, 0.66, 1.055].map((y, k) => (
          <group key={k} position={[0, y, s * 0.033]} rotation={[0, s > 0 ? 0 : PI, 0]}><Sekrup p={[0, 0, 0]} i={k + i * 3} /></group>
        ))}
      </group>
    ))}
    {Array.from({ length: 8 }, (_, k) => (
      <Kotak key={k} p={[(i ? 1 : -1) * 0.0205, 0.15 + k * 0.115, (acak(k + i * 41) - 0.5) * 0.034]} s={[0.001, 0.05 + acak(k) * 0.045, 0.002]} c={SERAT[k % 3]} />
    ))}
    {/* sabuk besi tempa berpaku keling + gumpalan salju */}
    {[0.2, 0.47, 0.76, 1.02].map((y, k) => (
      <group key={k} position={[0, y, 0]}>
        <Balok p={[0, 0, 0]} w={0.047} h={0.022} d={0.071} c={['#3a3f47', '#454b54', '#30343b'][(k + i) % 3]} b={0.002} m={0.45} r={0.5} />
        {[-0.019, 0.019].map((z) => (
          <Bola key={z} p={[(i ? 1 : -1) * 0.024, 0, z]} r={0.0048} c="#9aa1ab" m={0.5} />
        ))}
        {[1, -1].map((s) => <Bola key={s} p={[0, 0.014, s * 0.032]} r={0.007} s={[2.2, 0.65, 0.8]} c={SALJU[k % 4]} />)}
      </group>
    ))}
    {/* siku penguat ke kaki */}
    {[1, -1].map((s) => (
      <group key={s}>
        <Balok p={[0, 0.098, s * 0.074]} w={0.028} h={0.13} d={0.022} c={KAYU[2]} rot={[-s * 0.72, 0, 0]} b={0.004} r={0.85} />
        <Bola p={[(i ? 1 : -1) * 0.016, 0.098, s * 0.074]} r={0.005} c={KUNINGAN[1]} m={0.5} />
      </group>
    ))}
  </group>
);

const Papan = () => (
  <group>
    {/* papan belakang dari bilah tegak berbeda nada */}
    {Array.from({ length: 8 }, (_, k) => (
      <Balok key={k} p={[-0.1435 + k * 0.041, 0.65, 0]} w={0.04} h={0.89} d={0.05 + (k % 2) * 0.004} c={KAYU[(k * 5 + 1) % 6]} b={0.004} r={0.85} />
    ))}
    {[0.214, 1.083].map((y, k) => (
      <group key={k}>
        <Balok p={[0, y, 0]} w={0.346} h={0.032} d={0.08} c={KAYU[4]} b={0.007} r={0.8} />
        {[1, -1].map((s) => [-0.11, -0.02, 0.09].map((x, j) => (
          <Kotak key={`${s}${j}`} p={[x + acak(j + k) * 0.02, y + (acak(j * 2 + k) - 0.5) * 0.012, s * 0.0402]} s={[0.05 + acak(j) * 0.03, 0.0018, 0.001]} c={SERAT[j % 3]} />
        )))}
      </group>
    ))}
  </group>
);

const Atap = () => {
  const sudut = 0.33;
  const segitiga = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.2, 0); s.lineTo(0.2, 0); s.lineTo(0, 0.064); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.062, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 });
    g.translate(0, 0, -0.031);
    return g;
  }, []);
  return (
    <group position={[0, 1.099, 0]}>
      <mesh geometry={segitiga}><M c={KAYU[1]} r={0.85} /></mesh>
      {[1, -1].map((s) => (
        <group key={s} position={[0, 0.024, s * 0.035]} rotation={[0, s > 0 ? 0 : PI, 0]}>
          <Silinder p={[0, 0, 0]} r={0.019} h={0.004} c={NAVY} rot={[PI / 2, 0, 0]} />
          <mesh position={[0, 0, 0.002]}><torusGeometry args={[0.019, 0.0025, 8, 32]} /><M c={KUNINGAN[1]} m={0.5} r={0.35} /></mesh>
          <Keping p={[0, 0, 0.0034]} r={0.014} c="#eaf7ff" />
        </group>
      ))}
      {/* dua bidang atap bersusun sirap */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.111, 0.036, 0]} rotation={[0, 0, -s * sudut]}>
          <Balok p={[0, 0, 0]} w={0.238} h={0.016} d={0.135} c="#35506b" b={0.004} r={0.7} />
          {Array.from({ length: 5 }, (_, k) => (
            <Balok key={k} p={[-0.094 + k * 0.047, 0.009, 0]} w={0.049} h={0.007} d={0.142} c={['#3f607f', '#2e4963', '#4b6c8a'][(k + (s > 0 ? 1 : 0)) % 3]} b={0.002} r={0.7} />
          ))}
          {/* salju menumpuk */}
          <Balok p={[-s * 0.006, 0.017, 0]} w={0.212} h={0.016} d={0.122} c={SALJU[1]} b={0.0075} r={0.9} />
          {Array.from({ length: 46 }, (_, k) => {
            const n = k * 3 + (s > 0 ? 700 : 0);
            return (
              <Bola key={k} p={[-0.098 + acak(n) * 0.196, 0.021 + acak(n + 1) * 0.005, (acak(n + 2) - 0.5) * 0.11]}
                r={0.01 + acak(n + 3) * 0.016} s={[1.25, 0.42 + acak(n + 4) * 0.18, 1.1]} c={SALJU[k % 4]} seg={16} />
            );
          })}
          {/* tetes es di bibir atap */}
          {[1, -1].map((z) => Array.from({ length: 7 }, (_, k) => (
            <TetesEs key={`${z}${k}`} p={[-0.1 + k * 0.033 + acak(k + z) * 0.008, -0.006, z * 0.065]} panjang={0.012 + acak(k * 7 + z + s) * 0.032} r={0.0042} />
          )))}
        </group>
      ))}
      {/* bubungan kuningan */}
      <Silinder p={[0, 0.079, 0]} r={0.009} h={0.152} c={KUNINGAN[2]} rot={[PI / 2, 0, 0]} m={0.5} r2={0.009} />
      {[-0.078, 0.078].map((z, i) => <Bola key={i} p={[0, 0.079, z]} r={0.012} c={KUNINGAN[1]} m={0.5} />)}
    </group>
  );
};

/* ================= pelat skala ================= */
const Pelat = ({ seed, es }) => {
  const garis = [];
  for (let t = T_MIN; t <= T_MAKS; t += 2) {
    const besar = t % 10 === 0;
    const w = besar ? 0.032 : 0.017;
    garis.push(<Kotak key={'ki' + t} p={[-0.029 - w / 2, yT(t), ZC]} s={[w, besar ? 0.0044 : 0.0022, 0.0018]} c={NAVY} />);
    const w2 = besar ? 0.024 : 0.013;
    garis.push(<Kotak key={'ka' + t} p={[0.029 + w2 / 2, yT(t), ZC]} s={[w2, besar ? 0.0038 : 0.002, 0.0018]} c={NAVY} />);
  }
  const bintik = Array.from({ length: 16 }, (_, k) => {
    const n = seed * 100 + k;
    const sisi = k % 2 ? 1 : -1;
    return (
      <Bola key={k} p={[sisi * (0.135 + acak(n) * 0.014), 0.245 + acak(n + 1) * 0.79, ZP]} r={0.0018 + acak(n + 2) * 0.0028}
        s={[1, 0.6 + acak(n + 3), 0.18]} c={['#9a7b52', '#c9b99a', '#6e5f4a'][k % 3]} seg={8} />
    );
  });
  const yNol = yT(0);
  return (
    <group>
      {/* pelat email + bingkai kuningan */}
      <Balok p={[0, 0.648, ZP - 0.0055]} w={0.314} h={0.836} d={0.011} c={EMAIL} b={0.003} r={0.32} e={EMAIL} ei={0.22} />
      {[-0.1575, 0.1575].map((x, i) => <Balok key={i} p={[x, 0.648, ZP - 0.001]} w={0.007} h={0.844} d={0.009} c={KUNINGAN[0]} b={0.002} m={0.45} r={0.35} />)}
      {[0.228, 1.068].map((y, i) => <Balok key={i} p={[0, y, ZP - 0.001]} w={0.322} h={0.007} d={0.009} c={KUNINGAN[2]} b={0.002} m={0.45} r={0.35} />)}
      {[-0.143, 0.143].map((x, i) => [0.243, 1.052].map((y, j) => <Sekrup key={`${i}${j}`} p={[x, y, ZP + 0.001]} i={i * 2 + j + seed} />))}

      {/* daerah beku (di bawah 0) bergradasi biru es */}
      {['#d3ecfb', '#c2e3f8', '#b0d9f5', '#9ecef1', '#8dc3ed', '#7db8e8'].map((c, k) => (
        <group key={k}>
          <Kotak p={[0.0885, yNol - (k + 0.5) * 0.0467, ZP + 0.0002]} s={[0.126, 0.0468, 0.0006]} c={c} />
          <Kotak p={[-0.0425, yNol - (k + 0.5) * 0.0467, ZP + 0.0002]} s={[0.034, 0.0468, 0.0006]} c={c} />
        </group>
      ))}
      {/* pita hangat tipis di atas 0 */}
      {['#fdf0c4', '#fbe6a6', '#f8da86'].map((c, k) => (
        <Kotak key={k} p={[0.041, yNol + (k + 0.5) * 0.0933, ZP + 0.0002]} s={[0.026, 0.0933, 0.0006]} c={c} />
      ))}

      {garis}

      {/* angka skala */}
      {[30, 20, 10, -10, -20, -30].map((t) => (
        <Teks key={t} t={t > 0 ? `+${t}` : `${t}`} p={[-0.064, yT(t), ZC + 0.0004]} h={0.0345} rata="kanan" tebal={0.17} c={t < 0 ? '#12468f' : NAVY} />
      ))}
      <Teks t="0" p={[-0.068, yNol, ZC + 0.0006]} h={0.052} rata="kanan" tebal={0.18} />

      {/* garis nol tebal */}
      <Kotak p={[-0.045, yNol, ZC + 0.0008]} s={[0.044, 0.0095, 0.002]} c={NAVY} />
      <Kotak p={[0.0875, yNol, ZC + 0.0008]} s={[0.129, 0.0095, 0.002]} c={NAVY} />
      {Array.from({ length: 6 }, (_, k) => <Kotak key={k} p={[0.034 + k * 0.021, yNol, ZC + 0.0021]} s={[0.01, 0.0022, 0.0008]} c="#ffffff" />)}

      {/* satuan & merek */}
      <Teks t="°C" p={[-0.088, 1.016, ZC]} h={0.038} tebal={0.15} />
      <Teks t="STASIUN" p={[0.088, 1.032, ZC]} h={0.017} tebal={0.14} c="#2a5f9e" />
      <Teks t="KUTUB" p={[0.088, 1.005, ZC]} h={0.02} tebal={0.17} c={NAVY} />
      <Kotak p={[0.088, 0.99, ZC]} s={[0.1, 0.0028, 0.0012]} c={KUNINGAN[2]} />

      {/* matahari kecil di daerah hangat */}
      <group position={[0.107, yT(20), ZC]}>
        <Silinder p={[0, 0, 0]} r={0.017} h={0.002} c="#f2ad1f" rot={[PI / 2, 0, 0]} />
        {Array.from({ length: 10 }, (_, k) => {
          const a = (k / 10) * PI * 2;
          return <Kotak key={k} p={[Math.cos(a) * 0.027, Math.sin(a) * 0.027, 0]} s={[0.011, 0.0036, 0.0016]} c="#e8960f" rot={[0, 0, a]} />;
        })}
      </group>
      {/* tulisan BEKU & kepingan salju di daerah dingin */}
      <Keping p={[0.106, yT(-7), ZC + 0.0004]} r={0.025} c="#1b62b3" />
      <Teks t="BEKU" p={[0.105, yT(-15), ZC + 0.0006]} h={0.024} tebal={0.18} c="#0d3f80" />
      <Keping p={[0.121, yT(-22), ZC + 0.0004]} r={0.014} c="#2f79c9" rot={0.4} />
      <Keping p={[0.088, yT(-27), ZC + 0.0004]} r={0.011} c="#4b93d9" rot={0.15} />

      {bintik}

      {/* retak rambut & cat terkelupas pada email */}
      {[[0.128, 0.958, -0.9, 0.032], [0.14, 0.944, 0.3, 0.018], [-0.136, 0.318, 0.8, 0.036], [-0.125, 0.303, -0.2, 0.017]].map(([x, y, a, l], i) => (
        <Kotak key={i} p={[x, y, ZP + 0.0006]} s={[l, 0.0011, 0.0006]} c="#7d725f" rot={[0, 0, a]} />
      ))}

      {/* bunga es tumbuh dari sudut bawah ketika suhu < 0 */}
      {Array.from({ length: 54 }, (_, k) => {
        const n = seed * 200 + k;
        const sisi = k % 2 ? 1 : -1;
        const jauh = acak(n) * acak(n + 5);
        const tumbuh = klem(es * 1.5 - jauh * 0.7);
        const s = (0.003 + acak(n + 1) * 0.0075) * (0.45 + 0.55 * tumbuh);
        return (
          <mesh key={k} position={[sisi * (0.15 - jauh * 0.085), 0.238 + acak(n + 2) * acak(n + 3) * 0.13, ZP + 0.0015]}
            rotation={[0, 0, acak(n + 4) * PI]} scale={[1, 1, 0.35]}>
            <octahedronGeometry args={[s, 0]} /><M c={ES[k % 4]} r={0.15} e="#9fd0f0" ei={0.2} />
          </mesh>
        );
      })}
      {es > 0.25 && [[-0.128, 0.375, 0.016], [0.132, 0.362, 0.019], [0.124, 1.0, 0.009]].map(([x, y, r], i) => (
        <Keping key={i} p={[x, y, ZP + 0.003]} r={r * klem((es - 0.25) * 1.8)} c="#8cc4ea" rot={i * 0.5} />
      ))}
    </group>
  );
};

/* ================= pipa kaca, cairan, klem, penunjuk ================= */
const Pipa = ({ suhu, cairan, malam }) => {
  const y = yT(suhu);
  const tinggi = y - Y_BOLA;
  const R = 0.022;
  const pj = Y_PUNCAK_PIPA - Y_BOLA - 0.04;
  const yTengah = Y_BOLA + 0.04 + pj / 2;
  const cahaya = malam ? 0.9 : 0.32;
  return (
    <group position={[0, 0, ZT]}>
      {/* kolom cairan + meniskus */}
      <Silinder p={[0, Y_BOLA + tinggi / 2, 0]} r={0.0138} h={tinggi} c={cairan} r2={0.0138} e={cairan} ei={cahaya} />
      <Bola p={[0, y, 0]} r={0.0138} s={[1, 0.5, 1]} c="#4da3ff" e={cairan} ei={cahaya} seg={20} />
      {/* kilap pada kolom */}
      <Kotak p={[-0.005, Y_BOLA + tinggi / 2, 0.0134]} s={[0.0028, Math.max(0.01, tinggi - 0.012), 0.0008]} c="#bfe0ff" e="#8cc4ff" ei={0.3} />
      {/* reservoir bola */}
      <Bola p={[0, Y_BOLA, 0]} r={0.042} c={cairan} e={cairan} ei={cahaya} r2={0} seg={36} />
      <mesh position={[0, Y_BOLA, 0]} userData={{ tetapMaterial: true }}>
        <sphereGeometry args={[0.05, 36, 28]} /><M c="#e6f6ff" r={0.06} op={0.22} />
      </mesh>
      <Bola p={[-0.019, Y_BOLA + 0.019, 0.041]} r={0.009} s={[0.7, 1.2, 0.3]} c="#ffffff" e="#ffffff" ei={0.5} />
      <Bola p={[0.021, Y_BOLA - 0.018, 0.042]} r={0.0035} c="#ffffff" e="#ffffff" ei={0.4} />
      {/* pipa kaca */}
      <mesh position={[0, yTengah, 0]} userData={{ tetapMaterial: true }}>
        <cylinderGeometry args={[R, R, pj, 32, 1, true]} /><M c="#dff2ff" r={0.05} op={0.2} />
      </mesh>
      <mesh position={[0, Y_PUNCAK_PIPA, 0]} userData={{ tetapMaterial: true }}>
        <sphereGeometry args={[R, 28, 14, 0, PI * 2, 0, PI / 2]} /><M c="#dff2ff" r={0.05} op={0.35} />
      </mesh>
      {/* tepi kaca (garis siluet) & pantulan */}
      {[-1, 1].map((s) => <Silinder key={s} p={[s * (R - 0.001), yTengah, 0]} r={0.0017} h={pj} c="#8fb4cc" r2={0.0017} seg={8} />)}
      <Kotak p={[0.0112, yTengah, R - 0.001]} s={[0.0022, pj * 0.92, 0.0008]} c="#ffffff" e="#ffffff" ei={0.45} />
      {/* gelang penanda garis 0 melingkari pipa */}
      <mesh position={[0, yT(0), 0]} rotation={[PI / 2, 0, 0]}><torusGeometry args={[R + 0.0012, 0.0036, 10, 32]} /><M c={NAVY} r={0.5} /></mesh>
      {/* klem kuningan: puncak & leher */}
      {[0.983, 0.352].map((yk, i) => (
        <group key={i} position={[0, yk, 0]}>
          <mesh rotation={[PI / 2, 0, 0]}><torusGeometry args={[R + 0.002, 0.0048, 10, 32]} /><M c={KUNINGAN[1]} m={0.5} r={0.3} /></mesh>
          {[-1, 1].map((s) => (
            <group key={s}>
              <Balok p={[s * 0.036, 0, -0.008]} w={0.024} h={0.015} d={0.008} c={KUNINGAN[0]} b={0.002} m={0.45} />
              <Balok p={[s * 0.026, 0, -0.018]} w={0.007} h={0.013} d={0.024} c={KUNINGAN[2]} b={0.0015} m={0.45} />
              <Sekrup p={[s * 0.041, 0, -0.003]} i={i * 4 + s + 2} r={0.0046} />
            </group>
          ))}
        </group>
      ))}
      {/* cincin penutup bawah & atas */}
      <Silinder p={[0, 0.336, 0]} r={0.027} r2={0.031} h={0.012} c={KUNINGAN[2]} m={0.5} />
      <Silinder p={[0, 1.012, 0]} r={0.008} r2={0.015} h={0.008} c={KUNINGAN[0]} m={0.5} />
      <Bola p={[0, 1.021, 0]} r={0.0075} c={KUNINGAN[1]} m={0.5} />
      {/* mangkuk dudukan bola */}
      <Silinder p={[0, 0.242, -0.012]} r={0.03} r2={0.018} h={0.012} c={KUNINGAN[3]} m={0.5} />
      {[-1, 1].map((s) => <Balok key={s} p={[s * 0.052, Y_BOLA, -0.022]} w={0.014} h={0.05} d={0.012} c={KUNINGAN[0]} b={0.002} m={0.45} />)}

      {/* rel & penunjuk geser mengikuti permukaan cairan */}
      <group position={[0, 0, -0.012]}>
        <Silinder p={[0.077, (Y_MIN + Y_MAKS) / 2, 0]} r={0.0026} h={Y_MAKS - Y_MIN + 0.045} c={KUNINGAN[2]} r2={0.0026} seg={10} m={0.5} />
        {[Y_MIN - 0.025, Y_MAKS + 0.025].map((yy, i) => <Bola key={i} p={[0.077, yy, 0]} r={0.0065} c={KUNINGAN[1]} m={0.5} />)}
        <group position={[0.077, y, 0.006]}>
          <Balok p={[0, 0, 0]} w={0.02} h={0.026} d={0.016} c="#f4a623" b={0.003} r={0.4} />
          <mesh position={[-0.021, 0, 0.002]} rotation={[0, 0, PI / 2]} scale={[1, 1, 0.45]}>
            <coneGeometry args={[0.013, 0.024, 4]} /><M c="#f4a623" r={0.4} e="#a86400" ei={0.25} />
          </mesh>
          <Sekrup p={[0.001, 0, 0.009]} i={5} r={0.0045} />
        </group>
      </group>
    </group>
  );
};

/* ================= papan "DI BAWAH 0°C" ================= */
const PapanTulis = ({ nyala }) => (
  <group position={[0, 0.136, 0.054]}>
    <Balok p={[0, 0, 0]} w={0.348} h={0.138} d={0.02} c={KAYU[3]} b={0.005} r={0.85} />
    <Balok p={[0, 0, 0.0095]} w={0.326} h={0.118} d={0.007} c="#12386e" b={0.002} r={0.45} />
    {/* lis putih */}
    {[-0.052, 0.052].map((y, i) => <Kotak key={i} p={[0, y, 0.0136]} s={[0.306, 0.0032, 0.0012]} c="#bfe3ff" />)}
    {[-0.153, 0.153].map((x, i) => <Kotak key={i} p={[x, 0, 0.0136]} s={[0.0032, 0.107, 0.0012]} c="#bfe3ff" />)}
    <Teks t="DI BAWAH" p={[0, 0.023, 0.0145]} h={0.036} tebal={0.16} c="#ffffff" e="#cfe9ff" ei={nyala} />
    <Teks t="0°C" p={[0, -0.027, 0.0145]} h={0.044} tebal={0.18} c="#ffe27a" e="#ffd84a" ei={nyala} />
    {[-0.103, 0.103].map((x, i) => <Keping key={i} p={[x, -0.027, 0.0142]} r={0.019} c="#9fd6ff" rot={i * 0.3} />)}
    {[-0.164, 0.164].map((x, i) => [-0.058, 0.058].map((y, j) => <Sekrup key={`${i}${j}`} p={[x, y, 0.011]} i={i + j * 2 + 11} r={0.005} />))}
    {/* salju di tepi atas papan */}
    {Array.from({ length: 17 }, (_, k) => (
      <Bola key={k} p={[-0.16 + k * 0.02, 0.07 + acak(k + 60) * 0.003, 0.001]} r={0.011 + acak(k + 61) * 0.006} s={[1.35, 0.55, 1]} c={SALJU[k % 4]} />
    ))}
    {/* tetes es di tepi bawah */}
    {[-0.15, -0.118, -0.092, 0.07, 0.104, 0.126, 0.152].map((x, i) => (
      <TetesEs key={i} p={[x, -0.07, 0.006]} panjang={0.012 + acak(i + 90) * 0.026} r={0.0044} />
    ))}
  </group>
);

/* label gantung kecil bergambar panah turun, berayun */
const LabelGantung = ({ ayun }) => (
  <group position={[0.214, 0.82, 0]}>
    <Silinder p={[-0.002, 0, 0]} r={0.004} h={0.034} c={KUNINGAN[2]} rot={[0, 0, PI / 2]} r2={0.004} m={0.5} />
    <mesh position={[0.016, -0.004, 0]} rotation={[0, PI / 2, 0]}><torusGeometry args={[0.008, 0.0016, 6, 20]} /><M c={KUNINGAN[1]} m={0.5} /></mesh>
    <group position={[0.016, -0.01, 0]} rotation={[ayun, 0, 0]}>
      <Silinder p={[0, -0.025, 0]} r={0.0013} h={0.05} c="#c8b58a" r2={0.0013} seg={6} />
      <group position={[0, -0.086, 0]}>
        <Balok p={[0, 0, 0]} w={0.048} h={0.074} d={0.008} c="#eaf4fb" b={0.002} />
        {[1, -1].map((s) => (
          <group key={s} rotation={[0, s > 0 ? 0 : PI, 0]} position={[0, 0, s * 0.0048]}>
            <Kotak p={[0, 0.006, 0]} s={[0.01, 0.032, 0.0016]} c="#1b62b3" />
            <mesh position={[0, -0.018, 0]} rotation={[0, 0, PI]} scale={[1, 1, 0.12]}><coneGeometry args={[0.015, 0.018, 4]} /><M c="#1b62b3" /></mesh>
            <Silinder p={[0, 0.03, 0]} r={0.0032} h={0.0016} c="#2c2f35" rot={[PI / 2, 0, 0]} r2={0.0032} seg={10} />
          </group>
        ))}
      </group>
    </group>
  </group>
);

/* ================= salju, kerikil, tanaman di lantai ================= */
const Tanah = () => (
  <group>
    {/* gundukan salju di sekitar kaki */}
    {Array.from({ length: 56 }, (_, k) => {
      const sisi = k % 2 ? 1 : -1;
      const x = sisi * (0.17 + acak(k + 300) * 0.1);
      const z = (acak(k + 301) - 0.5) * 0.34;
      const r = 0.018 + acak(k + 302) * 0.024;
      return <Bola key={k} p={[x, r * 0.34, z]} r={r} s={[1.3, 0.42, 1.2]} c={SALJU[k % 4]} seg={16} />;
    })}
    {/* salju tipis menempel di atas kaki */}
    {Array.from({ length: 20 }, (_, k) => (
      <Bola key={'a' + k} p={[(k % 2 ? 1 : -1) * (0.19 + acak(k + 330) * 0.02), 0.052, (acak(k + 331) - 0.5) * 0.24]}
        r={0.012 + acak(k + 332) * 0.01} s={[1.2, 0.42, 1.3]} c={SALJU[k % 4]} />
    ))}
    {/* kerikil */}
    {Array.from({ length: 34 }, (_, k) => {
      const a = (k / 34) * PI * 2 + acak(k + 350) * 0.3;
      const rr = 0.2 + acak(k + 351) * 0.13;
      const r = 0.006 + acak(k + 352) * 0.011;
      return (
        <mesh key={'k' + k} position={[Math.cos(a) * rr * 1.15, r * 0.55, Math.sin(a) * rr * 0.8]} rotation={[acak(k), acak(k + 1) * 3, 0]} scale={[1.2, 0.7, 1]}>
          <dodecahedronGeometry args={[r, 0]} /><M c={BATU[k % 4]} r={0.95} />
        </mesh>
      );
    })}
    {/* rumput kering beku */}
    {[[-0.275, 0.09], [0.27, -0.1], [-0.25, -0.12], [0.285, 0.085]].map(([x, z], i) => (
      <group key={i} position={[x, 0, z]}>
        {Array.from({ length: 11 }, (_, k) => {
          const n = i * 20 + k + 400;
          const h = 0.045 + acak(n) * 0.06;
          const mx = (acak(n + 1) - 0.5) * 0.9, mz = (acak(n + 2) - 0.5) * 0.9;
          return (
            <group key={k} rotation={[mz, 0, mx]}>
              <mesh position={[0, h / 2, 0]}><coneGeometry args={[0.0034, h, 5]} /><M c={['#9c8a55', '#b7a672', '#7f7444'][k % 3]} r={0.95} /></mesh>
              {k % 3 === 0 && <Bola p={[0, h, 0]} r={0.0045} c={SALJU[0]} seg={8} />}
            </group>
          );
        })}
      </group>
    ))}
  </group>
);

/* ================= benda hidup: serpih salju & tetesan ================= */
const SaljuJatuh = ({ t, kuat }) => (
  <group>
    {Array.from({ length: 22 }, (_, k) => {
      const laju = 0.09 + acak(k + 500) * 0.08;
      const p = (acak(k + 501) + (t * laju) / 1.2) % 1;
      const x = (acak(k + 502) - 0.5) * 0.74 + Math.sin(t * 1.4 + k) * 0.022;
      const sisi = k % 2 ? 1 : -1;
      const z = sisi * (0.11 + acak(k + 503) * 0.13);
      const r = (0.005 + acak(k + 504) * 0.006) * kuat * klem(p * 8) * klem((1 - p) * 8);
      if (r < 0.0008) return null;
      return (
        <group key={k} position={[x, 1.24 - p * 1.22, z]} rotation={[0, Math.sin(t + k) * 0.7, 0]}>
          <Keping p={[0, 0, 0]} r={r} c="#ffffff" rot={t * 0.9 + k} d={0.0012} e="#bcdcff" />
        </group>
      );
    })}
  </group>
);

const Titik = ({ t }) => (
  <group>
    {[[0.152, 0.052, 0.06, 0], [-0.15, 0.048, -0.06, 0.55]].map(([x, y0, z, fase], i) => {
      const p = (t * 0.7 + fase) % 1;
      const y = Math.max(0.006, y0 - p * p * 0.07);
      return <Bola key={i} p={[x, y, z]} r={0.0042 * klem(p * 3)} s={[1, 1.5, 1]} c="#9fd0f5" e="#5a9fd0" ei={0.3} seg={10} />;
    })}
  </group>
);

/* ================= komponen utama ================= */
export default function Termometer(props) {
  const f = props.frame || 0;
  const fps = props.fps || 30;
  const t = f / fps;
  const durasi = props.durasi || fps * 4;
  const cairan = props.warna || '#1567e0';

  /* cairan: diam sebentar di +16°, turun halus ke -18° (maks. 4 detik), lalu bergetar tipis */
  const mulai = Math.min(durasi * 0.08, fps * 0.6);
  const lama = Math.max(1, Math.min(durasi * 0.6, fps * 4));
  const p = halus(klem((f - mulai) / lama));
  const suhu = 16 - 34 * p + Math.sin(f / 5) * 0.18;
  const es = klem(-suhu / 16);
  const nyala = suhu < 0 ? 0.35 + 0.2 * Math.sin(t * 5) : 0.08;
  const ayun = Math.sin(t * 2.1) * 0.13 + Math.sin(t * 3.7) * 0.04;

  return (
    <group rotation={[0, PI / 2, 0]}>
     <group scale={[LEBAR, 1, 1]}>
      <Dudukan />
      <Tiang x={-0.18} i={0} />
      <Tiang x={0.18} i={1} />
      <Papan />
      <Atap />
      {/* dua muka identik */}
      {[0, 1].map((muka) => (
        <group key={muka} rotation={[0, muka * PI, 0]}>
          <Pelat seed={muka + 1} es={es} />
          <group scale={[1 / LEBAR, 1, 1]}><Pipa suhu={suhu} cairan={cairan} malam={props.malam} /></group>
          <PapanTulis nyala={nyala} />
        </group>
      ))}
      <LabelGantung ayun={ayun} />
      <Tanah />
      <SaljuJatuh t={t} kuat={0.35 + 0.65 * es} />
      <Titik t={t} />
     </group>
    </group>
  );
}
