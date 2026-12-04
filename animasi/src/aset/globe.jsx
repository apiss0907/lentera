import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Bola dunia meja klasik (tinggi ±48 cm, bola ⌀30 cm) merek fiktif "SEKARA".
 *
 * Acuan benda nyata (globe meja berbingkai kayu):
 *  - bola 30 cm: laut biru muda, daratan berwarna pastel atlas, garis lintang-bujur, lingkar kutub, sambungan khatulistiwa
 *  - setengah meridian kuningan berskala derajat dengan pivot di kedua kutub (di belakang bola, muka depan bebas)
 *  - cincin horizon kayu bersegmen dengan piringan kertas berskala (derajat, bulan, arah mata angin), lis & paku kuningan
 *  - empat kaki kayu bubut, palang silang, tiang tengah dengan rol penopang meridian, pelat nama kuningan
 *
 * Arah: depan = +X (pakai hadap "depan" supaya Svalbard & label menghadap kamera).
 * Gerak (dari frame): bola berputar 2 kali lalu melambat, meridian dimiringkan, berhenti dengan Svalbard di depan;
 * pin tertancap, cincin sorot berdenyut, plakat label "SVALBARD" muncul.
 * Props: warna (aksen pin & sorotan), malam, frame, fps, durasi.
 */
export const meta = {
  nama: 'globe',
  jenis: 'properti',
  keterangan: 'bola dunia meja berbingkai kayu & meridian kuningan, laut biru muda; berputar lalu berhenti menampilkan Svalbard berlabel (hadap depan)',
  ukuran: 0.48,
};

/* ---------------- ukuran ---------------- */
const R = 0.15;            // jari-jari bola
const CY = 0.235;          // tinggi pusat bola
const M_IN = 0.1555;       // meridian: jari-jari dalam
const M_OUT = 0.1655;      //           jari-jari luar
const H_IN = 0.1685;       // cincin horizon
const H_OUT = 0.212;
const TILT_AWAL = THREE.MathUtils.degToRad(23.4);
const TILT_AKHIR = THREE.MathUtils.degToRad(48);
const SV_LON = 17;         // pusat Svalbard
const SV_LAT = 78.7;
const D2R = Math.PI / 180;

/* ---------------- warna ---------------- */
const LAUT = '#A9D3EE';
const KAYU = ['#8a5630', '#6e4224', '#9d6a3e', '#59331b', '#7d4d2a', '#b07d4c'];
const KUNINGAN = ['#e3bc5c', '#f5d783', '#c19a40', '#9c7a2e'];
const KERTAS = ['#f1e4c3', '#e8d7ae', '#d9c391'];
const TINTA = '#3a2a1c';
const SALJU = ['#f6fbff', '#e8f3fb', '#ffffff'];

const acak = (i) => { const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const halus = (p) => p * p * (3 - 2 * p);
const TIPIS = { garisTipis: 0 };

/* ---------------- material ---------------- */
const M = ({ c, r = 0.6, m = 0, e, ei = 1, op, ds }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null} side={ds ? THREE.DoubleSide : THREE.FrontSide} />
);
const Kayu = ({ c, r = 0.55 }) => <M c={c} r={r} m={0.03} />;
const Emas = ({ c = KUNINGAN[0], r = 0.3 }) => <M c={c} r={r} m={0.5} e="#3a2a06" ei={0.35} />;

/* ================= GEOMETRI PETA ================= */
const titikBola = (lon, lat, r) => {
  const a = lon * D2R, b = lat * D2R;
  return new THREE.Vector3(r * Math.cos(b) * Math.cos(a), r * Math.sin(b), -r * Math.cos(b) * Math.sin(a));
};

const geoDari = (pos, nor) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.computeBoundingSphere();
  return g;
};

/* segitiga lon/lat -> dibelah sampai mengikuti lengkung bola */
const tambahSegitiga = (a, b, c, r, pos, nor, dalam = 0) => {
  const t = [a, b, c];
  const v = t.map((p) => titikBola(p[0], p[1], 1));
  const panjang = [0, 1, 2].map((i) => v[i].distanceTo(v[(i + 1) % 3]) > 0.085 && dalam < 7);
  const n = panjang.filter(Boolean).length;
  if (n === 0) {
    const [p0, p1, p2] = v;
    const luar = new THREE.Vector3().subVectors(p1, p0).cross(new THREE.Vector3().subVectors(p2, p0)).dot(p0) >= 0;
    (luar ? [p0, p1, p2] : [p0, p2, p1]).forEach((p) => { pos.push(p.x * r, p.y * r, p.z * r); nor.push(p.x, p.y, p.z); });
    return;
  }
  const mid = (i) => [(t[i][0] + t[(i + 1) % 3][0]) / 2, (t[i][1] + t[(i + 1) % 3][1]) / 2];
  const rek = (x, y, z) => tambahSegitiga(x, y, z, r, pos, nor, dalam + 1);
  if (n === 3) {
    const m0 = mid(0), m1 = mid(1), m2 = mid(2);
    rek(a, m0, m2); rek(m0, b, m1); rek(m2, m1, c); rek(m0, m1, m2);
    return;
  }
  // putar sehingga pola belahnya baku
  let k = 0;
  if (n === 1) k = panjang.indexOf(true);
  else k = (panjang.indexOf(false) + 1) % 3;
  const A = t[k], B = t[(k + 1) % 3], C = t[(k + 2) % 3];
  if (n === 1) {
    const m = mid(k);
    rek(A, m, C); rek(m, B, C);
  } else {
    const m0 = mid(k), m1 = mid((k + 1) % 3);
    rek(m0, B, m1); rek(A, m0, m1); rek(A, m1, C);
  }
};

const geoPoligon = (daftar, r) => {
  const pos = [], nor = [];
  daftar.forEach((poli) => {
    const v2 = poli.map((p) => new THREE.Vector2(p[0], p[1]));
    THREE.ShapeUtils.triangulateShape(v2, []).forEach(([i, j, k]) => tambahSegitiga(poli[i], poli[j], poli[k], r, pos, nor));
  });
  return geoDari(pos, nor);
};

/* pita tipis di permukaan bola sepanjang garis lon/lat (pantai, sungai, graticule) */
const geoGaris = (garis, r, lebar, { tutup = false, putus = 0 } = {}) => {
  const pos = [], nor = [];
  garis.forEach((g) => {
    const titik = tutup ? [...g, g[0]] : g;
    let hitung = 0;
    for (let i = 0; i < titik.length - 1; i++) {
      const [a, b] = [titik[i], titik[i + 1]];
      const n = Math.max(1, Math.ceil(titikBola(a[0], a[1], 1).angleTo(titikBola(b[0], b[1], 1)) / 0.045));
      for (let s = 0; s < n; s++) {
        hitung++;
        if (putus && hitung % putus === 0) continue;
        const f0 = s / n, f1 = (s + 1) / n;
        const p = titikBola(a[0] + (b[0] - a[0]) * f0, a[1] + (b[1] - a[1]) * f0, 1);
        const q = titikBola(a[0] + (b[0] - a[0]) * f1, a[1] + (b[1] - a[1]) * f1, 1);
        const arah = new THREE.Vector3().subVectors(q, p);
        if (arah.lengthSq() < 1e-12) continue;
        const sisi = new THREE.Vector3().crossVectors(p, arah).normalize().multiplyScalar(lebar / 2);
        const ujung = arah.normalize().multiplyScalar(lebar * 0.25);
        const k = [
          p.clone().multiplyScalar(r).sub(ujung).add(sisi),
          p.clone().multiplyScalar(r).sub(ujung).sub(sisi),
          q.clone().multiplyScalar(r).add(ujung).sub(sisi),
          q.clone().multiplyScalar(r).add(ujung).add(sisi),
        ];
        [0, 1, 2, 0, 2, 3].forEach((j) => { pos.push(k[j].x, k[j].y, k[j].z); nor.push(p.x, p.y, p.z); });
      }
    }
  });
  return geoDari(pos, nor);
};

