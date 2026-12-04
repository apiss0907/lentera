import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Peta dinding gaya atlas tua (lembar 2 x 1,4 m) berbingkai kayu di atas kuda-kuda (easel) kayu.
 *
 * Acuan benda nyata:
 *  - peta dinding sekolah/ekspedisi: kertas tebal menua dilem di papan, bingkai kayu bermiter bersudut kuningan,
 *    bekas lipatan, bercak foxing, selotip tambalan, paku payung
 *  - kartografi atlas: proyeksi stereografik kutub (meridian tengah 15° BT) sehingga garis lintang melengkung,
 *    bingkai derajat belang, bayangan perairan di sepanjang pantai, sisipan (inset) Svalbard diperbesar,
 *    kartus judul, mawar angin, skala batang, legenda
 *  - kuda-kuda studio: dua kaki depan + satu kaki belakang, palang, rak bibir, engsel, baut kupu-kupu, lampu lukisan kuningan
 *
 * Arah: muka peta menghadap +X (dibangun menghadap +Z lalu diputar). Pakai hadap "depan" agar menghadap kamera.
 * Gerak (dari frame): rute Tromsø–Longyearbyen mengalir + pesawat kecil, cincin sorot berdenyut, es berkelip,
 * kapal & paus bergoyang, jarum kompas bergetar, label gantung berayun, nyala lampu & lentera berkedip.
 */
export const meta = {
  nama: 'peta_atlas_svalbard',
  jenis: 'properti',
  keterangan: 'peta dinding atlas kertas tua di kuda-kuda kayu: Skandinavia, Laut Norwegia, Svalbard putih-biru es + sisipan, Tromsø, garis 78° LU berlabel kuning (hadap depan)',
  ukuran: 2.3,
};

/* ================= util ================= */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const D2R = Math.PI / 180;
const TIPIS = { garisTipis: 0 };
const TEMBUS = { garisTipis: 0, tetapMaterial: true };
const deret = (n) => Array.from({ length: n }, (_, i) => i);

/* ================= warna ================= */
const LAUT = '#A9D3EE';
const LAUT_NADA = ['#9dcae9', '#8cbfe2', '#b8dcf2', '#7aaed3'];
const KERTAS = ['#efe0ba', '#e6d3a6', '#f5e9c9', '#d6bd89', '#c4a56f'];
const TINTA = '#3a2a1c';
const TINTA_LAUT = '#2c5878';
const KUNING = '#ffd23f';
const KUNING_TUA = '#d99a12';
const MERAH = '#b23a2a';
const ES = ['#ffffff', '#eaf6fd', '#d4ebf8', '#bfdff2', '#9cc9e6'];
const KAYU = ['#8a5630', '#6e4224', '#9d6a3e', '#59331b', '#7d4d2a', '#b07d4c'];
const KUNINGAN = ['#e3bc5c', '#f5d783', '#c19a40', '#9c7a2e'];
const BESI = ['#4a4a50', '#66666e', '#33333a'];

/* ================= material & primitif ================= */
const M = ({ c, r = 0.75, m = 0, e, ei = 1, op, ds }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null} side={ds ? THREE.DoubleSide : THREE.FrontSide} />
);
const Emas = ({ c = KUNINGAN[0], r = 0.32 }) => <M c={c} r={r} m={0.5} e="#3a2a06" ei={0.35} />;

const Kotak = ({ p, s, c, r, m, rot, ud, e, ei, op }) => (
  <mesh position={p} rotation={rot} userData={ud || (op != null ? TEMBUS : undefined)}>
    <boxGeometry args={s} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} />
  </mesh>
);
const Sil = ({ p, rt, rb, h, c, r, m, rot, seg = 24, e, ei, op, ud, buka }) => (
  <mesh position={p} rotation={rot} userData={ud || (op != null ? TEMBUS : undefined)}>
    <cylinderGeometry args={[rt, rb ?? rt, h, seg, 1, !!buka]} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} ds={buka} />
  </mesh>
);
const Bola = ({ p, rad, c, r, m, sk, e, ei, op }) => (
  <mesh position={p} scale={sk} userData={op != null ? TEMBUS : undefined}>
    <sphereGeometry args={[rad, 24, 18]} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} />
  </mesh>
);
const Torus = ({ p, R, t, c, r, m, rot, arc = Math.PI * 2, e, ei }) => (
  <mesh position={p} rotation={rot}>
    <torusGeometry args={[R, t, 10, 40, arc]} /><M c={c} r={r} m={m} e={e} ei={ei} />
  </mesh>
);
/* batang dari titik a ke b: silinder (r) atau balok (l x t) */
const Batang = ({ a, b, r, r2, l, t, c, rough = 0.6, metal = 0, seg = 14 }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = new THREE.Vector3().subVectors(vb, va);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const pjg = d.length();
  return (
    <mesh position={va.add(vb).multiplyScalar(0.5).toArray()} quaternion={q}>
      {r != null ? <cylinderGeometry args={[r2 ?? r, r, pjg, seg]} /> : <boxGeometry args={[l, pjg, t]} />}
      <M c={c} r={rough} m={metal} />
    </mesh>
  );
};
const Tali = ({ titik, r, c, seg = 40 }) => {
  const g = useMemo(() => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(titik.map((p) => new THREE.Vector3(...p))), seg, r, 8, false), [JSON.stringify(titik), r, seg]);
  return <mesh geometry={g}><M c={c} r={0.8} /></mesh>;
};

/* ================= geometri datar (bidang XY, menghadap +Z) ================= */
const geoDari = (pos) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const nor = [];
  for (let i = 0; i < pos.length / 3; i++) nor.push(0, 0, 1);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.computeBoundingSphere();
  return g;
};
const tri = (pos, a, b, c) => {
  const s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  (s >= 0 ? [a, b, c] : [a, c, b]).forEach((p) => pos.push(p[0], p[1], 0));
};
const quad = (pos, a, b, c, d) => { tri(pos, a, b, c); tri(pos, a, c, d); };
const segmen = (pos, a, b, w, ext = 0.5) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  if (L < 1e-6) return;
  const ux = dx / L, uy = dy / L, nx = -uy * w / 2, ny = ux * w / 2, e = w * ext;
  const a2 = [a[0] - ux * e, a[1] - uy * e], b2 = [b[0] + ux * e, b[1] + uy * e];
  quad(pos, [a2[0] + nx, a2[1] + ny], [a2[0] - nx, a2[1] - ny], [b2[0] - nx, b2[1] - ny], [b2[0] + nx, b2[1] + ny]);
};
const cakram = (pos, x, y, rx, ry = rx, n = 14, benih = null) => {
  const t = deret(n).map((i) => {
    const a = (i / n) * Math.PI * 2, k = benih == null ? 1 : 0.65 + acak(benih * 17 + i) * 0.6;
    return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k];
  });
  t.forEach((p, i) => tri(pos, [x, y], p, t[(i + 1) % n]));
};
const cincin = (pos, x, y, r, w, n = 48, a0 = 0, a1 = Math.PI * 2) => {
  deret(n).forEach((i) => {
    const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n;
    segmen(pos, [x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(b) * r, y + Math.sin(b) * r], w, 0.1);
  });
};
const poliIsi = (pos, titik) => {
  const v = titik.map((p) => new THREE.Vector2(p[0], p[1]));
  THREE.ShapeUtils.triangulateShape(v, []).forEach(([i, j, k]) => tri(pos, titik[i], titik[j], titik[k]));
};
/* polyline bergaris putus; fase menggeser pola (untuk animasi aliran) */
const garisPutus = (pos, titik, w, isi = 0, kosong = 0, fase = 0) => {
  if (!isi) { for (let i = 0; i < titik.length - 1; i++) segmen(pos, titik[i], titik[i + 1], w); return; }
  const per = isi + kosong;
  let s = ((fase % per) + per) % per;
  for (let i = 0; i < titik.length - 1; i++) {
    const a = titik[i], b = titik[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-6) continue;
    let t = 0;
    while (t < L - 1e-6) {
      const sisa = s < isi ? isi - s : per - s;
      const ambil = Math.min(sisa, L - t);
      if (s < isi) {
        const f0 = t / L, f1 = (t + ambil) / L;
        segmen(pos, [a[0] + (b[0] - a[0]) * f0, a[1] + (b[1] - a[1]) * f0], [a[0] + (b[0] - a[0]) * f1, a[1] + (b[1] - a[1]) * f1], w, 0.05);
      }
      t += ambil; s += ambil;
      if (s >= per - 1e-6) s = 0;
    }
  }
};

/* mesh datar dari fungsi pengisi */
const Datar = ({ isi, z, c, r = 0.85, op, e, ei, deps = [] }) => {
  const g = useMemo(() => { const pos = []; isi(pos); return geoDari(pos); }, deps);
  return <mesh geometry={g} position={[0, 0, z]} userData={op != null ? TEMBUS : TIPIS}><M c={c} r={r} op={op} e={e} ei={ei} /></mesh>;
};

/* ================= huruf garis (kotak 4 x 6) ================= */
const O_ = '1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0';
const HURUF = {
  A: ['0,0 2,6 4,0', '0.8,2 3.2,2'], B: ['0,0 0,6 3,6 4,5 4,4 3,3 0,3', '3,3 4,2 4,1 3,0 0,0'],
  C: ['4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1'], D: ['0,0 0,6 2.5,6 4,4.5 4,1.5 2.5,0 0,0'], E: ['4,6 0,6 0,0 4,0', '0,3 3,3'],
  F: ['4,6 0,6 0,0', '0,3 3,3'], G: ['4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1 4,3 2.2,3'], H: ['0,0 0,6', '4,0 4,6', '0,3 4,3'],
  I: ['2,0 2,6', '1,0 3,0', '1,6 3,6'], J: ['1.5,6 4,6', '3,6 3,1 2,0 1,0 0,1'], K: ['0,0 0,6', '4,6 0,2', '1.5,3.4 4,0'],
  L: ['0,6 0,0 4,0'], M: ['0,0 0,6 2,3 4,6 4,0'], N: ['0,0 0,6 4,0 4,6'], O: [O_], P: ['0,0 0,6 3,6 4,5 4,4 3,3 0,3'],
  Q: [O_, '2.5,1.5 4.2,-0.2'], R: ['0,0 0,6 3,6 4,5 4,4 3,3 0,3', '2,3 4,0'],
  S: ['4,5 3,6 1,6 0,5 0,4 1,3 3,3 4,2 4,1 3,0 1,0 0,1'], T: ['0,6 4,6', '2,6 2,0'], U: ['0,6 0,1 1,0 3,0 4,1 4,6'],
  V: ['0,6 2,0 4,6'], W: ['0,6 1,0 2,4 3,0 4,6'], X: ['0,0 4,6', '0,6 4,0'], Y: ['0,6 2,3 4,6', '2,3 2,0'], Z: ['0,6 4,6 0,0 4,0'],
  'Ø': [O_, '-0.2,-0.3 4.2,6.3'], 'Å': ['0,0 2,5.2 4,0', '0.8,1.8 3.2,1.8', '1.5,6 2,5.7 2.5,6 2.5,6.7 2,7 1.5,6.7 1.5,6'],
  0: [O_, '1.2,1.5 2.8,4.5'], 1: ['0.8,4.5 2,6 2,0', '0.8,0 3.2,0'], 2: ['0,5 1,6 3,6 4,5 4,4 0,0 4,0'],
  3: ['0,5 1,6 3,6 4,5 4,4 3,3 1.5,3', '3,3 4,2 4,1 3,0 1,0 0,1'], 4: ['3,0 3,6 0,2 4,2'], 5: ['4,6 0,6 0,3.5 3,3.5 4,2.5 4,1 3,0 1,0 0,1'],
  6: ['3.5,6 1,5 0,3 0,1 1,0 3,0 4,1 4,2 3,3 0,3'], 7: ['0,6 4,6 1.5,0'],
  8: ['1,3 0,4 0,5 1,6 3,6 4,5 4,4 3,3 1,3 0,2 0,1 1,0 3,0 4,1 4,2 3,3'], 9: ['0.5,0 3,1 4,3 4,5 3,6 1,6 0,5 0,4 1,3 4,3'],
  '.': ['1.8,0 2.2,0'], ',': ['2.2,0.3 1.6,-0.9'], ':': ['1.8,1.5 2.2,1.5', '1.8,4.2 2.2,4.2'], '-': ['0.8,3 3.2,3'],
  '°': ['1,4.4 2,4 3,4.4 3,5.6 2,6 1,5.6 1,4.4'], '·': ['1.8,3 2.2,3'], '/': ['0,0 4,6'],
};
const SERIF = { A: [[0, 0], [4, 0]], H: [[0, 0], [4, 0], [0, 6], [4, 6]], K: [[0, 0], [0, 6], [4, 0], [4, 6]], M: [[0, 0], [4, 0]],
  N: [[0, 0], [4, 6]], P: [[0, 0]], R: [[0, 0], [4, 0]], T: [[2, 0]], V: [[0, 6], [4, 6]], W: [[0, 6], [4, 6]], X: [[0, 0], [4, 6], [0, 6], [4, 0]],
  Y: [[2, 0], [0, 6], [4, 6]], F: [[0, 0]], U: [[0, 6], [4, 6]] };
const lebarTeks = (t, h, spasi = 0.3) => {
  const n = String(t).length, u = h / 6;
  return n * 4 * u + (n - 1) * spasi * h;
};
/* tulis teks ke pos; (x,y) = pusat; rot radian */
const tulis = (pos, t, x, y, h, { w = h * 0.13, spasi = 0.3, rot = 0, serif = false } = {}) => {
  const u = h / 6, total = lebarTeks(t, h, spasi), co = Math.cos(rot), si = Math.sin(rot);
  const ke = (px, py) => [x + px * co - py * si, y + px * si + py * co];
  String(t).toUpperCase().split('').forEach((ch, i) => {
    const x0 = -total / 2 + i * (4 * u + spasi * h);
    (HURUF[ch] || []).forEach((str) => {
      const ttk = str.split(' ').map((s) => s.split(',').map(Number)).map(([a, b]) => ke(x0 + a * u, -h / 2 + b * u));
      for (let k = 0; k < ttk.length - 1; k++) segmen(pos, ttk[k], ttk[k + 1], w, 0.4);
    });
    if (serif) (SERIF[ch] || []).forEach(([a, b]) => segmen(pos, ke(x0 + (a - 0.8) * u, -h / 2 + b * u), ke(x0 + (a + 0.8) * u, -h / 2 + b * u), w * 0.65, 0));
  });
};
/* teks melengkung: huruf disusun di busur kuadrat (lengkung = naik di tengah) */
const tulisLengkung = (pos, t, x, y, h, { lengkung = 0.03, rot = 0, spasi = 0.8, w } = {}) => {
  const u = h / 6, total = lebarTeks(t, h, spasi), co = Math.cos(rot), si = Math.sin(rot);
  String(t).split('').forEach((ch, i) => {
    const lx = -total / 2 + i * (4 * u + spasi * h) + 2 * u;
    const f = lx / (total / 2 || 1);
    const ly = lengkung * (1 - f * f);
    const miring = Math.atan((-2 * lengkung * f) / (total / 2 || 1));
    tulis(pos, ch, x + lx * co - ly * si, y + lx * si + ly * co, h, { rot: rot + miring, w: w ?? h * 0.11 });
  });
};
const Teks = ({ t, p = [0, 0, 0], h, c = TINTA, w, spasi, rot, serif, e, ei }) => (
  <group position={[p[0], p[1], 0]}>
    <Datar z={p[2]} c={c} e={e} ei={ei} deps={[t, h, w, spasi, rot, serif]}
      isi={(pos) => tulis(pos, t, 0, 0, h, { w, spasi, rot, serif })} />
  </group>
);

