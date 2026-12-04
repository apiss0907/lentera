import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Pin peta kuning ±40 cm yang menancap di maket peta kota, di atas kotak papan nama kota.
 *
 * Acuan benda nyata:
 *  - penanda lokasi pajangan dari fiberglass dicat mengilap: kepala bulat meruncing ke bawah, dua cangkang
 *    disambung (ada garis sambungan), medali enamel putih berbingkai krom bersekrup, ujung logam + ring karet
 *  - maket peta meja: petak lahan berwarna, jalan beraspal bermarka, sungai, jembatan, rumah, pohon, gunung
 *  - papan nama museum: kotak kayu berpanel, pelat enamel biru tua berbingkai kuningan, huruf timbul krem,
 *    siku kuningan, sekrup, kaki karet
 *
 * Arah: muka menghadap +X (dibangun menghadap +Z lalu diputar). Pakai hadap "depan" agar menghadap kamera.
 * Nama kota: props.teks (bawaan "LONGYEARBYEN"), tertulis di sisi depan dan belakang.
 * Gerak (dari props.frame): pin jatuh lalu memantul (gepeng-regang), lompat kecil berkala, cincin sinyal melebar,
 * bayangan mengecil saat pin naik, mobil mengitari jalan (roda berputar), air berkilau, bendera berkibar,
 * asap cerobong, lampu jalan & lampu papan berkedip, kilau berkelip.
 */
export const meta = {
  nama: 'pin_lokasi',
  jenis: 'properti',
  keterangan: 'pin peta kuning 40 cm di maket peta kota dengan papan nama kota di bawahnya, memantul saat muncul (hadap depan)',
  ukuran: 0.6,
};

/* ================= util ================= */
const PI = Math.PI;
const acak = (i) => { const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };
const deret = (n) => Array.from({ length: n }, (_, i) => i);
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const pilih = (arr, i) => arr[Math.floor(acak(i * 3.7 + 1) * arr.length) % arr.length];
const nada = (hex, dl, dh = 0) => '#' + new THREE.Color(hex).offsetHSL(dh, 0, dl).getHexString();
const HALUS = { garisTipis: 0 };

/* ================= warna ================= */
const KUNING = '#FFCF5A';
const KUNINGAN = ['#d9b15a', '#f0d184', '#b8903f', '#9a7733'];
const KROM = ['#e6e9ec', '#cfd4da', '#f6f7f8', '#aab1b9'];
const KAYU = ['#8a5630', '#6e4224', '#9d6a3e', '#59331b', '#7d4d2a', '#a9764a'];
const NAVY = ['#1e3550', '#25415f', '#172a40', '#2e4d6e'];
const KRIM = '#fff3d2';
const LAHAN = ['#cfe3a5', '#b9d68c', '#e9dcae', '#a8cb86', '#ded09c', '#c4dd98', '#efe3bd'];
const HIJAU = ['#3f8f55', '#2f7746', '#56a866', '#6bb873'];
const AIR = ['#5db4e0', '#7cc8ea', '#469fd0', '#a5dcf2'];
const ASPAL = ['#6b6f78', '#5d616a', '#767a83'];
const DINDING = ['#c9503c', '#e7b04b', '#4f86b8', '#6aa27a', '#f1e6d0', '#b56a8c'];
const ATAP = ['#5a3b35', '#3f4a57', '#8a3a2c', '#2f5560'];
const BATU = ['#8f98a3', '#7a828d', '#a7afb8', '#69707a'];

/* ================= material & primitif ================= */
const M = ({ c, r = 0.65, m = 0, e, ei = 1, op, vc }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null} vertexColors={!!vc} />
);
const Kotak = ({ p, s, c, r, m, rot, e, ei, op, ud }) => (
  <mesh position={p} rotation={rot} userData={ud || HALUS}><boxGeometry args={s} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} /></mesh>
);
const Sil = ({ p, rt, rb, h, c, r, m, rot, seg = 24, e, ei, op, sk }) => (
  <mesh position={p} rotation={rot} scale={sk} userData={HALUS}>
    <cylinderGeometry args={[rt, rb ?? rt, h, seg]} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} />
  </mesh>
);
const Bola = ({ p, rad, c, r, m, sk, rot, e, ei, op, seg = 20 }) => (
  <mesh position={p} scale={sk} rotation={rot} userData={HALUS}>
    <sphereGeometry args={[rad, seg, Math.max(8, seg * 0.7 | 0)]} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} />
  </mesh>
);
const Kerucut = ({ p, rad, h, c, r, m, rot, seg = 16 }) => (
  <mesh position={p} rotation={rot} userData={HALUS}><coneGeometry args={[rad, h, seg]} /><M c={c} r={r} m={m} /></mesh>
);
const Torus = ({ p, R, t, c, r, m, rot, sk, arc = PI * 2, e, ei, op, seg = 64 }) => (
  <mesh position={p} rotation={rot} scale={sk} userData={HALUS}>
    <torusGeometry args={[R, t, 10, seg, arc]} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} />
  </mesh>
);
const Tabung = ({ titik, rad, c, r = 0.7, m = 0, seg = 60, tutup = false, e, ei }) => {
  const g = useMemo(() => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(titik.map((p) => new THREE.Vector3(...p)), tutup), seg, rad, 8, tutup), [JSON.stringify(titik), rad, seg, tutup]);
  return <mesh geometry={g} userData={HALUS}><M c={c} r={r} m={m} e={e} ei={ei} /></mesh>;
};
/* sekrup kepala bundar dengan alur, menghadap +Z */
const Sekrup = ({ p, rad = 0.006, c = KUNINGAN[1], i = 0 }) => (
  <group position={p}>
    <Sil rt={rad} rb={rad * 1.1} h={rad * 0.7} rot={[PI / 2, 0, 0]} c={c} r={0.3} m={0.6} seg={16} />
    <Kotak p={[0, 0, rad * 0.4]} s={[rad * 1.5, rad * 0.28, rad * 0.2]} c="#5a4420" rot={[0, 0, acak(i + 9) * PI]} />
  </group>
);
/* balok bersudut bulat */
const Bulat = ({ p, w, h, d, rad = 0.01, c, r = 0.6, m = 0 }) => {
  const g = useMemo(() => {
    const b = Math.min(rad * 0.5, d * 0.2);
    const a = w / 2 - b, t = h / 2 - b, k = Math.max(0.001, rad - b);
    const s = new THREE.Shape();
    s.moveTo(-a + k, -t); s.lineTo(a - k, -t); s.quadraticCurveTo(a, -t, a, -t + k);
    s.lineTo(a, t - k); s.quadraticCurveTo(a, t, a - k, t); s.lineTo(-a + k, t);
    s.quadraticCurveTo(-a, t, -a, t - k); s.lineTo(-a, -t + k); s.quadraticCurveTo(-a, -t, -a + k, -t);
    const geo = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 10 });
    geo.translate(0, 0, -(d - b * 2) / 2);
    return geo;
  }, [w, h, d, rad]);
  return <mesh position={p} geometry={g}><M c={c} r={r} m={m} /></mesh>;
};

/* =====================================================================
 * HURUF TIMBUL (goresan membulat, di-extrude)
 * ===================================================================== */
