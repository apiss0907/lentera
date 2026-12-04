import React from 'react';
import * as THREE from 'three';

/*
 * Gelembung pikiran (thought bubble) ala komik, ±1,2 m, berbentuk awan putih empuk.
 *
 * Acuan dunia nyata: balon pikiran komik/kartun yang dibuat sebagai properti panggung / dekorasi busa
 * (styrofoam + kapas) — badan awan tersusun dari gumpalan bulat bertumpuk dengan bayangan kebiruan di bawah,
 * kilau di atas, jendela bergambar di tengah, dan 3 gelembung kecil mengecil menuju kepala tokoh.
 *
 * Isi jendela (adegan mini, relief di kedua muka):
 *  - langit malam navy bergradasi, bimasakti samar, bintang berkelip, bulan sabit berkawah, planet bercincin,
 *    awan malam kecil yang melaju ke atas, bintang jatuh.
 *  - garis kecepatan vertikal (bergerak ke atas → kesan jatuh).
 *  - Raka mini (hoodie oranye, rambut navy berduri, ekor naga hijau, plester di pipi) jatuh sambil
 *    menggapai-gapai dengan mulut "O" — lucu, tidak menyeramkan.
 *  - kasur dipan kayu mini ikut jatuh: sprei, bantal, selimut berkibar; benda ikut melayang (bantal,
 *    sandal jepit, jam weker).
 *  - teks pendek gaya komik (props.teks, bawaan "WAAA!"; isi '' untuk mengosongkan).
 *
 * Arah: muka gelembung menghadap +X (aturan properti). Kedua muka berisi adegan yang sama (teks terbaca dari dua sisi).
 * Alas: gelembung ekor terkecil menyentuh y ≈ 0. Untuk di atas kepala tokoh pakai y ≈ 1,6-1,9.
 * Gerak (dari frame): awan bernapas & melayang, bintang berkelip, garis kecepatan & awan malam melaju,
 * Raka berguling & menggapai, kasur bergoyang, selimut berkibar, benda kecil berputar, huruf bergoyang.
 */
export const meta = {
  nama: 'gelembung_pikiran',
  jenis: 'properti',
  keterangan: 'gelembung pikiran awan putih ±1,2 m berisi adegan mini Raka & kasurnya jatuh di langit malam berbintang dengan garis kecepatan; teks pendek komik (props.teks, bawaan "WAAA!")',
  ukuran: 1.25,
};

/* ================= utilitas ================= */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const pilih = (arr, i) => arr[Math.floor(acak(i) * arr.length) % arr.length];
const UP = new THREE.Vector3(0, 1, 0);
const eulerDari = (d) => {
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return [e.x, e.y, e.z];
};

/* ================= ukuran utama ================= */
const CY = 0.8;              // pusat awan
const PA = 0.46, PB = 0.32;  // setengah sumbu panel langit
const VA = 0.41, VB = 0.255;  // area yang tampak di dalam bingkai awan
const PT = 0.024;            // tebal panel
const ZF = PT / 2 + 0.004;   // permukaan depan panel (termasuk bevel)

/* ================= palet ================= */
const AWAN = ['#ffffff', '#fbfcff', '#f6f8fd', '#fdfbf6', '#f1f4fb'];
const AWAN_BAYANG = ['#e3e8f3', '#dce2f0', '#e8ecf5', '#d6ddec'];
const LANGIT = ['#121838', '#171f4a', '#1d2658', '#232e67', '#293674', '#2f3d80'];
const BINTANG = ['#fff7d6', '#ffffff', '#ffe9a6', '#dfe8ff', '#fff1bd'];
const GARIS = ['#ffffff', '#e4ecff', '#c9d8ff', '#aec2f5'];
const AWAN_MALAM = ['#3a4482', '#434d90', '#4d579b', '#3f4888', '#5862a6'];
const KAYU = ['#8a5a3b', '#7f5235', '#94623f', '#9a6845', '#7a4e31'];
const KAYU_GELAP = ['#5e3a22', '#68412a', '#553320'];
const KREM = ['#f5ebd8', '#efe4cf', '#e9dcc4', '#f3e9d6'];
const KUNINGAN = ['#c9a24a', '#dcb860', '#b08a38'];
const SELIMUT = ['#7fb3e0', '#6fa4d4', '#8fc0ea', '#5f94c6'];
// Raka (sesuai src/tokoh/bangun.js)
const HOODIE = '#f58a3a', HOODIE_GELAP = '#d9702a', HOODIE_TERANG = '#ff9d52';
const SISIK = '#1f9e78', SISIK_TERANG = '#2bb38a', EMAS = '#ffcf5a', KRIM = '#fff1cf';
const KULIT = '#f5bf98', KULIT_GELAP = '#e8a982', RAMBUT = '#26284f', RAMBUT_TERANG = '#353870';
const CELANA = '#2b3350', SEPATU = '#ff6a4d', PIPI = '#ff9f9f';

/* ================= bahan & bentuk dasar ================= */
const M = ({ c, r = 0.8, m = 0, e, ei = 1, op, ds }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null || op > 0.6}
    side={ds ? THREE.DoubleSide : THREE.FrontSide} />
);
/* gumpalan awan diberi sedikit cahaya-diri kebiruan supaya terbaca putih bersih, bukan abu-abu */
const PUTIH = new Set([...AWAN, ...AWAN_BAYANG]);
const Bola = ({ p = [0, 0, 0], r, c, sc, rot, seg = 20, rr, m, e, ei, op }) => {
  const awan = !e && PUTIH.has(c);
  return (
    <mesh position={p} scale={sc} rotation={rot}>
      <sphereGeometry args={[r, seg, Math.max(8, Math.round(seg * 0.7))]} />
      <M c={c} r={rr} m={m} e={awan ? '#dfe6fa' : e} ei={awan ? 0.32 : ei} op={op} />
    </mesh>
  );
};
const Kotak = ({ p = [0, 0, 0], s, c, rot, rr, m, e, ei, op }) => (
  <mesh position={p} rotation={rot}>
    <boxGeometry args={s} /><M c={c} r={rr} m={m} e={e} ei={ei} op={op} />
  </mesh>
);
const Silinder = ({ p = [0, 0, 0], r, rb, h, c, seg = 20, rot, rr, m, e, ei }) => (
  <mesh position={p} rotation={rot}>
    <cylinderGeometry args={[r, rb ?? r, h, seg]} /><M c={c} r={rr} m={m} e={e} ei={ei} />
  </mesh>
);
const Kerucut = ({ p = [0, 0, 0], r, h, c, seg = 12, rot, sc, rr, e, ei }) => (
  <mesh position={p} rotation={rot} scale={sc}>
    <coneGeometry args={[r, h, seg]} /><M c={c} r={rr} e={e} ei={ei} />
  </mesh>
);
const Torus = ({ p = [0, 0, 0], R, t, c, arc = Math.PI * 2, rot, sc, rr, m, seg = 28 }) => (
  <mesh position={p} rotation={rot} scale={sc}>
    <torusGeometry args={[R, t, 8, seg, arc]} /><M c={c} r={rr} m={m} />
  </mesh>
);
/* cakram datar menghadap +Z (stiker/decal) */
const Cakram = ({ p = [0, 0, 0], r, c, sc, rot, seg = 32, e, ei, op, rr }) => (
  <mesh position={p} scale={sc} rotation={rot}>
    <circleGeometry args={[r, seg]} /><M c={c} e={e} ei={ei} op={op} r={rr} />
  </mesh>
);

