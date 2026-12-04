import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Daging sapi segar kemasan supermarket: tray styrofoam (EPS) putih ±25 x 18 x 2,6 cm, dibungkus plastik wrap,
 * dengan stiker timbangan "USE BY" bergaris merah #E5484D. Ukuran asli diperbesar 3x (±0,75 x 0,54 m) supaya terbaca
 * di samping manusia 1,75 m (sama seperti susu_karton & kaleng_makanan).
 *
 * Bagian yang ditiru dari kemasan nyata:
 *  - tray EPS: bibir (flange) datar dengan tepi tergulung, dinding miring bertingkat (rusuk penguat), lantai berusuk,
 *    tonjolan sudut penahan tumpukan, cap daur ulang "6 PS" timbul di dinding ujung, bintik butiran busa
 *  - alas penyerap (soaker pad) putih berpola quilting dengan noda cairan merah muda, genangan cairan daging di sudut
 *  - tiga iris has luar (sirloin) disusun bertumpuk miring (shingle): daging merah beragam nada, lapisan lemak krem di
 *    satu sisi, serat marmer (marbling), urat perak (silverskin), bercak gelap/terang
 *  - plastik wrap tegang menggembung di atas daging, terlipat di sudut, kerutan, titik embun di bagian dalam, pantulan kilap
 *  - stiker timbangan: pita merah "USE BY", tanggal besar, berat/harga per kg/total, kode batang, garis-garis merah diagonal;
 *    stiker bulat "SEGAR" merek fiktif toko "PASAR SEGAR"
 *
 * Gerak (deterministik dari frame): kilap menyapu permukaan plastik, titik embun berkilau, tetes cairan merayap di dalam plastik,
 * goyang/angkat kecil saat bergerak, cincin sorot berdenyut bila props.warna diisi.
 */
export const meta = {
  nama: 'daging_kemasan',
  jenis: 'properti',
  keterangan: 'daging sapi segar di tray styrofoam 25x18 cm (diperbesar 3x) dibungkus plastik wrap, stiker timbangan USE BY bergaris merah',
  ukuran: 0.75,
};

const SKALA = 3;
const MERAH = '#E5484D';
const TINTA = '#1d2a44';

/* ---------- ukuran asli (meter) ---------- */
const TL = 0.25;      // panjang tray (sumbu X)
const TW = 0.18;      // lebar tray (sumbu Z)
const RIM = 0.026;    // tinggi bibir tray
const DASAR = 0.005;  // tebal lantai tray
const PAD_Y = DASAR + 0.004; // permukaan atas alas penyerap
const BS = 0.012;     // gembung samping plastik
const BT = 0.0135;   // tinggi kubah plastik di atas bibir
const WRAP_Y = RIM + 0.0003;
const ATAS = WRAP_Y + 0.0005 + BT; // permukaan datar plastik paling atas

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const pilih = (arr, i) => arr[Math.floor(acak(i) * arr.length) % arr.length];

/* nada warna */
const BUSA = ['#f6f5f0', '#eeede6', '#f9f8f5', '#e7e5dd', '#f2f0ea'];
const DAGING = ['#b7282a', '#a82226', '#c33b38', '#9c1e22', '#bf3231', '#ad2b2c'];
const DAGING_GELAP = ['#7e1620', '#6f121c', '#88202a'];
const LEMAK = ['#efd9bf', '#e8cfae', '#f2dfc6', '#e3c7a4', '#ecd5b8'];
const SERAT = ['#f1d9cf', '#ead0c2', '#f4e2d6', '#e7c6b8'];
const PAD = ['#fbfbf8', '#f1f0ec', '#f6f5f1'];

const NAMA_WARNA = {
  hijau: '#2ecc40', green: '#2ecc40', kuning: '#ffd21f', yellow: '#ffd21f', merah: '#e53935', red: '#e53935',
  biru: '#1f6fd1', blue: '#1f6fd1', oranye: '#ff8c1a', jingga: '#ff8c1a', ungu: '#8e44ad', putih: '#ffffff',
};
const rapikanWarna = (w) => (w ? NAMA_WARNA[String(w).toLowerCase()] || w : null);

