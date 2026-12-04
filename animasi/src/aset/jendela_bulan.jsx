import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Jendela kamar dengan bulan sabit — potongan dinding kamar tidur (2,0 x 2,6 m) berisi jendela 1,0 x 1,2 m.
 * Acuan dunia nyata (rumah Indonesia):
 *  - kusen kayu dicat putih 6x6 cm: tiang tengah, ambang tengah, dua daun jendela casement (2 kaca) + bovenlicht kaca mati di atas
 *  - daun kanan terbuka keluar ±33° ditahan hak angin (stay), engsel kupu-kupu, gagang & grendel kuningan
 *  - ambang dalam (sill) kayu dengan apron, list kusen (architrave) dengan lis mahkota, kaca agak transparan berkilau
 *  - dinding: cat krem di atas, lambrisering papan vertikal biru-abu di bawah, list pinggang & plint, lis plafon di puncak
 *  - gorden navy berlipit pada rel besi (cincin, braket, ujung bola): kiri terurai menutup sebagian, kanan diikat tali + rumbai
 *  - di luar (sisi -Z): "kotak langit" setengah silinder berwarna #1C1F3B bergradasi, bulan sabit bercahaya, bintang berkelip,
 *    siluet atap rumah tetangga dengan jendela menyala, pohon, tiang listrik & kabel, awan tipis, lampu pesawat melintas
 *  - di ambang: pot sukulen, tumpukan buku, lilin menyala; stopkontak di lambrisering
 * Bagian dalam kamar (muka jendela) menghadap +Z (ke kamera) seperti aset dinding lain (kalender_dinding).
 * Bergerak: gorden & rumbai berayun tertiup angin, daun jendela bergoyang halus, bintang berkelip, api lilin, awan & pesawat.
 */
export const meta = {
  nama: 'jendela_bulan',
  jenis: 'properti',
  keterangan: 'jendela kamar 1x1,2 m berkusen putih di potongan dinding, gorden navy terbuka sebagian (satu diikat), daun kanan terbuka; di luar langit malam #1C1F3B dengan bulan sabit, bintang berkelip, siluet rumah & tiang listrik',
  ukuran: 2.6,
};

/* ---------- ukuran (meter) ---------- */
const DW = 2.0;            // lebar dinding
const DH = 2.6;            // tinggi dinding
const DT = 0.16;           // tebal dinding
const ZD = DT / 2;         // muka dalam (+Z)
const ZL = -DT / 2;        // muka luar (-Z)
const JX = 0.5;            // setengah lebar lubang jendela
const JY0 = 0.9;           // bawah lubang
const JY1 = 2.1;           // atas lubang
const KF = 0.06;           // lebar batang kusen
const KZ0 = -0.06, KZ1 = 0.0; // kedalaman kusen
const YT = 1.78;           // ambang tengah (bawah)
const ZT = 0.26;           // bidang gorden
const YREL = 2.36;         // tinggi rel gorden
const LANGIT = '#1C1F3B';
const RK = 0.85;           // jari-jari kotak langit
const YK0 = 0.55, YK1 = 2.5;

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const halus = (t) => { const x = klem(t); return x * x * (3 - 2 * x); };
const nada = (hex, dl = 0, ds = 0) => {
  const c = new THREE.Color(hex); const h = {}; c.getHSL(h);
  c.setHSL(h.h, klem(h.s + ds), klem(h.l + dl));
  return '#' + c.getHexString();
};
const pilih = (arr, i) => arr[Math.floor(acak(i) * arr.length) % arr.length];

/* ---------- palet ---------- */
const PUTIH = ['#f4f2ec', '#ebe8df', '#fbfaf6', '#e2ddd1', '#efe9dc', '#d9d3c5'];
const KREM = ['#e6dccb', '#ded3c0', '#ebe3d4', '#d8ccb8', '#e2d8c6'];
const LAMBRI = ['#8ea2ad', '#97aab4', '#879ba7', '#9fb1ba', '#82959f', '#93a6b0'];
const NAVY = ['#1e2a52', '#243263', '#1a2446', '#2a3a70', '#202c58', '#162040'];
const BESI = ['#3a3128', '#2e2720', '#4a3f33'];
const KUNINGAN = ['#c9a25a', '#b08a44', '#dbb870', '#8f6f35'];
const PLESTER_LUAR = ['#b9b1a3', '#aaa293', '#c4bcad', '#a0978a'];
const BATA = ['#9a4a32', '#8a3f2a', '#a8563a', '#7c3824', '#b0603f'];
const SILUET = ['#10132a', '#141833', '#0d1024', '#181c3a', '#121530'];
const KAYU = ['#8a5a34', '#7a4c2a', '#9c6a40', '#6b4024'];

/* ---------- material & bentuk dasar ---------- */
const M = ({ c, r = 0.6, m = 0, e, ei = 1, op, sisi }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null || op > 0.6}
    side={sisi || THREE.FrontSide} />
);
const TIPIS = { garisTipis: 0 };
const K = ({ p = [0, 0, 0], s, c, r, m, rot, e, ei, op, tipis }) => (
  <mesh position={p} rotation={rot} userData={tipis ? TIPIS : undefined}>
    <boxGeometry args={s} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} />
  </mesh>
);
const S = ({ p = [0, 0, 0], r, rb, h, c, seg = 24, rot, rr, m, e, ei, tipis, buka, ts = 0, tl = Math.PI * 2, sisi, sc }) => (
  <mesh position={p} rotation={rot} scale={sc} userData={tipis ? TIPIS : undefined}>
    <cylinderGeometry args={[r, rb ?? r, h, seg, 1, !!buka, ts, tl]} />
    <M c={c} r={rr} m={m} e={e} ei={ei} sisi={sisi || (buka ? THREE.DoubleSide : undefined)} />
  </mesh>
);
const B = ({ p = [0, 0, 0], r, c, sc, rr, m, e, ei, seg = 16, tipis, rot }) => (
  <mesh position={p} scale={sc} rotation={rot} userData={tipis ? TIPIS : undefined}>
    <sphereGeometry args={[r, seg, Math.max(6, Math.round(seg * 0.7))]} /><M c={c} r={rr} m={m} e={e} ei={ei} />
  </mesh>
);
const To = ({ p = [0, 0, 0], R, t, c, rot = [0, 0, 0], arc = Math.PI * 2, rr, m, seg = 32, tipis, sc }) => (
  <mesh position={p} rotation={rot} scale={sc} userData={tipis ? TIPIS : undefined}>
    <torusGeometry args={[R, t, 8, seg, arc]} /><M c={c} r={rr} m={m} />
  </mesh>
);
const Pipa = ({ titik, r, c, rr = 0.8, m = 0, e, seg = 40, rs = 8, tipis }) => {
  const kurva = useMemo(() => new THREE.CatmullRomCurve3(titik.map((v) => new THREE.Vector3(...v))), [titik]);
  return (
    <mesh userData={tipis ? TIPIS : undefined}>
      <tubeGeometry args={[kurva, seg, r, rs, false]} /><M c={c} r={rr} m={m} e={e} />
    </mesh>
  );
};
/* batang silinder di antara dua titik */
const Batang = ({ a, b, r, c, rr = 0.4, m = 0.8, seg = 10, tipis }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va); const L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  return (
    <mesh position={mid.toArray()} quaternion={q} userData={tipis ? TIPIS : undefined}>
      <cylinderGeometry args={[r, r, L, seg]} /><M c={c} r={rr} m={m} />
    </mesh>
  );
};
/* posisi pada kotak langit (setengah silinder di belakang dinding) */
const dPos = (th, r, y) => [r * Math.sin(th), y, ZL + r * Math.cos(th)];
const dHadap = (th) => [0, th + Math.PI, 0];

