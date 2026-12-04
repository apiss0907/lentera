import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Balok potongan melintang tanah Arktik (diorama museum geologi) 1,5 x ±1 x 0,6 m.
 *
 * Acuan benda nyata:
 *  - blok diagram permafrost di museum: salju, lapisan aktif (gambut + tanah mencair musiman, berakar),
 *    muka permafrost (batas 0 °C), permafrost berisi lensa es mendatar, urat/baji es berbentuk V,
 *    sisa organik beku dan gading mammoth, lalu batuan dasar yang retak berblok-blok
 *  - permukaan tundra: rumput kapas (Eriophorum), willow kerdil, lumut kerak, batu, jejak rusa kutub
 *  - alat ukur lapangan: lubang bor berpipa dengan rantai termistor, kotak pencatat data bertenaga surya,
 *    patok survei berbendera, mistar kedalaman
 *
 * Arah: muka utama (panjang 1,5 m) menghadap +X (dibangun menghadap +Z lalu diputar).
 *       Pakai hadap "depan" agar muka utama menghadap kamera. Keempat sisi tetap berdetail dan berlabel.
 * Gerak (dari props.frame): kristal & baji es berkilau pelan, bintang kilau berkelip di es dan salju,
 *       bendera berkibar, rumput kapas bergoyang, lampu pencatat data & sensor lubang bor berdenyut.
 */
export const meta = {
  nama: 'penampang_permafrost',
  jenis: 'properti',
  keterangan: 'balok potongan melintang tanah 1,5 m (salju, lapisan aktif, permafrost berkristal es, batuan) berlabel PERMAFROST (hadap depan)',
  ukuran: 1.5,
};

/* ================= util ================= */
const PI = Math.PI;
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const antara = (i, a, b) => a + acak(i) * (b - a);
const pilih = (arr, i) => arr[Math.floor(acak(i * 1.37 + 5.1) * arr.length) % arr.length];
const deret = (n) => Array.from({ length: n }, (_, i) => i);

/* ================= ukuran ================= */
const W = 1.5;
const D = 0.6;

/* batas antar lapisan sebagai fungsi x */
const gelombang = (y, a, f, g) => (x) => y + a * Math.sin(x * f + g) + a * 0.45 * Math.sin(x * f * 2.7 + g * 2.3);
const B0 = () => 0.045;                              // alas kayu -> batuan
const B1 = gelombang(0.285, 0.024, 6.1, 0.8);        // batuan -> permafrost
const B2 = gelombang(0.725, 0.012, 7.3, 2.1);        // permafrost -> lapisan aktif (muka permafrost)
const B3 = gelombang(0.845, 0.011, 8.9, 4.0);        // lapisan aktif -> salju
const B4 = gelombang(0.945, 0.016, 5.2, 1.3);        // permukaan salju

/* ================= warna ================= */
const SALJU = ['#f4f8fc', '#e6eef7', '#ffffff', '#d7e4f1', '#c9daec'];
const TANAH = ['#7a4f2e', '#8d5f38', '#654026', '#9b7048', '#53331f', '#a98258'];
const GAMBUT = ['#3f2a1b', '#4c3220', '#33221a'];
const BEKU = ['#6E6152', '#7b6d5d', '#625648', '#857866', '#574c40', '#716b62'];
const BATU = ['#7d838c', '#6a7078', '#929791', '#5a6068', '#848089', '#a2a29c'];
const ES = ['#a9dcf2', '#c3eafa', '#8fcdea', '#ddf5ff', '#9fd6ee'];
const KAYU = ['#6b4327', '#7f5230', '#57361f', '#8f6138'];
const KUNINGAN = ['#c9a04c', '#e2c277', '#a07d35'];
const HIJAU = ['#6f7d3a', '#8a8f45', '#566b34', '#9a7b34', '#a35a2c'];
const LUMUT = ['#c7cfae', '#aab57c', '#d9d6bd', '#8e9a55', '#c2a04e'];

/* ================= geometri bersama ================= */
const GEO = {
  bola: new THREE.SphereGeometry(1, 20, 14),
  kerikil: new THREE.SphereGeometry(1, 7, 5),
  bongkah: new THREE.SphereGeometry(1, 6, 4),
  okta: new THREE.SphereGeometry(1, 4, 2),
  kotak: new THREE.BoxGeometry(1, 1, 1),
  sil: new THREE.CylinderGeometry(1, 1, 1, 24),
  prisma: new THREE.CylinderGeometry(1, 1, 1, 6),
  lancip: new THREE.ConeGeometry(1, 1, 6),
  kerucut: new THREE.ConeGeometry(1, 1, 14),
};

const Mat = ({ c, r = 0.85, m = 0, e, ei = 0, op, flat }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={ei}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null} flatShading={!!flat} />
);

/* satu bentuk dasar berskala */
const B = ({ g = 'kotak', p, s, rot, c, r, m, e, ei, op, flat }) => (
  <mesh geometry={GEO[g]} position={p} scale={s} rotation={rot} userData={{ garisTipis: 0 }}>
    <Mat c={c} r={r} m={m} e={e} ei={ei} op={op} flat={flat} />
  </mesh>
);

const Tabung = ({ titik, rad, c, r, m, e, ei, op, seg = 24 }) => {
  const kunci = JSON.stringify(titik);
  const g = useMemo(() => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(titik.map((q) => new THREE.Vector3(...q))), seg, rad, 6, false), [kunci, rad, seg]);
  return <mesh geometry={g} userData={{ garisTipis: 0 }}><Mat c={c} r={r} m={m} e={e} ei={ei} op={op} /></mesh>;
};

/* prisma hasil ekstrusi bentuk 2D, berpusat di sumbu Z */
const Ekstrusi = ({ titik, tebal, bevel = 0.004, p, c, r, m, e, ei, op, flat }) => {
  const kunci = JSON.stringify(titik);
  const g = useMemo(() => {
    const s = new THREE.Shape(titik.map((q) => new THREE.Vector2(q[0], q[1])));
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: Math.max(0.001, tebal - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel,
      bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2,
    });
    geo.translate(0, 0, -Math.max(0.001, tebal - bevel * 2) / 2);
    return geo;
  }, [kunci, tebal, bevel]);
  return <mesh geometry={g} position={p}><Mat c={c} r={r} m={m} e={e} ei={ei} op={op} flat={flat} /></mesh>;
};

/* satu lapisan tanah: profil bergelombang bawah & atas, diekstrusi sedalam D */
const Lapisan = ({ bawah, atas, c, r = 0.95, e, ei }) => {
  const n = 60;
  const titik = [
    ...deret(n + 1).map((i) => { const x = -W / 2 + (W * i) / n; return [x, bawah(x)]; }),
    ...deret(n + 1).map((i) => { const x = W / 2 - (W * i) / n; return [x, atas(x)]; }),
  ];
  return <Ekstrusi titik={titik} tebal={D} bevel={0.006} c={c} r={r} e={e} ei={ei} />;
};

/* ================= huruf timbul ================= */
const GLIF = {
  P: [4, [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]]]],
  E: [3.6, [[[3.6, 6], [0, 6], [0, 0], [3.6, 0]], [[0, 3], [2.8, 3]]]],
  R: [4, [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]], [[2, 3], [4, 0]]]],
  M: [5, [[[0, 0], [0, 6], [2.5, 2.6], [5, 6], [5, 0]]]],
  A: [4, [[[0, 0], [0, 4], [2, 6], [4, 4], [4, 0]], [[0, 2.4], [4, 2.4]]]],
  F: [3.6, [[[3.6, 6], [0, 6], [0, 0]], [[0, 3], [2.8, 3]]]],
  O: [4, [[[1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0]]]],
  S: [4, [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 4], [1, 3], [3, 3], [4, 2], [4, 1], [3, 0], [1, 0], [0, 1]]]],
  T: [4, [[[0, 6], [4, 6]], [[2, 6], [2, 0]]]],
  C: [4, [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1]]]],
  B: [4, [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]], [[3, 3], [4, 2], [4, 1], [3, 0], [0, 0]]]],
  H: [4, [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]]],
  '0': [4, [[[1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0]]]],
  '1': [2.4, [[[0, 4.6], [1.6, 6], [1.6, 0]], [[0.4, 0], [2.4, 0]]]],
  '2': [4, [[[0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [0, 0], [4, 0]]]],
  '3': [4, [[[0, 6], [4, 6], [1.8, 3.5], [3, 3.5], [4, 2.5], [4, 1], [3, 0], [1, 0], [0, 1]]]],
  '-': [2.4, [[[0, 3], [2.4, 3]]]],
  '°': [1.8, [[[0.3, 4.4], [0.3, 5.7], [1.5, 5.7], [1.5, 4.4], [0.3, 4.4]]]],
  ' ': [2.2, []],
};