/* ================= proyeksi peta ================= */
const LEBAR = 2.03;
const TINGGI = 1.44;
const NW = 1.9;      // garis tepi peta
const NH = 1.3;
const S = 2.72;
const RHO_ATAS = 2 * Math.tan(((90 - 82.3) / 2) * D2R);
const proy = (lon, lat) => {
  const rho = 2 * Math.tan(((90 - lat) / 2) * D2R), d = (lon - 15) * D2R;
  return [rho * Math.sin(d) * S, NH / 2 - (rho * Math.cos(d) - RHO_ATAS) * S];
};
/* padatkan sisi panjang supaya mengikuti lengkung proyeksi */
const padat = (ll, tutup = true) => {
  const out = [];
  const n = tutup ? ll.length : ll.length - 1;
  for (let i = 0; i < n; i++) {
    const a = ll[i], b = ll[(i + 1) % ll.length];
    const k = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]) / 3, Math.abs(b[1] - a[1]) / 1.5)));
    for (let j = 0; j < k; j++) out.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
  }
  if (!tutup) out.push(ll[ll.length - 1]);
  return out;
};
/* potong poligon pada persegi (Sutherland-Hodgman) */
const potong = (poli, [x0, x1, y0, y1]) => {
  const sisi = [
    [(p) => p[0] >= x0, (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])]],
    [(p) => p[0] <= x1, (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= y0, (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0]],
    [(p) => p[1] <= y1, (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1]],
  ];
  let out = poli;
  sisi.forEach(([dalam, iris]) => {
    const masuk = out; out = [];
    for (let i = 0; i < masuk.length; i++) {
      const a = masuk[i], b = masuk[(i + 1) % masuk.length];
      if (dalam(a)) { out.push(a); if (!dalam(b)) out.push(iris(a, b)); } else if (dalam(b)) out.push(iris(a, b));
    }
  });
  return out;
};
/* garis terbuka dipotong: hanya segmen yang kedua ujungnya di dalam */
const potongGaris = (titik, [x0, x1, y0, y1]) => {
  const hasil = [];
  let kini = [];
  titik.forEach((p) => {
    if (p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1) kini.push(p);
    else { if (kini.length > 1) hasil.push(kini); kini = []; }
  });
  if (kini.length > 1) hasil.push(kini);
  return hasil;
};
const KOTAK_PETA = [-NW / 2, NW / 2, -NH / 2, NH / 2];

/* ================= data geografi (bujur, lintang) ================= */
const BTS_NS = [[11.3, 59.1], [11.8, 59.8], [12.5, 60.1], [12.9, 60.4], [12.2, 61.0], [12.1, 61.7], [12.2, 63.0], [12.0, 63.6], [13.9, 64.1],
  [14.2, 64.5], [13.9, 65.0], [14.5, 66.1], [15.5, 66.3], [16.4, 67.1], [17.9, 68.0], [18.2, 68.5], [19.9, 68.4], [20.55, 69.06]];
const BTS_NF = [[20.55, 69.06], [21.6, 69.3], [23.0, 68.7], [24.9, 68.6], [25.8, 69.4], [26.4, 69.9], [27.9, 70.05], [29.3, 69.5], [28.93, 69.05]];
const BTS_NR = [[28.93, 69.05], [30.1, 69.65], [30.9, 69.8]];
const BTS_SF = [[20.55, 69.06], [22.0, 68.45], [23.6, 67.9], [23.7, 67.2], [24.0, 66.5], [24.15, 65.8]];
const BTS_FR = [[27.5, 60.5], [29.0, 61.3], [31.5, 62.9], [30.0, 63.7], [30.1, 64.8], [29.6, 66.0], [29.9, 66.9], [28.7, 68.2], [28.93, 69.05]];

const PANTAI_NORWEGIA = [[10.7, 59.9], [10.4, 59.3], [10.0, 59.0], [9.3, 58.8], [8.5, 58.25], [7.5, 58.0], [6.6, 58.1], [5.6, 58.6],
  [5.7, 59.0], [6.4, 59.1], [5.5, 59.3], [5.3, 59.7], [6.6, 60.35], [5.2, 60.15], [5.0, 60.8], [6.8, 61.15], [5.0, 61.15], [4.95, 61.9],
  [6.2, 62.4], [7.4, 62.55], [8.0, 63.1], [9.0, 63.4], [10.4, 63.45], [11.3, 63.85], [10.2, 63.75], [9.8, 63.8], [10.5, 64.3], [11.2, 64.85],
  [12.2, 65.2], [12.6, 65.9], [13.2, 66.2], [12.9, 66.7], [14.3, 67.25], [15.6, 67.35], [14.8, 67.65], [16.0, 67.95], [17.3, 68.4],
  [16.0, 68.4], [16.4, 68.75], [17.5, 68.9], [18.0, 69.4], [18.95, 69.65], [19.6, 69.4], [19.9, 69.8], [20.9, 69.9], [21.9, 70.2],
  [23.0, 69.97], [22.7, 70.35], [23.7, 70.65], [24.7, 71.0], [25.8, 71.15], [25.6, 70.7], [25.0, 70.1], [26.6, 70.45], [27.2, 71.1],
  [28.3, 70.9], [28.1, 70.45], [29.0, 70.85], [31.1, 70.35], [29.8, 70.15], [28.8, 70.2], [29.4, 69.98], [30.2, 69.9]];
const NORWEGIA = [BTS_NS[0], ...PANTAI_NORWEGIA, [30.9, 69.8], ...BTS_NR.slice(0, -1).reverse(), ...BTS_NF.slice(0, -1).reverse(),
  ...BTS_NS.slice(1, -1).reverse()];
const PANTAI_SWEDIA = [[22.2, 65.8], [21.5, 65.0], [21.0, 64.4], [19.5, 63.5], [18.3, 62.8], [17.4, 62.3], [17.2, 61.4], [17.3, 60.7],
  [18.8, 60.2], [18.9, 59.4], [17.8, 59.0], [16.9, 58.6], [16.7, 57.7], [16.4, 56.7], [15.8, 56.15], [14.4, 56.0], [14.3, 55.4],
  [12.9, 55.4], [12.7, 56.1], [12.9, 56.6], [11.9, 57.7], [11.2, 58.4]];
const SWEDIA = [...BTS_SF, ...PANTAI_SWEDIA, ...BTS_NS.slice(0, -1)];
const PANTAI_FINLANDIA = [[25.4, 65.1], [24.4, 64.7], [23.0, 63.8], [21.5, 63.1], [21.3, 61.8], [21.4, 60.6], [23.0, 59.85], [25.0, 60.15]];
const FINLANDIA = [...BTS_SF, ...PANTAI_FINLANDIA, ...BTS_FR, ...BTS_NF.slice(1, -1).reverse()];
const PANTAI_RUSIA = [[32.0, 69.7], [33.5, 69.3], [35.5, 69.2], [38.0, 68.4], [40.5, 67.7], [41.2, 66.8], [40.0, 66.2], [38.0, 66.05],
  [35.5, 66.4], [33.0, 67.1], [32.0, 67.1], [34.6, 65.8], [34.8, 64.4], [37.0, 63.9], [38.2, 64.5], [36.8, 65.2], [40.5, 64.6],
  [39.6, 65.8], [42.0, 66.3], [44.2, 66.2], [43.4, 67.3], [44.2, 68.5], [46.5, 68.0], [46.0, 67.0], [48.0, 67.6], [53.0, 68.3],
  [55.0, 68.5], [60.0, 68.9], [61.5, 69.7], [66.0, 69.0], [68.5, 68.4], [66.8, 71.0], [70.0, 73.0], [73.0, 71.8], [73.5, 68.5],
  [75.0, 72.8], [80.0, 72.3], [81.0, 73.6], [87.0, 75.1], [95.0, 76.0], [100.0, 76.4], [104.0, 77.7], [112.0, 76.3]];
const RUSIA = [...BTS_NR.slice(1), ...PANTAI_RUSIA, [112, 50], [60, 46], [38, 50], [28, 56], [28, 59.5], [30.2, 59.95], [28.6, 60.65],
  ...BTS_FR];
const EROPA = [[28, 59.5], [26, 59.6], [23.5, 59.2], [23.4, 58.5], [24.4, 58.3], [24.0, 57.1], [22.6, 57.75], [21.0, 56.8], [21.0, 55.3],
  [19.8, 54.45], [18.5, 54.8], [16.0, 54.3], [14.2, 53.9], [12.5, 54.4], [10.9, 54.0], [10.0, 54.8], [8.6, 54.9], [8.8, 54.0], [7.0, 53.6],
  [4.8, 53.0], [3.5, 51.5], [1.5, 50.8], [-1.5, 49.6], [-4.5, 48.5], [0, 45], [12, 44], [38, 45], [38, 50], [28, 56]];
const DENMARK = [
  [[8.6, 54.9], [8.1, 55.5], [8.1, 56.6], [8.6, 57.1], [10.6, 57.75], [10.3, 56.6], [10.95, 56.4], [10.0, 55.8], [9.7, 55.2], [10.0, 54.8]],
  [[11.0, 55.7], [12.3, 56.1], [12.65, 55.65], [12.0, 54.9], [11.2, 55.2]], [[9.8, 55.5], [10.8, 55.4], [10.6, 55.0], [10.0, 55.1]],
];
const BRITANIA = [
  [[-5.7, 50], [1.4, 51.2], [1.7, 52.7], [0.2, 53.0], [0.1, 53.6], [-1.4, 55.0], [-2.0, 55.9], [-3.3, 56.0], [-2.5, 56.4], [-1.8, 57.5],
    [-4.1, 57.55], [-3.1, 58.6], [-5.0, 58.6], [-5.8, 57.8], [-6.2, 56.7], [-5.0, 55.0], [-3.0, 54.0], [-4.6, 53.3], [-5.3, 51.8]],
  [[-10, 52], [-6.1, 52.2], [-6.0, 54.2], [-6.5, 55.2], [-8.3, 55.2], [-10, 54.0]],
  [[-7.6, 57.0], [-6.3, 58.3], [-5.9, 58.2], [-7.2, 56.9]], [[-3.4, 58.9], [-2.7, 59.3], [-2.6, 58.95]], [[-1.7, 59.9], [-0.8, 60.8], [-1.2, 60.0]],
];
const PULAU_NORWEGIA = [
  [[14.9, 68.45], [15.5, 68.15], [14.3, 68.18], [13.4, 68.0], [12.9, 67.85], [13.1, 68.1], [14.0, 68.35]],
  [[14.5, 68.75], [15.3, 69.3], [16.1, 69.3], [15.7, 68.85], [15.1, 68.65]], [[16.8, 69.3], [17.4, 69.62], [17.9, 69.42], [17.3, 69.12]],
  [[18.1, 69.75], [18.8, 70.0], [18.85, 69.7], [18.4, 69.6]], [[19.4, 70.05], [20.4, 70.2], [20.1, 69.95]], [[22.2, 70.5], [23.3, 70.75], [23.1, 70.45]],
  [[8.3, 63.55], [9.1, 63.7], [9.0, 63.5]],
];
const PULAU_BALTIK = [[[18.1, 57.0], [18.2, 57.7], [19.2, 57.95], [18.8, 57.35]], [[16.4, 56.2], [17.1, 57.35], [16.8, 56.5]],
  [[22.0, 58.2], [22.8, 58.65], [23.4, 58.35], [22.6, 58.2]], [[19.5, 60.1], [20.3, 60.45], [20.3, 60.05]]];
const ISLANDIA = [[-22.0, 63.85], [-20.0, 63.5], [-18.0, 63.4], [-15.0, 64.25], [-13.6, 65.1], [-14.8, 65.7], [-14.7, 66.4], [-16.2, 66.5],
  [-17.5, 66.0], [-18.4, 66.2], [-19.2, 65.75], [-20.3, 66.0], [-21.3, 65.4], [-22.4, 66.4], [-24.0, 66.05], [-24.5, 65.5], [-22.0, 65.45],
  [-24.0, 64.85], [-22.0, 64.4], [-22.7, 63.85]];
const GREENLAND = [[-45, 60], [-42, 62], [-40, 64], [-37, 65.7], [-32, 68], [-26, 68.6], [-22, 70.1], [-28, 70.5], [-22, 71], [-22, 72.3],
  [-25, 73], [-19, 74], [-21, 75.2], [-18, 76], [-19, 77], [-20, 78], [-18, 79.5], [-12, 81.4], [-22, 82.2], [-32, 83.5], [-60, 82],
  [-72, 79], [-70, 76], [-58, 75.5], [-55, 72], [-54, 68], [-52, 64], [-49, 61]];
const KECIL = [
  [[-7.5, 62.2], [-6.4, 62.4], [-6.3, 62.05], [-6.7, 61.4], [-7.0, 61.9]],                                   // Faroe
  [[-9.1, 70.8], [-8.2, 71.17], [-7.8, 71.1], [-8.2, 70.9], [-8.9, 70.78]],                                   // Jan Mayen
  [[18.75, 74.35], [18.9, 74.52], [19.3, 74.48], [19.2, 74.33]],                                             // Bjørnøya
];
const RUSIA_UTARA = [
  [[52, 70.7], [57.5, 70.6], [55.8, 72], [56, 73.2], [60, 74.3], [65, 75.5], [69, 76.6], [66, 77], [59, 76], [54, 74.5], [51.5, 72]],
  [[44.5, 80.1], [48, 80.0], [50, 80.5], [47, 80.7]], [[51, 80.1], [55, 80.2], [53, 80.5]], [[56, 80.3], [60, 80.1], [64, 80.7], [60, 81.0], [57, 80.8]],
  [[54, 81.0], [58, 81.2], [59, 81.7], [55, 81.5]], [[91, 79.2], [97, 78.8], [106, 79], [101, 80.7], [94, 80.5]],
  [[48.2, 69.0], [49.5, 69.5], [50.3, 69.1], [49, 68.8]],
];
const SVALBARD = [
  [[10.7, 79.55], [11.3, 79.86], [12.3, 79.8], [13.0, 79.5], [13.6, 79.85], [14.6, 79.76], [15.5, 79.6], [15.9, 80.05], [16.9, 79.92],
    [16.4, 79.45], [16.0, 79.0], [17.0, 79.25], [17.7, 79.4], [18.4, 79.65], [19.3, 79.2], [21.3, 79.05], [20.0, 78.8], [18.8, 78.55],
    [19.6, 78.4], [18.6, 78.2], [19.0, 77.9], [18.0, 77.55], [17.4, 76.95], [16.6, 76.55], [15.8, 76.85], [14.6, 77.2], [14.0, 77.5],
    [16.8, 77.57], [14.3, 77.74], [13.7, 77.98], [14.4, 78.12], [15.6, 78.2], [17.1, 78.3], [16.3, 78.42], [17.2, 78.65], [16.2, 78.68],
    [15.3, 78.44], [14.4, 78.45], [13.5, 78.2], [12.4, 78.3], [11.9, 78.6], [12.6, 78.9], [11.8, 78.97], [11.1, 79.12], [10.7, 79.35]],
  [[17.9, 79.82], [19.0, 80.1], [18.2, 80.2], [19.8, 80.5], [21.3, 80.3], [23.0, 80.5], [24.8, 80.3], [27.2, 80.1], [26.8, 79.85],
    [25.0, 79.35], [22.6, 79.2], [22.0, 79.45], [20.4, 79.4], [21.6, 79.66], [19.4, 79.6]],
  [[20.8, 77.92], [21.8, 78.25], [23.2, 78.1], [24.9, 77.8], [23.1, 77.72], [22.6, 77.22], [21.3, 77.5], [21.9, 77.72]],
  [[20.4, 78.4], [21.4, 78.68], [22.4, 78.48], [21.6, 78.3]],
  [[10.4, 78.9], [11.2, 78.76], [12.1, 78.2], [11.5, 78.2], [10.9, 78.55]],
  [[26.4, 78.9], [28.0, 78.82], [29.6, 78.95], [28.0, 79.06]], [[31.4, 80.08], [33.5, 80.14], [32.6, 80.3]],
  [[24.8, 77.25], [25.6, 77.45], [25.9, 77.2]],
];
const GLETSER = [ // [bujur, lintang, jari-bujur, jari-lintang]
  [12.9, 79.35, 1.2, 0.2], [14.5, 79.35, 1.0, 0.24], [17.9, 78.95, 1.7, 0.22], [18.0, 77.2, 0.7, 0.22], [16.0, 77.0, 0.7, 0.14],
  [21.5, 79.95, 2.2, 0.24], [24.6, 79.85, 1.8, 0.26], [23.2, 77.88, 0.9, 0.1], [13.6, 78.85, 0.9, 0.12], [17.5, 77.9, 0.7, 0.14],
];
const POHON = [[13.5, 61.5], [15, 62.8], [16.3, 61.3], [14.6, 60.4], [17, 64.5], [18.6, 65.8], [19.8, 66.8], [16.2, 63.8], [14.5, 58.2],
  [15.4, 57.2], [24.5, 62.2], [26.2, 63.4], [28, 62.8], [25.5, 66.8], [27, 65.4], [23.5, 61.6], [33, 63], [36, 62], [42, 63.5], [47, 65],
  [52, 66], [57, 66.5], [39, 60.5], [46, 62], [55, 63], [62, 65], [33.5, 65.4], [28, 58], [25, 56.5]];
const GUNUNG = [[7.2, 59.3], [7.8, 60.1], [8.3, 61.5], [7.5, 60.8], [9.0, 62.2], [9.6, 61.3], [11.2, 62.4], [13.3, 64.6], [14.6, 65.5],
  [16.0, 66.8], [17.6, 67.5], [18.8, 68.2], [20.4, 68.75], [8.0, 59.2], [10.4, 62.0], [15.4, 66.7], [59, 66], [60.5, 67.5], [-17.5, 64.7],
  [-19, 64.4], [-4.5, 57.1]];