const elips = (lon, lat, rx, ry, benih = 1, n = 14) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  const k = 0.75 + acak(benih * 31 + i) * 0.45;
  return [lon + Math.cos(a) * rx * k, lat + Math.sin(a) * ry * k];
});

/* ---------------- daratan (bujur, lintang) ---------------- */
const EURASIA = [
  [-9, 37], [-9, 43], [-2, 43.5], [-1.5, 46], [-4.5, 48.5], [1.5, 50.5], [4, 52], [8, 54], [8, 57], [10.5, 57.5], [11, 54.5],
  [14, 54], [19, 54.5], [21, 57], [24, 57.5], [23.5, 59], [30, 60], [23, 60], [21, 61], [21.5, 63], [25, 65.5], [22, 65.8],
  [18, 62.5], [17.5, 61], [19, 59.5], [16.5, 56.5], [14, 55.5], [11.5, 58], [10.5, 59.5], [8, 58], [5.5, 59], [5, 62],
  [10, 64], [13, 66.5], [15.5, 68.5], [19, 70], [25.5, 71.1], [31, 70.3], [33, 69.3], [41, 67], [40, 66], [34, 66.5],
  [35, 64.5], [38, 64], [37, 65.2], [40.5, 64.8], [44, 66], [44, 68.3], [54, 68.5], [60, 69], [68, 68.5], [69, 73],
  [73, 71.5], [73, 68], [75, 72.5], [81, 73.5], [87, 75], [100, 76.5], [104, 77.7], [113, 76], [110, 73.7], [120, 73],
  [129, 73], [131, 71], [140, 72.5], [150, 71], [160, 70], [170, 70], [180, 69], [190, 66], [184, 64.5], [179, 62.5],
  [170, 60], [163, 59.8], [162, 55], [156.5, 51], [155.5, 57], [163, 62], [155, 59.5], [143, 59.2], [135, 54.5], [141, 52],
  [140, 46], [132, 43], [128, 38.5], [129.3, 35.2], [126.3, 34.5], [125, 39.5], [121.5, 39], [117.5, 39], [122.3, 37],
  [119.5, 35], [122, 30], [118, 24.5], [110, 21], [106, 20], [109, 12], [105, 9], [100, 13.5], [99.5, 9], [104, 1.5],
  [101, 2.5], [98, 8], [97.5, 17], [94, 16], [91, 22.5], [87, 21.5], [80.2, 13], [77.5, 8], [73, 17], [70, 21], [67, 25],
  [57, 25.5], [51, 29], [48, 30], [51.5, 24.5], [56.5, 26], [59.8, 22.5], [55, 17], [45, 13], [43, 13], [39, 21], [35, 28],
  [34.5, 31], [36, 36], [27, 36.8], [26.5, 40], [29, 41], [23, 40.5], [23.5, 38], [22, 36.7], [19.5, 41.5], [13.5, 45.5],
  [12.5, 44], [18.5, 40], [16, 38], [11, 42.5], [8, 44], [3, 43], [0.5, 40], [-0.5, 38], [-5.5, 36],
];
const AFRIKA = [
  [-6, 36], [3, 37], [10, 37.3], [11, 33], [19, 30.3], [20, 32.8], [25, 32], [32.5, 31.2], [34, 28], [37, 22], [43, 12],
  [51.3, 11.8], [48, 5], [40, -3], [40.5, -11], [35, -20], [35.5, -24], [32.5, -28], [28, -33], [20, -34.8], [18, -33],
  [15, -27], [11.8, -17], [13.5, -11], [9, -1], [9.5, 4], [5, 6], [-4, 5.2], [-8, 4.4], [-13, 8.5], [-17.3, 14.7],
  [-16, 21], [-13, 28], [-9.8, 31], [-9, 33.5],
];
const AMERIKA_UTARA = [
  [-168, 65.5], [-165, 68], [-156.5, 71.3], [-141, 70], [-128, 70], [-115, 68], [-100, 68], [-95, 72], [-90, 68.5],
  [-85, 70], [-81, 68], [-87, 66], [-94, 61], [-94, 58.5], [-82, 55], [-80, 51.5], [-77, 56], [-78, 62.3], [-72, 61],
  [-65, 60], [-56, 53.5], [-56, 51.5], [-66, 50], [-60, 46], [-70, 43.5], [-70, 41.5], [-74, 40], [-76, 35], [-81, 31],
  [-80, 25.2], [-82, 27], [-84, 30], [-94, 29.5], [-97.5, 26], [-97, 21], [-94, 18.5], [-90.5, 21], [-87, 21.5],
  [-88, 16], [-83, 15], [-83.5, 10], [-79, 9.5], [-77.5, 8], [-80, 7.5], [-85.5, 10], [-92, 14.5], [-105, 20],
  [-110, 23], [-115, 30], [-112, 29], [-114, 31.5], [-117, 32.5], [-122, 37], [-124, 40], [-124, 48], [-130, 55],
  [-137, 58.5], [-148, 61], [-153, 58], [-165, 55], [-157, 59], [-162, 59], [-165, 62], [-161, 64.5],
];
const AMERIKA_SELATAN = [
  [-77.5, 8], [-72, 12], [-62, 10.5], [-52, 5], [-50, 0], [-44, -2.5], [-35, -5.5], [-39, -13], [-41, -22], [-48, -26],
  [-54, -34], [-57, -38], [-62, -39], [-65, -43], [-66, -47], [-69, -52], [-68, -55], [-74, -52], [-73.5, -43],
  [-71.5, -30], [-70.3, -18], [-76, -14], [-81, -5], [-80, 0],
];
const AUSTRALIA = [
  [113.5, -22], [122, -18], [125, -14.5], [130, -12], [136.5, -12], [135.5, -15], [140, -17.5], [142.5, -10.8], [146, -18],
  [153, -25], [153, -31], [150, -37.5], [146, -39], [140, -38], [135, -34.5], [129, -31.5], [118, -35], [115, -34], [114, -28],
];
const GREENLAND = [
  [-73, 78.2], [-66, 80.5], [-60, 82], [-45, 82.8], [-33, 83.6], [-20, 82], [-12, 81.5], [-18, 80], [-19, 77], [-21, 73],
  [-22, 70.2], [-32, 68], [-40, 65], [-43, 60], [-48, 61], [-52, 65], [-54, 69], [-52, 71], [-55, 72], [-58, 75.5], [-68, 76],
];
const PULAU_UTARA = [
  [[-80, 62.5], [-65, 62], [-61, 67], [-68, 70], [-80, 73.5], [-89, 73], [-85, 70.5], [-73, 68], [-77, 65]], // Baffin
  [[-90, 76.5], [-80, 76], [-75, 79], [-62, 82.3], [-75, 83], [-92, 81.5], [-86, 79]],                       // Ellesmere
  [[-117, 69], [-101, 69], [-104, 73], [-117, 73]],                                                          // Victoria
  [[-124, 71.5], [-117, 74], [-123, 74.3]], [[-105, 76], [-90, 75], [-97, 78.5], [-108, 78]],
  [[-24, 65.5], [-22, 63.8], [-18, 63.4], [-14, 64.5], [-15, 66.3], [-22, 66.4]],                            // Islandia
  [[-5.5, 50], [1.5, 51], [1.7, 52.8], [-2, 56], [-2, 57.7], [-5, 58.6], [-5, 54.5], [-3, 53.4], [-5, 51.8]],  // Britania
  [[-10, 51.5], [-6, 52], [-6, 55], [-10, 54]],
  [[52, 71], [57, 70.6], [60, 74], [69, 76.5], [65, 77], [55, 75.3]],                                        // Novaya Zemlya
  [[46, 80], [52, 80.1], [50, 81], [46, 80.7]], [[55, 80.2], [64, 80.6], [62, 81.7], [56, 81.3]],            // Franz Josef
  [[93, 79], [106, 78.5], [100, 80.7], [93, 80.2]], [[137, 74], [146, 75], [140, 76]],
  [[-9, 71], [-8, 70.8], [-8.4, 71.2]],
];
const PULAU_LAIN = [
  [[-85, 22], [-80, 23], [-74, 20.2], [-78, 20], [-82, 22.5]], [[-74, 18.3], [-68.5, 18.6], [-71, 19.8]],
  [[44, -25], [43.5, -17], [49.5, -12.5], [50.2, -16], [47, -25]],                                           // Madagaskar
  [[130, 31], [132, 34], [136, 35], [139.8, 35], [141.5, 39], [141.3, 41.3], [139.8, 40], [137, 37], [132, 35.5]],
  [[140, 42], [145.5, 43.3], [142, 45.4]], [[80, 9.5], [81.8, 7.5], [80.2, 6]],
  [[173, -35], [178.5, -38], [175, -41.3], [174, -39]], [[173, -41], [174, -42], [171, -44], [167, -46.5], [168, -44]],
  [[145, -41], [148.3, -41], [147, -43.6], [145.2, -42.5]],
  [[120, 18.5], [122.3, 18], [124, 13], [121, 14], [120, 16]], [[122, 7], [126, 6], [126.5, 9.5], [123.5, 9]],
];
const NUSANTARA = [
  [[95.2, 5.6], [98, 4], [104, -1], [106, -3], [105.8, -5.8], [102, -4], [99, 0]],                            // Sumatra
  [[105.2, -6.8], [108, -6.3], [114.5, -7.8], [114.4, -8.7], [108, -7.8]],                                   // Jawa
  [[109, 1.5], [113, 3], [117, 7], [119, 5], [117.5, 1], [116, -3.5], [111, -3], [109, -0.5]],               // Kalimantan
  [[119, 0], [125, 1.6], [121, -0.5], [123.4, -1], [121.5, -2], [122.8, -5], [121, -3], [120.3, -5.6], [119, -3]],
  [[131, -1], [135, -3.3], [141, -2.6], [147, -6], [150.5, -10.5], [144, -8], [139, -8], [138, -5.4], [133, -4]], // Papua
  [[116, -8.3], [119, -8.4], [117.5, -9]], [[119.5, -8.3], [123, -8.2], [121, -9]], [[123.5, -10], [127, -8.4], [125, -9.8]],
  [[127.5, 1.8], [128.5, 0], [128, -0.7]], [[128, -3], [131, -3.3], [129, -3.6]],
];
/* Antartika: pita keliling sampai kutub selatan */
const PANTAI_ANTARTIKA = [
  -70, -70, -69, -68, -67, -66, -66, -66, -66, -67, -67, -66, -66, -68, -72, -77, -78, -76, -74, -73, -70, -65, -68, -75,
  -78, -72, -71, -70, -70, -69, -70, -69, -69, -68, -67, -66, -70,
];
const ANTARTIKA = PANTAI_ANTARTIKA.slice(0, -1).map((lat, i) => {
  const a = -180 + i * 10, b = a + 10;
  const lat2 = i === 35 ? PANTAI_ANTARTIKA[0] : PANTAI_ANTARTIKA[i + 1];
  return [[a, -89.9], [b, -89.9], [b, lat2], [a, lat]];
});