/* material umum */
const M = ({ c, r = 0.6, m = 0, e, ei = 1 }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0} />
);
/* material plastik bening: tidak diganti gaya gambar supaya daging tetap terlihat di semua gaya */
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
const Cincin = ({ w, d, r, wi, di, ri, h, y, b = 0.0008, c }) => {
  const geo = useMemo(() => {
    const s = bentukRR(w - 2 * b, d - 2 * b, Math.max(r - b, 0.0005));
    s.holes.push(bentukRR(wi + 2 * b, di + 2 * b, ri + b, THREE.Path));
    return new THREE.ExtrudeGeometry(s, { depth: Math.max(h - 2 * b, 0.0001), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 10 });
  }, [w, d, r, wi, di, ri, h, b]);
  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, y + b, 0]}>
      <M c={c} r={0.88} />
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

/* teks piksel di bidang XY lokal (menghadap +Z), berpusat/rata kiri di p */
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
 * TRAY STYROFOAM
 * ===================================================================== */
const Tray = () => {
  /* dinding bertingkat: 4 cincin makin kecil ke bawah (dinding miring dengan rusuk penguat) */
  const n = 4, tinggi = (RIM - 0.003) / n;
  const dinding = Array.from({ length: n }, (_, k) => {
    const ow = TL - 0.006 - k * 0.0065, od = TW - 0.006 - k * 0.0065;
    return { k, y: RIM - 0.003 - (k + 1) * tinggi, ow, od, wi: ow - 0.012, di: od - 0.012, c: BUSA[(k + 1) % BUSA.length] };
  });
  const bawah = dinding[n - 1];
  /* bintik butiran busa EPS di sisi luar dinding */
  const butir = useMemo(() => Array.from({ length: 90 }, (_, i) => {
    const sisi = i % 4, k = Math.floor(acak(i + 3) * n);
    const d = dinding[k];
    const t = acak(i * 7 + 1) - 0.5;
    const y = d.y + 0.0012 + acak(i * 5 + 2) * (tinggi - 0.0024);
    const pos = sisi === 0 ? [t * (d.ow - 0.03), y, d.od / 2 + 0.0002]
      : sisi === 1 ? [t * (d.ow - 0.03), y, -d.od / 2 - 0.0002]
        : sisi === 2 ? [d.ow / 2 + 0.0002, y, t * (d.od - 0.03)] : [-d.ow / 2 - 0.0002, y, t * (d.od - 0.03)];
    return { pos, r: 0.0005 + acak(i * 11) * 0.0006, c: pilih(['#e2e0d8', '#fdfdfb', '#dcdad1'], i) };
  }), []);
  return (
    <group>
      {/* bibir (flange) atas dengan tepi tergulung */}
      <Cincin w={TL} d={TW} r={0.022} wi={TL - 0.02} di={TW - 0.02} ri={0.016} h={0.003} y={RIM - 0.003} b={0.0012} c={BUSA[0]} />
      <Cincin w={TL + 0.002} d={TW + 0.002} r={0.023} wi={TL - 0.004} di={TW - 0.004} ri={0.02} h={0.0028} y={RIM - 0.0042} b={0.0012} c={BUSA[2]} />
      {/* dinding bertingkat */}
      {dinding.map((d) => (
        <Cincin key={d.k} w={d.ow} d={d.od} r={0.02 - d.k * 0.001} wi={d.wi} di={d.di} ri={0.014 - d.k * 0.001} h={tinggi + 0.0004} y={d.y} c={d.c} />
      ))}
      {/* lantai */}
      <Lempeng w={bawah.wi + 0.002} d={bawah.di + 0.002} h={DASAR} r={0.013} b={0.0008} c={BUSA[3]} />
      {/* rusuk lantai (sebagian terlihat di sela alas penyerap) */}
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={`rl${i}`} position={[0, DASAR + 0.0004, -0.06 + i * 0.02]}>
          <boxGeometry args={[bawah.wi - 0.02, 0.0008, 0.0018]} />
          <M c={BUSA[(i + 2) % 5]} r={0.9} />
        </mesh>
      ))}
      {/* tonjolan sudut penahan tumpukan (denesting lug) di dinding dalam */}
      {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz], i) => (
        <group key={`lug${i}`} position={[sx * (TL / 2 - 0.022), RIM - 0.009, sz * (TW / 2 - 0.022)]} rotation={[0, Math.atan2(sz, sx) * -1 + Math.PI / 4, 0]}>
          <mesh>
            <boxGeometry args={[0.008, 0.008, 0.004]} />
            <M c={BUSA[4]} r={0.9} />
          </mesh>
        </group>
      ))}
      {/* cap daur ulang timbul "6 PS" di dinding ujung +X */}
      <group position={[dinding[1].ow / 2 + 0.0003, dinding[1].y + tinggi * 0.5, 0]} rotation={[0, Math.PI / 2, 0]}>
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
          return (
            <mesh key={`seg${i}`} position={[Math.cos(a + Math.PI / 3) * 0.0016 - 0.006, Math.sin(a + Math.PI / 3) * 0.0016, 0]} rotation={[0, 0, a + Math.PI / 3 + Math.PI / 2]} userData={UD_KECIL}>
              <boxGeometry args={[0.0028, 0.0004, 0.0004]} />
              <M c="#d6d4cb" r={0.9} />
            </mesh>
          );
        })}
        <Teks t="6" p={[-0.006, -0.0002, 0]} d={0.00035} c="#cfcdc4" e="#000000" />
        <Teks t="PS" p={[0.0002, 0, 0]} d={0.0006} c="#cfcdc4" e="#000000" rata="kiri" />
        <Teks t="EPS" p={[0.0002, -0.0045, 0]} d={0.0004} c="#cfcdc4" e="#000000" rata="kiri" />
      </group>
      {/* butiran busa */}
      {butir.map((b, i) => (
        <mesh key={`bt${i}`} position={b.pos} scale={[1, 1, 0.4]} userData={UD_KECIL}>
          <sphereGeometry args={[b.r, 8, 6]} />
          <M c={b.c} r={0.95} />
        </mesh>
      ))}
    </group>
  );
};

