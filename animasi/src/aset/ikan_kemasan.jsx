import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Ikan fillet kemasan supermarket: tray plastik PP hitam ±25 x 15 x 3 cm berisi dua potong fillet salmon di atas
 * alas penyerap putih, diberi irisan lemon + daun dill + butir lada, lalu dibungkus plastik wrap tegang.
 * Di atas plastik ada stiker label timbangan dengan pita "BAIK DIGUNAKAN SEBELUM" + tanggal besar, dan stiker
 * bulat "SEGAR". Ukuran asli diperbesar 3x (±0,75 x 0,45 m) supaya terbaca di samping manusia 1,75 m
 * (konvensi sama dengan daging_kemasan, susu_karton, kaleng_makanan).
 *
 * Bagian yang ditiru dari kemasan nyata:
 *  - tray PP hitam: bibir (flange) datar dengan tepi tergulung, dinding miring bertingkat, rusuk lantai, tonjolan sudut
 *    penahan tumpukan, tekstur bintik anti-licin di bibir, cap daur ulang "5 PP" timbul di dinding ujung
 *  - alas penyerap (soaker pad) putih berpola quilting dengan noda cairan oranye muda
 *  - fillet salmon: menipis ke arah ekor, daging oranye beragam nada, garis lemak putih melengkung (myosepta),
 *    kulit perak-abu di bawah, pita daging gelap (bloodline) di tepi kulit, butir lada hitam
 *  - hiasan: irisan lemon (kulit kuning, empulur putih, 8 juring, biji), tangkai dill bercabang halus
 *  - plastik wrap: kubah tegang, lipatan menumpuk di sudut, kerutan, titik embun, pantulan lampu toko
 *  - stiker timbangan: merek fiktif "PASAR BAHARI", nama produk, TGL KEMAS, pita "BAIK DIGUNAKAN SEBELUM" + tanggal,
 *    berat, harga per kg, total, kode batang, ikon suhu simpan; sudut stiker sedikit terangkat
 *
 * Gerak (deterministik dari frame): kilap menyapu plastik, titik embun berkilau, tetes air merayap di dalam plastik,
 * sudut stiker yang terangkat bergetar halus, goyang/angkat saat bergerak, cincin sorot berdenyut bila props.warna diisi.
 */
export const meta = {
  nama: 'ikan_kemasan',
  jenis: 'properti',
  keterangan: 'dua fillet salmon di tray plastik hitam 25x15 cm (diperbesar 3x) berbungkus plastik wrap, lemon & dill, stiker label tanggal BAIK DIGUNAKAN SEBELUM',
  ukuran: 0.75,
};

const SKALA = 3;
const BIRU = '#1f6fd1';
const MERAH = '#d93a3a';
const TINTA = '#1d2a44';

/* ---------- ukuran asli (meter) ---------- */
const TL = 0.25;      // panjang tray (sumbu X)
const TW = 0.15;      // lebar tray (sumbu Z)
const RIM = 0.03;     // tinggi bibir tray
const DASAR = 0.004;  // tebal lantai tray
const PAD_Y = DASAR + 0.004; // permukaan atas alas penyerap
const BS = 0.012;     // gembung samping plastik
const BT = 0.013;     // tinggi kubah plastik di atas bibir
const WRAP_Y = RIM + 0.0003;
const ATAS = WRAP_Y + 0.0005 + BT; // permukaan datar plastik paling atas

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const pilih = (arr, i) => arr[Math.floor(acak(i) * arr.length) % arr.length];

/* nada warna */
const TRAY = ['#25272b', '#2d3035', '#353940', '#1f2124', '#3a3e46'];
const SALMON = ['#f08a5d', '#ee7f4f', '#f39566', '#e8784a', '#f4a073', '#ec8455'];
const SALMON_GELAP = ['#d8653e', '#cf5c38', '#e06f45'];
const LEMAK = ['#fde9db', '#f9dcc6', '#fff1e6', '#f7d3bb'];
const KULIT = ['#7d858e', '#6a7179', '#8e969f', '#5d636b'];
const PAD = ['#fbfbf8', '#f1f0ec', '#f6f5f1'];
const HIJAU = ['#3f7a2a', '#4b8a32', '#356b22', '#5a9a3c', '#2f5f1e'];

const NAMA_WARNA = {
  hijau: '#2ecc40', green: '#2ecc40', kuning: '#ffd21f', yellow: '#ffd21f', merah: '#e53935', red: '#e53935',
  biru: '#1f6fd1', blue: '#1f6fd1', oranye: '#ff8c1a', jingga: '#ff8c1a', ungu: '#8e44ad', putih: '#ffffff',
};
const rapikanWarna = (w) => (w ? NAMA_WARNA[String(w).toLowerCase()] || w : null);

/* material umum */
const M = ({ c, r = 0.6, m = 0, e, ei = 1 }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0} />
);
/* plastik bening: tidak diganti gaya gambar supaya isi tetap terlihat di semua gaya */
const Bening = ({ c = '#eef6ff', op = 0.2, r = 0.06, e }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={0.15} transparent opacity={op} depthWrite={false}
    emissive={e || '#000000'} emissiveIntensity={e ? 0.4 : 0} side={THREE.DoubleSide} />
);
const UD_BENING = { tetapMaterial: true };
const UD_KECIL = { garisTipis: 0 };

/* ---------- bentuk bantu ---------- */
const bentukRR = (w, d, r, P = THREE.Shape) => {
  const s = new P();
  const x = w / 2, y = d / 2, rr = Math.min(r, x - 1e-4, y - 1e-4);
  s.moveTo(-x + rr, -y);
  s.lineTo(x - rr, -y);
  s.absarc(x - rr, -y + rr, rr, -Math.PI / 2, 0, false);
  s.lineTo(x, y - rr);
  s.absarc(x - rr, y - rr, rr, 0, Math.PI / 2, false);
  s.lineTo(-x + rr, y);
  s.absarc(-x + rr, y - rr, rr, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + rr);
  s.absarc(-x + rr, -y + rr, rr, Math.PI, Math.PI * 1.5, false);
  return s;
};