/* Svalbard (diperbesar ±1,85x supaya terbaca) */
const besarkan = (poli) => poli.map(([lo, la]) => [SV_LON + (lo - SV_LON) * 1.85, SV_LAT + (la - SV_LAT) * 1.85]);
const SVALBARD = [
  // Spitsbergen
  [[10.8, 79.7], [12.6, 79.8], [13.2, 79.45], [14.2, 79.75], [15.8, 80.05], [16.4, 79.4], [17.3, 79.05], [17.8, 79.5],
    [18.8, 79.65], [21.2, 79.05], [18.8, 78.65], [19, 78.35], [21.4, 77.9], [18.6, 77.5], [17.1, 76.6], [15.8, 76.85],
    [14.2, 77.35], [16.2, 77.55], [13.9, 77.75], [14.4, 78.05], [16.6, 78.25], [14.8, 78.3], [13, 78.2], [12.2, 78.5],
    [14.4, 78.65], [11.6, 78.9], [12.3, 79.1], [11, 79.35]],
  [[18, 79.85], [18.8, 80.15], [20.6, 80.4], [23, 80.45], [26.8, 80.15], [25.4, 79.4], [22.6, 79.2], [22.8, 79.55], [20.4, 79.55]], // Nordaustlandet
  [[20.8, 77.9], [22.6, 78.25], [24.6, 77.85], [22.9, 77.65], [22.6, 77.25], [21.6, 77.55]],                                      // Edgeøya
  [[20.5, 78.35], [22.4, 78.5], [21.8, 78.75], [20.6, 78.65]],                                                                    // Barentsøya
  [[10.5, 78.85], [11.2, 78.8], [12, 78.25], [11.3, 78.35]],                                                                      // Prins Karls
  [[27.5, 78.9], [29, 78.75], [29.4, 78.95]], [[31.5, 80.1], [33.4, 80.15], [32.6, 80.35]],
].map(besarkan);
const GLETSER_SV = [
  elips(14, 79.4, 1.2, 0.18, 3), elips(18.4, 78.9, 1.4, 0.2, 5), elips(23, 79.9, 2.2, 0.28, 7), elips(22.6, 77.8, 0.8, 0.14, 9),
  elips(16.6, 77.2, 0.8, 0.16, 11),
].map(besarkan);
const LONGYEAR = besarkan([[15.6, 78.22]])[0];

const GURUN = [
  elips(8, 23, 17, 6, 2), elips(24, 22, 8, 5, 4), elips(46, 23, 7, 5, 6), elips(21, -23, 5, 4, 8), elips(133, -25, 11, 6, 10),
  elips(104, 42.5, 11, 3, 12), elips(62, 41, 7, 3.5, 14), elips(-69, -23, 1.6, 5, 16), elips(-109, 31, 5, 4, 18),
];
const HUTAN = [
  elips(21, 0, 9, 4.5, 21), elips(-63, -5, 11, 6, 23), elips(114, 0.5, 3, 2.5, 25), elips(103, 18, 4, 5, 27),
  elips(-100, 56, 18, 3.5, 29), elips(95, 60, 28, 4, 31), elips(43, 61, 9, 3, 33), elips(138, -4.5, 4, 1.4, 35),
];
const PEGUNUNGAN = [
  [[-135, 60], [-120, 52], [-111, 43], [-106, 35]], [[-77, 5], [-78, -6], [-70, -17], [-70, -33], [-72, -46]],
  [[73, 36], [80, 31], [88, 28], [96, 29]], [[6, 45.5], [11, 46.7], [15, 47]], [[59, 52], [60, 60], [65, 67]],
  [[-5, 32], [4, 35]], [[39, 43.5], [47, 41.5]], [[146, -37], [149, -30], [145, -17]], [[36, 12], [37, -3], [34, -14]],
];
const SUNGAI = [
  [[31.5, 31], [31, 26], [33, 20], [32.5, 15.5], [31.5, 5], [33, 0]], [[-50, -0.5], [-60, -3], [-67, -3.5], [-74, -4.5]],
  [[-89.5, 29], [-91, 34], [-90, 38.5], [-95, 44], [-95, 47]], [[121, 31.5], [114, 30], [106, 29.5], [99, 31]],
  [[73, 68], [70, 62], [76, 56], [85, 51]], [[130, 71.5], [128, 64], [116, 60], [108, 55]], [[12, -6], [18, -1], [25, 0], [26, -6]],
  [[29.5, 45.2], [22, 44.5], [17, 47.8], [10, 48.5]], [[90, 22.5], [84, 26], [78, 29]],
];
const DANAU = [elips(51, 42, 2.4, 5, 41), elips(-85, 45, 4, 2, 43), elips(-117, 62, 3.5, 1.6, 45), elips(-98, 52, 1.6, 2, 47),
  elips(33, -1, 1.6, 1.4, 49), elips(108, 53.5, 1.2, 2, 51), elips(34, 43.3, 6, 1.7, 53)];