/* =====================================================================
 * ALAS PENYERAP + CAIRAN
 * ===================================================================== */
const AlasPenyerap = () => {
  const W = 0.17, D = 0.11;
  const titik = [];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) {
    titik.push({ x: -W / 2 + 0.008 + i * ((W - 0.016) / 11), z: -D / 2 + 0.008 + j * ((D - 0.016) / 6), k: `${i}-${j}` });
  }
  const noda = Array.from({ length: 7 }, (_, i) => ({
    x: (acak(i * 3 + 40) - 0.5) * W * 0.85, z: (acak(i * 7 + 41) - 0.5) * D * 0.8,
    r: 0.007 + acak(i + 42) * 0.012, sx: 0.7 + acak(i + 43) * 0.8, c: pilih(['#e8a3a6', '#dc8a8f', '#f0b9bb', '#d17378'], i),
  }));
  return (
    <group position={[0, DASAR, 0]}>
      <Lempeng w={W} d={D} h={0.004} r={0.008} b={0.0012} c={PAD[0]} kasar={0.95} />
      {/* pola quilting (tonjolan bantal) */}
      {titik.map((t, i) => (
        <mesh key={t.k} position={[t.x, 0.004, t.z]} scale={[1, 0.25, 1]} userData={UD_KECIL}>
          <sphereGeometry args={[0.0035, 10, 6]} />
          <M c={pilih(PAD, i)} r={0.95} />
        </mesh>
      ))}
      {/* noda cairan merah muda di alas */}
      {noda.map((n, i) => (
        <mesh key={`nd${i}`} position={[n.x, 0.0042, n.z]} scale={[n.sx, 1, 1]} rotation={[0, acak(i + 44) * 3, 0]}>
          <cylinderGeometry args={[n.r, n.r, 0.0006, 24]} />
          <M c={n.c} r={0.7} />
        </mesh>
      ))}
    </group>
  );
};