/* ---------------- mesh daratan ---------------- */
const geoDarat = (daftar, kotak, proyeksi, tebal) => {
  const bentuk = daftar.map((ll) => potong(padat(ll).map(([a, b]) => proyeksi(a, b)), kotak))
    .filter((p) => p.length > 2)
    .map((p) => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))));
  return new THREE.ExtrudeGeometry(bentuk, { depth: tebal, bevelEnabled: false });
};
const garisPantai = (daftar, kotak, proyeksi) => daftar.flatMap((ll) => {
  const t = padat(ll).map(([a, b]) => proyeksi(a, b));
  return potongGaris([...t, t[0]], kotak);
});
/* pantai daratan utama berupa garis terbuka, supaya perbatasan darat tidak ikut digambar sebagai pantai */
const PANTAI_UTAMA = [
  [[11.3, 59.1], ...PANTAI_NORWEGIA, [30.9, 69.8], ...PANTAI_RUSIA],
  [[24.15, 65.8], ...PANTAI_SWEDIA, [11.3, 59.1]],
  [[24.15, 65.8], ...PANTAI_FINLANDIA, [27.5, 60.5], [28.6, 60.65], [30.2, 59.95], [28, 59.5], ...EROPA.slice(1, EROPA.findIndex((p) => p[0] === -4.5) + 1)],
];
const Darat = ({ daftar, c, z = 0, tebal = 0.004, kotak = KOTAK_PETA, proyeksi = proy }) => {
  const g = useMemo(() => geoDarat(daftar, kotak, proyeksi, tebal), []);
  return <mesh geometry={g} position={[0, 0, z]} userData={TIPIS}><M c={c} r={0.88} e={c} ei={0.13} /></mesh>;
};

/* ================= ikon peta ================= */
const IkonPohon = ({ x, y, z, s, i }) => (
  <group position={[x, y, z]} scale={s}>
    <Datar z={0} c={['#6f8f55', '#587a47', '#82a064'][i % 3]} deps={[]} isi={(p) => {
      tri(p, [-0.008, -0.004], [0.008, -0.004], [0, 0.011]); tri(p, [-0.0065, 0.002], [0.0065, 0.002], [0, 0.016]);
    }} />
    <Datar z={0} c="#6e4a2a" deps={[]} isi={(p) => quad(p, [-0.0012, -0.008], [0.0012, -0.008], [0.0012, -0.004], [-0.0012, -0.004])} />
  </group>
);
const IkonGunung = ({ x, y, z, s, i }) => (
  <group position={[x, y, z]} scale={s}>
    <Datar z={0} c={['#b98e5c', '#a87c4c', '#c69c6a'][i % 3]} deps={[]} isi={(p) => tri(p, [-0.017, -0.008], [0.017, -0.008], [0.001, 0.016])} />
    <Datar z={0.0004} c="#7d5a38" deps={[]} isi={(p) => tri(p, [0.001, 0.016], [0.017, -0.008], [0.004, -0.008])} />
    <Datar z={0.0008} c="#fbfdff" deps={[]} isi={(p) => poliIsi(p, [[-0.005, 0.0062], [0.001, 0.016], [0.0072, 0.0064], [0.003, 0.008], [0, 0.005]])} />
  </group>
);
const Paus = ({ x, y, z, frame }) => (
  <group position={[x, y + Math.sin(frame / 14) * 0.004, z]} rotation={[0, 0, Math.sin(frame / 19) * 0.06]}>
    <Datar z={0} c="#3f6580" deps={[]} isi={(p) => {
      poliIsi(p, [[-0.055, 0], [-0.042, 0.017], [-0.012, 0.024], [0.02, 0.014], [0.043, 0.004], [0.052, 0.018], [0.066, 0.022],
        [0.057, 0.008], [0.068, -0.006], [0.052, -0.002], [0.04, -0.006], [0.012, -0.015], [-0.03, -0.016], [-0.05, -0.01]]);
    }} />
    <Datar z={0.0006} c="#cfe6f4" deps={[]} isi={(p) => {
      poliIsi(p, [[-0.052, -0.006], [-0.03, -0.016], [0.012, -0.015], [-0.02, -0.007]]); cakram(p, -0.038, 0.004, 0.0028);
      [-0.03, -0.02, -0.01].forEach((a) => segmen(p, [a, -0.0145], [a + 0.006, -0.01], 0.0012));
    }} />
    <Datar z={0.001} c={TINTA} deps={[]} isi={(p) => cakram(p, -0.038, 0.004, 0.0014)} />
    <Datar z={0} c="#ffffff" deps={[Math.floor(frame / 3) % 6]} isi={(p) => {
      const t = (Math.floor(frame / 3) % 6) / 6;
      [-1, 0, 1].forEach((k) => {
        segmen(p, [-0.028, 0.027], [-0.028 + k * 0.012, 0.042 + t * 0.006 - Math.abs(k) * 0.006], 0.0025);
        cakram(p, -0.028 + k * 0.017, 0.043 + t * 0.008 - Math.abs(k) * 0.01, 0.0028);
      });
    }} />
  </group>
);
const KapalLayar = ({ x, y, z, frame, s = 1 }) => (
  <group position={[x, y + Math.sin(frame / 9) * 0.003, z]} rotation={[0, 0, Math.sin(frame / 11) * 0.08]} scale={s}>
    <Datar z={0} c="#6e4224" deps={[]} isi={(p) => poliIsi(p, [[-0.05, 0], [0.052, 0.004], [0.036, -0.018], [-0.034, -0.018]])} />
    <Datar z={0.0006} c={TINTA} deps={[]} isi={(p) => {
      segmen(p, [-0.016, 0], [-0.016, 0.062], 0.0026); segmen(p, [0.016, 0], [0.016, 0.052], 0.0026);
      segmen(p, [-0.047, -0.006], [0.046, -0.003], 0.0016); segmen(p, [0.05, 0.003], [0.07, 0.018], 0.002);
    }} />
    <Datar z={0.0012} c="#fbf3df" deps={[]} isi={(p) => {
      poliIsi(p, [[-0.036, 0.012], [0.0, 0.012], [-0.004, 0.032], [-0.03, 0.032]]); poliIsi(p, [[-0.03, 0.036], [-0.004, 0.036], [-0.008, 0.054], [-0.026, 0.054]]);
      poliIsi(p, [[0.003, 0.01], [0.034, 0.01], [0.03, 0.028], [0.006, 0.028]]); poliIsi(p, [[0.008, 0.032], [0.028, 0.032], [0.025, 0.046], [0.01, 0.046]]);
    }} />
    <Datar z={0.0018} c={MERAH} deps={[]} isi={(p) => tri(p, [-0.016, 0.062], [-0.016, 0.071], [0.002 + Math.sin(x) * 0.001, 0.066])} />
    <Datar z={0.0006} c={TINTA_LAUT} deps={[]} isi={(p) => [-0.024, -0.03].forEach((b, i) => garisPutus(p,
      deret(21).map((k) => [-0.06 + k * 0.006, b + Math.sin(k * 1.4 + i) * 0.0035]), 0.0016))} />
  </group>
);
const BeruangKutub = ({ x, y, z, s = 1 }) => (
  <group position={[x, y, z]} scale={s}>
    <Datar z={0} c="#6d7f8e" deps={[]} isi={(p) => {
      cakram(p, 0, 0.001, 0.031, 0.0175); cakram(p, 0.029, 0.01, 0.0135, 0.0115); cakram(p, 0.04, 0.007, 0.0085, 0.0065);
      cakram(p, 0.025, 0.021, 0.0045); [-0.02, -0.006, 0.01, 0.022].forEach((a) => segmen(p, [a, -0.008], [a + 0.002, -0.024], 0.0105));
    }} />
    <Datar z={0.0007} c="#fffdf4" deps={[]} isi={(p) => {
      cakram(p, 0, 0.001, 0.028, 0.0148); cakram(p, 0.029, 0.01, 0.011, 0.0092); cakram(p, 0.04, 0.007, 0.0064, 0.0046);
      cakram(p, 0.025, 0.021, 0.0028); [-0.02, -0.006, 0.01, 0.022].forEach((a) => segmen(p, [a, -0.008], [a + 0.002, -0.022], 0.0072));
    }} />
    <Datar z={0.0014} c={TINTA} deps={[]} isi={(p) => { cakram(p, 0.032, 0.013, 0.0017); cakram(p, 0.047, 0.0075, 0.0025); }} />
  </group>
);

/* mawar angin 16 arah */
const MawarAngin = ({ x, y, z, r, frame }) => (
  <group position={[x, y, z]}>
    <Datar z={0} c={KERTAS[2]} deps={[]} isi={(p) => cakram(p, 0, 0, r * 0.82, r * 0.82, 48)} />
    <Datar z={0.0006} c={TINTA} deps={[]} isi={(p) => {
      cincin(p, 0, 0, r * 0.82, 0.003); cincin(p, 0, 0, r * 0.72, 0.0014); cincin(p, 0, 0, r * 0.3, 0.0014);
      deret(72).forEach((i) => {
        const a = (i / 72) * Math.PI * 2, k = i % 6 === 0 ? 0.68 : 0.75;
        segmen(p, [Math.cos(a) * r * k, Math.sin(a) * r * k], [Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82], 0.0012);
      });
    }} />
    {[[8, 0.66, Math.PI / 8, '#8c6a3e'], [4, 0.82, Math.PI / 4, MERAH], [4, 1.05, 0, TINTA]].map(([n, pj, a0, c], k) => (
      <group key={k}>
        <Datar z={0.0014 + k * 0.0008} c={c} deps={[]} isi={(p) => deret(n).forEach((i) => {
          const a = a0 + (i / n) * Math.PI * 2;
          tri(p, [0, 0], [Math.cos(a) * r * pj, Math.sin(a) * r * pj], [Math.cos(a + 0.55) * r * 0.2, Math.sin(a + 0.55) * r * 0.2]);
        })} />
        <Datar z={0.0016 + k * 0.0008} c={KERTAS[0]} deps={[]} isi={(p) => deret(n).forEach((i) => {
          const a = a0 + (i / n) * Math.PI * 2;
          tri(p, [0, 0], [Math.cos(a - 0.55) * r * 0.2, Math.sin(a - 0.55) * r * 0.2], [Math.cos(a) * r * pj, Math.sin(a) * r * pj]);
        })} />
      </group>
    ))}
    <Teks t="U" p={[0, r * 1.25, 0.002]} h={r * 0.28} serif />
    <Teks t="S" p={[0, -r * 1.25, 0.002]} h={r * 0.2} />
    <Teks t="T" p={[r * 1.22, 0, 0.002]} h={r * 0.2} />
    <Teks t="B" p={[-r * 1.22, 0, 0.002]} h={r * 0.2} />
    {/* jarum kompas kuningan timbul yang bergetar */}
    <group position={[0, 0, 0.008]} rotation={[0, 0, Math.sin(frame / 7) * 0.12 + Math.sin(frame / 17) * 0.08]}>
      <mesh position={[0, r * 0.26, 0]} scale={[1, 1, 0.35]}><coneGeometry args={[r * 0.07, r * 0.52, 12]} /><M c={MERAH} r={0.35} m={0.3} /></mesh>
      <mesh position={[0, -r * 0.26, 0]} rotation={[0, 0, Math.PI]} scale={[1, 1, 0.35]}><coneGeometry args={[r * 0.07, r * 0.52, 12]} /><M c="#e9edf0" r={0.35} m={0.3} /></mesh>
    </group>
    <Bola p={[0, 0, 0.012]} rad={r * 0.09} c={KUNINGAN[1]} r={0.25} m={0.6} />
  </group>
);

/* plakat label kuning timbul */
const Plakat = ({ p, t, h = 0.026, rot = 0, lebar, c = KUNING }) => {
  const w = lebar ?? lebarTeks(t, h) + h * 1.1, t2 = h * 1.75;
  return (
    <group position={p} rotation={[0, 0, rot]}>
      <Kotak p={[0.004, -0.004, -0.002]} s={[w, t2, 0.002]} c="#5a4128" op={0.35} />
      <Kotak p={[0, 0, 0.001]} s={[w, t2, 0.006]} c={c} r={0.55} e="#4a3400" ei={0.25} ud={TIPIS} />
      <Datar z={0.0046} c={KUNING_TUA} deps={[w, t2]} isi={(q) => {
        const a = w / 2 - 0.004, b = t2 / 2 - 0.004;
        garisPutus(q, [[-a, -b], [a, -b], [a, b], [-a, b], [-a, -b]], 0.0022);
      }} />
      <Teks t={t} p={[0, 0, 0.0052]} h={h} w={h * 0.15} />
      {[-1, 1].map((s) => <Bola key={s} p={[s * (w / 2 - 0.007), 0, 0.005]} rad={0.0033} c={KUNINGAN[3]} r={0.3} m={0.6} />)}
    </group>
  );
};
/* penanda kota + pin kepala bulat */
const Kota = ({ lon, lat, nama, dx = 0.012, dy = 0, h = 0.019, kanan = true }) => {
  const [x, y] = proy(lon, lat);
  return (
    <group>
      <Datar z={0.0082} c="#fffaf0" deps={[]} isi={(p) => cakram(p, x, y, 0.0075)} />
      <Datar z={0.0088} c={TINTA} deps={[]} isi={(p) => { cincin(p, x, y, 0.0075, 0.0022, 20); cakram(p, x, y, 0.0032); }} />
      <Teks t={nama} p={[x + (kanan ? 1 : -1) * (lebarTeks(nama, h) / 2 + dx), y + dy, 0.009]} h={h} />
    </group>
  );
};