const O_ = [[1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0]];
const P_ = [[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]];
const A_ = [[[0, 0], [0, 4], [2, 6], [4, 4], [4, 0]], [[0, 2.4], [4, 2.4]]];
const GLIF = {
  A: [4, A_],
  B: [4, [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]], [[3, 3], [4, 2], [4, 1], [3, 0], [0, 0]]]],
  C: [4, [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1]]]],
  D: [4, [[[0, 0], [0, 6], [2.5, 6], [4, 4.5], [4, 1.5], [2.5, 0], [0, 0]]]],
  E: [3.6, [[[3.6, 6], [0, 6], [0, 0], [3.6, 0]], [[0, 3], [2.8, 3]]]],
  F: [3.6, [[[3.6, 6], [0, 6], [0, 0]], [[0, 3], [2.8, 3]]]],
  G: [4, [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2.8], [2.2, 2.8]]]],
  H: [4, [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]]],
  I: [2, [[[1, 0], [1, 6]], [[0, 0], [2, 0]], [[0, 6], [2, 6]]]],
  J: [3.6, [[[3.6, 6], [3.6, 1], [2.6, 0], [1, 0], [0, 1]]]],
  K: [4, [[[0, 0], [0, 6]], [[4, 6], [0, 2.4]], [[1.5, 3.7], [4, 0]]]],
  L: [3.4, [[[0, 6], [0, 0], [3.4, 0]]]],
  M: [5, [[[0, 0], [0, 6], [2.5, 2.8], [5, 6], [5, 0]]]],
  N: [4, [[[0, 0], [0, 6], [4, 0], [4, 6]]]],
  O: [4, [O_]],
  P: [4, [P_]],
  Q: [4, [O_, [[2.4, 1.8], [4.2, -0.2]]]],
  R: [4, [P_, [[2, 3], [4, 0]]]],
  S: [4, [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 4], [1, 3], [3, 3], [4, 2], [4, 1], [3, 0], [1, 0], [0, 1]]]],
  T: [4, [[[0, 6], [4, 6]], [[2, 6], [2, 0]]]],
  U: [4, [[[0, 6], [0, 1], [1, 0], [3, 0], [4, 1], [4, 6]]]],
  V: [4.4, [[[0, 6], [2.2, 0], [4.4, 6]]]],
  W: [5.8, [[[0, 6], [1.4, 0], [2.9, 4.2], [4.4, 0], [5.8, 6]]]],
  X: [4, [[[0, 0], [4, 6]], [[0, 6], [4, 0]]]],
  Y: [4, [[[0, 6], [2, 3], [4, 6]], [[2, 3], [2, 0]]]],
  Z: [4, [[[0, 6], [4, 6], [0, 0], [4, 0]]]],
  0: [4, [O_, [[1.4, 2], [2.6, 4]]]],
  1: [2.4, [[[0, 4.6], [1.6, 6], [1.6, 0]], [[0.4, 0], [2.4, 0]]]],
  2: [4, [[[0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [0, 0], [4, 0]]]],
  3: [4, [[[0, 6], [4, 6], [1.8, 3.5], [3, 3.5], [4, 2.5], [4, 1], [3, 0], [1, 0], [0, 1]]]],
  4: [4, [[[3, 0], [3, 6], [0, 2], [4, 2]]]],
  5: [4, [[[4, 6], [0, 6], [0, 3.4], [3, 3.4], [4, 2.4], [4, 1], [3, 0], [1, 0], [0, 1]]]],
  6: [4, [[[3.6, 6], [1.6, 6], [0, 4], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2.4], [3, 3.4], [0, 3.4]]]],
  7: [4, [[[0, 6], [4, 6], [1.4, 0]]]],
  8: [4, [[[1, 3], [0, 4], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3], [1, 3], [0, 2], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [3, 3]]]],
  9: [4, [[[0.4, 0], [2.4, 0], [4, 2], [4, 5], [3, 6], [1, 6], [0, 5], [0, 3.6], [1, 2.6], [4, 2.6]]]],
  ' ': [2.2, []],
  '-': [2.4, [[[0, 3], [2.4, 3]]]],
  '.': [0.4, [[[0.2, 0], [0.2, 0.05]]]],
  ',': [0.8, [[[0.6, 0.3], [0.1, -0.9]]]],
  "'": [0.6, [[[0.4, 6], [0.2, 4.8]]]],
  '°': [1.8, [[[0.3, 4.6], [0.3, 5.7], [1.5, 5.7], [1.5, 4.6], [0.3, 4.6]]]],
  '·': [0.8, [[[0.4, 3], [0.4, 3.05]]]],
  'Ø': [4, [O_, [[-0.2, -0.3], [4.2, 6.3]]]],
  'Å': [4, [[[0, 0], [0, 3.4], [2, 5], [4, 3.4], [4, 0]], [[0, 2], [4, 2]], [[1.4, 5.9], [1.4, 6.9], [2.6, 6.9], [2.6, 5.9], [1.4, 5.9]]]],
};
const rapikanTeks = (t) => Array.from(String(t).toUpperCase().replace(/Æ/g, 'AE').replace(/’/g, "'"))
  .map((ch) => (GLIF[ch] ? ch : ch.normalize('NFD')[0]))
  .filter((ch) => GLIF[ch]);

const goresan = (ax, ay, bx, by, s) => {
  const th = Math.atan2(by - ay, bx - ax);
  const pts = [];
  for (let k = 0; k <= 8; k++) { const a = th - PI / 2 + (k / 8) * PI; pts.push(new THREE.Vector2(bx + Math.cos(a) * s, by + Math.sin(a) * s)); }
  for (let k = 0; k <= 8; k++) { const a = th + PI / 2 + (k / 8) * PI; pts.push(new THREE.Vector2(ax + Math.cos(a) * s, ay + Math.sin(a) * s)); }
  return new THREE.Shape(pts);
};

/* teks di bidang XY, menghadap +Z, berpusat di p; tinggi huruf = tinggi, diperkecil bila lebih lebar dari maks */
const Teks = ({ t, p, tinggi, maks, c = KRIM, tebal = 0.004, berat = 0.5, e, ei = 0.25 }) => {
  const geo = useMemo(() => {
    const kar = rapikanTeks(t);
    const sela = 1.7;
    const total = Math.max(1, kar.reduce((n, ch) => n + GLIF[ch][0] + sela, 0) - sela);
    const u = Math.min(tinggi / 6, maks / (total + berat * 2));
    const bentuk = [];
    let x = -total / 2;
    kar.forEach((ch) => {
      const [w, garis] = GLIF[ch];
      garis.forEach((g) => {
        for (let k = 0; k < g.length - 1; k++) {
          bentuk.push(goresan((x + g[k][0]) * u, (g[k][1] - 3) * u, (x + g[k + 1][0]) * u, (g[k + 1][1] - 3) * u, berat * u));
        }
      });
      x += w + sela;
    });
    return new THREE.ExtrudeGeometry(bentuk, { depth: tebal, bevelEnabled: false });
  }, [t, tinggi, maks, tebal, berat]);
  return <mesh position={p} geometry={geo} userData={HALUS}><M c={c} r={0.4} m={0.15} e={e || c} ei={ei} /></mesh>;
};

/* =====================================================================
 * KOTAK PAPAN NAMA (y 0 .. 0.136)
 * ===================================================================== */
const BW = 0.54, BD = 0.2;