const KOTA = [
  [106.8, -6.2], [139.7, 35.7], [116.4, 39.9], [77.2, 28.6], [37.6, 55.7], [-0.1, 51.5], [2.3, 48.9], [31.2, 30], [-74, 40.7],
  [-99, 19.4], [-46.6, -23.5], [151, -33.9], [18.4, -33.9], [10.7, 59.9], [18.9, 69.6], [-21.9, 64.1], [-51.7, 64.2],
];

/* ---------------- huruf 5x7 ---------------- */
const HURUF = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'], '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'], H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'], J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'], S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'], U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'], W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'], ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'], '°': ['01100', '10010', '10010', '01100', '00000', '00000', '00000'],
};
/* daftar balok mendatar penyusun teks, terpusat di (0,0) */
const susunTeks = (t, d) => {
  const kar = String(t).toUpperCase().split('');
  const x0 = -(kar.length * 6 * d - d) / 2;
  const hasil = [];
  kar.forEach((ch, ci) => {
    const g = HURUF[ch];
    if (!g) return;
    g.forEach((baris, r) => {
      let k = 0;
      while (k < 5) {
        if (baris[k] !== '1') { k++; continue; }
        let j = k; while (j < 5 && baris[j] === '1') j++;
        hasil.push({ x: x0 + ci * 6 * d + ((k + j) / 2) * d, y: (3 - r) * d, w: (j - k) * d });
        k = j;
      }
    });
  });
  return hasil;
};
/* teks datar menghadap +Z lokal */
const geoTeks = (t, d) => {
  const pos = [], nor = [];
  susunTeks(t, d).forEach(({ x, y, w }) => {
    const x1 = x - w / 2, x2 = x + w / 2, y1 = y - d * 0.52, y2 = y + d * 0.52;
    [[x1, y1], [x2, y1], [x2, y2], [x1, y1], [x2, y2], [x1, y2]].forEach(([a, b]) => { pos.push(a, b, 0); nor.push(0, 0, 1); });
  });
  return geoDari(pos, nor);
};
const Teks = ({ t, d, c = TINTA, p = [0, 0, 0], rot = [0, 0, 0], e, ei }) => {
  const g = useMemo(() => geoTeks(t, d), [t, d]);
  return <mesh geometry={g} position={p} rotation={rot} userData={TIPIS}><M c={c} r={0.7} e={e} ei={ei} /></mesh>;
};
/* teks menempel di permukaan bola */
const geoTeksBola = (daftar, r) => {
  const pos = [], nor = [];
  daftar.forEach(([t, lon, lat, d]) => {
    const n = titikBola(lon, lat, 1);
    const timur = new THREE.Vector3(-Math.sin(lon * D2R), 0, -Math.cos(lon * D2R));
    const utara = new THREE.Vector3().crossVectors(n, timur).normalize();
    susunTeks(t, d).forEach(({ x, y, w }) => {
      const sudut = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) =>
        n.clone().multiplyScalar(r).addScaledVector(timur, x + a).addScaledVector(utara, y + b).setLength(r));
      [0, 1, 2, 0, 2, 3].forEach((j) => { const v = sudut[j]; pos.push(v.x, v.y, v.z); const m = v.clone().normalize(); nor.push(m.x, m.y, m.z); });
    });
  });
  return geoDari(pos, nor);
};

/* batang silinder dari titik a ke b */
const Batang = ({ a, b, r, children, seg = 12 }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = new THREE.Vector3().subVectors(vb, va);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={va.add(vb).multiplyScalar(0.5).toArray()} quaternion={q}>
      <cylinderGeometry args={[r, r, d.length(), seg]} />{children}
    </mesh>
  );
};

/* sektor cincin datar (bidang XY) yang diekstrusi, terpusat di z = 0 */
const geoSektor = (ri, ro, a0, a1, tebal, bevel = 0.0008) => {
  const s = new THREE.Shape();
  s.absarc(0, 0, ro - bevel, a0, a1, false);
  s.absarc(0, 0, ri + bevel, a1, a0, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: tebal - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2,
    curveSegments: Math.max(6, Math.round(Math.abs(a1 - a0) * 28)),
  });
  g.translate(0, 0, -(tebal - bevel * 2) / 2);
  return g;
};