/* ================= PETA UTAMA ================= */
const PetaUtama = ({ frame }) => {
  const pantai = useMemo(() => [
    ...garisPantai([...DENMARK, ...BRITANIA, ...PULAU_NORWEGIA, ...PULAU_BALTIK, ISLANDIA, GREENLAND, ...KECIL, ...RUSIA_UTARA], KOTAK_PETA, proy),
    ...PANTAI_UTAMA.flatMap((g) => potongGaris(padat(g, false).map(([a, b]) => proy(a, b)), KOTAK_PETA)),
  ], []);
  const pantaiSv = useMemo(() => garisPantai(SVALBARD, KOTAK_PETA, proy), []);
  const lingkar = (lat, a = -110, b = 125) => potongGaris(deret(401).map((i) => proy(a + ((b - a) * i) / 400, lat)), KOTAK_PETA);

  /* rute Tromsø → Longyearbyen (kurva lembut) */
  const rute = useMemo(() => {
    const a = proy(18.95, 69.65), b = proy(15.6, 78.22), m = [(a[0] + b[0]) / 2 + 0.13, (a[1] + b[1]) / 2];
    return deret(61).map((i) => {
      const t = i / 60, u = 1 - t;
      return [u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]];
    });
  }, []);
  const tp = (frame % 90) / 90;
  const iT = Math.min(59, Math.floor(tp * 60)), fT = tp * 60 - iT;
  const pesawat = [rute[iT][0] + (rute[iT + 1][0] - rute[iT][0]) * fT, rute[iT][1] + (rute[iT + 1][1] - rute[iT][1]) * fT];
  const arahP = Math.atan2(rute[iT + 1][1] - rute[iT][1], rute[iT + 1][0] - rute[iT][0]);

  const tromso = proy(18.95, 69.65);
  const sv = proy(18.5, 78.7);
  const denyut = (frame % 30) / 30;

  return (
    <group>
      {/* laut + nada kedalaman */}
      <Kotak p={[0, 0, 0.0005]} s={[NW, NH, 0.001]} c={LAUT} r={0.85} e={LAUT} ei={0.13} ud={TIPIS} />
      {deret(46).map((i) => (
        <Datar key={i} z={0.0012 + (i % 5) * 0.00008} c={LAUT_NADA[i % 3]} op={0.35} deps={[]} isi={(p) =>
          cakram(p, (acak(i * 3) - 0.5) * (NW - 0.24), (acak(i * 3 + 1) - 0.5) * (NH - 0.18), 0.04 + acak(i) * 0.07, 0.025 + acak(i + 9) * 0.04, 18, i + 2)} />
      ))}
      {/* gelombang kecil */}
      <group position={[Math.sin(frame / 18) * 0.004, 0, 0]}>
        <Datar z={0.0017} c="#5f98c0" deps={[]} isi={(p) => deret(260).forEach((i) => {
          const x = (acak(i * 7 + 1) - 0.5) * (NW - 0.08), y = (acak(i * 7 + 2) - 0.5) * (NH - 0.06);
          garisPutus(p, deret(9).map((k) => [x + k * 0.0032, y + Math.abs(Math.sin((k / 4) * Math.PI)) * 0.0045]), 0.0014);
        })} />
      </group>
      {/* bayangan perairan di sepanjang pantai */}
      {[[0.034, '#90c1e3', 0.0021], [0.02, '#77abd2', 0.0024], [0.0085, '#4b80a8', 0.0027]].map(([w, c, z]) => (
        <Datar key={z} z={z} c={c} deps={[]} isi={(p) => [...pantai, ...pantaiSv].forEach((g) => garisPutus(p, g, w))} />
      ))}
      {/* garis lintang & bujur */}
      <Datar z={0.0031} c="#477a9e" deps={[]} isi={(p) => {
        [60, 65, 70, 75, 80].forEach((la) => lingkar(la).forEach((g) => garisPutus(p, g, 0.0017)));
        deret(15).forEach((i) => {
          const lo = -90 + i * 15;
          potongGaris(deret(121).map((k) => proy(lo, 54 + (k / 120) * 28)), KOTAK_PETA).forEach((g) => garisPutus(p, g, 0.0015));
        });
      }} />

      {/* ---- daratan ---- */}
      <Darat daftar={[NORWEGIA, ...PULAU_NORWEGIA]} c="#f4dfab" z={0.0015} tebal={0.0055} />
      <Darat daftar={[SWEDIA, PULAU_BALTIK[0], PULAU_BALTIK[1]]} c="#ead29c" z={0.0015} tebal={0.005} />
      <Darat daftar={[FINLANDIA, PULAU_BALTIK[3]]} c="#f1dcae" z={0.0015} tebal={0.0046} />
      <Darat daftar={[RUSIA]} c="#e2c993" z={0.0015} tebal={0.0042} />
      <Darat daftar={[EROPA, PULAU_BALTIK[2]]} c="#ecd8aa" z={0.0015} tebal={0.0038} />
      <Darat daftar={DENMARK} c="#f6e4b8" z={0.0015} tebal={0.005} />
      <Darat daftar={BRITANIA} c="#e9d3a2" z={0.0015} tebal={0.0048} />
      <Darat daftar={[ISLANDIA, KECIL[0]]} c="#efdcb0" z={0.0015} tebal={0.0048} />
      <Darat daftar={[GREENLAND]} c="#e9f2f5" z={0.0015} tebal={0.0046} />
      <Darat daftar={[KECIL[1], KECIL[2], ...RUSIA_UTARA]} c="#e4d3ab" z={0.0015} tebal={0.0045} />
      {/* garis tinta pantai */}
      <Datar z={0.0073} c="#6b4a2b" deps={[]} isi={(p) => pantai.forEach((g) => garisPutus(p, g, 0.0021))} />
      {/* batas negara */}
      <Datar z={0.0076} c="#a2452e" deps={[]} isi={(p) => [BTS_NS, BTS_NF, BTS_NR, BTS_SF, BTS_FR].forEach((b) =>
        potongGaris(padat(b, false).map(([a, c]) => proy(a, c)), KOTAK_PETA).forEach((g) => garisPutus(p, g, 0.0032, 0.011, 0.006)))} />
      {/* sungai & danau */}
      <Datar z={0.0074} c="#5791b8" deps={[]} isi={(p) => {
        [[[10.9, 59.4], [11.5, 60.3], [11, 61.2], [10.2, 62.2]], [[17.2, 60.7], [15.5, 60.9], [13.5, 61.8]], [[22.2, 65.8], [20, 66.4], [18, 67.2]],
          [[40.5, 64.6], [43, 63], [46, 61.5]], [[53.5, 68.2], [53, 66], [57, 65]], [[19, 54.5], [18.5, 52.8], [21, 52]], [[24, 57.1], [26, 56.5], [29, 55.8]]]
          .forEach((s) => garisPutus(p, padat(s, false).map(([a, b]) => proy(a, b)), 0.0022));
      }} />
      <Datar z={0.0075} c={LAUT} deps={[]} isi={(p) => [[13.5, 58.9, 0.028, 0.014], [14.5, 58.3, 0.006, 0.026], [31.5, 60.9, 0.03, 0.022],
        [35.5, 61.7, 0.016, 0.028], [28, 61.5, 0.017, 0.012], [27.8, 69, 0.012, 0.007], [15, 63.5, 0.007, 0.006]].forEach(([lo, la, rx, ry], i) => {
        const [x, y] = proy(lo, la); cakram(p, x, y, rx, ry, 16, i + 4);
      })} />

      {/* relief: gunung & hutan */}
      {GUNUNG.map(([lo, la], i) => { const [x, y] = proy(lo, la); return <IkonGunung key={i} x={x} y={y} z={0.0079} s={0.8 + acak(i) * 0.35} i={i} />; })}
      {POHON.flatMap(([lo, la], i) => deret(3).map((k) => {
        const [x, y] = proy(lo + (acak(i * 5 + k) - 0.5) * 1.6, la + (acak(i * 9 + k) - 0.5) * 0.6);
        return <IkonPohon key={`${i}-${k}`} x={x} y={y} z={0.0079 + k * 0.0001} s={0.62 + acak(i + k * 31) * 0.28} i={i + k} />;
      }))}
      {/* gletser Islandia & lapisan es Greenland */}
      <Datar z={0.0078} c="#f6fcff" deps={[]} isi={(p) => [[-16.8, 64.45, 0.032, 0.02], [-19.9, 64.7, 0.012, 0.01], [-18.8, 64.6, 0.009, 0.008]].forEach(([lo, la, rx, ry], i) => {
        const [x, y] = proy(lo, la); cakram(p, x, y, rx, ry, 18, i + 11);
      })} />
      <Datar z={0.0078} c="#bcd6e4" deps={[]} isi={(p) => deret(70).forEach((i) => {
        const [x, y] = proy(-48 + acak(i * 2) * 22, 70 + acak(i * 2 + 1) * 10);
        if (Math.abs(x) < NW / 2 - 0.03 && Math.abs(y) < NH / 2 - 0.03) garisPutus(p, [[x - 0.012, y], [x, y + 0.005], [x + 0.012, y]], 0.0018);
      })} />

      {/* ---- Svalbard: putih-biru es ---- */}
      <Darat daftar={SVALBARD} c="#e3f3fd" z={0.0015} tebal={0.0095} />
      <Datar z={0.0112} c="#2f6f9e" deps={[]} isi={(p) => pantaiSv.forEach((g) => garisPutus(p, g, 0.0024))} />
      <Datar z={0.0113} c="#ffffff" deps={[]} isi={(p) => GLETSER.forEach(([lo, la, rx, ry], i) => {
        const t = deret(16).map((k) => {
          const a = (k / 16) * Math.PI * 2, f = 0.65 + acak(i * 31 + k) * 0.45;
          return proy(lo + Math.cos(a) * rx * f, la + Math.sin(a) * ry * f);
        });
        poliIsi(p, t);
      })} />
      <Datar z={0.0116} c="#8cc3e3" deps={[]} isi={(p) => deret(46).forEach((i) => {
        const g = GLETSER[i % GLETSER.length];
        const [x, y] = proy(g[0] + (acak(i) - 0.5) * g[2], g[1] + (acak(i + 50) - 0.5) * g[3]);
        garisPutus(p, [[x - 0.008, y - 0.002], [x - 0.001, y + 0.003], [x + 0.007, y - 0.001]], 0.0015);
      })} />
      {/* puncak bersalju */}
      {[[12.5, 79.1], [14.6, 79.0], [16.6, 79.1], [15.2, 77.9], [16.8, 77.2], [16.5, 78.0], [23, 79.7]].map(([lo, la], i) => {
        const [x, y] = proy(lo, la);
        return (
          <group key={i} position={[x, y, 0.0118]} scale={0.7 + acak(i + 3) * 0.3}>
            <Datar z={0} c="#9cc6e2" deps={[]} isi={(p) => tri(p, [-0.012, -0.006], [0.012, -0.006], [0, 0.013])} />
            <Datar z={0.0004} c="#ffffff" deps={[]} isi={(p) => tri(p, [-0.012, -0.006], [-0.001, -0.006], [0, 0.013])} />
          </group>
        );
      })}
      {/* es laut apung (berkelip) */}
      {deret(150).map((i) => {
        const grup = i % 3;
        const lo = grup === 0 ? -6 + acak(i * 4) * 62 : grup === 1 ? -17 + acak(i * 4) * 10 : 28 + acak(i * 4) * 28;
        const la = grup === 0 ? 80.8 + acak(i * 4 + 1) * 1.3 : grup === 1 ? 70 + acak(i * 4 + 1) * 10 : 76.2 + acak(i * 4 + 1) * 3.4;
        const [x, y] = proy(lo, la);
        if (Math.abs(x) > NW / 2 - 0.035 || Math.abs(y) > NH / 2 - 0.035) return null;
        if (grup === 2 && lo > 48 && la < 77) return null;
        const r = 0.004 + acak(i + 200) * 0.01;
        return (
          <group key={i} position={[x + Math.sin(frame / 23 + i) * 0.0015, y + Math.cos(frame / 29 + i) * 0.0012, 0.0035 + (i % 4) * 0.0002]}>
            <Datar z={0} c={ES[i % 4]} e="#bfe6ff" ei={0.12 + 0.2 * Math.max(0, Math.sin(frame / 6 + i * 1.7))} deps={[]}
              isi={(p) => cakram(p, 0, 0, r, r * 0.72, 7, i + 5)} />
          </group>
        );
      })}

      {/* ---- garis lintang istimewa ---- */}
      <Datar z={0.0119} c="#2e6285" deps={[]} isi={(p) => lingkar(66.56).forEach((g) => garisPutus(p, g, 0.0028, 0.022, 0.01))} />
      <Datar z={0.0124} c="#fff3c4" deps={[]} isi={(p) => lingkar(78).forEach((g) => garisPutus(p, g, 0.012))} />
      <Datar z={0.0128} c={MERAH} deps={[]} isi={(p) => lingkar(78).forEach((g) => garisPutus(p, g, 0.0055, 0.032, 0.009))} />

      {/* rute penerbangan Tromsø–Longyearbyen */}
      <Datar z={0.0132} c="#8a2f6b" deps={[frame]} isi={(p) => garisPutus(p, rute, 0.0045, 0.016, 0.011, -frame * 0.0016)} />
      <group position={[pesawat[0], pesawat[1], 0.027]} rotation={[0, 0, arahP - Math.PI / 2]}>
        <mesh><capsuleGeometry args={[0.0065, 0.034, 6, 12]} /><M c="#f7f4ee" r={0.35} m={0.2} /></mesh>
        <Kotak p={[0, 0.002, 0]} s={[0.058, 0.01, 0.003]} c={MERAH} r={0.4} />
        <Kotak p={[0, -0.018, 0]} s={[0.026, 0.006, 0.0025]} c={MERAH} r={0.4} />
        <Kotak p={[0, -0.019, 0.007]} s={[0.002, 0.008, 0.011]} c={MERAH} r={0.4} />
        {[-0.014, 0.014].map((a) => <Sil key={a} p={[a, 0.006, 0]} rt={0.0035} h={0.011} c={BESI[1]} m={0.4} r={0.35} seg={10} />)}
        <Bola p={[0, 0.02, 0.004]} rad={0.0032} c="#2c5878" r={0.2} />
      </group>
      {/* cincin sorot berdenyut */}
      {[[tromso, MERAH, 0.015, 0.032], [sv, KUNING_TUA, 0.1, 0.035]].map(([t, c, r0, dr], k) => (
        <group key={k} position={[t[0], t[1], 0.0135]} scale={(r0 + denyut * dr) / 0.1}>
          <Datar z={0} c={c} op={0.9 * (1 - denyut)} e={c} ei={0.5} deps={[]} isi={(p) => cincin(p, 0, 0, 0.1, k ? 0.0055 : 0.014, 64)} />
        </group>
      ))}

      {/* ---- tulisan laut (miring/melengkung) ---- */}
      <Datar z={0.0095} c={TINTA_LAUT} deps={[]} isi={(p) => {
        const nw = proy(0.5, 68.6);
        tulisLengkung(p, 'LAUT', nw[0] + 0.015, nw[1] + 0.045, 0.036, { rot: 0.62, lengkung: 0.008 });
        tulisLengkung(p, 'NORWEGIA', nw[0] + 0.03, nw[1] - 0.025, 0.036, { rot: 0.62, lengkung: 0.025, spasi: 0.5 });
        const br = proy(34, 73.9); tulisLengkung(p, 'LAUT BARENTS', br[0], br[1], 0.023, { rot: 0.3, lengkung: 0.016, spasi: 0.55 });
        const gl = proy(-5, 74.8); tulisLengkung(p, 'LAUT GREENLAND', gl[0] - 0.02, gl[1] - 0.02, 0.017, { rot: 1.05, lengkung: 0.012, spasi: 0.4 });
        tulis(p, 'SAMUDRA', -0.5, -0.158, 0.019, { spasi: 0.5 }); tulis(p, 'ATLANTIK', -0.5, -0.191, 0.019, { spasi: 0.5 });
        const ut = proy(3, 56.6); tulis(p, 'LAUT', ut[0], ut[1] + 0.012, 0.017); tulis(p, 'UTARA', ut[0], ut[1] - 0.012, 0.017);
      }} />
      {/* nama daratan */}
      <Datar z={0.0096} c="#6d3f22" deps={[]} isi={(p) => {
        const a = proy(13.2, 62.6), b = proy(21.5, 67.2);
        const rot = Math.atan2(b[1] - a[1], b[0] - a[0]);
        tulisLengkung(p, 'SKANDINAVIA', (a[0] + b[0]) / 2 + 0.012, (a[1] + b[1]) / 2 - 0.012, 0.028, { rot, lengkung: 0.01, spasi: 0.55, w: 0.0045 });
        const label = (t, lo, la, h, r = 0) => { const [x, y] = proy(lo, la); tulis(p, t, x, y, h, { rot: r, serif: true, w: h * 0.12 }); };
        label('NORWEGIA', 9.6, 61.1, 0.017, 0.12); label('SWEDIA', 16.6, 60.1, 0.019, 1.15); label('FINLANDIA', 26.8, 64.2, 0.017, 1.4);
        label('RUSIA', 47, 63.5, 0.04, 0.25); label('ISLANDIA', -18.5, 62.2, 0.022, -0.3); label('GREENLAND', -30, 72.2, 0.022, -0.75);
        label('INGGRIS', -4.3, 56.85, 0.012); label('DENMARK', 6.2, 56.4, 0.012); label('NOVAYA ZEMLYA', 63, 72.3, 0.014, 0.72);
      }} />
      {/* kota */}
      <Kota lon={10.75} lat={59.91} nama="OSLO" dy={-0.016} h={0.015} />
      <Kota lon={5.32} lat={60.39} nama="BERGEN" h={0.014} kanan={false} />
      <Kota lon={10.4} lat={63.43} nama="TRONDHEIM" h={0.013} kanan={false} dy={0.005} />
      <Kota lon={14.4} lat={67.28} nama="BODØ" h={0.013} kanan={false} dy={0.004} />
      <Kota lon={18.07} lat={59.33} nama="STOCKHOLM" h={0.012} dy={-0.012} />
      <Kota lon={24.94} lat={60.17} nama="HELSINKI" h={0.012} dy={-0.014} />
      <Kota lon={-21.9} lat={64.13} nama="REYKJAVIK" h={0.012} dy={-0.018} kanan={false} dx={-0.04} />
      <Kota lon={33.08} lat={68.97} nama="MURMANSK" h={0.012} />
      {/* Tromsø: pin timbul + plakat kuning */}
      <group position={[tromso[0], tromso[1], 0.008]}>
        <Datar z={0.0062} c={TINTA} deps={[]} isi={(p) => { cakram(p, 0, 0, 0.012); }} />
        <Datar z={0.0068} c="#fffaf0" deps={[]} isi={(p) => cincin(p, 0, 0, 0.0085, 0.003, 24)} />
        <Batang a={[0, 0, 0]} b={[0.012, 0.016, 0.045]} r={0.0022} c="#cfd3d8" metal={0.6} rough={0.3} />
        <Bola p={[0.0125, 0.0167, 0.048]} rad={0.012} c={MERAH} r={0.25} />
        <Bola p={[0.0095, 0.0205, 0.058]} rad={0.003} c="#ffd9d2" r={0.2} />
      </group>
      <Datar z={0.014} c={TINTA} deps={[]} isi={(p) => segmen(p, [tromso[0] + 0.012, tromso[1]], [tromso[0] + 0.11, tromso[1] - 0.012], 0.0028)} />
      <Plakat p={[tromso[0] + 0.195, tromso[1] - 0.016, 0.016]} t="TROMSØ" h={0.029} />

      {/* Svalbard: plakat + Longyearbyen */}
      <Datar z={0.0136} c={TINTA} deps={[]} isi={(p) => {
        const [x, y] = proy(15.6, 78.22); cakram(p, x, y, 0.0065);
        segmen(p, [sv[0] + 0.075, sv[1] + 0.04], [sv[0] + 0.14, sv[1] + 0.065], 0.0028);
      }} />
      <Datar z={0.0142} c={KUNING} deps={[]} isi={(p) => { const [x, y] = proy(15.6, 78.22); cakram(p, x, y, 0.0038); }} />
      <Plakat p={[sv[0] + 0.255, sv[1] + 0.1, 0.017]} t="SVALBARD" h={0.032} />

      {/* label 78° LU */}
      <Plakat p={[...proy(37, 78), 0.018]} t="78° LU" h={0.028} rot={0.37} />
      <Plakat p={[...proy(-9.5, 78), 0.018]} t="78° LU" h={0.025} rot={-0.4} />
      {/* angka lintang lain */}
      {[[60, -3.6], [65, -2], [70, -1], [75, 1]].map(([la, lo]) => {
        const [x, y] = proy(lo, la);
        return (
          <group key={la}>
            <Kotak p={[x, y, 0.0082]} s={[0.054, 0.022, 0.001]} c={KERTAS[2]} ud={TIPIS} />
            <Teks t={`${la}°`} p={[x, y, 0.0094]} h={0.014} c={TINTA_LAUT} />
          </group>
        );
      })}
      <Teks t="LINGKAR ARKTIK" p={[...proy(-8.5, 67.05), 0.0122]} h={0.0105} rot={-0.4} c="#1f4d6d" />

      {/* hiasan atlas */}
      <Paus x={proy(1, 72.4)[0]} y={proy(1, 72.4)[1] - 0.01} z={0.01} frame={frame} />
      <KapalLayar x={-0.34} y={-0.17} z={0.01} frame={frame} />
      <KapalLayar x={proy(42, 71.8)[0]} y={proy(42, 71.8)[1]} z={0.01} frame={frame + 17} s={0.68} />
      <BeruangKutub x={sv[0] - 0.15} y={sv[1] + 0.02} z={0.0125} />
      <MawarAngin x={-0.735} y={-0.31} z={0.01} r={0.12} frame={frame} />
    </group>
  );
};