/* balok bertepi bulat (extrude + bevel), berpusat, w(x) × h(y) × d(z) */
const bentukBulat = (w, h, r) => {
  const s = new THREE.Shape(); const a = w / 2, b = h / 2; const rr = Math.max(0.0003, Math.min(r, a * 0.9, b * 0.9));
  s.moveTo(-a + rr, -b); s.lineTo(a - rr, -b); s.quadraticCurveTo(a, -b, a, -b + rr);
  s.lineTo(a, b - rr); s.quadraticCurveTo(a, b, a - rr, b); s.lineTo(-a + rr, b);
  s.quadraticCurveTo(-a, b, -a, b - rr); s.lineTo(-a, -b + rr); s.quadraticCurveTo(-a, -b, -a + rr, -b);
  return s;
};
const cacheBalok = {};
const geoBalok = (w, h, d, r, bv) => {
  const k = [w, h, d, r, bv].join('|');
  if (!cacheBalok[k]) {
    const dd = Math.max(0.0003, d - 2 * bv);
    const g = new THREE.ExtrudeGeometry(bentukBulat(w - 2 * bv, h - 2 * bv, r), {
      depth: dd, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 3, curveSegments: 6,
    });
    g.translate(0, 0, -dd / 2);
    cacheBalok[k] = g;
  }
  return cacheBalok[k];
};
const Balok = ({ p = [0, 0, 0], w, h, d, r = 0.002, bv = 0.0015, c, rr = 0.75, rot }) => (
  <mesh geometry={geoBalok(w, h, d, r, bv)} position={p} rotation={rot}><M c={c} r={rr} /></mesh>
);

/* ================= panel langit (elips berbevel) ================= */
const bentukElips = (a, b) => { const s = new THREE.Shape(); s.absellipse(0, 0, a, b, 0, Math.PI * 2, false, 0); return s; };
const BENTUK_PANEL = bentukElips(PA, PB);
const OPS_PANEL = { depth: PT, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 3, curveSegments: 72 };
const didalam = (x, y, s = 1) => (x / (VA * s)) ** 2 + (y / (VB * s)) ** 2;

/* ================= bulan sabit ================= */
const BULAN_R = 0.05, BULAN_C = [0.023, 0.014], BULAN_r = 0.045;
const BENTUK_BULAN = (() => {
  const [cx, cy] = BULAN_C; const d = Math.hypot(cx, cy);
  const a = (BULAN_R ** 2 - BULAN_r ** 2 + d * d) / (2 * d); const h = Math.sqrt(BULAN_R ** 2 - a * a);
  const ux = cx / d, uy = cy / d;
  const P1 = [a * ux - h * uy, a * uy + h * ux], P2 = [a * ux + h * uy, a * uy - h * ux];
  const t1 = Math.atan2(P1[1], P1[0]), t2 = Math.atan2(P2[1], P2[0]);
  const jauh = Math.atan2(-cy, -cx);
  const busur = (c, r, s, e, pilihJauh) => {
    // dua kemungkinan arah; pilih yang titik tengahnya sesuai syarat
    const norm = (x) => { let v = x; while (v < 0) v += Math.PI * 2; while (v >= Math.PI * 2) v -= Math.PI * 2; return v; };
    const ccw = norm(e - s), cw = ccw - Math.PI * 2;
    const tengah = (dl) => [c[0] + r * Math.cos(s + dl / 2), c[1] + r * Math.sin(s + dl / 2)];
    const dl = pilihJauh(tengah(ccw)) ? ccw : cw;
    return Array.from({ length: 33 }, (_, i) => new THREE.Vector2(c[0] + r * Math.cos(s + (dl * i) / 32), c[1] + r * Math.sin(s + (dl * i) / 32)));
  };
  // busur luar: titik tengah jauh dari pusat lingkaran pemotong
  const luar = busur([0, 0], BULAN_R, t1, t2, (m) => Math.hypot(m[0] - cx, m[1] - cy) > BULAN_r);
  const s2 = Math.atan2(P2[1] - cy, P2[0] - cx), e2 = Math.atan2(P1[1] - cy, P1[0] - cx);
  // busur dalam: titik tengah berada di dalam lingkaran luar
  const dalam = busur([cx, cy], BULAN_r, s2, e2, (m) => Math.hypot(m[0], m[1]) < BULAN_R);
  void jauh;
  return new THREE.Shape([...luar, ...dalam.slice(1)]);
})();
const OPS_BULAN = { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.002, bevelSegments: 3, curveSegments: 24 };

