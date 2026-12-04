import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * grafik_lingkaran — diagram pie pajangan (display stand) setinggi ±1,8 m.
 * Acuan dunia nyata: papan infografis akrilik bulat Ø 1,16 m yang dipasang di tiang display beralas bundar berpemberat
 * (seperti di pameran / lobi kantor). Muka papan biru tua bergaris putih (cetak biru), potongan pie dari akrilik tebal
 * berbevel dengan garis tepi putih timbul, tiap potongan diberi pola arsir berbeda. Potongan terbesar (35%) dari akrilik
 * kuning #FFCF5A dilepas keluar & maju di atas tiang penyangga (standoff), di bekas tempatnya ada bayangan bergaris putus-putus.
 * Di bawahnya pelat label: legenda warna + teks kecil "SUMBER: SURVEI 2024". Lampu sorot leher-angsa di atas papan.
 * Gerak (dari props.frame): potongan kuning maju-mundur pelan & berdenyut, garis putus-putus berjalan, lampu sorot berkedip halus,
 * goyang kecil saat bergerak.
 */

export const meta = {
  nama: 'grafik_lingkaran',
  jenis: 'properti',
  keterangan: 'diagram pie bergaris putih Ø ±1 m di tiang display, potongan kuning 35% terangkat keluar dengan angka, teks sumber di bawahnya',
  ukuran: 1.85,
};

/* ---------- bantu ---------- */
const acak = (i) => {
  const v = (Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1;
  return v < 0 ? v + 1 : v;
};
const UD_KECIL = { garisTipis: 0 };
const M = ({ c, r = 0.6, m = 0, e, ei = 0, o }) => (
  <meshStandardMaterial
    color={c}
    roughness={r}
    metalness={m}
    emissive={e || '#000000'}
    emissiveIntensity={ei}
    transparent={o != null}
    opacity={o ?? 1}
  />
);
const D = Math.PI / 180;

/* ---------- ukuran utama ---------- */
const R = 0.5;          // jari-jari pie
const RB = 0.58;        // jari-jari papan belakang
const HC = 1.1;         // tinggi pusat pie
const PUTIH = '#f6f8fb';
const NAVY = '#1d2d4b';
const KUNING = '#FFCF5A';

/* data pie (persen) — potongan pertama = sorotan kuning */
const DATA = [
  { p: 35, c: KUNING },
  { p: 25, c: '#5d7395', pola: 'busur' },
  { p: 18, c: '#7488a8', pola: 'jari' },
  { p: 13, c: '#4c6086', pola: 'titik' },
  { p: 9, c: '#8a9bb7', pola: 'silang' },
];
const TENGAH_KUNING = 40; // derajat, arah potongan kuning (kanan-atas)
const SUDUT = (() => {
  let a = TENGAH_KUNING - (DATA[0].p * 3.6) / 2;
  return DATA.map((d) => {
    const a0 = a;
    const a1 = a + d.p * 3.6;
    a = a1;
    return { ...d, a0: a0 * D, a1: a1 * D, mid: ((a0 + a1) / 2) * D };
  });
})();

/* ---------- huruf 5x7 ---------- */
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
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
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
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
};