/* ================= BOLA ================= */
const PETA = () => {
  const geo = useMemo(() => {
    const laut = new THREE.LatheGeometry(
      Array.from({ length: 65 }, (_, i) => {
        const a = -Math.PI / 2 + (i / 64) * Math.PI;
        return new THREE.Vector2(Math.max(0, Math.cos(a)) * R, Math.sin(a) * R);
      }), 96);
    const r1 = R + 0.0007;
    const benua = [
      ['#e7c27a', [EURASIA]], ['#eaa45f', [AFRIKA]], ['#a8cc7a', [AMERIKA_UTARA]], ['#e5938a', [AMERIKA_SELATAN]],
      ['#d9a0c4', [AUSTRALIA]], ['#eef6e6', [GREENLAND]], ['#b9c98e', PULAU_UTARA], ['#d8b36c', PULAU_LAIN],
      ['#5fae6a', NUSANTARA], [SALJU[1], ANTARTIKA],
    ].map(([c, p]) => ({ c, g: geoPoligon(p, r1) }));
    const semuaPantai = [EURASIA, AFRIKA, AMERIKA_UTARA, AMERIKA_SELATAN, AUSTRALIA, GREENLAND, ...PULAU_UTARA, ...PULAU_LAIN, ...NUSANTARA];
    const meridian = Array.from({ length: 12 }, (_, i) => [[i * 30, -80], [i * 30, -40], [i * 30, 0], [i * 30, 40], [i * 30, 80]]);
    const lintang = (la) => [Array.from({ length: 73 }, (_, i) => [i * 5, la])];
    // gunung: kerucut kecil di sepanjang rantai pegunungan
    const gunung = [];
    PEGUNUNGAN.forEach((rantai, k) => {
      for (let i = 0; i < rantai.length - 1; i++) {
        for (let j = 0; j < 4; j++) {
          const f = j / 4, n = k * 40 + i * 5 + j;
          const lon = rantai[i][0] + (rantai[i + 1][0] - rantai[i][0]) * f + (acak(n) - 0.5) * 2.4;
          const lat = rantai[i][1] + (rantai[i + 1][1] - rantai[i][1]) * f + (acak(n + 9) - 0.5) * 2.4;
          const nn = titikBola(lon, lat, 1);
          gunung.push({ p: nn.clone().multiplyScalar(R + 0.0017).toArray(), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), nn), s: 0.7 + acak(n + 3) * 0.6, n });
        }
      }
    });
    return {
      laut, benua, gunung,
      dangkal: geoGaris(semuaPantai, R + 0.0003, 0.0042, { tutup: true }),
      pantaiAnt: geoGaris([PANTAI_ANTARTIKA.map((la, i) => [-180 + i * 10, la])], R + 0.0004, 0.0035),
      pantai: geoGaris(semuaPantai, R + 0.0012, 0.0008, { tutup: true }),
      hutan: geoPoligon(HUTAN, R + 0.001),
      gurun: geoPoligon(GURUN, R + 0.00115),
      danau: geoPoligon(DANAU, R + 0.0014),
      sungai: geoGaris(SUNGAI, R + 0.00145, 0.0007),
      grid: geoGaris([...meridian, ...lintang(30), ...lintang(60), ...lintang(-30), ...lintang(-60)], R + 0.0016, 0.00042),
      khatulistiwa: geoGaris(lintang(0), R + 0.0018, 0.0014),
      tropis: geoGaris([...lintang(23.4), ...lintang(-23.4)], R + 0.0017, 0.0006, { putus: 2 }),
      kutub: geoGaris([...lintang(66.5), ...lintang(-66.5)], R + 0.0017, 0.0007, { putus: 3 }),
      tanggal: geoGaris([[[180, 75], [191, 66], [180, 52], [180, -5], [188, -15], [188, -45], [180, -52], [180, -75]]], R + 0.0017, 0.0009, { putus: 2 }),
      es: geoPoligon(Array.from({ length: 46 }, (_, i) => {
        const lon = acak(i + 200) * 360, lat = 83.6 + acak(i + 300) * 5;
        return elips(lon, lat, 3 + acak(i) * 8, 0.5 + acak(i + 7) * 0.8, i + 60, 8);
      }), R + 0.0009),
      namaLaut: geoTeksBola([
        ['ARKTIK', -140, 79, 0.00085], ['ATLANTIK', -38, 28, 0.00125], ['ATLANTIK', -18, -28, 0.00115], ['PASIFIK', -140, 14, 0.0016],
        ['PASIFIK', 165, 24, 0.0013], ['HINDIA', 78, -24, 0.0014], ['LAUT BARENTS', 40, 74.5, 0.00052], ['LAUT NORWEGIA', 0, 69.5, 0.00048],
      ], R + 0.0019),
      namaDarat: geoTeksBola([
        ['ASIA', 90, 50, 0.0015], ['EROPA', 22, 50.5, 0.0008], ['AFRIKA', 19, 10, 0.0012], ['AMERIKA', -100, 43, 0.0012],
        ['AMERIKA', -58, -13, 0.001], ['AUSTRALIA', 134, -24, 0.00085], ['GREENLAND', -40, 74, 0.00065],
        ['ANTARTIKA', 40, -77, 0.0011], ['INDONESIA', 118, -12.5, 0.00075], ['NORWEGIA', 10, 63.5, 0.0004],
      ], R + 0.0021),
      merek: geoTeksBola([['SEKARA', -118, -38, 0.0012], ['GLOBE 30 CM', -118, -44, 0.00065], ['1:42.000.000', -118, -48.5, 0.00055]], R + 0.0017),
      bingkaiMerek: geoGaris([[[-137, -33], [-99, -33], [-99, -52], [-137, -52]]], R + 0.0016, 0.001, { tutup: true }),
      rute: geoGaris([[[-160, -8], [-130, -20], [-95, -26], [-80, -35]], [[55, -35], [75, -42], [105, -40]], [[-60, 38], [-35, 45], [-12, 48]]], R + 0.0015, 0.0007, { putus: 2 }),
    };
  }, []);

  const Lapis = ({ g, c, r = 0.7, m = 0 }) => <mesh geometry={g} userData={TIPIS}><M c={c} r={r} m={m} /></mesh>;
  return (
    <group>
      {/* laut */}
      <mesh geometry={geo.laut}><M c={LAUT} r={0.38} m={0.04} /></mesh>
      <Lapis g={geo.dangkal} c="#cbe8f7" r={0.45} />
      <Lapis g={geo.pantaiAnt} c="#cbe8f7" />
      {/* daratan */}
      {geo.benua.map((b, i) => <Lapis key={i} g={b.g} c={b.c} r={0.6} />)}
      <Lapis g={geo.hutan} c="#83ad62" />
      <Lapis g={geo.gurun} c="#f3dc9c" />
      <Lapis g={geo.pantai} c="#7a6040" />
      <Lapis g={geo.danau} c="#8fc3e6" r={0.4} />
      <Lapis g={geo.sungai} c="#5d9fd0" />
      <Lapis g={geo.es} c={SALJU[0]} r={0.35} />
      {/* garis peta */}
      <Lapis g={geo.grid} c="#6d93ad" />
      <Lapis g={geo.khatulistiwa} c="#b9604a" />
      <Lapis g={geo.tropis} c="#a9744c" />
      <Lapis g={geo.kutub} c="#3f6f93" />
      <Lapis g={geo.tanggal} c="#8a4f7d" />
      <Lapis g={geo.rute} c="#ffffff" />
      <Lapis g={geo.namaLaut} c="#2f6188" />
      <Lapis g={geo.namaDarat} c="#4a321e" />
      <Lapis g={geo.merek} c="#7c4a28" />
      <Lapis g={geo.bingkaiMerek} c="#9c6a3a" />
      {/* relief pegunungan */}
      {geo.gunung.map((g) => (
        <group key={g.n} position={g.p} quaternion={g.q} scale={g.s}>
          <mesh userData={TIPIS}><coneGeometry args={[0.0022, 0.0028, 6]} /><M c={['#9a7048', '#85603f', '#ad8458'][g.n % 3]} r={0.85} /></mesh>
          <mesh position={[0, 0.001, 0]} userData={TIPIS}><coneGeometry args={[0.0008, 0.001, 6]} /><M c={SALJU[0]} r={0.6} /></mesh>
        </group>
      ))}
      {/* ibu kota */}
      {KOTA.map(([lo, la], i) => {
        const n = titikBola(lo, la, 1);
        return (
          <group key={i} position={n.clone().multiplyScalar(R + 0.0017).toArray()}>
            <mesh userData={TIPIS}><sphereGeometry args={[0.0013, 10, 8]} /><M c="#c63a2c" r={0.4} /></mesh>
          </group>
        );
      })}
    </group>
  );
};

const Svalbard = ({ aksen, sorot, malam }) => {
  const geo = useMemo(() => ({
    isi: geoPoligon(SVALBARD, R + 0.0024),
    tepiLuar: geoGaris(SVALBARD, R + 0.0021, 0.0017, { tutup: true }),
    tepi: geoGaris(SVALBARD, R + 0.0027, 0.0004, { tutup: true }),
    es: geoPoligon(GLETSER_SV, R + 0.0029),
  }), []);
  const kota = titikBola(LONGYEAR[0], LONGYEAR[1], R + 0.0032).toArray();
  return (
    <group>
      <mesh geometry={geo.tepiLuar} userData={TIPIS}><M c="#ffffff" r={0.5} e="#ffffff" ei={0.25 * sorot} /></mesh>
      <mesh geometry={geo.isi} userData={TIPIS}><M c={aksen} r={0.5} e={aksen} ei={0.12 + sorot * (malam ? 0.8 : 0.25)} /></mesh>
      <mesh geometry={geo.tepi} userData={TIPIS}><M c="#6e1f12" r={0.6} /></mesh>
      <mesh geometry={geo.es} userData={TIPIS}><M c="#fff4ea" r={0.4} /></mesh>
      <mesh position={kota} userData={TIPIS}><sphereGeometry args={[0.0012, 12, 10]} /><M c="#ffd84a" r={0.3} e="#ffb800" ei={0.7} /></mesh>
    </group>
  );
};