/* ===================================================================== */
/* DINDING DALAM KAMAR                                                    */
/* ===================================================================== */
const DindingDalam = () => {
  const papan = useMemo(() => Array.from({ length: 20 }, (_, i) => ({
    x: -DW / 2 + 0.05 + i * 0.1, c: pilih(LAMBRI, i + 5), dz: acak(i + 30) * 0.002,
  })), []);
  const tambal = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    let x = -0.95 + acak(i + 60) * 1.9; const y = 0.9 + acak(i + 70) * 1.6;
    if (Math.abs(x) < 0.66 && y < 2.25) x = Math.sign(x || 1) * (0.68 + acak(i + 75) * 0.25);
    return { x, y, w: 0.08 + acak(i + 80) * 0.22, h: 0.06 + acak(i + 90) * 0.2, c: pilih(KREM, i + 100) };
  }), []);
  return (
    <group>
      {/* badan dinding (empat blok mengelilingi lubang) */}
      <K p={[-(DW / 2 + JX) / 2, DH / 2, 0]} s={[DW / 2 - JX, DH, DT]} c={KREM[0]} r={0.95} />
      <K p={[(DW / 2 + JX) / 2, DH / 2, 0]} s={[DW / 2 - JX, DH, DT]} c={KREM[0]} r={0.95} />
      <K p={[0, JY0 / 2, 0]} s={[JX * 2, JY0, DT]} c={KREM[0]} r={0.95} />
      <K p={[0, (JY1 + DH) / 2, 0]} s={[JX * 2, DH - JY1, DT]} c={KREM[0]} r={0.95} />
      {/* tambalan / belang cat (nada berbeda) */}
      {tambal.map((t, i) => (
        <K key={'tb' + i} p={[t.x, t.y, ZD + 0.0008]} s={[t.w, t.h, 0.0012]} c={t.c} r={0.95} tipis />
      ))}
      {/* retak rambut dari sudut kusen (khas dinding plester) */}
      {[[0.62, 2.24, 0.7], [0.68, 2.3, 1.1], [-0.63, 2.25, -0.8], [0.6, 0.97, -0.6], [0.66, 0.93, -1.0]].map(([x, y, a], i) => (
        <K key={'rt' + i} p={[x, y, ZD + 0.0012]} rot={[0, 0, a]} s={[0.07 + acak(i + 500) * 0.06, 0.0025, 0.001]} c="#9b9081" r={1} tipis />
      ))}
      {/* noda rembes air di bawah ambang (kanan) */}
      <B p={[0.42, 0.78, ZD - 0.002]} r={0.06} sc={[1.4, 0.6, 0.05]} c="#cbbfa8" rr={1} tipis />

      {/* lambrisering papan vertikal */}
      {papan.map((p, i) => (
        <group key={'pp' + i}>
          <K p={[p.x, 0.44, ZD + 0.006 + p.dz]} s={[0.094, 0.68, 0.012]} c={p.c} r={0.7} />
          <K p={[p.x - 0.05, 0.44, ZD + 0.004]} s={[0.006, 0.68, 0.012]} c={nada(p.c, -0.18)} r={0.8} tipis />
          {/* paku */}
          {[0.16, 0.72].map((y) => <B key={y} p={[p.x, y, ZD + 0.0125 + p.dz]} r={0.0035} sc={[1, 1, 0.4]} c="#5c5a55" m={0.6} rr={0.5} seg={8} tipis />)}
        </group>
      ))}
      {/* list pinggang (chair rail) */}
      <K p={[0, 0.8, ZD + 0.016]} s={[DW, 0.04, 0.032]} c={PUTIH[0]} r={0.5} />
      <S p={[0, 0.82, ZD + 0.03]} r={0.012} h={DW} rot={[0, 0, Math.PI / 2]} c={PUTIH[2]} rr={0.5} seg={16} />
      <K p={[0, 0.778, ZD + 0.022]} s={[DW, 0.006, 0.02]} c={PUTIH[3]} r={0.6} tipis />
      {/* plint bawah */}
      <K p={[0, 0.055, ZD + 0.011]} s={[DW, 0.11, 0.022]} c={PUTIH[1]} r={0.5} />
      <S p={[0, 0.112, ZD + 0.016]} r={0.008} h={DW} rot={[0, 0, Math.PI / 2]} c={PUTIH[0]} rr={0.5} seg={12} />
      {/* goresan / lecet di plint */}
      {[-0.7, -0.2, 0.35, 0.8].map((x, i) => (
        <K key={'lc' + i} p={[x, 0.04 + acak(i) * 0.04, ZD + 0.0225]} rot={[0, 0, (acak(i + 3) - 0.5) * 0.6]} s={[0.04 + acak(i + 7) * 0.05, 0.004, 0.001]} c="#a39c8e" r={1} tipis />
      ))}
      {/* lis plafon (crown moulding) di puncak potongan dinding */}
      <K p={[0, DH - 0.035, ZD + 0.02]} s={[DW, 0.07, 0.04]} c={PUTIH[0]} r={0.5} />
      <S p={[0, DH - 0.08, ZD + 0.012]} r={0.014} h={DW} rot={[0, 0, Math.PI / 2]} c={PUTIH[2]} rr={0.5} seg={16} />
      <K p={[0, DH - 0.002, ZD + 0.03]} s={[DW, 0.006, 0.06]} c={PUTIH[3]} r={0.6} />
      {/* potongan atas dinding (bata & plester terlihat) */}
      <K p={[0, DH + 0.0015, 0]} s={[DW, 0.003, DT * 0.7]} c="#9b8f7d" r={1} tipis />
      {/* stopkontak di lambrisering */}
      <group position={[0.74, 0.3, ZD + 0.012]}>
        <K p={[0, 0, 0.006]} s={[0.08, 0.08, 0.01]} c={PUTIH[2]} r={0.4} />
        <S p={[0, 0, 0.012]} r={0.026} h={0.006} rot={[Math.PI / 2, 0, 0]} c={PUTIH[3]} rr={0.4} seg={24} />
        {[-0.009, 0.009].map((x) => <S key={x} p={[x, 0, 0.0155]} r={0.0035} h={0.002} rot={[Math.PI / 2, 0, 0]} c="#2a2a2a" rr={0.8} seg={10} tipis />)}
        <S p={[0, 0, 0.0115]} r={0.004} h={0.002} rot={[Math.PI / 2, 0, 0]} c="#9a9a9a" m={0.7} rr={0.4} seg={8} tipis />
        <K p={[0, 0.032, 0.012]} s={[0.012, 0.004, 0.002]} c="#555" r={0.6} tipis />
      </group>
      {/* paku bekas & kawat bekas gantungan foto */}
      <B p={[-0.78, 1.72, ZD + 0.004]} r={0.004} c="#6a655c" m={0.7} rr={0.4} seg={8} tipis />
      <K p={[-0.78, 1.6, ZD + 0.0009]} s={[0.24, 0.2, 0.001]} c={nada(KREM[0], 0.04)} r={1} tipis />
    </group>
  );
};

/* ===================================================================== */
/* DINDING LUAR (sisi -Z)                                                 */
/* ===================================================================== */
const DindingLuar = () => {
  const bata = useMemo(() => {
    const arr = [];
    // petak plester terkelupas memperlihatkan bata, di luar kotak langit
    const petak = [[-0.93, 0.18, 6, 3], [0.9, 2.3, 4, 3], [0.88, 0.3, 4, 2], [-0.92, 2.56, 5, 1]];
    petak.forEach(([x0, y0, ny, nx], pi) => {
      for (let r = 0; r < ny; r++) for (let k = 0; k < nx; k++) {
        const x = x0 + (k - (nx - 1) / 2) * 0.05 + (r % 2 ? 0.012 : 0);
        const y = y0 + r * 0.065 - (ny * 0.065) / 2;
        if (y > DH - 0.035) continue;
        arr.push({ x: klem(x, -0.97, 0.97), y, c: pilih(BATA, pi * 50 + r * 7 + k) });
      }
    });
    return arr;
  }, []);
  return (
    <group>
      {/* plester luar */}
      <K p={[-(DW / 2 + JX) / 2, DH / 2, ZL - 0.004]} s={[DW / 2 - JX, DH, 0.008]} c={PLESTER_LUAR[0]} r={1} />
      <K p={[(DW / 2 + JX) / 2, DH / 2, ZL - 0.004]} s={[DW / 2 - JX, DH, 0.008]} c={PLESTER_LUAR[0]} r={1} />
      <K p={[0, JY0 / 2, ZL - 0.004]} s={[JX * 2, JY0, 0.008]} c={PLESTER_LUAR[0]} r={1} />
      <K p={[0, (JY1 + DH) / 2, ZL - 0.004]} s={[JX * 2, DH - JY1, 0.008]} c={PLESTER_LUAR[0]} r={1} />
      {/* plint luar (trasraam) lebih gelap */}
      <K p={[0, 0.2, ZL - 0.012]} s={[DW, 0.4, 0.012]} c="#8d867a" r={1} />
      <K p={[0, 0.405, ZL - 0.016]} s={[DW, 0.02, 0.02]} c="#9e978a" r={0.9} />
      {/* bercak lumut & noda di plint */}
      {Array.from({ length: 10 }, (_, i) => (
        <B key={'lm' + i} p={[-0.95 + acak(i + 900) * 1.9, 0.03 + acak(i + 910) * 0.12, ZL - 0.018]} r={0.02 + acak(i + 920) * 0.03}
          sc={[1.6, 0.7, 0.15]} c={i % 2 ? '#4f5e3a' : '#5d6b44'} rr={1} tipis />
      ))}
      {/* bata terlihat */}
      {bata.map((b, i) => (
        <K key={'bt' + i} p={[b.x, b.y, ZL - 0.009]} s={[0.046, 0.058, 0.012]} c={b.c} r={0.95} tipis />
      ))}
      {/* ambang luar miring dengan tetesan (drip) */}
      <group position={[0, JY0 - 0.02, ZL - 0.05]}>
        <K rot={[-0.18, 0, 0]} s={[1.16, 0.04, 0.11]} c={PLESTER_LUAR[2]} r={0.9} />
        <K p={[0, -0.03, -0.045]} s={[1.16, 0.012, 0.012]} c={PLESTER_LUAR[3]} r={0.9} />
        {[-0.4, -0.1, 0.25].map((x, i) => (
          <K key={i} p={[x, -0.07, -0.05]} s={[0.012, 0.05 + acak(i + 40) * 0.05, 0.003]} c="#7e786c" r={1} tipis />
        ))}
      </group>
      {/* list plester di sekeliling jendela (sisi luar) */}
      {[-1, 1].map((s) => <K key={'lp' + s} p={[s * (JX + 0.04), (JY0 + JY1 + 0.08) / 2, ZL - 0.016]} s={[0.08, JY1 - JY0 + 0.08, 0.016]} c={PLESTER_LUAR[2]} r={0.95} />)}
      <K p={[0, JY1 + 0.04, ZL - 0.016]} s={[JX * 2 + 0.16, 0.08, 0.016]} c={PLESTER_LUAR[2]} r={0.95} />
      <K p={[0, JY1 + 0.088, ZL - 0.024]} s={[JX * 2 + 0.22, 0.02, 0.032]} c={PLESTER_LUAR[1]} r={0.95} />
      {/* roster ventilasi beton di atas jendela */}
      <group position={[0, 2.36, ZL - 0.01]}>
        <K s={[0.72, 0.2, 0.012]} c="#9a9284" r={1} />
        {Array.from({ length: 12 }, (_, i) => {
          const x = -0.3 + (i % 6) * 0.12, y = i < 6 ? 0.045 : -0.045;
          return (
            <group key={'rs' + i} position={[x, y, -0.008]}>
              <K s={[0.11, 0.085, 0.012]} c={pilih(['#c9c2b4', '#bdb6a8', '#d3ccbe'], i + 2200)} r={1} />
              <K p={[0, 0, -0.0045]} s={[0.075, 0.05, 0.005]} c="#2a2722" r={1} tipis />
              <K p={[0, 0, -0.0072]} rot={[0, 0, Math.PI / 4]} s={[0.012, 0.06, 0.004]} c={pilih(['#c9c2b4', '#bdb6a8'], i + 2210)} r={1} tipis />
            </group>
          );
        })}
      </group>
      {/* tepi lubang sisi luar (reveal plester) */}
      <K p={[-JX + 0.01, (JY0 + JY1) / 2, (ZL + KZ0) / 2]} s={[0.02, JY1 - JY0, KZ0 - ZL]} c={PLESTER_LUAR[1]} r={1} />
      <K p={[JX - 0.01, (JY0 + JY1) / 2, (ZL + KZ0) / 2]} s={[0.02, JY1 - JY0, KZ0 - ZL]} c={PLESTER_LUAR[1]} r={1} />
      <K p={[0, JY1 - 0.01, (ZL + KZ0) / 2]} s={[JX * 2, 0.02, KZ0 - ZL]} c={PLESTER_LUAR[1]} r={1} />
    </group>
  );
};