/* balok sudut membulat berbevel: total w(x) × h(y) × d(z), alas di y */
const Lempeng = ({ w, d, h, r = 0.01, b = 0.001, y = 0, x = 0, z = 0, c, kasar = 0.85, children, ud }) => {
  const geo = useMemo(() => {
    const s = bentukRR(w - 2 * b, d - 2 * b, Math.max(r - b, 0.0005));
    return new THREE.ExtrudeGeometry(s, { depth: Math.max(h - 2 * b, 0.0001), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 10 });
  }, [w, d, h, r, b]);
  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[x, y + b, z]} userData={ud}>
      {children || <M c={c} r={kasar} />}
    </mesh>
  );
};

/* cincin sudut membulat (bingkai) untuk bibir & dinding tray */
const Cincin = ({ w, d, r, wi, di, ri, h, y, b = 0.0008, c, kasar = 0.45 }) => {
  const geo = useMemo(() => {
    const s = bentukRR(w - 2 * b, d - 2 * b, Math.max(r - b, 0.0005));
    s.holes.push(bentukRR(wi + 2 * b, di + 2 * b, ri + b, THREE.Path));
    return new THREE.ExtrudeGeometry(s, { depth: Math.max(h - 2 * b, 0.0001), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 10 });
  }, [w, d, r, wi, di, ri, h, b]);
  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, y + b, 0]}>
      <M c={c} r={kasar} m={0.05} />
    </mesh>
  );
};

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
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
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
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
};

/* teks piksel di bidang XY lokal (menghadap +Z) */
const Teks = ({ t, p = [0, 0, 0], d = 0.001, c = TINTA, tebal = 0.0002, rata = 'tengah', e }) => {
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
            let j = k; while (j < 5 && baris[j] === '1') j++;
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
          <boxGeometry args={[h.w * 0.96, d * 0.9, tebal]} />
          <M c={c} e={e || c} ei={0.5} r={0.5} />
        </mesh>
      ))}
    </group>
  );
};

/* =====================================================================
 * TRAY PLASTIK PP HITAM
 * ===================================================================== */
const N_DINDING = 4;
const TINGGI_D = (RIM - 0.003) / N_DINDING;
const DINDING = Array.from({ length: N_DINDING }, (_, k) => {
  const ow = TL - 0.006 - k * 0.0062, od = TW - 0.006 - k * 0.0062;
  return { k, y: RIM - 0.003 - (k + 1) * TINGGI_D, ow, od, wi: ow - 0.010, di: od - 0.010, c: TRAY[(k + 1) % TRAY.length] };
});
const LANTAI = DINDING[N_DINDING - 1];