const GenanganCairan = () => (
  <group>
    {[[0.095, -0.062, 0.012], [-0.098, 0.06, 0.01], [0.1, 0.058, 0.008], [-0.09, -0.06, 0.007], [0.0, 0.066, 0.006]].map(([x, z, r], i) => (
      <mesh key={`gc${i}`} position={[x, DASAR + 0.0004, z]} scale={[1.4, 1, 0.8]}>
        <cylinderGeometry args={[r, r, 0.0008, 24]} />
        <meshStandardMaterial color={pilih(['#8e1a22', '#a3232c', '#7a141c'], i)} roughness={0.08} metalness={0.1} />
      </mesh>
    ))}
  </group>
);

/* =====================================================================
 * IRISAN DAGING (has luar / sirloin) dengan lapisan lemak
 * ===================================================================== */
const T = 0.016; // tebal irisan
const IrisDaging = ({ seed, rx = 0.041, rz = 0.064 }) => {
  const data = useMemo(() => {
    const N = 40;
    const tepi = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const rr = 1 + 0.06 * Math.sin(3 * a + seed) + 0.035 * Math.sin(5 * a + seed * 2.3) + 0.02 * Math.sin(9 * a + seed);
      /* sisi +x sedikit pipih (bentuk khas steak) */
      const pip = Math.cos(a) > 0 ? 1 - 0.12 * Math.cos(a) ** 4 : 1;
      tepi.push({ a, x: Math.cos(a) * rx * rr * pip, y: Math.sin(a) * rz * rr });
    }
    const daging = new THREE.Shape();
    tepi.forEach((p, i) => (i ? daging.lineTo(p.x, p.y) : daging.moveTo(p.x, p.y)));
    daging.closePath();
    /* lapisan lemak sepanjang sisi -x */
    const sisi = tepi.filter((p) => Math.cos(p.a) < -0.5).sort((p, q) => p.a - q.a);
    const tebalLemak = (p, i) => 0.0006 + (0.0034 + 0.001 * Math.sin(i * 0.9 + seed)) * Math.sin(Math.PI * (i / Math.max(1, sisi.length - 1))) ** 0.6;
    const luar = sisi.map((p, i) => ({ x: p.x + Math.cos(p.a) * tebalLemak(p, i), y: p.y + Math.sin(p.a) * tebalLemak(p, i) }));
    const lemak = new THREE.Shape();
    luar.forEach((p, i) => (i ? lemak.lineTo(p.x, p.y) : lemak.moveTo(p.x, p.y)));
    [...sisi].reverse().forEach((p) => lemak.lineTo(p.x * 0.995, p.y * 0.995));
    lemak.closePath();
    const opsi = (b, h) => ({ depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.8, bevelSegments: 3, curveSegments: 6 });
    const gDaging = new THREE.ExtrudeGeometry(daging, opsi(0.003, T));
    const gLemak = new THREE.ExtrudeGeometry(lemak, opsi(0.0026, T - 0.0004));
    /* marbling: serat lemak tipis di permukaan potongan */
    const serat = Array.from({ length: 42 }, (_, i) => {
      const k = seed * 100 + i;
      const u = acak(k) * Math.PI * 2, v = Math.sqrt(acak(k + 1)) * 0.78;
      return {
        x: Math.cos(u) * rx * v, z: -Math.sin(u) * rz * v, ry: acak(k + 2) * Math.PI,
        l: 0.003 + acak(k + 3) * 0.009, w: 0.0008 + acak(k + 4) * 0.0012, c: pilih(SERAT, k + 5),
      };
    });
    /* bercak nada daging (gelap teroksidasi / terang) */
    const bercak = Array.from({ length: 14 }, (_, i) => {
      const k = seed * 200 + i;
      const u = acak(k) * Math.PI * 2, v = Math.sqrt(acak(k + 1)) * 0.7;
      return { x: Math.cos(u) * rx * v, z: -Math.sin(u) * rz * v, r: 0.004 + acak(k + 2) * 0.008, sx: 0.6 + acak(k + 3) * 0.9,
        ry: acak(k + 4) * 3, c: i % 3 === 0 ? pilih(DAGING_GELAP, k) : pilih(DAGING, k + 7) };
    });
    /* urat perak (silverskin) dekat lemak */
    const urat = new THREE.CatmullRomCurve3([0.7, 0.35, 0, -0.35, -0.7].map((t, i) => (
      new THREE.Vector3(-rx * (0.62 + 0.08 * Math.sin(i + seed)), T + 0.0002, -t * rz * 0.8)
    )));
    return { gDaging, gLemak, serat, bercak, urat };
  }, [seed, rx, rz]);
  const cDaging = DAGING[seed % DAGING.length];
  return (
    <group>
      <mesh geometry={data.gDaging} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
        <meshStandardMaterial attach="material-0" color={cDaging} roughness={0.35} />
        <meshStandardMaterial attach="material-1" color={DAGING_GELAP[seed % 3]} roughness={0.45} />
      </mesh>
      <mesh geometry={data.gLemak} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0028, 0]}>
        <meshStandardMaterial color={LEMAK[seed % LEMAK.length]} roughness={0.5} />
      </mesh>
      {/* bintik lemak di permukaan lapisan lemak */}
      {Array.from({ length: 6 }, (_, i) => {
        const t = (i / 5 - 0.5) * 1.3;
        return (
          <mesh key={`bl${i}`} position={[-rx * 1.06, T + 0.0003, -t * rz * 0.75]} scale={[0.6, 0.15, 1.4]} userData={UD_KECIL}>
            <sphereGeometry args={[0.0022, 8, 6]} />
            <M c={pilih(LEMAK, seed * 9 + i + 2)} r={0.55} />
          </mesh>
        );
      })}
      {data.bercak.map((b, i) => (
        <mesh key={`bc${i}`} position={[b.x, T + 0.0001, b.z]} rotation={[0, b.ry, 0]} scale={[b.sx, 1, 1]} userData={UD_KECIL}>
          <cylinderGeometry args={[b.r, b.r, 0.0003, 16]} />
          <M c={b.c} r={0.32} />
        </mesh>
      ))}
      {data.serat.map((s, i) => (
        <mesh key={`sr${i}`} position={[s.x, T + 0.0001, s.z]} rotation={[0, s.ry, 0]} scale={[s.l, 0.0005, s.w]} userData={UD_KECIL}>
          <sphereGeometry args={[0.5, 10, 6]} />
          <M c={s.c} r={0.5} />
        </mesh>
      ))}
      <mesh userData={UD_KECIL}>
        <tubeGeometry args={[data.urat, 24, 0.0007, 6, false]} />
        <M c="#ddd6dc" r={0.25} m={0.1} />
      </mesh>
    </group>
  );
};