/* ===================================================================== */
/* LUBANG, AMBANG & LIST KUSEN (sisi dalam)                               */
/* ===================================================================== */
const ListDalam = () => {
  const cat = useMemo(() => Array.from({ length: 7 }, (_, i) => ({
    x: (acak(i + 600) - 0.5) * 1.1, z: 0.04 + acak(i + 610) * 0.1, w: 0.008 + acak(i + 620) * 0.02,
  })), []);
  return (
    <group>
      {/* lapis kayu pada sisi lubang (bagian dalam) */}
      <K p={[-JX + 0.01, (JY0 + JY1) / 2, (KZ1 + ZD) / 2]} s={[0.02, JY1 - JY0, ZD - KZ1]} c={PUTIH[1]} r={0.5} />
      <K p={[JX - 0.01, (JY0 + JY1) / 2, (KZ1 + ZD) / 2]} s={[0.02, JY1 - JY0, ZD - KZ1]} c={PUTIH[1]} r={0.5} />
      <K p={[0, JY1 - 0.01, (KZ1 + ZD) / 2]} s={[JX * 2, 0.02, ZD - KZ1]} c={PUTIH[3]} r={0.5} />
      {/* ambang dalam (sill) dengan hidung bulat */}
      <K p={[0, JY0 + 0.015, 0.085]} s={[1.2, 0.03, 0.17]} c={PUTIH[0]} r={0.45} />
      <S p={[0, JY0 + 0.015, 0.17]} r={0.015} h={1.2} rot={[0, 0, Math.PI / 2]} c={PUTIH[2]} rr={0.45} seg={16} />
      {[-1, 1].map((s) => <B key={s} p={[s * 0.6, JY0 + 0.015, 0.17]} r={0.015} c={PUTIH[2]} rr={0.45} seg={12} />)}
      <K p={[0, JY0 + 0.0305, 0.085]} s={[1.18, 0.001, 0.15]} c={PUTIH[4]} r={0.5} tipis />
      {/* cat terkelupas di ambang (kayu terlihat) */}
      {cat.map((c, i) => (
        <K key={'ck' + i} p={[c.x, JY0 + 0.031, c.z]} s={[c.w, 0.0012, c.w * 0.7]} c={KAYU[i % 4]} r={0.8} tipis />
      ))}
      {/* debu di sudut ambang */}
      {[-0.47, 0.47].map((x) => <K key={x} p={[x, JY0 + 0.0315, 0.012]} s={[0.04, 0.001, 0.02]} c="#bdb6a8" r={1} tipis />)}
      {/* apron di bawah ambang */}
      <K p={[0, 0.865, ZD + 0.0075]} s={[1.1, 0.05, 0.015]} c={PUTIH[1]} r={0.5} />
      <K p={[0, 0.843, ZD + 0.012]} s={[1.1, 0.006, 0.01]} c={PUTIH[3]} r={0.5} tipis />
      {/* list kusen (architrave) */}
      {[-1, 1].map((s) => (
        <group key={'ls' + s}>
          <K p={[s * (JX + 0.035), (JY0 + 0.03 + JY1) / 2, ZD + 0.01]} s={[0.07, JY1 - JY0 - 0.03, 0.02]} c={PUTIH[0]} r={0.45} />
          <K p={[s * (JX + 0.025), (JY0 + 0.03 + JY1) / 2, ZD + 0.0205]} s={[0.006, JY1 - JY0 - 0.03, 0.002]} c={PUTIH[3]} r={0.5} tipis />
          <K p={[s * (JX + 0.05), (JY0 + 0.03 + JY1) / 2, ZD + 0.0205]} s={[0.004, JY1 - JY0 - 0.03, 0.002]} c={PUTIH[5]} r={0.5} tipis />
          {/* plint list (blok bawah) */}
          <K p={[s * (JX + 0.035), JY0 + 0.06, ZD + 0.012]} s={[0.076, 0.06, 0.024]} c={PUTIH[2]} r={0.45} />
        </group>
      ))}
      <K p={[0, JY1 + 0.045, ZD + 0.011]} s={[1.2, 0.09, 0.022]} c={PUTIH[0]} r={0.45} />
      <K p={[0, JY1 + 0.0925, ZD + 0.017]} s={[1.25, 0.025, 0.034]} c={PUTIH[2]} r={0.45} />
      <S p={[0, JY1 + 0.083, ZD + 0.034]} r={0.007} h={1.25} rot={[0, 0, Math.PI / 2]} c={PUTIH[1]} rr={0.45} seg={12} />
      <K p={[0, JY1 + 0.02, ZD + 0.0225]} s={[1.18, 0.005, 0.002]} c={PUTIH[3]} r={0.5} tipis />
      {/* rosette sudut */}
      {[-1, 1].map((s) => <S key={'ro' + s} p={[s * (JX + 0.035), JY1 + 0.045, ZD + 0.024]} r={0.02} h={0.006} rot={[Math.PI / 2, 0, 0]} c={PUTIH[2]} rr={0.45} seg={20} />)}
    </group>
  );
};

/* ===================================================================== */
/* KUSEN, DAUN JENDELA, KACA                                              */
/* ===================================================================== */
const Kaca = ({ p, w, h, kilau = true }) => (
  <group position={p}>
    <mesh>
      <boxGeometry args={[w, h, 0.004]} />
      <meshStandardMaterial color="#bcd4e6" roughness={0.05} metalness={0.15} transparent opacity={0.22} depthWrite={false} />
    </mesh>
    {kilau ? (
      <>
        <mesh position={[-w * 0.15, h * 0.05, 0.003]} rotation={[0, 0, 0.7]} userData={{ tetapMaterial: true, garisTipis: 0 }}>
          <boxGeometry args={[0.018, h * 0.7, 0.001]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.22} depthWrite={false} />
        </mesh>
        <mesh position={[-w * 0.02, h * 0.1, 0.003]} rotation={[0, 0, 0.7]} userData={{ tetapMaterial: true, garisTipis: 0 }}>
          <boxGeometry args={[0.007, h * 0.55, 0.001]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.18} depthWrite={false} />
        </mesh>
      </>
    ) : null}
  </group>
);

/* bingkai kaca: 4 bilah + list kaca (dempul) */
const BingkaiKaca = ({ x0, x1, y0, y1, z, cat, dempul = true }) => {
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return (
    <group>
      <Kaca p={[cx, cy, z]} w={w} h={h} />
      {dempul ? (
        <>
          <K p={[cx, y0 + 0.006, z + 0.006]} s={[w, 0.012, 0.01]} c={cat} r={0.6} tipis />
          <K p={[cx, y1 - 0.006, z + 0.006]} s={[w, 0.012, 0.01]} c={cat} r={0.6} tipis />
          <K p={[x0 + 0.006, cy, z + 0.006]} s={[0.012, h, 0.01]} c={cat} r={0.6} tipis />
          <K p={[x1 - 0.006, cy, z + 0.006]} s={[0.012, h, 0.01]} c={cat} r={0.6} tipis />
        </>
      ) : null}
    </group>
  );
};