const Teks = ({ t, p, tinggi, c, berat = 0.55, tebal = 0.008, e, ei = 0 }) => {
  const geo = useMemo(() => {
    const kar = t.split('').filter((h) => GLIF[h]);
    const sela = 1.8;
    const total = kar.reduce((n, h) => n + GLIF[h][0] + sela, 0) - sela;
    const u = tinggi / 6;
    const s = berat * u;
    const bentuk = [];
    let x = -total / 2;
    kar.forEach((h) => {
      const [w, garis] = GLIF[h];
      garis.forEach((g) => {
        for (let k = 0; k < g.length - 1; k++) {
          const ax = (x + g[k][0]) * u, ay = (g[k][1] - 3) * u, bx = (x + g[k + 1][0]) * u, by = (g[k + 1][1] - 3) * u;
          const th = Math.atan2(by - ay, bx - ax);
          const pts = [];
          for (let j = 0; j <= 6; j++) { const a = th - PI / 2 + (j / 6) * PI; pts.push(new THREE.Vector2(bx + Math.cos(a) * s, by + Math.sin(a) * s)); }
          for (let j = 0; j <= 6; j++) { const a = th + PI / 2 + (j / 6) * PI; pts.push(new THREE.Vector2(ax + Math.cos(a) * s, ay + Math.sin(a) * s)); }
          bentuk.push(new THREE.Shape(pts));
        }
      });
      x += w + sela;
    });
    return new THREE.ExtrudeGeometry(bentuk, { depth: tebal, bevelEnabled: false });
  }, [t, tinggi, berat, tebal]);
  return <mesh position={p} geometry={geo} userData={{ garisTipis: 0 }}><Mat c={c} r={0.5} e={e} ei={ei} /></mesh>;
};

/* ================= es ================= */
/* denyut kilau pelan 0..1, periode ±2-3 detik */
const denyut = (t, i) => 0.5 + 0.5 * Math.sin(t * (2.0 + acak(i + 3) * 1.1) + acak(i + 7) * PI * 2);

/* kristal heksagonal berujung lancip */
const Kristal = ({ p, rad, h, rot, i, t }) => {
  const c = pilih(ES, i);
  const nyala = 0.14 + 0.42 * denyut(t, i);
  return (
    <group position={p} rotation={rot}>
      <B g="prisma" s={[rad, h, rad]} c={c} r={0.12} m={0.1} e="#4fb4e8" ei={nyala} flat />
      <B g="lancip" p={[0, h / 2 + rad * 0.8, 0]} s={[rad, rad * 1.6, rad]} c="#e4f7ff" r={0.1} e="#6cc6f2" ei={nyala * 1.1} flat />
      <B g="lancip" p={[0, -h / 2 - rad * 0.5, 0]} rot={[PI, 0, 0]} s={[rad, rad, rad]} c={c} r={0.15} e="#4fb4e8" ei={nyala * 0.8} flat />
      <B p={[0, 0, rad * 0.9]} s={[rad * 0.16, h * 0.75, rad * 0.1]} c="#ffffff" r={0.1} e="#bfe9ff" ei={nyala} />
    </group>
  );
};

const Gugus = ({ p, besar = 1, i, t }) => (
  <group position={p}>
    <B g="kerikil" p={[0, -0.006 * besar, -0.004]} s={[0.04 * besar, 0.024 * besar, 0.008]} c="#b9dfee" r={0.3} e="#3b8fbd" ei={0.2} flat />
    <Kristal p={[0, 0.006 * besar, 0.007]} rad={0.012 * besar} h={0.038 * besar} rot={[0.15, 0, antara(i, -0.25, 0.25)]} i={i} t={t} />
    <Kristal p={[-0.022 * besar, -0.004 * besar, 0.005]} rad={0.008 * besar} h={0.027 * besar} rot={[0.1, 0, antara(i + 1, 0.5, 1.0)]} i={i + 11} t={t} />
    <Kristal p={[0.022 * besar, -0.006 * besar, 0.005]} rad={0.009 * besar} h={0.024 * besar} rot={[0.1, 0, antara(i + 2, -1.1, -0.55)]} i={i + 23} t={t} />
    <B g="okta" p={[antara(i + 4, -0.03, 0.03) * besar, -0.024 * besar, 0.006]} s={[0.008, 0.008, 0.008]} c={pilih(ES, i + 4)} r={0.1} e="#4fb4e8" ei={0.3} flat />
  </group>
);

/* bintang kilau empat ujung */
const Kilau = ({ p, i, t, besar = 1 }) => {
  const k = Math.pow(Math.max(0, Math.sin(t * (1.3 + acak(i) * 0.8) + acak(i + 31) * PI * 2)), 6);
  const s = besar * (0.12 + k);
  return (
    <group position={p} scale={s} rotation={[0, 0, t * 0.25 + i]}>
      <B g="okta" s={[0.026, 0.003, 0.002]} c="#ffffff" e="#e8f8ff" ei={1} />
      <B g="okta" s={[0.003, 0.026, 0.002]} c="#ffffff" e="#e8f8ff" ei={1} />
      <B g="okta" s={[0.006, 0.006, 0.003]} c="#ffffff" e="#ffffff" ei={1} />
    </group>
  );
};

/* ================= empat muka potongan ================= */
/* u = koordinat mendatar di muka; X(u) = x dunia untuk membaca batas lapisan; z lokal = keluar dari muka */
const MUKA = [
  { id: 'depan', L: W, pos: [0, 0, D / 2], rot: 0, X: (u) => u, seed: 100, utama: true },
  { id: 'belakang', L: W, pos: [0, 0, -D / 2], rot: PI, X: (u) => -u, seed: 400, utama: true },
  { id: 'kanan', L: D, pos: [W / 2, 0, 0], rot: PI / 2, X: () => W / 2, seed: 700, utama: false },
  { id: 'kiri', L: D, pos: [-W / 2, 0, 0], rot: -PI / 2, X: () => -W / 2, seed: 1000, utama: false },
];

/* daerah yang dikosongkan dari hiasan (label, baji es, lubang bor, mistar) */
const daerahPakai = (mk) => (mk.utama
  ? [
    [-0.4, 0.4, 0.448, 0.622],                                        // papan label
    ...(mk.id === 'depan' ? [[-0.57, -0.43, 0.36, 0.74], [0.5, 0.61, 0.2, 0.9], [-0.75, -0.63, 0.04, 0.9]] : []),
    ...(mk.id === 'depan' ? [[0.08, 0.42, 0.3, 0.43]] : []),          // gading
  ]
  : [[-0.26, 0.26, 0.47, 0.6]]);
const bebas = (mk, u, y, tepi = 0.01) => !daerahPakai(mk).some(([a, b, c, d]) => u > a - tepi && u < b + tepi && y > c - tepi && y < d + tepi);