const Tray = () => {
  /* bintik anti-licin di bibir (dua baris sepanjang sisi panjang & pendek) */
  const bintik = useMemo(() => {
    const hasil = [];
    const xs = 26, zs = 14;
    for (let i = 0; i < xs; i++) {
      const x = -TL / 2 + 0.022 + i * ((TL - 0.044) / (xs - 1));
      [1, -1].forEach((s) => hasil.push({ x, z: s * (TW / 2 - 0.0055), k: `bx${i}${s}` }));
    }
    for (let i = 0; i < zs; i++) {
      const z = -TW / 2 + 0.024 + i * ((TW - 0.048) / (zs - 1));
      [1, -1].forEach((s) => hasil.push({ x: s * (TL / 2 - 0.0055), z, k: `bz${i}${s}` }));
    }
    return hasil;
  }, []);
  /* gores aus halus di dinding luar */
  const gores = useMemo(() => Array.from({ length: 18 }, (_, i) => {
    const sisi = i % 4, k = 1 + Math.floor(acak(i + 31) * 3);
    const d = DINDING[k];
    const t = acak(i * 7 + 9) - 0.5;
    const y = d.y + TINGGI_D * (0.3 + acak(i + 5) * 0.4);
    const pos = sisi === 0 ? [t * (d.ow - 0.04), y, d.od / 2 + 0.0002]
      : sisi === 1 ? [t * (d.ow - 0.04), y, -d.od / 2 - 0.0002]
        : sisi === 2 ? [d.ow / 2 + 0.0002, y, t * (d.od - 0.04)] : [-d.ow / 2 - 0.0002, y, t * (d.od - 0.04)];
    return { pos, rotY: sisi >= 2 ? Math.PI / 2 : 0, l: 0.006 + acak(i + 3) * 0.012, rz: (acak(i + 2) - 0.5) * 0.4 };
  }), []);
  return (
    <group>
      {/* bibir (flange) atas dengan tepi tergulung */}
      <Cincin w={TL} d={TW} r={0.02} wi={TL - 0.018} di={TW - 0.018} ri={0.014} h={0.0028} y={RIM - 0.0028} b={0.001} c={TRAY[0]} kasar={0.35} />
      <Cincin w={TL + 0.002} d={TW + 0.002} r={0.021} wi={TL - 0.007} di={TW - 0.007} ri={0.017} h={0.0034} y={RIM - 0.0046} b={0.0013} c={TRAY[2]} kasar={0.3} />
      {/* dinding bertingkat (miring ke dalam) */}
      {DINDING.map((d) => (
        <Cincin key={d.k} w={d.ow} d={d.od} r={0.018 - d.k * 0.001} wi={d.wi} di={d.di} ri={0.013 - d.k * 0.001} h={TINGGI_D + 0.0004} y={d.y} c={d.c} />
      ))}
      {/* lantai */}
      <Lempeng w={LANTAI.wi + 0.002} d={LANTAI.di + 0.002} h={DASAR} r={0.012} b={0.0008} c={TRAY[3]} kasar={0.5} />
      {/* rusuk lantai memanjang */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={`rl${i}`} position={[0, DASAR + 0.0004, -0.045 + i * 0.018]}>
          <boxGeometry args={[LANTAI.wi - 0.016, 0.0008, 0.0018]} />
          <M c={TRAY[(i + 1) % 5]} r={0.45} />
        </mesh>
      ))}
      {/* rusuk penguat vertikal di dinding dalam sisi panjang */}
      {[-0.07, -0.035, 0, 0.035, 0.07].map((x, i) => [1, -1].map((s) => (
        <mesh key={`rv${i}${s}`} position={[x, RIM * 0.55, s * (DINDING[1].di / 2 + 0.0004)]} rotation={[s * 0.32, 0, 0]}>
          <boxGeometry args={[0.0022, RIM * 0.62, 0.0016]} />
          <M c={TRAY[(i + 2) % 5]} r={0.4} />
        </mesh>
      )))}
      {/* tonjolan sudut penahan tumpukan */}
      {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz], i) => (
        <group key={`lug${i}`} position={[sx * (TL / 2 - 0.02), RIM - 0.008, sz * (TW / 2 - 0.02)]} rotation={[0, -Math.atan2(sz, sx) + Math.PI / 4, 0]}>
          <mesh>
            <boxGeometry args={[0.008, 0.008, 0.004]} />
            <M c={TRAY[4]} r={0.4} />
          </mesh>
        </group>
      ))}
      {/* bintik anti-licin */}
      {bintik.map((b) => (
        <mesh key={b.k} position={[b.x, RIM + 0.0001, b.z]} scale={[1, 0.35, 1]} userData={UD_KECIL}>
          <sphereGeometry args={[0.0009, 8, 6]} />
          <M c={TRAY[1]} r={0.7} />
        </mesh>
      ))}
      {/* cap daur ulang timbul "5 PP" di dinding ujung +X */}
      <group position={[DINDING[1].ow / 2 + 0.0003, DINDING[1].y + TINGGI_D * 0.5, 0]} rotation={[0, Math.PI / 2, 0]}>
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
          return (
            <mesh key={`seg${i}`} position={[Math.cos(a + Math.PI / 3) * 0.0016 - 0.006, Math.sin(a + Math.PI / 3) * 0.0016, 0]} rotation={[0, 0, a + Math.PI / 3 + Math.PI / 2]} userData={UD_KECIL}>
              <boxGeometry args={[0.0028, 0.0004, 0.0004]} />
              <M c="#4a4e56" r={0.6} />
            </mesh>
          );
        })}
        <Teks t="5" p={[-0.006, -0.0002, 0]} d={0.00035} c="#4a4e56" e="#000000" />
        <Teks t="PP" p={[0.0002, 0, 0]} d={0.0006} c="#4a4e56" e="#000000" rata="kiri" />
      </group>
      {/* gores aus */}
      {gores.map((g, i) => (
        <mesh key={`gr${i}`} position={g.pos} rotation={[0, g.rotY, g.rz]} userData={UD_KECIL}>
          <boxGeometry args={[g.l, 0.0003, 0.0002]} />
          <M c="#4b4f57" r={0.8} />
        </mesh>
      ))}
    </group>
  );
};

/* =====================================================================
 * ALAS PENYERAP
 * ===================================================================== */
const AlasPenyerap = () => {
  const W = 0.2, D = 0.106;
  const titik = [];
  for (let i = 0; i < 14; i++) for (let j = 0; j < 7; j++) {
    titik.push({ x: -W / 2 + 0.008 + i * ((W - 0.016) / 13), z: -D / 2 + 0.008 + j * ((D - 0.016) / 6), k: `${i}-${j}` });
  }
  const noda = Array.from({ length: 6 }, (_, i) => ({
    x: (acak(i * 3 + 40) - 0.5) * W * 0.9, z: (acak(i * 7 + 41) - 0.5) * D * 0.85,
    r: 0.006 + acak(i + 42) * 0.01, sx: 0.7 + acak(i + 43) * 0.8, c: pilih(['#f6c9ae', '#f2b99a', '#f9d7c3'], i),
  }));
  return (
    <group position={[0, DASAR, 0]}>
      <Lempeng w={W} d={D} h={0.004} r={0.008} b={0.0012} c={PAD[0]} kasar={0.95} />
      {/* pola quilting */}
      {titik.map((t, i) => (
        <mesh key={t.k} position={[t.x, 0.004, t.z]} scale={[1, 0.25, 1]} userData={UD_KECIL}>
          <sphereGeometry args={[0.0032, 10, 6]} />
          <M c={pilih(PAD, i)} r={0.95} />
        </mesh>
      ))}
      {/* jahitan tepi alas */}
      {[1, -1].map((s) => (
        <mesh key={`jt${s}`} position={[0, 0.0041, s * (D / 2 - 0.003)]} userData={UD_KECIL}>
          <boxGeometry args={[W - 0.008, 0.0004, 0.0008]} />
          <M c="#e3e2dc" r={0.95} />
        </mesh>
      ))}
      {noda.map((n, i) => (
        <mesh key={`nd${i}`} position={[n.x, 0.0042, n.z]} scale={[n.sx, 1, 1]} rotation={[0, acak(i + 44) * 3, 0]}>
          <cylinderGeometry args={[n.r, n.r, 0.0006, 24]} />
          <M c={n.c} r={0.7} />
        </mesh>
      ))}
    </group>
  );
};