/* ================= SISIPAN SVALBARD ================= */
const IN_X = -0.69, IN_Y = 0.355, IN_W = 0.49, IN_H = 0.55;
const proyIn = (lon, lat) => {
  const rho = 2 * Math.tan(((90 - lat) / 2) * D2R), d = (lon - 20) * D2R;
  const rho0 = 2 * Math.tan(((90 - 78.55) / 2) * D2R), s = 6.3;
  return [rho * Math.sin(d) * s, -(rho * Math.cos(d) - rho0) * s - 0.015];
};
const KOTAK_IN = [-IN_W / 2 + 0.008, IN_W / 2 - 0.008, -IN_H / 2 + 0.008, IN_H / 2 - 0.062];
const Sisipan = ({ frame }) => {
  const pantai = useMemo(() => garisPantai(SVALBARD, KOTAK_IN, proyIn), []);
  const kilap = Math.floor(frame / 4);
  const [lx, ly] = proyIn(15.6, 78.22);
  return (
    <group position={[IN_X, IN_Y, 0.014]}>
      <Kotak p={[0.008, -0.009, -0.009]} s={[IN_W + 0.012, IN_H + 0.012, 0.002]} c="#4a3420" op={0.3} />
      <Kotak p={[0, 0, -0.006]} s={[IN_W + 0.02, IN_H + 0.02, 0.012]} c={KERTAS[2]} ud={TIPIS} />
      <Kotak p={[0, 0, 0.0005]} s={[IN_W, IN_H, 0.002]} c={LAUT} ud={TIPIS} />
      {[[0.03, '#90c1e3', 0.0022], [0.016, '#6fa6cf', 0.0026]].map(([w, c, z]) => (
        <Datar key={z} z={z} c={c} deps={[]} isi={(p) => pantai.forEach((g) => garisPutus(p, g, w))} />
      ))}
      <Datar z={0.003} c="#4d7fa3" deps={[]} isi={(p) => {
        [76, 77, 79, 80, 81].forEach((la) => potongGaris(deret(121).map((i) => proyIn(-10 + i * 0.5, la)), KOTAK_IN).forEach((g) => garisPutus(p, g, 0.0014)));
        [5, 10, 15, 20, 25, 30, 35].forEach((lo) => potongGaris(deret(121).map((i) => proyIn(lo, 74 + i * 0.07)), KOTAK_IN).forEach((g) => garisPutus(p, g, 0.0014)));
      }} />
      <Darat daftar={SVALBARD} c="#e6f4fd" z={0.0015} tebal={0.007} kotak={KOTAK_IN} proyeksi={proyIn} />
      {/* gletser berlapis */}
      {[[1.1, '#c4e2f4', 0.0088], [0.8, '#ffffff', 0.0092]].map(([f, c, z]) => (
        <Datar key={z} z={z} c={c} deps={[]} isi={(p) => GLETSER.forEach(([lo, la, rx, ry], i) => poliIsi(p, deret(20).map((k) => {
          const a = (k / 20) * Math.PI * 2, g = (0.65 + acak(i * 31 + k) * 0.45) * f;
          return proyIn(lo + Math.cos(a) * rx * g, la + Math.sin(a) * ry * g);
        })))} />
      ))}
      <Datar z={0.0095} c="#2b6a99" deps={[]} isi={(p) => pantai.forEach((g) => garisPutus(p, g, 0.0022))} />
      {/* pegunungan runcing */}
      {[[12.3, 79.2], [13.8, 79.15], [15.2, 79.1], [16.8, 78.95], [17.8, 79.2], [15.0, 77.95], [16.2, 77.9], [17.2, 77.2], [16.2, 76.95],
        [14.9, 77.3], [13.4, 78.7], [14.6, 78.85], [18.2, 78.7], [16.9, 78.05], [23.4, 79.65], [22.8, 77.9], [11.2, 78.6]].map(([lo, la], i) => {
        const [x, y] = proyIn(lo, la);
        return (
          <group key={i} position={[x, y, 0.01 + (i % 3) * 0.0002]} scale={0.7 + acak(i + 8) * 0.4}>
            <Datar z={0} c="#7fb0d4" deps={[]} isi={(p) => tri(p, [-0.013, -0.007], [0.013, -0.007], [0.001, 0.014])} />
            <Datar z={0.0004} c="#ffffff" deps={[]} isi={(p) => poliIsi(p, [[-0.013, -0.007], [0.001, 0.014], [-0.001, 0.003], [0.001, -0.007]])} />
            <Datar z={0.0008} c="#50708c" deps={[]} isi={(p) => segmen(p, [0.001, 0.014], [0.013, -0.007], 0.0014)} />
          </group>
        );
      })}
      {/* kilau es */}
      {deret(18).map((i) => {
        const g = GLETSER[i % GLETSER.length];
        const [x, y] = proyIn(g[0] + (acak(i * 6) - 0.5) * g[2], g[1] + (acak(i * 6 + 1) - 0.5) * g[3]);
        const s = Math.max(0.05, Math.sin((kilap + i * 5) * 0.55));
        return (
          <group key={i} position={[x, y, 0.0115]} scale={s}>
            <Datar z={0} c="#ffffff" e="#d8f2ff" ei={0.9} deps={[]} isi={(p) => {
              poliIsi(p, [[-0.009, 0], [-0.0014, 0.0014], [0, 0.009], [0.0014, 0.0014], [0.009, 0], [0.0014, -0.0014], [0, -0.009], [-0.0014, -0.0014]]);
            }} />
          </group>
        );
      })}
      {/* garis 78° LU di sisipan */}
      <Datar z={0.012} c={MERAH} deps={[]} isi={(p) => potongGaris(deret(241).map((i) => proyIn(-10 + i * 0.25, 78)), KOTAK_IN)
        .forEach((g) => garisPutus(p, g, 0.0048, 0.025, 0.008))} />
      <Plakat p={[0.17, proyIn(29, 78)[1] - 0.005, 0.017]} t="78° LU" h={0.019} rot={0.13} />
      {/* permukiman */}
      <Datar z={0.0125} c={TINTA} deps={[]} isi={(p) => [[15.6, 78.22], [11.93, 78.92], [14.2, 78.06], [15.55, 77.0]].forEach(([lo, la]) => {
        const [x, y] = proyIn(lo, la); cakram(p, x, y, 0.0058);
      })} />
      <Datar z={0.013} c={KUNING} deps={[]} isi={(p) => [[15.6, 78.22], [11.93, 78.92], [14.2, 78.06], [15.55, 77.0]].forEach(([lo, la]) => {
        const [x, y] = proyIn(lo, la); cakram(p, x, y, 0.0033);
      })} />
      <Datar z={0.0118} c={TINTA} deps={[]} isi={(p) => segmen(p, [lx, ly], [-0.11, -0.17], 0.002)} />
      <Plakat p={[-0.102, -0.18, 0.016]} t="LONGYEARBYEN" h={0.0145} />
      <Datar z={0.0128} c={TINTA} deps={[]} isi={(p) => {
        const label = (t, lo, la, h, dx = 0, dy = 0) => { const [x, y] = proyIn(lo, la); tulis(p, t, x + dx, y + dy, h); };
        label('NY-ÅLESUND', 11.93, 78.92, 0.0105, 0.016, 0.019);
        label('SPITSBERGEN', 16.2, 78.84, 0.0125, 0.012, 0);
        label('NORDAUSTLANDET', 22.5, 79.85, 0.0095, 0, 0);
        label('EDGEØYA', 23, 77.5, 0.0105, 0.02, -0.004);
      }} />
      <BeruangKutub x={0.15} y={0.0} z={0.0135} s={0.95} />
      <KapalLayar x={-0.165} y={-0.085} z={0.012} frame={frame + 31} s={0.62} />
      {/* skala sisipan */}
      <group position={[0.1, -0.222, 0.012]}>
        {deret(4).map((i) => <Kotak key={i} p={[-0.045 + i * 0.03, 0, 0]} s={[0.03, 0.008, 0.002]} c={i % 2 ? '#fffaf0' : TINTA} ud={TIPIS} />)}
        <Teks t="0" p={[-0.06, 0.016, 0.002]} h={0.01} />
        <Teks t="200 KM" p={[0.062, 0.016, 0.002]} h={0.01} />
      </group>
      {/* pita judul */}
      <Kotak p={[0, IN_H / 2 - 0.031, 0.01]} s={[IN_W, 0.058, 0.006]} c={KERTAS[0]} ud={TIPIS} />
      <Teks t="SVALBARD" p={[0, IN_H / 2 - 0.023, 0.0137]} h={0.026} serif w={0.0038} />
      <Teks t="KEPULAUAN · NORWEGIA" p={[0, IN_H / 2 - 0.049, 0.0137]} h={0.0095} c="#7a4a28" />
      {/* bingkai ganda sisipan */}
      <Datar z={0.0145} c={TINTA} deps={[]} isi={(p) => {
        const bingkai = (a, b, w) => garisPutus(p, [[-a, -b], [a, -b], [a, b], [-a, b], [-a, -b]], w);
        bingkai(IN_W / 2, IN_H / 2, 0.005); bingkai(IN_W / 2 - 0.008, IN_H / 2 - 0.008, 0.0016);
        segmen(p, [-IN_W / 2, IN_H / 2 - 0.062], [IN_W / 2, IN_H / 2 - 0.062], 0.003);
      }} />
      {[-1, 1].flatMap((a) => [-1, 1].map((b) => (
        <group key={`${a}${b}`} position={[a * (IN_W / 2 + 0.001), b * (IN_H / 2 + 0.001), 0.016]}>
          <Sil p={[0, 0, 0]} rt={0.0115} h={0.006} c={KUNINGAN[0]} m={0.5} r={0.3} rot={[Math.PI / 2, 0, 0]} />
          <Bola p={[0, 0, 0.004]} rad={0.006} c={KUNINGAN[1]} m={0.5} r={0.25} />
        </group>
      )))}
    </group>
  );
};

/* ================= kartus judul, legenda, skala ================= */
const Kartus = () => (
  <group position={[0.7, 0.485, 0.019]}>
    <Kotak p={[0.008, -0.009, -0.007]} s={[0.43, 0.24, 0.002]} c="#4a3420" op={0.3} />
    <Kotak p={[0, 0, 0]} s={[0.43, 0.24, 0.01]} c={KERTAS[0]} ud={TIPIS} />
    {/* gulungan di sisi */}
    {[-1, 1].map((s) => (
      <group key={s} position={[s * 0.218, 0, 0.004]}>
        <Sil p={[0, 0, 0]} rt={0.016} h={0.252} c={KERTAS[1]} />
        {[-1, 1].map((t) => (
          <group key={t}>
            <Torus p={[0, t * 0.128, 0]} R={0.01} t={0.0045} c={KERTAS[3]} rot={[Math.PI / 2, 0, 0]} />
            <Bola p={[0, t * 0.133, 0]} rad={0.007} c={KUNINGAN[2]} m={0.5} r={0.3} />
          </group>
        ))}
      </group>
    ))}
    <Datar z={0.006} c="#7a4a28" deps={[]} isi={(p) => {
      const b = (a, c, w) => garisPutus(p, [[-a, -c], [a, -c], [a, c], [-a, c], [-a, -c]], w);
      b(0.19, 0.106, 0.004); b(0.181, 0.097, 0.0014);
      [-1, 1].forEach((s) => {
        cincin(p, s * 0.16, -0.043, 0.008, 0.002, 20); segmen(p, [-0.12, -0.043], [0.12, -0.043], 0.002);
        tri(p, [s * 0.145, -0.043], [s * 0.125, -0.036], [s * 0.125, -0.05]);
      });
    }} />
    <Teks t="PETA NEGERI" p={[0, 0.071, 0.0062]} h={0.019} c="#7a4a28" spasi={0.45} />
    <Teks t="UTARA" p={[0, 0.025, 0.0062]} h={0.05} serif w={0.0075} spasi={0.5} />
    <Teks t="SKANDINAVIA · SVALBARD" p={[0, -0.022, 0.0062]} h={0.0142} />
    <Teks t="LAUT NORWEGIA" p={[0, -0.065, 0.0062]} h={0.015} c={TINTA_LAUT} />
    <Teks t="ATLAS SAMUDRA RAYA · 1896" p={[0, -0.087, 0.0062]} h={0.0092} c="#7a4a28" />
  </group>
);
const Legenda = () => (
  <group position={[0.745, -0.47, 0.018]}>
    <Kotak p={[0.007, -0.008, -0.006]} s={[0.34, 0.27, 0.002]} c="#4a3420" op={0.3} />
    <Kotak p={[0, 0, 0]} s={[0.34, 0.27, 0.008]} c={KERTAS[0]} ud={TIPIS} />
    <Datar z={0.0048} c={TINTA} deps={[]} isi={(p) => {
      garisPutus(p, [[-0.16, -0.125], [0.16, -0.125], [0.16, 0.125], [-0.16, 0.125], [-0.16, -0.125]], 0.0032);
      segmen(p, [-0.14, 0.078], [0.14, 0.078], 0.0018);
    }} />
    <Teks t="KETERANGAN" p={[0, 0.101, 0.0052]} h={0.02} serif />
    {[['DARATAN', '#f4dfab'], ['LAUT', LAUT], ['ES GLETSER', '#eef9ff']].map(([t, c], i) => (
      <group key={t} position={[0, 0.052 - i * 0.033, 0.006]}>
        <Kotak p={[-0.115, 0, 0]} s={[0.04, 0.022, 0.003]} c={c} ud={TIPIS} />
        <Datar z={0.002} c={TINTA} deps={[]} isi={(p) => garisPutus(p, [[-0.135, -0.011], [-0.095, -0.011], [-0.095, 0.011], [-0.135, 0.011], [-0.135, -0.011]], 0.002)} />
        <Teks t={t} p={[-0.075 + lebarTeks(t, 0.0135) / 2, 0, 0.001]} h={0.0135} />
      </group>
    ))}
    {['GARIS 78° LU', 'RUTE UDARA', 'BATAS NEGARA'].map((t, i) => (
      <group key={t} position={[0, -0.047 - i * 0.03, 0.0055]}>
        <Datar z={0} c={[MERAH, '#8a2f6b', '#a2452e'][i]} deps={[]} isi={(p) => garisPutus(p, [[-0.136, 0], [-0.092, 0]], 0.0055 - i * 0.001, 0.013, 0.005)} />
        <Teks t={t} p={[-0.075 + lebarTeks(t, 0.0135) / 2, 0, 0.001]} h={0.0135} />
      </group>
    ))}
  </group>
);
const SkalaBatang = () => (
  <group position={[-0.7, -0.555, 0.016]}>
    <Kotak p={[0, 0.002, -0.004]} s={[0.38, 0.09, 0.006]} c={KERTAS[0]} ud={TIPIS} />
    <Teks t="SKALA KILOMETER" p={[0, 0.029, 0.0005]} h={0.0125} />
    {deret(6).map((i) => (
      <group key={i}>
        <Kotak p={[-0.125 + i * 0.05, 0.005, 0]} s={[0.05, 0.008, 0.002]} c={i % 2 ? '#fffaf0' : TINTA} ud={TIPIS} />
        <Kotak p={[-0.125 + i * 0.05, -0.003, 0]} s={[0.05, 0.008, 0.002]} c={i % 2 ? TINTA : '#fffaf0'} ud={TIPIS} />
      </group>
    ))}
    {['0', '500', '1000'].map((t, i) => <Teks key={t} t={t} p={[-0.15 + i * 0.15, -0.024, 0.0005]} h={0.0115} />)}
  </group>
);