/* ---------- batuan dasar berblok ---------- */
const MukaBatuan = ({ mk }) => {
  const { L, X, seed } = mk;
  const blok = [];
  const baris = 3;
  for (let b = 0; b < baris; b++) {
    let u = -L / 2 + 0.004;
    let k = 0;
    while (u < L / 2 - 0.02) {
      const i = seed + b * 40 + k;
      let lebar = antara(i, 0.07, 0.17);
      if (L / 2 - (u + lebar) < 0.06) lebar = L / 2 - u - 0.004;
      const tengah = u + lebar / 2;
      const dasar = B0() + 0.004;
      const tinggiKol = B1(X(tengah)) - 0.008 - dasar;
      const h = tinggiKol / baris;
      blok.push({ i, u: tengah, y: dasar + h * (b + 0.5), w: lebar - 0.007, h: h - 0.006 });
      u += lebar;
      k += 1;
    }
  }
  return (
    <group>
      {blok.map(({ i, u, y, w, h }) => {
        const a = w / 2, t = h / 2;
        const j = (n) => antara(i * 3 + n, 0.004, 0.018);
        const bentuk = [
          [-a + j(1), -t], [a - j(2), -t + j(3) * 0.3], [a, -t + j(4)], [a - j(5) * 0.4, t - j(6)],
          [a - j(7), t], [j(8) - 0.01, t - j(9) * 0.4], [-a + j(10), t], [-a, t - j(11)], [-a + j(12) * 0.3, -t + j(13)],
        ];
        const tonjol = antara(i + 2, 0.012, 0.028);
        return (
          <group key={i} position={[u, y, 0]}>
            <Ekstrusi titik={bentuk} tebal={tonjol} bevel={0.005} p={[0, 0, tonjol / 2 - 0.003]} c={pilih(BATU, i)} r={0.9} flat />
            {/* bercak mineral & retakan */}
            <B g="kerikil" p={[antara(i + 5, -a * 0.5, a * 0.5), antara(i + 6, -t * 0.4, t * 0.4), tonjol - 0.003]}
              s={[0.012 + acak(i + 8) * 0.012, 0.006, 0.002]} c={pilih(BATU, i + 9)} flat />
            {deret(3).map((n) => (
              <B key={n} g="okta" p={[antara(i + 20 + n, -a * 0.75, a * 0.75), antara(i + 30 + n, -t * 0.7, t * 0.7), tonjol - 0.002]}
                s={[0.0045, 0.0045, 0.002]} c={n === 0 ? '#d9d4c4' : '#3f444b'} r={0.4} m={0.3} />
            ))}
            {acak(i + 11) > 0.6 ? (
              <Tabung seg={8} rad={0.0016} c="#3d4148" titik={[
                [-a * 0.5, t * 0.6, tonjol - 0.002], [-a * 0.1, t * 0.05, tonjol - 0.001],
                [a * 0.12, -t * 0.1, tonjol - 0.001], [a * 0.35, -t * 0.65, tonjol - 0.002]]} />
            ) : null}
          </group>
        );
      })}
      {/* urat kuarsa miring: serpihan pipih terputus-putus yang menempel di blok */}
      {[[-0.47, 0.085, -0.1, 0.19, 12], [0.14, 0.08, 0.3, 0.2, 9]].map(([u0, y0, u1, y1, jml], v) => deret(jml).map((k) => {
        const f = k / (jml - 1);
        const i = seed + 40 + v * 30 + k;
        const sudut = Math.atan2(y1 - y0, (u1 - u0) * L);
        return <B key={`q${v}-${k}`} g="bongkah" p={[(u0 + (u1 - u0) * f) * L, y0 + (y1 - y0) * f + antara(i, -0.007, 0.007), 0.022]}
          rot={[0, 0, sudut + antara(i + 1, -0.3, 0.3)]} s={[antara(i + 2, 0.009, 0.019), antara(i + 3, 0.0025, 0.005), 0.005]}
          c={pilih(['#d8d6cd', '#c4bfb2', '#ebe8de'], i)} r={0.35} flat />;
      }))}
      {/* es di celah batuan */}
      {deret(Math.round(L * 7)).map((n) => (
        <B key={'e' + n} g="okta" p={[antara(seed + 60 + n, -L / 2 + 0.03, L / 2 - 0.03), antara(seed + 80 + n, 0.09, 0.23), 0.024]}
          s={[0.007, 0.012, 0.005]} rot={[0, 0, antara(seed + 90 + n, -1, 1)]} c={pilih(ES, n)} r={0.15} e="#4fb4e8" ei={0.3} flat />
      ))}
    </group>
  );
};

/* ---------- permafrost ---------- */
const MukaBeku = ({ mk, t }) => {
  const { L, X, seed } = mk;
  const dalam = (i, tepi = 0.025) => {
    const u = antara(i, -L / 2 + tepi, L / 2 - tepi);
    const y = antara(i + 0.5, B1(X(u)) + 0.025, B2(X(u)) - 0.025);
    return [u, y];
  };
  const luas = L / W;
  return (
    <group>
      {/* bercak sedimen beku */}
      {deret(Math.round(80 * luas) + 8).map((n) => {
        const i = seed + n * 1.7;
        const [u, y] = dalam(i, 0.04);
        if (!bebas(mk, u, y)) return null;
        return <B key={'b' + n} g="kerikil" p={[u, y, 0.0005 + acak(i + 2) * 0.0015]} rot={[0, 0, antara(i + 3, -0.25, 0.25)]}
          s={[antara(i + 4, 0.018, 0.038), antara(i + 5, 0.006, 0.014), 0.003]} c={pilih(BEKU, i + 6)} flat />;
      })}
      {/* butiran & kerikil beku */}
      {deret(Math.round(120 * luas) + 10).map((n) => {
        const i = seed + 53 + n * 2.3;
        const [u, y] = dalam(i, 0.015);
        if (!bebas(mk, u, y)) return null;
        const s = antara(i + 2, 0.003, 0.009);
        return <B key={'k' + n} g="bongkah" p={[u, y, 0.002]} rot={[acak(i) * 3, acak(i + 1) * 3, 0]} s={[s * 1.3, s, s * 0.7]}
          c={pilih(['#4a4138', '#968a78', '#8b8780', '#5f5144', '#b0a490'], i + 3)} flat />;
      })}
      {/* lensa es mendatar (es segregasi) */}
      {deret(Math.round(42 * luas) + 6).map((n) => {
        const i = seed + 211 + n * 3.1;
        const [u, y] = dalam(i, 0.06);
        if (!bebas(mk, u, y, 0.035)) return null;
        const pj = antara(i + 2, 0.022, 0.055);
        const miring = antara(i + 3, -0.14, 0.14);
        return (
          <group key={'l' + n} position={[u, y, 0.002]} rotation={[0, 0, miring]}>
            <B g="bola" s={[pj, antara(i + 4, 0.0028, 0.0058), 0.006]} c={pilih(ES, i + 5)} r={0.15} e="#3f9fd6" ei={0.14 + 0.26 * denyut(t, i)} />
            <B g="bola" p={[pj * 0.7, -0.006, -0.001]} s={[pj * 0.5, 0.0022, 0.004]} c="#d6f1fc" r={0.2} e="#5cb2e0" ei={0.2} />
          </group>
        );
      })}
      {/* retakan dingin */}
      {deret(Math.max(2, Math.round(7 * luas))).map((n) => {
        const i = seed + 307 + n * 5;
        const u = -L / 2 + (L * (n + 0.5)) / Math.max(2, Math.round(7 * luas));
        const y = B2(X(u)) - 0.012;
        const pj = antara(i, 0.05, 0.12);
        if (!bebas(mk, u, y - pj / 2, 0.02)) return null;
        return <Tabung key={'r' + n} seg={10} rad={0.0022} c="#3f362d" titik={[
          [u, y, 0.003], [u + antara(i + 1, -0.02, 0.02), y - pj * 0.35, 0.004],
          [u + antara(i + 2, -0.025, 0.025), y - pj * 0.7, 0.004], [u + antara(i + 3, -0.02, 0.02), y - pj, 0.002]]} />;
      })}
      {/* sisa tumbuhan membeku */}
      {deret(Math.max(2, Math.round(9 * luas))).map((n) => {
        const i = seed + 389 + n * 7;
        const [u, y] = dalam(i, 0.05);
        if (!bebas(mk, u, y, 0.04)) return null;
        return (
          <group key={'o' + n} position={[u, y, 0.004]} rotation={[0, 0, antara(i + 2, -1, 1)]}>
            <Tabung seg={8} rad={0.0017} c="#2f2318" titik={[[-0.028, 0, 0], [-0.006, 0.008, 0.002], [0.012, 0.001, 0.002], [0.03, 0.01, 0]]} />
            <Tabung seg={4} rad={0.0012} c="#3a2a1a" titik={[[-0.006, 0.008, 0.002], [0.002, 0.024, 0.001]]} />
            <B g="okta" p={[0.004, 0.027, 0.001]} s={[0.005, 0.008, 0.002]} c="#8a6a2e" />
          </group>
        );
      })}
    </group>
  );
};