const MukaNama = ({ nama, sub, frame, malam }) => (
  <group position={[0, 0.074, BD / 2]}>
    {/* bingkai kuningan bertingkat + pelat enamel */}
    <Bulat p={[0, 0, 0.002]} w={0.49} h={0.096} d={0.008} rad={0.014} c={KUNINGAN[2]} r={0.32} m={0.65} />
    <Bulat p={[0, 0, 0.005]} w={0.478} h={0.086} d={0.008} rad={0.011} c={KUNINGAN[1]} r={0.3} m={0.65} />
    <Bulat p={[0, 0, 0.0075]} w={0.466} h={0.076} d={0.007} rad={0.008} c={NAVY[0]} r={0.28} m={0.15} />
    {/* nada enamel */}
    {deret(9).map((i) => (
      <Kotak key={i} p={[-0.2 + i * 0.05, (acak(i + 40) - 0.5) * 0.008, 0.0111]} s={[0.05, 0.062 - acak(i + 4) * 0.008, 0.0003]} c={NAVY[i % 2 ? 1 : 0]} r={0.3} />
    ))}
    {/* nama kota: bayangan + huruf */}
    <Teks t={nama} p={[0.0016, 0.0092, 0.0108]} tinggi={0.037} maks={0.39} c="#0b1626" tebal={0.002} berat={0.72} ei={0} />
    <Teks t={nama} p={[0, 0.011, 0.012]} tinggi={0.037} maks={0.39} c={KRIM} tebal={0.005} />
    {/* garis pemisah + baris kecil */}
    {[-1, 1].map((s) => (
      <group key={s}>
        <Kotak p={[s * 0.147, -0.025, 0.012]} s={[0.074, 0.0018, 0.002]} c={KUNINGAN[1]} m={0.5} r={0.3} />
        <Bola p={[s * 0.106, -0.025, 0.012]} rad={0.003} c={KUNING} e={KUNING} ei={0.4} />
      </group>
    ))}
    <Teks t={sub} p={[0, -0.025, 0.0112]} tinggi={0.0115} maks={0.19} c={KUNINGAN[1]} tebal={0.0025} berat={0.55} />
    {/* ornamen mawar angin kiri & pin mungil kanan */}
    <group position={[-0.213, 0.01, 0.012]}>
      <Torus R={0.014} t={0.0014} c={KUNINGAN[1]} m={0.6} r={0.3} seg={32} />
      {deret(8).map((i) => (
        <group key={i} rotation={[0, 0, (i * PI) / 4]}>
          <Kerucut p={[0, i % 2 ? 0.005 : 0.008, 0]} rad={i % 2 ? 0.0022 : 0.0034} h={i % 2 ? 0.01 : 0.017} c={i === 0 ? '#e2563f' : KRIM} seg={4} />
        </group>
      ))}
      <Bola p={[0, 0, 0.002]} rad={0.0028} c={KUNING} />
    </group>
    <group position={[0.213, 0.008, 0.012]}>
      <Bola p={[0, 0.006, 0]} rad={0.01} c={KUNING} r={0.3} sk={[1, 1, 0.4]} />
      <Kerucut p={[0, -0.006, 0]} rad={0.0085} h={0.018} c={KUNING} rot={[PI, 0, 0]} />
      <Bola p={[0, 0.006, 0.004]} rad={0.0038} c={NAVY[2]} sk={[1, 1, 0.5]} />
    </group>
    {/* sekrup sudut */}
    {[[-0.232, 0.036], [0.232, 0.036], [-0.232, -0.036], [0.232, -0.036]].map(([x, y], i) => (
      <Sekrup key={i} p={[x, y, 0.0105]} rad={0.0045} i={i} />
    ))}
    {/* lampu kecil di bawah pelat */}
    {deret(11).map((i) => {
      const nyala = (Math.floor(frame / 6) + i) % 4 === 0;
      return <Bola key={i} p={[-0.2 + i * 0.04, -0.0525, 0.006]} rad={0.0034} c={nyala ? '#fff7c8' : '#d9a62e'} e={nyala ? '#ffe27a' : '#8a6212'} ei={nyala ? (malam ? 2 : 1.1) : 0.35} seg={10} />;
    })}
  </group>
);

const UjungKotak = () => (
  <group position={[BW / 2, 0.074, 0]} rotation={[0, PI / 2, 0]}>
    <Bulat p={[0, 0, 0.002]} w={0.14} h={0.082} d={0.006} rad={0.01} c={KAYU[3]} />
    <Bulat p={[0, 0, 0.005]} w={0.122} h={0.064} d={0.005} rad={0.008} c={KAYU[2]} />
    {/* pegangan kuningan */}
    <Tabung titik={[[-0.034, 0.008, 0.008], [-0.028, -0.012, 0.02], [0, -0.018, 0.023], [0.028, -0.012, 0.02], [0.034, 0.008, 0.008]]} rad={0.0042} c={KUNINGAN[0]} m={0.65} r={0.3} />
    {[-0.034, 0.034].map((x, i) => (
      <group key={x}>
        <Sil p={[x, 0.008, 0.009]} rt={0.01} h={0.004} rot={[PI / 2, 0, 0]} c={KUNINGAN[2]} m={0.65} r={0.35} />
        <Sekrup p={[x, 0.008, 0.012]} rad={0.0042} i={i + 20} />
      </group>
    ))}
  </group>
);

const KotakNama = ({ nama, sub, frame, malam }) => (
  <group>
    {/* kaki karet + ring */}
    {[-1, 1].map((sx) => [-1, 1].map((sz) => (
      <group key={`${sx}${sz}`} position={[sx * 0.235, 0, sz * 0.072]}>
        <Sil p={[0, 0.006, 0]} rt={0.021} rb={0.018} h={0.012} c="#2b2724" r={0.9} />
        <Torus p={[0, 0.012, 0]} R={0.019} t={0.0028} rot={[PI / 2, 0, 0]} c={KUNINGAN[2]} m={0.6} r={0.35} seg={24} />
      </group>
    )))}
    {/* plin bawah, badan, lis atas */}
    <Bulat p={[0, 0.022, 0]} w={BW + 0.028} h={0.022} d={BD + 0.028} rad={0.007} c={KAYU[3]} r={0.55} />
    <Bulat p={[0, 0.035, 0]} w={BW + 0.012} h={0.008} d={BD + 0.012} rad={0.003} c={KAYU[2]} r={0.5} />
    <Bulat p={[0, 0.078, 0]} w={BW} h={0.09} d={BD} rad={0.008} c={KAYU[0]} r={0.6} />
    <Bulat p={[0, 0.126, 0]} w={BW + 0.014} h={0.008} d={BD + 0.014} rad={0.003} c={KAYU[5]} r={0.5} />
    <Bulat p={[0, 0.133, 0]} w={BW + 0.03} h={0.009} d={BD + 0.034} rad={0.004} c={KAYU[1]} r={0.55} />
    {/* serat kayu di kedua muka */}
    {[1, -1].map((s) => deret(26).map((i) => (
      <Kotak key={`${s}${i}`} p={[(acak(i * 3 + s) - 0.5) * 0.49, 0.037 + acak(i * 7 + s * 2) * 0.083, s * (BD / 2 + 0.0002)]}
        s={[0.02 + acak(i + 5) * 0.05, 0.0012, 0.0006]} c={pilih(KAYU, i + (s > 0 ? 0 : 50))} />
    )))}
    <MukaNama nama={nama} sub={sub} frame={frame} malam={malam} />
    <group rotation={[0, PI, 0]}><MukaNama nama={nama} sub={sub} frame={frame} malam={malam} /></group>
    <UjungKotak />
    <group rotation={[0, PI, 0]}><UjungKotak /></group>
    {/* siku kuningan di empat sudut */}
    {[-1, 1].map((sx) => [-1, 1].map((sz) => (
      <group key={`s${sx}${sz}`}>
        <Kotak p={[sx * (BW / 2 - 0.007), 0.078, sz * (BD / 2 + 0.0015)]} s={[0.016, 0.088, 0.003]} c={KUNINGAN[0]} m={0.6} r={0.32} />
        <Kotak p={[sx * (BW / 2 + 0.0015), 0.078, sz * (BD / 2 - 0.007)]} s={[0.003, 0.088, 0.016]} c={KUNINGAN[2]} m={0.6} r={0.35} />
        {[0.045, 0.111].map((y, i) => (
          <group key={y} position={[sx * (BW / 2 - 0.007), y, sz * (BD / 2 + 0.003)]} rotation={[0, sz > 0 ? 0 : PI, 0]}>
            <Sekrup p={[0, 0, 0]} rad={0.0038} i={i + sx * 3 + sz} />
          </group>
        ))}
      </group>
    )))}
  </group>
);

/* =====================================================================
 * MAKET PETA (permukaan di y = TOP)
 * ===================================================================== */