/* ================= kertas: tepi sobek, penuaan, lipatan ================= */
const geoKertas = () => {
  const t = [];
  const sisi = (ax, ay, bx, by, n, benih) => deret(n).forEach((i) => {
    const f = i / n, ujung = i === 0 ? 0 : 1;
    let k = (acak(benih + i) - 0.5) * 0.009 * ujung;
    if (acak(benih * 3 + i * 7) > 0.93) k -= 0.014;
    const nx = (by - ay), ny = -(bx - ax), L = Math.hypot(nx, ny);
    t.push(new THREE.Vector2(ax + (bx - ax) * f + (nx / L) * k, ay + (by - ay) * f + (ny / L) * k));
  });
  const a = LEBAR / 2, b = TINGGI / 2;
  sisi(-a, -b, a, -b, 70, 11); sisi(a, -b, a, b, 50, 211); sisi(a, b, -a, b, 70, 411); sisi(-a, b, -a, -b, 50, 611);
  return new THREE.ExtrudeGeometry(new THREE.Shape(t), { depth: 0.006, bevelEnabled: false });
};
const Lembar = () => {
  const g = useMemo(geoKertas, []);
  return (
    <group>
      <mesh geometry={g} position={[0, 0, -0.006]} userData={TIPIS}><M c={KERTAS[0]} r={0.92} /></mesh>
      {/* penguningan tepi bertingkat */}
      {[[0.012, KERTAS[4]], [0.026, KERTAS[3]], [0.044, KERTAS[3]]].map(([w, c], i) => (
        <Datar key={i} z={0.0004 + i * 0.0001} c={c} op={0.32 - i * 0.07} deps={[]} isi={(p) => {
          const a = LEBAR / 2 - 0.006, b = TINGGI / 2 - 0.006;
          quad(p, [-a, b - w], [a, b - w], [a, b], [-a, b]); quad(p, [-a, -b], [a, -b], [a, -b + w], [-a, -b + w]);
          quad(p, [-a, -b + w], [-a + w, -b + w], [-a + w, b - w], [-a, b - w]); quad(p, [a - w, -b + w], [a, -b + w], [a, b - w], [a - w, b - w]);
        }} />
      ))}
      {/* serat kertas di margin */}
      <Datar z={0.0009} c="#a8875a" deps={[]} isi={(p) => deret(320).forEach((i) => {
        const atas = i % 4;
        const x = atas < 2 ? (acak(i) - 0.5) * (LEBAR - 0.03) : (atas === 2 ? -1 : 1) * (NW / 2 + 0.012 + acak(i) * 0.028);
        const y = atas < 2 ? (atas === 0 ? -1 : 1) * (NH / 2 + 0.012 + acak(i + 1) * 0.028) : (acak(i + 1) - 0.5) * (TINGGI - 0.03);
        segmen(p, [x, y], [x + (acak(i + 2) - 0.5) * 0.016, y + (acak(i + 3) - 0.5) * 0.008], 0.0009);
      })} />
    </group>
  );
};
/* bingkai derajat belang di tepi peta */
const TepiDerajat = () => (
  <group>
    <Datar z={0.022} c={KERTAS[2]} deps={[]} isi={(p) => {
      const a = NW / 2, b = NH / 2, w = 0.02;
      quad(p, [-a - w, b], [a + w, b], [a + w, b + w], [-a - w, b + w]); quad(p, [-a - w, -b - w], [a + w, -b - w], [a + w, -b], [-a - w, -b]);
      quad(p, [-a - w, -b], [-a, -b], [-a, b], [-a - w, b]); quad(p, [a, -b], [a + w, -b], [a + w, b], [a, b]);
    }} />
    <Datar z={0.0226} c={TINTA} deps={[]} isi={(p) => {
      const a = NW / 2, b = NH / 2, w = 0.02;
      const kot = (x0, y0, x1, y1) => quad(p, [x0, y0], [x1, y0], [x1, y1], [x0, y1]);
      for (let i = 0; i < 38; i += 2) { const x = -a + (i * NW) / 38; kot(x, b + 0.005, x + NW / 38, b + 0.015); kot(x + NW / 38, -b - 0.015, x + (2 * NW) / 38, -b - 0.005); }
      for (let i = 0; i < 26; i += 2) { const y = -b + (i * NH) / 26; kot(-a - 0.015, y, -a - 0.005, y + NH / 26); kot(a + 0.005, y + NH / 26, a + 0.015, y + (2 * NH) / 26); }
      [[0, 0.0035], [w, 0.0045], [w + 0.01, 0.0016]].forEach(([d, l]) => garisPutus(p,
        [[-a - d, -b - d], [a + d, -b - d], [a + d, b + d], [-a - d, b + d], [-a - d, -b - d]], l));
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => { cakram(p, s * (a + 0.01), t * (b + 0.01), 0.009); }));
    }} />
    {/* angka bujur & lintang di margin */}
    <Datar z={0.0015} c={TINTA} deps={[]} isi={(p) => {
      [['30° BB', -0.66], ['15° BB', -0.4], ['0°', -0.19], ['15° BT', 0], ['30° BT', 0.19], ['45° BT', 0.4], ['60° BT', 0.66]]
        .forEach(([t, x]) => tulis(p, t, x, -NH / 2 - 0.037, 0.0125));
      [['80°', 0.567], ['75°', 0.33], ['70°', 0.1], ['65°', -0.14], ['60°', -0.39]].forEach(([t, y]) => {
        tulis(p, t, -NW / 2 - 0.036, y, 0.011, { rot: Math.PI / 2 }); tulis(p, t, NW / 2 + 0.036, y, 0.011, { rot: -Math.PI / 2 });
      });
      tulis(p, 'LEMBAR VII · PROYEKSI STEREOGRAFIK KUTUB', 0.5, NH / 2 + 0.038, 0.0115);
      tulis(p, 'JURU PETA: R. LINTANG', -0.62, NH / 2 + 0.038, 0.0115);
    }} />
  </group>
);
const Penuaan = () => (
  <group>
    {/* bercak foxing */}
    {deret(80).map((i) => {
      const x = (acak(i * 13 + 2) - 0.5) * (LEBAR - 0.07), y = (acak(i * 13 + 3) - 0.5) * (TINGGI - 0.07);
      const tepi = Math.max(Math.abs(x) / (LEBAR / 2), Math.abs(y) / (TINGGI / 2));
      const r = (0.002 + acak(i + 77) * 0.007) * (0.5 + tepi);
      return <Datar key={i} z={0.0232 + (i % 5) * 0.00005} c={['#9a6a35', '#7d5128', '#b08448'][i % 3]} op={0.14 + acak(i + 5) * 0.2} deps={[]}
        isi={(p) => cakram(p, x, y, r, r * 0.85, 10, i + 1)} />;
    })}
    {/* noda cangkir */}
    <Datar z={0.0236} c="#8a5a28" op={0.28} deps={[]} isi={(p) => { cincin(p, 0.35, -0.54, 0.062, 0.006, 40, 0.3, 5.4); cincin(p, 0.356, -0.536, 0.056, 0.002, 40, 1.4, 4.2); }} />
    {/* bekas lipatan: pasangan garis gelap + terang */}
    {[[-0.5, 0], [0.012, 0], [0.5, 0], [0, 0.235], [0, -0.23]].map(([x, y], i) => (
      <group key={i}>
        <Kotak p={[x, y, 0.0238]} s={[i < 3 ? 0.0028 : LEBAR - 0.03, i < 3 ? TINGGI - 0.03 : 0.0028, 0.0004]} c="#6e5030" op={0.2} />
        <Kotak p={[x + (i < 3 ? 0.004 : 0), y - (i < 3 ? 0 : 0.004), 0.0239]} s={[i < 3 ? 0.004 : LEBAR - 0.03, i < 3 ? TINGGI - 0.03 : 0.004, 0.0004]} c="#fff8e4" op={0.3} />
      </group>
    ))}
    {/* retakan & sobekan di persilangan lipatan */}
    <Datar z={0.0242} c="#6b4a2a" op={0.55} deps={[]} isi={(p) => {
      [[-0.5, 0.235], [0.5, -0.23], [0.012, -0.23], [0.5, 0.235], [-0.5, -0.23]].forEach(([x, y], i) => deret(3).forEach((k) => {
        const a = acak(i * 9 + k) * Math.PI * 2;
        garisPutus(p, [[x, y], [x + Math.cos(a) * 0.012, y + Math.sin(a) * 0.012], [x + Math.cos(a + 0.4) * 0.024, y + Math.sin(a + 0.4) * 0.024]], 0.0015);
      }));
    }} />
    {/* selotip tambalan */}
    {[[-0.99, -0.2, 1.5], [-0.22, 0.69, 0.05], [0.995, 0.11, 1.62]].map(([x, y, rot], i) => (
      <group key={i} position={[x, y, 0.0252]} rotation={[0, 0, rot]}>
        <Kotak p={[0, 0, 0]} s={[0.12, 0.04, 0.001]} c="#d9b766" r={0.3} op={0.55} />
        {deret(5).map((k) => <Kotak key={k} p={[-0.058, -0.016 + k * 0.008, 0]} s={[0.006 + (k % 2) * 0.006, 0.006, 0.001]} c="#d9b766" op={0.55} />)}
      </group>
    ))}
  </group>
);

/* ================= BINGKAI KAYU ================= */
const FW = 0.075;                       // lebar bilah bingkai
const OX = LEBAR / 2 - 0.012 + FW;      // setengah lebar luar
const OY = TINGGI / 2 - 0.012 + FW;     // setengah tinggi luar
const geoBilah = (pjg, lebar, dalam, bevel) => {
  const s = new THREE.Shape();
  const a = pjg / 2 - bevel, b = lebar / 2 - bevel;
  s.moveTo(-a, b); s.lineTo(a, b); s.lineTo(a - lebar + bevel * 2, -b); s.lineTo(-a + lebar - bevel * 2, -b); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: dalam, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
  return g;
};
const Bilah = ({ pjg, p, rot, i }) => {
  const luar = useMemo(() => geoBilah(pjg, FW, 0.042, 0.008), [pjg]);
  return (
    <group position={p} rotation={[0, 0, rot]}>
      <mesh geometry={luar} position={[0, 0, -0.016]}><M c={KAYU[i % 2 ? 0 : 4]} r={0.5} /></mesh>
      {/* lis manik-manik dalam & alur luar */}
      <Batang a={[-pjg / 2 + FW - 0.006, -FW / 2 + 0.01, 0.036]} b={[pjg / 2 - FW + 0.006, -FW / 2 + 0.01, 0.036]} r={0.0075} c={KUNINGAN[2]} metal={0.45} rough={0.35} />
      <Batang a={[-pjg / 2 + 0.022, FW / 2 - 0.016, 0.033]} b={[pjg / 2 - 0.022, FW / 2 - 0.016, 0.033]} r={0.006} c={KAYU[3]} />
      {/* serat kayu */}
      {deret(Math.round(pjg * 22)).map((k) => {
        const x = (acak(i * 100 + k) - 0.5) * (pjg - FW * 2.4), y = -0.012 + acak(i * 100 + k + 40) * 0.025;
        return <Kotak key={k} p={[x, y, 0.0344 + (k % 3) * 0.0001]} s={[0.03 + acak(k + i) * 0.1, 0.0018 + acak(k) * 0.0016, 0.0006]}
          c={[KAYU[3], KAYU[2], KAYU[1], KAYU[5]][k % 4]} ud={TIPIS} />;
      })}
      {/* paku hias */}
      {deret(Math.round(pjg / 0.19)).map((k, _, a) => (
        <Bola key={k} p={[-pjg / 2 + 0.16 + (k * (pjg - 0.32)) / (a.length - 1), 0.004, 0.035]} rad={0.0055} sk={[1, 1, 0.55]} c={KUNINGAN[3]} m={0.6} r={0.3} />
      ))}
    </group>
  );
};
const SudutKuningan = ({ s, t }) => {
  const g = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.lineTo(0.15, 0); sh.quadraticCurveTo(0.13, 0.05, 0.085, 0.052); sh.quadraticCurveTo(0.055, 0.055, 0.052, 0.085);
    sh.quadraticCurveTo(0.05, 0.13, 0, 0.15); sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 });
  }, []);
  return (
    <group position={[s * (OX + 0.002), t * (OY + 0.002), 0.037]} scale={[-s, -t, 1]}>
      <mesh geometry={g}><meshStandardMaterial color={KUNINGAN[0]} roughness={0.32} metalness={0.5} emissive="#3a2a06" emissiveIntensity={0.35} side={THREE.DoubleSide} /></mesh>
      {[[0.022, 0.022], [0.11, 0.02], [0.02, 0.11]].map(([x, y], i) => (
        <group key={i} position={[x, y, 0.01]}>
          <Sil p={[0, 0, 0]} rt={0.009} h={0.006} c={KUNINGAN[1]} m={0.6} r={0.25} rot={[Math.PI / 2, 0, 0]} />
          <Kotak p={[0, 0, 0.0034]} s={[0.012, 0.0022, 0.001]} c={KUNINGAN[3]} rot={[0, 0, i * 1.1]} />
        </group>
      ))}
      <Torus p={[0.045, 0.045, 0.009]} R={0.016} t={0.0028} c={KUNINGAN[3]} m={0.5} r={0.35} />
    </group>
  );
};
const Bingkai = () => (
  <group>
    <Bilah pjg={OX * 2} p={[0, OY - FW / 2, 0]} rot={0} i={0} />
    <Bilah pjg={OY * 2} p={[OX - FW / 2, 0, 0]} rot={-Math.PI / 2} i={1} />
    <Bilah pjg={OX * 2} p={[0, -OY + FW / 2, 0]} rot={Math.PI} i={2} />
    <Bilah pjg={OY * 2} p={[-OX + FW / 2, 0, 0]} rot={Math.PI / 2} i={3} />
    {[-1, 1].flatMap((s) => [-1, 1].map((t) => <SudutKuningan key={`${s}${t}`} s={s} t={t} />))}
    {/* celah miter */}
    {[-1, 1].flatMap((s) => [-1, 1].map((t) => (
      <Kotak key={`m${s}${t}`} p={[s * (OX - FW / 2), t * (OY - FW / 2), 0.0345]} s={[0.1, 0.002, 0.001]} c={KAYU[3]} rot={[0, 0, s * t * Math.PI / 4]} ud={TIPIS} />
    )))}
    {/* paku payung penahan lembar */}
    {[[-0.987, 0.692], [0, 0.696], [0.987, 0.692], [-0.987, -0.692], [0.987, -0.692]].map(([x, y], i) => (
      <group key={i} position={[x, y, 0.024]}>
        <Sil p={[0, 0, 0]} rt={0.012} h={0.004} c={KUNINGAN[2]} m={0.5} r={0.3} rot={[Math.PI / 2, 0, 0]} />
        <Bola p={[0, 0, 0.002]} rad={0.008} sk={[1, 1, 0.65]} c={i % 2 ? MERAH : KUNINGAN[1]} m={0.35} r={0.28} />
      </group>
    ))}
  </group>
);