/* teks piksel di bidang XY (menghadap +Z) */
const Teks = ({ t, p = [0, 0, 0], d = 0.01, c = PUTIH, tebal = 0.002, rata = 'tengah', e, ei = 0 }) => {
  const isi = useMemo(() => {
    const kar = String(t).toUpperCase().split('');
    const total = kar.length * 6 * d - d;
    const x0 = rata === 'tengah' ? -total / 2 : rata === 'kanan' ? -total : 0;
    const hasil = [];
    kar.forEach((ch, ci) => {
      const g = HURUF[ch];
      if (!g) return;
      const xc = x0 + ci * 6 * d;
      g.forEach((baris, r) => {
        let k = 0;
        while (k < 5) {
          if (baris[k] === '1') {
            let j = k;
            while (j < 5 && baris[j] === '1') j++;
            hasil.push({ x: xc + ((k + j) / 2) * d, y: (3 - r) * d, w: (j - k) * d, k: `${ci}-${r}-${k}` });
            k = j;
          } else k++;
        }
      });
    });
    return hasil;
  }, [t, d, rata]);
  return (
    <group position={p}>
      {isi.map((h) => (
        <mesh key={h.k} position={[h.x, h.y, tebal / 2]} userData={UD_KECIL}>
          <boxGeometry args={[h.w * 0.97, d * 0.94, tebal]} />
          <M c={c} r={0.45} e={e} ei={ei} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- geometri potongan pie (akrilik berbevel) ---------- */
const Potongan = ({ a0, a1, r, tebal, bevel, c, rough = 0.35, e, ei = 0, z = 0 }) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.absarc(0, 0, r, a0, a1, false);
    s.lineTo(0, 0);
    return new THREE.ExtrudeGeometry(s, {
      depth: tebal,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 64,
    });
  }, [a0, a1, r, tebal, bevel]);
  return (
    <mesh geometry={geo} position={[0, 0, z + bevel]}>
      <M c={c} r={rough} m={0.05} e={e} ei={ei} />
    </mesh>
  );
};

/* sektor datar (bayangan bekas potongan) */
const Sektor = ({ a0, a1, r, c, z }) => {
  const geo = useMemo(() => new THREE.CircleGeometry(r, 64, a0, a1 - a0), [a0, a1, r]);
  return (
    <mesh geometry={geo} position={[0, 0, z]} userData={UD_KECIL}>
      <M c={c} r={0.9} />
    </mesh>
  );
};

/* garis putih: busur & jari-jari */
const Busur = ({ r, a0, a1, tube = 0.006, z, c = PUTIH, seg = 64, ei = 0 }) => (
  <mesh position={[0, 0, z]} rotation={[0, 0, a0]}>
    <torusGeometry args={[r, tube, 8, seg, a1 - a0]} />
    <M c={c} r={0.4} e={c} ei={ei} />
  </mesh>
);
const Jari = ({ a, r0 = 0, r1, w = 0.012, z, c = PUTIH, ei = 0, ud }) => (
  <mesh position={[Math.cos(a) * (r0 + r1) / 2, Math.sin(a) * (r0 + r1) / 2, z]} rotation={[0, 0, a]} userData={ud}>
    <boxGeometry args={[r1 - r0, w, w * 0.8]} />
    <M c={c} r={0.4} e={c} ei={ei} />
  </mesh>
);

/* pola arsir berbeda tiap potongan (garis putih tipis seperti gambar teknik) */
const Pola = ({ s, z }) => {
  const pad = 4 * D;
  const a0 = s.a0 + pad;
  const a1 = s.a1 - pad;
  if (s.pola === 'busur') {
    return (
      <group>
        {[0.12, 0.19, 0.26, 0.33, 0.4].map((rr, i) => (
          <Busur key={i} r={rr} a0={a0 + 0.03 / rr} a1={a1 - 0.03 / rr} tube={0.0022} z={z} c={i % 2 ? '#dfe7f2' : '#eef2f8'} seg={40} />
        ))}
      </group>
    );
  }
  if (s.pola === 'jari') {
    const n = Math.floor((a1 - a0) / (5 * D));
    return (
      <group>
        {Array.from({ length: n }).map((_, i) => (
          <Jari key={i} a={a0 + (i + 0.5) * ((a1 - a0) / n)} r0={0.1 + acak(i + 3) * 0.03} r1={0.42 + acak(i + 9) * 0.03} w={0.0035} z={z} c="#e6edf6" ud={UD_KECIL} />
        ))}
      </group>
    );
  }
  if (s.pola === 'titik') {
    const titik = [];
    [0.14, 0.21, 0.28, 0.35, 0.42].forEach((rr, ri) => {
      const n = Math.max(1, Math.floor(((a1 - a0) * rr) / 0.045));
      for (let k = 0; k < n; k++) {
        const a = a0 + ((k + 0.5) / n) * (a1 - a0);
        titik.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr, k: `${ri}-${k}`, s: 0.0055 + acak(ri * 10 + k) * 0.0015 });
      }
    });
    return (
      <group>
        {titik.map((t) => (
          <mesh key={t.k} position={[t.x, t.y, z]} userData={UD_KECIL}>
            <sphereGeometry args={[t.s, 12, 8]} />
            <M c="#eef2f8" r={0.4} />
          </mesh>
        ))}
      </group>
    );
  }
  if (s.pola === 'silang') {
    const sil = [];
    [0.18, 0.28, 0.38].forEach((rr, ri) => {
      const n = Math.max(1, Math.floor(((a1 - a0) * rr) / 0.06));
      for (let k = 0; k < n; k++) {
        const a = a0 + ((k + 0.5) / n) * (a1 - a0);
        sil.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr, k: `${ri}-${k}` });
      }
    });
    return (
      <group>
        {sil.map((t) => (
          <group key={t.k} position={[t.x, t.y, z]}>
            <mesh userData={UD_KECIL}><boxGeometry args={[0.022, 0.0035, 0.002]} /><M c="#eef2f8" r={0.4} /></mesh>
            <mesh userData={UD_KECIL}><boxGeometry args={[0.0035, 0.022, 0.002]} /><M c="#eef2f8" r={0.4} /></mesh>
          </group>
        ))}
      </group>
    );
  }
  return null;
};