/* genangan air/cairan ikan di lantai tray (sudut) */
const Genangan = () => (
  <group>
    {[[0.098, -0.048, 0.009], [-0.1, 0.047, 0.008], [0.1, 0.046, 0.006], [-0.096, -0.047, 0.006]].map(([x, z, r], i) => (
      <mesh key={`gc${i}`} position={[x, DASAR + 0.0004, z]} scale={[1.3, 1, 0.8]}>
        <cylinderGeometry args={[r, r, 0.0008, 24]} />
        <meshStandardMaterial color={pilih(['#e9a07f', '#de8c6b', '#f0b294'], i)} roughness={0.06} metalness={0.1} />
      </mesh>
    ))}
  </group>
);

/* =====================================================================
 * FILLET SALMON
 * ===================================================================== */
const FL = 0.176, FW = 0.045, FT = 0.021, FB = 0.0045; // panjang, lebar, tebal, bevel
const lebarSetengah = (u, seed) => {
  const ujung = Math.pow(Math.max(0, 1 - Math.pow(2 * u - 1, 10)), 0.28);
  return (FW / 2) * (1 - 0.62 * Math.pow(u, 1.3)) * ujung * (1 + 0.03 * Math.sin(7 * u + seed));
};
const tipis = (u) => 1 - 0.62 * Math.pow(Math.min(1, Math.max(0, u)), 1.15); // tebal relatif (kepala tebal, ekor tipis)

const buatFillet = (seed) => {
  const N = 40;
  const atas = [], bawah = [];
  for (let i = 0; i <= N; i++) {
    const u = (1 - Math.cos((Math.PI * i) / N)) / 2;
    const hw = lebarSetengah(u, seed);
    const x = -FL / 2 + u * FL;
    atas.push([x, hw * (1 + 0.05 * Math.sin(Math.PI * u))]);
    bawah.push([x, -hw * (1 - 0.04 * Math.sin(Math.PI * u))]);
  }
  const s = new THREE.Shape();
  atas.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  [...bawah].reverse().slice(1, -1).forEach(([x, y]) => s.lineTo(x, y));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: FT - 2 * FB, bevelEnabled: true, bevelThickness: FB, bevelSize: 0.0035, bevelSegments: 4, curveSegments: 6 });
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) + FL / 2) / FL;
    pos.setZ(i, (pos.getZ(i) + FB) * tipis(u));
  }
  pos.needsUpdate = true;
  /* kulit di bawah: bentuk sama sedikit lebih lebar, tipis */
  const gk = new THREE.ExtrudeGeometry(s, { depth: 0.0012, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0045, bevelSegments: 2, curveSegments: 6 });
  return { g, gk };
};