/* =====================================================================
 * PLASTIK WRAP
 * ===================================================================== */
const PlastikWrap = ({ frame }) => {
  const geo = useMemo(() => {
    const s = bentukRR(TL + 0.002 - 2 * BS, TW + 0.002 - 2 * BS, 0.02);
    return new THREE.ExtrudeGeometry(s, { depth: 0.0005, bevelEnabled: true, bevelThickness: BT, bevelSize: BS, bevelSegments: 8, curveSegments: 12 });
  }, []);
  /* kerutan di sudut: plastik terlipat menumpuk di keempat sudut */
  const kerut = useMemo(() => {
    const hasil = [];
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz], ci) => {
      const kx = sx * 0.112, kz = sz * 0.077;
      for (let j = 0; j < 3; j++) {
        const k = ci * 10 + j;
        const sebar = (j - 1) * 0.3 + (acak(k) - 0.5) * 0.2;
        const ax = Math.cos(Math.PI / 4 + sebar), az = Math.sin(Math.PI / 4 + sebar);
        const pjg = 0.014 + acak(k + 1) * 0.012;
        hasil.push(new THREE.CatmullRomCurve3([
          new THREE.Vector3(kx + sx * ax * 0.012, WRAP_Y + 0.006, kz + sz * az * 0.012),
          new THREE.Vector3(kx, ATAS - 0.004, kz),
          new THREE.Vector3(kx - sx * ax * pjg * 0.55, ATAS + 0.0004, kz - sz * az * pjg * 0.55),
          new THREE.Vector3(kx - sx * ax * pjg, ATAS + 0.0004, kz - sz * az * pjg),
        ]));
      }
      /* lipatan vertikal di sudut samping (plastik ditarik ke bawah tray) */
      for (let j = 0; j < 3; j++) {
        const sebar = (j - 1) * 0.3;
        const ax = Math.cos(Math.PI / 4 + sebar), az = Math.sin(Math.PI / 4 + sebar);
        const rx = 0.094 + 0.031 * ax, rz = 0.059 + 0.031 * az;
        hasil.push(new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx * (rx - 0.004), WRAP_Y + 0.012, sz * (rz - 0.004)),
          new THREE.Vector3(sx * (rx + 0.001), WRAP_Y, sz * (rz + 0.001)),
          new THREE.Vector3(sx * (rx - 0.002), WRAP_Y - 0.01, sz * (rz - 0.002)),
          new THREE.Vector3(sx * (rx - 0.01), 0.004, sz * (rz - 0.01)),
        ]));
      }
    });
    /* kerutan panjang memanjang di permukaan atas */
    [[-0.07, 0.03, 0.05, 0.045], [0.02, -0.05, 0.085, -0.035], [-0.03, -0.02, 0.01, -0.065]].forEach(([x1, z1, x2, z2]) => {
      hasil.push(new THREE.CatmullRomCurve3([
        new THREE.Vector3(x1, ATAS + 0.0003, z1),
        new THREE.Vector3((x1 + x2) / 2 + 0.004, ATAS + 0.0005, (z1 + z2) / 2 + 0.004),
        new THREE.Vector3(x2, ATAS + 0.0003, z2),
      ]));
    });
    return hasil;
  }, []);
  /* titik embun di sisi dalam plastik */
  const embun = useMemo(() => Array.from({ length: 70 }, (_, i) => ({
    x: (acak(i * 3 + 300) - 0.5) * 0.2, z: (acak(i * 5 + 301) - 0.5) * 0.13,
    r: 0.0008 + acak(i + 302) ** 2 * 0.0025, fase: acak(i + 303) * 6.28,
  })), []);
  const f = frame || 0;
  /* kilap menyapu permukaan */
  const p = ((f * 0.006) % 1.4) - 0.2;
  const sapu = Math.max(0, Math.min(1, p));
  const opSapu = 0.32 * Math.sin(Math.PI * sapu) * (p >= 0 && p <= 1 ? 1 : 0);
  /* tetes cairan merayap di dalam plastik */
  const tetes = ((f / 90) % 1);
  return (
    <group>
      <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, WRAP_Y + BT, 0]} userData={UD_BENING} renderOrder={5}>
        <Bening op={0.18} />
      </mesh>
      {kerut.map((k, i) => (
        <mesh key={`kr${i}`} userData={UD_BENING} renderOrder={6}>
          <tubeGeometry args={[k, 16, 0.0006 + acak(i + 500) * 0.0005, 5, false]} />
          <Bening c="#ffffff" op={0.22} r={0.05} />
        </mesh>
      ))}
      {/* pantulan kilap diam (strip cahaya lampu toko) */}
      {[[-0.06, 0.016, 0.3], [-0.045, 0.006, 0.18], [0.07, 0.01, 0.2]].map(([x, w, op], i) => (
        <mesh key={`kl${i}`} position={[x, ATAS + 0.0006, -0.005]} rotation={[-Math.PI / 2, 0, 0.12]} userData={UD_BENING} renderOrder={7}>
          <planeGeometry args={[w, 0.13]} />
          <Bening c="#ffffff" op={op} e="#ffffff" />
        </mesh>
      ))}
      {opSapu > 0.01 ? (
        <mesh position={[-0.1 + sapu * 0.2, ATAS + 0.0008, 0]} rotation={[-Math.PI / 2, 0, 0.12]} userData={UD_BENING} renderOrder={8}>
          <planeGeometry args={[0.022, 0.14]} />
          <Bening c="#ffffff" op={opSapu} e="#ffffff" />
        </mesh>
      ) : null}
      {embun.map((e, i) => (
        <mesh key={`em${i}`} position={[e.x, ATAS - 0.001, e.z]} scale={[1, 0.45, 1]} userData={UD_BENING} renderOrder={6}>
          <sphereGeometry args={[e.r, 10, 6]} />
          <Bening c="#ffffff" op={0.3 + 0.35 * Math.max(0, Math.sin(f / 9 + e.fase))} r={0.02} e="#ffffff" />
        </mesh>
      ))}
      {/* tetes cairan daging merah di dalam plastik dekat sudut depan */}
      {[0.034, -0.052].map((x, i) => {
        const t = (tetes + i * 0.45) % 1;
        const h = 0.009 * (1 - t);                       // tinggi di atas bibir tray
        const z = (TW + 0.002) / 2 - BS + BS * Math.sqrt(Math.max(0, 1 - (h / BT) ** 2)) - 0.0018;
        return (
          <group key={`tt${i}`}>
            <mesh position={[x, WRAP_Y + h, z]} scale={[1, 1.5, 0.6]} userData={UD_BENING} renderOrder={6}>
              <sphereGeometry args={[0.0016, 10, 8]} />
              <Bening c="#9e1b25" op={0.8} r={0.05} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/* =====================================================================
 * STIKER TIMBANGAN "USE BY"
 * ===================================================================== */
const LW = 0.075, LH = 0.055;
const StikerUseBy = () => {
  const geoKertas = useMemo(() => new THREE.ExtrudeGeometry(bentukRR(LW, LH, 0.004), { depth: 0.0003, bevelEnabled: false, curveSegments: 6 }), []);
  const garis = Array.from({ length: 15 }, (_, i) => -0.0315 + i * 0.0045);
  const batang = useMemo(() => {
    const hasil = []; let x = 0;
    for (let i = 0; i < 30 && x < 0.026; i++) {
      const w = (1 + Math.floor(acak(i + 700) * 3)) * 0.00028;
      if (i % 2 === 0) hasil.push({ x: x + w / 2, w });
      x += w + 0.0002;
    }
    return hasil;
  }, []);
  const z1 = 0.00035; // tebal kertas
  return (
    <group>
      {/* kertas stiker */}
      <mesh geometry={geoKertas}>
        <M c="#fbfaf5" r={0.75} />
      </mesh>
      {/* pita merah atas: USE BY */}
      <mesh position={[0, 0.0222, z1]}>
        <boxGeometry args={[LW - 0.003, 0.0095, 0.0002]} />
        <M c={MERAH} r={0.55} />
      </mesh>
      <Teks t="USE BY" p={[0, 0.0222, z1 + 0.0001]} d={0.0011} c="#ffffff" e="#ffffff" />
      {/* garis merah tipis pemisah */}
      {[0.0158, 0.0012, -0.0198].map((y, i) => (
        <mesh key={`gp${i}`} position={[0, y, z1]}>
          <boxGeometry args={[LW - 0.006, 0.0006, 0.00015]} />
          <M c={MERAH} e={MERAH} ei={0.15} r={0.5} />
        </mesh>
      ))}
      {/* tanggal */}
      <Teks t="08.12.26" p={[0, 0.0082, z1]} d={0.00115} />
      {/* rincian berat & harga */}
      <Teks t="DAGING SAPI SEGAR" p={[-0.034, -0.0025, z1]} d={0.00042} rata="kiri" />
      <Teks t="BERAT 0.482 KG" p={[-0.034, -0.0068, z1]} d={0.00042} rata="kiri" />
      <Teks t="RP/KG 140.000" p={[-0.034, -0.0111, z1]} d={0.00042} rata="kiri" />
      <Teks t="PASAR SEGAR" p={[-0.034, -0.0158, z1]} d={0.00036} rata="kiri" c="#7a2a2e" />
      <Teks t="TOTAL" p={[0.0215, -0.0028, z1]} d={0.0004} />
      <Teks t="67.480" p={[0.0215, -0.0078, z1]} d={0.00068} />
      {/* kode batang */}
      <group position={[0.0085, -0.0155, z1]}>
        {batang.map((b, i) => (
          <mesh key={`bk${i}`} position={[b.x, 0, 0.0001]} userData={UD_KECIL}>
            <boxGeometry args={[b.w, 0.0045, 0.0002]} />
            <M c="#151515" e="#1d2a44" ei={0.4} r={0.5} />
          </mesh>
        ))}
      </group>
      {/* strip garis-garis merah diagonal di bawah */}
      {garis.map((x, i) => (
        <mesh key={`gd${i}`} position={[x + 0.002, -0.0239, z1 + 0.0001]} rotation={[0, 0, -0.6]} userData={UD_KECIL}>
          <boxGeometry args={[0.0018, 0.0058, 0.0002]} />
          <M c={MERAH} e={MERAH} ei={0.15} r={0.5} />
        </mesh>
      ))}
      {/* bingkai merah tepi kiri & kanan */}
      {[-1, 1].map((s) => (
        <mesh key={`bg${s}`} position={[s * (LW / 2 - 0.0018), -0.004, z1]}>
          <boxGeometry args={[0.0008, 0.038, 0.00015]} />
          <M c={MERAH} e={MERAH} ei={0.15} r={0.5} />
        </mesh>
      ))}
    </group>
  );
};

/* stiker bulat "SEGAR" */
const StikerBulat = ({ aksen }) => (
  <group>
    <mesh>
      <cylinderGeometry args={[0.0145, 0.0145, 0.0003, 36]} />
      <M c={aksen || MERAH} r={0.5} />
    </mesh>
    <mesh position={[0, 0.0002, 0]}>
      <torusGeometry args={[0.0118, 0.0006, 6, 36]} />
      <M c="#ffffff" e="#ffffff" ei={0.4} r={0.5} />
    </mesh>
    <mesh position={[0, 0.0002, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.0118, 0.0006, 6, 36]} />
      <M c="#ffffff" e="#ffffff" ei={0.4} r={0.5} />
    </mesh>
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0003, 0]}>
      <Teks t="SEGAR" p={[0, 0.0015, 0]} d={0.00075} c="#ffffff" e="#ffffff" />
      <Teks t="100" p={[0, -0.0055, 0]} d={0.00055} c="#ffffff" e="#ffffff" />
    </group>
  </group>
);

/* =====================================================================
 * KOMPONEN UTAMA
 * ===================================================================== */
export default function DagingKemasan(props) {
  const frame = props.frame || 0;
  const aksen = rapikanWarna(props.warna);
  const goyang = props.bergerak ? Math.sin(frame / 5) * 0.012 : 0;
  const angkat = props.bergerak ? Math.abs(Math.sin(frame / 5)) * 0.01 : 0;
  const denyut = 1 + 0.06 * Math.sin(frame / 8);

  /* tiga iris tersusun bertumpuk miring (shingle) dari -x ke +x */
  const iris = [
    { x: -0.062, y: PAD_Y + 0.0035, ry: 0.06, rz: -0.07, seed: 1 },
    { x: -0.008, y: PAD_Y + 0.0062, ry: -0.05, rz: -0.15, seed: 2 },
    { x: 0.05, y: PAD_Y + 0.0064, ry: 0.04, rz: -0.16, seed: 3 },
  ];

  return (
    <group position={[0, angkat, 0]} rotation={[goyang, 0, goyang * 0.6]}>
      <group scale={SKALA}>
        <Tray />
        <GenanganCairan />
        <AlasPenyerap />
        {/* daging */}
        {iris.map((d) => (
          <group key={`ir${d.seed}`} position={[d.x, d.y, 0]} rotation={[0, d.ry, d.rz]}>
            <group position={[0, -T / 2, 0]}>
              <IrisDaging seed={d.seed} rx={d.seed === 1 ? 0.039 : 0.041} rz={d.seed === 2 ? 0.066 : 0.062} />
            </group>
          </group>
        ))}
        {/* plastik wrap */}
        <PlastikWrap frame={frame} />
        {/* stiker di atas plastik */}
        <group position={[0.052, ATAS + 0.0009, 0.027]} rotation={[-Math.PI / 2, 0, 0.06]}>
          <StikerUseBy />
        </group>
        <group position={[-0.082, ATAS + 0.0009, -0.045]} rotation={[0, 0.4, 0]}>
          <StikerBulat aksen={aksen} />
        </group>
      </group>
      {/* cincin sorot bila diwarnai per adegan */}
      {aksen ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} scale={[denyut, denyut, 1]} userData={{ tetapMaterial: true }}>
          <ringGeometry args={[0.47, 0.5, 64]} />
          <meshBasicMaterial color={aksen} transparent opacity={0.7} toneMapped={false} />
        </mesh>
      ) : null}
    </group>
  );
}