/* ================= sisi belakang papan ================= */
const Belakang = () => (
  <group>
    {/* papan alas dari bilah vertikal */}
    {deret(14).map((i) => {
      const w = (LEBAR - 0.01) / 14;
      return (
        <group key={i} position={[-LEBAR / 2 + 0.005 + w * (i + 0.5), 0, -0.016]}>
          <Kotak p={[0, 0, 0]} s={[w - 0.004, TINGGI - 0.01, 0.018]} c={['#a8784a', '#97683d', '#b48557', '#8d6038'][i % 4]} r={0.85} />
          {deret(9).map((k) => (
            <Kotak key={k} p={[(acak(i * 20 + k) - 0.5) * (w - 0.025), (acak(i * 20 + k + 7) - 0.5) * 1.2, -0.0093]}
              s={[0.0025, 0.04 + acak(i + k) * 0.16, 0.0008]} c={k % 2 ? '#6e4a2a' : '#c2976a'} ud={TIPIS} />
          ))}
          {i % 3 === 1 ? <Sil p={[0.01, (acak(i) - 0.5) * 0.8, -0.0094]} rt={0.012} h={0.001} c="#5e3c20" rot={[Math.PI / 2, 0, 0]} /> : null}
        </group>
      );
    })}
    {/* rangka penguat */}
    {[[0, 0.62, 1.98, 0.08, 0], [0, -0.62, 1.98, 0.08, 0], [0, 0.0, 1.98, 0.07, 0]].map(([x, y, w, h], i) => (
      <Kotak key={i} p={[x, y, -0.04]} s={[w, h, 0.03]} c={KAYU[i % 3]} r={0.65} />
    ))}
    {[-0.95, 0.95].map((x) => <Kotak key={x} p={[x, 0, -0.0402]} s={[0.075, 1.16, 0.029]} c={KAYU[4]} r={0.65} />)}
    <Batang a={[-0.9, -0.57, -0.036]} b={[-0.05, -0.04, -0.036]} l={0.06} t={0.018} c={KAYU[2]} />
    <Batang a={[0.9, -0.57, -0.036]} b={[0.05, -0.04, -0.036]} l={0.06} t={0.018} c={KAYU[2]} />
    {/* sekrup */}
    {[-0.95, -0.62, -0.31, 0, 0.31, 0.62, 0.95].flatMap((x) => [-0.62, 0, 0.62].map((y) => (
      <group key={`${x}${y}`} position={[x, y, -0.057]}>
        <Sil p={[0, 0, 0]} rt={0.01} h={0.004} c={BESI[1]} m={0.5} r={0.4} rot={[Math.PI / 2, 0, 0]} />
        <Kotak p={[0, 0, -0.0025]} s={[0.014, 0.0026, 0.001]} c={BESI[2]} rot={[0, 0, acak(x * 7 + y) * 3]} />
      </group>
    )))}
    {/* kawat gantung & mata sekrup */}
    {[-0.7, 0.7].map((x) => <Torus key={x} p={[x, 0.45, -0.045]} R={0.022} t={0.005} c={KUNINGAN[2]} m={0.5} r={0.35} />)}
    <Tali titik={[[-0.7, 0.45, -0.052], [-0.3, 0.52, -0.058], [0, 0.54, -0.06], [0.3, 0.52, -0.058], [0.7, 0.45, -0.052]]} r={0.0035} c={BESI[0]} />
    {/* label arsip (menghadap -Z) */}
    <group position={[0.42, 0.31, -0.0272]} rotation={[0, Math.PI, 0]}>
      <Kotak p={[0, 0, 0]} s={[0.5, 0.25, 0.003]} c={KERTAS[2]} ud={TIPIS} />
      <Datar z={0.0022} c={TINTA} deps={[]} isi={(p) => {
        garisPutus(p, [[-0.235, -0.11], [0.235, -0.11], [0.235, 0.11], [-0.235, 0.11], [-0.235, -0.11]], 0.004);
        tulis(p, 'ARSIP KARTOGRAFI', 0, 0.072, 0.027, { serif: true });
        tulis(p, 'NUSA LINTANG', 0, 0.03, 0.022);
        segmen(p, [-0.2, 0.008], [0.2, 0.008], 0.002);
        tulis(p, 'NO. 078 - SVALBARD', 0, -0.028, 0.018);
        tulis(p, 'JANGAN DILIPAT', 0, -0.07, 0.018);
      }} />
    </group>
    <group position={[-0.5, -0.31, -0.0272]} rotation={[0, Math.PI, 0.09]}>
      <Datar z={0.0015} c={MERAH} deps={[]} isi={(p) => {
        cincin(p, 0, 0, 0.11, 0.006); cincin(p, 0, 0, 0.092, 0.0025);
        tulis(p, 'EKSPEDISI', 0, 0.025, 0.018); tulis(p, 'ARKTIK', 0, -0.018, 0.022);
        segmen(p, [-0.06, -0.045], [0.06, -0.045], 0.003);
      }} />
    </group>
  </group>
);

/* ================= lampu lukisan kuningan ================= */
const LampuPeta = ({ frame }) => {
  const kedip = 1 + Math.sin(frame / 3.1) * 0.06 + Math.sin(frame / 7.7) * 0.05;
  return (
    <group position={[0, OY, 0]}>
      <Kotak p={[0, -0.012, 0.045]} s={[0.2, 0.045, 0.016]} c={KUNINGAN[2]} m={0.5} r={0.3} />
      {[-0.075, 0.075].map((x) => (
        <group key={x}>
          <Bola p={[x, -0.012, 0.056]} rad={0.007} c={KUNINGAN[1]} m={0.6} r={0.25} />
          <Tali titik={[[x, -0.01, 0.05], [x, 0.075, 0.075], [x, 0.11, 0.13], [x, 0.092, 0.17]]} r={0.007} c={KUNINGAN[0]} seg={24} />
        </group>
      ))}
      <group position={[0, 0.092, 0.175]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.034, 0.034, 0.62, 32, 1, true, Math.PI * 0.85, Math.PI * 1.45]} />
          <meshStandardMaterial color={KUNINGAN[0]} roughness={0.3} metalness={0.5} emissive="#3a2a06" emissiveIntensity={0.35} side={THREE.DoubleSide} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.314, 0, 0]}>
            <Sil p={[0, 0, 0]} rt={0.037} h={0.014} c={KUNINGAN[2]} m={0.5} r={0.3} rot={[0, 0, Math.PI / 2]} />
            <Bola p={[s * 0.014, 0, 0]} rad={0.013} c={KUNINGAN[1]} m={0.6} r={0.25} />
          </group>
        ))}
        {[-0.2, 0, 0.2].map((x) => <Torus key={x} p={[x, 0, 0]} R={0.0345} t={0.0035} c={KUNINGAN[3]} m={0.5} r={0.35} rot={[0, Math.PI / 2, 0]} />)}
        <Sil p={[0, -0.008, 0]} rt={0.014} h={0.54} c="#fff3c2" e="#ffd878" ei={1.2 * kedip} rot={[0, 0, Math.PI / 2]} />
      </group>
      <pointLight position={[0, 0.02, 0.3]} intensity={0.22 * kedip} distance={1.6} decay={2} color="#ffd69a" />
    </group>
  );
};

/* ================= papan peta lengkap ================= */
const Papan = ({ frame }) => (
  <group>
    <Belakang />
    <Lembar />
    <PetaUtama frame={frame} />
    <TepiDerajat />
    <Sisipan frame={frame} />
    <Kartus />
    <Legenda />
    <SkalaBatang />
    {/* garis penunjuk sisipan -> posisi Svalbard */}
    <Datar z={0.0215} c={MERAH} deps={[]} isi={(p) => {
      const [x, y] = proy(18.5, 78.7);
      const bx = IN_X + IN_W / 2 + 0.01;
      garisPutus(p, [[bx, IN_Y + IN_H / 2 - 0.03], [x - 0.075, y + 0.075]], 0.0026, 0.012, 0.007);
      garisPutus(p, [[bx, IN_Y - IN_H / 2 + 0.07], [x - 0.085, y - 0.065]], 0.0026, 0.012, 0.007);
      garisPutus(p, [[x - 0.085, y - 0.075], [x + 0.095, y - 0.075], [x + 0.095, y + 0.085], [x - 0.085, y + 0.085], [x - 0.085, y - 0.075]], 0.003);
    }} />
    <Penuaan />
    <Bingkai />
    <LampuPeta frame={frame} />
    {/* label inventaris bertali yang berayun di sudut */}
    <group position={[OX - 0.035, OY - 0.11, 0.075]} rotation={[0, 0, Math.sin(frame / 12) * 0.14]}>
      <Bola p={[0, 0, -0.01]} rad={0.012} c={KUNINGAN[1]} m={0.6} r={0.25} />
      <Tali titik={[[0, 0, 0], [0.018, -0.07, 0.004], [0.004, -0.14, 0]]} r={0.0028} c="#a8323a" seg={20} />
      <group position={[0.004, -0.2, 0]} rotation={[0, Math.sin(frame / 17) * 0.25, 0.05]}>
        <Kotak p={[0, 0, 0]} s={[0.11, 0.13, 0.006]} c={KUNING} r={0.7} />
        <Torus p={[0, 0.048, 0.0035]} R={0.0075} t={0.0022} c={KUNINGAN[3]} m={0.5} />
        <Teks t="ARKTIK" p={[0, 0.014, 0.0042]} h={0.018} />
        <Teks t="NO. 78" p={[0, -0.018, 0.0042]} h={0.017} />
        <Teks t="UTARA" p={[0, -0.046, 0.0042]} h={0.012} c={MERAH} />
      </group>
    </group>
  </group>
);

/* ================= KUDA-KUDA ================= */
const KakiKayu = ({ a, b, l, t, i }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = new THREE.Vector3().subVectors(vb, va);
  const L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (
    <group position={va.clone().add(vb).multiplyScalar(0.5).toArray()} quaternion={q}>
      <Kotak p={[0, 0, 0]} s={[l, L, t]} c={KAYU[i % 3]} r={0.6} />
      {[-1, 1].map((s) => <Batang key={s} a={[s * l / 2, -L / 2, t / 2]} b={[s * l / 2, L / 2, t / 2]} r={0.007} c={KAYU[2]} />)}
      {deret(26).map((k) => (
        <Kotak key={k} p={[(acak(i * 50 + k) - 0.5) * (l - 0.018), (acak(i * 50 + k + 3) - 0.5) * (L - 0.2), t / 2 + 0.0005 + (k % 3) * 0.0001]}
          s={[0.002 + acak(k) * 0.002, 0.03 + acak(k + i) * 0.13, 0.0006]} c={[KAYU[3], KAYU[5], KAYU[1]][k % 3]} ud={TIPIS} />
      ))}
      {/* sepatu kuningan + alas karet */}
      <Kotak p={[0, -L / 2 + 0.055, 0]} s={[l + 0.012, 0.09, t + 0.012]} c={KUNINGAN[2]} m={0.5} r={0.32} />
      {[0.03, 0.082].map((y) => <Kotak key={y} p={[0, -L / 2 + y, 0]} s={[l + 0.018, 0.007, t + 0.018]} c={KUNINGAN[3]} m={0.5} r={0.35} />)}
      <Kotak p={[0, -L / 2 + 0.008, 0]} s={[l + 0.006, 0.016, t + 0.006]} c="#2a2624" r={0.9} />
      {[-0.018, 0.018].map((x) => <Bola key={x} p={[x, -L / 2 + 0.056, t / 2 + 0.007]} rad={0.0055} c={KUNINGAN[1]} m={0.6} r={0.25} />)}
    </group>
  );
};
const BautKupu = ({ p }) => (
  <group position={p}>
    <Sil p={[0, 0, 0]} rt={0.024} h={0.008} c={KUNINGAN[3]} m={0.5} r={0.35} rot={[Math.PI / 2, 0, 0]} />
    <Sil p={[0, 0, 0.012]} rt={0.011} h={0.022} c={KUNINGAN[0]} m={0.55} r={0.3} rot={[Math.PI / 2, 0, 0]} />
    {[-1, 1].map((s) => <Bola key={s} p={[s * 0.018, 0, 0.022]} rad={0.014} sk={[1.2, 0.85, 0.4]} c={KUNINGAN[1]} m={0.55} r={0.28} />)}
  </group>
);
const CY = 1.215;                 // pusat papan
const RAK_Y = CY - OY - 0.025;    // tinggi rak bibir
const KudaKuda = () => (
  <group>
    <KakiKayu a={[-0.95, 0, 0]} b={[-0.58, 2.08, -0.2]} l={0.085} t={0.045} i={0} />
    <KakiKayu a={[0.95, 0, 0]} b={[0.58, 2.08, -0.2]} l={0.085} t={0.045} i={1} />
    <KakiKayu a={[0, 0, -0.68]} b={[0, 2.02, -0.21]} l={0.08} t={0.045} i={2} />
    {/* palang atas & kepala */}
    <Kotak p={[0, 2.0, -0.2]} s={[1.32, 0.085, 0.045]} c={KAYU[4]} r={0.6} />
    <Kotak p={[0, 2.048, -0.2]} s={[1.36, 0.018, 0.058]} c={KAYU[3]} r={0.55} />
    <Kotak p={[0, 2.0, -0.235]} s={[0.17, 0.12, 0.035]} c={KAYU[1]} r={0.6} />
    <Sil p={[0, 2.02, -0.258]} rt={0.012} h={0.17} c={BESI[1]} m={0.6} r={0.35} rot={[0, 0, Math.PI / 2]} />
    {[-0.055, 0, 0.055].map((x) => <Sil key={x} p={[x, 2.02, -0.258]} rt={0.018} h={0.035} c={BESI[0]} m={0.5} r={0.4} rot={[0, 0, Math.PI / 2]} />)}
    {[-0.61, 0.61].map((x) => <BautKupu key={x} p={[x, 2.0, -0.172]} />)}
    {/* palang bawah */}
    <Kotak p={[0, 0.23, 0.015]} s={[1.84, 0.065, 0.03]} c={KAYU[0]} r={0.65} />
    {deret(20).map((i) => (
      <Kotak key={i} p={[(acak(i + 90) - 0.5) * 1.6, 0.23 + (acak(i + 130) - 0.5) * 0.05, 0.0304]} s={[0.04 + acak(i) * 0.12, 0.0022, 0.0006]} c={i % 2 ? KAYU[3] : KAYU[5]} ud={TIPIS} />
    ))}
    {[-0.905, 0.905].map((x) => <BautKupu key={x} p={[x, 0.23, 0.036]} />)}
    {/* rantai pembatas kaki belakang */}
    {deret(17).map((i) => (
      <Torus key={i} p={[0, 0.235 - Math.sin((i / 16) * Math.PI) * 0.045, -0.01 - (i / 16) * 0.6]} R={0.022} t={0.005} c={BESI[i % 2]} m={0.55} r={0.4}
        rot={i % 2 ? [0, Math.PI / 2, 0] : [Math.PI / 2, 0, 0]} />
    ))}
    {/* rak bibir */}
    <group position={[0, RAK_Y, 0.055]}>
      <Kotak p={[0, 0, 0.035]} s={[2.18, 0.034, 0.22]} c={KAYU[2]} r={0.55} />
      <Kotak p={[0, 0.026, 0.137]} s={[2.18, 0.024, 0.018]} c={KAYU[0]} r={0.55} />
      <Batang a={[-1.09, 0.038, 0.137]} b={[1.09, 0.038, 0.137]} r={0.009} c={KAYU[5]} />
      <Kotak p={[0, -0.032, 0.11]} s={[2.06, 0.032, 0.022]} c={KAYU[3]} r={0.65} />
      {[-1.095, 1.095].map((x) => <Kotak key={x} p={[x, 0.004, 0.035]} s={[0.016, 0.046, 0.228]} c={KUNINGAN[2]} m={0.5} r={0.32} />)}
      {deret(30).map((i) => (
        <Kotak key={i} p={[(acak(i + 300) - 0.5) * 2.0, 0.0174, 0.07 + (acak(i + 340) - 0.5) * 0.11]} s={[0.03 + acak(i) * 0.14, 0.0006, 0.002]} c={i % 2 ? KAYU[0] : KAYU[5]} ud={TIPIS} />
      ))}
      <group position={[0, 0, 0.072]}>
      {/* kaca pembesar tergeletak */}
      <group position={[-0.74, 0.028, -0.005]} rotation={[-Math.PI / 2, 0, 0.12]} scale={0.72}>
        <Torus p={[0, 0, 0]} R={0.062} t={0.01} c={KUNINGAN[0]} m={0.55} r={0.28} />
        <Sil p={[0, 0, 0]} rt={0.058} h={0.006} c="#cfeaf7" r={0.08} op={0.35} rot={[Math.PI / 2, 0, 0]} />
        <Batang a={[0.05, -0.04, 0]} b={[0.17, -0.056, 0.015]} r={0.014} c={KAYU[3]} />
        <Torus p={[0.062, -0.043, 0.001]} R={0.014} t={0.005} c={KUNINGAN[2]} m={0.5} rot={[0, Math.PI / 2, 0]} />
      </group>
      {/* pensil warna */}
      {[[-0.4, MERAH, 0.02], [-0.36, '#2f6f9e', 0.045], [-0.43, '#3f7a4a', -0.005]].map(([x, c, z], i) => (
        <group key={i} position={[x, 0.027, z]} rotation={[0, (i - 1) * 0.08, Math.PI / 2]}>
          <Sil p={[0, 0, 0]} rt={0.009} h={0.19} c={c} r={0.45} seg={6} />
          <mesh position={[0, -0.108, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.009, 0.026, 6]} /><M c="#e0b886" /></mesh>
          <mesh position={[0, -0.1178, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.0032, 0.009, 6]} /><M c={c} /></mesh>
          <Sil p={[0, 0.102, 0]} rt={0.0095} h={0.016} c={KUNINGAN[1]} m={0.6} r={0.3} />
        </group>
      ))}
      {/* jangka pembagi kuningan */}
      <group position={[0.33, 0.025, 0.02]} rotation={[0, 0.25, 0]}>
        <Batang a={[0, 0.002, 0]} b={[0.18, 0, -0.035]} r={0.0065} r2={0.0016} c={KUNINGAN[0]} metal={0.6} rough={0.28} />
        <Batang a={[0, 0.002, 0]} b={[0.18, 0, 0.035]} r={0.0065} r2={0.0016} c={KUNINGAN[0]} metal={0.6} rough={0.28} />
        <Sil p={[0, 0.004, 0]} rt={0.016} h={0.016} c={KUNINGAN[2]} m={0.5} r={0.3} />
        <Sil p={[-0.024, 0.003, 0]} rt={0.006} h={0.026} c={KUNINGAN[3]} m={0.5} rot={[0, 0, Math.PI / 2]} />
      </group>
      {/* penggaris kayu */}
      <group position={[0.76, 0.021, 0.025]} rotation={[0, -0.04, 0]}>
        <Kotak p={[0, 0, 0]} s={[0.34, 0.008, 0.045]} c="#e2b876" r={0.6} />
        {deret(33).map((i) => <Kotak key={i} p={[-0.16 + i * 0.01, 0.0045, i % 5 ? -0.016 : -0.01]} s={[0.0016, 0.0008, i % 5 ? 0.011 : 0.022]} c={TINTA} ud={TIPIS} />)}
      </group>
      {/* gulungan peta kecil */}
      <group position={[0.04, 0.048, -0.005]} rotation={[0, 0.06, Math.PI / 2]}>
        <Sil p={[0, 0, 0]} rt={0.031} h={0.36} c={KERTAS[1]} />
        {[-1, 1].map((s) => (
          <group key={s}>
            <Torus p={[0, s * 0.181, 0]} R={0.022} t={0.007} c={KERTAS[3]} rot={[Math.PI / 2, 0, 0]} />
            <Torus p={[0, s * 0.181, 0]} R={0.009} t={0.005} c={KERTAS[4]} rot={[Math.PI / 2, 0, 0]} />
          </group>
        ))}
        <Sil p={[0, 0.02, 0]} rt={0.0328} h={0.028} c="#a8323a" />
        <Bola p={[0.032, 0.02, 0.01]} rad={0.012} sk={[0.5, 1, 1]} c="#8a1f28" r={0.35} />
      </group>
      </group>
    </group>
  </group>
);