const Engsel = ({ p, arah = 1 }) => (
  <group position={p}>
    <S p={[0, 0, 0]} r={0.007} h={0.07} c={KUNINGAN[1]} m={0.85} rr={0.35} seg={12} />
    <B p={[0, 0.037, 0]} r={0.0075} sc={[1, 0.5, 1]} c={KUNINGAN[2]} m={0.85} rr={0.3} seg={10} />
    <B p={[0, -0.037, 0]} r={0.0075} sc={[1, 0.5, 1]} c={KUNINGAN[2]} m={0.85} rr={0.3} seg={10} />
    {[-0.022, 0, 0.022].map((y) => <To key={y} p={[0, y, 0]} R={0.0072} t={0.0008} rot={[Math.PI / 2, 0, 0]} c={KUNINGAN[3]} m={0.85} seg={14} tipis />)}
    <K p={[arah * 0.014, 0, 0.006]} s={[0.022, 0.065, 0.002]} c={KUNINGAN[0]} r={0.4} m={0.8} tipis />
  </group>
);

/* daun jendela casement. Asal di sudut engsel bawah, arah = +1 (meluas ke +X) atau -1 */
const DaunJendela = ({ w, h, arah, gagang = true, n = 0 }) => {
  const ST = 0.045, RA = 0.045, RB = 0.06, TB = 0.032, ZC = 0.005 + TB / 2;
  const cx = arah * w / 2;
  const cat = PUTIH[(n + 2) % PUTIH.length];
  const yM = RB + (h - RA - RB) * 0.5;
  const xBebas = arah * (w - ST / 2);
  return (
    <group>
      {/* stile & rail */}
      <K p={[arah * ST / 2, h / 2, ZC]} s={[ST, h, TB]} c={PUTIH[0]} r={0.45} />
      <K p={[xBebas, h / 2, ZC]} s={[ST, h, TB]} c={PUTIH[0]} r={0.45} />
      <K p={[cx, h - RA / 2, ZC]} s={[w - ST * 2, RA, TB]} c={PUTIH[2]} r={0.45} />
      <K p={[cx, RB / 2, ZC]} s={[w - ST * 2, RB, TB]} c={PUTIH[2]} r={0.45} />
      {/* rail tengah (jalusi kaca) */}
      <K p={[cx, yM, ZC]} s={[w - ST * 2, 0.026, TB * 0.8]} c={PUTIH[1]} r={0.45} />
      {/* profil alur tepi dalam bingkai */}
      <K p={[cx, h - RA, ZC + TB / 2 + 0.001]} s={[w - ST * 2, 0.004, 0.002]} c={PUTIH[3]} r={0.5} tipis />
      <K p={[cx, RB, ZC + TB / 2 + 0.001]} s={[w - ST * 2, 0.004, 0.002]} c={PUTIH[3]} r={0.5} tipis />
      {/* kaca atas & bawah */}
      <BingkaiKaca x0={Math.min(arah * ST, arah * (w - ST))} x1={Math.max(arah * ST, arah * (w - ST))} y0={yM + 0.013} y1={h - RA} z={ZC} cat={cat} />
      <BingkaiKaca x0={Math.min(arah * ST, arah * (w - ST))} x1={Math.max(arah * ST, arah * (w - ST))} y0={RB} y1={yM - 0.013} z={ZC} cat={cat} />
      {/* sambungan pen (garis sudut) */}
      {[RB, h - RA].map((y) => [arah * ST, arah * (w - ST)].map((x) => (
        <K key={x + '_' + y} p={[x, y, ZC + TB / 2 + 0.0008]} s={[0.002, 0.03, 0.001]} c={PUTIH[5]} r={0.6} tipis />
      )))}
      {/* cat aus di sudut bawah daun */}
      <K p={[xBebas, 0.012, ZC + TB / 2 + 0.0008]} s={[0.03, 0.02, 0.001]} c="#cfc6b2" r={0.8} tipis />
      {/* engsel di tepi engsel */}
      <Engsel p={[0, h * 0.18, -0.002]} arah={arah} />
      <Engsel p={[0, h * 0.82, -0.002]} arah={arah} />
      {/* gagang jendela kuningan (sisi dalam) */}
      {gagang ? (
        <group position={[xBebas, yM, ZC + TB / 2]}>
          <K p={[0, 0, 0.003]} s={[0.022, 0.09, 0.005]} c={KUNINGAN[1]} r={0.35} m={0.85} />
          {[-0.034, 0.034].map((y) => <S key={y} p={[0, y, 0.0062]} r={0.003} h={0.002} rot={[Math.PI / 2, 0, 0]} c={KUNINGAN[3]} m={0.85} rr={0.4} seg={10} tipis />)}
          <S p={[0, 0, 0.012]} r={0.006} h={0.014} rot={[Math.PI / 2, 0, 0]} c={KUNINGAN[2]} m={0.85} rr={0.3} seg={14} />
          <K p={[-arah * 0.03, 0, 0.02]} s={[0.065, 0.012, 0.01]} c={KUNINGAN[2]} r={0.3} m={0.85} />
          <B p={[-arah * 0.062, 0, 0.02]} r={0.008} sc={[1, 1, 0.8]} c={KUNINGAN[0]} m={0.85} rr={0.3} seg={12} />
        </group>
      ) : null}
      {/* grendel tanam di bawah */}
      <group position={[xBebas - arah * 0.06, RB * 0.5, ZC + TB / 2]}>
        <K p={[0, 0, 0.002]} s={[0.07, 0.016, 0.004]} c={KUNINGAN[1]} r={0.35} m={0.85} />
        <S p={[0, 0, 0.007]} r={0.0035} h={0.06} rot={[0, 0, Math.PI / 2]} c={KUNINGAN[2]} m={0.85} rr={0.3} seg={10} />
        <S p={[arah * 0.008, 0.008, 0.007]} r={0.0025} h={0.014} c={KUNINGAN[0]} m={0.85} rr={0.3} seg={8} />
      </group>
    </group>
  );
};

const Kusen = ({ frame }) => {
  const zc = (KZ0 + KZ1) / 2, d = KZ1 - KZ0;
  const ang = 0.58 + Math.sin(frame / 26) * 0.025 + Math.sin(frame / 9.5) * 0.006;
  const wD = 0.41, hD = YT - (JY0 + KF);
  // titik hak angin
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const lx = -0.3, lz = 0.02;
  const pDaun = [0.44 + lx * ca - lz * sa, JY0 + KF + 0.006, -0.06 + (-lx) * -sa + lz * ca];
  const pPin = [0.12, JY0 + KF + 0.006, -0.045];
  return (
    <group>
      {/* bingkai luar kusen */}
      <K p={[-JX + KF / 2, (JY0 + JY1) / 2, zc]} s={[KF, JY1 - JY0, d]} c={PUTIH[0]} r={0.45} />
      <K p={[JX - KF / 2, (JY0 + JY1) / 2, zc]} s={[KF, JY1 - JY0, d]} c={PUTIH[0]} r={0.45} />
      <K p={[0, JY1 - KF / 2, zc]} s={[JX * 2 - KF * 2, KF, d]} c={PUTIH[2]} r={0.45} />
      <K p={[0, JY0 + KF / 2, zc]} s={[JX * 2 - KF * 2, KF, d]} c={PUTIH[1]} r={0.45} />
      {/* tiang tengah & ambang tengah */}
      <K p={[0, (JY0 + KF + JY1 - KF) / 2, zc]} s={[KF, JY1 - JY0 - KF * 2, d]} c={PUTIH[0]} r={0.45} />
      <K p={[0, YT + KF / 2, zc]} s={[JX * 2 - KF * 2, KF, d]} c={PUTIH[2]} r={0.45} />
      {/* lis penahan (aanslag) sisi dalam lubang daun */}
      {[[-0.44, -0.03], [0.03, 0.44]].map(([a, b], i) => (
        <group key={'as' + i}>
          <K p={[(a + b) / 2, JY0 + KF + 0.006, -0.0125]} s={[b - a, 0.012, 0.025]} c={PUTIH[3]} r={0.5} />
          <K p={[(a + b) / 2, YT - 0.006, -0.0125]} s={[b - a, 0.012, 0.025]} c={PUTIH[3]} r={0.5} />
          <K p={[a + 0.006, (JY0 + KF + YT) / 2, -0.0125]} s={[0.012, YT - JY0 - KF, 0.025]} c={PUTIH[3]} r={0.5} />
          <K p={[b - 0.006, (JY0 + KF + YT) / 2, -0.0125]} s={[0.012, YT - JY0 - KF, 0.025]} c={PUTIH[3]} r={0.5} />
        </group>
      ))}
      {/* garis sambungan kusen */}
      {[[-JX + KF, JY0 + KF], [JX - KF, JY0 + KF], [-JX + KF, JY1 - KF], [JX - KF, JY1 - KF]].map(([x, y], i) => (
        <K key={'sb' + i} p={[x, y, KZ1 + 0.0008]} rot={[0, 0, Math.PI / 4 * (i % 2 ? 1 : -1)]} s={[0.002, 0.08, 0.001]} c={PUTIH[5]} r={0.6} tipis />
      ))}
      {/* pasak kayu & sekrup angkur di kusen */}
      {[1.1, 1.6, 1.95].map((y) => [-1, 1].map((s) => (
        <S key={y + '_' + s} p={[s * (JX - KF / 2), y, KZ1 + 0.001]} r={0.005} h={0.002} rot={[Math.PI / 2, 0, 0]} c={PUTIH[4]} rr={0.5} seg={10} tipis />
      )))}
      {/* bovenlicht: kaca mati atas */}
      <BingkaiKaca x0={-0.44} x1={-0.03} y0={YT + KF} y1={JY1 - KF} z={zc} cat={PUTIH[1]} />
      <BingkaiKaca x0={0.03} x1={0.44} y0={YT + KF} y1={JY1 - KF} z={zc} cat={PUTIH[1]} />
      {/* daun kiri tertutup (engsel di kiri) */}
      <group position={[-0.44, JY0 + KF, -0.06]}>
        <DaunJendela w={wD} h={hD} arah={1} n={1} />
      </group>
      {/* daun kanan terbuka keluar */}
      <group position={[0.44, JY0 + KF, -0.06]} rotation={[0, -ang, 0]}>
        <DaunJendela w={wD} h={hD} arah={-1} n={3} />
      </group>
      {/* hak angin (stay) */}
      <Batang a={pDaun} b={pPin} r={0.004} c={KUNINGAN[1]} m={0.85} rr={0.35} />
      <S p={pPin} r={0.006} h={0.012} c={KUNINGAN[3]} m={0.85} rr={0.35} seg={10} />
      <K p={[pPin[0], pPin[1] - 0.005, pPin[2]]} s={[0.04, 0.003, 0.02]} c={KUNINGAN[0]} r={0.4} m={0.8} tipis />
      <S p={pDaun} r={0.005} h={0.01} c={KUNINGAN[3]} m={0.85} rr={0.35} seg={10} />
      {/* kait penahan daun kiri pada tiang tengah */}
      <group position={[-0.035, 1.35, 0.0]}>
        <K s={[0.012, 0.04, 0.006]} c={KUNINGAN[1]} r={0.35} m={0.85} />
      </group>
    </group>
  );
};