/* ================= MERIDIAN KUNINGAN (ikut miring) ================= */
const Meridian = () => {
  // sudut diukur di bidang XY; kutub utara = 90°, melewati sisi belakang (-X), berakhir melewati kutub selatan
  const a0 = 90 * D2R, a1 = 322 * D2R;
  const geo = useMemo(() => geoSektor(M_IN, M_OUT, a0, a1, 0.0065, 0.0009), [a0, a1]);
  const tanda = Array.from({ length: 77 }, (_, i) => 90 + i * 3);
  return (
    <group>
      <mesh geometry={geo}><Emas /></mesh>
      {/* skala derajat di kedua muka */}
      {[-1, 1].map((s) => (
        <group key={s}>
          {tanda.map((d) => {
            const a = d * D2R;
            const besar = (d - 90) % 30 === 0, sedang = (d - 90) % 15 === 0;
            const p = besar ? 0.0062 : sedang ? 0.0045 : 0.0028;
            const rr = M_OUT - 0.0012 - p / 2;
            return (
              <mesh key={d} position={[Math.cos(a) * rr, Math.sin(a) * rr, s * 0.0034]} rotation={[0, 0, a]} userData={TIPIS}>
                <boxGeometry args={[p, besar ? 0.0008 : 0.00045, 0.0003]} /><M c={TINTA} r={0.6} />
              </mesh>
            );
          })}
          {[['90', 94], ['60', 124], ['30', 154], ['0', 184], ['30', 214], ['60', 244], ['90', 266]].map(([t, d]) => (
            <group key={d} position={[Math.cos(d * D2R) * 0.1582, Math.sin(d * D2R) * 0.1582, s * 0.00355]} rotation={[0, 0, (d - 90) * D2R]}>
              <Teks t={t} d={0.00045} rot={[0, s > 0 ? 0 : Math.PI, 0]} />
            </group>
          ))}
        </group>
      ))}
      {/* tutup ujung */}
      {[a0, a1].map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * (M_IN + M_OUT) / 2, Math.sin(a) * (M_IN + M_OUT) / 2, 0]}>
          <sphereGeometry args={[0.0055, 20, 14]} /><Emas c={KUNINGAN[1]} />
        </mesh>
      ))}
      {/* pivot kutub utara & selatan: poros, cincin, kenop bergerigi, sekrup */}
      {[1, -1].map((s) => (
        <group key={s} rotation={[0, 0, s > 0 ? 0 : Math.PI]}>
          <mesh position={[0, (R + M_IN) / 2, 0]}><cylinderGeometry args={[0.0022, 0.0022, M_IN - R + 0.004, 16]} /><Emas c={KUNINGAN[2]} /></mesh>
          <mesh position={[0, R + 0.0022, 0]}><cylinderGeometry args={[0.0075, 0.0085, 0.0018, 28]} /><Emas c={KUNINGAN[1]} /></mesh>
          <mesh position={[0, M_OUT + 0.0016, 0]}><cylinderGeometry args={[0.0058, 0.0065, 0.0034, 24]} /><Emas c={KUNINGAN[2]} /></mesh>
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.006, M_OUT + 0.0016, Math.sin(a) * 0.006]} userData={TIPIS}>
                <cylinderGeometry args={[0.0007, 0.0007, 0.0032, 6]} /><Emas c={KUNINGAN[1]} />
              </mesh>
            );
          })}
          <mesh position={[0, M_OUT + 0.0055, 0]}><sphereGeometry args={[0.0036, 20, 14]} /><Emas c={KUNINGAN[1]} r={0.22} /></mesh>
        </group>
      ))}
      {/* piringan jam di kutub utara */}
      <group position={[0, R + 0.0036, 0]}>
        <mesh><cylinderGeometry args={[0.0105, 0.0105, 0.0008, 36]} /><M c={KERTAS[0]} r={0.7} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.0106, 0.0006, 8, 40]} /><Emas /></mesh>
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.0084, 0.0005, Math.sin(a) * 0.0084]} rotation={[0, -a, 0]} userData={TIPIS}>
              <boxGeometry args={[i % 6 === 0 ? 0.0028 : 0.0015, 0.0003, 0.0004]} /><M c={TINTA} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
};

/* ================= CINCIN HORIZON ================= */
const BULAN = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];

