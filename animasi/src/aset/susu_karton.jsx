import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Karton susu UHT 1 liter berujung pelana (gable top) dengan tutup ulir.
 * Ukuran asli ±7 x 7 x 24 cm, di sini diperbesar 3x supaya terbaca di samping manusia 1,75 m.
 * Depan (+X): ilustrasi padang rumput, sapi, merek fiktif "SAPIKU".
 * Samping (+Z, menghadap kamera saat hadap kanan): area label tanggal dot-matrix + lencana centang.
 * Belakang (-X): tabel gizi + kode batang. Samping (-Z): logo daur ulang, volume, petunjuk.
 *
 * Props tambahan (opsional):
 *   warna   : 'hijau' | 'kuning' | 'merah' | 'biru' | '#hex'  → mewarnai aksen (pita, tutup, bingkai label, cincin sorot)
 *   teks    : isi label tanggal, mis. '12-06-26' (bawaan)
 *   centang : true/false → tampilkan tanda centang (bawaan: otomatis tampil bila warna hijau)
 */
export const meta = {
  nama: 'susu_karton',
  jenis: 'properti',
  keterangan: 'karton susu UHT 1 L berujung pelana (diperbesar 3x): tutup ulir bersegel, label tanggal dot-matrix di panel samping, bisa diwarnai hijau/kuning & diberi tanda centang',
  ukuran: 0.74,
};

/* ---------- ukuran (meter) ---------- */
const W = 0.21;        // lebar alas (7 cm x 3)
const H = 0.585;       // tinggi badan sampai garis lipat atap
const G = 0.105;       // tinggi pelana
const SIRIP = 0.032;   // tinggi sirip segel di puncak

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const NAMA_WARNA = {
  hijau: '#2ecc40', green: '#2ecc40', kuning: '#ffd21f', yellow: '#ffd21f', merah: '#e53935', red: '#e53935',
  biru: '#1f6fd1', blue: '#1f6fd1', oranye: '#ff8c1a', jingga: '#ff8c1a', ungu: '#8e44ad', putih: '#ffffff',
};
const rapikanWarna = (w) => (w ? NAMA_WARNA[String(w).toLowerCase()] || w : null);
const keHijau = (hex) => {
  try { const c = new THREE.Color(hex); return c.g > 0.45 && c.g > c.r * 1.25 && c.g > c.b * 1.25; } catch (e) { return false; }
};

/* nada warna karton & cetakan */
const KARTON = ['#f6f4ee', '#efece4', '#f9f8f4', '#ebe8df', '#f3f1ea'];
const PLASTIK = ['#f2f1ec', '#e6e4dd', '#fbfaf6'];
const TINTA = '#1d2a44';
const ABU = ['#9aa3ad', '#8a929c', '#b0b7bf', '#7d858f'];

/* material umum */
const M = ({ c, r = 0.62, m = 0, e, ei = 1, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} />
);
/* material aksen: bila diwarnai per adegan, warna dipertahankan di semua gaya gambar */
const MA = ({ c, tetap, r = 0.45, op }) => (tetap
  ? <meshBasicMaterial color={c} toneMapped={false} transparent={op != null} opacity={op ?? 1} />
  : <M c={c} r={r} op={op} />);
const udA = (tetap, tipis) => ({ ...(tetap ? { tetapMaterial: true } : {}), ...(tipis ? { garisTipis: 0 } : {}) });

/* ---------- huruf 5x7 (dipakai untuk cetakan piksel & tinta dot-matrix) ---------- */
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
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
};

/*
 * Teks: tulisan di bidang XY lokal (menghadap +Z), berpusat di p.
 * mode 'piksel' = huruf cetak (kotak digabung per baris), 'titik' = tinta inkjet dot-matrix (bulatan terpisah).
 */
const Teks = ({ t, p = [0, 0, 0], d = 0.003, c = TINTA, mode = 'piksel', tebal = 0.0008, rata = 'tengah', isi = 0.86, tetap }) => {
  const isiMesh = useMemo(() => {
    const kar = String(t ?? '').toUpperCase().split('');
    const total = kar.length * 6 * d - d;
    const x0 = rata === 'tengah' ? -total / 2 : rata === 'kanan' ? -total : 0;
    const hasil = [];
    kar.forEach((ch, ci) => {
      const g = HURUF[ch];
      if (!g) return;
      const xc = x0 + ci * 6 * d;
      g.forEach((baris, r) => {
        const y = (3 - r) * d;
        if (mode === 'titik') {
          for (let k = 0; k < 5; k++) if (baris[k] === '1') hasil.push({ x: xc + k * d + d / 2, y, w: d, k: `${ci}-${r}-${k}` });
        } else {
          let k = 0;
          while (k < 5) {
            if (baris[k] === '1') {
              let j = k; while (j < 5 && baris[j] === '1') j++;
              hasil.push({ x: xc + (k + j) / 2 * d, y, w: (j - k) * d, k: `${ci}-${r}-${k}` });
              k = j;
            } else k++;
          }
        }
      });
    });
    return hasil;
  }, [t, d, mode, rata]);
  const ud = { garisTipis: 0, ...(tetap ? { tetapMaterial: true } : {}) };
  return (
    <group position={p}>
      {isiMesh.map((h) => (mode === 'titik' ? (
        <mesh key={h.k} position={[h.x, h.y, tebal / 2]} rotation={[Math.PI / 2, 0, 0]} userData={ud}>
          <cylinderGeometry args={[d * 0.42, d * 0.42, tebal, 8]} />
          {tetap ? <meshBasicMaterial color={c} toneMapped={false} /> : <M c={c} e={c} ei={0.6} r={0.9} />}
        </mesh>
      ) : (
        <mesh key={h.k} position={[h.x, h.y, tebal / 2]} userData={ud}>
          <boxGeometry args={[h.w - d * (1 - isi), d * isi + d * (1 - isi) * 0.3, tebal]} />
          {tetap ? <meshBasicMaterial color={c} toneMapped={false} /> : <M c={c} e={c} ei={0.6} r={0.5} />}
        </mesh>
      )))}
    </group>
  );
};