const TOP = 0.155;
const MW = 0.55, MD = 0.25;
const JALUR_JALAN = [[-0.21, 0, 0.07], [-0.08, 0, 0.092], [0.09, 0, 0.088], [0.215, 0, 0.055], [0.222, 0, -0.045], [0.12, 0, -0.082], [-0.05, 0, -0.07], [-0.2, 0, -0.078], [-0.235, 0, 0]];
const KURVA_JALAN = new THREE.CatmullRomCurve3(JALUR_JALAN.map((p) => new THREE.Vector3(...p)), true);

/* pita datar mengikuti kurva */
const Pita = ({ kurva, lebar, y, c, seg = 120, r = 0.85, e, ei }) => {
  const g = useMemo(() => {
    const pos = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const u = i / seg;
      const p = kurva.getPointAt(u), t = kurva.getTangentAt(u);
      const nx = -t.z, nz = t.x, n = Math.hypot(nx, nz) || 1;
      pos.push(p.x + (nx / n) * lebar / 2, 0, p.z + (nz / n) * lebar / 2, p.x - (nx / n) * lebar / 2, 0, p.z - (nz / n) * lebar / 2);
      if (i < seg) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }, [kurva, lebar, seg]);
  return <mesh geometry={g} position={[0, y, 0]} userData={HALUS}><M c={c} r={r} e={e} ei={ei} /></mesh>;
};

const SUNGAI = new THREE.CatmullRomCurve3([[-0.135, 0, -0.121], [-0.112, 0, -0.06], [-0.142, 0, -0.005], [-0.108, 0, 0.055], [-0.128, 0, 0.121]].map((p) => new THREE.Vector3(...p)));

const Rumah = ({ p, w = 0.03, h = 0.022, d = 0.022, warna, atap, rot = 0, i = 0, frame, malam }) => {
  const geoAtap = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-d / 2 - 0.003, 0); s.lineTo(d / 2 + 0.003, 0); s.lineTo(0, h * 0.62); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: w + 0.004, bevelEnabled: false });
    g.translate(0, 0, -(w + 0.004) / 2);
    g.rotateY(PI / 2);
    return g;
  }, [w, h, d]);
  const terang = malam || (Math.floor(frame / 20) + i) % 5 !== 0;
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <Kotak p={[0, h / 2, 0]} s={[w, h, d]} c={warna} />
      <mesh geometry={geoAtap} position={[0, h, 0]} userData={HALUS}><M c={atap} r={0.8} /></mesh>
      <Kotak p={[0, h + h * 0.62, 0]} s={[w + 0.006, 0.0018, 0.003]} c={nada(atap, 0.14)} />
      <Kotak p={[w * 0.28, h + h * 0.48, d * 0.16]} s={[0.005, 0.016, 0.005]} c={BATU[3]} />
      {[1, -1].map((s) => (
        <group key={s} position={[0, 0, s * (d / 2 + 0.0004)]}>
          {[-0.3, 0.3].map((k) => (
            <group key={k}>
              <Kotak p={[k * w, h * 0.62, 0]} s={[0.0078, 0.0078, 0.0006]} c="#f7f3e8" />
              <Kotak p={[k * w, h * 0.62, s * 0.0005]} s={[0.0055, 0.0055, 0.0006]} c="#ffe08a" e="#ffc94a" ei={terang ? (malam ? 1.4 : 0.35) : 0.05} />
            </group>
          ))}
          <Kotak p={[0, h * 0.28, s * 0.0003]} s={[0.0065, h * 0.56, 0.0008]} c={KAYU[3]} />
        </group>
      ))}
    </group>
  );
};

const Pohon = ({ p, s = 1, i = 0, frame }) => (
  <group position={p} rotation={[0, 0, Math.sin(frame / 14 + i) * 0.03]} scale={s}>
    <Sil p={[0, 0.006, 0]} rt={0.0022} rb={0.0032} h={0.012} c={KAYU[1]} seg={8} />
    {[0, 1, 2].map((k) => (
      <Kerucut key={k} p={[0, 0.016 + k * 0.0085, 0]} rad={0.0115 - k * 0.0025} h={0.016} c={HIJAU[(i + k) % HIJAU.length]} seg={9} />
    ))}
  </group>
);

const Gunung = ({ p, rad, h, i }) => (
  <group position={p} rotation={[0, acak(i) * PI, 0]}>
    <Kerucut p={[0, h / 2, 0]} rad={rad} h={h} c={BATU[i % BATU.length]} seg={7} />
    <Kerucut p={[0, h * 0.81, 0]} rad={rad * 0.4} h={h * 0.39} c="#f4f8fc" seg={7} />
    <Kerucut p={[rad * 0.55, h * 0.24, rad * 0.2]} rad={rad * 0.55} h={h * 0.48} c={BATU[(i + 1) % BATU.length]} seg={6} />
  </group>
);

const Mobil = ({ u, warna, jarak }) => {
  const p = KURVA_JALAN.getPointAt(u), t = KURVA_JALAN.getTangentAt(u);
  const arah = Math.atan2(-t.z, t.x);
  return (
    <group position={[p.x, TOP + 0.0036, p.z]} rotation={[0, arah, 0]}>
      <Bulat p={[0, 0.0078, 0]} w={0.028} h={0.009} d={0.015} rad={0.0035} c={warna} r={0.3} />
      <Bulat p={[-0.002, 0.0158, 0]} w={0.015} h={0.008} d={0.013} rad={0.003} c={nada(warna, 0.12)} r={0.3} />
      <Kotak p={[-0.002, 0.0162, 0]} s={[0.012, 0.0048, 0.0134]} c="#27435c" r={0.15} m={0.3} />
      {[-0.0085, 0.0085].map((x) => [-0.0078, 0.0078].map((z) => (
        <group key={`${x}${z}`} position={[x, 0.0042, z]} rotation={[0, 0, -jarak / 0.0042]}>
          <Sil rt={0.0042} h={0.003} rot={[PI / 2, 0, 0]} c="#222226" r={0.9} seg={14} />
          <Kotak p={[0, 0, Math.sign(z) * 0.0017]} s={[0.005, 0.0012, 0.0006]} c={KROM[0]} m={0.5} />
        </group>
      )))}
      {[-0.004, 0.004].map((z) => (
        <group key={z}>
          <Bola p={[0.0142, 0.008, z]} rad={0.0018} c="#fff6c0" e="#ffe27a" ei={1.2} seg={8} />
          <Bola p={[-0.0142, 0.008, z]} rad={0.0016} c="#e0453a" e="#c02a20" ei={0.8} seg={8} />
        </group>
      ))}
    </group>
  );
};

const LampuJalan = ({ p, i, frame, malam }) => {
  const k = 0.8 + Math.sin(frame / 5 + i * 2.1) * 0.2;
  return (
    <group position={p}>
      <Sil p={[0, 0.002, 0]} rt={0.004} h={0.004} c="#3a3f47" seg={10} />
      <Sil p={[0, 0.018, 0]} rt={0.0013} h={0.034} c="#3a3f47" m={0.5} r={0.4} seg={8} />
      <Bola p={[0, 0.037, 0]} rad={0.0045} c="#fff3bd" e="#ffd45a" ei={(malam ? 2.2 : 0.7) * k} seg={12} />
      <Kerucut p={[0, 0.0425, 0]} rad={0.006} h={0.005} c="#30343b" seg={10} />
    </group>
  );
};