/* ---------- papan belakang (bulat, biru tua) ---------- */
const PapanBelakang = () => {
  const ticks = Array.from({ length: 50 }).map((_, i) => {
    const a = (i / 50) * Math.PI * 2 + TENGAH_KUNING * D;
    const besar = i % 5 === 0;
    return { a, besar, k: i };
  });
  const baut = Array.from({ length: 8 }).map((_, i) => (i / 8) * Math.PI * 2 + (22.5 + 3.6) * D);
  return (
    <group>
      {/* pelat akrilik biru tua (tepi ±0,02 m) */}
      <mesh position={[0, 0, -0.011]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[RB, RB, 0.02, 96]} />
        <M c={NAVY} r={0.55} />
      </mesh>
      {/* pita tepi logam */}
      <mesh position={[0, 0, -0.011]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[RB + 0.004, RB + 0.004, 0.026, 96, 1, true]} />
        <meshStandardMaterial color="#8c96a8" roughness={0.35} metalness={0.8} side={THREE.DoubleSide} />
      </mesh>
      {/* nada muka: cincin tepi sedikit lebih gelap & cincin dalam sedikit terang */}
      <mesh position={[0, 0, 0.0004]} userData={UD_KECIL}>
        <ringGeometry args={[R + 0.012, RB - 0.002, 96]} />
        <M c="#18263f" r={0.7} />
      </mesh>
      <mesh position={[0, 0, 0.0006]} userData={UD_KECIL}>
        <ringGeometry args={[R + 0.004, R + 0.012, 96]} />
        <M c="#2a3d60" r={0.7} />
      </mesh>
      {/* lingkar luar putih (garis tepi cetak biru) */}
      <Busur r={RB - 0.008} a0={0} a1={Math.PI * 2} tube={0.004} z={0.002} seg={128} />
      <Busur r={R + 0.008} a0={0} a1={Math.PI * 2} tube={0.0018} z={0.002} seg={128} c="#c9d4e4" />
      {/* skala persen: 50 strip kecil, tiap 10% strip panjang */}
      {ticks.map((t) => (
        <Jari key={t.k} a={t.a} r0={R + 0.014} r1={R + (t.besar ? 0.045 : 0.03)} w={t.besar ? 0.004 : 0.0025} z={0.002} c={t.besar ? PUTIH : '#c3cee0'} ud={UD_KECIL} />
      ))}
      {/* baut pemasang di tepi */}
      {baut.map((a, i) => (
        <group key={i} position={[Math.cos(a) * (RB - 0.026), Math.sin(a) * (RB - 0.026), 0]}>
          <mesh position={[0, 0, 0.002]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.011, 0.011, 0.003, 16]} />
            <M c="#a9b2c0" r={0.3} m={0.85} />
          </mesh>
          <mesh position={[0, 0, 0.006]} rotation={[Math.PI / 2, (i * 17) * D, 0]}>
            <cylinderGeometry args={[0.0075, 0.0085, 0.005, 6]} />
            <M c={i % 3 === 0 ? '#7d8796' : '#b8c0cc'} r={0.3} m={0.9} />
          </mesh>
        </group>
      ))}
      {/* sisi belakang: panel komposit aluminium abu, alur melingkar & paku keling */}
      <mesh position={[0, 0, -0.0215]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[RB - 0.004, 96]} />
        <M c="#6b7383" r={0.45} m={0.55} />
      </mesh>
      {[0.18, 0.34, 0.5].map((rr, i) => (
        <mesh key={`g${i}`} position={[0, 0, -0.022]}>
          <torusGeometry args={[rr, 0.0025, 6, 96]} />
          <M c={['#565d6b', '#7c8494', '#4f5664'][i]} r={0.5} m={0.6} />
        </mesh>
      ))}
      {Array.from({ length: 32 }).map((_, i) => {
        const a = (i / 32) * Math.PI * 2;
        return (
          <mesh key={`k${i}`} position={[Math.cos(a) * (RB - 0.02), Math.sin(a) * (RB - 0.02), -0.0225]} rotation={[-Math.PI / 2, 0, 0]} userData={UD_KECIL}>
            <sphereGeometry args={[0.0045, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <M c={acak(i) > 0.7 ? '#8d95a3' : '#b2b9c4'} r={0.3} m={0.85} />
          </mesh>
        );
      })}
      {/* gores & noda halus di panel belakang */}
      {Array.from({ length: 9 }).map((_, i) => {
        const a = acak(i + 100) * Math.PI * 2;
        const rr = 0.1 + acak(i + 110) * 0.38;
        return (
          <mesh key={`n${i}`} position={[Math.cos(a) * rr, Math.sin(a) * rr, -0.0218]} rotation={[0, Math.PI, acak(i + 120) * 3]} userData={UD_KECIL}>
            <planeGeometry args={[0.03 + acak(i + 130) * 0.08, 0.002 + acak(i + 140) * 0.003]} />
            <M c={i % 2 ? '#848c9a' : '#5f6675'} r={0.6} />
          </mesh>
        );
      })}
      {/* stiker peringatan kuning-hitam */}
      <group position={[-0.24, 0.26, -0.0222]} rotation={[0, Math.PI, 0]}>
        <mesh userData={UD_KECIL}><planeGeometry args={[0.09, 0.05]} /><M c="#f2c440" r={0.7} /></mesh>
        {Array.from({ length: 6 }).map((_, i) => (
          <mesh key={i} position={[-0.0375 + i * 0.015, -0.017, 0.0004]} rotation={[0, 0, 0.7]} userData={UD_KECIL}>
            <planeGeometry args={[0.005, 0.016]} />
            <M c="#1b1b1b" r={0.8} />
          </mesh>
        ))}
        <Teks t="AKRILIK" d={0.0022} p={[0, 0.008, 0.0004]} c="#1b1b1b" tebal={0.0004} />
      </group>
      {/* sisi belakang: rusuk penguat aluminium + stiker inventaris */}
      {[0, 60, 120].map((deg, i) => (
        <mesh key={i} position={[0, 0, -0.026]} rotation={[0, 0, deg * D]}>
          <boxGeometry args={[RB * 1.8, 0.03, 0.012]} />
          <M c={i === 1 ? '#9aa3b2' : '#a8b0bd'} r={0.4} m={0.75} />
        </mesh>
      ))}
      {[0, 60, 120, 180, 240, 300].map((deg, i) => (
        <mesh key={`p${i}`} position={[Math.cos(deg * D) * RB * 0.86, Math.sin(deg * D) * RB * 0.86, -0.034]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.006, 10]} />
          <M c="#6f7886" r={0.3} m={0.9} />
        </mesh>
      ))}
      <group position={[0.2, -0.3, -0.0222]} rotation={[0, Math.PI, 0]}>
        <mesh userData={UD_KECIL}><planeGeometry args={[0.12, 0.05]} /><M c="#e9e4d6" r={0.9} /></mesh>
        <Teks t="INV-0412" d={0.0022} p={[0, 0.008, 0.0005]} c="#33363d" tebal={0.0004} />
        {Array.from({ length: 18 }).map((_, i) => (
          <mesh key={i} position={[-0.045 + i * 0.0053, -0.012, 0.0006]} userData={UD_KECIL}>
            <planeGeometry args={[0.0014 + acak(i) * 0.0022, 0.014]} />
            <M c="#222428" r={0.9} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/* ---------- potongan-potongan pie ---------- */
const PotonganBiasa = ({ s, i }) => {
  const celah = 0.006;
  const ox = Math.cos(s.mid) * celah;
  const oy = Math.sin(s.mid) * celah;
  const tebal = 0.022;
  const bev = 0.003;
  const zMuka = tebal + bev * 2;
  const rLbl = 0.33;
  return (
    <group position={[ox, oy, 0]}>
      <Potongan a0={s.a0} a1={s.a1} r={R - bev} tebal={tebal} bevel={bev} c={s.c} rough={0.4 + i * 0.04} />
      {/* garis tepi putih timbul */}
      <Busur r={R - 0.002} a0={s.a0 + 0.004} a1={s.a1 - 0.004} tube={0.0055} z={zMuka} />
      <Jari a={s.a0 + 0.012} r1={R - 0.004} w={0.009} z={zMuka} />
      <Jari a={s.a1 - 0.012} r1={R - 0.004} w={0.009} z={zMuka} />
      {/* pola arsir */}
      <Pola s={s} z={zMuka + 0.0005} />
      {/* label persen kecil putih dengan pelat gelap */}
      <group position={[Math.cos(s.mid) * rLbl, Math.sin(s.mid) * rLbl, zMuka + 0.001]}>
        <mesh userData={UD_KECIL}>
          <planeGeometry args={[String(s.p).length * 0.04 + 0.05, 0.065]} />
          <M c="#16233b" r={0.8} />
        </mesh>
        <Teks t={`${s.p}%`} d={0.0072} p={[0, 0.0005, 0.0005]} tebal={0.0025} />
      </group>
    </group>
  );
};

/* potongan kuning yang terangkat keluar */
const PotonganSorot = ({ s, frame, warna }) => {
  const t = frame || 0;
  const tarik = 0.1 + Math.sin(t / 20) * 0.018;        // keluar menjauh dari pusat
  const angkat = 0.075 + Math.sin(t / 20 + 0.6) * 0.012; // maju ke arah kamera
  const denyut = 0.28 + 0.12 * (0.5 + 0.5 * Math.sin(t / 9));
  const ox = Math.cos(s.mid) * tarik;
  const oy = Math.sin(s.mid) * tarik;
  const tebal = 0.034;
  const bev = 0.005;
  const zMuka = angkat + tebal + bev * 2;
  const rAngka = 0.27;
  const skala = 1 + 0.025 * Math.sin(t / 9);
  const c = warna || KUNING;
  const standoff = [
    [0.12, 0],
    [0.3, -0.18],
    [0.3, 0.18],
  ];
  return (
    <group position={[ox, oy, 0]}>
      {/* akrilik kuning tebal berbevel */}
      <Potongan a0={s.a0} a1={s.a1} r={R + 0.01} tebal={tebal} bevel={bev} c={c} rough={0.28} e={c} ei={denyut} z={angkat} />
      {/* lapisan muka sedikit lebih terang (lis dalam) */}
      <Potongan a0={s.a0 + 0.05} a1={s.a1 - 0.05} r={R - 0.04} tebal={0.002} bevel={0.0015} c="#ffd979" rough={0.32} z={zMuka - 0.002} />
      {/* garis tepi putih & kuning tua */}
      <Busur r={R + 0.01} a0={s.a0 + 0.004} a1={s.a1 - 0.004} tube={0.0065} z={zMuka} />
      <Busur r={R - 0.035} a0={s.a0 + 0.07} a1={s.a1 - 0.07} tube={0.0022} z={zMuka + 0.0015} c="#e0a92e" />
      <Jari a={s.a0 + 0.012} r1={R + 0.006} w={0.01} z={zMuka} />
      <Jari a={s.a1 - 0.012} r1={R + 0.006} w={0.01} z={zMuka} />
      {/* sisi lengkung lebih gelap (nada kuning tua) */}
      <mesh position={[0, 0, angkat + bev + tebal / 2]} rotation={[0, 0, s.a0]}>
        <torusGeometry args={[R + 0.0155, 0.0035, 6, 64, s.a1 - s.a0]} />
        <M c="#e7b23e" r={0.35} />
      </mesh>
      {/* tiang penyangga (standoff) baja ke papan */}
      {standoff.map(([rr, da], i) => {
        const a = s.mid + da;
        return (
          <group key={i} position={[Math.cos(a) * rr, Math.sin(a) * rr, 0]}>
            <mesh position={[0, 0, angkat / 2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.009, 0.009, angkat, 16]} />
              <M c="#c4cad3" r={0.22} m={0.9} />
            </mesh>
            <mesh position={[0, 0, 0.003]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.014, 0.016, 0.006, 16]} />
              <M c="#8b939f" r={0.3} m={0.85} />
            </mesh>
            {/* kepala baut di muka akrilik */}
            <mesh position={[0, 0, zMuka + 0.002]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.011, 0.012, 0.004, 16]} />
              <M c="#d9dde3" r={0.2} m={0.9} />
            </mesh>
            <mesh position={[0, 0, zMuka + 0.0045]} rotation={[0, 0, (i * 40) * D]} userData={UD_KECIL}>
              <boxGeometry args={[0.014, 0.002, 0.001]} />
              <M c="#5a616c" r={0.5} m={0.6} />
            </mesh>
          </group>
        );
      })}
      {/* angka besar di tengah potongan */}
      <group position={[Math.cos(s.mid) * rAngka, Math.sin(s.mid) * rAngka + 0.008, zMuka + 0.0015]} scale={[skala, skala, 1]}>
        {/* bayangan angka (timbul) */}
        <Teks t={`${s.p}%`} d={0.0165} p={[0.003, -0.003, 0]} c="#c98f1f" tebal={0.004} />
        <Teks t={`${s.p}%`} d={0.0165} p={[0, 0, 0.002]} c={NAVY} tebal={0.006} />
        {/* garis bawah putih kecil */}
        <mesh position={[0, -0.085, 0.003]}>
          <boxGeometry args={[0.15, 0.007, 0.004]} />
          <M c={PUTIH} r={0.4} />
        </mesh>
        {[-0.083, 0.083].map((x) => (
          <mesh key={x} position={[x, -0.085, 0.003]} userData={UD_KECIL}>
            <sphereGeometry args={[0.006, 12, 8]} />
            <M c={PUTIH} r={0.4} />
          </mesh>
        ))}
      </group>
      {/* kilau sudut akrilik */}
      {[0.42, 0.36].map((rr, i) => {
        const a = s.a1 - 0.18 - i * 0.05;
        return (
          <mesh key={i} position={[Math.cos(a) * rr, Math.sin(a) * rr, zMuka + 0.0012]} rotation={[0, 0, a + Math.PI / 2]} userData={UD_KECIL}>
            <boxGeometry args={[0.06 - i * 0.025, 0.006, 0.001]} />
            <M c="#fff6d8" r={0.2} e="#fff6d8" ei={0.4} />
          </mesh>
        );
      })}
    </group>
  );
};

/* bayangan bekas tempat potongan kuning: sektor gelap + garis putus-putus berjalan */
const Bekas = ({ s, frame }) => {
  const z = 0.0012;
  const fase = ((frame || 0) * 0.004) % 1;
  const dash = [];
  const langkahA = 0.045 / R;
  const nA = Math.floor((s.a1 - s.a0) / langkahA);
  for (let i = 0; i < nA; i++) {
    const a = s.a0 + (i + fase) * langkahA;
    if (a > s.a1 - langkahA * 0.3) continue;
    dash.push({ x: Math.cos(a) * (R - 0.012), y: Math.sin(a) * (R - 0.012), rot: a + Math.PI / 2, L: 0.024, k: `a${i}` });
  }
  [s.a0, s.a1].forEach((a, j) => {
    for (let i = 0; i < 10; i++) {
      const rr = 0.03 + (i + fase) * 0.045;
      if (rr > R - 0.03) continue;
      dash.push({ x: Math.cos(a + (j ? -0.012 : 0.012)) * rr, y: Math.sin(a + (j ? -0.012 : 0.012)) * rr, rot: a, L: 0.024, k: `r${j}-${i}` });
    }
  });
  return (
    <group>
      <Sektor a0={s.a0} a1={s.a1} r={R} c="#142037" z={z} />
      {/* busur bantu tipis di dalam bekas */}
      {[0.2, 0.32].map((rr, i) => (
        <Busur key={i} r={rr} a0={s.a0 + 0.1} a1={s.a1 - 0.1} tube={0.0015} z={z + 0.001} c="#4a5f86" seg={40} />
      ))}
      {dash.map((d) => (
        <mesh key={d.k} position={[d.x, d.y, z + 0.0015]} rotation={[0, 0, d.rot]} userData={UD_KECIL}>
          <boxGeometry args={[d.L, 0.0045, 0.002]} />
          <M c="#e8eef7" r={0.4} />
        </mesh>
      ))}
      {/* panah kecil penunjuk arah tarikan */}
      <group position={[Math.cos(s.mid) * 0.44, Math.sin(s.mid) * 0.44, z + 0.002]} rotation={[0, 0, s.mid - Math.PI / 2]}>
        <mesh><boxGeometry args={[0.006, 0.05, 0.002]} /><M c={PUTIH} r={0.4} /></mesh>
        <mesh position={[0, 0.032, 0]}><coneGeometry args={[0.012, 0.02, 3]} /><M c={PUTIH} r={0.4} /></mesh>
      </group>
    </group>
  );
};

/* ---------- tiang display & alas ---------- */
const Tiang = ({ frame, malam }) => {
  const alas = useMemo(() => {
    const pts = [
      [0.0, 0.0], [0.255, 0.0], [0.262, 0.006], [0.264, 0.018], [0.25, 0.03], [0.2, 0.042], [0.08, 0.05], [0.04, 0.056], [0.0, 0.057],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 64);
  }, []);
  const zT = -0.05;
  const kedip = 0.9 + 0.1 * Math.sin((frame || 0) / 4) * Math.sin((frame || 0) / 13);
  const leher = useMemo(() => {
    const kurva = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, HC + 0.36, zT - 0.012),
      new THREE.Vector3(0, HC + 0.56, zT - 0.02),
      new THREE.Vector3(0, HC + 0.7, zT + 0.04),
      new THREE.Vector3(0, HC + 0.74, 0.16),
      new THREE.Vector3(0, HC + 0.71, 0.27),
    ]);
    return new THREE.TubeGeometry(kurva, 48, 0.008, 10, false);
  }, []);
  const ulir = useMemo(() => {
    const kurva = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, HC + 0.36, zT - 0.012),
      new THREE.Vector3(0, HC + 0.56, zT - 0.02),
      new THREE.Vector3(0, HC + 0.7, zT + 0.04),
      new THREE.Vector3(0, HC + 0.74, 0.16),
      new THREE.Vector3(0, HC + 0.71, 0.27),
    ]);
    return kurva;
  }, []);
  return (
    <group>
      {/* alas bundar berpemberat (besi cor dicat) */}
      <mesh geometry={alas} position={[0, 0.004, zT]}>
        <M c="#2b2f37" r={0.55} m={0.5} />
      </mesh>
      <mesh position={[0, 0.003, zT]}>
        <cylinderGeometry args={[0.25, 0.25, 0.006, 64]} />
        <M c="#121316" r={0.95} />
      </mesh>
      {/* cincin aksen & noda aus di alas */}
      <mesh position={[0, 0.0435, zT]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.19, 0.003, 6, 64]} />
        <M c="#6a707b" r={0.3} m={0.85} />
      </mesh>
      {Array.from({ length: 7 }).map((_, i) => {
        const a = acak(i + 40) * Math.PI * 2;
        const rr = 0.1 + acak(i + 50) * 0.13;
        return (
          <mesh key={i} position={[Math.cos(a) * rr, 0.05 - rr * 0.06, zT + Math.sin(a) * rr]} rotation={[-Math.PI / 2 + 0.15, 0, a]} userData={UD_KECIL}>
            <circleGeometry args={[0.008 + acak(i + 60) * 0.012, 12]} />
            <M c={i % 2 ? '#3b404a' : '#4a505a'} r={0.8} />
          </mesh>
        );
      })}
      {/* label merek fiktif di alas */}
      <group position={[0, 0.0505, zT + 0.12]} rotation={[-Math.PI / 2 + 0.1, 0, 0]}>
        <mesh userData={UD_KECIL}><planeGeometry args={[0.13, 0.026]} /><M c="#c9ced6" r={0.35} m={0.7} /></mesh>
        <Teks t="LENTERA DISPLAY" d={0.0014} p={[0, 0, 0.0004]} c="#24282f" tebal={0.0004} />
      </group>
      {/* leher pangkal tiang */}
      <mesh position={[0, 0.075, zT]}>
        <cylinderGeometry args={[0.024, 0.034, 0.04, 24]} />
        <M c="#3a3f48" r={0.4} m={0.7} />
      </mesh>
      {/* tiang bawah (lebih besar) */}
      <mesh position={[0, 0.095 + 0.27, zT]}>
        <cylinderGeometry args={[0.019, 0.019, 0.54, 24]} />
        <M c="#b7bec8" r={0.25} m={0.9} />
      </mesh>
      {/* klem pengatur tinggi + kenop */}
      <mesh position={[0, 0.65, zT]}>
        <cylinderGeometry args={[0.026, 0.026, 0.05, 24]} />
        <M c="#2e3239" r={0.5} m={0.4} />
      </mesh>
      <mesh position={[0.045, 0.65, zT]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.005, 0.005, 0.04, 10]} />
        <M c="#9aa2ad" r={0.3} m={0.9} />
      </mesh>
      <mesh position={[0.068, 0.65, zT]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.014, 0.014, 0.014, 8]} />
        <M c="#1a1c20" r={0.7} />
      </mesh>
      {/* tiang atas (lebih kecil) sampai pusat papan */}
      <mesh position={[0, (0.675 + HC + 0.38) / 2, zT]}>
        <cylinderGeometry args={[0.015, 0.015, HC + 0.38 - 0.675, 24]} />
        <M c="#c9cfd7" r={0.22} m={0.92} />
      </mesh>
      {/* garis skala tinggi pada tiang atas */}
      {Array.from({ length: 6 }).map((_, i) => (
        <mesh key={i} position={[0, 0.72 + i * 0.03, zT + 0.0152]} userData={UD_KECIL}>
          <boxGeometry args={[i % 2 ? 0.008 : 0.014, 0.0018, 0.001]} />
          <M c="#3a3f48" r={0.6} />
        </mesh>
      ))}
      {/* pelat dudukan papan + baut belakang */}
      <mesh position={[0, HC, -0.035]}>
        <boxGeometry args={[0.14, 0.18, 0.008]} />
        <M c="#5d6470" r={0.4} m={0.75} />
      </mesh>
      {[[-0.05, -0.07], [0.05, -0.07], [-0.05, 0.07], [0.05, 0.07]].map(([x, y], i) => (
        <mesh key={i} position={[x, HC + y, -0.041]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.006, 6]} />
          <M c="#a6aeb9" r={0.3} m={0.9} />
        </mesh>
      ))}
      <mesh position={[0, HC, zT]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.05, 0.08, 0.03]} />
        <M c="#3a3f48" r={0.45} m={0.6} />
      </mesh>
      {/* tutup ujung tiang */}
      <mesh position={[0, HC + 0.38, zT]}>
        <sphereGeometry args={[0.016, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <M c="#1f2227" r={0.7} />
      </mesh>
      {/* lampu sorot leher-angsa */}
      <mesh position={[0, HC + 0.36, zT]}>
        <cylinderGeometry args={[0.018, 0.018, 0.03, 16]} />
        <M c="#2a2d33" r={0.5} m={0.5} />
      </mesh>
      <mesh geometry={leher}>
        <M c="#33373e" r={0.5} m={0.6} />
      </mesh>
      {/* cincin ulir leher angsa */}
      {Array.from({ length: 14 }).map((_, i) => {
        const u = 0.05 + i * 0.065;
        const p = ulir.getPointAt(u);
        const tg = ulir.getTangentAt(u);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg);
        return (
          <mesh key={i} position={[p.x, p.y, p.z]} quaternion={q} userData={UD_KECIL}>
            <torusGeometry args={[0.0085, 0.0018, 6, 14]} />
            <M c="#4a4f58" r={0.4} m={0.7} />
          </mesh>
        );
      })}
      <group position={[0, HC + 0.71, 0.27]} rotation={[0.64, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.028, 0.042, 0.09, 24]} />
          <M c="#25282e" r={0.45} m={0.6} />
        </mesh>
        {/* sirip pendingin */}
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, 0.03 - i * 0.012, 0]}>
            <cylinderGeometry args={[0.034 + i * 0.002, 0.034 + i * 0.002, 0.004, 24]} />
            <M c="#3b3f47" r={0.4} m={0.7} />
          </mesh>
        ))}
        <mesh position={[0, -0.046, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.041, 0.004, 8, 24]} />
          <M c="#9ba3ae" r={0.3} m={0.9} />
        </mesh>
        <mesh position={[0, -0.046, 0]}>
          <cylinderGeometry args={[0.037, 0.037, 0.003, 24]} />
          <M c="#fff3cf" r={0.2} e="#ffe9a8" ei={(malam ? 1.6 : 0.9) * kedip} />
        </mesh>
        <mesh position={[0, -0.048, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.003, 16]} />
          <M c="#ffffff" r={0.1} e="#ffffff" ei={1.2 * kedip} />
        </mesh>
      </group>
      {/* kabel lampu menjuntai turun di belakang tiang */}
      <mesh>
        <tubeGeometry args={[new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.0, HC + 0.36, zT - 0.02),
          new THREE.Vector3(0.012, HC + 0.1, zT - 0.03),
          new THREE.Vector3(0.018, 0.9, zT - 0.026),
          new THREE.Vector3(0.016, 0.4, zT - 0.03),
          new THREE.Vector3(0.03, 0.12, zT - 0.05),
          new THREE.Vector3(0.09, 0.058, zT - 0.17),
          new THREE.Vector3(0.2, 0.006, zT - 0.36),
        ]), 60, 0.004, 8, false]} />
        <M c="#141518" r={0.7} />
      </mesh>
      {/* adaptor colokan di ujung kabel (lampu indikator hijau) */}
      <group position={[0.2, 0, zT - 0.36]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.018, 0]}><boxGeometry args={[0.045, 0.036, 0.07]} /><M c="#1d1f23" r={0.6} /></mesh>
        <mesh position={[0, 0.037, 0.01]}><boxGeometry args={[0.012, 0.003, 0.012]} /><M c="#7ddc8a" r={0.3} e="#47c35a" ei={0.6} /></mesh>
        {[-0.008, 0.008].map((x) => (
          <mesh key={x} position={[x, 0.018, -0.045]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.002, 0.002, 0.02, 8]} />
            <M c="#c9b27a" r={0.3} m={0.9} />
          </mesh>
        ))}
      </group>
      {/* pengikat kabel */}
      {[0.35, 0.95].map((y, i) => (
        <mesh key={i} position={[0, y, zT]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.021, 0.003, 6, 20]} />
          <M c="#e8e8e2" r={0.6} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- pelat label: legenda + sumber ---------- */
const PelatSumber = () => {
  const y = 0.425;
  const W = 0.56;
  const H = 0.1;
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    const r = 0.012;
    const w = W / 2;
    const h = H / 2;
    s.moveTo(-w + r, -h);
    s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r);
    s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
    s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r);
    s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
    return new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 });
  }, []);
  const zm = 0.012;
  return (
    <group position={[0, y, 0]}>
      {/* lengan penyangga ke tiang */}
      <mesh position={[0, 0, -0.026]}>
        <boxGeometry args={[0.03, 0.04, 0.048]} />
        <M c="#7c8491" r={0.35} m={0.8} />
      </mesh>
      <mesh geometry={geo} position={[0, 0, 0.002]}>
        <M c="#22324f" r={0.5} />
      </mesh>
      {/* garis bingkai putih */}
      {[[0, H / 2 - 0.009, W - 0.02, 0.0025], [0, -H / 2 + 0.009, W - 0.02, 0.0025]].map(([x, yy, w, h], i) => (
        <mesh key={i} position={[x, yy, zm + 0.001]} userData={UD_KECIL}>
          <boxGeometry args={[w, h, 0.0015]} />
          <M c="#dfe6f1" r={0.4} />
        </mesh>
      ))}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (W / 2 - 0.01), 0, zm + 0.001]} userData={UD_KECIL}>
          <boxGeometry args={[0.0025, H - 0.018, 0.0015]} />
          <M c="#dfe6f1" r={0.4} />
        </mesh>
      ))}
      {/* legenda: kotak warna + persen */}
      {SUDUT.map((s, i) => {
        const x = -0.22 + i * 0.105;
        return (
          <group key={i} position={[x, 0.019, zm + 0.001]}>
            <mesh position={[0, 0, 0.002]}>
              <boxGeometry args={[0.018, 0.018, 0.004]} />
              <M c={s.c} r={0.4} e={i === 0 ? s.c : undefined} ei={i === 0 ? 0.2 : 0} />
            </mesh>
            <Teks t={`${s.p}%`} d={0.0026} p={[0.016, 0, 0]} rata="kiri" tebal={0.0012} c={i === 0 ? '#ffe08f' : '#e9eef6'} />
            <mesh position={[0.05, 0, 0.0006]} userData={UD_KECIL}>
              <boxGeometry args={[0.022 + acak(i + 70) * 0.012, 0.004, 0.001]} />
              <M c="#8494af" r={0.6} />
            </mesh>
          </group>
        );
      })}
      {/* garis pemisah */}
      <mesh position={[0, -0.002, zm + 0.001]} userData={UD_KECIL}>
        <boxGeometry args={[W - 0.06, 0.0012, 0.001]} />
        <M c="#6f81a3" r={0.6} />
      </mesh>
      {/* teks kecil sumber */}
      <Teks t="SUMBER: SURVEI 2024" d={0.0034} p={[0, -0.024, zm + 0.001]} c="#f1f4f9" tebal={0.0015} />
      {/* sekrup sudut */}
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sy], i) => (
        <mesh key={i} position={[sx * (W / 2 - 0.022), sy * (H / 2 - 0.022), zm + 0.002]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.005, 0.005, 0.003, 12]} />
          <M c="#b3bbc6" r={0.3} m={0.9} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- komponen utama ---------- */
export default function GrafikLingkaran(props) {
  const { frame = 0, malam = false, bergerak = false, warna } = props;
  const goyang = bergerak ? Math.sin(frame / 6) * 0.012 : Math.sin(frame / 40) * 0.002;
  const sorot = SUDUT[0];
  return (
    <group>
      <Tiang frame={frame} malam={malam} />
      <PelatSumber />
      {/* papan pie: berpusat di HC, muka menghadap +Z */}
      <group position={[0, HC, 0]} rotation={[0, 0, goyang]}>
        <PapanBelakang />
        <Bekas s={sorot} frame={frame} />
        {SUDUT.slice(1).map((s, i) => (
          <PotonganBiasa key={i} s={s} i={i} />
        ))}
        {/* tutup pusat (hub) */}
        <mesh position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.026, 0.03, 0.01, 24]} />
          <M c="#c3c9d2" r={0.25} m={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.037]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.006, 6]} />
          <M c="#7a828e" r={0.3} m={0.9} />
        </mesh>
        <PotonganSorot s={sorot} frame={frame} warna={warna} />
      </group>
    </group>
  );
}