/* ================= benda pendukung di lantai ================= */
const Gulungan = ({ p, rot, h, rad, c, pita }) => (
  <group position={p} rotation={rot}>
    <Sil p={[0, 0, 0]} rt={rad} h={h} c={c} r={0.85} />
    <Torus p={[0, h / 2, 0]} R={rad * 0.7} t={rad * 0.22} c={KERTAS[3]} rot={[Math.PI / 2, 0, 0]} />
    <Sil p={[0, h / 2 + 0.001, 0]} rt={rad * 0.4} h={0.002} c="#7a5c38" />
    <Sil p={[0, h * 0.18, 0]} rt={rad * 1.06} h={0.022} c={pita} />
  </group>
);
/* peti ekspedisi dengan gulungan peta */
const Peti = () => (
  <group position={[-0.98, 0, 0.3]} rotation={[0, 0.28, 0]}>
    <Kotak p={[0, 0.15, 0]} s={[0.35, 0.27, 0.24]} c="#7a5232" r={0.85} />
    {/* papan depan, belakang, samping */}
    {[0.07, 0.16, 0.25].map((y, i) => (
      <group key={y}>
        {[-1, 1].map((s) => <Kotak key={s} p={[0, y, s * 0.127]} s={[0.37, 0.082, 0.016]} c={['#b58a58', '#a67a4a', '#c09666'][(i + (s > 0 ? 0 : 1)) % 3]} r={0.85} />)}
        {[-1, 1].map((s) => <Kotak key={`x${s}`} p={[s * 0.182, y, 0]} s={[0.016, 0.082, 0.244]} c={['#9d7244', '#b0845a', '#8f663c'][i]} r={0.85} />)}
      </group>
    ))}
    {[-1, 1].flatMap((s) => [-1, 1].map((t) => (
      <group key={`${s}${t}`}>
        <Kotak p={[s * 0.176, 0.158, t * 0.126]} s={[0.035, 0.296, 0.032]} c={KAYU[4]} r={0.75} />
        {[0.045, 0.16, 0.275].map((y) => <Bola key={y} p={[s * 0.176, y, t * 0.144]} rad={0.006} c={BESI[1]} m={0.6} r={0.35} />)}
      </group>
    )))}
    {deret(24).map((i) => (
      <Kotak key={i} p={[(acak(i + 500) - 0.5) * 0.27, 0.045 + acak(i + 540) * 0.23, 0.1356]} s={[0.025 + acak(i) * 0.06, 0.0018, 0.0006]} c={i % 2 ? '#7d5530' : '#d6b084'} ud={TIPIS} />
    ))}
    <Teks t="EKSPEDISI" p={[0, 0.19, 0.137]} h={0.03} w={0.0055} />
    <Teks t="78° LU" p={[0, 0.135, 0.137]} h={0.034} w={0.006} c={MERAH} />
    <Teks t="MUDAH BASAH" p={[0, 0.075, 0.137]} h={0.016} />
    <Gulungan p={[-0.09, 0.41, -0.02]} rot={[0.08, 0, 0.17]} h={0.46} rad={0.034} c={KERTAS[0]} pita="#a8323a" />
    <Gulungan p={[0.0, 0.38, 0.03]} rot={[-0.05, 0, -0.05]} h={0.4} rad={0.028} c={KERTAS[1]} pita="#2f6f9e" />
    <Gulungan p={[0.085, 0.4, -0.035]} rot={[0.1, 0, -0.2]} h={0.44} rad={0.031} c={KERTAS[2]} pita="#3f7a4a" />
    <Gulungan p={[0.05, 0.34, 0.06]} rot={[-0.2, 0, 0.12]} h={0.3} rad={0.022} c={KERTAS[3]} pita={KUNING_TUA} />
  </group>
);
/* tumpukan buku atlas + lentera badai + kompas */
const Buku = ({ y, w, d, h, c, rot, judul }) => (
  <group position={[0, y, 0]} rotation={[0, rot, 0]}>
    {[-1, 1].map((s) => <Kotak key={s} p={[0, h / 2 + s * (h / 2 - 0.006), 0]} s={[w, 0.012, d]} c={c} r={0.65} />)}
    <Kotak p={[0.006, h / 2, -0.004]} s={[w - 0.024, h - 0.022, d - 0.016]} c={KERTAS[2]} r={0.95} />
    {[0.3, 0.5, 0.7].map((f) => <Kotak key={f} p={[0.006, h * f, d / 2 - 0.0118]} s={[w - 0.026, 0.0012, 0.0006]} c={KERTAS[4]} ud={TIPIS} />)}
    <Sil p={[-w / 2 + 0.006, h / 2, 0]} rt={h / 2} h={d} c={c} r={0.6} rot={[Math.PI / 2, 0, 0]} />
    <Kotak p={[-0.002, h / 2, d / 2 - 0.004]} s={[w - 0.01, h - 0.002, 0.008]} c={c} r={0.65} />
    <Teks t={judul} p={[0, h / 2, d / 2 + 0.0006]} h={h * 0.4} c={KUNINGAN[1]} e={KUNINGAN[2]} ei={0.3} />
    {[-1, 1].map((s) => <Kotak key={s} p={[s * (w / 2 - 0.028), h / 2, d / 2 + 0.0004]} s={[0.006, h - 0.006, 0.001]} c={KUNINGAN[2]} m={0.5} />)}
  </group>
);
const Lentera = ({ p, frame }) => {
  const api = 1 + Math.sin(frame / 2.3) * 0.12 + Math.sin(frame / 5.1) * 0.08;
  return (
    <group position={p}>
      <Sil p={[0, 0.02, 0]} rt={0.062} rb={0.075} h={0.04} c="#2f5560" m={0.45} r={0.4} />
      <Torus p={[0, 0.042, 0]} R={0.058} t={0.007} c={KUNINGAN[2]} m={0.5} rot={[Math.PI / 2, 0, 0]} />
      <Sil p={[0, 0.056, 0]} rt={0.034} rb={0.052} h={0.028} c="#2f5560" m={0.45} r={0.4} />
      <mesh position={[0, 0.14, 0]} userData={TEMBUS}>
        <latheGeometry args={[[[0.036, -0.07], [0.052, -0.035], [0.055, 0], [0.045, 0.04], [0.03, 0.07]].map(([a, b]) => new THREE.Vector2(a, b)), 32]} />
        <M c="#ffe9bd" r={0.05} op={0.3} ds />
      </mesh>
      <Sil p={[0, 0.085, 0]} rt={0.012} h={0.03} c={BESI[0]} m={0.5} />
      <mesh position={[0, 0.125 + (api - 1) * 0.012, 0]} scale={[1, api, 1]}>
        <coneGeometry args={[0.016, 0.05, 16]} /><M c="#ffb53a" e="#ff8a00" ei={1.6} />
      </mesh>
      <Bola p={[0, 0.108, 0]} rad={0.015} c="#ffe27a" e="#ffd040" ei={1.5 * api} />
      {deret(4).map((i) => {
        const a = (i / 4) * Math.PI * 2 + 0.78;
        return <Tali key={i} titik={[[Math.cos(a) * 0.05, 0.05, Math.sin(a) * 0.05], [Math.cos(a) * 0.072, 0.14, Math.sin(a) * 0.072], [Math.cos(a) * 0.04, 0.225, Math.sin(a) * 0.04]]} r={0.0042} c={BESI[1]} seg={16} />;
      })}
      <Sil p={[0, 0.224, 0]} rt={0.032} rb={0.05} h={0.024} c="#2f5560" m={0.45} r={0.4} />
      <Sil p={[0, 0.248, 0]} rt={0.02} h={0.026} c={KUNINGAN[2]} m={0.5} r={0.35} />
      <mesh position={[0, 0.272, 0]}><coneGeometry args={[0.034, 0.024, 24]} /><M c="#2f5560" m={0.45} r={0.4} /></mesh>
      <Torus p={[0, 0.265, 0]} R={0.062} t={0.004} c={BESI[1]} m={0.6} arc={Math.PI} />
      <pointLight position={[0, 0.14, 0.09]} intensity={0.14 * api} distance={1.1} decay={2} color="#ffb867" />
    </group>
  );
};
const TumpukanBuku = ({ frame }) => (
  <group position={[0.93, 0, 0.31]} rotation={[0, -0.25, 0]}>
    <Buku y={0} w={0.36} d={0.25} h={0.065} c="#6b2f2a" rot={0.05} judul="ATLAS DUNIA" />
    <Buku y={0.065} w={0.33} d={0.23} h={0.052} c="#2d4a63" rot={-0.12} judul="KUTUB UTARA" />
    <Buku y={0.117} w={0.28} d={0.21} h={0.045} c="#3f5a38" rot={0.14} judul="CATATAN" />
    <Lentera p={[-0.05, 0.162, 0]} frame={frame} />
    {/* kompas saku */}
    <group position={[0.085, 0.172, 0.045]}>
      <Sil p={[0, 0, 0]} rt={0.044} h={0.02} c={KUNINGAN[0]} m={0.55} r={0.28} />
      <Sil p={[0, 0.0105, 0]} rt={0.036} h={0.002} c={KERTAS[2]} />
      <Torus p={[0, 0.011, 0]} R={0.039} t={0.0045} c={KUNINGAN[1]} m={0.55} rot={[Math.PI / 2, 0, 0]} />
      <group position={[0, 0.0135, 0]} rotation={[0, 0.6 + Math.sin(frame / 8) * 0.25, 0]}>
        <Kotak p={[0.014, 0, 0]} s={[0.028, 0.002, 0.007]} c={MERAH} />
        <Kotak p={[-0.014, 0, 0]} s={[0.028, 0.002, 0.007]} c={BESI[1]} />
      </group>
      <Torus p={[0, 0, -0.052]} R={0.01} t={0.003} c={KUNINGAN[2]} m={0.5} rot={[Math.PI / 2, 0, 0]} />
    </group>
  </group>
);
/* gulungan tali ekspedisi, kacamata salju, dan contoh batu berlabel */
const Perlengkapan = () => (
  <group>
    {/* tali tambang melingkar */}
    <group position={[-0.62, 0, 0.42]}>
      {deret(6).map((i) => (
        <Torus key={i} p={[(acak(i + 800) - 0.5) * 0.012, 0.014 + i * 0.019, (acak(i + 810) - 0.5) * 0.012]} R={0.1 - i * 0.006} t={0.012}
          c={['#c9a36a', '#b8915a', '#d6b47c'][i % 3]} r={0.95} rot={[Math.PI / 2, 0, i * 0.9]} />
      ))}
      <Tali titik={[[0.07, 0.11, 0.02], [0.14, 0.03, 0.05], [0.21, 0.012, 0.0], [0.27, 0.012, 0.05]]} r={0.011} c="#c9a36a" />
      <Sil p={[0.28, 0.012, 0.055]} rt={0.014} h={0.035} c={MERAH} rot={[0, -0.6, Math.PI / 2]} />
    </group>
    {/* kacamata salju */}
    <group position={[-0.2, 0.036, 0.43]} rotation={[-0.35, 0.2, 0]}>
      {[-0.045, 0.045].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Torus p={[0, 0, 0]} R={0.033} t={0.008} c={KUNINGAN[2]} m={0.5} r={0.35} />
          <Sil p={[0, 0, 0]} rt={0.03} h={0.006} c="#35566e" r={0.1} m={0.3} rot={[Math.PI / 2, 0, 0]} />
          <Kotak p={[-0.01, 0.01, 0.004]} s={[0.022, 0.004, 0.001]} c="#e8f6ff" rot={[0, 0, 0.7]} />
        </group>
      ))}
      <Torus p={[0, 0.004, 0]} R={0.013} t={0.004} c={KUNINGAN[3]} m={0.5} arc={Math.PI} />
      <Tali titik={[[-0.078, 0, 0], [-0.1, -0.02, -0.05], [0, -0.028, -0.09], [0.1, -0.02, -0.05], [0.078, 0, 0]]} r={0.0055} c="#5a3620" />
    </group>
    {/* nampan contoh batu & bongkah es */}
    <group position={[0.3, 0, 0.4]} rotation={[0, -0.12, 0]}>
      <Kotak p={[0, 0.008, 0]} s={[0.34, 0.016, 0.16]} c={KAYU[4]} />
      {[-0.082, 0.082].map((z) => <Kotak key={z} p={[0, 0.028, z]} s={[0.355, 0.04, 0.012]} c={KAYU[2]} />)}
      {[-0.172, -0.057, 0.057, 0.172].map((x) => <Kotak key={x} p={[x, 0.028, 0]} s={[0.011, 0.038, 0.155]} c={KAYU[0]} />)}
      {deret(15).map((i) => {
        const x = -0.115 + (i % 3) * 0.115 + (acak(i + 700) - 0.5) * 0.06, z = (acak(i + 730) - 0.5) * 0.11, s = 0.012 + acak(i + 720) * 0.016;
        const es = i % 3 === 2;
        return (
          <mesh key={i} position={[x, 0.016 + s * 0.65, z]} rotation={[acak(i) * 3, acak(i + 1) * 3, 0]} scale={[1.2, 0.85, 1]}>
            <dodecahedronGeometry args={[s, 0]} />
            <M c={es ? ES[1 + (i % 3)] : ['#8d8a86', '#a9a49c', '#6f6c69', '#9c7a5e'][i % 4]} r={es ? 0.15 : 0.95} e={es ? '#7fb8de' : undefined} ei={0.2} />
          </mesh>
        );
      })}
      <Kotak p={[0, 0.028, 0.0895]} s={[0.15, 0.028, 0.002]} c={KUNING} ud={TIPIS} />
      <Teks t="SAMPEL 78° LU" p={[0, 0.028, 0.0912]} h={0.011} />
    </group>
  </group>
);

/* ================= KOMPONEN UTAMA ================= */
export default function PetaAtlasSvalbard(props) {
  const frame = props.frame || 0;
  const miring = -0.072;
  return (
    <group rotation={[0, Math.PI / 2, 0]}>
      <group position={[0, 0, 0.12]}>
        <KudaKuda />
        {/* papan bersandar di rak, condong ke belakang */}
        <group position={[0, RAK_Y + 0.018, 0.045]} rotation={[miring, 0, 0]}>
          <group position={[0, OY, 0]}>
            <Papan frame={frame} />
          </group>
        </group>
        <Peti />
        <TumpukanBuku frame={frame} />
        <Perlengkapan />
      </group>
    </group>
  );
}