/* ================= huruf 5x7 untuk teks komik ================= */
const H = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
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
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00000', '00100'],
  ',': ['00000', '00000', '00000', '00000', '00000', '00100', '01000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  ':': ['00000', '00100', '00000', '00000', '00000', '00100', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};
/* ubah pola huruf menjadi potongan baris (run) supaya jumlah mesh hemat */
const runHuruf = (ch) => {
  const pola = H[ch] || H[' '];
  const out = [];
  pola.forEach((baris, r) => {
    let mulai = -1;
    for (let c = 0; c <= 5; c++) {
      const isi = c < 5 && baris[c] === '1';
      if (isi && mulai < 0) mulai = c;
      if (!isi && mulai >= 0) { out.push({ r, c0: mulai, n: c - mulai }); mulai = -1; }
    }
  });
  return out;
};

const TeksKomik = ({ teks, frame, lebarMaks = 0.56, tinggiMaks = 0.064 }) => {
  const s = String(teks).toUpperCase().slice(0, 16);
  if (!s.trim()) return null;
  const kol = s.length * 6 - 1;
  const px = Math.min(tinggiMaks / 7, lebarMaks / kol);
  const x0 = (-kol * px) / 2;
  return (
    <group>
      {s.split('').map((ch, i) => {
        const runs = runHuruf(ch);
        const gy = Math.sin(frame / 5 + i * 1.3) * px * 0.6;
        const gr = Math.sin(frame / 7 + i * 2.1) * 0.08;
        const cx = x0 + (i * 6 + 2.5) * px;
        return (
          <group key={i} position={[cx, gy, 0]} rotation={[0, 0, gr]}>
            {runs.map((u, k) => {
              const x = (u.c0 + u.n / 2 - 2.5) * px;
              const y = (3 - u.r) * px;
              const w = u.n * px;
              return (
                <group key={k}>
                  {/* garis tepi navy tebal */}
                  <Kotak p={[x, y, -px * 0.5]} s={[w + px * 0.9, px * 1.9, px * 0.5]} c="#1a1d3f" rr={0.7} />
                  {/* bayangan jingga (efek huruf timbul) */}
                  <Kotak p={[x + px * 0.35, y - px * 0.35, -px * 0.1]} s={[w, px, px * 0.6]} c="#e0742a" rr={0.6} />
                  {/* muka huruf kuning */}
                  <Kotak p={[x, y, px * 0.15]} s={[w, px * 0.98, px * 0.7]} c={u.r < 3 ? '#ffe15a' : '#ffcf3a'} rr={0.45}
                    e="#ffc93a" ei={0.25} />
                </group>
              );
            })}
            {/* kilau kecil di sudut huruf */}
            {runs.length ? (
              <Kotak p={[(runs[0].c0 - 2.5 + 0.25) * px, (3 - runs[0].r) * px + px * 0.2, px * 0.52]} s={[px * 0.35, px * 0.25, px * 0.05]}
                c="#ffffff" e="#ffffff" ei={0.6} />
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

/* ================= data awan (deterministik) ================= */
const PUFF_UTAMA = Array.from({ length: 18 }, (_, i) => {
  const t = (i / 18) * Math.PI * 2 + (acak(i + 1) - 0.5) * 0.12;
  const atas = Math.max(0, Math.sin(t));
  return {
    x: 0.5 * Math.cos(t), y: 0.355 * Math.sin(t), t,
    r: 0.082 + acak(i + 20) * 0.026 + atas * 0.016,
    zs: 0.95 + acak(i + 40) * 0.12,
    c: Math.sin(t) < -0.35 ? pilih(AWAN_BAYANG, i + 3) : pilih(AWAN, i + 7),
  };
});
const PUFF_LUAR = Array.from({ length: 13 }, (_, i) => {
  const t = (i / 13) * Math.PI * 2 + 0.24;
  return {
    x: 0.555 * Math.cos(t), y: 0.405 * Math.sin(t), t,
    r: 0.055 + acak(i + 60) * 0.025,
    zs: 0.9 + acak(i + 70) * 0.1,
    c: Math.sin(t) < -0.3 ? pilih(AWAN_BAYANG, i + 11) : pilih(AWAN, i + 13),
  };
});
const PUFF_BIBIR = Array.from({ length: 26 }, (_, i) => {
  const t = (i / 26) * Math.PI * 2 + 0.1;
  return { x: 0.44 * Math.cos(t), y: 0.295 * Math.sin(t), r: 0.026 + acak(i + 90) * 0.01, c: pilih(AWAN, i + 17), t };
});
/* gumpalan kecil tambahan di permukaan awan (tekstur kapas) */
const BENJOL = Array.from({ length: 40 }, (_, i) => {
  const p = PUFF_UTAMA[i % 18];
  const a = acak(i + 120) * Math.PI * 2;
  const rr = p.r * (0.35 + acak(i + 130) * 0.4);
  return {
    x: p.x + Math.cos(a) * rr, y: p.y + Math.sin(a) * rr,
    z: p.r * p.zs * (0.72 + acak(i + 140) * 0.1),
    r: 0.014 + acak(i + 150) * 0.014,
    c: Math.sin(p.t) < -0.35 ? pilih(AWAN_BAYANG, i) : pilih(AWAN, i + 2),
  };
});

/* ================= data langit ================= */
const BINTANG_KECIL = (() => {
  const arr = []; let i = 0;
  while (arr.length < 60 && i < 600) {
    const x = (acak(i * 3 + 1) * 2 - 1) * VA, y = (acak(i * 3 + 2) * 2 - 1) * VB;
    if (didalam(x, y) < 0.98) arr.push({ x, y, r: 0.0018 + acak(i * 3 + 3) * 0.003, c: pilih(BINTANG, i), f: acak(i + 7) * 6 });
    i++;
  }
  return arr;
})();
const BINTANG_BESAR = [
  [-0.17, 0.19], [0.08, 0.205], [0.33, 0.17], [-0.36, -0.08], [0.37, -0.12], [-0.12, -0.03],
  [0.15, -0.02], [-0.22, 0.13], [0.24, 0.03], [-0.05, 0.09], [0.32, -0.17], [-0.3, -0.16],
].map(([x, y], i) => ({ x, y, s: 0.6 + acak(i + 200) * 0.6, f: acak(i + 210) * 6, c: pilih(BINTANG, i + 3) }));
const BIMASAKTI = Array.from({ length: 46 }, (_, i) => {
  const t = i / 45;
  const x = -0.4 + t * 0.8 + (acak(i + 300) - 0.5) * 0.04;
  const y = -0.17 + t * 0.36 + (acak(i + 310) - 0.5) * 0.07;
  return { x, y, r: 0.008 + acak(i + 320) * 0.018, c: ['#3e4a95', '#4a4f9e', '#5a55a8', '#46559c'][i % 4], op: 0.35 + acak(i + 330) * 0.3 };
}).filter((b) => didalam(b.x, b.y) < 0.95);
const GARIS_LAJU = Array.from({ length: 28 }, (_, i) => ({
  x: (acak(i + 400) * 2 - 1) * (VA - 0.02),
  len: 0.05 + acak(i + 410) * 0.13,
  v: 0.006 + acak(i + 420) * 0.007,
  ph: acak(i + 430),
  t: 0.0022 + acak(i + 440) * 0.003,
  z: 0.018 + acak(i + 450) * 0.012,
  c: pilih(GARIS, i + 5),
}));
const GARIS_DEPAN = Array.from({ length: 7 }, (_, i) => ({
  x: [-0.33, -0.21, -0.08, 0.1, 0.22, 0.34, -0.29][i],
  len: 0.08 + acak(i + 500) * 0.1,
  v: 0.012 + acak(i + 510) * 0.006,
  ph: acak(i + 520),
  t: 0.0018,
}));
const AWAN_MALAM_DATA = [
  { x: -0.25, ph: 0.0, s: 1.0 },
  { x: 0.27, ph: 0.38, s: 0.8 },
  { x: -0.02, ph: 0.7, s: 0.9 },
  { x: 0.3, ph: 0.9, s: 0.6 },
];

/* ================= rambut Raka (duri, tertiup ke atas karena jatuh) ================= */
const DURI = (() => {
  const arr = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.2;
    const el = 0.45 + acak(i + 600) * 0.55;
    const dir = new THREE.Vector3(Math.cos(el) * Math.sin(a), Math.sin(el), Math.cos(el) * Math.cos(a));
    if (dir.z > 0.55 && dir.y < 0.7) continue; // jangan tutupi wajah
    const tip = dir.clone().add(new THREE.Vector3(0, 0.95, 0)).normalize();
    arr.push({ p: dir.clone().multiplyScalar(1.0).toArray(), rot: eulerDari(tip), len: 0.42 + acak(i + 610) * 0.3, r: 0.13 + acak(i + 620) * 0.05, f: acak(i + 630) * 6 });
  }
  // poni depan berduri ke atas
  [-0.45, -0.15, 0.15, 0.45].forEach((x, k) => {
    const dir = new THREE.Vector3(x, 0.72, 0.62).normalize();
    const tip = dir.clone().add(new THREE.Vector3(0, 1.2, 0.1)).normalize();
    arr.push({ p: dir.clone().multiplyScalar(1.02).toArray(), rot: eulerDari(tip), len: 0.34 + (k % 2) * 0.1, r: 0.12, f: k * 1.7 });
  });
  // jambul paling atas
  arr.push({ p: [0.1, 1.04, 0.15], rot: eulerDari(new THREE.Vector3(0.3, 1, 0.2)), len: 0.6, r: 0.07, f: 2 });
  return arr;
})();

/* ================= Raka mini ================= */
const EKOR_R = [0.2, 0.18, 0.16, 0.14, 0.12, 0.1];
const RuasEkor = ({ i, f }) => {
  if (i >= EKOR_R.length) {
    return (
      <group position={[0, 0, -0.2]}>
        <Kerucut p={[0, 0, -0.06]} r={0.22} h={0.4} c={EMAS} seg={4} rot={[-Math.PI / 2, 0, 0]} sc={[1, 1, 0.35]} rr={0.5} />
      </group>
    );
  }
  const r = EKOR_R[i];
  return (
    <group position={[0, 0, i ? -0.24 : 0]} rotation={[0.28 + Math.sin(f / 3.2 - i * 0.8) * 0.16, Math.sin(f / 4.5 - i * 0.6) * 0.12, 0]}>
      <Bola r={r} c={i % 2 ? SISIK : SISIK_TERANG} sc={[1, 1, 1.25]} rr={0.45} seg={18} />
      <Bola p={[0, -r * 0.55, 0]} r={r * 0.75} c={EMAS} sc={[0.9, 0.5, 1.1]} rr={0.5} seg={14} />
      <Kerucut p={[0, r * 0.98, 0]} r={r * 0.42} h={r * 0.95} c={EMAS} seg={10} rr={0.5} />
      {/* sisik kecil di samping */}
      {[-1, 1].map((s) => <Bola key={s} p={[s * r * 0.85, r * 0.15, 0]} r={r * 0.22} c={SISIK} sc={[0.5, 1, 1.2]} rr={0.4} seg={10} />)}
      <RuasEkor i={i + 1} f={f} />
    </group>
  );
};

const Mata = ({ s, f }) => {
  const kedip = (f % 70) > 66 ? 0.25 : 1; // sesekali berkedip
  const lirik = Math.sin(f / 9) * 0.03;
  return (
    <group position={[0.36 * s, -0.02, 0.86]} rotation={[0.05, 0.35 * s, 0]} scale={[1, kedip, 1]}>
      <Bola r={0.25} c="#ffffff" sc={[0.92, 1.22, 0.5]} rr={0.2} seg={22} />
      <group position={[lirik, 0.02, 0]}>
        <Bola p={[0, 0, 0.08]} r={0.125} c="#f2a43a" sc={[1, 1.12, 0.35]} rr={0.3} seg={18} />
        <Bola p={[0, 0, 0.115]} r={0.065} c="#1d1630" sc={[1, 1.1, 0.3]} rr={0.2} seg={14} />
        <Bola p={[0.05, 0.06, 0.135]} r={0.035} c="#ffffff" e="#ffffff" ei={0.6} seg={10} />
        <Bola p={[-0.04, -0.06, 0.13]} r={0.018} c="#ffffff" e="#ffffff" ei={0.6} seg={8} />
      </group>
    </group>
  );
};

const RakaMini = ({ f }) => {
  const mulut = 0.85 + Math.abs(Math.sin(f / 4)) * 0.35;
  return (
    <group>
      {/* ---------- kepala ---------- */}
      <group rotation={[Math.sin(f / 11) * 0.12, Math.sin(f / 15) * 0.18, Math.sin(f / 9) * 0.08]}>
        <Bola r={1} c={KULIT} rr={0.7} seg={32} />
        {/* topi rambut */}
        <mesh rotation={[-0.4, 0, 0]}>
          <sphereGeometry args={[1.1, 32, 18, 0, Math.PI * 2, 0, 1.5]} />
          <M c={RAMBUT} r={0.5} ds />
        </mesh>
        {/* kilau rambut */}
        <Bola p={[-0.35, 0.9, 0.45]} r={0.16} c={RAMBUT_TERANG} sc={[1.6, 0.35, 0.6]} rot={[0.4, 0, 0.4]} rr={0.3} seg={12} />
        {/* duri rambut berkibar ke atas */}
        {DURI.map((d, i) => (
          <group key={i} position={d.p} rotation={d.rot}>
            <group rotation={[Math.sin(f / 2.5 + d.f) * 0.12, 0, Math.sin(f / 3 + d.f) * 0.14]}>
              <Kerucut p={[0, d.len * 0.42, 0]} r={d.r} h={d.len} c={i % 3 ? RAMBUT : RAMBUT_TERANG} sc={[1, 1, 0.75]} rr={0.5} />
            </group>
          </group>
        ))}
        {/* telinga */}
        {[-1, 1].map((s) => (
          <group key={s}>
            <Bola p={[0.99 * s, -0.12, -0.02]} r={0.17} c={KULIT} sc={[0.55, 1, 0.6]} seg={14} />
            <Bola p={[1.03 * s, -0.12, 0.0]} r={0.08} c={KULIT_GELAP} sc={[0.4, 1, 0.5]} seg={10} />
          </group>
        ))}
        <Mata s={-1} f={f} />
        <Mata s={1} f={f} />
        {/* alis terangkat (kaget lucu) */}
        {[-1, 1].map((s) => (
          <Bola key={'al' + s} p={[0.36 * s, 0.42 + Math.sin(f / 5) * 0.03, 0.88]} r={0.11} c={RAMBUT} sc={[1.35, 0.3, 0.35]}
            rot={[0, 0, -0.25 * s]} seg={12} />
        ))}
        {/* pipi merona */}
        {[-1, 1].map((s) => <Bola key={'pp' + s} p={[0.6 * s, -0.36, 0.74]} r={0.12} c={PIPI} sc={[1.1, 0.55, 0.25]} rot={[0, 0.6 * s, 0]} seg={12} />)}
        {/* hidung */}
        <Bola p={[0, -0.2, 0.98]} r={0.07} c={KULIT_GELAP} sc={[1, 0.7, 0.6]} seg={10} />
        {/* plester di pipi kiri */}
        <group position={[-0.62, -0.15, 0.79]} rotation={[0, -0.65, 0.55]}>
          <Kotak s={[0.3, 0.1, 0.02]} c="#f6dcb5" rr={0.8} />
          <Kotak p={[0, 0, 0.012]} s={[0.1, 0.075, 0.01]} c="#e7b98a" rr={0.9} />
          {[-0.11, 0.11].map((x) => [-0.02, 0.02].map((y) => <Bola key={x + '' + y} p={[x, y, 0.012]} r={0.008} c="#d9a777" seg={6} />))}
        </group>
        {/* mulut "O" kaget lucu */}
        <group position={[0, -0.5, 0.88]} rotation={[0.25, 0, 0]}>
          <Bola r={0.16} c="#5a1d2a" sc={[0.75, mulut, 0.35]} rr={0.6} seg={18} />
          <Bola p={[0, -0.06 * mulut, 0.02]} r={0.08} c="#ff7b8a" sc={[1.1, 0.6, 0.4]} seg={12} />
          <Torus p={[0, 0, 0.02]} R={0.14} t={0.022} c="#3a1d2a" sc={[0.78, mulut * 1.02, 1]} />
          <Kerucut p={[0.06, 0.1 * mulut, 0.04]} r={0.028} h={0.07} c="#ffffff" rot={[0, 0, Math.PI]} seg={8} rr={0.3} />
        </group>
      </group>

      {/* ---------- badan (hoodie) ---------- */}
      <Bola p={[0, -1.45, 0]} r={0.62} c={HOODIE} sc={[1, 1, 0.85]} rr={0.85} seg={24} />
      <Bola p={[0, -1.68, 0.44]} r={0.36} c={HOODIE_GELAP} sc={[1.15, 0.55, 0.3]} rot={[0.2, 0, 0]} rr={0.9} seg={16} />
      {/* jahitan saku */}
      <Torus p={[0, -1.62, 0.535]} R={0.3} t={0.012} c={HOODIE_TERANG} arc={Math.PI} sc={[1.2, 0.45, 1]} rr={0.9} seg={20} />
      <Bola p={[0, -1.98, 0]} r={0.6} c={HOODIE_GELAP} sc={[1.02, 0.18, 0.86]} rr={0.9} seg={20} />
      {/* logo api kecil di dada (merek fiktif) */}
      <group position={[0.24, -1.22, 0.52]} rotation={[-0.2, 0.3, 0]}>
        <Kerucut r={0.06} h={0.14} c={EMAS} seg={8} sc={[1, 1, 0.3]} />
        <Kerucut p={[0, -0.01, 0.01]} r={0.035} h={0.08} c="#ff5a2a" seg={8} sc={[1, 1, 0.3]} />
      </group>
      {/* tali hoodie berkibar */}
      {[-1, 1].map((s) => (
        <group key={'tl' + s} position={[0.13 * s, -1.02, 0.5]} rotation={[0, 0, s * (2.4 + Math.sin(f / 2.2 + s) * 0.35)]}>
          <Silinder p={[0, -0.16, 0]} r={0.02} h={0.32} c="#ffffff" seg={8} />
          <Bola p={[0, -0.33, 0]} r={0.04} c="#f0f0f0" seg={10} />
        </group>
      ))}
      {/* tudung di punggung */}
      <Bola p={[0, -0.92, -0.48]} r={0.52} c={HOODIE} sc={[1.35, 0.55, 0.75]} rr={0.85} seg={20} />
      <Torus p={[0, -0.88, -0.3]} R={0.42} t={0.05} c={HOODIE_GELAP} rot={[Math.PI / 2 - 0.3, 0, 0]} sc={[1.3, 1, 1]} />

      {/* ---------- lengan menggapai ke atas ---------- */}
      {[-1, 1].map((s) => (
        <group key={'ln' + s} position={[0.55 * s, -1.05, 0.02]}
          rotation={[Math.sin(f / 3.4 + s) * 0.3, 0, s * (2.35 + Math.sin(f / 2.6 + s * 1.3) * 0.45)]}>
          <Bola p={[0, -0.27, 0]} r={0.17} c={HOODIE} sc={[1, 1.7, 1]} rr={0.85} seg={16} />
          <Bola p={[0, -0.53, 0]} r={0.12} c={KRIM} sc={[1.15, 0.45, 1.15]} seg={14} />
          <Bola p={[0, -0.64, 0]} r={0.12} c={KULIT} seg={14} />
          {/* jari terbuka */}
          {[-1, 0, 1].map((k) => (
            <Bola key={k} p={[k * 0.07, -0.76, 0.02]} r={0.04} c={KULIT} sc={[0.8, 1.4, 0.8]} rot={[0, 0, k * 0.4]} seg={8} />
          ))}
        </group>
      ))}

      {/* ---------- kaki menendang ---------- */}
      {[-1, 1].map((s) => (
        <group key={'kk' + s} position={[0.24 * s, -1.87, 0]}
          rotation={[Math.sin(f / 3 + s * 1.6) * 0.55, 0, s * 0.3]}>
          <Silinder p={[0, -0.17, 0]} r={0.15} rb={0.16} h={0.34} c={CELANA} seg={14} rr={0.85} />
          <Torus p={[0, -0.32, 0]} R={0.155} t={0.025} c="#20273f" rot={[Math.PI / 2, 0, 0]} seg={16} />
          <Bola p={[0, -0.4, 0.08]} r={0.18} c={SEPATU} sc={[1, 0.6, 1.4]} rr={0.5} seg={16} />
          <Bola p={[0, -0.47, 0.08]} r={0.18} c="#ffffff" sc={[1.04, 0.22, 1.44]} rr={0.4} seg={16} />
          <Torus p={[0, -0.33, 0.2]} R={0.05} t={0.015} c="#ffffff" rot={[0.4, 0, 0]} seg={10} />
        </group>
      ))}

      {/* ---------- ekor naga ---------- */}
      <group position={[0, -1.8, -0.42]} rotation={[0, -2.0, 0]}>
        <RuasEkor i={0} f={f} />
      </group>
    </group>
  );
};

/* ================= kasur dipan mini ================= */
const KL = 0.3, KW = 0.15; // panjang (x), lebar (z)
const KasurMini = ({ f }) => {
  const kibar = 0.14 + Math.sin(f / 2.8) * 0.1;
  const bantalNaik = 0.012 + Math.abs(Math.sin(f / 6)) * 0.018;
  return (
    <group>
      {/* kaki dipan */}
      {[-1, 1].map((sx) => [-1, 1].map((sz) => (
        <Silinder key={sx + '' + sz} p={[sx * (KL / 2 - 0.006), 0.012, sz * (KW / 2 - 0.004)]} r={0.0065} rb={0.0055} h={0.024}
          c={KAYU_GELAP[0]} seg={10} />
      )))}
      {/* rel samping & ujung */}
      {[-1, 1].map((sz) => (
        <group key={'rs' + sz}>
          <Balok p={[0, 0.038, sz * (KW / 2)]} w={KL - 0.012} h={0.022} d={0.01} c={KAYU[sz > 0 ? 0 : 2]} />
          {/* serat kayu */}
          {[0, 1, 2].map((k) => (
            <Kotak key={k} p={[-0.08 + k * 0.08 + acak(k + sz) * 0.02, 0.034 + k * 0.004, sz * (KW / 2 + 0.0052)]}
              s={[0.05, 0.0012, 0.0006]} c={KAYU_GELAP[k % 3]} />
          ))}
          {/* tutup baut kuningan */}
          {[-1, 1].map((sx) => (
            <Silinder key={sx} p={[sx * (KL / 2 - 0.02), 0.038, sz * (KW / 2 + 0.006)]} r={0.003} h={0.002} c={KUNINGAN[0]} m={0.8} rr={0.3}
              rot={[Math.PI / 2, 0, 0]} seg={10} />
          ))}
        </group>
      ))}
      <Balok p={[KL / 2, 0.038, 0]} w={0.01} h={0.022} d={KW} c={KAYU[3]} />
      {/* tiang kepala & kaki dengan bubutan */}
      {[-1, 1].map((sz) => (
        <group key={'tg' + sz}>
          <Silinder p={[-KL / 2, 0.07, sz * (KW / 2)]} r={0.0075} h={0.14} c={KAYU[1]} seg={12} />
          <Bola p={[-KL / 2, 0.145, sz * (KW / 2)]} r={0.011} c={KAYU[4]} seg={12} />
          <Torus p={[-KL / 2, 0.12, sz * (KW / 2)]} R={0.0078} t={0.002} c={KAYU_GELAP[1]} rot={[Math.PI / 2, 0, 0]} seg={14} />
          <Silinder p={[KL / 2, 0.05, sz * (KW / 2)]} r={0.007} h={0.1} c={KAYU[1]} seg={12} />
          <Bola p={[KL / 2, 0.104, sz * (KW / 2)]} r={0.01} c={KAYU[4]} seg={12} />
        </group>
      ))}
      {/* sandaran kepala berpapan */}
      <Balok p={[-KL / 2, 0.128, 0]} w={0.014} h={0.016} d={KW + 0.008} c={KAYU[2]} />
      <Balok p={[-KL / 2, 0.056, 0]} w={0.012} h={0.012} d={KW} c={KAYU[3]} />
      {[-0.05, -0.017, 0.017, 0.05].map((z, k) => (
        <Balok key={k} p={[-KL / 2, 0.092, z]} w={0.008} h={0.062} d={0.026} c={KAYU[k % 5]} />
      ))}
      {/* medali ukir */}
      <Bola p={[-KL / 2 + 0.008, 0.128, 0]} r={0.008} c={KUNINGAN[1]} sc={[0.4, 1, 1]} m={0.7} rr={0.35} seg={12} />
      {/* papan kaki */}
      <Balok p={[KL / 2, 0.07, 0]} w={0.01} h={0.045} d={KW - 0.006} c={KAYU[0]} />
      <Balok p={[KL / 2, 0.095, 0]} w={0.014} h={0.01} d={KW + 0.006} c={KAYU[2]} />
      {/* kasur busa + jahitan quilting */}
      <Balok p={[0, 0.066, 0]} w={KL - 0.016} h={0.036} d={KW - 0.008} r={0.008} bv={0.005} c={KREM[1]} rr={0.95} />
      {[-0.1, -0.05, 0, 0.05, 0.1].map((x) => (
        <Kotak key={'jx' + x} p={[x, 0.0845, 0]} s={[0.0012, 0.0008, KW - 0.02]} c="#d4c3a3" />
      ))}
      {[-0.035, 0, 0.035].map((z) => (
        <Kotak key={'jz' + z} p={[0, 0.0845, z]} s={[KL - 0.03, 0.0008, 0.0012]} c="#d4c3a3" />
      ))}
      {/* sprei menjuntai di sisi */}
      {[-1, 1].map((sz) => (
        <group key={'sp' + sz}>
          {Array.from({ length: 7 }, (_, k) => (
            <Kotak key={k} p={[-0.12 + k * 0.04, 0.052 + Math.sin(f / 2 + k) * 0.002, sz * (KW / 2 - 0.001)]}
              s={[0.04, 0.03 + (k % 2) * 0.004, 0.003]} c={KREM[k % 4]} rr={0.95} />
          ))}
          <Kotak p={[0, 0.0375, sz * (KW / 2 - 0.0005)]} s={[KL - 0.03, 0.003, 0.0035]} c="#e0d2b8" />
        </group>
      ))}
      {/* bantal yang mulai terangkat */}
      <group position={[-0.105, 0.092 + bantalNaik, 0]} rotation={[0.1, 0, Math.sin(f / 7) * 0.15]}>
        <Bola r={0.03} c="#fbf7ef" sc={[1.3, 0.55, 2.0]} rr={0.95} seg={18} />
        <Torus R={0.03} t={0.0022} c="#e6dccb" rot={[Math.PI / 2, 0, 0]} sc={[1.3, 2.0, 1]} seg={24} />
        <Bola p={[0.02, 0.004, 0.03]} r={0.008} c="#efe7d8" sc={[1, 0.4, 1]} seg={8} />
      </group>
      {/* selimut biru bergaris berkibar ke atas */}
      <group position={[-0.06, 0.089, 0]} rotation={[0, 0, kibar]}>
        {/* lipatan selimut di pangkal */}
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.75]}>
          <capsuleGeometry args={[0.009, KW - 0.01, 6, 14]} /><M c={SELIMUT[2]} r={0.95} />
        </mesh>
        <group position={[0.09, 0, 0]}>
          <Balok w={0.18} h={0.006} d={KW + 0.012} r={0.004} bv={0.002} c={SELIMUT[0]} rr={0.95} />
          {[-0.055, -0.01, 0.035].map((x, k) => (
            <Kotak key={k} p={[x, 0.0033, 0]} s={[0.012, 0.0008, KW + 0.01]} c={SELIMUT[1 + (k % 3)]} />
          ))}
          {/* motif bintang kecil di selimut */}
          {[[-0.035, -0.04], [0.012, 0.03], [0.058, -0.02], [-0.07, 0.045], [0.06, 0.05]].map(([x, z], k) => (
            <Bola key={'m' + k} p={[x, 0.0034, z]} r={0.004} c="#fff1bd" sc={[1, 0.25, 1]} seg={8} />
          ))}
          {/* ujung selimut bergelombang (berkibar) */}
          {Array.from({ length: 6 }, (_, k) => (
            <Bola key={'u' + k} p={[0.09, Math.sin(f / 1.8 + k) * 0.004, -KW / 2 + k * (KW / 5)]} r={0.0065} c={SELIMUT[3]}
              sc={[0.6, 0.6, 1.4]} seg={8} />
          ))}
          {/* label kain kecil */}
          <Kotak p={[0.07, 0.0035, KW / 2 - 0.005]} s={[0.012, 0.0006, 0.008]} c="#ffffff" />
        </group>
      </group>
    </group>
  );
};

/* ================= benda kecil ikut melayang ================= */
const SandalJepit = ({ c = '#3fa7d6' }) => (
  <group>
    <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.35]}>
      <capsuleGeometry args={[0.012, 0.036, 6, 14]} /><M c="#f4f4f4" r={0.8} />
    </mesh>
    <mesh position={[0, 0, 0.0035]} rotation={[0, 0, Math.PI / 2]} scale={[0.95, 0.95, 0.2]}>
      <capsuleGeometry args={[0.012, 0.036, 6, 14]} /><M c={c} r={0.7} />
    </mesh>
    <Torus p={[0.004, 0, 0.007]} R={0.011} t={0.0022} c={c} arc={Math.PI} rot={[0, 0, Math.PI / 2]} sc={[1, 1.1, 1]} seg={14} />
    <Bola p={[0.016, 0, 0.007]} r={0.0028} c={c} seg={8} />
  </group>
);

const JamWeker = ({ f }) => (
  <group rotation={[0, 0, Math.sin(f / 1.5) * 0.15]}>
    <Silinder r={0.02} h={0.012} c="#e0453a" rot={[Math.PI / 2, 0, 0]} rr={0.4} m={0.3} seg={24} />
    <Torus p={[0, 0, 0.006]} R={0.019} t={0.0025} c="#d9d9d9" m={0.8} rr={0.3} seg={24} />
    <Cakram p={[0, 0, 0.0065]} r={0.0165} c="#fffaf0" />
    {Array.from({ length: 12 }, (_, k) => {
      const a = (k / 12) * Math.PI * 2;
      return <Kotak key={k} p={[Math.cos(a) * 0.0135, Math.sin(a) * 0.0135, 0.0068]} s={[0.0012, 0.0012, 0.0004]} c="#333" />;
    })}
    <Kotak p={[0, 0.005, 0.0072]} s={[0.0015, 0.01, 0.0005]} c="#222" />
    <group rotation={[0, 0, -f / 3]}><Kotak p={[0.006, 0, 0.0076]} s={[0.012, 0.0012, 0.0005]} c="#222" /></group>
    {[-1, 1].map((s) => (
      <group key={s} position={[s * 0.014, 0.019, 0]} rotation={[0, 0, -s * 0.5 + Math.sin(f) * 0.12]}>
        <mesh><sphereGeometry args={[0.0085, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c="#d9d9d9" m={0.85} r={0.25} ds /></mesh>
      </group>
    ))}
    <Kotak p={[0, 0.026, 0]} s={[0.002, 0.008, 0.002]} c="#bbbbbb" m={0.8} />
    {[-1, 1].map((s) => <Silinder key={'k' + s} p={[s * 0.012, -0.022, 0]} r={0.002} h={0.008} c="#bbbbbb" m={0.8} rot={[0, 0, s * 0.4]} seg={8} />)}
    {/* garis getar kartun */}
    {[-1, 1].map((s) => (
      <Torus key={'g' + s} p={[s * 0.03, 0.01, 0]} R={0.012} t={0.0012} c="#ffe9a6" arc={Math.PI * 0.6}
        rot={[0, 0, s > 0 ? -0.9 : Math.PI - 0.9 + 0.6]} seg={10} />
    ))}
  </group>
);

const BintangEmpat = ({ s = 1, c, k }) => (
  <group scale={s}>
    <Kotak s={[0.022, 0.0035, 0.002]} c={c} e={c} ei={0.6 + k * 1.2} rr={0.4} />
    <Kotak s={[0.0035, 0.022, 0.002]} c={c} e={c} ei={0.6 + k * 1.2} rr={0.4} />
    <Bola r={0.0035} c="#ffffff" e="#ffffff" ei={0.8 + k} seg={8} />
  </group>
);

/* ================= satu muka gelembung (langit + adegan) ================= */
const Muka = ({ f, teks }) => {
  // gerak Raka & kasur
  const guling = Math.sin(f / 14) * 0.3;
  return (
    <group>
      {/* ----- gradasi langit (lapis elips konsentris, makin terang ke tengah) ----- */}
      {LANGIT.map((c, i) => {
        const k = 1 - i * 0.16;
        return (
          <mesh key={'lg' + i} position={[0, -0.02 * i * 0.3, ZF + 0.0006 + i * 0.0006]} scale={[PA * k, PB * k, 1]}>
            <circleGeometry args={[1, 64]} /><M c={c} r={0.95} e={c} ei={0.25} />
          </mesh>
        );
      })}
      {/* bimasakti samar */}
      {BIMASAKTI.map((b, i) => (
        <Cakram key={'bm' + i} p={[b.x, b.y, ZF + 0.0045]} r={b.r} c={b.c} op={b.op} e={b.c} ei={0.3} seg={16} />
      ))}
      {/* bintang titik */}
      {BINTANG_KECIL.map((b, i) => {
        const k = 0.5 + 0.5 * Math.sin(f / 5 + b.f);
        return <Cakram key={'bk' + i} p={[b.x, b.y, ZF + 0.005]} r={b.r * (0.7 + k * 0.5)} c={b.c} e={b.c} ei={0.4 + k} seg={10} />;
      })}
      {/* bintang besar 4 sudut berkelip */}
      {BINTANG_BESAR.map((b, i) => {
        const k = Math.max(0, Math.sin(f / 6 + b.f));
        return (
          <group key={'bb' + i} position={[b.x, b.y, ZF + 0.008]} rotation={[0, 0, f / 30 + b.f]}>
            <BintangEmpat s={b.s * (0.6 + k * 0.6)} c={b.c} k={k} />
          </group>
        );
      })}

      {/* ----- bulan sabit berkawah + cahaya ----- */}
      <group position={[-0.305, 0.045, ZF + 0.006]} rotation={[0, 0, 0.5 + Math.sin(f / 40) * 0.05]}>
        <Cakram p={[0, 0, -0.0005]} r={0.075} c="#3a4a8e" op={0.45} e="#4a5aa0" ei={0.4} />
        <mesh><extrudeGeometry args={[BENTUK_BULAN, OPS_BULAN]} /><M c="#ffe9a3" r={0.6} e="#ffd970" ei={0.55} /></mesh>
        {[[-0.034, -0.008, 0.006], [-0.028, -0.026, 0.004], [-0.04, 0.012, 0.0035], [-0.018, -0.038, 0.003]].map(([x, y, r], i) => (
          <Cakram key={i} p={[x, y, 0.0115]} r={r} c="#e8c86a" seg={14} />
        ))}
        {/* wajah bulan tidur kecil (lucu) */}
        <Torus p={[-0.03, 0.004, 0.0118]} R={0.004} t={0.0009} c="#b48a3a" arc={Math.PI} rot={[0, 0, Math.PI]} seg={10} />
      </group>

      {/* ----- planet bercincin ----- */}
      <group position={[0.315, 0.1, ZF + 0.03]} rotation={[0.3, 0, -0.35]}>
        <Bola r={0.026} c="#d98ac8" rr={0.6} e="#7a3a70" ei={0.3} seg={24} />
        {[-0.01, 0, 0.011].map((y, i) => (
          <Torus key={i} p={[0, y, 0]} R={Math.sqrt(0.026 ** 2 - y * y) + 0.0002} t={0.0018} c={['#c070b0', '#f0a8dc', '#b8609e'][i]}
            rot={[Math.PI / 2, 0, 0]} seg={28} />
        ))}
        <mesh rotation={[Math.PI / 2 - 0.25, 0, 0]} scale={[1, 1, 0.12]}>
          <torusGeometry args={[0.043, 0.006, 6, 40]} /><M c="#ffbf6a" r={0.5} e="#a86a20" ei={0.3} />
        </mesh>
        <mesh rotation={[Math.PI / 2 - 0.25, 0, 0]} scale={[1, 1, 0.12]}>
          <torusGeometry args={[0.053, 0.0025, 6, 40]} /><M c="#ffd99a" r={0.5} />
        </mesh>
        <Bola p={[Math.cos(f / 12) * 0.065, Math.sin(f / 12) * 0.02, Math.sin(f / 12) * 0.03]} r={0.0055} c="#cfd6ea" seg={10} />
      </group>

      {/* ----- bintang jatuh ----- */}
      {(() => {
        const p = (f % 80) / 80;
        if (p > 0.5) return null;
        const q = p / 0.5;
        const x = 0.38 - q * 0.16, y = -0.035 - q * 0.075;
        const fade = Math.sin(q * Math.PI);
        return (
          <group position={[x, y, ZF + 0.012]} rotation={[0, 0, Math.atan2(0.075, 0.16)]}>
            <Bola r={0.006 * (0.5 + fade)} c="#ffffff" e="#fff3c0" ei={1.5} seg={10} />
            <mesh position={[0.03, 0, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1, 0.3]}>
              <coneGeometry args={[0.005 * fade + 0.001, 0.06, 10]} /><M c="#fff3c0" e="#ffe08a" ei={1} op={0.75} />
            </mesh>
          </group>
        );
      })()}

      {/* ----- awan malam kecil melaju ke atas (kita yang jatuh) ----- */}
      {AWAN_MALAM_DATA.map((a, i) => {
        const span = 2 * VB + 0.12;
        const y = ((a.ph * span + f * 0.0032) % span) - VB - 0.06;
        const q = didalam(a.x, y);
        const s = klem((0.9 - q) / 0.25) * a.s;
        if (s < 0.05) return null;
        return (
          <group key={'am' + i} position={[a.x, y, ZF + 0.014]} scale={[s, s, s]}>
            {[[-0.03, 0, 0.022], [0, 0.008, 0.028], [0.032, 0.001, 0.02], [0.012, -0.008, 0.02], [-0.014, -0.009, 0.018]].map(([x, yy, r], k) => (
              <Bola key={k} p={[x, yy, 0]} r={r} c={AWAN_MALAM[(i + k) % 5]} sc={[1, 0.8, 0.35]} rr={0.95} e="#2a3270" ei={0.25} seg={14} />
            ))}
            <Bola p={[-0.005, 0.02, 0.006]} r={0.01} c="#6a74b8" sc={[1.4, 0.5, 0.3]} seg={10} />
          </group>
        );
      })}

      {/* ----- garis kecepatan vertikal (bergerak ke atas) ----- */}
      {GARIS_LAJU.map((g, i) => {
        const ym = VB * Math.sqrt(Math.max(0, 1 - (g.x / VA) ** 2)) - 0.01;
        const cyc = 2 * ym + g.len;
        const t = (g.ph * cyc + f * g.v) % cyc;
        const atas = klem(-ym + t, -ym, ym), bawah = klem(-ym + t - g.len, -ym, ym);
        const h = atas - bawah;
        if (h < 0.004) return null;
        return (
          <group key={'gl' + i} position={[g.x, (atas + bawah) / 2, ZF + g.z]}>
            <Kotak s={[g.t, h, 0.002]} c={g.c} e={g.c} ei={0.5} rr={0.5} />
            {/* ujung membulat bawah */}
            <Bola p={[0, -h / 2, 0]} r={g.t * 0.55} c={g.c} e={g.c} ei={0.5} seg={8} />
          </group>
        );
      })}

      {/* ----- adegan utama: Raka & kasur jatuh ----- */}
      <group position={[0.01, Math.sin(f / 10) * 0.006, 0]}>
        {/* kasur */}
        <group position={[-0.005, -0.172 + Math.sin(f / 7) * 0.004, ZF + 0.05]} scale={[1, 1, 0.6]}
          rotation={[0.55 + Math.sin(f / 13) * 0.06, 0.22 + Math.sin(f / 17) * 0.06, Math.sin(f / 16) * 0.14 - 0.04]}>
          <group position={[0, -0.05, 0]}>
            <KasurMini f={f} />
          </group>
        </group>
        {/* Raka terangkat dari kasur, berguling pelan */}
        <group position={[0.015, 0.035 + Math.sin(f / 6) * 0.006, ZF + 0.055]} scale={[1, 1, 0.6]} rotation={[0.1, Math.sin(f / 20) * 0.25, guling]}>
          <group scale={0.062}>
            <RakaMini f={f} />
          </group>
        </group>
        {/* tetes keringat kaget lucu */}
        <group position={[-0.06, 0.07 + Math.sin(f / 4) * 0.004, ZF + 0.08]} rotation={[0, 0, 0.4]}>
          <Bola r={0.007} c="#bfe6ff" sc={[1, 1.3, 0.6]} e="#9fd4ff" ei={0.3} rr={0.2} seg={12} />
          <Kerucut p={[0, 0.009, 0]} r={0.0048} h={0.008} c="#bfe6ff" sc={[1, 1, 0.6]} rr={0.2} />
        </group>
      </group>

      {/* ----- benda kecil ikut melayang ----- */}
      <group position={[-0.25, -0.065 + Math.sin(f / 9) * 0.008, ZF + 0.06]} rotation={[0.4, f / 22, f / 30]}>
        <Bola r={0.024} c="#eef2fb" sc={[1.4, 0.55, 1]} rr={0.95} seg={16} />
        <Torus R={0.024} t={0.0018} c="#cfd8ea" rot={[Math.PI / 2, 0, 0]} sc={[1.4, 1, 1]} seg={22} />
        {[-1, 1].map((s) => [-1, 1].map((t) => <Bola key={s + '' + t} p={[s * 0.031, 0, t * 0.02]} r={0.005} c="#eef2fb" seg={8} />))}
      </group>
      <group position={[0.27, -0.045 + Math.sin(f / 8 + 1) * 0.007, ZF + 0.05]} rotation={[0.3, 0.2, f / 14]}>
        <SandalJepit c="#3fa7d6" />
      </group>
      <group position={[-0.2, 0.115 + Math.sin(f / 7 + 2) * 0.006, ZF + 0.045]} rotation={[-0.3, 0.4, -f / 18 + 1]}>
        <SandalJepit c="#3fa7d6" />
      </group>
      <group position={[0.19, 0.085 + Math.sin(f / 9 + 3) * 0.006, ZF + 0.05]} rotation={[0.1, -0.3, 0.2]}>
        <JamWeker f={f} />
      </group>

      {/* ----- garis kecepatan depan (tipis, transparan) ----- */}
      {GARIS_DEPAN.map((g, i) => {
        const ym = VB * Math.sqrt(Math.max(0, 1 - (g.x / VA) ** 2)) - 0.02;
        const cyc = 2 * ym + g.len;
        const t = (g.ph * cyc + f * g.v) % cyc;
        const atas = klem(-ym + t, -ym, ym), bawah = klem(-ym + t - g.len, -ym, ym);
        const h = atas - bawah;
        if (h < 0.004) return null;
        return <Kotak key={'gd' + i} p={[g.x, (atas + bawah) / 2, ZF + 0.1]} s={[g.t, h, 0.0015]} c="#ffffff" e="#ffffff" ei={0.4} op={0.7} />;
      })}

      {/* ----- teks komik ----- */}
      <group position={[0, 0.172, ZF + 0.075]} rotation={[0, 0, Math.sin(f / 18) * 0.03]}>
        <TeksKomik teks={teks} frame={f} />
      </group>
    </group>
  );
};

/* ================= gumpalan awan (dipakai juga untuk gelembung ekor) ================= */
const GumpalKecil = ({ r, f, i }) => {
  const napas = 1 + Math.sin(f / 10 + i * 1.7) * 0.03;
  return (
    <group scale={napas}>
      <Bola r={r} c={AWAN[i % 5]} sc={[1, 0.92, 0.8]} rr={0.95} seg={28} />
      <Bola p={[r * 0.55, r * 0.2, 0]} r={r * 0.6} c={AWAN[(i + 1) % 5]} sc={[1, 0.95, 0.8]} rr={0.95} seg={20} />
      <Bola p={[-r * 0.5, r * 0.25, 0]} r={r * 0.55} c={AWAN[(i + 2) % 5]} sc={[1, 0.95, 0.8]} rr={0.95} seg={20} />
      <Bola p={[0, -r * 0.4, 0]} r={r * 0.7} c={AWAN_BAYANG[i % 4]} sc={[1.1, 0.7, 0.75]} rr={0.95} seg={20} />
      {/* kilau di kedua muka */}
      {[-1, 1].map((s) => (
        <Bola key={s} p={[-r * 0.3, r * 0.4, s * r * 0.62]} r={r * 0.18} c="#ffffff" sc={[1.3, 0.8, 0.4]} e="#ffffff" ei={0.35} seg={10} />
      ))}
    </group>
  );
};

/* ================= komponen utama ================= */
export default function GelembungPikiran(props) {
  const f = props.frame || 0;
  const teks = props.teks != null ? props.teks : (props.text != null ? props.text : 'WAAA!');
  const warnaAwan = props.warna;
  const malam = !!props.malam;
  const ayun = Math.sin(f / 20) * 0.012;
  const miring = Math.sin(f / 26) * 0.025;

  return (
    <group rotation={[0, Math.PI / 2, 0]}>
      {/* ===== badan awan + jendela adegan ===== */}
      <group position={[0, CY + ayun, 0]} rotation={[0, 0, miring]}>
        {/* panel langit berbevel (tembus dua muka) */}
        <mesh position={[0, 0, -PT / 2]}>
          <extrudeGeometry args={[BENTUK_PANEL, OPS_PANEL]} />
          <M c={LANGIT[0]} r={0.95} e={LANGIT[0]} ei={0.2} />
        </mesh>

        {/* adegan di muka depan & belakang (diputar, jadi teks terbaca dari dua sisi) */}
        <Muka f={f} teks={teks} />
        <group rotation={[0, Math.PI, 0]}>
          <Muka f={f + 17} teks={teks} />
        </group>

        {/* gumpalan bibir (melunakkan tepi jendela), depan & belakang */}
        {PUFF_BIBIR.map((p, i) => [-1, 1].map((s) => (
          <Bola key={'bb' + i + s} p={[p.x, p.y, s * 0.04]} r={p.r * (1 + Math.sin(f / 9 + i) * 0.04)}
            c={warnaAwan && i % 4 === 0 ? warnaAwan : p.c} sc={[1, 1, 0.8]} rr={0.95} seg={16} />
        )))}

        {/* gumpalan utama (siluet awan) */}
        {PUFF_UTAMA.map((p, i) => {
          const napas = 1 + Math.sin(f / 12 + i * 0.9) * 0.025;
          return (
            <Bola key={'pu' + i} p={[p.x, p.y, 0]} r={p.r * napas} c={p.c} sc={[1, 0.96, p.zs]} rr={0.95} seg={32} />
          );
        })}

        {/* gumpalan luar (tepi bergelombang) */}
        {PUFF_LUAR.map((p, i) => {
          const napas = 1 + Math.sin(f / 11 + i * 1.3) * 0.035;
          return <Bola key={'pl' + i} p={[p.x, p.y, 0]} r={p.r * napas} c={p.c} sc={[1, 0.95, p.zs]} rr={0.95} seg={24} />;
        })}

        {/* benjolan kapas di permukaan, kedua muka */}
        {BENJOL.map((b, i) => [-1, 1].map((s) => (
          <Bola key={'bj' + i + s} p={[b.x, b.y, s * b.z]} r={b.r} c={b.c} sc={[1, 0.9, 0.55]} rr={0.95} seg={14} />
        )))}

        {/* kilau di gumpalan atas-kiri, kedua muka */}
        {PUFF_UTAMA.filter((p) => p.t > 1.1 && p.t < 3.6).map((p, i) => [-1, 1].map((s) => (
          <group key={'kl' + i + s}>
            <Bola p={[p.x - p.r * 0.3, p.y + p.r * 0.42, s * p.r * p.zs * 0.82]} r={p.r * 0.2} c="#ffffff" sc={[1.4, 0.7, 0.35]}
              rot={[0, 0, 0.4]} e="#ffffff" ei={1.1} seg={12} />
            <Bola p={[p.x - p.r * 0.05, p.y + p.r * 0.55, s * p.r * p.zs * 0.7]} r={p.r * 0.08} c="#ffffff" sc={[1, 1, 0.4]}
              e="#ffffff" ei={1.1} seg={8} />
          </group>
        )))}

        {/* garis lis tipis keabuan di batas jendela (memberi kedalaman) */}
        {[-1, 1].map((s) => (
          <mesh key={'lis' + s} position={[0, 0, s * (ZF + 0.002)]} scale={[0.43, 0.28, 1]}>
            <torusGeometry args={[1, 0.012, 8, 96]} />
            <M c="#c7cfe3" r={0.9} />
          </mesh>
        ))}

        {/* cahaya lembut dari jendela malam */}
        {malam ? <pointLight position={[0, 0, 0.35]} intensity={0.5} distance={1.6} color="#9fb6ff" /> : null}
      </group>

      {/* ===== gelembung ekor menuju kepala tokoh ===== */}
      {[
        { x: -0.25, y: 0.305, r: 0.056 },
        { x: -0.335, y: 0.165, r: 0.04 },
        { x: -0.385, y: 0.052, r: 0.028 },
      ].map((b, i) => (
        <group key={'ek' + i} position={[b.x, b.y + Math.sin(f / 9 + i * 1.4) * 0.006 * (i === 2 ? 0.4 : 1), 0]}>
          <GumpalKecil r={b.r} f={f} i={i} />
        </group>
      ))}

      {/* ===== kilau bintang kecil di sekeliling awan ===== */}
      {[
        [0.62, CY + 0.28, 0.02], [-0.63, CY + 0.2, -0.02], [0.58, CY - 0.36, 0.03],
        [-0.1, CY + 0.47, 0.0], [0.3, CY + 0.46, -0.03], [-0.6, CY - 0.3, 0.02],
      ].map(([x, y, z], i) => {
        const k = Math.max(0, Math.sin(f / 7 + i * 1.9));
        return (
          <group key={'kb' + i} position={[x, y + Math.sin(f / 15 + i) * 0.01, z]} rotation={[0, 0, f / 25 + i]}>
            <BintangEmpat s={0.8 + k * 1.2} c={i % 2 ? '#ffe9a6' : '#fff7d6'} k={k} />
          </group>
        );
      })}
    </group>
  );
}