const Fillet = ({ seed }) => {
  const data = useMemo(() => {
    const { g, gk } = buatFillet(seed);
    /* garis lemak putih melengkung (myosepta) melintang di permukaan atas */
    const garis = [];
    const n = 11;
    for (let k = 0; k < n; k++) {
      const u = 0.07 + (k / (n - 1)) * 0.84 + (acak(seed * 30 + k) - 0.5) * 0.02;
      const hw = lebarSetengah(u, seed) * 0.88;
      const x0 = -FL / 2 + u * FL;
      const pts = [];
      for (let j = 0; j <= 8; j++) {
        const s = -1 + (j / 8) * 2;
        const x = x0 + 0.009 * s * s - 0.005 * s + 0.0015 * Math.sin(s * 3 + k);
        const uu = (x + FL / 2) / FL;
        pts.push(new THREE.Vector3(x, FT * tipis(uu) + 0.0006, -s * hw));
      }
      garis.push({ kurva: new THREE.CatmullRomCurve3(pts), r: 0.00045 + acak(seed * 40 + k) * 0.0003, c: pilih(LEMAK, seed * 50 + k) });
    }
    /* garis lemak samping (di sisi tebal, tampak dari depan) */
    const samping = [];
    for (let k = 0; k < 14; k++) {
      const u = 0.06 + k * 0.064;
      const x = -FL / 2 + u * FL;
      const hwA = lebarSetengah(u, seed) * (1 + 0.05 * Math.sin(Math.PI * u));
      const hwB = lebarSetengah(u, seed) * (1 - 0.04 * Math.sin(Math.PI * u));
      samping.push({ x, z: -(hwA + 0.0036), h: FT * tipis(u) * 0.5, y: FT * tipis(u) * 0.48, k, rz: 0.25 });
      samping.push({ x, z: hwB + 0.0036, h: FT * tipis(u) * 0.5, y: FT * tipis(u) * 0.48, k: k + 20, rz: -0.25 });
    }
    /* bercak nada daging */
    const bercak = Array.from({ length: 12 }, (_, i) => {
      const k = seed * 200 + i;
      const u = 0.08 + acak(k) * 0.8;
      const hw = lebarSetengah(u, seed) * 0.6;
      const x = -FL / 2 + u * FL;
      return { x, z: (acak(k + 1) - 0.5) * 2 * hw, y: FT * tipis(u) + 0.0003, r: 0.0025 + acak(k + 2) * 0.004,
        sx: 1 + acak(k + 3) * 1.5, ry: acak(k + 4) * 3, c: i % 3 === 0 ? pilih(SALMON_GELAP, k) : pilih(SALMON, k + 7) };
    });
    /* butir lada hitam */
    const lada = Array.from({ length: 16 }, (_, i) => {
      const k = seed * 300 + i;
      const u = 0.05 + acak(k) * 0.85;
      const hw = lebarSetengah(u, seed) * 0.75;
      const x = -FL / 2 + u * FL;
      return { x, z: (acak(k + 1) - 0.5) * 2 * hw, y: FT * tipis(u) + 0.0006, r: 0.0007 + acak(k + 2) * 0.0005 };
    });
    return { g, gk, garis, samping, bercak, lada };
  }, [seed]);
  const cUtama = SALMON[seed % SALMON.length];
  return (
    <group>
      {/* kulit perak di bawah */}
      <mesh geometry={data.gk} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.0008, 0]}>
        <M c={KULIT[seed % KULIT.length]} r={0.3} m={0.35} />
      </mesh>
      {/* pita daging gelap (bloodline) tepat di atas kulit */}
      <mesh geometry={data.gk} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0012, 0]} scale={[0.98, 0.98, 0.8]}>
        <M c="#a8584a" r={0.4} />
      </mesh>
      {/* daging fillet */}
      <mesh geometry={data.g} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0018, 0]}>
        <meshStandardMaterial attach="material-0" color={cUtama} roughness={0.32} />
        <meshStandardMaterial attach="material-1" color={SALMON[(seed + 2) % SALMON.length]} roughness={0.36} />
      </mesh>
      <group position={[0, 0.0018, 0]}>
        {data.garis.map((gr, i) => (
          <mesh key={`gl${i}`} userData={UD_KECIL}>
            <tubeGeometry args={[gr.kurva, 24, gr.r, 5, false]} />
            <M c={gr.c} r={0.45} />
          </mesh>
        ))}
        {data.samping.map((s) => (
          <mesh key={`gs${s.k}`} position={[s.x, s.y, s.z]} rotation={[0, 0, s.rz]} userData={UD_KECIL}>
            <boxGeometry args={[0.0009, s.h, 0.0008]} />
            <M c={pilih(LEMAK, s.k + seed)} r={0.45} />
          </mesh>
        ))}
        {data.bercak.map((b, i) => (
          <mesh key={`bc${i}`} position={[b.x, b.y, b.z]} rotation={[0, b.ry, 0]} scale={[b.sx, 1, 1]} userData={UD_KECIL}>
            <cylinderGeometry args={[b.r, b.r, 0.0003, 16]} />
            <M c={b.c} r={0.3} />
          </mesh>
        ))}
        {data.lada.map((l, i) => (
          <mesh key={`ld${i}`} position={[l.x, l.y, l.z]} userData={UD_KECIL}>
            <sphereGeometry args={[l.r, 8, 6]} />
            <M c={i % 3 ? '#1c1a18' : '#3a2e24'} r={0.8} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/* =====================================================================
 * HIASAN: LEMON & DILL
 * ===================================================================== */
const IrisLemon = () => {
  const R = 0.019, H = 0.0035;
  return (
    <group>
      {/* kulit kuning */}
      <mesh>
        <cylinderGeometry args={[R, R, H, 40]} />
        <M c="#f2c82a" r={0.5} />
      </mesh>
      {/* empulur putih */}
      <mesh position={[0, 0.0001, 0]}>
        <cylinderGeometry args={[R - 0.0012, R - 0.0012, H + 0.0002, 40]} />
        <M c="#fbf3cf" r={0.7} />
      </mesh>
      {/* 8 juring daging lemon */}
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={`jr${i}`} position={[0, 0.0002, 0]}>
          <cylinderGeometry args={[R - 0.0028, R - 0.0028, H + 0.0004, 8, 1, false, (i / 8) * Math.PI * 2 + 0.06, (Math.PI * 2) / 8 - 0.12]} />
          <M c={pilih(['#f7de5c', '#f5d847', '#f9e57a', '#f3d23c'], i + 60)} r={0.25} />
        </mesh>
      ))}
      {/* biji */}
      {[0.6, 2.9, 4.7].map((a, i) => (
        <mesh key={`bj${i}`} position={[Math.cos(a) * 0.006, H / 2 + 0.0003, Math.sin(a) * 0.006]} rotation={[0, -a, Math.PI / 2]} scale={[0.5, 1, 0.35]} userData={UD_KECIL}>
          <sphereGeometry args={[0.0018, 10, 6]} />
          <M c="#f4ecc4" r={0.6} />
        </mesh>
      ))}
      {/* pori kulit */}
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2 + acak(i + 70) * 0.2;
        return (
          <mesh key={`pr${i}`} position={[Math.cos(a) * (R + 0.0001), (acak(i + 71) - 0.5) * H * 0.6, Math.sin(a) * (R + 0.0001)]} userData={UD_KECIL}>
            <sphereGeometry args={[0.00045, 6, 4]} />
            <M c="#d9ab18" r={0.7} />
          </mesh>
        );
      })}
    </group>
  );
};