const Horizon = () => {
  const n = 12;
  const geo = useMemo(() => ({
    segmen: Array.from({ length: n }, (_, i) => geoSektor(H_IN, H_OUT, (i / n) * Math.PI * 2 + 0.003, ((i + 1) / n) * Math.PI * 2 - 0.003, 0.016, 0.0022)),
    inti: geoSektor(H_IN + 0.002, H_OUT - 0.003, 0, Math.PI * 2 - 0.0001, 0.011, 0.0005),
    kertas: new THREE.RingGeometry(0.175, 0.204, 120),
  }), []);
  const polar = (r, a, y) => [Math.cos(a) * r, y, -Math.sin(a) * r];
  return (
    <group position={[0, CY - 0.008, 0]}>
      {/* papan kayu bersegmen */}
      <mesh geometry={geo.inti} rotation={[-Math.PI / 2, 0, 0]}><Kayu c={KAYU[3]} /></mesh>
      {geo.segmen.map((g, i) => (
        <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]}><Kayu c={[KAYU[0], KAYU[4], KAYU[2]][(i * 5) % 3]} r={0.48} /></mesh>
      ))}
      {/* pasak sambungan di sisi luar */}
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return (
          <group key={i} position={polar(H_OUT - 0.0006, a, 0)} rotation={[0, a, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.0032, 0.0032, 0.0024, 14]} /><Emas c={KUNINGAN[i % 3]} /></mesh>
            <mesh position={[0.0013, 0, 0]} userData={TIPIS}><boxGeometry args={[0.0003, 0.0042, 0.0007]} /><M c={TINTA} /></mesh>
          </group>
        );
      })}
      {/* serat kayu di tepi luar */}
      {Array.from({ length: 70 }, (_, i) => {
        const a = acak(i + 500) * Math.PI * 2;
        const dua = i % 2 === 0;
        const r = dua ? 0.2062 + acak(i + 41) * 0.003 : 0.1715 + acak(i + 43) * 0.0018;
        return (
          <mesh key={i} position={polar(r, a, 0.00815)} rotation={[0, a, 0]} userData={TIPIS}>
            <boxGeometry args={[0.00055, 0.0002, 0.006 + acak(i + 77) * 0.014]} /><Kayu c={[KAYU[1], KAYU[3], KAYU[5]][i % 3]} />
          </mesh>
        );
      })}
      {/* lis atas-bawah */}
      {[0.007, -0.007].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[H_OUT - 0.0012, 0.0022, 10, 128]} /><Kayu c={KAYU[3]} r={0.4} /></mesh>
      ))}
      <mesh position={[0, 0.0078, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[H_IN + 0.0017, 0.0012, 8, 128]} /><Emas /></mesh>
      {/* piringan kertas berskala */}
      <mesh geometry={geo.kertas} position={[0, 0.0083, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={TIPIS}><M c={KERTAS[0]} r={0.8} /></mesh>
      {[0.1755, 0.184, 0.1955, 0.2035].map((r, i) => (
        <mesh key={r} position={[0, 0.0085, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}>
          <torusGeometry args={[r, i === 0 || i === 3 ? 0.00065 : 0.00035, 6, 128]} /><M c={i === 1 ? '#9a4a34' : TINTA} r={0.7} />
        </mesh>
      ))}
      {Array.from({ length: 120 }, (_, i) => {
        const a = (i / 120) * Math.PI * 2;
        const p = i % 10 === 0 ? 0.0075 : i % 5 === 0 ? 0.0055 : 0.0032;
        return (
          <mesh key={i} position={polar(0.2032 - p / 2, a, 0.0086)} rotation={[0, a, 0]} userData={TIPIS}>
            <boxGeometry args={[p, 0.0002, 0.00045]} /><M c={TINTA} />
          </mesh>
        );
      })}
      {BULAN.map((b, i) => {
        const a = ((i + 0.5) / 12) * Math.PI * 2;
        return (
          <group key={b}>
            <group position={polar(0.1898, a, 0.0088)} rotation={[0, a + Math.PI / 2, 0]}>
              <Teks t={b} d={0.00072} rot={[-Math.PI / 2, 0, 0]} />
            </group>
            <mesh position={polar(0.1898, (i / 12) * Math.PI * 2, 0.0086)} rotation={[0, (i / 12) * Math.PI * 2, 0]} userData={TIPIS}>
              <boxGeometry args={[0.011, 0.0002, 0.0006]} /><M c={TINTA} />
            </mesh>
          </group>
        );
      })}
      {/* arah mata angin: Utara di depan */}
      {['U', 'B', 'S', 'T'].map((t, i) => {
        const a = (i / 4) * Math.PI * 2 + 0.13;
        return (
          <group key={t} position={polar(0.18, a, 0.0089)} rotation={[0, a + Math.PI / 2, 0]}>
            <Teks t={t} d={0.00095} c="#a5321f" rot={[-Math.PI / 2, 0, 0]} />
          </group>
        );
      })}
      {/* paku kuningan */}
      {Array.from({ length: 24 }, (_, i) => {
        const a = ((i + 0.5) / 24) * Math.PI * 2;
        return (
          <mesh key={i} position={polar(0.2078, a, 0.0082)} userData={TIPIS}><sphereGeometry args={[0.0019, 12, 8]} /><Emas c={KUNINGAN[1]} /></mesh>
        );
      })}
      {/* penjepit meridian di belakang */}
      {[-1, 1].map((s) => (
        <group key={s} position={[-0.1685, 0.0065, s * 0.0062]}>
          <mesh><boxGeometry args={[0.012, 0.007, 0.0045]} /><Emas c={KUNINGAN[2]} /></mesh>
          <mesh position={[-0.002, 0.0042, 0]}><sphereGeometry args={[0.0018, 12, 8]} /><Emas c={KUNINGAN[1]} /></mesh>
        </group>
      ))}
      <mesh position={[-0.1742, 0.0065, 0]}><boxGeometry args={[0.004, 0.007, 0.017]} /><Emas c={KUNINGAN[0]} /></mesh>
    </group>
  );
};

/* ================= KAKI & ALAS ================= */
const profil = (daftar) => daftar.map(([r, y]) => new THREE.Vector2(r, y));
const TINGGI_KAKI = CY - 0.016;   // sampai bawah cincin horizon

const PROFIL_KAKI = profil([
  [0, 0.008], [0.008, 0.008], [0.013, 0.016], [0.0135, 0.022], [0.009, 0.028], [0.012, 0.031], [0.012, 0.055], [0.009, 0.059],
  [0.0065, 0.064], [0.0095, 0.069], [0.0065, 0.074], [0.0085, 0.082], [0.0135, 0.1], [0.0145, 0.112], [0.012, 0.128],
  [0.0075, 0.15], [0.0065, 0.163], [0.0105, 0.168], [0.007, 0.173], [0.009, 0.18], [0.0115, 0.186], [0.0115, TINGGI_KAKI],
  [0, TINGGI_KAKI],
]);
const R_KAKI = 0.19;

const Kaki = ({ a, i }) => (
  <group position={[Math.cos(a) * R_KAKI, 0, Math.sin(a) * R_KAKI]}>
    <mesh><latheGeometry args={[PROFIL_KAKI, 32]} /><Kayu c={[KAYU[0], KAYU[4]][i % 2]} r={0.42} /></mesh>
    {/* garis bubut gelap & serat */}
    {[[0.031, 0.0121], [0.055, 0.0121], [0.069, 0.0096], [0.112, 0.0146], [0.168, 0.0106], [0.186, 0.0117]].map(([y, r]) => (
      <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}><torusGeometry args={[r, 0.0007, 8, 32]} /><Kayu c={KAYU[3]} /></mesh>
    ))}
    {Array.from({ length: 7 }, (_, k) => {
      const s = (k / 7) * Math.PI * 2 + acak(i * 13 + k);
      return (
        <mesh key={k} position={[Math.cos(s) * 0.012, 0.037 + acak(k + i * 7) * 0.01, Math.sin(s) * 0.012]} userData={TIPIS}>
          <boxGeometry args={[0.0006, 0.009 + acak(k * 3 + i) * 0.01, 0.0006]} /><Kayu c={k % 2 ? KAYU[1] : KAYU[5]} />
        </mesh>
      );
    })}
    {/* cincin kuningan, kaki bola & alas karet */}
    <mesh position={[0, 0.0285, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.0094, 0.0014, 10, 32]} /><Emas /></mesh>
    <mesh position={[0, 0.0072, 0]}><sphereGeometry args={[0.0072, 24, 16]} /><Emas c={KUNINGAN[2]} /></mesh>
    <mesh position={[0, 0.0012, 0]}><cylinderGeometry args={[0.0058, 0.0062, 0.0024, 20]} /><M c="#2c2522" r={0.95} /></mesh>
  </group>
);

const PROFIL_HUB = profil([
  [0, 0.022], [0.012, 0.024], [0.03, 0.031], [0.036, 0.039], [0.036, 0.046], [0.029, 0.049], [0.019, 0.052], [0.016, 0.054],
  [0, 0.054],
]);

const Alas = () => {
  const sudut = [0, 1, 2, 3].map((i) => Math.PI / 4 + (i * Math.PI) / 2);
  const yPalang = 0.043;
  const yRol = CY - M_OUT - 0.0055;   // pusat rol penopang meridian
  return (
    <group>
      {sudut.map((a, i) => <Kaki key={i} a={a} i={i} />)}
      {/* palang silang bertingkat */}
      {sudut.map((a, i) => (
        <group key={i} rotation={[0, -a, 0]}>
          <mesh position={[(R_KAKI + 0.012) / 2, yPalang, 0]}><boxGeometry args={[R_KAKI - 0.032, 0.012, 0.016]} /><Kayu c={KAYU[i % 2 ? 1 : 4]} /></mesh>
          <mesh position={[0.098, yPalang + 0.0068, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.004, 0.12, 6, 12]} /><Kayu c={KAYU[2]} /></mesh>
          <group position={[0.098, yPalang + 0.0068, 0]} rotation={[0, 0, Math.PI / 2]}>
            {[-0.064, 0.064].map((y) => (
              <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.0048, 0.0048, 0.004, 16]} /><Emas /></mesh>
            ))}
          </group>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[0.1, yPalang - 0.002, s * 0.0082]} userData={TIPIS}><boxGeometry args={[0.13, 0.0008, 0.0004]} /><Kayu c={KAYU[3]} /></mesh>
          ))}
          <mesh position={[R_KAKI - 0.018, yPalang, 0]}><boxGeometry args={[0.007, 0.017, 0.021]} /><Kayu c={KAYU[3]} /></mesh>
        </group>
      ))}
      {/* hub tengah */}
      <mesh><latheGeometry args={[PROFIL_HUB, 48]} /><Kayu c={KAYU[0]} r={0.4} /></mesh>
      <mesh position={[0, 0.0425, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.0362, 0.0016, 10, 48]} /><Emas /></mesh>
      <mesh position={[0, 0.019, 0]}><sphereGeometry args={[0.0075, 24, 16]} /><Emas c={KUNINGAN[1]} /></mesh>
      {/* garpu & rol penopang meridian */}
      <mesh position={[0, 0.0555, 0]}><boxGeometry args={[0.024, 0.004, 0.022]} /><Emas c={KUNINGAN[2]} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0, (0.0555 + yRol + 0.004) / 2, s * 0.0068]}><boxGeometry args={[0.012, yRol + 0.004 - 0.0555, 0.0032]} /><Emas /></mesh>
          <mesh position={[0, yRol, s * 0.0092]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0026, 0.0026, 0.002, 12]} /><Emas c={KUNINGAN[1]} /></mesh>
        </group>
      ))}
      <mesh position={[0, yRol, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0055, 0.0055, 0.0095, 24]} /><M c="#4a3a1c" r={0.4} m={0.5} /></mesh>
      {/* pelat nama kuningan di bagian depan & belakang cincin */}
      {[1, -1].map((s) => (
        <group key={s} position={[s * (H_OUT + 0.0012), CY - 0.008, 0]} rotation={[0, s * Math.PI / 2, 0]}>
          <mesh><boxGeometry args={[0.058, 0.0115, 0.0024]} /><Emas c={KUNINGAN[1]} /></mesh>
          <Teks t="SEKARA" d={0.00105} p={[0, 0, 0.00135]} />
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * 0.025, 0, 0.0014]}><sphereGeometry args={[0.0014, 10, 8]} /><Emas c={KUNINGAN[3]} /></mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/* ================= PIN, SOROTAN & LABEL ================= */
const Penanda = ({ pin, label, detik, aksen, malam }) => {
  // posisi Svalbard setelah bola berhenti (bidang XY, menghadap depan +X)
  const a = TILT_AKHIR + (90 - SV_LAT) * D2R;
  const n = [Math.sin(a), Math.cos(a), 0];
  const di = (r) => [n[0] * r, CY + n[1] * r, 0];
  // tangkai label berangkat dari tepi samping cincin supaya Svalbard tidak tertutup
  const pangkal = [di(R + 0.0045)[0], di(R + 0.0045)[1], -0.027];
  const siku = [0.192, pangkal[1] + 0.034, -0.062];
  const pusat = [0.2, 0.464, 0];
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n));
  const s = pin;
  const bingkai = useMemo(() => {
    const kotak = (w, h, r, K = THREE.Shape) => {
      const p = new K(), x = -w / 2, y = -h / 2;
      p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r);
      p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r);
      p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y);
      return p;
    };
    const buat = (shape, t) => {
      const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2, curveSegments: 8 });
      g.translate(0, 0, -t / 2);
      return g;
    };
    const luar = kotak(0.19, 0.058, 0.01);
    luar.holes.push(kotak(0.178, 0.046, 0.006, THREE.Path));
    return { luar: buat(luar, 0.006), isi: buat(kotak(0.182, 0.05, 0.007), 0.0028) };
  }, []);
  if (s <= 0) return null;
  return (
    <group>
      {/* cincin sorot berdenyut di sekitar Svalbard */}
      <group position={di(R + 0.0045)} quaternion={q}>
        <mesh scale={s} userData={TIPIS}><torusGeometry args={[0.027, 0.001, 8, 64]} /><M c={aksen} r={0.4} e={aksen} ei={malam ? 1.2 : 0.55} /></mesh>
        {[0, 0.5].map((geser) => {
          const f = (detik * 0.8 + geser) % 1;
          return (
            <mesh key={geser} scale={1 + f * 0.35} userData={TIPIS}>
              <torusGeometry args={[0.0285, 0.0006, 6, 64]} /><M c={aksen} e={aksen} ei={0.7} op={(1 - f) * 0.7 * s} />
            </mesh>
          );
        })}
      </group>
      {/* tangkai penunjuk & plakat label */}
      {label > 0 && (
        <group>
          <mesh position={pangkal}><sphereGeometry args={[0.0036, 16, 12]} /><M c={aksen} r={0.25} e={aksen} ei={malam ? 0.8 : 0.2} /></mesh>
          <Batang a={pangkal} b={siku} r={0.0017}><Emas c={KUNINGAN[1]} /></Batang>
          <mesh position={siku}><sphereGeometry args={[0.0028, 14, 10]} /><Emas c={KUNINGAN[1]} /></mesh>
          <Batang a={siku} b={[pusat[0], pusat[1] - 0.029 * label, siku[2]]} r={0.0017}><Emas c={KUNINGAN[1]} /></Batang>
          <group position={[pusat[0], pusat[1] + Math.sin(detik * 2.2) * 0.0012, 0]} rotation={[0, Math.PI / 2, 0]} scale={label}>
            <mesh geometry={bingkai.luar}><Emas c={KUNINGAN[0]} /></mesh>
            <mesh geometry={bingkai.isi}><M c="#fff6dc" r={0.7} e="#fff1c8" ei={malam ? 0.5 : 0.12} /></mesh>
            {/* tulisan di dua muka */}
            {[0, Math.PI].map((rot) => (
              <group key={rot} rotation={[0, rot, 0]}>
                <Teks t="SVALBARD" d={0.0034} c="#2a1a10" p={[0, 0.0065, 0.0031]} />
                <Teks t="NORWEGIA - 78° LU" d={0.00125} c="#8c3a22" p={[0, -0.0145, 0.0031]} />
                <mesh position={[0, -0.0074, 0.0029]} userData={TIPIS}><boxGeometry args={[0.15, 0.001, 0.0004]} /><M c={aksen} /></mesh>
                {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, y]) => (
                  <mesh key={`${x}${y}`} position={[x * 0.092, y * 0.026, 0.0038]}><sphereGeometry args={[0.0016, 10, 8]} /><Emas c={KUNINGAN[3]} /></mesh>
                ))}
              </group>
            ))}
          </group>
        </group>
      )}
    </group>
  );
};