/* plat cetakan tipis di bidang XY lokal */
const Plat = ({ p = [0, 0], z = 0, s, c, t = 0.0008, rot = 0, e, tetap, op }) => (
  <mesh position={[p[0], p[1], z + t / 2]} rotation={[0, 0, rot]} userData={udA(tetap, true)}>
    <boxGeometry args={[s[0], s[1], t]} />
    {tetap ? <MA c={c} tetap op={op} /> : <M c={c} e={e} ei={0.5} r={0.5} op={op} />}
  </mesh>
);
/* cakram cetakan tipis */
const Cakram = ({ p = [0, 0], z = 0, r, c, t = 0.0008, seg = 32, sx = 1, sy = 1, tetap, e }) => (
  <mesh position={[p[0], p[1], z + t / 2]} rotation={[Math.PI / 2, 0, 0]} scale={[sx, 1, sy]} userData={udA(tetap, true)}>
    <cylinderGeometry args={[r, r, t, seg]} />
    {tetap ? <MA c={c} tetap /> : <M c={c} e={e} ei={0.5} r={0.5} />}
  </mesh>
);
/* garis lurus tipis antara dua titik di bidang XY */
const Garis = ({ a, b, z = 0, l = 0.0015, c = TINTA, t = 0.0008, tetap }) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return <Plat p={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]} z={z} s={[Math.hypot(dx, dy), l]} rot={Math.atan2(dy, dx)} c={c} t={t} tetap={tetap} />;
};
/* cetakan kecil tak terbaca (paragraf tulisan kecil) */
const TulisanKecil = ({ x, y, z = 0, lebar, baris, jarak = 0.0055, seed = 0, c = ABU[1] }) => (
  <group>
    {Array.from({ length: baris }).map((_, i) => {
      const L = lebar * (i === baris - 1 ? 0.35 + acak(seed + i) * 0.3 : 0.78 + acak(seed + i) * 0.22);
      return <Plat key={i} p={[x - lebar / 2 + L / 2, y - i * jarak]} z={z} s={[L, 0.0019]} c={c} />;
    })}
  </group>
);

/* bentuk bukit (lengkung) untuk ilustrasi */
const Bukit = ({ x, y, lebar, tinggi, c, z = 0 }) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-lebar / 2, 0);
    s.quadraticCurveTo(0, tinggi * 2, lebar / 2, 0);
    s.lineTo(-lebar / 2, 0);
    return s;
  }, [lebar, tinggi]);
  return (
    <mesh position={[x, y, z]} userData={{ garisTipis: 0 }}>
      <extrudeGeometry args={[geo, { depth: 0.0008, bevelEnabled: false, curveSegments: 20 }]} />
      <M c={c} r={0.55} />
    </mesh>
  );
};

/* panah lengkung (daur ulang / putar buka) */
const PanahLengkung = ({ r, mulai, busur, c, tabung = 0.0022, kepala = 0.006, z = 0, tetap }) => {
  const ujung = mulai + busur;
  return (
    <group position={[0, 0, z + tabung]}>
      <mesh rotation={[0, 0, mulai]} userData={udA(tetap, true)}>
        <torusGeometry args={[r, tabung, 8, 28, busur]} />
        {tetap ? <MA c={c} tetap /> : <M c={c} e={c} ei={0.4} r={0.5} />}
      </mesh>
      <mesh position={[Math.cos(ujung) * r, Math.sin(ujung) * r, 0]} rotation={[0, 0, ujung]} userData={udA(tetap, true)}>
        <coneGeometry args={[kepala, kepala * 1.8, 12]} />
        {tetap ? <MA c={c} tetap /> : <M c={c} e={c} ei={0.4} r={0.5} />}
      </mesh>
    </group>
  );
};

/* penempatan panel: anak-anak digambar di bidang XY lokal menghadap ke luar (+Z lokal) */
const POS_SISI = {
  depan: { p: [W / 2 + 0.0006, H / 2, 0], r: [0, Math.PI / 2, 0] },
  belakang: { p: [-W / 2 - 0.0006, H / 2, 0], r: [0, -Math.PI / 2, 0] },
  kanan: { p: [0, H / 2, W / 2 + 0.0006], r: [0, 0, 0] },
  kiri: { p: [0, H / 2, -W / 2 - 0.0006], r: [0, Math.PI, 0] },
};
const Sisi = ({ sisi, children }) => <group position={POS_SISI[sisi].p} rotation={POS_SISI[sisi].r}>{children}</group>;

/* ================= BADAN KARTON ================= */
const Badan = () => {
  const bentuk = useMemo(() => {
    const s = new THREE.Shape();
    const a = W / 2 - 0.002, r = 0.005;
    s.moveTo(-a + r, -a);
    s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r);
    s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a);
    s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r);
    s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a);
    return s;
  }, []);
  return (
    <group>
      {/* bentuk utama: tabung karton bersudut bulat */}
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <extrudeGeometry args={[bentuk, { depth: H - 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2, curveSegments: 6 }]} />
        <M c={KARTON[0]} r={0.55} />
      </mesh>
      {/* sambungan tumpang (lap seam) vertikal di sudut belakang-kiri */}
      <mesh position={[-W / 2 + 0.009, H / 2, -W / 2 - 0.0011]} userData={{ garisTipis: 0 }}>
        <boxGeometry args={[0.012, H - 0.01, 0.0016]} /><M c={KARTON[3]} r={0.6} />
      </mesh>
      <mesh position={[-W / 2 + 0.0155, H / 2, -W / 2 - 0.0017]} userData={{ garisTipis: 0 }}>
        <boxGeometry args={[0.0012, H - 0.012, 0.0008]} /><M c={ABU[2]} r={0.7} />
      </mesh>
      {/* garis lipat (score) di dekat alas, keliling */}
      <mesh position={[0, 0.011, 0]} userData={{ garisTipis: 0 }}>
        <boxGeometry args={[W + 0.0012, 0.0018, W + 0.0012]} /><M c={KARTON[3]} r={0.8} />
      </mesh>
      {/* tepi alas sedikit gelap (kotor kena meja) */}
      <mesh position={[0, 0.0025, 0]} userData={{ garisTipis: 0 }}>
        <boxGeometry args={[W + 0.0008, 0.005, W + 0.0008]} /><M c="#d9d5ca" r={0.9} />
      </mesh>
      {/* noda aus kecil di sudut bawah */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const sudut = Math.floor(acak(i + 40) * 4);
        const sx = sudut % 2 ? 1 : -1, sz = sudut > 1 ? 1 : -1;
        return (
          <mesh key={i} position={[sx * (W / 2 + 0.0009), 0.02 + acak(i + 50) * 0.05, sz * (W / 2 - 0.012 - acak(i + 60) * 0.02)]}
            rotation={[0, Math.PI / 2, 0]} userData={{ garisTipis: 0 }}>
            <boxGeometry args={[0.006 + acak(i) * 0.008, 0.003 + acak(i + 9) * 0.004, 0.0006]} /><M c="#dcd8cf" r={1} />
          </mesh>
        );
      })}
    </group>
  );
};