/* posisi gugus kristal per muka [u, y, besar] */
const POS_KRISTAL = {
  depan: [
    [-0.36, 0.675, 0.9], [-0.18, 0.66, 1.15], [0.03, 0.678, 0.8], [0.23, 0.655, 1.2], [0.42, 0.676, 0.85], [0.68, 0.64, 1.1],
    [-0.66, 0.58, 0.8], [-0.35, 0.385, 1.25], [-0.17, 0.35, 0.8], [-0.04, 0.402, 1.0], [0.46, 0.5, 1.1], [0.67, 0.44, 0.9],
    [-0.47, 0.335, 0.7], [0.65, 0.345, 0.75], [0.45, 0.35, 0.8], [-0.62, 0.43, 0.9],
  ],
  belakang: [
    [-0.62, 0.65, 1.0], [-0.4, 0.675, 0.85], [-0.17, 0.655, 1.2], [0.08, 0.675, 0.8], [0.34, 0.66, 1.1], [0.6, 0.67, 0.9],
    [-0.52, 0.52, 1.2], [0.55, 0.54, 1.15], [-0.62, 0.37, 0.9], [-0.34, 0.385, 1.25], [-0.08, 0.36, 0.85], [0.17, 0.39, 1.15],
    [0.43, 0.35, 0.8], [0.66, 0.41, 1.0],
  ],
  kanan: [[-0.17, 0.66, 1.0], [0.08, 0.675, 0.75], [0.2, 0.64, 0.9], [-0.14, 0.39, 1.2], [0.13, 0.36, 0.95], [0.02, 0.425, 0.7]],
  kiri: [[-0.19, 0.65, 0.85], [0.03, 0.665, 1.15], [0.2, 0.67, 0.7], [-0.1, 0.37, 1.0], [0.15, 0.4, 1.2], [-0.2, 0.43, 0.7]],
};

/* ---------- lapisan aktif ---------- */
const MukaAktif = ({ mk }) => {
  const { L, X, seed } = mk;
  const luas = L / W;
  return (
    <group>
      {/* remah tanah */}
      {deret(Math.round(190 * luas) + 12).map((n) => {
        const i = seed + n * 1.9;
        const u = antara(i, -L / 2 + 0.012, L / 2 - 0.012);
        const y = antara(i + 1, B2(X(u)) + 0.01, B3(X(u)) - 0.03);
        if (mk.id === 'depan' && !bebas(mk, u, y, 0)) return null;
        const s = antara(i + 2, 0.005, 0.013);
        return <B key={n} g="bongkah" p={[u, y, 0.001]} rot={[acak(i) * 3, 0, acak(i + 3) * 3]} s={[s * 1.3, s, s * 0.8]} c={pilih(TANAH, i + 4)} flat />;
      })}
      {/* kerikil */}
      {deret(Math.max(3, Math.round(16 * luas))).map((n) => {
        const i = seed + 131 + n * 4.3;
        const u = -L / 2 + (L * (n + antara(i, 0.2, 0.8))) / Math.max(3, Math.round(16 * luas));
        const y = antara(i + 1, B2(X(u)) + 0.025, B3(X(u)) - 0.045);
        if (mk.id === 'depan' && !bebas(mk, u, y, 0.012)) return null;
        return <B key={'k' + n} g="kerikil" p={[u, y, 0.006]} rot={[0, 0, antara(i + 2, -0.5, 0.5)]}
          s={[antara(i + 3, 0.012, 0.022), antara(i + 4, 0.008, 0.014), 0.009]} c={pilih(['#b7a690', '#8f8a83', '#a58a70', '#c9bca6'], i)} flat />;
      })}
      {/* akar bercabang dari permukaan */}
      {deret(Math.max(3, Math.round(15 * luas))).map((n) => {
        const jml = Math.max(3, Math.round(15 * luas));
        const i = seed + 177 + n * 6.1;
        const u = -L / 2 + (L * (n + 0.5)) / jml + antara(i, -0.015, 0.015);
        if (mk.id === 'depan' && !bebas(mk, u, 0.8, 0.02)) return null;
        const y = B3(X(u)) - 0.018;
        const pj = Math.min(y - B2(X(u)) - 0.006, antara(i + 1, 0.05, 0.095));
        const a = antara(i + 2, -0.02, 0.02);
        return (
          <group key={'a' + n}>
            <Tabung seg={10} rad={0.0024} c="#d0ac78" titik={[[u, y, 0.004], [u + a, y - pj * 0.35, 0.01], [u - a * 0.4, y - pj * 0.7, 0.009], [u + a * 0.8, y - pj, 0.004]]} />
            <Tabung seg={6} rad={0.0013} c="#bd955f" titik={[[u + a, y - pj * 0.35, 0.01], [u + a + 0.016, y - pj * 0.5, 0.01], [u + a + 0.024, y - pj * 0.72, 0.004]]} />
            <Tabung seg={6} rad={0.0012} c="#bd955f" titik={[[u - a * 0.4, y - pj * 0.7, 0.009], [u - a * 0.4 - 0.018, y - pj * 0.8, 0.008], [u - a * 0.4 - 0.028, y - pj * 0.95, 0.003]]} />
          </group>
        );
      })}
      {/* horizon gambut gelap di puncak lapisan */}
      {deret(Math.round(L / 0.028)).map((n) => {
        const i = seed + 251 + n;
        const u = -L / 2 + 0.014 + n * ((L - 0.028) / Math.max(1, Math.round(L / 0.028) - 1));
        return (
          <group key={'g' + n}>
            <B g="kerikil" p={[u, B3(X(u)) - 0.016, 0.002]} s={[0.022, antara(i, 0.01, 0.017), 0.008]} c={pilih(GAMBUT, i)} flat />
            {acak(i + 4) > 0.55 ? <B g="okta" p={[u + 0.006, B3(X(u)) - 0.022, 0.01]} rot={[0, 0, antara(i + 5, -1.4, 1.4)]} s={[0.0025, 0.012, 0.002]} c={pilih(['#b58a45', '#8a7a38', '#a5642f'], i)} /> : null}
          </group>
        );
      })}
    </group>
  );
};

/* ---------- salju tepi: gumpalan menggantung, urat padatan, tetesan es ---------- */
const MukaSalju = ({ mk, t }) => {
  const { L, X, seed } = mk;
  const n = Math.round(L / 0.05);
  const garis = (geser, amp, fase) => deret(13).map((k) => {
    const u = -L / 2 + 0.02 + ((L - 0.04) * k) / 12;
    return [u, B3(X(u)) + (B4(X(u)) - B3(X(u))) * geser + Math.sin(k * 1.7 + fase) * amp, 0.001];
  });
  return (
    <group>
      {/* gumpalan firn (salju lama memadat) pada potongan */}
      {deret(Math.round(L * 90)).map((k) => {
        const i = seed + 520 + k * 1.6;
        const u = antara(i, -L / 2 + 0.025, L / 2 - 0.025);
        const y = antara(i + 1, B3(X(u)) + 0.018, B4(X(u)) - 0.02);
        return <B key={'fr' + k} g="kerikil" p={[u, y, 0]} rot={[0, 0, antara(i + 2, -0.2, 0.2)]}
          s={[antara(i + 3, 0.008, 0.024), antara(i + 4, 0.003, 0.007), 0.004]} c={pilih(['#ffffff', '#d3e2f2', '#bcd2ea', '#eef5fc'], i + 5)} r={0.7} flat />;
      })}
      <Tabung seg={60} rad={0.0028} c="#bfd3ea" titik={garis(0.34, 0.004, seed)} />
      <Tabung seg={60} rad={0.0022} c="#cfdff0" titik={garis(0.66, 0.005, seed + 2)} />
      {deret(n).map((k) => {
        const i = seed + k * 2.7;
        const u = -L / 2 + (L / n) * (k + 0.5);
        const rx = Math.min(L / 2 - Math.abs(u), antara(i, 0.024, 0.038));
        return (
          <group key={k}>
            <B g="bola" p={[u, B4(X(u)) - 0.008, -0.004]} s={[rx, antara(i + 1, 0.012, 0.022), 0.018]} c={pilih(SALJU, i)} r={0.75} e="#8fb4d8" ei={0.07} />
            <B g="bola" p={[u, B3(X(u)) + 0.006, 0]} s={[rx * 0.8, antara(i + 2, 0.008, 0.017), 0.01]} c={pilih(SALJU, i + 3)} r={0.8} />
            {acak(i + 4) > 0.58 && (mk.id !== 'depan' || bebas(mk, u, 0.81, 0.012)) ? (
              <B g="kerucut" p={[u + 0.008, B3(X(u)) - 0.022 - acak(i + 5) * 0.006, 0.014]} rot={[PI, 0, 0]}
                s={[0.0055, 0.035 + acak(i + 5) * 0.012, 0.0055]} c="#d4effb" r={0.08} e="#69b9e6" ei={0.15 + 0.2 * denyut(t, i)} />
            ) : null}
            <B g="okta" p={[u + antara(i + 6, -0.02, 0.02), antara(i + 7, B3(X(u)) + 0.025, B4(X(u)) - 0.025), 0.001]}
              s={[0.004, 0.004, 0.003]} c="#ffffff" r={0.2} e="#cfeaff" ei={0.25 + 0.6 * denyut(t, i + 9)} />
          </group>
        );
      })}
    </group>
  );
};