/* ================= KOMPONEN UTAMA ================= */
export default function GlobeMeja(props) {
  const frame = props.frame || 0;
  const fps = props.fps || 30;
  const durasi = props.durasi || fps * 5;
  const aksen = props.warna || '#e2492b';

  const lamaPutar = klem(durasi * 0.55, fps * 0.8, fps * 2.4);   // frame sampai bola berhenti
  const p = klem(frame / lamaPutar);
  const lambat = 1 - Math.pow(1 - p, 3);
  const sisa = (frame - lamaPutar) / fps;
  const ayun = sisa > 0 ? Math.sin(sisa * 11) * Math.exp(-sisa * 6) * 0.045 : 0;   // pantulan kecil saat berhenti
  const putar = -SV_LON * D2R - (1 - lambat) * Math.PI * 4 + ayun;
  const miring = TILT_AWAL + (TILT_AKHIR - TILT_AWAL) * halus(klem((p - 0.25) / 0.75));
  const pin = halus(klem((frame - lamaPutar) / (fps * 0.2)));
  const q = klem((frame - lamaPutar - fps * 0.08) / (fps * 0.3));
  const label = q <= 0 ? 0 : 1 + 2.4 * Math.pow(q - 1, 3) + 1.4 * Math.pow(q - 1, 2);   // muncul memantul
  const detik = Math.max(0, sisa);

  const peta = useMemo(() => <PETA />, []);
  const meridian = useMemo(() => <Meridian />, []);
  const dudukan = useMemo(() => (<group><Alas /><Horizon /></group>), []);

  return (
    <group>
      {dudukan}
      <group position={[0, CY, 0]} rotation={[0, 0, -miring]}>
        {meridian}
        <group rotation={[0, putar, 0]}>
          {peta}
          <Svalbard aksen={aksen} sorot={pin * (0.75 + 0.25 * Math.sin(detik * 6))} malam={props.malam} />
        </group>
      </group>
      <Penanda pin={pin} label={label} detik={detik} aksen={aksen} malam={props.malam} />
    </group>
  );
}