const Dill = ({ seed = 1 }) => {
  const data = useMemo(() => {
    const batang = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.03, 0, 0), new THREE.Vector3(-0.012, 0.0012, 0.003),
      new THREE.Vector3(0.008, 0.0016, -0.002), new THREE.Vector3(0.028, 0.0008, 0.004),
    ]);
    const cabang = [];
    for (let i = 0; i < 10; i++) {
      const t = 0.12 + i * 0.085;
      const p = batang.getPoint(t);
      const sisi = i % 2 ? 1 : -1;
      const a = sisi * (0.7 + acak(seed * 10 + i) * 0.5);
      const pj = 0.008 + acak(seed * 10 + i + 3) * 0.006;
      const ujung = new THREE.Vector3(p.x + Math.cos(a) * pj * 0.6, p.y + 0.0006, p.z + Math.sin(a) * pj);
      const tengah = p.clone().lerp(ujung, 0.5).add(new THREE.Vector3(0, 0.0008, 0));
      const kurva = new THREE.CatmullRomCurve3([p, tengah, ujung]);
      /* daun jarum halus */
      const daun = [];
      for (let j = 0; j < 4; j++) {
        const q = kurva.getPoint(0.35 + j * 0.2);
        const b = a + (j % 2 ? 0.9 : -0.9);
        daun.push({ p: q, r: b, l: 0.003 + acak(seed * 50 + i * 4 + j) * 0.002 });
      }
      cabang.push({ kurva, daun, c: pilih(HIJAU, seed * 20 + i) });
    }
    return { batang, cabang };
  }, [seed]);
  return (
    <group>
      <mesh userData={UD_KECIL}>
        <tubeGeometry args={[data.batang, 24, 0.0006, 5, false]} />
        <M c="#5d8f3a" r={0.6} />
      </mesh>
      {data.cabang.map((c, i) => (
        <group key={`cb${i}`}>
          <mesh userData={UD_KECIL}>
            <tubeGeometry args={[c.kurva, 8, 0.00035, 4, false]} />
            <M c={c.c} r={0.6} />
          </mesh>
          {c.daun.map((d, j) => (
            <mesh key={`dn${j}`} position={[d.p.x, d.p.y, d.p.z]} rotation={[0, -d.r, 0]} userData={UD_KECIL}>
              <boxGeometry args={[d.l, 0.0003, 0.0004]} />
              <M c={pilih(HIJAU, i * 7 + j)} r={0.6} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/* =====================================================================
 * PLASTIK WRAP
 * ===================================================================== */
const PlastikWrap = ({ frame }) => {
  const geo = useMemo(() => {
    const s = bentukRR(TL + 0.002 - 2 * BS, TW + 0.002 - 2 * BS, 0.018);
    return new THREE.ExtrudeGeometry(s, { depth: 0.0005, bevelEnabled: true, bevelThickness: BT, bevelSize: BS, bevelSegments: 8, curveSegments: 12 });
  }, []);
  const kerut = useMemo(() => {
    const hasil = [];
    const kx0 = TL / 2 - 0.013, kz0 = TW / 2 - 0.013;
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz], ci) => {
      const kx = sx * kx0, kz = sz * kz0;
      for (let j = 0; j < 3; j++) {
        const k = ci * 10 + j;
        const sebar = (j - 1) * 0.3 + (acak(k) - 0.5) * 0.2;
        const ax = Math.cos(Math.PI / 4 + sebar), az = Math.sin(Math.PI / 4 + sebar);
        const pjg = 0.014 + acak(k + 1) * 0.012;
        hasil.push(new THREE.CatmullRomCurve3([
          new THREE.Vector3(kx + sx * ax * 0.011, WRAP_Y + 0.006, kz + sz * az * 0.011),
          new THREE.Vector3(kx, ATAS - 0.004, kz),
          new THREE.Vector3(kx - sx * ax * pjg * 0.55, ATAS + 0.0004, kz - sz * az * pjg * 0.55),
          new THREE.Vector3(kx - sx * ax * pjg, ATAS + 0.0004, kz - sz * az * pjg),
        ]));
      }
      /* lipatan vertikal di sudut samping (plastik ditarik ke bawah tray) */
      for (let j = 0; j < 3; j++) {
        const sebar = (j - 1) * 0.3;
        const ax = Math.cos(Math.PI / 4 + sebar), az = Math.sin(Math.PI / 4 + sebar);
        const rx = TL / 2 - 0.031 + 0.031 * ax, rz = TW / 2 - 0.031 + 0.031 * az;
        hasil.push(new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx * (rx - 0.004), WRAP_Y + 0.012, sz * (rz - 0.004)),
          new THREE.Vector3(sx * (rx + 0.001), WRAP_Y, sz * (rz + 0.001)),
          new THREE.Vector3(sx * (rx - 0.002), WRAP_Y - 0.01, sz * (rz - 0.002)),
          new THREE.Vector3(sx * (rx - 0.01), 0.004, sz * (rz - 0.01)),
        ]));
      }
    });
    /* kerutan panjang di permukaan atas */
    [[-0.08, 0.025, 0.04, 0.04], [0.0, -0.045, 0.09, -0.03], [-0.06, -0.02, -0.01, -0.055], [0.03, 0.01, 0.085, 0.045]].forEach(([x1, z1, x2, z2]) => {
      hasil.push(new THREE.CatmullRomCurve3([
        new THREE.Vector3(x1, ATAS + 0.0003, z1),
        new THREE.Vector3((x1 + x2) / 2 + 0.004, ATAS + 0.0005, (z1 + z2) / 2 + 0.004),
        new THREE.Vector3(x2, ATAS + 0.0003, z2),
      ]));
    });
    return hasil;
  }, []);
  const embun = useMemo(() => Array.from({ length: 80 }, (_, i) => ({
    x: (acak(i * 3 + 300) - 0.5) * 0.21, z: (acak(i * 5 + 301) - 0.5) * 0.11,
    r: 0.0008 + acak(i + 302) ** 2 * 0.0024, fase: acak(i + 303) * 6.28,
  })), []);
  const f = frame || 0;
  const p = ((f * 0.006) % 1.4) - 0.2;
  const sapu = Math.max(0, Math.min(1, p));
  const opSapu = 0.32 * Math.sin(Math.PI * sapu) * (p >= 0 && p <= 1 ? 1 : 0);
  const tetes = (f / 90) % 1;
  return (
    <group>
      <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, WRAP_Y + BT, 0]} userData={UD_BENING} renderOrder={5}>
        <Bening op={0.16} />
      </mesh>
      {kerut.map((k, i) => (
        <mesh key={`kr${i}`} userData={UD_BENING} renderOrder={6}>
          <tubeGeometry args={[k, 16, 0.0006 + acak(i + 500) * 0.0005, 5, false]} />
          <Bening c="#ffffff" op={0.24} r={0.05} />
        </mesh>
      ))}
      {/* pantulan lampu toko */}
      {[[-0.07, 0.015, 0.28], [-0.054, 0.006, 0.16], [0.075, 0.009, 0.2]].map(([x, w, op], i) => (
        <mesh key={`kl${i}`} position={[x, ATAS + 0.0006, -0.004]} rotation={[-Math.PI / 2, 0, 0.12]} userData={UD_BENING} renderOrder={7}>
          <planeGeometry args={[w, 0.11]} />
          <Bening c="#ffffff" op={op} e="#ffffff" />
        </mesh>
      ))}
      {opSapu > 0.01 ? (
        <mesh position={[-0.1 + sapu * 0.2, ATAS + 0.0008, 0]} rotation={[-Math.PI / 2, 0, 0.12]} userData={UD_BENING} renderOrder={8}>
          <planeGeometry args={[0.022, 0.12]} />
          <Bening c="#ffffff" op={opSapu} e="#ffffff" />
        </mesh>
      ) : null}
      {embun.map((e, i) => (
        <mesh key={`em${i}`} position={[e.x, ATAS - 0.001, e.z]} scale={[1, 0.45, 1]} userData={UD_BENING} renderOrder={6}>
          <sphereGeometry args={[e.r, 10, 6]} />
          <Bening c="#ffffff" op={0.3 + 0.35 * Math.max(0, Math.sin(f / 9 + e.fase))} r={0.02} e="#ffffff" />
        </mesh>
      ))}
      {/* tetes air merayap turun di sisi dalam plastik depan */}
      {[0.03, -0.055].map((x, i) => {
        const t = (tetes + i * 0.45) % 1;
        const h = 0.009 * (1 - t);
        const z = (TW + 0.002) / 2 - BS + BS * Math.sqrt(Math.max(0, 1 - (h / BT) ** 2)) - 0.0018;
        return (
          <mesh key={`tt${i}`} position={[x, WRAP_Y + h, z]} scale={[1, 1.5, 0.6]} userData={UD_BENING} renderOrder={6}>
            <sphereGeometry args={[0.0016, 10, 8]} />
            <Bening c="#dff0ff" op={0.75} r={0.03} e="#ffffff" />
          </mesh>
        );
      })}
    </group>
  );
};