/* ---------- garis batas lapisan ---------- */
const GarisBatas = ({ mk }) => {
  const { L, X } = mk;
  const garis = (f, z, geser = 0) => deret(31).map((k) => {
    const u = -L / 2 + 0.006 + ((L - 0.012) * k) / 30;
    return [u, f(X(u)) + geser, z];
  });
  const nStrip = Math.round(L / 0.055);
  return (
    <group>
      <Tabung seg={90} rad={0.006} c="#3d3a38" titik={garis(B1, 0.012)} />
      <Tabung seg={90} rad={0.004} c="#8f8270" titik={garis(B1, 0.008, 0.01)} />
      <Tabung seg={90} rad={0.004} c="#4a2f1d" titik={garis(B3, 0.006)} />
      {/* muka permafrost: garis putus-putus biru es */}
      {deret(nStrip).map((k) => {
        const u = -L / 2 + (L / nStrip) * (k + 0.5);
        const kemiringan = Math.atan2(B2(X(u + 0.015)) - B2(X(u - 0.015)), 0.03);
        return <B key={k} p={[u, B2(X(u)), 0.014]} rot={[0, 0, kemiringan]} s={[0.034, 0.008, 0.008]} c="#d5f0fb" r={0.3} e="#6bb8e0" ei={0.25} />;
      })}
    </group>
  );
};

/* ---------- papan label ---------- */
const bentukPlat = (w, h, r) => [
  [-w / 2 + r, -h / 2], [w / 2 - r, -h / 2], [w / 2, -h / 2 + r], [w / 2, h / 2 - r],
  [w / 2 - r, h / 2], [-w / 2 + r, h / 2], [-w / 2, h / 2 - r], [-w / 2, -h / 2 + r],
];
const Sekrup = ({ p, i }) => (
  <group position={p}>
    <B g="sil" rot={[PI / 2, 0, 0]} s={[0.0085, 0.007, 0.0085]} c={KUNINGAN[1]} r={0.3} m={0.65} />
    <B p={[0, 0, 0.004]} rot={[0, 0, acak(i) * PI]} s={[0.012, 0.0022, 0.002]} c="#5b461c" />
  </group>
);
const Label = ({ w, h, tinggi, y, i }) => (
  <group position={[0, y, 0.022]}>
    {/* dudukan, bingkai kuningan, pelat enamel */}
    <Ekstrusi titik={bentukPlat(w + 0.02, h + 0.02, 0.026)} tebal={0.022} p={[0, 0, -0.012]} c="#2a1e16" r={0.8} />
    <Ekstrusi titik={bentukPlat(w, h, 0.022)} tebal={0.018} p={[0, 0, 0]} c={KUNINGAN[0]} r={0.35} m={0.55} />
    <Ekstrusi titik={bentukPlat(w - 0.024, h - 0.024, 0.014)} tebal={0.008} bevel={0.002} p={[0, 0, 0.01]} c="#17344f" r={0.35} />
    <Teks t="PERMAFROST" p={[0.003, -0.003, 0.014]} tinggi={tinggi} c="#08131f" berat={0.7} tebal={0.002} />
    <Teks t="PERMAFROST" p={[0, 0, 0.015]} tinggi={tinggi} c="#fff6dd" berat={0.6} tebal={0.008} e="#fff1cf" ei={0.35} />
    {[-1, 1].map((sx) => [-1, 1].map((sy) => (
      <Sekrup key={`${sx}${sy}`} p={[sx * (w / 2 - 0.022), sy * (h / 2 - 0.022), 0.017]} i={i + sx * 3 + sy} />
    )))}
    {/* salju beku menempel di tepi atas papan */}
    {deret(Math.round(w / 0.055)).map((k) => {
      const jml = Math.round(w / 0.055);
      const u = -w / 2 + 0.035 + ((w - 0.07) * k) / Math.max(1, jml - 1);
      if (acak(i + k * 3) < 0.4) return null;
      return (
        <group key={k} position={[u, h / 2 + 0.008, 0.002]}>
          <B g="bola" s={[0.022 + acak(i + k) * 0.014, 0.007, 0.011]} c={pilih(SALJU, i + k)} />
          {acak(i + k + 17) > 0.65 ? <B g="kerucut" p={[0.01, -0.016, 0.01]} rot={[PI, 0, 0]} s={[0.0035, 0.02, 0.0035]} c="#d4effb" r={0.1} e="#69b9e6" ei={0.25} /> : null}
        </group>
      );
    })}
  </group>
);

/* ---------- baji es (ice wedge) di muka depan ---------- */
const BajiEs = ({ t }) => {
  const x = -0.5;
  const atas = B2(x) - 0.004;
  const nyala = 0.1 + 0.18 * denyut(t, 5);
  return (
    <group position={[x, 0, 0]}>
      <Ekstrusi p={[0, 0, 0.004]} tebal={0.014} c="#78bcdc" r={0.15} e="#2f7fb0" ei={nyala} flat titik={[
        [-0.072, atas], [0.07, atas], [0.045, atas - 0.07], [0.05, atas - 0.1], [0.024, atas - 0.19], [0.028, atas - 0.23],
        [0.004, atas - 0.345], [-0.018, atas - 0.25], [-0.012, atas - 0.2], [-0.038, atas - 0.13], [-0.034, atas - 0.09]]} />
      <Ekstrusi p={[0, 0, 0.012]} tebal={0.008} bevel={0.002} c="#b9e6f8" r={0.1} e="#4fa8d8" ei={nyala} flat titik={[
        [-0.045, atas - 0.012], [0.04, atas - 0.012], [0.018, atas - 0.11], [0.022, atas - 0.15], [0.002, atas - 0.28], [-0.012, atas - 0.14]]} />
      {/* foliasi tegak khas baji es */}
      {[-0.028, -0.008, 0.012, 0.03].map((dx, k) => (
        <Tabung key={k} seg={10} rad={0.0017} c="#eefaff" e="#9ed8f5" ei={nyala} titik={[
          [dx, atas - 0.014, 0.018], [dx * 0.65 + 0.004, atas - 0.09, 0.019], [dx * 0.35 - 0.002, atas - 0.17 - k * 0.012, 0.018], [dx * 0.12, atas - 0.24, 0.015]]} />
      ))}
      {/* gelembung udara terperangkap */}
      {deret(16).map((k) => {
        const yy = atas - 0.025 - acak(k + 61) * 0.23;
        const lebar = 0.04 * (1 - (atas - yy) / 0.34);
        return <B key={k} g="bola" p={[antara(k + 71, -lebar, lebar), yy, 0.018]} s={[0.0035, 0.0045, 0.002]} c="#ffffff" r={0.1} e="#d5f2ff" ei={0.4} />;
      })}
      <Kilau p={[-0.018, atas - 0.05, 0.03]} i={3} t={t} besar={1.3} />
      <Kilau p={[0.008, atas - 0.18, 0.028]} i={8} t={t} />
    </group>
  );
};

/* ---------- gading mammoth & tulang beku ---------- */
const Gading = () => {
  const jalur = [[0.1, 0.395, 0.012], [0.15, 0.352, 0.025], [0.23, 0.33, 0.03], [0.31, 0.342, 0.028], [0.36, 0.38, 0.02], [0.37, 0.415, 0.012]];
  const radius = [0.017, 0.0165, 0.015, 0.0125, 0.0095, 0.006];
  const kurva = useMemo(() => new THREE.CatmullRomCurve3(jalur.map((q) => new THREE.Vector3(...q))), []);
  return (
    <group>
      {/* ruas gading makin ramping ke ujung */}
      {deret(46).map((k) => {
        const f = k / 45;
        const q = kurva.getPoint(f);
        const j = f * (radius.length - 1);
        const a = Math.floor(j), b = Math.min(radius.length - 1, a + 1);
        const r = radius[a] + (radius[b] - radius[a]) * (j - a);
        return <B key={k} g="bola" p={[q.x, q.y, q.z]} s={[r, r, r]} c={k % 9 === 4 ? '#b9a276' : pilih(['#e9dcb8', '#ecdfba', '#dfd0a6'], Math.floor(k / 4))} r={0.45} />;
      })}
      <B g="kerucut" p={[0.371, 0.43, 0.012]} s={[0.006, 0.025, 0.006]} c="#e9dcb8" r={0.45} />
      <B g="sil" p={[0.098, 0.397, 0.012]} rot={[0, 0, 0.75]} s={[0.0185, 0.008, 0.0185]} c="#8d7550" />
      {/* tulang kecil */}
      <group position={[0.28, 0.397, 0.01]} rotation={[0, 0, -0.35]}>
        <B g="sil" rot={[0, 0, PI / 2]} s={[0.006, 0.055, 0.006]} c="#d8ccaa" r={0.6} />
        {[-1, 1].map((s) => [-1, 1].map((v) => <B key={`${s}${v}`} g="bola" p={[s * 0.03, v * 0.0055, 0]} s={[0.0085, 0.0075, 0.007]} c="#e2d7b6" r={0.6} />))}
      </group>
    </group>
  );
};