/* ===================================================================== */
/* REL & GORDEN                                                           */
/* ===================================================================== */
const Rel = ({ cincinX }) => (
  <group>
    <S p={[0, YREL, ZT]} r={0.011} h={1.86} rot={[0, 0, Math.PI / 2]} c={BESI[0]} m={0.7} rr={0.35} seg={16} />
    {/* garis kilap rel */}
    <S p={[0, YREL + 0.008, ZT + 0.004]} r={0.0025} h={1.84} rot={[0, 0, Math.PI / 2]} c={BESI[2]} m={0.8} rr={0.25} seg={8} tipis />
    {/* ujung bola (finial) */}
    {[-1, 1].map((s) => (
      <group key={'fn' + s} position={[s * 0.95, YREL, ZT]} rotation={[0, 0, -s * Math.PI / 2]}>
        <S p={[0, 0.006, 0]} r={0.016} rb={0.012} h={0.012} c={BESI[1]} m={0.7} rr={0.35} seg={16} />
        <To p={[0, 0.013, 0]} R={0.014} t={0.003} rot={[Math.PI / 2, 0, 0]} c={BESI[2]} m={0.75} seg={20} />
        <B p={[0, 0.038, 0]} r={0.026} c={BESI[0]} m={0.7} rr={0.3} seg={20} />
        <S p={[0, 0.066, 0]} r={0.004} rb={0.01} h={0.012} c={BESI[2]} m={0.75} rr={0.3} seg={12} />
        <B p={[0, 0.075, 0]} r={0.006} c={BESI[2]} m={0.75} rr={0.3} seg={10} />
      </group>
    ))}
    {/* braket dinding */}
    {[-0.8, 0.8, 0].map((x, i) => (
      <group key={'br' + i} position={[x, YREL, 0]}>
        <S p={[0, 0, ZD + 0.004]} r={0.03} h={0.008} rot={[Math.PI / 2, 0, 0]} c={BESI[1]} m={0.7} rr={0.4} seg={24} />
        {[-1, 1].map((s) => <S key={s} p={[0, s * 0.018, ZD + 0.0085]} r={0.004} h={0.002} rot={[Math.PI / 2, 0, 0]} c={BESI[2]} m={0.8} rr={0.3} seg={8} tipis />)}
        <S p={[0, 0, (ZD + ZT) / 2]} r={0.008} h={ZT - ZD} rot={[Math.PI / 2, 0, 0]} c={BESI[0]} m={0.7} rr={0.35} seg={12} />
        <To p={[0, 0, ZT]} R={0.016} t={0.004} rot={[0, Math.PI / 2, 0]} c={BESI[1]} m={0.7} seg={20} />
      </group>
    ))}
    {/* cincin gorden + jepit */}
    {cincinX.map((x, i) => (
      <group key={'cn' + i} position={[x, YREL, ZT]}>
        <To R={0.02} t={0.0035} rot={[0, Math.PI / 2, 0]} c={BESI[i % 2 ? 2 : 1]} m={0.75} seg={20} />
        <S p={[0, -0.032, 0]} r={0.0022} h={0.022} c="#8a8478" m={0.8} rr={0.35} seg={6} tipis />
        <K p={[0, -0.046, 0]} s={[0.012, 0.012, 0.008]} c="#9a9488" r={0.4} m={0.8} tipis />
      </group>
    ))}
  </group>
);

const Y_ATAS = 2.31, Y_KELIM = 0.78, Y_IKAT = 1.25;
const LEVEL = [2.31, 2.15, 1.95, 1.72, 1.5, 1.33, 1.25, 1.15, 1.02, 0.9, 0.78];

/* hitung titik tiap lipit untuk satu panel gorden */
const titikPanel = ({ n, x0, x1, ikat, xc, frame, fase }) => {
  const lipit = [];
  for (let i = 0; i < n; i++) {
    const xt = x0 + (i / (n - 1)) * (x1 - x0);
    const s = (i % 2 ? 1 : -1);
    const pts = LEVEL.map((y) => {
      let x = xt, z = ZT + s * 0.026, amp = 1;
      if (ikat) {
        let f;
        if (y >= Y_IKAT) f = 1 - halus((Y_ATAS - y) / (Y_ATAS - Y_IKAT)) * 0.68;
        else f = 0.32 + halus((Y_IKAT - y) / (Y_IKAT - Y_KELIM)) * 0.48;
        x = xc + (xt - xc) * f;
        amp = 0.8 + f * 0.2;
        z = ZT + s * 0.026 * amp + (y < Y_IKAT ? (Y_IKAT - y) * 0.03 : 0);
        const w = y < Y_IKAT ? Math.pow((Y_IKAT - y) / (Y_IKAT - Y_KELIM), 2) * 0.6 : 0;
        z += Math.sin(frame / 21 + i * 0.5 + fase) * 0.014 * w;
        x += Math.sin(frame / 27 + i * 0.3 + fase) * 0.008 * w;
      } else {
        const t = (Y_ATAS - y) / (Y_ATAS - Y_KELIM);
        x = xt + (xt - (x0 + x1) / 2) * 0.06 * t;
        const w = t * t;
        z += Math.sin(frame / 19 + i * 0.45 + fase) * 0.02 * w + Math.sin(frame / 7.3 + i) * 0.003 * w;
        x += Math.sin(frame / 25 + i * 0.35 + fase) * 0.012 * w;
      }
      return [x, y, z];
    });
    lipit.push({ pts, s, xt });
  }
  return lipit;
};

const Lipit = ({ pts, c }) => {
  const kurva = useMemo(() => new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))), [pts]);
  return (
    <mesh>
      <tubeGeometry args={[kurva, 36, 0.031, 10, false]} />
      <M c={c} r={0.95} />
    </mesh>
  );
};

const Panel = ({ lipit, idx, ikat }) => {
  const kelim = lipit.map((l) => { const p = l.pts[l.pts.length - 1]; return [p[0], p[1] + 0.004, p[2] + 0.031 * (l.s > 0 ? 1 : 0.15)]; });
  const iLis = LEVEL.length - 2;
  const lis = lipit.map((l) => {
    const a = l.pts[iLis], b = l.pts[iLis + 1];
    const y = Y_KELIM + 0.07;
    const t = (a[1] - y) / (a[1] - b[1]);
    return [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t + 0.031 * (l.s > 0 ? 1 : 0.2) + 0.002];
  });
  const xA = lipit[0].pts[0][0], xB = lipit[lipit.length - 1].pts[0][0];
  return (
    <group>
      {lipit.map((l, i) => (
        <Lipit key={i} pts={l.pts} c={l.s > 0 ? pilih([NAVY[1], NAVY[3], NAVY[4]], idx * 40 + i) : pilih([NAVY[0], NAVY[2], NAVY[5]], idx * 40 + i)} />
      ))}
      {/* pita kepala (header tape) */}
      <K p={[(xA + xB) / 2, Y_ATAS - 0.005, ZT]} s={[Math.abs(xB - xA) + 0.05, 0.05, 0.066]} c={NAVY[3]} r={0.9} />
      <K p={[(xA + xB) / 2, Y_ATAS - 0.025, ZT + 0.0335]} s={[Math.abs(xB - xA) + 0.05, 0.003, 0.001]} c={nada(NAVY[3], 0.12)} r={0.9} tipis />
      {/* kelim bawah (lebih tebal) */}
      <Pipa titik={kelim} r={0.009} c={NAVY[5]} rr={0.95} seg={48} />
      {/* lis krem dekat kelim */}
      <Pipa titik={lis} r={0.0045} c="#d8c69a" rr={0.8} seg={60} rs={6} tipis />
      {ikat ? null : null}
    </group>
  );
};