const MaketPeta = ({ frame, fps, malam, bergerak }) => {
  const t = frame / fps;
  const jarak = t * (bergerak ? 0.2 : 0.1);
  const panjang = useMemo(() => KURVA_JALAN.getLength(), []);
  const u = (jarak / panjang) % 1;
  return (
    <group>
      {/* lembar peta berlapis */}
      <Bulat p={[0, 0.1405, 0]} w={MW + 0.012} h={0.008} d={MD + 0.012} rad={0.003} c={KUNINGAN[2]} r={0.35} m={0.6} />
      <Kotak p={[0, 0.1485, 0]} s={[MW, 0.012, MD]} c="#e8d6a8" r={0.9} />
      <Kotak p={[0, TOP - 0.0004, 0]} s={[MW - 0.012, 0.001, MD - 0.012]} c="#f3e7c3" r={0.95} />
      {/* petak lahan bervariasi */}
      {deret(10).map((i) => deret(5).map((j) => {
        const k = i * 5 + j;
        return (
          <Kotak key={k} p={[-0.2385 + i * 0.053, TOP + 0.0002 + acak(k) * 0.0005, -0.092 + j * 0.046]}
            s={[0.047 - acak(k + 2) * 0.008, 0.001, 0.041 - acak(k + 3) * 0.007]} c={pilih(LAHAN, k)} r={0.95} />
        );
      }))}
      {/* garis alur ladang */}
      {deret(40).map((i) => (
        <Kotak key={i} p={[-0.19 + (i % 8) * 0.0045 + Math.floor(i / 8) * 0.092, TOP + 0.0016, i % 16 < 8 ? 0.016 : -0.03]}
          s={[0.0012, 0.0005, 0.03]} c={HIJAU[3]} />
      ))}
      {/* garis bujur/lintang & bekas lipatan */}
      {[-0.1375, 0, 0.1375].map((x) => <Kotak key={x} p={[x, TOP + 0.0018, 0]} s={[0.0012, 0.0004, MD - 0.012]} c="#b99a66" />)}
      <Kotak p={[0, TOP + 0.0018, 0]} s={[MW - 0.012, 0.0004, 0.0012]} c="#b99a66" />
      {/* skala belang di tepi lembar */}
      {deret(22).map((i) => [1, -1].map((s) => (
        <Kotak key={`${i}${s}`} p={[-0.2625 + i * 0.025, TOP + 0.0006, s * (MD / 2 - 0.004)]} s={[0.025, 0.0014, 0.006]} c={i % 2 ? '#3a2a1c' : '#fbf4df'} />
      )))}
      {deret(10).map((i) => [1, -1].map((s) => (
        <Kotak key={`v${i}${s}`} p={[s * (MW / 2 - 0.004), TOP + 0.0006, -0.108 + i * 0.024]} s={[0.006, 0.0014, 0.024]} c={i % 2 ? '#fbf4df' : '#3a2a1c'} />
      )))}

      {/* sungai + tepi pasir + riak */}
      <Pita kurva={SUNGAI} lebar={0.034} y={TOP + 0.0021} c="#e7d193" seg={60} />
      <Pita kurva={SUNGAI} lebar={0.025} y={TOP + 0.0026} c={AIR[2]} seg={60} r={0.2} />
      <Pita kurva={SUNGAI} lebar={0.014} y={TOP + 0.0029} c={AIR[0]} seg={60} r={0.2} />
      {deret(16).map((i) => {
        const w = (i / 16 + t * 0.12) % 1;
        const p = SUNGAI.getPointAt(w);
        return <Kotak key={i} p={[p.x + (acak(i) - 0.5) * 0.012, TOP + 0.0033, p.z]} s={[0.007, 0.0005, 0.0016]} c={AIR[3]} e={AIR[3]} ei={0.3 + Math.sin(frame / 4 + i) * 0.25} />;
      })}

      {/* jalan lingkar: bahu, aspal, marka */}
      <Pita kurva={KURVA_JALAN} lebar={0.03} y={TOP + 0.0032} c="#f6efdc" />
      <Pita kurva={KURVA_JALAN} lebar={0.023} y={TOP + 0.0036} c={ASPAL[0]} />
      {deret(48).map((i) => {
        const p = KURVA_JALAN.getPointAt(i / 48), tg = KURVA_JALAN.getTangentAt(i / 48);
        return <Kotak key={i} p={[p.x, TOP + 0.004, p.z]} rot={[0, Math.atan2(-tg.z, tg.x), 0]} s={[0.009, 0.0004, 0.0016]} c="#ffe9a0" />;
      })}
      {/* jembatan di atas sungai */}
      {[[-0.127, 0.0905], [-0.125, -0.074]].map(([x, z], i) => (
        <group key={i} position={[x, TOP, z]}>
          <Kotak p={[0, 0.0032, 0]} s={[0.046, 0.0016, 0.028]} c={BATU[2]} />
          {[1, -1].map((s) => (
            <group key={s}>
              <Kotak p={[0, 0.0105, s * 0.0138]} s={[0.046, 0.0018, 0.002]} c="#c9503c" />
              {deret(6).map((k) => <Kotak key={k} p={[-0.021 + k * 0.0084, 0.007, s * 0.0138]} s={[0.0018, 0.007, 0.0018]} c="#a63d2d" />)}
            </group>
          ))}
        </group>
      ))}

      {/* rute titik-titik menuju pin */}
      {deret(12).map((i) => {
        const w = i / 11;
        const nyala = Math.floor(t * 10) % 12 === i;
        return <Sil key={i} p={[0.2 - w * 0.15, TOP + 0.0035, 0.01 + Math.sin(w * PI) * 0.045 - w * 0.01]} rt={nyala ? 0.0054 : 0.0038} h={0.0024} c="#d8462f" e="#d8462f" ei={nyala ? 0.9 : 0.15} seg={12} />;
      })}
      <group position={[0.2, TOP, 0.01]}>
        <Sil p={[0, 0.003, 0]} rt={0.009} h={0.004} c="#fbf4df" />
        <Sil p={[0, 0.0052, 0]} rt={0.0055} h={0.003} c="#d8462f" />
      </group>

      {/* alun-alun tempat pin menancap */}
      <Sil p={[0, TOP + 0.002, 0]} rt={0.054} h={0.003} c="#d9c9a0" seg={48} />
      <Sil p={[0, TOP + 0.003, 0]} rt={0.045} h={0.003} c="#efe3c2" seg={48} />
      <Torus p={[0, TOP + 0.0045, 0]} R={0.035} t={0.0014} rot={[PI / 2, 0, 0]} c="#c79a55" />
      {deret(24).map((i) => {
        const a = (i / 24) * PI * 2;
        return <Kotak key={i} p={[Math.cos(a) * 0.0495, TOP + 0.0038, Math.sin(a) * 0.0495]} rot={[0, -a, 0]} s={[0.007, 0.0012, 0.01]} c={i % 2 ? BATU[2] : '#c9bd9c'} />;
      })}

      {/* permukiman */}
      {[
        [-0.072, -0.034, 0.12], [-0.072, 0.028, -0.2], [-0.035, -0.105, 0.05], [0.026, -0.107, -0.08],
        [0.085, -0.034, 0.25], [0.125, -0.03, -0.1], [0.17, -0.035, 0.15], [-0.185, 0.03, 1.4], [-0.188, -0.035, 1.7],
        [-0.055, 0.058, 0.1], [0.13, 0.045, -0.35],
      ].map(([x, z, rot], i) => (
        <Rumah key={i} p={[x, TOP + 0.001, z]} rot={rot} i={i} frame={frame} malam={malam}
          w={0.024 + acak(i) * 0.012} h={0.016 + acak(i + 8) * 0.012} d={0.019 + acak(i + 3) * 0.005}
          warna={DINDING[i % DINDING.length]} atap={ATAP[i % ATAP.length]} />
      ))}
      {/* menara jam kota */}
      <group position={[0.083, TOP, 0.028]}>
        <Kotak p={[0, 0.025, 0]} s={[0.019, 0.05, 0.019]} c="#e9dcc0" />
        <Kotak p={[0, 0.052, 0]} s={[0.024, 0.004, 0.024]} c={BATU[1]} />
        <Kerucut p={[0, 0.066, 0]} rad={0.017} h={0.025} c="#8a3a2c" seg={4} rot={[0, PI / 4, 0]} />
        <Bola p={[0, 0.081, 0]} rad={0.0028} c={KUNINGAN[1]} m={0.6} />
        {[0, 1, 2, 3].map((k) => (
          <group key={k} rotation={[0, (k * PI) / 2, 0]}>
            <Sil p={[0, 0.04, 0.0098]} rt={0.0065} h={0.001} rot={[PI / 2, 0, 0]} c="#fffaf0" />
            <Kotak p={[0, 0.0425, 0.0106]} s={[0.001, 0.0052, 0.0006]} c="#2b2b2b" />
            <Kotak p={[0.0018, 0.04, 0.0106]} s={[0.0042, 0.001, 0.0006]} c="#2b2b2b" />
            <Kotak p={[0, 0.019, 0.0098]} s={[0.005, 0.011, 0.001]} c="#27435c" />
          </group>
        ))}
      </group>
      {/* asap cerobong */}
      {[[-0.065, -0.034], [0.09, -0.034]].map(([x, z], i) => deret(4).map((k) => {
        const w = (t * 0.45 + k / 4 + i * 0.3) % 1;
        return <Bola key={`${i}${k}`} p={[x + w * 0.018, TOP + 0.045 + w * 0.045, z]} rad={0.0035 + w * 0.006} c="#f2f2f2" op={0.6 * (1 - w)} seg={10} />;
      }))}

      {/* pepohonan */}
      {[
        [-0.2, 0.103], [-0.178, 0.1], [-0.213, 0.037], [-0.215, -0.04], [-0.095, 0.007], [-0.082, -0.012], [-0.062, -0.003],
        [-0.088, 0.062], [-0.066, -0.108], [0.058, -0.108], [0.074, -0.1], [0.05, 0.058], [0.062, 0.045], [0.17, 0.028],
        [0.182, 0.012], [0.247, 0.078], [0.25, 0.1], [0.228, 0.103], [0.01, 0.112], [-0.025, 0.115], [-0.165, -0.005],
        [-0.162, -0.108], [0.145, 0.108], [0.125, 0.11], [0.062, -0.042],
      ].map(([x, z], i) => <Pohon key={i} p={[x, TOP + 0.001, z]} s={0.75 + acak(i + 70) * 0.5} i={i} frame={frame} />)}

      {/* gunung bersalju */}
      <Gunung p={[0.205, TOP, -0.098]} rad={0.026} h={0.062} i={0} />
      <Gunung p={[0.158, TOP, -0.108]} rad={0.018} h={0.042} i={1} />
      <Gunung p={[0.245, TOP, -0.082]} rad={0.018} h={0.038} i={2} />
      <Gunung p={[-0.228, TOP, -0.105]} rad={0.019} h={0.04} i={3} />

      {/* bendera di ujung kiri */}
      <group position={[-0.248, TOP, 0.095]}>
        <Sil p={[0, 0.003, 0]} rt={0.008} rb={0.01} h={0.006} c={BATU[1]} />
        <Sil p={[0, 0.045, 0]} rt={0.0015} h={0.085} c={KROM[1]} m={0.7} r={0.25} seg={8} />
        <Bola p={[0, 0.089, 0]} rad={0.0032} c={KUNINGAN[1]} m={0.6} />
        {deret(8).map((i) => (
          <Kotak key={i} p={[0.004 + i * 0.0062, 0.076 - i * 0.0003, Math.sin(frame / 4 - i * 0.8) * 0.0022 * i * 0.45]}
            rot={[0, -Math.cos(frame / 4 - i * 0.8) * 0.3, 0]} s={[0.0068, 0.022 - i * 0.001, 0.0012]} c={i % 2 ? '#e2563f' : '#c9402c'} />
        ))}
      </group>

      {/* mawar angin di peta */}
      <group position={[0.236, TOP + 0.0036, 0.018]}>
        <Torus R={0.014} t={0.001} rot={[PI / 2, 0, 0]} c="#7a5a36" seg={32} />
        {deret(4).map((i) => (
          <group key={i} rotation={[0, (i * PI) / 2, 0]}>
            <Kerucut p={[0, 0, -0.008]} rad={0.0032} h={0.016} rot={[-PI / 2, 0, 0]} c={i === 0 ? '#c9402c' : '#4b3a28'} seg={4} />
          </group>
        ))}
      </group>

      {/* lampu jalan */}
      {[[-0.05, 0.073], [0.056, 0.07], [0.19, -0.01], [-0.055, -0.052], [0.064, -0.062]].map(([x, z], i) => (
        <LampuJalan key={i} p={[x, TOP + 0.001, z]} i={i} frame={frame} malam={malam} />
      ))}

      {/* kerikil & semak */}
      {deret(70).map((i) => {
        const x = (acak(i * 5 + 2) - 0.5) * 0.52, z = (acak(i * 9 + 7) - 0.5) * 0.22;
        if (Math.hypot(x, z) < 0.062) return null;
        return <Bola key={i} p={[x, TOP + 0.0016, z]} rad={0.0016 + acak(i) * 0.0022} sk={[1, 0.65, 1]} c={i % 3 ? pilih(HIJAU, i) : pilih(BATU, i)} seg={8} />;
      })}

      <Mobil u={u} warna="#e2563f" jarak={jarak} />
      <Mobil u={(u + 0.53) % 1} warna="#3d7fc4" jarak={jarak} />
    </group>
  );
};