/* ---------- mistar kedalaman di muka depan ---------- */
const Mistar = () => (
  <group position={[-0.69, 0, 0.026]}>
    {/* dudukan kuningan ke muka potongan */}
    {[0.12, 0.34, 0.55, 0.78].map((y) => <B key={y} g="sil" p={[0, y, -0.015]} rot={[PI / 2, 0, 0]} s={[0.012, 0.024, 0.012]} c={KUNINGAN[2]} r={0.35} m={0.55} />)}
    <B p={[0, 0.465, 0]} s={[0.06, 0.82, 0.014]} c="#efe6cc" r={0.6} />
    <B p={[-0.032, 0.465, 0]} s={[0.006, 0.83, 0.018]} c={KUNINGAN[2]} r={0.35} m={0.55} />
    <B p={[0.032, 0.465, 0]} s={[0.006, 0.83, 0.018]} c={KUNINGAN[2]} r={0.35} m={0.55} />
    {deret(33).map((k) => {
      const y = 0.845 - k * 0.0235;
      const panjang = k % 10 === 0 ? 0.03 : k % 5 === 0 ? 0.022 : 0.012;
      return <B key={k} p={[0.028 - panjang / 2, y, 0.008]} s={[panjang, 0.0036, 0.003]} c={k % 10 === 0 ? '#b3382c' : '#2b2a28'} />;
    })}
    {['0', '1', '2', '3'].map((h, k) => <Teks key={h} t={h} p={[-0.014, 0.845 - k * 0.235 - 0.022, 0.007]} tinggi={0.026} c="#2b2a28" tebal={0.003} />)}
    <Teks t="M" p={[-0.012, 0.074, 0.007]} tinggi={0.024} c="#b3382c" tebal={0.003} />
    <Sekrup p={[0, 0.86, 0.01]} i={41} />
    <Sekrup p={[0, 0.105, 0.01]} i={43} />
  </group>
);

/* ---------- penanda suhu 0 °C di muka permafrost ---------- */
const TandaNol = () => (
  <group position={[0.68, B2(0.68), 0.022]}>
    <B g="sil" p={[0.02, 0, -0.012]} rot={[PI / 2, 0, 0]} s={[0.008, 0.022, 0.008]} c="#7d868e" r={0.4} m={0.7} />
    <Ekstrusi titik={[[-0.068, 0], [-0.04, 0.028], [0.052, 0.028], [0.052, -0.028], [-0.04, -0.028]]} tebal={0.012} c="#c8483a" r={0.5} />
    <Teks t="0°C" p={[0.007, 0, 0.006]} tinggi={0.028} c="#fff6e6" tebal={0.004} />
    <B g="sil" p={[-0.046, 0, 0.007]} rot={[PI / 2, 0, 0]} s={[0.005, 0.005, 0.005]} c={KUNINGAN[1]} m={0.6} r={0.3} />
  </group>
);

/* ---------- lubang bor dengan rantai termistor (muka depan + permukaan) ---------- */
const LubangBor = ({ t }) => {
  const x = 0.555;
  const puncak = B4(x);
  return (
    <group position={[x, 0, 0.022]}>
      {/* rongga lubang bor terpotong */}
      <B p={[0, (puncak + 0.2) / 2, -0.014]} s={[0.052, puncak - 0.2, 0.014]} c="#2b2622" />
      {[-0.027, 0.027].map((dx) => (
        <B key={dx} g="sil" p={[dx, (puncak + 0.2) / 2, -0.004]} s={[0.0065, puncak - 0.2, 0.0065]} c="#b9c1c8" r={0.35} m={0.7} />
      ))}
      {/* sambungan pipa */}
      {deret(5).map((k) => (
        <group key={k} position={[0, 0.27 + k * 0.145, -0.002]}>
          {[-0.027, 0.027].map((dx) => <B key={dx} g="sil" p={[dx, 0, 0]} s={[0.0095, 0.016, 0.0095]} c="#8c959d" r={0.4} m={0.7} />)}
        </group>
      ))}
      <B g="sil" p={[0, 0.2, -0.004]} s={[0.034, 0.018, 0.012]} c="#7d868e" r={0.4} m={0.7} />
      {/* kabel & sensor */}
      <Tabung seg={40} rad={0.003} c="#1d1d1f" titik={[[0, puncak + 0.045, -0.042], [0, puncak + 0.03, -0.006], [0, puncak - 0.02, 0.001], [0.006, 0.82, 0.002], [-0.005, 0.66, 0.002], [0.005, 0.5, 0.002], [-0.004, 0.36, 0.002], [0, 0.23, 0.002]]} />
      {deret(7).map((k) => {
        const y = 0.24 + k * 0.095;
        const nyala = 0.2 + 0.9 * Math.pow(Math.max(0, Math.sin(t * 2.4 + k * 0.8)), 4);
        return (
          <group key={k} position={[0, y, 0.004]}>
            <B g="sil" s={[0.0085, 0.022, 0.0085]} c="#e0a13a" r={0.35} m={0.4} />
            <B g="bola" p={[0, 0, 0.008]} s={[0.004, 0.004, 0.003]} c="#ffd27a" e="#ff9c2a" ei={nyala} />
            <B g="sil" p={[0, 0.014, 0]} s={[0.006, 0.006, 0.006]} c="#1d1d1f" />
          </group>
        );
      })}
    </group>
  );
};

/* ---------- alas diorama kayu ---------- */
const Alas = () => (
  <group>
    <Ekstrusi titik={bentukPlat(W + 0.07, 0.028, 0.006)} tebal={D + 0.07} p={[0, 0.014, 0]} c={KAYU[2]} r={0.7} />
    <Ekstrusi titik={bentukPlat(W + 0.04, 0.022, 0.006)} tebal={D + 0.04} p={[0, 0.037, 0]} c={KAYU[0]} r={0.65} />
    {MUKA.map((mk) => {
      const n = mk.utama ? 5 : 2;
      return (
        <group key={mk.id} position={mk.pos} rotation={[0, mk.rot, 0]}>
          {/* serat kayu & sambungan */}
          {deret(n * 5).map((k) => {
            const i = mk.seed + 900 + k;
            return <B key={k} p={[antara(i, -mk.L / 2 + 0.07, mk.L / 2 - 0.07), antara(i + 1, 0.006, 0.022), 0.0352]}
              s={[antara(i + 2, 0.04, 0.11), 0.0018, 0.001]} c={pilih(['#4a2e1a', '#a2713f', '#3f2716'], i)} />;
          })}
          {deret(n - 1).map((k) => <B key={'s' + k} p={[-mk.L / 2 + (mk.L / n) * (k + 1), 0.014, 0.035]} s={[0.004, 0.027, 0.002]} c="#341f11" />)}
          <B p={[0, 0.049, 0.012]} s={[mk.L + 0.02, 0.005, 0.01]} c={KUNINGAN[2]} r={0.35} m={0.6} />
          {[-1, 1].map((s) => (
            <group key={s} position={[s * (mk.L / 2 + 0.003), 0.024, 0.033]}>
              <B s={[0.062, 0.046, 0.008]} c={KUNINGAN[0]} r={0.35} m={0.6} />
              <Sekrup p={[-s * 0.014, 0.008, 0.006]} i={mk.seed + s} />
              <Sekrup p={[s * 0.012, -0.01, 0.006]} i={mk.seed + s + 2} />
            </group>
          ))}
        </group>
      );
    })}
  </group>
);

/* ================= permukaan tundra ================= */
const diAtas = (x, z, d = 0) => [x, B4(x) + d, z];