const Gorden = ({ frame }) => {
  const kiri = useMemo(() => titikPanel({ n: 15, x0: -0.92, x1: -0.28, frame, fase: 0 }), [frame]);
  const kanan = useMemo(() => titikPanel({ n: 13, x0: 0.36, x1: 0.92, ikat: true, xc: 0.78, frame, fase: 1.3 }), [frame]);
  const cincinX = [...kiri.map((l) => l.xt), ...kanan.map((l) => l.xt)].filter((_, i) => i % 2 === 0)
    .concat([kiri[kiri.length - 1].xt, kanan[kanan.length - 1].xt]);
  const ayunRumbai = Math.sin(frame / 16) * 0.12 + Math.sin(frame / 6.5) * 0.03;
  return (
    <group>
      <Rel cincinX={cincinX} />
      <Panel lipit={kiri} idx={0} />
      <Panel lipit={kanan} idx={1} ikat />
      {/* tali pengikat (tieback) melingkari gorden kanan */}
      <To p={[0.78, Y_IKAT, ZT + 0.01]} R={0.135} t={0.013} rot={[-Math.PI / 2, 0, 0]} sc={[1, 0.55, 1]} c={NAVY[3]} rr={0.9} seg={40} />
      <To p={[0.78, Y_IKAT + 0.012, ZT + 0.01]} R={0.137} t={0.003} rot={[-Math.PI / 2, 0, 0]} sc={[1, 0.56, 1]} c="#d8c69a" rr={0.8} seg={40} tipis />
      {/* pengait kuningan di dinding (holdback) */}
      <group position={[0.96, Y_IKAT, ZD]}>
        <S p={[0, 0, 0.004]} r={0.022} h={0.008} rot={[Math.PI / 2, 0, 0]} c={KUNINGAN[1]} m={0.85} rr={0.35} seg={20} />
        <Batang a={[0, 0, 0.008]} b={[-0.04, 0, 0.11]} r={0.005} c={KUNINGAN[0]} />
        <B p={[-0.04, 0, 0.11]} r={0.011} c={KUNINGAN[2]} m={0.85} rr={0.3} seg={14} />
      </group>
      {/* rumbai (tassel) berayun */}
      <group position={[0.84, Y_IKAT - 0.01, ZT + 0.085]} rotation={[ayunRumbai, 0, ayunRumbai * 0.4]}>
        <Batang a={[0, 0, 0]} b={[0, -0.07, 0]} r={0.003} c="#d8c69a" rr={0.8} m={0} />
        <B p={[0, -0.08, 0]} r={0.014} sc={[1, 1.2, 1]} c="#c9b27a" rr={0.6} m={0.2} seg={14} />
        <To p={[0, -0.093, 0]} R={0.012} t={0.003} rot={[Math.PI / 2, 0, 0]} c={NAVY[3]} seg={16} />
        <S p={[0, -0.135, 0]} r={0.012} rb={0.022} h={0.08} c={NAVY[1]} rr={0.95} seg={18} />
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return <S key={i} p={[Math.cos(a) * 0.02, -0.18, Math.sin(a) * 0.02]} r={0.0025} h={0.02 + acak(i + 700) * 0.01} c={i % 2 ? NAVY[3] : '#d8c69a'} rr={0.95} seg={5} tipis />;
        })}
      </group>
    </group>
  );
};

/* ===================================================================== */
/* BENDA DI AMBANG                                                        */
/* ===================================================================== */
const BendaAmbang = ({ frame }) => {
  const y0 = JY0 + 0.03;
  const api = 1 + Math.sin(frame * 0.9) * 0.08 + Math.sin(frame * 2.3) * 0.05;
  const goyangApi = Math.sin(frame * 0.7) * 0.08;
  return (
    <group>
      {/* pot terakota + sukulen */}
      <group position={[-0.17, y0, 0.1]}>
        <S p={[0, 0.003, 0]} r={0.055} h={0.006} c="#9a5638" rr={0.9} seg={24} />
        <S p={[0, 0.05, 0]} r={0.05} rb={0.038} h={0.08} c="#b8673f" rr={0.9} seg={24} />
        <S p={[0, 0.095, 0]} r={0.056} h={0.018} c="#c47a4f" rr={0.9} seg={24} />
        <S p={[0, 0.104, 0]} r={0.048} h={0.004} c="#4a3626" rr={1} seg={20} />
        {/* noda kapur di pot */}
        <B p={[0.035, 0.06, 0.03]} r={0.012} sc={[1, 0.6, 0.2]} c="#d9c8b0" rr={1} tipis />
        {/* kerikil */}
        {Array.from({ length: 7 }, (_, i) => {
          const a = acak(i + 1000) * Math.PI * 2, r = 0.015 + acak(i + 1010) * 0.025;
          return <B key={'kr' + i} p={[Math.cos(a) * r, 0.107, Math.sin(a) * r]} r={0.005} sc={[1, 0.6, 1]} c={['#cfc7b8', '#a49d90', '#e2dccf'][i % 3]} rr={0.9} seg={8} tipis />;
        })}
        {/* roset daun sukulen */}
        {Array.from({ length: 14 }, (_, i) => {
          const lapis = i < 7 ? 0 : 1;
          const a = (i / 7) * Math.PI * 2 + lapis * 0.45;
          const tilt = lapis ? 0.55 : 1.05;
          return (
            <group key={'dn' + i} position={[0, 0.11 + lapis * 0.012, 0]} rotation={[0, -a, 0]}>
              <group rotation={[0, 0, -tilt]}>
                <mesh position={[0, 0.026 - lapis * 0.006, 0]} scale={[0.55, 1, 0.28]}>
                  <capsuleGeometry args={[0.011, 0.03 - lapis * 0.008, 4, 10]} />
                  <M c={pilih(['#6e9c6a', '#7fae78', '#5f8a5c', '#8bb787'], i + 1100)} r={0.6} />
                </mesh>
              </group>
            </group>
          );
        })}
        <B p={[0, 0.135, 0]} r={0.012} sc={[1, 0.8, 1]} c="#9cc493" rr={0.6} seg={12} />
      </group>
      {/* tumpukan buku */}
      <group position={[0.3, y0, 0.085]} rotation={[0, 0.12, 0]}>
        {[['#7a2e2e', 0.2, 0.03, 0.14, 0], ['#2f5a6b', 0.18, 0.025, 0.13, 0.06], ['#c9a24a', 0.16, 0.02, 0.12, -0.08]].map(([c, w, h, d, r], i, arr) => {
          const y = arr.slice(0, i).reduce((s, b) => s + b[2], 0) + h / 2;
          return (
            <group key={'bk' + i} position={[0, y, 0]} rotation={[0, r, 0]}>
              <K s={[w, h, d]} c={c} r={0.7} />
              <K p={[0.004, 0, 0.003]} s={[w - 0.006, h * 0.8, d - 0.002]} c="#efe8d6" r={0.9} />
              <K p={[0, 0, d / 2 + 0.0005]} s={[w * 0.6, h * 0.25, 0.001]} c={nada(c, 0.25)} r={0.6} tipis />
            </group>
          );
        })}
      </group>
      {/* lilin dalam tatakan kuningan */}
      <group position={[0.1, y0, 0.11]}>
        <S p={[0, 0.004, 0]} r={0.035} h={0.008} c={KUNINGAN[1]} m={0.85} rr={0.3} seg={24} />
        <To p={[0, 0.008, 0]} R={0.034} t={0.003} rot={[Math.PI / 2, 0, 0]} c={KUNINGAN[2]} m={0.85} seg={24} />
        <S p={[0, 0.014, 0]} r={0.018} h={0.012} c={KUNINGAN[0]} m={0.85} rr={0.3} seg={18} />
        <S p={[0, 0.05, 0]} r={0.014} h={0.065} c="#f1e9d6" rr={0.7} seg={18} />
        {/* lelehan lilin */}
        <B p={[0.012, 0.07, 0.004]} r={0.004} sc={[0.8, 2.4, 0.8]} c="#e8dfc8" rr={0.6} seg={8} tipis />
        <B p={[-0.008, 0.074, 0.01]} r={0.0035} sc={[0.8, 2, 0.8]} c="#e8dfc8" rr={0.6} seg={8} tipis />
        <S p={[0, 0.087, 0]} r={0.0015} h={0.012} c="#2a2420" rr={0.9} seg={6} tipis />
        <group position={[0, 0.094, 0]} rotation={[0, 0, goyangApi]} scale={[1, api, 1]}>
          <B p={[0, 0.012, 0]} r={0.008} sc={[1, 2.2, 1]} c="#ffd27a" e="#ffb547" ei={1.6} rr={0.4} seg={12} />
          <B p={[0, 0.009, 0]} r={0.004} sc={[1, 1.8, 1]} c="#fff6d8" e="#fff0c0" ei={1.8} rr={0.4} seg={10} tipis />
        </group>
        <mesh position={[0, 0.108, 0]} userData={{ tetapMaterial: true, garisTipis: 0 }}>
          <sphereGeometry args={[0.035 * api, 16, 12]} />
          <meshBasicMaterial color="#ffb547" transparent opacity={0.15} depthWrite={false} />
        </mesh>
        <pointLight position={[0, 0.12, 0.03]} color="#ffb547" intensity={0.35 * api} distance={1.2} decay={2} />
      </group>
    </group>
  );
};