/* =====================================================================
 * PIN (titik asal = ujung bawah, tinggi 0.40)
 * ===================================================================== */
const HPIN = 0.4;
const R = 0.132;          // jari-jari kepala
const YK = HPIN - R;      // tinggi pusat kepala
const PIPIH = 0.62;       // kepipihan depan-belakang
const MUKA_Z = 0.07;      // bidang rata tempat medali menempel
const SUDUT = Math.acos(R / YK);
const Y_SINGGUNG = YK - R * Math.cos(SUDUT);
const X_SINGGUNG = R * Math.sin(SUDUT);

/* jari-jari badan pada ketinggian y */
const jari = (y) => (y <= Y_SINGGUNG ? (X_SINGGUNG * y) / Y_SINGGUNG : Math.sqrt(Math.max(0, R * R - (y - YK) * (y - YK))));
/* titik di permukaan badan: ketinggian y, sudut a (a = PI/2 menghadap depan) */
const muka = (y, a, lebih = 0) => [Math.cos(a) * (jari(y) + lebih), y, Math.sin(a) * (jari(y) + lebih) * PIPIH];

const geoBadan = (warna) => {
  const pts = [];
  for (let i = 0; i <= 40; i++) { const y = 0.031 + (Y_SINGGUNG - 0.031) * (i / 40); pts.push(new THREE.Vector2(jari(y), y)); }
  for (let i = 1; i <= 48; i++) {
    const a = SUDUT + (PI - SUDUT) * (i / 48);
    pts.push(new THREE.Vector2(Math.max(0.0001, R * Math.sin(a)), YK - R * Math.cos(a)));
  }
  const g = new THREE.LatheGeometry(pts, 96);
  g.scale(1, 1, PIPIH);
  /* muka depan & belakang diratakan sebagai dudukan medali */
  const titik = g.attributes.position;
  for (let i = 0; i < titik.count; i++) titik.setZ(i, klem(titik.getZ(i), -MUKA_Z, MUKA_Z));
  g.computeVertexNormals();
  /* gradasi cat: gelap & hangat di bawah, terang di atas, sedikit belang */
  const dasar = new THREE.Color(warna);
  const bawah = dasar.clone().offsetHSL(-0.01, 0, -0.045);
  const atas = dasar.clone().offsetHSL(0.006, 0, 0.04);
  const pos = g.attributes.position;
  const cols = [];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const k = klem((y - 0.04) / (HPIN - 0.04));
    if (k < 0.62) c.copy(bawah).lerp(dasar, k / 0.62); else c.copy(dasar).lerp(atas, (k - 0.62) / 0.38);
    const n = Math.sin(x * 91 + y * 47) * Math.sin(y * 83 - z * 67) * 0.018;
    c.offsetHSL(0, 0, n);
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  return g;
};