const RumputKapas = ({ x, z, i, t, s = 1 }) => (
  <group position={diAtas(x, z, -0.004)} scale={s}>
    {deret(9).map((k) => {
      const a = (k / 9) * PI * 2 + acak(i + k);
      const h = antara(i + k * 2, 0.03, 0.065);
      return <B key={k} g="lancip" p={[Math.cos(a) * 0.012, h / 2, Math.sin(a) * 0.012]} rot={[Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]}
        s={[0.0035, h, 0.0035]} c={pilih(['#a89a52', '#c2a661', '#7f8542', '#b0803c'], i + k)} />;
    })}
    {deret(3).map((k) => {
      const h = antara(i + 40 + k, 0.065, 0.1);
      const goyang = Math.sin(t * 1.9 + i + k * 1.4) * 0.12;
      return (
        <group key={'b' + k} position={[(k - 1) * 0.014, 0, (acak(i + k + 50) - 0.5) * 0.02]} rotation={[0, 0, (1 - k) * 0.18 + goyang]}>
          <B g="sil" p={[0, h / 2, 0]} s={[0.0017, h, 0.0017]} c="#8d8a4a" />
          <B g="kerikil" p={[0, h + 0.008, 0]} s={[0.012, 0.014, 0.012]} c="#fbf7ee" r={1} e="#fff6e0" ei={0.12} flat />
          <B g="kerikil" p={[0.007, h + 0.004, 0.003]} s={[0.008, 0.008, 0.008]} c="#ece6d8" r={1} flat />
        </group>
      );
    })}
  </group>
);

const Willow = ({ x, z, i, t, s = 1 }) => (
  <group position={diAtas(x, z, -0.006)} scale={s}>
    {deret(6).map((k) => {
      const a = (k / 6) * PI * 2 + acak(i + k) * 0.8;
      const r = antara(i + k + 10, 0.025, 0.055);
      const h = antara(i + k + 20, 0.03, 0.075);
      const ux = Math.cos(a) * r, uz = Math.sin(a) * r;
      const g = Math.sin(t * 1.5 + k + i) * 0.002;
      return (
        <group key={k}>
          <Tabung seg={8} rad={0.003} c="#5a3a26" titik={[[0, 0, 0], [ux * 0.45, h * 0.7, uz * 0.45], [ux, h, uz]]} />
          {deret(4).map((j) => (
            <B key={j} g="kerikil" p={[ux * (0.55 + j * 0.15) + g + (acak(i + k * 7 + j) - 0.5) * 0.018, h * (0.82 + j * 0.06), uz * (0.55 + j * 0.15) + (acak(i + k * 5 + j) - 0.5) * 0.018]}
              rot={[acak(j + k), acak(j + i) * 3, acak(k + j * 3) - 0.5]} s={[0.011, 0.0045, 0.007]} c={pilih(HIJAU, i + k * 4 + j)} flat />
          ))}
        </group>
      );
    })}
  </group>
);

const Batu = ({ x, z, i, s = 1 }) => (
  <group position={diAtas(x, z, 0.004)} scale={s}>
    <B g="bongkah" s={[0.045, 0.03, 0.035]} rot={[0.1, acak(i) * 3, 0.08]} c={pilih(BATU, i)} flat />
    <B g="bongkah" p={[0.042, -0.008, 0.014]} s={[0.022, 0.016, 0.019]} rot={[0, acak(i + 1) * 3, 0.2]} c={pilih(BATU, i + 1)} flat />
    <B g="bola" p={[-0.005, 0.025, -0.002]} s={[0.032, 0.01, 0.025]} c="#f4f8fc" />
    {deret(5).map((k) => (
      <B key={k} g="kerikil" p={[antara(i + k + 2, -0.032, 0.032), antara(i + k + 8, -0.002, 0.014), 0.028 + acak(i + k) * 0.004]}
        s={[0.007, 0.005, 0.004]} c={pilih(LUMUT, i + k)} flat />
    ))}
  </group>
);

const Lumut = ({ x, z, i }) => (
  <group position={diAtas(x, z)}>
    {deret(9).map((k) => (
      <B key={k} g="kerikil" p={[antara(i + k, -0.03, 0.03), 0.002 + acak(i + k + 3) * 0.004, antara(i + k + 5, -0.025, 0.025)]}
        s={[antara(i + k + 7, 0.008, 0.016), 0.007, antara(i + k + 9, 0.007, 0.014)]} c={pilih(LUMUT, i + k * 3)} flat />
    ))}
  </group>
);

/* jejak kaki rusa kutub: dua kuku melengkung */
const Jejak = ({ x, z, arah = 0 }) => (
  <group position={diAtas(x, z, 0.002)} rotation={[0, arah, Math.atan2(B4(x + 0.02) - B4(x - 0.02), 0.04)]}>
    {[-1, 1].map((s) => (
      <group key={s} position={[0, 0, s * 0.009]} rotation={[0, s * 0.22, 0]}>
        <B g="bola" s={[0.019, 0.0028, 0.0075]} c="#9fb8d6" r={0.9} />
        <B g="bola" p={[-0.021, -0.0004, s * 0.004]} s={[0.0045, 0.0025, 0.004]} c="#abc1dc" r={0.9} />
      </group>
    ))}
  </group>
);

/* patok survei berbendera + pita ukur */
const Patok = ({ t }) => (
  <group position={diAtas(-0.52, -0.08, -0.02)}>
    {deret(7).map((k) => <B key={k} g="sil" p={[0, 0.013 + k * 0.034, 0]} s={[0.007, 0.034, 0.007]} c={k % 2 ? '#f3efe4' : '#d2452f'} r={0.55} />)}
    <B g="bola" p={[0, 0.252, 0]} s={[0.012, 0.012, 0.012]} c={KUNINGAN[1]} r={0.3} m={0.65} />
    <B g="bola" p={[0, 0.022, 0]} s={[0.034, 0.012, 0.034]} c="#eaf2fa" />
    {/* bendera berkibar: ruas-ruas kecil bergelombang */}
    {deret(9).map((k) => {
      const f = k / 8;
      const gel = Math.sin(t * 6 - k * 0.8) * 0.014 * f;
      const miring = -Math.cos(t * 6 - k * 0.8) * 0.4 * f;
      const tinggi = 0.07 * (1 - f * 0.55);
      return (
        <group key={k} position={[0.014 + k * 0.014, 0.205 - f * 0.012, gel]} rotation={[0, miring, 0]}>
          <B s={[0.016, tinggi, 0.004]} c={k % 3 === 2 ? '#e8662f' : '#f07a35'} r={0.8} />
          <B s={[0.016, tinggi * 0.18, 0.0055]} c="#fff1d8" r={0.8} />
        </group>
      );
    })}
  </group>
);