/* =====================================================================
 * STIKER LABEL TANGGAL
 * ===================================================================== */
const LW = 0.08, LH = 0.06;
const StikerLabel = ({ frame, aksen }) => {
  const geoKertas = useMemo(() => new THREE.ExtrudeGeometry(bentukRR(LW, LH, 0.004), { depth: 0.0003, bevelEnabled: false, curveSegments: 6 }), []);
  const batang = useMemo(() => {
    const hasil = []; let x = 0;
    for (let i = 0; i < 34 && x < 0.028; i++) {
      const w = (1 + Math.floor(acak(i + 700) * 3)) * 0.00028;
      if (i % 2 === 0) hasil.push({ x: x + w / 2, w });
      x += w + 0.0002;
    }
    return hasil;
  }, []);
  const z1 = 0.00035;
  const pita = aksen || BIRU;
  /* sudut kanan-bawah stiker terangkat & bergetar halus */
  const angkat = 0.35 + 0.12 * Math.sin((frame || 0) / 11);
  return (
    <group>
      <mesh geometry={geoKertas}>
        <M c="#fbfaf5" r={0.75} />
      </mesh>
      {/* kepala: merek toko */}
      <mesh position={[0, 0.0245, z1]}>
        <boxGeometry args={[LW - 0.003, 0.0085, 0.0002]} />
        <M c={pita} r={0.55} />
      </mesh>
      {/* ikon ikan kecil di kepala */}
      <group position={[-0.032, 0.0245, z1 + 0.0002]}>
        <mesh scale={[1.6, 1, 0.3]} userData={UD_KECIL}>
          <sphereGeometry args={[0.0018, 10, 6]} />
          <M c="#ffffff" e="#ffffff" ei={0.4} />
        </mesh>
        <mesh position={[-0.0034, 0, 0]} rotation={[0, 0, Math.PI / 2]} userData={UD_KECIL}>
          <coneGeometry args={[0.0013, 0.0018, 3]} />
          <M c="#ffffff" e="#ffffff" ei={0.4} />
        </mesh>
      </group>
      <Teks t="PASAR BAHARI" p={[0.003, 0.0245, z1 + 0.0001]} d={0.00075} c="#ffffff" e="#ffffff" />
      {/* nama produk */}
      <Teks t="FILLET SALMON SEGAR" p={[0, 0.0168, z1]} d={0.00055} />
      <Teks t="TGL KEMAS 01.12.26" p={[-0.036, 0.011, z1]} d={0.00042} rata="kiri" />
      {/* pita BAIK DIGUNAKAN SEBELUM + tanggal besar */}
      <mesh position={[0, 0.0055, z1]}>
        <boxGeometry args={[LW - 0.006, 0.0058, 0.0002]} />
        <M c={MERAH} r={0.55} />
      </mesh>
      <Teks t="BAIK DIGUNAKAN SEBELUM" p={[0, 0.0055, z1 + 0.0001]} d={0.00048} c="#ffffff" e="#ffffff" />
      <mesh position={[0, -0.0025, z1]}>
        <boxGeometry args={[LW - 0.006, 0.0095, 0.00012]} />
        <M c="#fff4c8" r={0.7} />
      </mesh>
      <Teks t="04.12.26" p={[0, -0.0025, z1 + 0.0001]} d={0.0012} c={MERAH} e={MERAH} />
      {/* garis pemisah */}
      {[-0.0081, -0.0215].map((y, i) => (
        <mesh key={`gp${i}`} position={[0, y, z1]}>
          <boxGeometry args={[LW - 0.006, 0.0005, 0.00015]} />
          <M c={pita} e={pita} ei={0.15} r={0.5} />
        </mesh>
      ))}
      {/* berat & harga */}
      <Teks t="BERAT 0.415 KG" p={[-0.036, -0.0115, z1]} d={0.00042} rata="kiri" />
      <Teks t="RP/KG 120.000" p={[-0.036, -0.0155, z1]} d={0.00042} rata="kiri" />
      <Teks t="SIMPAN 0-4 C" p={[-0.036, -0.0195, z1]} d={0.00036} rata="kiri" c="#2a4f8a" />
      <Teks t="TOTAL" p={[0.024, -0.0112, z1]} d={0.00038} />
      <Teks t="49.800" p={[0.024, -0.0165, z1]} d={0.00068} />
      {/* ikon termometer kecil */}
      <group position={[-0.0105, -0.0195, z1 + 0.0001]}>
        <mesh userData={UD_KECIL}>
          <boxGeometry args={[0.0007, 0.0028, 0.0002]} />
          <M c="#2a4f8a" e="#2a4f8a" ei={0.3} />
        </mesh>
        <mesh position={[0, -0.0016, 0]} userData={UD_KECIL}>
          <cylinderGeometry args={[0.0009, 0.0009, 0.0002, 12]} />
          <M c={MERAH} e={MERAH} ei={0.3} />
        </mesh>
      </group>
      {/* kode batang */}
      <group position={[-0.0005, -0.0255, z1]}>
        {batang.map((b, i) => (
          <mesh key={`bk${i}`} position={[b.x - 0.014, 0, 0.0001]} userData={UD_KECIL}>
            <boxGeometry args={[b.w, 0.0045, 0.0002]} />
            <M c="#151515" e="#1d2a44" ei={0.4} r={0.5} />
          </mesh>
        ))}
      </group>
      {/* sudut stiker yang terangkat (sobekan kecil terlipat) */}
      <group position={[LW / 2 - 0.0005, -LH / 2 + 0.0005, 0]} rotation={[0, 0, Math.PI * 0.75]}>
        <group rotation={[angkat, 0, 0]}>
          <mesh position={[0, 0.003, 0.0002]}>
            <boxGeometry args={[0.009, 0.006, 0.0003]} />
            <M c="#efede4" r={0.8} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/* stiker bulat "SEGAR" */
const StikerBulat = ({ aksen }) => (
  <group>
    <mesh>
      <cylinderGeometry args={[0.0145, 0.0145, 0.0003, 36]} />
      <M c={aksen || '#2e9b4f'} r={0.5} />
    </mesh>
    {[0.0118, 0.0136].map((r, i) => (
      <mesh key={`tr${i}`} position={[0, 0.0002, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r, 0.0005, 6, 36]} />
        <M c="#ffffff" e="#ffffff" ei={0.4} r={0.5} />
      </mesh>
    ))}
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0003, 0]}>
      <Teks t="SEGAR" p={[0, 0.0015, 0]} d={0.00075} c="#ffffff" e="#ffffff" />
      <Teks t="HARI INI" p={[0, -0.0055, 0]} d={0.0004} c="#ffffff" e="#ffffff" />
    </group>
  </group>
);