/* garis sambungan dua cangkang (bidang XY) */
const sambungan = (lebih) => {
  const kanan = [];
  for (let i = 0; i <= 14; i++) { const y = 0.032 + (Y_SINGGUNG - 0.032) * (i / 14); kanan.push([jari(y) + lebih, y, 0]); }
  for (let i = 1; i <= 18; i++) {
    const a = SUDUT + (PI - SUDUT) * (i / 18);
    kanan.push([(R + lebih) * Math.sin(a), YK - (R + lebih) * Math.cos(a), 0]);
  }
  const kiri = kanan.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z]);
  return [...kanan, ...kiri];
};

/* medali enamel putih di muka pin: miniatur kota */
const Medali = ({ cat, frame }) => {
  const z = MUKA_Z;
  const kelip = Math.floor(frame / 12) % 3;
  return (
    <group position={[0, YK, 0]}>
      <group>
      {/* dudukan + bingkai */}
      <Sil p={[0, 0, z - 0.012]} rt={0.081} rb={0.085} h={0.02} rot={[PI / 2, 0, 0]} c={nada(cat, -0.1, -0.012)} r={0.35} seg={64} />
      <Torus p={[0, 0, z - 0.001]} R={0.076} t={0.005} c={nada(cat, 0.1)} r={0.25} m={0.2} />
      <Torus p={[0, 0, z + 0.001]} R={0.064} t={0.0055} c={KROM[0]} r={0.22} m={0.6} />
      <Sil p={[0, 0, z - 0.001]} rt={0.062} h={0.008} rot={[PI / 2, 0, 0]} c="#fffdf6" r={0.4} e="#fff6e0" ei={0.42} seg={64} />
      <Torus p={[0, 0, z + 0.0032]} R={0.054} t={0.0011} c="#e3d6b4" />
      {/* skyline kota timbul */}
      <group position={[0, -0.001, z + 0.0045]} scale={[0.74, 0.74, 0.8]}>
        {[
          [-0.031, 0.026, 0.012, NAVY[1]], [-0.018, 0.043, 0.013, NAVY[0]], [-0.003, 0.033, 0.016, NAVY[3]],
          [0.014, 0.052, 0.013, NAVY[1]], [0.029, 0.029, 0.014, NAVY[0]],
        ].map(([x, h, w, c], i) => (
          <group key={i}>
            <Kotak p={[x, -0.027 + h / 2, 0]} s={[w, h, 0.004]} c={c} />
            <Kotak p={[x, -0.027 + h + 0.0012, 0.0004]} s={[w + 0.002, 0.0024, 0.0045]} c={nada(c, 0.12)} />
            {deret(Math.floor(h / 0.009)).map((j) => [-0.22, 0.22].map((k) => (
              <Kotak key={`${j}${k}`} p={[x + k * w, -0.021 + j * 0.0086, 0.0022]} s={[0.003, 0.004, 0.0008]}
                c={(i + j + kelip + (k > 0 ? 1 : 0)) % 3 ? '#ffe08a' : '#bcd6ea'} e="#ffc94a" ei={(i + j + kelip) % 3 ? 0.45 : 0.05} />
            )))}
          </group>
        ))}
        <Kerucut p={[0.014, 0.032, 0]} rad={0.0055} h={0.012} c={NAVY[1]} seg={4} />
        <Kotak p={[0.014, 0.041, 0]} s={[0.0012, 0.008, 0.0012]} c={NAVY[2]} />
        <Bola p={[0.029, 0.021, 0.001]} rad={0.0042} c="#e2563f" />
        <Kotak p={[0, -0.0295, 0]} s={[0.082, 0.004, 0.0045]} c={HIJAU[0]} />
        <Kotak p={[0, -0.0345, -0.0004]} s={[0.064, 0.003, 0.004]} c={AIR[2]} />
        <Kotak p={[-0.008, -0.04, -0.0006]} s={[0.032, 0.0022, 0.0035]} c={AIR[1]} />
        <Bola p={[-0.029, 0.021, -0.001]} rad={0.007} c="#ffb53a" sk={[1, 1, 0.35]} e="#ff9a1f" ei={0.35} />
      </group>
      {/* sekrup bingkai */}
      {deret(8).map((i) => {
        const a = (i / 8) * PI * 2 + PI / 8;
        return <Sekrup key={i} p={[Math.cos(a) * 0.076, Math.sin(a) * 0.076, z + 0.0058]} rad={0.0048} c={KROM[2]} i={i + 30} />;
      })}
      </group>
      {/* titik cat di sekeliling medali */}
      {deret(36).map((i) => {
        const a = (i / 36) * PI * 2;
        return <Bola key={i} p={[Math.cos(a) * 0.0925, Math.sin(a) * 0.0925, Math.sqrt(R * R - 0.0925 * 0.0925) * PIPIH + 0.0008]} rad={i % 3 ? 0.0022 : 0.0034} c={i % 3 ? nada(cat, -0.13) : '#fff1c4'} seg={8} />;
      })}
    </group>
  );
};

const Pin = ({ cat, frame, malam }) => {
  const badan = useMemo(() => geoBadan(cat), [cat]);
  const tua = nada(cat, -0.17, -0.015);
  const muda = nada(cat, 0.14, 0.01);
  return (
    <group>
      {/* badan */}
      <mesh geometry={badan}>
        <M c="#ffffff" r={0.34} m={0} vc e={cat} ei={malam ? 0.45 : 0.27} />
      </mesh>
      {/* sambungan cangkang */}
      <Tabung titik={sambungan(0.0008)} rad={0.0027} c={nada(cat, -0.09, -0.01)} r={0.35} seg={220} tutup />
      <Tabung titik={sambungan(0.0033)} rad={0.0009} c={muda} r={0.25} seg={220} tutup />
      {/* baut sambungan */}
      {[0.12, YK].map((y, i) => [-1, 1].map((s) => (
        <group key={`${i}${s}`} position={[s * (jari(y) + 0.003), y, 0]} rotation={[0, s * PI / 2, 0]}>
          <Sekrup p={[0, 0, 0]} rad={0.0045} c={KROM[1]} i={i * 2 + s} />
        </group>
      )))}
      <Medali cat={cat} frame={frame} />
      <group rotation={[0, PI, 0]}><Medali cat={cat} frame={frame} /></group>
      {/* alur panel di batang bawah + pita */}
      {[[0.072, tua, 0.0022], [0.083, muda, 0.0016], [0.158, tua, 0.0018]].map(([y, c, tb], i) => (
        <Torus key={i} p={[0, y, 0]} R={jari(y) + 0.0004} t={tb} rot={[PI / 2, 0, 0]} sk={[1, PIPIH, 1]} c={c} r={0.35} />
      ))}
      {/* paku keling pita */}
      {deret(14).map((i) => {
        const a = (i / 14) * PI * 2 + 0.22;
        return <Bola key={i} p={muda && muka(0.147, a, 0.001)} rad={0.0035} c={KROM[0]} m={0.6} r={0.25} seg={10} />;
      })}
      {/* label inventaris kecil */}
      {[1, -1].map((s) => (
        <group key={s} rotation={[0, s > 0 ? 0 : PI, 0]}>
          <group position={[0, 0.123, jari(0.123) * PIPIH + 0.001]} rotation={[0.34, 0, 0]}>
            <Bulat w={0.05} h={0.019} d={0.003} rad={0.003} c={KROM[1]} m={0.5} r={0.3} />
            <Teks t="NO. 01" p={[0, 0, 0.0015]} tinggi={0.008} maks={0.042} c={NAVY[2]} tebal={0.0008} berat={0.55} ei={0} />
          </group>
        </group>
      ))}
      {/* kilap cat */}
      {[1, -1].map((s) => (
        <group key={s} rotation={[0, s > 0 ? 0 : PI, 0]}>
          <Tabung titik={deret(9).map((i) => { const a = PI * (0.60 + i * 0.032); const rr = 0.111; return [Math.cos(a) * rr, YK + Math.sin(a) * rr, Math.sqrt(R * R - rr * rr) * PIPIH + 0.0006]; })}
            rad={0.0036} c="#fffbe8" e="#fff2bd" ei={0.55} seg={30} />
          <Bola p={[Math.cos(PI * 0.92) * 0.111, YK + Math.sin(PI * 0.92) * 0.111, Math.sqrt(R * R - 0.111 * 0.111) * PIPIH + 0.001]} rad={0.0045} c="#fffbe8" e="#fff2bd" ei={0.55} />
        </group>
      ))}
      {/* cat terkelupas & bintik aus */}
      {deret(46).map((i) => {
        const y = 0.045 + acak(i * 13 + 1) * 0.33;
        const a = acak(i * 29 + 5) * PI * 2;
        const dariPusat = Math.hypot(Math.cos(a) * jari(y), y - YK);
        if (dariPusat < 0.1) return null;
        return <Bola key={i} p={muka(y, a, -0.0006)} rad={0.0013 + acak(i + 11) * 0.0022} sk={[1, 0.7, 1]} c={i % 4 === 0 ? '#c9cdd2' : i % 2 ? tua : muda} seg={8} />;
      })}
      {/* ujung: cat runcing + cincin sambung tipis + jarum baja mungil */}
      <Sil p={[0, 0.021, 0]} rt={jari(0.031)} rb={0.0035} h={0.021} c={nada(cat, -0.11, -0.012)} r={0.3} sk={[1, 1, PIPIH]} seg={40} />
      <Torus p={[0, 0.031, 0]} R={jari(0.031)} t={0.0014} rot={[PI / 2, 0, 0]} sk={[1, PIPIH, 1]} c={tua} r={0.3} seg={32} />
      <Sil p={[0, 0.0055, 0]} rt={0.0036} rb={0.0008} h={0.011} c={KROM[0]} m={0.7} r={0.22} seg={16} />
    </group>
  );
};