/* kotak pencatat data bertenaga surya di atas lubang bor */
const Pencatat = ({ t }) => {
  const x = 0.555;
  const kedip = Math.sin(t * 3.2) > 0.3 ? 1.4 : 0.15;
  return (
    <group position={diAtas(x, 0.235, -0.01)}>
      <B g="bola" p={[0, 0.012, 0]} s={[0.07, 0.016, 0.06]} c="#eaf2fa" />
      {/* kepala pipa bor */}
      <B g="sil" p={[0, 0.04, 0.045]} s={[0.022, 0.075, 0.022]} c="#aeb7bf" r={0.35} m={0.7} />
      <B g="sil" p={[0, 0.083, 0.045]} s={[0.028, 0.016, 0.028]} c="#d2452f" r={0.5} />
      {deret(6).map((k) => <B key={k} g="bola" p={[Math.cos(k * PI / 3) * 0.027, 0.083, 0.045 + Math.sin(k * PI / 3) * 0.027]} s={[0.004, 0.004, 0.004]} c="#6f767c" m={0.7} r={0.3} />)}
      {/* tiang & kotak */}
      <B g="sil" p={[0, 0.09, -0.02]} s={[0.008, 0.17, 0.008]} c="#8c959d" r={0.4} m={0.7} />
      <group position={[0, 0.12, -0.002]}>
        <Ekstrusi titik={bentukPlat(0.095, 0.07, 0.01)} tebal={0.038} c="#e5b23c" r={0.45} />
        <B p={[0, 0, 0.021]} s={[0.078, 0.052, 0.004]} c="#c8962a" />
        <B p={[-0.012, 0.006, 0.024]} s={[0.042, 0.024, 0.003]} c="#1c3a33" e="#4fd6a0" ei={0.35} />
        {deret(4).map((k) => <B key={k} p={[-0.028 + k * 0.011, 0.002 + Math.sin(t * 1.6 + k * 1.9) * 0.005, 0.0262]} s={[0.006, 0.003, 0.001]} c="#9dffd2" e="#9dffd2" ei={0.8} />)}
        <B g="bola" p={[0.027, 0.01, 0.024]} s={[0.006, 0.006, 0.004]} c="#7dff8a" e="#35ff55" ei={kedip} />
        <B g="bola" p={[0.027, -0.01, 0.024]} s={[0.0045, 0.0045, 0.003]} c="#d2452f" />
        {deret(3).map((k) => <B key={'v' + k} p={[-0.012, -0.012 - k * 0.006, 0.024]} s={[0.04, 0.0022, 0.002]} c="#6e5215" />)}
        {[-1, 1].map((s) => [-1, 1].map((v) => <Sekrup key={`${s}${v}`} p={[s * 0.037, v * 0.025, 0.024]} i={s * 5 + v} />))}
      </group>
      {/* panel surya */}
      <group position={[0, 0.19, -0.018]} rotation={[-0.65, 0, 0]}>
        <B s={[0.12, 0.078, 0.009]} c="#c7ced4" r={0.35} m={0.7} />
        {deret(4).map((k) => deret(3).map((j) => (
          <B key={`${k}${j}`} p={[-0.0405 + k * 0.027, -0.022 + j * 0.022, 0.0055]} s={[0.024, 0.019, 0.002]} c={pilih(['#1d3b6e', '#244a85', '#173060'], k * 3 + j)} r={0.2} m={0.4} />
        )))}
      </group>
      {/* antena */}
      <B g="sil" p={[0.036, 0.19, -0.018]} s={[0.0025, 0.08, 0.0025]} c="#33363a" />
      <B g="bola" p={[0.036, 0.233, -0.018]} s={[0.006, 0.006, 0.006]} c="#d2452f" e="#ff4a30" ei={kedip * 0.7} />
      <Tabung seg={16} rad={0.0035} c="#1d1d1f" titik={[[-0.025, 0.09, 0.012], [-0.05, 0.05, 0.04], [-0.02, 0.095, 0.06], [0, 0.088, 0.048]]} />
    </group>
  );
};

const Permukaan = ({ t }) => (
  <group>
    {/* gundukan salju & sastrugi (alur angin) */}
    {deret(46).map((k) => {
      const i = 1500 + k * 2.9;
      const rx = antara(i + 2, 0.045, 0.11);
      const rz = antara(i + 3, 0.025, 0.065);
      const x = antara(i, -W / 2 + rx, W / 2 - rx);
      const z = antara(i + 1, -D / 2 + rz, D / 2 - rz);
      return <B key={k} g="bola" p={diAtas(x, z, -0.006)} rot={[0, antara(i + 4, -0.25, 0.25), Math.atan2(B4(x + 0.03) - B4(x - 0.03), 0.06)]}
        s={[rx, antara(i + 5, 0.01, 0.021), rz]} c={pilih(SALJU, i)} r={0.75} e="#8fb4d8" ei={0.06} />;
    })}
    {deret(24).map((k) => {
      const i = 1700 + k * 3.3;
      const x = antara(i, -0.64, 0.64);
      const z = antara(i + 1, -0.26, 0.26);
      return <Tabung key={'s' + k} seg={10} rad={0.0028} c={k % 2 ? '#ffffff' : '#cbdbee'} titik={[
        diAtas(x - 0.07, z, 0.006), diAtas(x - 0.02, z + 0.012, 0.014), diAtas(x + 0.03, z + 0.004, 0.012), diAtas(x + 0.075, z - 0.012, 0.004)]} />;
    })}
    {/* butiran es berkelip di salju */}
    {deret(110).map((k) => {
      const i = 1900 + k * 1.3;
      const x = antara(i, -0.72, 0.72);
      return <B key={'f' + k} g="okta" p={diAtas(x, antara(i + 1, -0.28, 0.28), 0.007)} s={[0.0045, 0.0045, 0.0045]}
        c="#ffffff" r={0.1} e="#d8efff" ei={0.15 + 0.9 * Math.pow(denyut(t, i), 5)} />;
    })}

    <Patok t={t} />
    <Pencatat t={t} />

    <Willow x={-0.64} z={0.17} i={3} t={t} s={1.1} />
    <Willow x={0.3} z={-0.19} i={9} t={t} s={1.25} />
    <Willow x={0.66} z={-0.08} i={15} t={t} />
    <Willow x={-0.24} z={-0.21} i={21} t={t} s={0.9} />
    <RumputKapas x={-0.4} z={0.2} i={2} t={t} />
    <RumputKapas x={-0.33} z={0.23} i={5} t={t} s={0.75} />
    <RumputKapas x={0.21} z={0.22} i={7} t={t} s={0.9} />
    <RumputKapas x={0.67} z={0.19} i={11} t={t} />
    <RumputKapas x={0.12} z={-0.23} i={13} t={t} s={1.1} />
    <RumputKapas x={-0.67} z={-0.2} i={17} t={t} />
    <RumputKapas x={0.52} z={-0.22} i={19} t={t} s={0.85} />
    <Batu x={0.4} z={0.12} i={4} s={1.1} />
    <Batu x={-0.34} z={-0.12} i={8} s={1.35} />
    <Batu x={0.1} z={-0.06} i={12} s={0.7} />
    <Batu x={-0.62} z={0.02} i={16} s={0.8} />
    <Lumut x={-0.55} z={0.19} i={31} />
    <Lumut x={0.33} z={0.21} i={37} />
    <Lumut x={0.62} z={0.04} i={43} />
    <Lumut x={-0.12} z={-0.22} i={47} />
    <Lumut x={0.43} z={-0.13} i={53} />

    {/* jejak rusa kutub melintasi salju */}
    {deret(11).map((k) => (
      <Jejak key={k} x={-0.46 + k * 0.078} z={0.06 + (k % 2 ? 0.035 : -0.01) + Math.sin(k * 0.7) * 0.025} arah={Math.sin(k * 0.7) * -0.2} />
    ))}

    {[[-0.18, 0.12], [0.26, 0.04], [-0.56, 0.22], [0.5, -0.02], [0.02, -0.17], [-0.42, -0.2]].map(([x, z], k) => (
      <Kilau key={'k' + k} p={diAtas(x, z, 0.032)} i={20 + k * 3} t={t} />
    ))}
  </group>
);

/* ================= komponen utama ================= */
export default function PenampangPermafrost(props) {
  const frame = props.frame || 0;
  const t = frame / (props.fps || 30);

  return (
    <group rotation={[0, PI / 2, 0]}>
      <Alas />

      {/* ---------- badan balok: batuan, permafrost, lapisan aktif, salju ---------- */}
      <Lapisan bawah={B0} atas={B1} c="#494d54" />
      <Lapisan bawah={B1} atas={B2} c="#6E6152" />
      <Lapisan bawah={B2} atas={B3} c="#7a4f2e" />
      <Lapisan bawah={B3} atas={B4} c="#e9f1f9" r={0.75} e="#8fb4d8" ei={0.06} />

      {/* ---------- detail keempat muka potongan ---------- */}
      {MUKA.map((mk) => (
        <group key={mk.id} position={mk.pos} rotation={[0, mk.rot, 0]}>
          <MukaBatuan mk={mk} />
          <MukaBeku mk={mk} t={t} />
          <MukaAktif mk={mk} />
          <MukaSalju mk={mk} t={t} />
          <GarisBatas mk={mk} />
          {POS_KRISTAL[mk.id].map(([u, y, b], k) => <Gugus key={k} p={[u, y, 0.004]} besar={b} i={mk.seed + k * 13} t={t} />)}
          {POS_KRISTAL[mk.id].filter((_, k) => k % 2 === 0).map(([u, y, b], k) => (
            <Kilau key={'k' + k} p={[u + 0.012, y + 0.018, 0.042]} i={mk.seed + k * 7} t={t} besar={b} />
          ))}
          {mk.utama
            ? <Label w={0.77} h={0.138} tinggi={0.062} y={0.535} i={mk.seed} />
            : <Label w={0.5} h={0.098} tinggi={0.04} y={0.535} i={mk.seed} />}
        </group>
      ))}

      {/* ---------- cerita di muka depan ---------- */}
      <group position={[0, 0, D / 2]}>
        <BajiEs t={t} />
        <Gading />
        <Mistar />
        <TandaNol />
        <LubangBor t={t} />
      </group>

      {/* ---------- permukaan tundra bersalju ---------- */}
      <Permukaan t={t} />
    </group>
  );
}