/* ===================================================================== */
/* LANGIT MALAM DI LUAR                                                   */
/* ===================================================================== */
const geoSabit = () => {
  const R = 0.1, cx = -0.045, cy = 0, r2 = 0.09;
  const luar = [], dalam = [];
  for (let i = 0; i < 240; i++) {
    const t = -Math.PI + (i / 240) * Math.PI * 2;
    const x = R * Math.cos(t), y = R * Math.sin(t);
    if (Math.hypot(x - cx, y - cy) > r2) luar.push([t, x, y]);
    const u = -Math.PI + (i / 240) * Math.PI * 2;
    const x2 = cx + r2 * Math.cos(u), y2 = cy + r2 * Math.sin(u);
    if (Math.hypot(x2, y2) < R) dalam.push([u, x2, y2]);
  }
  luar.sort((a, b) => a[0] - b[0]);
  dalam.sort((a, b) => b[0] - a[0]);
  const s = new THREE.Shape();
  s.moveTo(luar[0][1], luar[0][2]);
  luar.forEach(([, x, y]) => s.lineTo(x, y));
  dalam.forEach(([, x, y]) => s.lineTo(x, y));
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 4 });
};

const Bulan = ({ frame }) => {
  const geo = useMemo(() => geoSabit(), []);
  const th = Math.PI - Math.asin(0.22 / 0.8);
  const denyut = 1 + Math.sin(frame / 30) * 0.04;
  return (
    <group position={dPos(th, 0.8, 1.52)} rotation={dHadap(th)}>
      {/* halo */}
      <mesh position={[0.02, 0, -0.012]} userData={{ tetapMaterial: true, garisTipis: 0 }} scale={denyut}>
        <circleGeometry args={[0.24, 40]} />
        <meshBasicMaterial color="#3d4686" transparent opacity={0.45} depthWrite={false} />
      </mesh>
      <mesh position={[0.03, 0, -0.008]} userData={{ tetapMaterial: true, garisTipis: 0 }}>
        <circleGeometry args={[0.145, 40]} />
        <meshBasicMaterial color="#8590cf" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      {/* sabit */}
      <group rotation={[0, 0, 0.45]}>
        <mesh geometry={geo}>
          <meshStandardMaterial color="#fff3c4" emissive="#ffe9a3" emissiveIntensity={1.2} roughness={0.8} />
        </mesh>
        {/* kawah & maria samar */}
        {[[0.075, 0.0, 0.011], [0.062, -0.05, 0.008], [0.066, 0.045, 0.009], [0.085, -0.025, 0.006], [0.08, 0.025, 0.005]].map(([x, y, r], i) => (
          <S key={'kw' + i} p={[x, y, 0.0115]} r={r} h={0.002} rot={[Math.PI / 2, 0, 0]} c="#e9d9a0" e="#d9c47e" ei={0.9} rr={0.9} seg={14} tipis />
        ))}
        {/* sisi gelap bulan (earthshine) samar */}
        <mesh position={[0, 0, -0.002]} userData={{ tetapMaterial: true, garisTipis: 0 }}>
          <circleGeometry args={[0.1, 40]} />
          <meshBasicMaterial color="#2a3060" transparent opacity={0.55} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
};

const Bintang = ({ frame }) => {
  const thBulan = Math.PI - Math.asin(0.22 / 0.8);
  const data = useMemo(() => {
    const arr = [];
    for (let i = 0; arr.length < 85 && i < 400; i++) {
      const th = Math.PI / 2 + 0.12 + acak(i + 1300) * (Math.PI - 0.24);
      const y = 1.12 + Math.pow(acak(i + 1310), 0.8) * 1.33;
      const pos = dPos(th, 0.83, y);
      const pb = dPos(thBulan, 0.83, 1.52);
      if (Math.hypot(pos[0] - pb[0], pos[1] - pb[1], pos[2] - pb[2]) < 0.2) continue;
      arr.push({ th, y, r: 0.0035 + Math.pow(acak(i + 1320), 3) * 0.008, c: pilih(['#ffffff', '#fff6d6', '#dbe6ff', '#fffbe9'], i + 1330), f: acak(i + 1340) * 6.28, kec: 4 + acak(i + 1350) * 9 });
    }
    return arr;
  }, []);
  return (
    <group>
      {data.map((b, i) => {
        const k = 0.6 + 0.4 * Math.sin(frame / b.kec + b.f);
        return (
          <group key={'bn' + i} position={dPos(b.th, 0.83, b.y)} rotation={dHadap(b.th)}>
            <mesh scale={0.75 + 0.35 * k}>
              <sphereGeometry args={[b.r, 8, 6]} />
              <meshStandardMaterial color={b.c} emissive={b.c} emissiveIntensity={0.6 + k} roughness={1} />
            </mesh>
            {b.r > 0.0075 ? (
              <group scale={0.6 + 0.6 * k}>
                <K s={[b.r * 5, b.r * 0.35, 0.001]} c={b.c} e={b.c} ei={1.2} tipis />
                <K s={[b.r * 0.35, b.r * 5, 0.001]} c={b.c} e={b.c} ei={1.2} tipis />
              </group>
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

const Siluet = ({ frame }) => {
  const rumah = useMemo(() => {
    const arr = []; let th = Math.PI / 2 + 0.08; let i = 0;
    while (th < Math.PI * 1.5 - 0.1) {
      const w = 0.13 + acak(i + 1500) * 0.14;
      const h = 0.18 + acak(i + 1510) * 0.28;
      arr.push({ th: th + (w / 0.76) / 2, w, h, c: pilih(SILUET, i + 1520), atap: acak(i + 1530) > 0.3, i });
      th += w / 0.76 + 0.01 + acak(i + 1540) * 0.05; i++;
    }
    return arr;
  }, []);
  const kedipTV = 0.6 + 0.4 * Math.abs(Math.sin(frame / 3.1) * Math.sin(frame / 7.7));
  return (
    <group>
      {rumah.map((r) => (
        <group key={'rm' + r.i} position={dPos(r.th, 0.74, YK0)} rotation={dHadap(r.th)}>
          <K p={[0, r.h / 2, 0]} s={[r.w, r.h, 0.07]} c={r.c} r={1} />
          {r.atap ? (
            <mesh position={[0, r.h + r.w * 0.22, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]} scale={[1, 1, 0.6]}>
              <cylinderGeometry args={[r.w * 0.36, r.w * 0.36, 0.08, 3]} /><M c={nada(r.c, -0.02)} r={1} />
            </mesh>
          ) : (
            <K p={[0, r.h + 0.008, 0]} s={[r.w + 0.02, 0.016, 0.08]} c={nada(r.c, 0.02)} r={1} />
          )}
          {/* jendela menyala */}
          {Array.from({ length: 4 }, (_, j) => {
            if (acak(r.i * 10 + j + 1600) < 0.45) return null;
            const wx = (j % 2 ? 0.25 : -0.25) * r.w, wy = r.h * (j < 2 ? 0.35 : 0.72);
            const tv = (r.i + j) % 7 === 0;
            const c = tv ? '#8fb8ff' : pilih(['#ffd27a', '#ffbf5e', '#ffe3a1'], r.i * 3 + j);
            return <K key={j} p={[wx, wy, 0.036]} s={[0.022, 0.026, 0.002]} c={c} e={c} ei={tv ? kedipTV * 1.4 : 1.1} tipis />;
          })}
          {/* cerobong / antena */}
          {r.i % 3 === 1 ? <Batang a={[r.w * 0.2, r.h + 0.02, 0]} b={[r.w * 0.2, r.h + 0.12, 0]} r={0.002} c="#0b0d1c" m={0.3} rr={0.9} tipis /> : null}
          {r.i % 3 === 1 ? <K p={[r.w * 0.2, r.h + 0.1, 0]} s={[0.06, 0.003, 0.003]} c="#0b0d1c" r={0.9} tipis /> : null}
        </group>
      ))}
      {/* pohon siluet */}
      {[[Math.PI / 2 + 0.35, 0.66, 0.62], [Math.PI * 1.5 - 0.4, 0.7, 0.5], [Math.PI - 0.6, 0.68, 0.4]].map(([th, r, h], i) => (
        <group key={'ph' + i} position={dPos(th, r, YK0)}>
          <S p={[0, h / 2, 0]} r={0.012} rb={0.018} h={h} c="#0b0e1a" rr={1} seg={8} />
          {Array.from({ length: 6 }, (_, j) => (
            <B key={j} p={[(acak(i * 9 + j + 1700) - 0.5) * 0.16, h + (acak(i * 9 + j + 1710) - 0.3) * 0.12, (acak(i * 9 + j + 1720) - 0.5) * 0.1]}
              r={0.05 + acak(i * 9 + j + 1730) * 0.04} c={pilih(['#0c1322', '#0f1828', '#0a101d'], i * 9 + j)} rr={1} seg={10} />
          ))}
        </group>
      ))}
      {/* tiang listrik & kabel */}
      {(() => {
        const thA = Math.PI / 2 + 0.55, thB = Math.PI * 1.5 - 0.55;
        const pA = dPos(thA, 0.7, 0), pB = dPos(thB, 0.7, 0);
        const yT = 1.42;
        return (
          <group>
            {[pA, pB].map((p, i) => (
              <group key={'tl' + i} position={[p[0], 0, p[2]]}>
                <S p={[0, (YK0 + yT) / 2, 0]} r={0.007} rb={0.011} h={yT - YK0} c="#0a0c18" rr={1} seg={8} />
                <K p={[0, yT - 0.03, 0]} s={[0.12, 0.01, 0.01]} c="#0a0c18" r={1} />
                {[-0.05, 0, 0.05].map((x) => <S key={x} p={[x, yT - 0.02, 0]} r={0.004} h={0.012} c="#1a1d30" rr={1} seg={6} tipis />)}
              </group>
            ))}
            {[-0.05, 0, 0.05].map((dx, k) => {
              const pts = [];
              for (let j = 0; j <= 8; j++) {
                const t = j / 8;
                const th = thA + (thB - thA) * t;
                const p = dPos(th, 0.7, yT - 0.015 - Math.sin(t * Math.PI) * (0.07 + k * 0.012));
                pts.push([p[0] + dx * Math.cos(th), p[1], p[2] - dx * Math.sin(th)]);
              }
              return <Pipa key={'kb' + k} titik={pts} r={0.0018} c="#070914" rr={1} seg={40} rs={4} tipis />;
            })}
            {/* burung kecil hinggap di kabel */}
            {(() => { const p = dPos(Math.PI - 0.25, 0.7, yT - 0.015 - Math.sin(0.6 * Math.PI) * 0.07); return (
              <group position={[p[0], p[1] + 0.012, p[2]]}>
                <B r={0.01} sc={[1.4, 1, 1]} c="#06070f" rr={1} seg={8} />
                <B p={[0.012, 0.008, 0]} r={0.006} c="#06070f" rr={1} seg={8} />
              </group>
            ); })()}
          </group>
        );
      })()}
    </group>
  );
};

const KotakLangit = ({ frame }) => {
  const pita = [[YK0, 0.95, '#353d72'], [0.95, 1.2, '#2c3363'], [1.2, 1.5, '#252b55'], [1.5, 1.85, '#20254a'], [1.85, YK1, LANGIT]];
  const awanGeser = ((frame / 600) % 1) * 0.5;
  const t = (frame % 240) / 240;
  const thP = Math.PI * 1.5 - 0.25 - t * (Math.PI - 0.5);
  const kedip = (frame % 20) < 3;
  return (
    <group>
      {/* dinding langit bergradasi (sisi dalam) */}
      {pita.map(([y0, y1, c], i) => (
        <mesh key={'pt' + i} position={[0, (y0 + y1) / 2, ZL]}>
          <cylinderGeometry args={[RK, RK, y1 - y0, 48, 1, true, Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.7} roughness={1} side={THREE.BackSide} />
        </mesh>
      ))}
      {/* tutup atas (hanya terlihat dari bawah/dalam) */}
      <mesh position={[0, YK1, ZL]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[RK, 48, Math.PI, Math.PI]} />
        <meshStandardMaterial color={LANGIT} emissive={LANGIT} emissiveIntensity={0.6} roughness={1} />
      </mesh>
      {/* bedeng taman di luar jendela: dinding batu setengah lingkar + tanah gelap */}
      <mesh position={[0, YK0 / 2, ZL]}>
        <cylinderGeometry args={[RK, RK, YK0, 48, 1, true, Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color="#6f6a60" roughness={1} />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={'nt' + i} position={[0, 0.1 + i * 0.1, ZL]}>
          <cylinderGeometry args={[RK + 0.003, RK + 0.003, 0.008, 48, 1, true, Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color="#56524a" roughness={1} />
        </mesh>
      ))}
      {Array.from({ length: 40 }, (_, i) => {
        const baris = i % 5, th = Math.PI / 2 + 0.04 + ((Math.floor(i / 5) + (baris % 2) * 0.5) / 8) * (Math.PI - 0.08);
        return <K key={'nv' + i} p={dPos(th, RK + 0.003, 0.05 + baris * 0.1)} rot={dHadap(th)} s={[0.008, 0.09, 0.006]} c="#56524a" r={1} tipis />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const th = Math.PI / 2 + 0.1 + acak(i + 2100) * (Math.PI - 0.2);
        return <B key={'lb' + i} p={dPos(th, RK + 0.004, 0.03 + acak(i + 2110) * 0.25)} rot={dHadap(th)} r={0.03 + acak(i + 2120) * 0.03} sc={[1.5, 0.6, 0.15]} c={i % 2 ? '#4f5e3a' : '#5d6b44'} rr={1} tipis />;
      })}
      <mesh position={[0, YK0, ZL]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[RK, 48, 0, Math.PI]} />
        <meshStandardMaterial color="#1a2230" roughness={1} />
      </mesh>
      {/* bibir batu bedeng */}
      <mesh position={[0, YK0 + 0.01, ZL]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[RK - 0.02, 0.025, 6, 48, Math.PI]} />
        <meshStandardMaterial color="#7a756a" roughness={1} />
      </mesh>
      {/* rumput / semak di tanah */}
      {Array.from({ length: 22 }, (_, i) => {
        const th = Math.PI / 2 + 0.15 + acak(i + 1800) * (Math.PI - 0.3);
        const r = 0.2 + acak(i + 1810) * 0.5;
        return <mesh key={'rp' + i} position={dPos(th, r, YK0 + 0.02)}><coneGeometry args={[0.012, 0.045 + acak(i + 1820) * 0.03, 5]} /><M c={pilih(['#16241c', '#1b2b20', '#122019'], i)} r={1} /></mesh>;
      })}
      {/* pagar rendah tetangga */}
      {Array.from({ length: 14 }, (_, i) => {
        const th = Math.PI / 2 + 0.25 + (i / 13) * (Math.PI - 0.5);
        return <K key={'pg' + i} p={dPos(th, 0.6, YK0 + 0.06)} rot={dHadap(th)} s={[0.012, 0.12, 0.012]} c="#141626" r={1} tipis />;
      })}
      {Array.from({ length: 13 }, (_, i) => {
        const th = Math.PI / 2 + 0.25 + ((i + 0.5) / 13) * (Math.PI - 0.5);
        return <K key={'pr' + i} p={dPos(th, 0.6, YK0 + 0.1)} rot={dHadap(th)} s={[0.6 * (Math.PI - 0.5) / 13, 0.01, 0.008]} c="#141626" r={1} tipis />;
      })}
      <Siluet frame={frame} />
      <Bintang frame={frame} />
      <Bulan frame={frame} />
      {/* awan tipis melintas */}
      {[0, 1, 2].map((i) => {
        const th = Math.PI / 2 + 0.3 + ((i * 0.33 + awanGeser) % 1) * (Math.PI - 0.6);
        return (
          <group key={'aw' + i} position={dPos(th, 0.78, 1.7 + i * 0.22)} rotation={dHadap(th)}>
            {[0, 1, 2, 3].map((j) => (
              <mesh key={j} position={[(j - 1.5) * 0.06, Math.sin(j * 2.1) * 0.01, 0]} scale={[1.8, 0.5, 0.15]} userData={{ tetapMaterial: true, garisTipis: 0 }}>
                <sphereGeometry args={[0.04 + acak(i * 5 + j + 1900) * 0.02, 12, 8]} />
                <meshBasicMaterial color="#4a5390" transparent opacity={0.28} depthWrite={false} />
              </mesh>
            ))}
          </group>
        );
      })}
      {/* lampu pesawat melintas berkedip */}
      <group position={dPos(thP, 0.8, 2.2 + Math.sin(t * Math.PI) * 0.06)}>
        <B r={0.005} c={kedip ? '#ff5a4a' : '#552020'} e={kedip ? '#ff3a2a' : undefined} ei={2} seg={8} tipis />
        <B p={[0.012, 0, 0]} r={0.003} c="#ffffff" e="#ffffff" ei={0.8} seg={6} tipis />
      </group>
      {/* cahaya bulan */}
      <pointLight position={[0.2, 1.6, -0.6]} color="#a9b8ff" intensity={0.9} distance={3.5} decay={1.6} />
    </group>
  );
};

/* sorot cahaya bulan di lantai kamar */
const SorotBulan = ({ frame }) => {
  const k = 0.1 + Math.sin(frame / 30) * 0.01;
  return (
    <group>
      <mesh position={[0.08, 0.003, 0.95]} rotation={[-Math.PI / 2, 0, 0.12]} userData={{ tetapMaterial: true, garisTipis: 0 }}>
        <planeGeometry args={[0.75, 0.9]} />
        <meshBasicMaterial color="#9fb0ff" transparent opacity={k} depthWrite={false} />
      </mesh>
      {/* bayangan tiang tengah & ambang tengah di sorot */}
      <mesh position={[0.08, 0.004, 0.95]} rotation={[-Math.PI / 2, 0, 0.12]} userData={{ tetapMaterial: true, garisTipis: 0 }}>
        <planeGeometry args={[0.045, 0.9]} />
        <meshBasicMaterial color="#1a1f3a" transparent opacity={0.1} depthWrite={false} />
      </mesh>
      <mesh position={[0.08, 0.004, 1.3]} rotation={[-Math.PI / 2, 0, 0.12]} userData={{ tetapMaterial: true, garisTipis: 0 }}>
        <planeGeometry args={[0.75, 0.04]} />
        <meshBasicMaterial color="#1a1f3a" transparent opacity={0.1} depthWrite={false} />
      </mesh>
    </group>
  );
};

/* ===================================================================== */
export default function JendelaBulan(props) {
  const frame = props.frame || 0;
  return (
    <group>
      <DindingDalam />
      <DindingLuar />
      <ListDalam />
      <Kusen frame={frame} />
      {/* kotak langit dipipihkan ke arah -Z supaya tidak terlalu menonjol di belakang dinding */}
      <group position={[0, 0, ZL]} scale={[1, 1, 0.62]}>
        <group position={[0, 0, -ZL]}>
          <KotakLangit frame={frame} />
        </group>
      </group>
      <Gorden frame={frame} />
      <BendaAmbang frame={frame} />
      {props.malam ? <SorotBulan frame={frame} /> : null}
    </group>
  );
}