/* =====================================================================
 * GERAK MEMANTUL
 * ===================================================================== */
const JATUH = 0.3;
const PANTUL = [[0.3, 0.3, 0.07], [0.6, 0.22, 0.028], [0.82, 0.13, 0.008]];   // [mulai, lama, tinggi]
const BENTUR = [[JATUH, 0.2], [0.6, 0.1], [0.82, 0.05], [0.95, 0.02]];        // [waktu, gepeng]

const gerakPin = (t, bergerak) => {
  let y = 0;
  if (t < JATUH) y = 0.22 * (1 - (t / JATUH) ** 2);
  PANTUL.forEach(([m, l, h]) => { if (t >= m && t < m + l) y = h * 4 * ((t - m) / l) * (1 - (t - m) / l); });
  let gepeng = BENTUR.reduce((n, [tb, a]) => n + a * Math.exp(-(((t - tb) / 0.04) ** 2)), 0);
  /* lompatan kecil berkala setelah diam */
  const periode = bergerak ? 0.8 : 2.6;
  if (t > 1.8) {
    const f = (t - 1.8) % periode;
    if (f < 0.36) y += 0.035 * 4 * (f / 0.36) * (1 - f / 0.36);
    gepeng += 0.08 * Math.exp(-(((f - 0.38) / 0.045) ** 2));
  }
  const regang = t < JATUH ? 0.1 * (t / JATUH) * (t < JATUH - 0.05 ? 1 : (JATUH - t) / 0.05) : 0;
  return { y, sy: 1 - gepeng + regang, sx: 1 + gepeng * 0.6 - regang * 0.4, muncul: klem(0.65 + (t / 0.18) * 0.35) };
};

/* =====================================================================
 * KOMPONEN UTAMA
 * ===================================================================== */
export default function PinLokasi({ warna, malam = false, frame = 0, fps = 30, bergerak = false, teks }) {
  const cat = warna || KUNING;
  const nama = teks || 'LONGYEARBYEN';
  const sub = teks ? 'PETA KOTA' : "78°13' LU · 15°38' BT";
  const t = frame / (fps || 30);
  const g = gerakPin(t, bergerak);
  const ayun = Math.sin(t * 1.6) * 0.07 * klem((t - 1) / 0.5);

  return (
    <group rotation={[0, PI / 2, 0]}>
      <KotakNama nama={nama} sub={sub} frame={frame} malam={malam} />
      <MaketPeta frame={frame} fps={fps || 30} malam={malam} bergerak={bergerak} />

      {/* bayangan di bawah pin */}
      <Sil p={[0, TOP + 0.0052, 0]} rt={0.032 - g.y * 0.07} h={0.0006} c="#6b5433" op={klem(0.55 - g.y * 1.8)} seg={32} sk={[1, 1, 0.7]} />

      {/* cincin sinyal */}
      {t > JATUH && [0, 1, 2].map((i) => {
        const w = ((t - JATUH) * 0.7 + i / 3) % 1;
        if (i / 3 > (t - JATUH) * 0.7) return null;
        return <Torus key={i} p={[0, TOP + 0.007, 0]} R={0.028 + w * 0.085} t={0.0028 * (1 - w) + 0.0006} rot={[PI / 2, 0, 0]} c="#ffb11f" e="#ff9d00" ei={0.6} op={0.9 * (1 - w)} />;
      })}

      {/* cipratan debu saat mendarat */}
      {t > JATUH && t < JATUH + 0.35 && deret(14).map((i) => {
        const w = (t - JATUH) / 0.35;
        const a = (i / 14) * PI * 2 + acak(i);
        const d = 0.025 + w * (0.05 + acak(i + 3) * 0.03);
        return <Bola key={i} p={[Math.cos(a) * d, TOP + 0.008 + Math.sin(w * PI) * 0.022, Math.sin(a) * d]} rad={0.006 * (1 - w) + 0.001} c="#efe0b4" op={0.9 * (1 - w)} seg={8} />;
      })}

      {/* pin */}
      <group position={[0, TOP + 0.0035 + g.y, 0]} rotation={[0, ayun, 0]} scale={[g.sx * g.muncul, g.sy * g.muncul, g.sx * g.muncul]}>
        <Pin cat={cat} frame={frame} malam={malam} />
      </group>
      {/* ring karet tempat ujung menancap */}
      <Torus p={[0, TOP + 0.0065, 0]} R={0.012} t={0.0036} rot={[PI / 2, 0, 0]} c="#35302b" r={0.9} seg={32} />

      {/* kilau berkelip di sekitar kepala pin */}
      {t > 1 && [[-0.165, 0.5, 0.02], [0.17, 0.46, 0.01], [0.145, 0.33, 0.05], [-0.15, 0.34, -0.03]].map(([x, y, z], i) => {
        const s = Math.max(0, Math.sin(frame / 7 + i * 1.9));
        if (s < 0.15) return null;
        return (
          <group key={i} position={[x, y, z]} scale={s}>
            {[0, PI / 2].map((a) => (
              <Bola key={a} p={[0, 0, 0]} rad={0.016} rot={[0, 0, a]} sk={[1, 0.13, 0.13]} c="#fff2b8" e="#ffd95a" ei={1.1} seg={10} />
            ))}
            <Bola p={[0, 0, 0]} rad={0.0035} c="#ffffff" e="#ffffff" ei={0.8} seg={8} />
          </group>
        );
      })}

      {malam && <pointLight position={[0, 0.4, 0.2]} color="#ffd27a" intensity={0.25} distance={1.2} />}
    </group>
  );
}