/* pita aksen yang melingkari badan (atas & bawah) */
const Pita = ({ y, h, c, tetap }) => (
  <group>
    <mesh position={[0, y, 0]} userData={udA(tetap, true)}>
      <boxGeometry args={[W + 0.0024, h, W + 0.0024]} /><MA c={c} tetap={tetap} />
    </mesh>
    {/* garis tipis putih di tepi pita */}
    {[-1, 1].map((s) => (
      <mesh key={s} position={[0, y + s * (h / 2 - 0.0035), 0]} userData={{ garisTipis: 0 }}>
        <boxGeometry args={[W + 0.0034, 0.0018, W + 0.0034]} /><M c="#ffffff" e="#ffffff" ei={0.3} r={0.4} />
      </mesh>
    ))}
  </group>
);

/* ================= ATAP PELANA, SIRIP SEGEL, TUTUP ULIR ================= */
const Pelana = ({ aksen, tetap, frame }) => {
  const Ls = Math.hypot(W / 2, G) + 0.003;
  const sud = Math.atan2(G, W / 2);
  const segitiga = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-W / 2 + 0.002, 0); s.lineTo(W / 2 - 0.002, 0); s.lineTo(0, G - 0.002); s.lineTo(-W / 2 + 0.002, 0);
    return s;
  }, []);
  const lipatan = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-W / 2 + 0.006, 0); s.lineTo(W / 2 - 0.006, 0); s.lineTo(0, G * 0.42); s.lineTo(-W / 2 + 0.006, 0);
    return s;
  }, []);
  return (
    <group position={[0, H, 0]}>
      {/* dua bidang miring */}
      {[1, -1].map((s) => (
        <group key={s}>
          <mesh position={[s * W / 4 - s * 0.0012, G / 2 - 0.0012, 0]} rotation={[0, 0, -s * sud]}>
            <boxGeometry args={[Ls, 0.004, W - 0.001]} /><M c={s > 0 ? KARTON[2] : KARTON[1]} r={0.55} />
          </mesh>
          {/* garis lipat bawah atap */}
          <mesh position={[s * (W / 2 - 0.004), 0.0035, 0]} rotation={[0, 0, -s * sud]} userData={{ garisTipis: 0 }}>
            <boxGeometry args={[0.004, 0.0015, W - 0.004]} /><M c={KARTON[3]} r={0.8} />
          </mesh>
        </group>
      ))}
      {/* ujung segitiga (telinga terlipat ke dalam) di sisi ±Z */}
      {[1, -1].map((s) => (
        <group key={'u' + s} position={[0, 0, s * (W / 2 - 0.0035)]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
          <mesh position={[0, 0, -0.0015]}>
            <extrudeGeometry args={[segitiga, { depth: 0.003, bevelEnabled: false }]} /><M c={KARTON[4]} r={0.6} />
          </mesh>
          {/* bidang lipatan V yang sedikit lebih gelap */}
          <mesh position={[0, 0, 0.0016]} userData={{ garisTipis: 0 }}>
            <extrudeGeometry args={[lipatan, { depth: 0.0006, bevelEnabled: false }]} /><M c="#e2ded4" r={0.7} />
          </mesh>
          <Garis a={[-W / 2 + 0.006, 0.001]} b={[0, G * 0.42]} z={0.0022} l={0.0014} c={ABU[2]} />
          <Garis a={[W / 2 - 0.006, 0.001]} b={[0, G * 0.42]} z={0.0022} l={0.0014} c={ABU[2]} />
          <Garis a={[0, G * 0.42]} b={[0, G - 0.006]} z={0.0022} l={0.0014} c={ABU[2]} />
        </group>
      ))}
      {/* sirip segel panas di puncak */}
      <group position={[0, G, 0]}>
        <mesh position={[0, SIRIP / 2 - 0.002, 0]}>
          <boxGeometry args={[0.011, SIRIP, W - 0.002]} /><M c={KARTON[1]} r={0.6} />
        </mesh>
        <mesh position={[0, SIRIP - 0.002, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0058, 0.0058, W - 0.002, 12]} /><M c={KARTON[2]} r={0.6} />
        </mesh>
        {/* rusuk-rusuk segel timbul di kedua muka sirip */}
        {[1, -1].map((s) => [0.006, 0.011, 0.016, 0.021].map((y, i) => (
          <mesh key={s + '-' + i} position={[s * 0.0058, y, 0]} userData={{ garisTipis: 0 }}>
            <boxGeometry args={[0.0012, 0.0016, W - 0.012]} /><M c={KARTON[3]} r={0.8} />
          </mesh>
        )))}
        {/* kode produksi dot-matrix kecil di sirip */}
        <group position={[0.0062, 0.0125, 0]} rotation={[0, Math.PI / 2, 0]}>
          <Teks t="L2611 08:42" d={0.0011} mode="titik" c={TINTA} />
        </group>
      </group>
      {/* cetakan merek kecil di atap belakang */}
      <group position={[-W / 4 - 0.0008, G / 2 + 0.0008, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <group rotation={[-sud, 0, 0]}>
          <Plat p={[0, 0]} s={[W * 0.72, 0.03]} c={aksen} tetap={tetap} />
          <Teks t="SAPIKU" p={[0, 0, 0.0009]} d={0.003} c="#ffffff" />
        </group>
      </group>
      {/* tutup ulir di atap depan (+X) */}
      <group position={[W / 4 + 0.006, G / 2 - 0.006, 0]} rotation={[0, 0, -sud]}>
        <TutupUlir aksen={aksen} tetap={tetap} frame={frame} />
      </group>
    </group>
  );
};

const TutupUlir = ({ aksen, tetap }) => {
  const R = 0.04;
  return (
    <group>
      {/* panah "putar untuk membuka" tercetak di atap sekeliling tutup */}
      <group position={[0, 0.0005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <PanahLengkung r={0.058} mulai={0.5} busur={2.0} c={TINTA} tabung={0.0016} kepala={0.005} />
      </group>
      {/* flensa plastik yang dilas ke karton */}
      <mesh position={[0, 0.0025, 0]}>
        <cylinderGeometry args={[R + 0.009, R + 0.011, 0.005, 40]} /><M c={PLASTIK[0]} r={0.35} />
      </mesh>
      <mesh position={[0, 0.0065, 0]}>
        <cylinderGeometry args={[R + 0.005, R + 0.006, 0.004, 40]} /><M c={PLASTIK[1]} r={0.35} />
      </mesh>
      {/* cincin segel (tamper-evident) + jembatan kecil */}
      <mesh position={[0, 0.0115, 0]}>
        <cylinderGeometry args={[R + 0.0015, R + 0.0015, 0.007, 40]} /><MA c={aksen} tetap={tetap} r={0.35} />
      </mesh>
      {Array.from({ length: 14 }).map((_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * (R + 0.0008), 0.0162, Math.sin(a) * (R + 0.0008)]} rotation={[0, -a, 0]} userData={udA(tetap, true)}>
            <boxGeometry args={[0.002, 0.0025, 0.004]} /><MA c={aksen} tetap={tetap} />
          </mesh>
        );
      })}
      {/* badan tutup */}
      <mesh position={[0, 0.0345, 0]}>
        <cylinderGeometry args={[R, R, 0.033, 48]} /><MA c={aksen} tetap={tetap} r={0.32} />
      </mesh>
      {/* gerigi (knurling) */}
      {Array.from({ length: 44 }).map((_, i) => {
        const a = (i / 44) * Math.PI * 2;
        return (
          <mesh key={'g' + i} position={[Math.cos(a) * R, 0.0345, Math.sin(a) * R]} rotation={[0, -a, 0]} userData={udA(tetap, true)}>
            <boxGeometry args={[0.0022, 0.027, 0.0026]} /><MA c={aksen} tetap={tetap} r={0.4} />
          </mesh>
        );
      })}
      {/* bibir atas & tutup kubah */}
      <mesh position={[0, 0.0515, 0]}>
        <cylinderGeometry args={[R - 0.0015, R, 0.0025, 48]} /><MA c={aksen} tetap={tetap} r={0.3} />
      </mesh>
      <mesh position={[0, 0.0528, 0]} scale={[1, 0.12, 1]}>
        <sphereGeometry args={[R - 0.003, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><MA c={aksen} tetap={tetap} r={0.3} />
      </mesh>
      {/* timbul di puncak tutup: cincin + panah buka */}
      <mesh position={[0, 0.0565, 0]} rotation={[Math.PI / 2, 0, 0]} userData={{ garisTipis: 0 }}>
        <torusGeometry args={[R - 0.009, 0.0012, 6, 40]} /><M c="#ffffff" e="#ffffff" ei={0.35} r={0.4} />
      </mesh>
      <group position={[0, 0.0566, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <PanahLengkung r={0.017} mulai={-0.3} busur={2.4} c="#ffffff" tabung={0.0013} kepala={0.004} />
      </group>
    </group>
  );
};

/* ================= PANEL DEPAN (+X): ilustrasi & merek ================= */
const PanelDepan = ({ aksen, tetap }) => (
  <Sisi sisi="depan">
    {/* langit bergradasi */}
    {['#d6eeff', '#c4e5ff', '#b2dcff', '#a3d3fb'].map((c, i) => (
      <Plat key={i} p={[0, 0.215 - i * 0.045]} s={[W - 0.006, 0.046]} c={c} />
    ))}
    {/* matahari + sinar */}
    <Cakram p={[0.058, 0.19]} z={0.0008} r={0.022} c="#ffd34d" />
    <Cakram p={[0.058, 0.19]} z={0.0016} r={0.015} c="#ffe68a" />
    {Array.from({ length: 10 }).map((_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return <Plat key={i} p={[0.058 + Math.cos(a) * 0.031, 0.19 + Math.sin(a) * 0.031]} z={0.0008} s={[0.008, 0.0022]} rot={a} c="#ffc93a" />;
    })}
    {/* awan */}
    {[[-0.055, 0.215], [0.005, 0.235], [-0.02, 0.165]].map(([x, y], k) => (
      <group key={k}>
        {[0, 1, 2, 3].map((i) => (
          <Cakram key={i} p={[x + (i - 1.5) * 0.009, y + (i % 2) * 0.004]} z={0.0008 + i * 0.0001} r={0.007 + acak(k * 5 + i) * 0.004} c={i % 2 ? '#ffffff' : '#f2f8ff'} />
        ))}
      </group>
    ))}
    {/* burung kecil */}
    {[[-0.07, 0.19], [-0.06, 0.183]].map(([x, y], i) => (
      <group key={'b' + i}>
        <Garis a={[x - 0.004, y + 0.002]} b={[x, y]} z={0.0008} l={0.0012} c="#4a5a72" />
        <Garis a={[x, y]} b={[x + 0.004, y + 0.002]} z={0.0008} l={0.0012} c="#4a5a72" />
      </group>
    ))}
    {/* bukit-bukit hijau berlapis */}
    <Bukit x={-0.04} y={0.035} lebar={0.13} tinggi={0.055} c="#8fd18a" z={0.0008} />
    <Bukit x={0.045} y={0.035} lebar={0.12} tinggi={0.045} c="#7cc276" z={0.0012} />
    <Bukit x={0.0} y={0.035} lebar={0.204} tinggi={0.03} c="#5fae5a" z={0.0016} />
    {/* pagar kayu di bukit */}
    {[0, 1, 2, 3, 4].map((i) => (
      <Plat key={'pg' + i} p={[0.03 + i * 0.012, 0.072 - i * 0.003]} z={0.0022} s={[0.0022, 0.014]} c={['#8a5e36', '#9a6b3f', '#7d5430'][i % 3]} />
    ))}
    <Garis a={[0.028, 0.075]} b={[0.08, 0.063]} z={0.0024} l={0.0018} c="#8a5e36" />
    <Garis a={[0.028, 0.069]} b={[0.08, 0.057]} z={0.0024} l={0.0018} c="#7d5430" />
    {/* rumput tegak */}
    {Array.from({ length: 14 }).map((_, i) => (
      <Plat key={'r' + i} p={[-0.095 + i * 0.0145, 0.04 + acak(i + 3) * 0.004]} z={0.0024} s={[0.0014, 0.006 + acak(i) * 0.005]} rot={(acak(i + 7) - 0.5) * 0.5} c={['#3f8e3b', '#4c9c46', '#2f7a2c'][i % 3]} />
    ))}
    {/* sapi perah */}
    <Sapi x={-0.035} y={0.07} />
    {/* blok merek */}
    <Plat p={[0, 0.0]} s={[W - 0.004, 0.07]} c={aksen} tetap={tetap} />
    <Plat p={[0, 0.0]} z={0.0008} s={[W - 0.02, 0.058]} c="#0f3c7a" />
    <Teks t="SAPIKU" p={[0, 0.006, 0.0018]} d={0.0052} c="#ffffff" />
    <Teks t="SUSU SAPI SEGAR" p={[0, -0.022, 0.0018]} d={0.0016} c="#cfe6ff" />
    {/* jenis produk */}
    <Teks t="SUSU UHT" p={[0, -0.055, 0.0008]} d={0.0034} c={TINTA} />
    <Teks t="FULL CREAM" p={[0, -0.08, 0.0008]} d={0.0024} c="#3a5a8c" />
    {/* cipratan susu */}
    <Cakram p={[-0.03, -0.155]} r={0.05} c="#e3f1ff" />
    <Cakram p={[-0.03, -0.158]} z={0.0008} r={0.032} sx={1.25} sy={0.75} c="#ffffff" />
    {Array.from({ length: 9 }).map((_, i) => {
      const a = Math.PI * (0.1 + i * 0.1);
      const rr = 0.04 + acak(i + 20) * 0.012;
      return (
        <group key={'cp' + i}>
          <Plat p={[-0.03 + Math.cos(a) * rr * 0.8, -0.15 + Math.sin(a) * rr * 0.7]} z={0.0012} s={[0.004, 0.02]} rot={a - Math.PI / 2} c="#ffffff" />
          <Cakram p={[-0.03 + Math.cos(a) * rr * 1.2, -0.15 + Math.sin(a) * rr * 1.05]} z={0.0012} r={0.0035 + acak(i) * 0.002} c="#ffffff" />
        </group>
      );
    })}
    {/* lencana 100% */}
    <group position={[0.062, -0.165, 0]}>
      <Cakram r={0.03} c="#e0a92e" seg={20} />
      <Cakram r={0.026} z={0.0008} c="#f4c84a" />
      <mesh position={[0, 0, 0.0018]} userData={{ garisTipis: 0 }}>
        <torusGeometry args={[0.022, 0.0008, 6, 32]} /><M c="#b5811d" r={0.5} />
      </mesh>
      <Teks t="100%" p={[0, 0.006, 0.0018]} d={0.0024} c="#6b4210" />
      <Teks t="SUSU" p={[0, -0.009, 0.0018]} d={0.0014} c="#6b4210" />
    </group>
    {/* netto */}
    <Teks t="1000 ML" p={[0, -0.27, 0.0012]} d={0.0034} c="#ffffff" />
  </Sisi>
);

/* sapi kecil bergaya ilustrasi kemasan */
const Sapi = ({ x, y }) => {
  const z = 0.0028;
  return (
    <group position={[x, y, 0]}>
      {/* kaki */}
      {[-0.017, -0.009, 0.01, 0.018].map((kx, i) => (
        <group key={i}>
          <Plat p={[kx, -0.017]} z={z} s={[0.0045, 0.016]} c={i % 2 ? '#f4f1ea' : '#e8e4da'} />
          <Plat p={[kx, -0.0255]} z={z + 0.0006} s={[0.005, 0.003]} c="#3b3430" />
        </group>
      ))}
      {/* badan */}
      <Plat p={[0, 0]} z={z} s={[0.05, 0.024]} c="#ffffff" />
      <Cakram p={[-0.025, 0.0]} z={z} r={0.012} c="#ffffff" />
      <Cakram p={[0.023, 0.001]} z={z} r={0.012} c="#ffffff" />
      {/* bercak hitam */}
      {[[-0.012, 0.004, 0.007], [0.008, -0.004, 0.006], [0.02, 0.006, 0.004], [-0.026, -0.004, 0.0045]].map(([bx, by, br], i) => (
        <Cakram key={'s' + i} p={[bx, by]} z={z + 0.0008} r={br} sx={1.3} c="#2b2523" />
      ))}
      {/* ambing */}
      <Cakram p={[0.004, -0.013]} z={z + 0.0005} r={0.0055} sx={1.3} sy={0.8} c="#f2a7b0" />
      {/* ekor */}
      <Garis a={[-0.035, 0.006]} b={[-0.04, -0.012]} z={z} l={0.0016} c="#e8e4da" />
      <Cakram p={[-0.04, -0.013]} z={z + 0.0004} r={0.0025} c="#2b2523" />
      {/* kepala */}
      <group position={[0.041, 0.012, 0]}>
        <Plat p={[0, 0]} z={z} s={[0.016, 0.02]} c="#ffffff" />
        <Cakram p={[0.002, -0.009]} z={z + 0.0006} r={0.0075} sx={1.2} c="#f2b8bf" />
        <Cakram p={[0, -0.009]} z={z + 0.0012} r={0.0012} c="#5a3a3a" />
        <Cakram p={[0.005, -0.009]} z={z + 0.0012} r={0.0012} c="#5a3a3a" />
        <Cakram p={[-0.003, 0.004]} z={z + 0.0006} r={0.0016} c="#1d1d1d" />
        <Cakram p={[0.004, 0.004]} z={z + 0.0006} r={0.0016} c="#1d1d1d" />
        <Plat p={[-0.011, 0.007]} z={z} s={[0.008, 0.004]} rot={0.3} c="#2b2523" />
        <Plat p={[0.011, 0.007]} z={z} s={[0.008, 0.004]} rot={-0.3} c="#2b2523" />
        <Plat p={[-0.005, 0.012]} z={z} s={[0.0025, 0.006]} rot={0.4} c="#e8d9a8" />
        <Plat p={[0.005, 0.012]} z={z} s={[0.0025, 0.006]} rot={-0.4} c="#e8d9a8" />
        {/* lonceng di leher */}
        <Cakram p={[-0.006, -0.014]} z={z + 0.0006} r={0.003} c="#e2b93b" />
      </group>
    </group>
  );
};

/* ================= PANEL SAMPING (+Z): area label tanggal + centang ================= */
const PanelTanggal = ({ aksen, tetap, teks, centang, frame, warnaCentang }) => {
  const t = String(teks || '12-06-26');
  const lebarLabel = 0.176;
  const d = Math.min(0.0034, (lebarLabel - 0.014) / Math.max(1, t.length * 6 - 1));
  // centang muncul dengan pantulan kecil dari frame (deterministik)
  const p = klem(frame / 12);
  const pop = centang ? (p < 1 ? 1 + 2.4 * Math.pow(p - 1, 3) + 1.4 * Math.pow(p - 1, 2) : 1) : 0;
  const denyut = centang ? 1 + Math.sin(frame / 9) * 0.03 * klem((frame - 12) / 10) : 1;
  return (
    <Sisi sisi="kanan">
      {/* merek kecil + ikon penyimpanan */}
      <Teks t="SAPIKU" p={[0, 0.208, 0.0008]} d={0.0034} c={TINTA} />
      <Teks t="SUSU UHT FULL CREAM" p={[0, 0.183, 0.0008]} d={0.0015} c="#3a5a8c" />
      {/* tiga ikon bulat: suhu ruang, kocok, simpan dingin setelah dibuka */}
      {[-0.06, 0, 0.06].map((x, i) => (
        <group key={i} position={[x, 0.14, 0]}>
          <Cakram r={0.017} c={['#e8f3ff', '#eef8ec', '#fff5e0'][i]} />
          <mesh position={[0, 0, 0.0012]} userData={{ garisTipis: 0 }}>
            <torusGeometry args={[0.017, 0.0011, 6, 32]} /><M c={TINTA} e={TINTA} ei={0.4} r={0.5} />
          </mesh>
          {i === 0 && (
            <group>
              <Plat p={[0, 0.002]} z={0.0012} s={[0.004, 0.018]} c="#c9302c" />
              <Cakram p={[0, -0.008]} z={0.0012} r={0.0045} c="#c9302c" />
              {[0, 1, 2].map((k) => <Plat key={k} p={[0.005, 0.008 - k * 0.004]} z={0.0012} s={[0.003, 0.0009]} c={TINTA} />)}
            </group>
          )}
          {i === 1 && (
            <group>
              <Plat p={[0, 0]} z={0.0012} s={[0.008, 0.016]} rot={0.35} c={aksen} tetap={tetap} />
              <PanahLengkung r={0.011} mulai={2.1} busur={1.3} c={TINTA} tabung={0.0009} kepala={0.0028} z={0.0008} />
              <PanahLengkung r={0.011} mulai={-1.0} busur={1.3} c={TINTA} tabung={0.0009} kepala={0.0028} z={0.0008} />
            </group>
          )}
          {i === 2 && (
            <group>
              {[0, 1, 2].map((k) => <Plat key={k} p={[0, 0]} z={0.0012} s={[0.02, 0.0016]} rot={(k * Math.PI) / 3} c="#2f7fc8" />)}
              <Cakram r={0.0025} z={0.0014} c="#2f7fc8" />
            </group>
          )}
        </group>
      ))}
      <Teks t="SIMPAN DI SUHU RUANG" p={[0, 0.112, 0.0008]} d={0.0012} c={ABU[3]} />

      {/* ---- area label tanggal ---- */}
      <group position={[0, -0.065, 0]}>
        {/* bingkai aksen */}
        <Plat p={[0, 0]} s={[lebarLabel + 0.012, 0.118]} c={aksen} tetap={tetap} t={0.0009} />
        {/* bidang putih kosong tempat tinta tanggal */}
        <Plat p={[0, 0]} z={0.0009} s={[lebarLabel, 0.106]} c="#fdfdfb" t={0.0008} />
        {/* garis bingkai tipis dalam */}
        {[[0, 0.047, lebarLabel - 0.01, 0.0012], [0, -0.047, lebarLabel - 0.01, 0.0012], [-(lebarLabel / 2 - 0.005), 0, 0.0012, 0.095], [lebarLabel / 2 - 0.005, 0, 0.0012, 0.095]].map(([x, y, w, h], i) => (
          <Plat key={i} p={[x, y]} z={0.0017} s={[w, h]} c={ABU[0]} />
        ))}
        <Teks t="BAIK DIGUNAKAN" p={[0, 0.036, 0.0017]} d={0.0017} c={TINTA} />
        <Teks t="SEBELUM:" p={[0, 0.022, 0.0017]} d={0.0017} c={TINTA} />
        {/* garis putus-putus tempat cetak */}
        {Array.from({ length: 14 }).map((_, i) => (
          <Plat key={'pt' + i} p={[-0.075 + i * 0.0115, 0.012]} z={0.0017} s={[0.006, 0.0008]} c={ABU[2]} />
        ))}
        {/* tinta tanggal dot-matrix (bisa diganti lewat props.teks) */}
        <Teks t={t} p={[0, -0.008, 0.0017]} d={d} mode="titik" c="#111622" />
        {/* kode batch & jam produksi */}
        <Teks t="LOT A0712  08:42" p={[0, -0.034, 0.0017]} d={0.0015} mode="titik" c="#2a3142" />
      </group>

      {/* ---- blok klaim: gelas susu + "tanpa pengawet" (kiri) & cap UHT (kanan, tempat stiker centang) ---- */}
      <group position={[-0.045, 0.052, 0]}>
        <Plat p={[0, 0]} s={[0.1, 0.082]} c="#e6f2ff" />
        <Plat p={[0, 0.039]} z={0.0008} s={[0.1, 0.0016]} c={aksen} tetap={tetap} />
        <Plat p={[0, -0.039]} z={0.0008} s={[0.1, 0.0016]} c={aksen} tetap={tetap} />
        {/* gelas susu */}
        <group position={[-0.028, 0.002, 0]}>
          <Plat p={[0, 0]} z={0.0008} s={[0.026, 0.044]} c="#cfe3f5" />
          <Plat p={[0, -0.005]} z={0.0014} s={[0.022, 0.032]} c="#ffffff" />
          <Cakram p={[0, 0.011]} z={0.0016} r={0.011} sy={0.3} c="#f4f7fb" />
          <Plat p={[0.009, 0.004]} z={0.002} s={[0.002, 0.03]} c="#ffffff" op={0.9} />
          <Plat p={[0, -0.0225]} z={0.0016} s={[0.028, 0.002]} c={ABU[0]} />
        </group>
        <Teks t="TANPA" p={[0.016, 0.014, 0.0008]} d={0.0017} c={TINTA} />
        <Teks t="PENGAWET" p={[0.016, 0.0, 0.0008]} d={0.0011} c={TINTA} />
        <Teks t="+ VIT A D" p={[0.016, -0.016, 0.0008]} d={0.0011} c="#3a5a8c" />
      </group>
      <group position={[0.05, 0.052, 0]}>
        <Cakram r={0.036} c="#eef1f5" />
        <mesh position={[0, 0, 0.0012]} userData={{ garisTipis: 0 }}>
          <torusGeometry args={[0.033, 0.0012, 6, 40]} /><M c={ABU[3]} e={ABU[3]} ei={0.3} r={0.5} />
        </mesh>
        {Array.from({ length: 24 }).map((_, i) => {
          const a = (i / 24) * Math.PI * 2;
          return <Plat key={i} p={[Math.cos(a) * 0.029, Math.sin(a) * 0.029]} z={0.0008} s={[0.0035, 0.0012]} rot={a} c={ABU[2]} />;
        })}
        <Teks t="UHT" p={[0, 0.008, 0.0008]} d={0.0034} c={TINTA} />
        <Teks t="140 C" p={[0, -0.012, 0.0008]} d={0.0018} c={TINTA} />
      </group>

      {/* lencana centang (stiker timbul, menutup cap UHT) */}
      {centang && (
        <group position={[0.05, 0.052, 0.003]} scale={[pop * denyut, pop * denyut, 1]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} userData={{ tetapMaterial: true }}>
            <cylinderGeometry args={[0.041, 0.041, 0.004, 40]} /><meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, 0.0022]} userData={{ tetapMaterial: true }}>
            <torusGeometry args={[0.037, 0.004, 8, 40]} /><meshBasicMaterial color={warnaCentang} toneMapped={false} />
          </mesh>
          <group scale={[1.3, 1.3, 1]}><Centang c={warnaCentang} /></group>
        </group>
      )}

      {/* tulisan kecil produsen di bawah label */}
      <TulisanKecil x={0} y={-0.148} lebar={0.17} baris={5} seed={11} />
      {/* logo halal-ish fiktif (lingkaran bertuliskan) */}
      <group position={[0.07, -0.21, 0]}>
        <Cakram r={0.014} c="#2e8b57" />
        <Cakram r={0.011} z={0.0008} c="#ffffff" />
        <Teks t="OK" p={[0, 0, 0.0016]} d={0.0016} c="#2e8b57" />
      </group>
    </Sisi>
  );
};

/* bentuk ✓ dari dua batang */
const Centang = ({ c }) => {
  const a = [-0.016, 0.001], b = [-0.004, -0.012], k = [0.018, 0.014];
  const batang = (p, q, key) => {
    const dx = q[0] - p[0], dy = q[1] - p[1];
    return (
      <mesh key={key} position={[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.0045]} rotation={[0, 0, Math.atan2(dy, dx)]} userData={{ tetapMaterial: true }}>
        <boxGeometry args={[Math.hypot(dx, dy) + 0.0075, 0.0075, 0.004]} /><meshBasicMaterial color={c} toneMapped={false} />
      </mesh>
    );
  };
  return <group>{batang(a, b, 1)}{batang(b, k, 2)}</group>;
};

/* ================= PANEL BELAKANG (-X): tabel gizi & kode batang ================= */
const BARIS_GIZI = [
  ['TAKARAN SAJI', '200 ML'], ['ENERGI', '130 KKAL'], ['LEMAK', '7 G'], ['PROTEIN', '6 G'],
  ['KARBOHIDRAT', '10 G'], ['GULA', '10 G'], ['KALSIUM', '30%'],
];
const PanelBelakang = () => (
  <Sisi sisi="belakang">
    <group position={[0, 0.09, 0]}>
      <Plat p={[0, 0]} s={[0.186, 0.168]} c="#fefefe" />
      {/* bingkai tabel */}
      {[[0, 0.083, 0.186, 0.0022], [0, -0.083, 0.186, 0.0022], [-0.092, 0, 0.0022, 0.168], [0.092, 0, 0.0022, 0.168]].map(([x, y, w, h], i) => (
        <Plat key={i} p={[x, y]} z={0.0008} s={[w, h]} c={TINTA} />
      ))}
      <Plat p={[0, 0.064]} z={0.0008} s={[0.182, 0.03]} c="#1d2a44" />
      <Teks t="INFORMASI" p={[0, 0.071, 0.0016]} d={0.0017} c="#ffffff" />
      <Teks t="NILAI GIZI" p={[0, 0.058, 0.0016]} d={0.0017} c="#ffffff" />
      {BARIS_GIZI.map(([kiri, kanan], i) => {
        const y = 0.038 - i * 0.017;
        return (
          <group key={i}>
            <Teks t={kiri} p={[-0.085, y, 0.0008]} d={0.0013} rata="kiri" c={TINTA} />
            <Teks t={kanan} p={[0.085, y, 0.0008]} d={0.0013} rata="kanan" c={TINTA} />
            <Plat p={[0, y - 0.0085]} z={0.0008} s={[0.178, i === 0 ? 0.0022 : 0.0009]} c={i === 0 ? TINTA : ABU[2]} />
          </group>
        );
      })}
    </group>
    {/* komposisi (tulisan kecil) */}
    <Teks t="KOMPOSISI:" p={[-0.09, -0.01, 0.0008]} d={0.0014} rata="kiri" c={TINTA} />
    <TulisanKecil x={0} y={-0.022} lebar={0.18} baris={4} seed={31} />
    {/* kode batang */}
    <group position={[0, -0.12, 0]}>
      <Plat p={[0, 0]} s={[0.12, 0.07]} c="#ffffff" />
      {(() => {
        const batang = []; let x = -0.052, i = 0;
        while (x < 0.052) {
          const w = 0.0008 + Math.floor(acak(i + 100) * 3) * 0.0007;
          const panjang = i < 3 || i > 52 || (i > 26 && i < 30) ? 0.05 : 0.044;
          if (i % 2 === 0) batang.push(<Plat key={i} p={[x + w / 2, 0.004 - (0.05 - panjang) / 2]} z={0.0008} s={[w, panjang]} c="#111111" />);
          x += w + 0.0004; i++;
        }
        return batang;
      })()}
      <Teks t="8 991234 567890" p={[0, -0.028, 0.0008]} d={0.0011} c="#111111" />
    </group>
    {/* nomor izin edar fiktif */}
    <Teks t="MD 205131009876" p={[0, -0.18, 0.0008]} d={0.0015} c={TINTA} />
    <TulisanKecil x={0} y={-0.198} lebar={0.17} baris={3} seed={47} />
  </Sisi>
);

/* ================= PANEL SAMPING (-Z): daur ulang & volume ================= */
const PanelKiri = ({ aksen, tetap }) => (
  <Sisi sisi="kiri">
    <Teks t="1 L" p={[0, 0.19, 0.0008]} d={0.0075} c={aksen} tetap={tetap} />
    <Teks t="1000 ML" p={[0, 0.158, 0.0008]} d={0.0022} c={TINTA} />
    {/* logo daur ulang */}
    <group position={[0, 0.08, 0]}>
      <Cakram r={0.04} c="#eaf5ea" />
      {[0, 1, 2].map((k) => (
        <PanahLengkung key={k} r={0.026} mulai={k * (Math.PI * 2 / 3) + 0.25} busur={1.45} c="#2e8b57" tabung={0.0032} kepala={0.0075} z={0.0008} />
      ))}
    </group>
    <Teks t="DAUR ULANG" p={[0, 0.026, 0.0008]} d={0.0022} c="#2e8b57" />
    <Teks t="KARTON" p={[0, 0.008, 0.0008]} d={0.0016} c={ABU[3]} />
    {/* petunjuk buka: 3 langkah bergambar */}
    {[0, 1, 2].map((i) => (
      <group key={i} position={[-0.06 + i * 0.06, -0.05, 0]}>
        <Plat p={[0, 0]} s={[0.05, 0.05]} c={['#f0f6ff', '#f5f5f0', '#f0f6ff'][i]} />
        <Plat p={[0, 0.024]} z={0.0008} s={[0.05, 0.0015]} c={ABU[0]} />
        <Teks t={String(i + 1)} p={[-0.018, 0.016, 0.0008]} d={0.0014} c={TINTA} />
        <Cakram p={[0, -0.002]} z={0.0008} r={0.011} c={aksen} tetap={tetap} />
        {i === 0 && <PanahLengkung r={0.016} mulai={0.3} busur={2.2} c={TINTA} tabung={0.0011} kepala={0.0035} z={0.0012} />}
        {i === 1 && <Plat p={[0, 0.016]} z={0.0012} s={[0.002, 0.012]} c={TINTA} />}
        {i === 2 && <Cakram p={[0.012, -0.016]} z={0.0012} r={0.005} c="#ffffff" />}
      </group>
    ))}
    <TulisanKecil x={0} y={-0.1} lebar={0.17} baris={6} seed={63} />
    <Teks t="DIPRODUKSI OLEH PT SAPIKU" p={[0, -0.145, 0.0008]} d={0.0012} c={ABU[3]} />
  </Sisi>
);

/* ================= KOMPONEN UTAMA ================= */
export default function SusuKarton(props) {
  const frame = props.frame || 0;
  const warnaProp = rapikanWarna(props.warna);
  const tetap = !!warnaProp;                         // diwarnai per adegan → warna aksen tetap di semua gaya
  const aksen = warnaProp || '#1f6fd1';
  const centang = props.centang != null ? !!props.centang : (warnaProp ? keHijau(warnaProp) : false);
  const warnaCentang = warnaProp && keHijau(warnaProp) ? warnaProp : warnaProp ? warnaProp : '#2ecc40';
  // diangkat/dibawa: bergoyang kecil; diam: tenang
  const goyang = props.bergerak ? Math.sin(frame / 6) * 0.05 : 0;
  const angkat = props.bergerak ? Math.abs(Math.sin(frame / 6)) * 0.015 : 0;
  // cincin sorot di lantai (hanya bila diwarnai)
  const denyut = (frame % 36) / 36;

  return (
    <group>
      {/* bayangan kontak di lantai */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0012, 0]} userData={{ tetapMaterial: true }}>
        <circleGeometry args={[W * 0.78, 40]} /><meshBasicMaterial color="#000000" transparent opacity={0.16} depthWrite={false} />
      </mesh>
      {tetap && (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} userData={{ tetapMaterial: true }}>
            <ringGeometry args={[W * 0.82, W * 0.9, 48]} /><meshBasicMaterial color={aksen} transparent opacity={0.85} toneMapped={false} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0025, 0]} scale={1 + denyut * 0.6} userData={{ tetapMaterial: true }}>
            <ringGeometry args={[W * 0.86, W * 0.9, 48]} /><meshBasicMaterial color={aksen} transparent opacity={0.6 * (1 - denyut)} toneMapped={false} depthWrite={false} />
          </mesh>
        </group>
      )}

      <group position={[0, angkat, 0]} rotation={[goyang * 0.4, 0, goyang]}>
        {/* bentuk utama */}
        <Badan />
        {/* pita aksen atas & bawah melingkar */}
        <Pita y={H - 0.032} h={0.05} c={aksen} tetap={tetap} />
        <Pita y={0.04} h={0.05} c={aksen} tetap={tetap} />
        {/* atap pelana + sirip + tutup ulir */}
        <Pelana aksen={aksen} tetap={tetap} frame={frame} />
        {/* panel-panel cetakan */}
        <PanelDepan aksen={aksen} tetap={tetap} />
        <PanelTanggal aksen={aksen} tetap={tetap} teks={props.teks} centang={centang} frame={frame} warnaCentang={warnaCentang} />
        <PanelBelakang />
        <PanelKiri aksen={aksen} tetap={tetap} />
      </group>
    </group>
  );
}