/* =====================================================================
 * KOMPONEN UTAMA
 * ===================================================================== */
export default function IkanKemasan(props) {
  const frame = props.frame || 0;
  const aksen = rapikanWarna(props.warna);
  const goyang = props.bergerak ? Math.sin(frame / 5) * 0.012 : 0;
  const angkat = props.bergerak ? Math.abs(Math.sin(frame / 5)) * 0.01 : 0;
  const denyut = 1 + 0.06 * Math.sin(frame / 8);

  /* dua potong fillet berdampingan, kepala-ekor berlawanan seperti susunan di toko */
  const fillet = [
    { x: -0.006, z: -0.0265, ry: 0.035, seed: 1 },
    { x: 0.006, z: 0.0265, ry: Math.PI - 0.045, seed: 2 },
  ];

  return (
    <group position={[0, angkat, 0]} rotation={[goyang, 0, goyang * 0.6]}>
      <group scale={SKALA}>
        <Tray />
        <Genangan />
        <AlasPenyerap />
        {fillet.map((f) => (
          <group key={`fl${f.seed}`} position={[f.x, PAD_Y + 0.0008, f.z]} rotation={[0, f.ry, 0]}>
            <Fillet seed={f.seed} />
          </group>
        ))}
        {/* irisan lemon bersandar di ekor fillet kedua (ekor di -x) */}
        <group position={[-0.066, PAD_Y + 0.0008 + FT * tipis(0.86) + 0.0035, 0.03]} rotation={[0.05, 0.3, 0.12]}>
          <IrisLemon />
        </group>
        {/* tangkai dill di atas fillet pertama */}
        <group position={[0.012, PAD_Y + 0.0018 + FT * tipis(0.55) + 0.0004, -0.026]} rotation={[0, 0.25, -0.05]}>
          <Dill seed={1} />
        </group>
        <group position={[-0.04, PAD_Y + 0.0018 + FT * tipis(0.3) + 0.0004, -0.02]} rotation={[0, -0.5, 0.04]} scale={0.7}>
          <Dill seed={2} />
        </group>
        <PlastikWrap frame={frame} />
        {/* stiker label tanggal di atas plastik */}
        <group position={[0.055, ATAS + 0.0009, 0.022]} rotation={[-Math.PI / 2, 0, 0.05]}>
          <StikerLabel frame={frame} aksen={aksen} />
        </group>
        <group position={[-0.086, ATAS + 0.0009, -0.04]} rotation={[0, 0.4, 0]}>
          <StikerBulat aksen={aksen} />
        </group>
      </group>
      {aksen ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} scale={[denyut, denyut, 1]} userData={{ tetapMaterial: true }}>
          <ringGeometry args={[0.46, 0.49, 64]} />
          <meshBasicMaterial color={aksen} transparent opacity={0.7} toneMapped={false} />
        </mesh>
      ) : null}
    </group>
  );
}
