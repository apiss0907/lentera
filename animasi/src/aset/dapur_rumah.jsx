import React from 'react';
import * as THREE from 'three';

export const meta = {
  nama: 'dapur_rumah',
  jenis: 'latar',
  keterangan: 'dapur rumah Indonesia di pagi hari: meja dapur keramik dengan kompor gas 2 tungku, panci beruap & tabung elpiji hijau, bak cuci piring berkeran menetes, rak piring, kabinet gantung, jendela kusen kayu bertirai & berteralis dengan cahaya pagi, kulkas 2 pintu di sudut, tempat sampah pedal, kalender dinding, halaman belakang berjemuran',
  ukuran: 30,
  nuansaTokoh: '#fff0d6',
};

/* ================= bantuan ================= */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const pilih = (arr, i) => arr[Math.floor(acak(i) * arr.length) % arr.length];
const PI = Math.PI;

const M = ({ c, r = 0.7, m = 0, e, ei = 1, op, side }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null || op > 0.6} side={side} />
);
const B = ({ p, s, rot, sc, ...mt }) => (<mesh position={p} rotation={rot} scale={sc}><boxGeometry args={s} /><M {...mt} /></mesh>);
const Cy = ({ p, a, rot, sc, ...mt }) => (<mesh position={p} rotation={rot} scale={sc}><cylinderGeometry args={a} /><M {...mt} /></mesh>);
const Bo = ({ p, a, rot, sc, ...mt }) => (<mesh position={p} rotation={rot} scale={sc}><sphereGeometry args={a} /><M {...mt} /></mesh>);
const To = ({ p, a, rot, sc, ...mt }) => (<mesh position={p} rotation={rot} scale={sc}><torusGeometry args={a} /><M {...mt} /></mesh>);
const Ko = ({ p, a, rot, sc, ...mt }) => (<mesh position={p} rotation={rot} scale={sc}><coneGeometry args={a} /><M {...mt} /></mesh>);
const Pipa = ({ titik, r = 0.01, seg = 40, ...mt }) => {
  const kurva = new THREE.CatmullRomCurve3(titik.map((t) => new THREE.Vector3(t[0], t[1], t[2])));
  return <mesh><tubeGeometry args={[kurva, seg, r, 8, false]} /><M {...mt} /></mesh>;
};
const Bubut = ({ p, prof, seg = 32, rot, sc, ...mt }) => (
  <mesh position={p} rotation={rot} scale={sc}>
    <latheGeometry args={[prof.map(([x, y]) => new THREE.Vector2(x, y)), seg]} /><M {...mt} side={THREE.DoubleSide} />
  </mesh>
);

/* ================= palet ================= */
const LANTAI = ['#d8d2c4', '#d1cabb', '#ded8cb', '#cbc3b3', '#e2ddd2', '#d4cdbf'];
const UBIN = ['#eef3f1', '#e7eeec', '#f3f5f2', '#e0e9e7', '#eaf0f0'];
const UBIN_MOTIF = ['#5f8fb8', '#6e9cc3', '#527fa8'];
const KAYU = ['#8b5a2b', '#7a4e25', '#9a6634', '#6e4521', '#a87442', '#83552a'];
const KAYU_MUDA = ['#c79a63', '#bb8d57', '#d2a670', '#b68650'];
const CAT = ['#efe2c4', '#eadcbc', '#f2e6cb', '#e6d7b6'];
const BAJA = { c: '#c4ccd2', r: 0.28, m: 0.6 };
const DAUN = ['#4f8a3a', '#5b9a42', '#467c33', '#6aa84d', '#3f7030'];
const GENTENG = ['#b4522f', '#a84a2a', '#c05c35', '#9c4326', '#b85a38'];

/* ================= lantai ================= */
const Lantai = () => {
  const ubin = [];
  let n = 0;
  for (let ix = 0; ix < 20; ix++) {
    for (let iz = 0; iz < 16; iz++) {
      const x = -4 + 0.2 + ix * 0.4, z = -3.25 + 0.2 + iz * 0.4;
      ubin.push(<B key={n} p={[x, 0.014, z]} s={[0.392, 0.022, 0.392]} c={pilih(LANTAI, n)} r={0.28 + acak(n + 9) * 0.2} />);
      n++;
    }
  }
  // retakan & noda di beberapa ubin
  const retak = [3, 41, 77, 130, 188, 251, 290].map((k, i) => {
    const ix = Math.floor(k / 16), iz = k % 16;
    return <B key={'r' + i} p={[-3.8 + ix * 0.4, 0.026, -3.05 + iz * 0.4]} rot={[0, acak(i) * 3, 0]} s={[0.3, 0.002, 0.006]} c="#9b9384" />;
  });
  return (
    <group>
      {/* lantai luas di luar ruangan (40 x 30) */}
      <B p={[0, -0.03, -10]} s={[40, 0.05, 30]} c="#a9a293" r={0.95} />
      {/* nat ubin */}
      <B p={[0, 0.003, -0.05]} s={[8.1, 0.006, 6.42]} c="#8d887d" r={0.95} />
      {ubin}
      {retak}
      {/* noda minyak di depan kompor */}
      <Cy p={[-2.7, 0.026, -2.3]} a={[0.18, 0.18, 0.002, 20]} c="#bdb29a" r={0.3} op={0.7} />
      <Cy p={[-2.45, 0.026, -2.15]} a={[0.07, 0.07, 0.002, 16]} c="#b8ad94" r={0.3} op={0.7} />
      {/* keset kain depan bak cuci */}
      <group position={[-0.2, 0.03, -2.25]}>
        <B s={[0.7, 0.012, 0.42]} c="#7c5aa6" r={1} />
        {Array.from({ length: 7 }).map((_, k) => <B key={k} p={[-0.3 + k * 0.1, 0.007, 0]} s={[0.045, 0.004, 0.4]} c={k % 2 ? '#e7b84a' : '#d9534f'} r={1} />)}
        {Array.from({ length: 12 }).map((_, k) => <B key={'f' + k} p={[-0.33 + k * 0.06, 0, 0.225]} s={[0.012, 0.006, 0.04]} c="#efe7d4" r={1} />)}
      </group>
    </group>
  );
};

/* ================= dinding, plafon ================= */
const Noda = ({ p, s, rot, c = '#dccaa3', op = 0.55 }) => <B p={p} s={s} rot={rot} c={c} r={1} op={op} />;

const Dinding = ({ malam }) => {
  const ZW = -3.33;
  return (
    <group>
      {/* dinding belakang (berlubang jendela) */}
      <B p={[-2.55, 1.5, ZW]} s={[3.1, 3, 0.16]} c={CAT[0]} r={0.92} />
      <B p={[2.35, 1.5, ZW]} s={[3.5, 3, 0.16]} c={CAT[2]} r={0.92} />
      <B p={[-0.2, 0.575, ZW]} s={[1.6, 1.15, 0.16]} c={CAT[1]} r={0.92} />
      <B p={[-0.2, 2.625, ZW]} s={[1.6, 0.75, 0.16]} c={CAT[3]} r={0.92} />
      {/* dinding kiri (lubang pintu ke ruang dalam z 0.3..1.3) */}
      <B p={[-4.05, 1.5, -1.555]} s={[0.16, 3, 3.71]} c={CAT[1]} r={0.92} />
      <B p={[-4.05, 1.5, 2.225]} s={[0.16, 3, 1.85]} c={CAT[0]} r={0.92} />
      <B p={[-4.05, 2.55, 0.8]} s={[0.16, 0.9, 1.0]} c={CAT[2]} r={0.92} />
      {/* ruang dalam yang gelap di balik pintu kiri */}
      <B p={[-4.2, 1.05, 0.8]} s={[0.04, 2.1, 1.0]} c="#4a3e33" r={1} />
      <B p={[-4.19, 1.6, 0.6]} s={[0.02, 0.5, 0.35]} c="#6a5a48" r={1} />
      {/* dinding kanan (lubang pintu belakang z -1.6..-0.7) */}
      <B p={[4.05, 1.5, -2.505]} s={[0.16, 3, 1.81]} c={CAT[3]} r={0.92} />
      <B p={[4.05, 1.5, 1.225]} s={[0.16, 3, 3.85]} c={CAT[1]} r={0.92} />
      <B p={[4.05, 2.55, -1.15]} s={[0.16, 0.9, 0.9]} c={CAT[0]} r={0.92} />

      {/* plint keramik (lis bawah) */}
      <B p={[2.935, 0.05, -3.243]} s={[2.07, 0.1, 0.016]} c="#b9ab90" r={0.4} />
      <B p={[-3.963, 0.05, -1.555]} s={[0.016, 0.1, 3.71]} c="#b9ab90" r={0.4} />
      <B p={[-3.963, 0.05, 2.225]} s={[0.016, 0.1, 1.85]} c="#b9ab90" r={0.4} />
      <B p={[3.963, 0.05, -2.505]} s={[0.016, 0.1, 1.81]} c="#b9ab90" r={0.4} />
      <B p={[3.963, 0.05, 1.225]} s={[0.016, 0.1, 3.85]} c="#b9ab90" r={0.4} />

      {/* lis profil atas dinding */}
      <B p={[0, 2.93, -3.235]} s={[7.94, 0.08, 0.04]} c="#f7f1e3" r={0.6} />
      <B p={[-3.955, 2.93, -0.13]} s={[0.04, 0.08, 6.5]} c="#f7f1e3" r={0.6} />
      <B p={[3.955, 2.93, -0.13]} s={[0.04, 0.08, 6.5]} c="#f7f1e3" r={0.6} />
      {/* bidang cat bawah (lambris) dinding samping, tingginya 0,9 m */}
      <B p={[-3.966, 0.55, -1.0]} s={[0.012, 0.9, 2.6]} c="#d9c9a6" r={0.9} />
      <B p={[-3.963, 1.0, -1.0]} s={[0.02, 0.03, 2.6]} c={KAYU[2]} r={0.7} />
      <B p={[3.966, 0.55, 1.25]} s={[0.012, 0.9, 3.7]} c="#d9c9a6" r={0.9} />
      <B p={[3.963, 1.0, 1.25]} s={[0.02, 0.03, 3.7]} c={KAYU[2]} r={0.7} />

      {/* noda, rembesan & retakan agar dinding tidak polos */}
      <Noda p={[-3.96, 2.55, -2.4]} s={[0.01, 0.35, 0.6]} c="#d8c49b" />
      <Noda p={[-3.96, 0.25, 1.9]} s={[0.01, 0.3, 0.5]} c="#c9b791" op={0.5} />
      <Noda p={[3.96, 2.6, 2.0]} s={[0.01, 0.4, 0.7]} c="#d8c49b" />
      <Noda p={[3.2, 2.75, -3.245]} s={[0.8, 0.25, 0.01]} c="#dcc9a1" />
      <Noda p={[-2.7, 1.62, -3.245]} s={[1.3, 0.12, 0.01]} c="#bca988" op={0.45} />
      {[0, 1, 2, 3].map((k) => (
        <B key={'rt' + k} p={[-3.962, 2.2 - k * 0.12, 0.05 - k * 0.05 + acak(k) * 0.03]} rot={[0.5 + acak(k + 4) * 0.8, 0, 0]} s={[0.004, 0.14, 0.004]} c="#a8987a" />
      ))}
      {[0, 1, 2].map((k) => (
        <B key={'rb' + k} p={[3.55 + k * 0.08, 2.5 - k * 0.1, -3.245]} rot={[0, 0, 0.6 + acak(k + 7)]} s={[0.12, 0.004, 0.004]} c="#a8987a" />
      ))}

      {/* plafon (hanya bagian belakang supaya kamera tetap bebas) */}
      <B p={[0, 3.03, -2.27]} s={[8.26, 0.06, 2.2]} c="#f4f1ea" r={0.9} />
      {[-2.7, -1.35, 0, 1.35, 2.7].map((x, k) => <B key={'pf' + k} p={[x, 2.995, -2.27]} s={[0.02, 0.01, 2.2]} c="#dcd6c8" />)}
      <B p={[0, 2.99, -1.19]} s={[8.26, 0.06, 0.06]} c="#efe8d8" r={0.6} />
      {/* lampu TL di plafon */}
      <group position={[-1.3, 2.96, -2.5]}>
        <B s={[1.25, 0.05, 0.12]} c="#eeeeea" r={0.5} />
        <Cy p={[0, -0.05, 0]} rot={[0, 0, PI / 2]} a={[0.017, 0.017, 1.18, 14]} c="#ffffff" r={0.2}
          e={malam ? '#f4fbff' : '#d8dde0'} ei={malam ? 2 : 0.15} />
        {[-0.6, 0.6].map((x, k) => <B key={k} p={[x, -0.05, 0]} s={[0.04, 0.05, 0.06]} c="#cfcfcf" />)}
        {malam ? <pointLight position={[0, -0.3, 0.4]} intensity={2.4} distance={8} color="#eef6ff" /> : null}
      </group>
      {/* stopkontak & saklar */}
      <group position={[2.0, 1.25, -3.245]}>
        <B s={[0.08, 0.12, 0.012]} c="#f4f4f0" r={0.4} />
        <B p={[0, 0.02, 0.008]} s={[0.025, 0.04, 0.006]} c="#d7d7d2" />
      </group>
      <group position={[-1.75, 1.6, -3.245]}>
        <B s={[0.12, 0.08, 0.014]} c="#f4f4f0" r={0.4} />
        {[-0.025, 0.025].map((x, k) => <Cy key={k} p={[x, 0, 0.008]} rot={[PI / 2, 0, 0]} a={[0.004, 0.004, 0.006, 8]} c="#333" />)}
      </group>
      {/* kabel listrik di dinding dalam pipa kecil */}
      <B p={[-1.75, 2.3, -3.243]} s={[0.018, 1.32, 0.012]} c="#efefea" r={0.5} />
      <B p={[2.0, 2.1, -3.243]} s={[0.018, 1.6, 0.012]} c="#efefea" r={0.5} />
    </group>
  );
};

/* ================= jendela pagi ================= */
const DaunJendela = ({ w, h, c, c2 }) => (
  <group>
    <B p={[-w / 2, h / 2 - 0.02, 0]} s={[w, 0.04, 0.035]} c={c} r={0.7} />
    <B p={[-w / 2, -h / 2 + 0.03, 0]} s={[w, 0.06, 0.035]} c={c2} r={0.7} />
    <B p={[-0.02, 0, 0]} s={[0.04, h, 0.035]} c={c} r={0.7} />
    <B p={[-w + 0.02, 0, 0]} s={[0.04, h, 0.035]} c={c2} r={0.7} />
    <B p={[-w / 2, 0, 0]} s={[w - 0.07, h - 0.08, 0.006]} c="#cde6f2" r={0.05} m={0.1} op={0.25} />
    {/* kaca berembun sedikit di pojok bawah */}
    <B p={[-w / 2, -h / 2 + 0.1, 0.004]} s={[w - 0.1, 0.06, 0.002]} c="#ffffff" op={0.18} />
    {/* engsel & grendel */}
    {[h / 2 - 0.12, -h / 2 + 0.12].map((y, k) => <B key={k} p={[-0.005, y, 0.02]} s={[0.02, 0.06, 0.006]} c="#b89b55" m={0.6} r={0.3} />)}
    <B p={[-w + 0.03, 0, 0.025]} s={[0.012, 0.08, 0.01]} c="#b89b55" m={0.6} r={0.3} />
    <Cy p={[-w + 0.03, 0.05, 0.03]} a={[0.006, 0.006, 0.02, 8]} c="#b89b55" m={0.6} r={0.3} />
  </group>
);

const Jendela = ({ frame, malam }) => {
  const ZW = -3.33;
  const buka = -1.05 + Math.sin(frame / 45) * 0.05;
  const t = frame / 24;
  return (
    <group>
      {/* kusen kayu */}
      <B p={[-0.96, 1.7, ZW]} s={[0.08, 1.1, 0.2]} c={KAYU[0]} r={0.75} />
      <B p={[0.56, 1.7, ZW]} s={[0.08, 1.1, 0.2]} c={KAYU[3]} r={0.75} />
      <B p={[-0.2, 2.21, ZW]} s={[1.6, 0.08, 0.2]} c={KAYU[2]} r={0.75} />
      <B p={[-0.2, 1.19, ZW]} s={[1.6, 0.08, 0.2]} c={KAYU[1]} r={0.75} />
      <B p={[-0.2, 1.7, ZW]} s={[0.05, 0.94, 0.2]} c={KAYU[5]} r={0.75} />
      {/* serat kayu di kusen */}
      {[0, 1, 2, 3].map((k) => <B key={k} p={[-0.9 + k * 0.4, 2.21, -3.228]} s={[0.25, 0.006, 0.004]} c={KAYU[3]} />)}
      {/* ambang jendela dalam */}
      <B p={[-0.2, 1.135, -3.19]} s={[1.75, 0.04, 0.17]} c={KAYU[4]} r={0.6} />
      <B p={[-0.2, 1.105, -3.2]} s={[1.65, 0.025, 0.12]} c={KAYU[3]} r={0.7} />
      {/* daun kiri tertutup, daun kanan terbuka ke luar */}
      <group position={[-0.225, 1.7, -3.37]}><DaunJendela w={0.695} h={0.94} c={KAYU[2]} c2={KAYU[0]} /></group>
      <group position={[0.52, 1.7, -3.42]} rotation={[0, buka, 0]}><DaunJendela w={0.695} h={0.94} c={KAYU[4]} c2={KAYU[2]} /></group>
      {/* kait angin */}
      <B p={[0.4, 1.27, -3.55]} rot={[0, 0.6, 0]} s={[0.012, 0.012, 0.3]} c="#3a3a3a" m={0.5} />

      {/* teralis besi di sisi dalam */}
      <group position={[0, 0, -3.236]}>
        {Array.from({ length: 11 }).map((_, k) => <Cy key={k} p={[-0.85 + k * 0.13, 1.7, 0]} a={[0.007, 0.007, 0.94, 8]} c="#2c2c2e" m={0.5} r={0.5} />)}
        {[1.38, 2.02].map((y, k) => <B key={'h' + k} p={[-0.2, y, 0]} s={[1.44, 0.018, 0.012]} c="#2c2c2e" m={0.5} r={0.5} />)}
        {Array.from({ length: 10 }).map((_, k) => <To key={'o' + k} p={[-0.785 + k * 0.13, 1.7, 0]} a={[0.045, 0.006, 6, 18]} c="#2c2c2e" m={0.5} r={0.5} />)}
        {Array.from({ length: 10 }).map((_, k) => <B key={'d' + k} p={[-0.785 + k * 0.13, 2.1, 0]} rot={[0, 0, PI / 4]} s={[0.05, 0.05, 0.008]} c="#2c2c2e" m={0.5} r={0.5} />)}
        {/* sedikit karat */}
        {[1, 4, 8].map((k) => <B key={'k' + k} p={[-0.85 + k * 0.13, 1.4 + acak(k) * 0.5, 0.006]} s={[0.012, 0.05, 0.004]} c="#8a4b2a" r={1} />)}
      </group>

      {/* lubang angin (roster) di atas jendela */}
      <group position={[-0.2, 2.5, -3.245]}>
        <B s={[1.5, 0.22, 0.02]} c="#e3d4b0" r={0.95} />
        {Array.from({ length: 6 }).map((_, k) => (
          <group key={k} position={[-0.625 + k * 0.25, 0, 0.012]}>
            <B s={[0.22, 0.17, 0.006]} c="#3e352b" r={1} />
            {[-0.05, 0, 0.05].map((y, j) => <B key={j} p={[0, y, 0.006]} rot={[0, 0, 0.35]} s={[0.22, 0.012, 0.01]} c="#eadcbc" />)}
          </group>
        ))}
      </group>

      {/* tirai: rel, dua panel samping, dan rimpel atas — bergoyang tertiup angin pagi */}
      <Cy p={[-0.2, 2.34, -3.16]} rot={[0, 0, PI / 2]} a={[0.011, 0.011, 2.0, 10]} c="#c9b37a" m={0.6} r={0.3} />
      {[-1.21, 0.81].map((x, k) => <Bo key={k} p={[x, 2.34, -3.16]} a={[0.022, 12, 10]} c="#c9b37a" m={0.6} r={0.3} />)}
      {[-1.12, 0.72].map((x, k) => <B key={'br' + k} p={[x, 2.34, -3.2]} s={[0.02, 0.04, 0.08]} c="#8c7a4e" m={0.4} />)}
      {[[-1.18, 5], [0.38, 5]].map(([x0, n], pi) => Array.from({ length: n }).map((_, k) => {
        const i = pi * 10 + k;
        const ayun = -(0.03 + 0.04 * (0.5 + 0.5 * Math.sin(t + i * 0.7)));
        return (
          <group key={'tp' + i} position={[x0 + k * 0.08 + 0.04, 2.33, -3.15 + (k % 2 ? 0.02 : -0.01)]} rotation={[ayun, 0, Math.sin(t * 0.8 + i) * 0.015]}>
            <B p={[0, -0.535, 0]} s={[0.085, 1.07, 0.012]} c={['#f3d98c', '#f7e7b5', '#e9c86e'][k % 3]} r={1} />
            {[0.2, 0.45, 0.7, 0.95].map((y, j) => <B key={j} p={[0, -y, 0.008]} s={[0.085, 0.02, 0.004]} c="#e0a95a" r={1} />)}
            <To p={[0, 0, 0]} a={[0.014, 0.003, 6, 12]} c="#c9b37a" m={0.5} />
          </group>
        );
      }))}
      {Array.from({ length: 22 }).map((_, k) => {
        const ayun = -(0.02 + 0.03 * (0.5 + 0.5 * Math.sin(t * 1.1 + k * 0.5)));
        return (
          <group key={'rm' + k} position={[-1.15 + k * 0.088, 2.32, -3.13 + (k % 2 ? 0.015 : 0)]} rotation={[ayun, 0, 0]}>
            <B p={[0, -0.08, 0]} s={[0.09, 0.16, 0.01]} c={k % 2 ? '#f3d98c' : '#f8e9bd'} r={1} />
            <B p={[0, -0.155, 0.006]} s={[0.09, 0.012, 0.004]} c="#d98f4e" r={1} />
          </group>
        );
      })}

      {/* pot cabai di ambang jendela & gelas */}
      <group position={[0.32, 1.155, -3.18]}>
        <Cy p={[0, 0.05, 0]} a={[0.055, 0.04, 0.1, 18]} c="#b5573a" r={0.85} />
        <Cy p={[0, 0.1, 0]} a={[0.05, 0.05, 0.008, 18]} c="#4a3626" r={1} />
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <group key={k} rotation={[0, k * 1.05, 0]}>
            <B p={[0.03, 0.17, 0]} rot={[0, 0, -0.35]} s={[0.006, 0.14, 0.006]} c="#3f6b2c" />
            <Bo p={[0.055, 0.22 + acak(k) * 0.04, 0]} a={[0.028, 10, 8]} sc={[1.4, 0.4, 0.8]} c={pilih(DAUN, k)} r={0.8} />
            {k % 2 ? <Cy p={[0.04, 0.17, 0.02]} a={[0.006, 0.002, 0.04, 6]} c="#d62f22" r={0.4} /> : null}
          </group>
        ))}
      </group>
      <group position={[-0.78, 1.155, -3.17]}>
        <Cy p={[0, 0.05, 0]} a={[0.03, 0.026, 0.1, 16]} c="#e6f4f8" r={0.05} op={0.35} />
        <Cy p={[0, 0.035, 0]} a={[0.027, 0.025, 0.07, 16]} c="#9fd3e6" r={0.1} op={0.5} />
      </group>

      {/* sinar matahari pagi yang masuk miring + debu melayang */}
      {malam ? null : (
        <group position={[-0.2, 1.7, -3.25]} rotation={[0.5, 0.06, 0]}>
          {[-0.36, 0.36].map((x, k) => (
            <B key={k} p={[x, 0, 1.8]} s={[0.64, 0.86, 3.6]} c="#ffe6ad" e="#ffd98a" ei={0.7} r={1}
              op={0.1 + 0.025 * Math.sin(frame / 30 + k)} />
          ))}
          <B p={[0, 0, 1.8]} s={[1.6, 1.05, 3.6]} c="#fff1cc" e="#ffe2a0" ei={0.5} r={1} op={0.035} />
          {Array.from({ length: 30 }).map((_, k) => {
            const z = (acak(k + 100) * 3.3 + frame * 0.004 * (0.5 + acak(k))) % 3.3 + 0.1;
            return (
              <Bo key={'db' + k} p={[(acak(k) - 0.5) * 1.3 + Math.sin(frame / 40 + k) * 0.03, (acak(k + 50) - 0.5) * 0.8 + Math.sin(frame / 25 + k * 2) * 0.02, z]}
                a={[0.005, 6, 4]} c="#fff6dc" e="#ffe9b0" ei={1.5} op={0.8} />
            );
          })}
        </group>
      )}
      {/* pantulan cahaya jendela di lantai, lengkap dengan bayangan teralis */}
      {malam ? null : (
        <group position={[0, 0.028, -0.14]}>
          {[-0.57, 0.17].map((x, k) => <B key={k} p={[x, 0, 0]} s={[0.68, 0.002, 1.7]} c="#fff3cf" e="#ffe3a0" ei={0.55} r={1} op={0.42} />)}
          {Array.from({ length: 11 }).map((_, k) => <B key={'s' + k} p={[-0.85 + k * 0.13 + 0.04, 0.002, 0]} s={[0.018, 0.002, 1.7]} c="#b8ab8e" r={1} op={0.45} />)}
          {[-0.4, 0.55].map((z, k) => <B key={'sh' + k} p={[-0.2, 0.002, z]} s={[1.44, 0.002, 0.03]} c="#b8ab8e" r={1} op={0.45} />)}
        </group>
      )}
    </group>
  );
};

/* ================= kompor gas 2 tungku + panci + ceret ================= */
const Panci = ({ frame }) => {
  const getar = Math.abs(Math.sin(frame * 0.8)) * 0.003;
  return (
    <group>
      <Cy p={[0, 0.08, 0]} a={[0.14, 0.13, 0.16, 40]} c="#b7bfc5" m={0.55} r={0.32} />
      <Cy p={[0, 0.006, 0]} a={[0.131, 0.13, 0.012, 32]} c="#3c3a38" r={0.9} />
      <To p={[0, 0.16, 0]} rot={[PI / 2, 0, 0]} a={[0.14, 0.006, 8, 40]} c="#cfd5d9" m={0.6} r={0.25} />
      {/* goresan & penyok kecil */}
      {[0.3, 1.4, 2.6].map((a, k) => <B key={k} p={[Math.cos(a) * 0.137, 0.06 + k * 0.025, Math.sin(a) * 0.137]} rot={[0, -a, 0.2]} s={[0.002, 0.04, 0.02]} c="#8f979c" />)}
      {/* pegangan samping */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.15, 0.13, 0]}>
          <To rot={[PI / 2, 0, 0]} a={[0.03, 0.007, 8, 18]} c="#1f1f1f" r={0.6} />
          {[-0.022, 0.022].map((z, k) => <Bo key={k} p={[-s * 0.01, 0, z]} a={[0.007, 8, 6]} c="#9aa1a6" m={0.6} />)}
        </group>
      ))}
      {/* tutup bergetar karena mendidih */}
      <group position={[0, 0.165 + getar, 0]}>
        <Cy a={[0.145, 0.145, 0.008, 40]} c="#c3cace" m={0.55} r={0.3} />
        <Bo a={[0.14, 28, 10, 0, PI * 2, 0, 0.45]} sc={[1, 0.35, 1]} c="#c3cace" m={0.55} r={0.3} />
        <Cy p={[0, 0.045, 0]} a={[0.02, 0.026, 0.02, 16]} c="#1f1f1f" r={0.6} />
        <Bo p={[0, 0.058, 0]} a={[0.02, 12, 8]} sc={[1, 0.5, 1]} c="#1f1f1f" r={0.6} />
        <Cy p={[0.09, 0.02, 0]} a={[0.006, 0.006, 0.01, 8]} c="#2b2b2b" />
      </group>
      {/* uap mengepul */}
      {Array.from({ length: 7 }).map((_, k) => {
        const u = (frame / 55 + k / 7) % 1;
        const sx = Math.sin(frame / 20 + k * 1.7) * 0.05 * u;
        return (
          <Bo key={'u' + k} p={[0.09 + sx + u * 0.05, 0.2 + u * 0.75, Math.cos(k * 2.1) * 0.03 + u * 0.06]}
            a={[0.035 + u * 0.09, 12, 10]} c="#ffffff" r={1} op={0.55 * (1 - u) * Math.min(1, u * 5)} />
        );
      })}
    </group>
  );
};

const Ceret = () => (
  <group>
    <Bo p={[0, 0.085, 0]} a={[0.1, 28, 18]} sc={[1, 0.85, 1]} c="#3f7d57" r={0.35} m={0.15} />
    <Cy p={[0, 0.012, 0]} a={[0.085, 0.08, 0.024, 28]} c="#2f6244" r={0.4} />
    {/* bintik email putih (blirik) */}
    {Array.from({ length: 26 }).map((_, k) => {
      const a = acak(k) * PI * 2, y = 0.03 + acak(k + 30) * 0.12;
      const rr = Math.sqrt(Math.max(0, 1 - ((y - 0.085) / 0.085) ** 2)) * 0.1;
      return <Bo key={k} p={[Math.cos(a) * rr, y, Math.sin(a) * rr]} a={[0.007, 6, 4]} c="#f4f4ee" r={0.4} />;
    })}
    <Cy p={[0, 0.165, 0]} a={[0.045, 0.055, 0.02, 20]} c="#3f7d57" r={0.35} />
    <Bo p={[0, 0.185, 0]} a={[0.015, 10, 8]} c="#1d1d1d" />
    {/* cerat */}
    <Cy p={[0.12, 0.11, 0]} rot={[0, 0, -0.9]} a={[0.012, 0.022, 0.1, 12]} c="#3f7d57" r={0.35} />
    {/* pegangan melengkung */}
    <To p={[0, 0.17, 0]} a={[0.075, 0.008, 8, 20, PI]} c="#1d1d1d" r={0.6} />
  </group>
);

const Kompor = ({ frame }) => {
  const api = (i) => 0.75 + 0.25 * Math.sin(frame * 0.9 + i * 2.1) * Math.sin(frame * 0.37 + i);
  return (
    <group position={[-2.75, 0.85, -2.95]}>
      {[[-0.32, -0.17], [0.32, -0.17], [-0.32, 0.17], [0.32, 0.17]].map(([x, z], k) => <Cy key={k} p={[x, 0.01, z]} a={[0.02, 0.02, 0.02, 10]} c="#1d1d1d" r={0.8} />)}
      <B p={[0, 0.06, 0]} s={[0.72, 0.08, 0.42]} c="#2a2d31" r={0.4} m={0.3} />
      <B p={[0, 0.104, 0]} s={[0.7, 0.008, 0.4]} c="#141618" r={0.12} m={0.2} />
      <B p={[0, 0.06, 0.212]} s={[0.72, 0.07, 0.006]} c="#b8c0c6" r={0.3} m={0.6} />
      <B p={[0, 0.075, 0.216]} s={[0.12, 0.018, 0.004]} c="#d23b2f" />
      <B p={[0.25, 0.075, 0.216]} s={[0.06, 0.01, 0.004]} c="#e9e9e9" />
      {/* noda kuah & minyak di kaca */}
      <Cy p={[0.02, 0.109, 0.12]} a={[0.03, 0.03, 0.001, 12]} c="#4d3a25" op={0.6} />
      <Cy p={[-0.05, 0.109, 0.15]} a={[0.015, 0.015, 0.001, 10]} c="#4d3a25" op={0.6} />
      {[-0.18, 0.18].map((x, k) => (
        <group key={k} position={[x, 0.108, -0.01]}>
          <Cy p={[0, 0.004, 0]} a={[0.085, 0.09, 0.008, 32]} c="#3a3d40" m={0.4} r={0.5} />
          <Cy p={[0, 0.018, 0]} a={[0.055, 0.06, 0.022, 28]} c="#4b4e52" m={0.5} r={0.45} />
          <Cy p={[0, 0.031, 0]} a={[0.045, 0.05, 0.006, 28]} c="#232425" r={0.6} />
          {k === 0 && Array.from({ length: 14 }).map((_, j) => {
            const a = (j / 14) * PI * 2, f = api(j);
            return (
              <mesh key={j} position={[Math.cos(a) * 0.058, 0.03 + 0.01 * f, Math.sin(a) * 0.058]} scale={[1, f, 1]} rotation={[Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]}>
                <coneGeometry args={[0.009, 0.032, 6]} /><M c="#8fc4ff" e="#3f7fff" ei={2.5} op={0.85} />
              </mesh>
            );
          })}
          <To p={[0, 0.05, 0]} rot={[PI / 2, 0, 0]} a={[0.1, 0.008, 6, 28]} c="#151515" r={0.6} m={0.3} />
          {[0, 1, 2, 3, 4].map((j) => {
            const a = (j / 5) * PI * 2 + 0.3;
            return <B key={'s' + j} p={[Math.cos(a) * 0.088, 0.058, Math.sin(a) * 0.088]} rot={[0, -a, 0]} s={[0.07, 0.014, 0.012]} c="#151515" r={0.6} />;
          })}
          <Cy p={[0.07, 0.025, 0.04]} a={[0.004, 0.004, 0.03, 6]} c="#d9d9d9" />
        </group>
      ))}
      {[-0.18, 0.18].map((x, k) => (
        <group key={'kn' + k} position={[x, 0.06, 0.225]}>
          <Cy rot={[PI / 2, 0, 0]} a={[0.03, 0.032, 0.025, 20]} c="#1b1b1b" r={0.5} />
          <B p={[0, 0, 0.015]} rot={[0, 0, k === 0 ? -0.9 : 0]} s={[0.008, 0.045, 0.01]} c="#cfd4d8" m={0.5} r={0.3} />
          <To p={[0, 0, -0.012]} a={[0.036, 0.004, 6, 20]} c="#d6dbde" m={0.6} r={0.3} />
        </group>
      ))}
      <Cy p={[-0.37, 0.05, -0.1]} rot={[0, 0, PI / 2]} a={[0.01, 0.01, 0.04, 8]} c="#c9a24a" m={0.6} r={0.3} />
      <group position={[-0.18, 0.173, -0.01]}><Panci frame={frame} /></group>
      <group position={[0.18, 0.173, -0.01]}><Ceret /></group>
    </group>
  );
};

/* ================= tabung elpiji 3 kg ================= */
const TabungElpiji = () => (
  <group position={[-2.45, 0.085, -2.95]}>
    <Cy p={[0, 0.025, 0]} a={[0.12, 0.125, 0.05, 28]} c="#2f7d3a" r={0.6} />
    {[0, 1, 2, 3].map((k) => <B key={k} p={[Math.cos(k * PI / 2 + 0.4) * 0.122, 0.022, Math.sin(k * PI / 2 + 0.4) * 0.122]} rot={[0, -(k * PI / 2 + 0.4), 0]} s={[0.006, 0.025, 0.04]} c="#173f1d" />)}
    <Bubut prof={[[0, 0.04], [0.11, 0.04], [0.128, 0.05], [0.136, 0.09], [0.139, 0.2], [0.136, 0.3], [0.122, 0.36], [0.092, 0.395], [0.05, 0.412], [0, 0.416]]} seg={36} c="#3f9b4a" r={0.45} m={0.15} />
    {/* sambungan las melingkar */}
    <To p={[0, 0.215, 0]} rot={[PI / 2, 0, 0]} a={[0.139, 0.004, 6, 36]} c="#357f3e" r={0.5} />
    {/* label putih & segel kuning (fiktif) */}
    <B p={[0, 0.2, 0.137]} s={[0.1, 0.07, 0.004]} c="#f2f2ea" r={0.6} />
    <B p={[0, 0.215, 0.14]} s={[0.07, 0.012, 0.002]} c="#d33a2c" />
    <B p={[0, 0.19, 0.14]} s={[0.08, 0.006, 0.002]} c="#3d6fb2" />
    {/* goresan cat */}
    {[0.8, 2.2, 4.1].map((a, k) => <B key={'g' + k} p={[Math.cos(a) * 0.138, 0.12 + k * 0.05, Math.sin(a) * 0.138]} rot={[0, -a, 0.3]} s={[0.002, 0.03, 0.012]} c="#a7a79a" />)}
    {/* kerah & pegangan */}
    <Cy p={[0, 0.43, 0]} a={[0.05, 0.055, 0.04, 20]} c="#3f9b4a" r={0.5} />
    <To p={[0, 0.47, 0]} a={[0.065, 0.012, 8, 28]} c="#3f9b4a" r={0.5} />
    <Cy p={[0, 0.455, 0]} a={[0.018, 0.022, 0.04, 12]} c="#c9a24a" m={0.6} r={0.3} />
    {/* regulator */}
    <group position={[0, 0.49, 0]}>
      <Cy a={[0.035, 0.035, 0.035, 18]} c="#aeb6bb" m={0.6} r={0.3} />
      <Cy p={[0, 0.03, 0]} a={[0.03, 0.035, 0.02, 18]} c="#c7362b" r={0.5} />
      <group position={[0.0, 0.0, 0.04]}>
        <Cy rot={[PI / 2, 0, 0]} a={[0.024, 0.024, 0.012, 18]} c="#9aa2a7" m={0.6} />
        <Cy p={[0, 0, 0.007]} rot={[PI / 2, 0, 0]} a={[0.02, 0.02, 0.002, 18]} c="#ffffff" r={0.3} />
        <B p={[0.004, 0.006, 0.009]} rot={[0, 0, -0.6]} s={[0.002, 0.016, 0.002]} c="#d33a2c" />
      </group>
      <Cy p={[0.045, 0, 0]} rot={[0, 0, PI / 2]} a={[0.008, 0.008, 0.03, 8]} c="#aeb6bb" m={0.6} />
    </group>
  </group>
);

/* ================= meja dapur keramik (beton berlapis ubin) ================= */
const X0 = -3.95, X1 = 1.9, ZB = -3.25, ZF = -2.6;

const Gorden = ({ x0, n, w, h, y, z, frame, warna, bunga, kumpul = 0 }) => (
  <group>
    <Cy p={[x0 + (n * w) / 2, y + 0.01, z]} rot={[0, 0, PI / 2]} a={[0.007, 0.007, n * w + 0.06, 8]} c="#bfc5c8" m={0.6} r={0.3} />
    {Array.from({ length: n }).map((_, k) => {
      const ayun = Math.sin(frame / 28 + k * 0.9) * 0.025;
      return (
        <group key={k} position={[x0 + k * w + w / 2, y, z + (k % 2 ? 0.018 + kumpul : -0.005)]} rotation={[ayun, 0, 0]}>
          <B p={[0, -h / 2, 0]} s={[w + 0.01, h, 0.01]} c={warna[k % warna.length]} r={1} />
          {bunga ? [0.15, 0.35, 0.55].map((yy, j) => (
            <Bo key={j} p={[((k + j) % 2 ? 0.02 : -0.02), -yy * (h / 0.64), 0.008]} a={[0.014, 8, 6]} sc={[1, 1, 0.3]} c={j % 2 ? '#ffffff' : '#f2c14e'} r={1} />
          )) : null}
          <To p={[0, 0.012, 0]} a={[0.011, 0.003, 6, 10]} c="#bfc5c8" m={0.5} />
        </group>
      );
    })}
  </group>
);

const PintuKabinet = ({ p, w, h, c, c2, kiri, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <B s={[w, h, 0.022]} c={c} r={0.65} />
    {/* bingkai panel timbul */}
    <B p={[0, h / 2 - 0.045, 0.014]} s={[w - 0.08, 0.02, 0.008]} c={c2} r={0.6} />
    <B p={[0, -h / 2 + 0.045, 0.014]} s={[w - 0.08, 0.02, 0.008]} c={c2} r={0.6} />
    <B p={[w / 2 - 0.05, 0, 0.014]} s={[0.02, h - 0.09, 0.008]} c={c2} r={0.6} />
    <B p={[-w / 2 + 0.05, 0, 0.014]} s={[0.02, h - 0.09, 0.008]} c={c2} r={0.6} />
    {/* serat kayu */}
    {[0, 1, 2].map((k) => <B key={k} p={[-w / 4 + k * (w / 4), 0, 0.012]} s={[0.004, h * 0.6, 0.003]} c={c2} />)}
    {/* pegangan */}
    <group position={[kiri ? -w / 2 + 0.07 : w / 2 - 0.07, 0, 0.03]}>
      <Cy a={[0.007, 0.007, 0.11, 10]} c="#d0d5d8" m={0.7} r={0.25} />
      {[-0.05, 0.05].map((y, k) => <Cy key={k} p={[0, y, -0.01]} rot={[PI / 2, 0, 0]} a={[0.006, 0.006, 0.02, 8]} c="#d0d5d8" m={0.7} r={0.25} />)}
    </group>
    {/* engsel + baut */}
    {[h / 2 - 0.08, -h / 2 + 0.08].map((y, k) => (
      <group key={'e' + k} position={[kiri ? w / 2 - 0.006 : -w / 2 + 0.006, y, 0.012]}>
        <B s={[0.012, 0.05, 0.006]} c="#9b9b92" m={0.6} r={0.35} />
        {[-0.015, 0.015].map((yy, j) => <Cy key={j} p={[0, yy, 0.004]} rot={[PI / 2, 0, 0]} a={[0.003, 0.003, 0.003, 6]} c="#5f5f58" />)}
      </group>
    ))}
  </group>
);

const MejaDapur = ({ frame }) => {
  const bentang = X1 - X0, cx = (X0 + X1) / 2;
  // ubin meja atas
  const ubinAtas = [];
  const nX = 20, lx = bentang / nX, lz = 0.325;
  for (let i = 0; i < nX; i++) {
    for (let j = 0; j < 2; j++) {
      const x = X0 + lx * (i + 0.5);
      if (x > -0.7 && x < 0.3) continue; // lubang bak cuci
      ubinAtas.push(<B key={i + '-' + j} p={[x, 0.835, ZB + lz * (j + 0.5)]} s={[lx - 0.006, 0.03, lz - 0.006]} c={pilih(UBIN, i * 3 + j)} r={0.18} m={0.05} />);
    }
  }
  // ubin dinding (backsplash)
  const ubinDinding = [];
  const nB = 29, lb = bentang / nB;
  for (let i = 0; i < nB; i++) {
    const x = X0 + lb * (i + 0.5);
    const diJendela = x > -1.06 && x < 0.66;
    for (let j = 0; j < 3; j++) {
      if (diJendela && j > 1) continue;
      const h = diJendela && j === 1 ? 0.096 : 0.196;
      const y = 0.85 + j * 0.2 + h / 2 + 0.002;
      const motif = j === 1 && !diJendela;
      ubinDinding.push(<B key={'b' + i + '-' + j} p={[x, y, -3.242]} s={[lb - 0.006, h, 0.012]} c={motif ? UBIN_MOTIF[i % 3] : pilih(UBIN, i * 7 + j + 40)} r={0.15} m={0.05} />);
      if (motif) ubinDinding.push(<B key={'m' + i} p={[x, y, -3.234]} rot={[0, 0, PI / 4]} s={[0.07, 0.07, 0.004]} c="#f1f6fa" r={0.2} />);
    }
  }
  // ubin muka meja depan (tiang-tiang)
  const pilar = [[-3.95, -3.85], [-1.95, -1.85], [0.65, 0.75], [1.8, 1.9]];
  return (
    <group>
      {/* tiang beton berlapis ubin */}
      {pilar.map(([a, b], k) => (
        <group key={'p' + k}>
          <B p={[(a + b) / 2, 0.42, (ZB + ZF) / 2 - 0.02]} s={[b - a, 0.68, ZF - ZB - 0.04]} c="#cfc8b8" r={0.9} />
          {[0, 1, 2].map((j) => <B key={j} p={[(a + b) / 2, 0.19 + j * 0.2, ZF - 0.032]} s={[b - a - 0.006, 0.194, 0.01]} c={pilih(UBIN, k * 5 + j + 80)} r={0.18} />)}
        </group>
      ))}
      {/* plint bawah menjorok ke dalam */}
      <B p={[cx, 0.045, ZF - 0.08]} s={[bentang, 0.09, 0.05]} c="#5d5a54" r={0.9} />
      {/* lantai rongga bawah meja */}
      <B p={[cx, 0.085, (ZB + ZF) / 2]} s={[bentang, 0.012, ZF - ZB - 0.08]} c="#d6d0c2" r={0.6} />
      {/* rak dalam rongga kiri */}
      <B p={[-3.5, 0.42, -2.95]} s={[0.68, 0.03, 0.55]} c="#cfc8b8" r={0.9} />
      {/* tumpukan wajan & panci di rak dalam */}
      <Cy p={[-3.6, 0.47, -2.98]} a={[0.16, 0.12, 0.07, 28]} c="#2b2b2b" r={0.5} m={0.3} />
      <Cy p={[-3.35, 0.46, -2.9]} a={[0.12, 0.11, 0.05, 24]} c="#b4bcc1" r={0.35} m={0.5} />
      <Cy p={[-3.55, 0.2, -2.95]} a={[0.15, 0.14, 0.2, 24]} c="#9fa7ac" r={0.35} m={0.5} />
      <To p={[-3.55, 0.3, -2.95]} rot={[PI / 2, 0, 0]} a={[0.15, 0.006, 6, 28]} c="#cfd5d9" m={0.5} />
      {/* jeriken minyak tanah */}
      <group position={[-2.13, 0.09, -2.97]}>
        <B p={[0, 0.17, 0]} s={[0.16, 0.34, 0.24]} c="#e3b23c" r={0.6} />
        <Cy p={[0.03, 0.36, -0.06]} a={[0.025, 0.025, 0.04, 12]} c="#c7362b" r={0.5} />
        <B p={[-0.02, 0.36, 0.05]} s={[0.03, 0.04, 0.12]} c="#e3b23c" r={0.6} />
        <B p={[0.081, 0.15, 0]} s={[0.003, 0.12, 0.12]} c="#f4f0e0" />
      </group>
      <TabungElpiji />
      {/* selang gas melewati lubang meja ke kompor */}
      <Pipa titik={[[-2.41, 0.575, -2.95], [-2.3, 0.65, -3.05], [-2.27, 0.76, -3.17], [-2.32, 0.88, -3.2], [-2.6, 0.91, -3.21], [-3.0, 0.91, -3.2], [-3.18, 0.905, -3.1], [-3.135, 0.9, -3.06]]}
        r={0.009} c="#e0662a" r2={0.6} />
      {[[-2.41, 0.575, -2.95], [-3.135, 0.9, -3.06]].map((p, k) => <Cy key={'kl' + k} p={p} rot={[0, 0, PI / 2]} a={[0.013, 0.013, 0.018, 10]} c="#c9cfd3" m={0.6} r={0.3} />)}

      {/* gorden rongga kiri (disibak) */}
      <Gorden x0={-3.85} n={6} w={0.09} h={0.62} y={0.74} z={ZF - 0.01} frame={frame} warna={['#c94f4f', '#d76262', '#b84444']} bunga kumpul={0.015} />
      <Cy p={[-2.9, 0.75, ZF - 0.01]} rot={[0, 0, PI / 2]} a={[0.007, 0.007, 1.9, 8]} c="#bfc5c8" m={0.6} r={0.3} />
      {/* pintu kayu bawah bak cuci */}
      <PintuKabinet p={[-1.235, 0.41, ZF - 0.02]} w={1.22} h={0.62} c={KAYU_MUDA[0]} c2={KAYU_MUDA[3]} kiri={false} />
      <PintuKabinet p={[0.035, 0.41, ZF - 0.02]} w={1.22} h={0.62} c={KAYU_MUDA[2]} c2={KAYU_MUDA[1]} kiri />
      {/* lap tangan tersampir di pegangan pintu */}
      <group position={[-0.62, 0.42, ZF + 0.025]} rotation={[Math.sin(frame / 33) * 0.03, 0, 0]}>
        <B p={[0, -0.1, 0]} s={[0.2, 0.22, 0.008]} c="#f2f2ee" r={1} />
        {[-0.07, -0.02, 0.03, 0.08].map((x, k) => <B key={k} p={[x, -0.1, 0.005]} s={[0.012, 0.22, 0.003]} c="#d9534f" r={1} />)}
        {[-0.05, -0.15].map((y, k) => <B key={'h' + k} p={[0, y, 0.005]} s={[0.2, 0.012, 0.003]} c="#d9534f" r={1} />)}
      </group>
      {/* gorden rongga kanan (tertutup, motif bunga biru) */}
      <Gorden x0={0.75} n={11} w={0.0955} h={0.64} y={0.74} z={ZF - 0.01} frame={frame + 20} warna={['#5b8fc7', '#6b9fd3', '#4f80b8']} bunga />

      {/* pelat meja beton (dipotong untuk bak cuci) */}
      <B p={[(X0 + -0.7) / 2, 0.79, (ZB + ZF) / 2]} s={[-0.7 - X0, 0.06, ZF - ZB]} c="#bdb6a6" r={0.9} />
      <B p={[(0.3 + X1) / 2, 0.79, (ZB + ZF) / 2]} s={[X1 - 0.3, 0.06, ZF - ZB]} c="#bdb6a6" r={0.9} />
      <B p={[-0.2, 0.8, ZF - 0.04]} s={[1.0, 0.1, 0.08]} c="#bdb6a6" r={0.9} />
      <B p={[-0.2, 0.8, ZB + 0.055]} s={[1.0, 0.1, 0.11]} c="#bdb6a6" r={0.9} />
      {ubinAtas}
      {/* tepi depan membulat (list keramik) */}
      <Cy p={[cx, 0.835, ZF + 0.005]} rot={[0, 0, PI / 2]} a={[0.022, 0.022, bentang, 12]} c="#e9efed" r={0.2} />
      <B p={[cx, 0.79, ZF + 0.012]} s={[bentang, 0.07, 0.014]} c="#e2e9e7" r={0.25} />
      {ubinDinding}
      <B p={[cx, 1.465, -3.236]} s={[bentang, 0.025, 0.02]} c="#d1b57a" r={0.4} m={0.2} />
      {/* nat menghitam di dekat kompor */}
      <B p={[-2.75, 1.0, -3.234]} s={[0.9, 0.25, 0.002]} c="#b9aa8c" op={0.35} />
    </group>
  );
};

/* ================= bak cuci + keran ================= */
const BakCuci = ({ frame }) => {
  const t = (frame % 40) / 40;
  const jatuh = t > 0.35;
  const yTetes = jatuh ? 1.035 - ((t - 0.35) / 0.65) ** 2 * 0.36 : 1.035;
  const riak = (frame % 40) / 40;
  return (
    <group>
      {/* bibir stainless */}
      <B p={[-0.2, 0.853, -2.69]} s={[0.98, 0.012, 0.06]} {...BAJA} />
      <B p={[-0.2, 0.853, -3.165]} s={[0.98, 0.012, 0.07]} {...BAJA} />
      <B p={[-0.665, 0.853, -2.93]} s={[0.05, 0.012, 0.45]} {...BAJA} />
      <B p={[0.265, 0.853, -2.93]} s={[0.05, 0.012, 0.45]} {...BAJA} />
      {/* bak */}
      <B p={[-0.2, 0.64, -2.93]} s={[0.88, 0.012, 0.42]} c="#aeb7bd" r={0.3} m={0.6} />
      <B p={[-0.2, 0.745, -2.72]} s={[0.88, 0.21, 0.01]} c="#b8c1c7" r={0.25} m={0.6} />
      <B p={[-0.2, 0.745, -3.14]} s={[0.88, 0.21, 0.01]} c="#c7cfd4" r={0.25} m={0.6} />
      <B p={[-0.64, 0.745, -2.93]} s={[0.01, 0.21, 0.42]} c="#bcc4ca" r={0.25} m={0.6} />
      <B p={[0.24, 0.745, -2.93]} s={[0.01, 0.21, 0.42]} c="#bcc4ca" r={0.25} m={0.6} />
      <Cy p={[-0.2, 0.648, -2.93]} a={[0.035, 0.035, 0.006, 20]} c="#6b7378" m={0.7} r={0.3} />
      {[0, 1, 2, 3].map((k) => <B key={k} p={[-0.2, 0.652, -2.93]} rot={[0, k * PI / 4, 0]} s={[0.05, 0.003, 0.004]} c="#2b2f31" />)}
      {/* genangan air & riak tetesan */}
      <Cy p={[-0.2, 0.648, -2.93]} a={[0.16, 0.16, 0.004, 28]} c="#a9d8ec" r={0.05} op={0.4} />
      <To p={[-0.2, 0.652, -2.97]} rot={[PI / 2, 0, 0]} a={[0.01 + riak * 0.08, 0.002, 4, 24]} c="#e8f7ff" op={0.6 * (1 - riak)} />
      {/* piring & gelas kotor di bak */}
      <Cy p={[0.02, 0.655, -2.86]} rot={[0.12, 0, 0.05]} a={[0.11, 0.08, 0.02, 28]} c="#f3f1ea" r={0.3} />
      <Cy p={[0.02, 0.667, -2.86]} a={[0.05, 0.05, 0.002, 16]} c="#c8a060" r={1} op={0.7} />
      <Cy p={[-0.45, 0.7, -2.98]} rot={[0, 0, 1.2]} a={[0.035, 0.03, 0.1, 16]} c="#e6f4f8" r={0.05} op={0.4} />
      <Cy p={[-0.35, 0.66, -2.8]} rot={[0, 0.5, PI / 2]} a={[0.006, 0.006, 0.17, 6]} c="#d9dde0" m={0.6} r={0.3} />
      {/* keran leher angsa */}
      <group position={[-0.2, 0.86, -3.18]}>
        <Cy p={[0, 0.012, 0]} a={[0.03, 0.035, 0.024, 20]} c="#d7dde1" m={0.8} r={0.18} />
        <Cy p={[0, 0.13, 0]} a={[0.014, 0.016, 0.24, 16]} c="#d7dde1" m={0.8} r={0.18} />
        <To p={[0, 0.25, 0.1]} rot={[0, -PI / 2, 0]} a={[0.1, 0.014, 10, 28, PI]} c="#d7dde1" m={0.8} r={0.18} />
        <Cy p={[0, 0.235, 0.2]} a={[0.017, 0.014, 0.035, 14]} c="#c6ccd0" m={0.8} r={0.2} />
        {/* tuas */}
        <Cy p={[0, 0.06, 0]} a={[0.02, 0.02, 0.03, 14]} c="#c6ccd0" m={0.8} r={0.2} />
        <B p={[0, 0.08, 0.035]} rot={[0.35, 0, 0]} s={[0.014, 0.012, 0.08]} c="#d7dde1" m={0.8} r={0.18} />
        <Bo p={[0, 0.093, 0.072]} a={[0.01, 8, 6]} c="#3d7fd1" r={0.4} />
      </group>
      {/* tetesan air */}
      <Bo p={[-0.2, jatuh ? yTetes : 1.035, -2.98]} a={[0.006 + (jatuh ? 0.002 : t * 0.006), 10, 8]} sc={[1, jatuh ? 1.4 : 1, 1]} c="#bfe7ff" r={0.05} op={0.85} e="#cfefff" ei={0.3} />
      {/* sabun cuci & spons di bibir kanan */}
      <group position={[0.42, 0.85, -3.1]}>
        <Cy p={[0, 0.09, 0]} a={[0.035, 0.04, 0.18, 16]} c="#3fa34d" r={0.25} op={0.85} />
        <Cy p={[0, 0.19, 0]} a={[0.015, 0.02, 0.025, 10]} c="#e9e9e3" r={0.5} />
        <B p={[0, 0.1, 0.038]} s={[0.05, 0.07, 0.004]} c="#fbe36a" />
        <B p={[0.08, 0.02, 0.1]} s={[0.1, 0.04, 0.065]} c="#f3d33e" r={1} />
        <B p={[0.08, 0.045, 0.1]} s={[0.1, 0.012, 0.065]} c="#3a8f43" r={1} />
      </group>
    </group>
  );
};

/* ================= rak piring stainless ================= */
const RakPiring = () => {
  const W = 0.58, D = 0.32;
  const kawat = { c: '#d3d9dd', m: 0.7, r: 0.25 };
  const PIRING = ['#f6f4ee', '#eef2f4', '#f3ead8', '#e9f1ea', '#f6f4ee', '#dfe9f3', '#f6f4ee'];
  return (
    <group position={[1.22, 0.85, -2.93]}>
      {/* nampan tetes */}
      <B p={[0, 0.01, 0]} s={[W + 0.04, 0.02, D + 0.04]} c="#9cc3d6" r={0.4} />
      <B p={[W / 2 + 0.03, 0.006, 0.08]} s={[0.04, 0.01, 0.06]} c="#9cc3d6" r={0.4} />
      {/* kaki & tiang */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], k) => <Cy key={k} p={[sx * W / 2, 0.2, sz * D / 2]} a={[0.006, 0.006, 0.38, 8]} {...kawat} />)}
      {/* bingkai dua tingkat */}
      {[0.06, 0.3].map((y, j) => (
        <group key={'t' + j}>
          {[-1, 1].map((s) => <Cy key={'x' + s} p={[0, y, s * D / 2]} rot={[0, 0, PI / 2]} a={[0.005, 0.005, W, 8]} {...kawat} />)}
          {[-1, 1].map((s) => <Cy key={'z' + s} p={[s * W / 2, y, 0]} rot={[PI / 2, 0, 0]} a={[0.005, 0.005, D, 8]} {...kawat} />)}
          {Array.from({ length: 12 }).map((_, k) => <Cy key={'g' + k} p={[-W / 2 + 0.024 + k * 0.048, y - 0.005, 0]} rot={[PI / 2, 0, 0]} a={[0.003, 0.003, D, 6]} {...kawat} />)}
        </group>
      ))}
      {/* jari penyangga piring */}
      {Array.from({ length: 10 }).map((_, k) => <Cy key={'j' + k} p={[-0.24 + k * 0.05, 0.12, -0.12]} a={[0.003, 0.003, 0.12, 6]} {...kawat} />)}
      {/* piring berdiri */}
      {PIRING.map((c, k) => (
        <group key={'pr' + k} position={[-0.22 + k * 0.05, 0.17, -0.03]} rotation={[0, 0, PI / 2 + 0.12]}>
          <Cy a={[0.115 - (k % 3) * 0.01, 0.085, 0.012, 32]} c={c} r={0.25} />
          <To p={[0, 0.006, 0]} rot={[PI / 2, 0, 0]} a={[0.1 - (k % 3) * 0.01, 0.003, 4, 32]} c={k % 2 ? '#3d72b8' : '#5aa05a'} r={0.3} />
        </group>
      ))}
      {/* mangkuk & gelas terbalik di tingkat atas */}
      {[-0.18, -0.03].map((x, k) => (
        <Bo key={'mk' + k} p={[x, 0.31, 0.06]} a={[0.07, 20, 10, 0, PI * 2, 0, PI / 2]} c={k ? '#f2ede0' : '#e6eef6'} r={0.3} />
      ))}
      {[0.1, 0.18].map((x, k) => (
        <group key={'gl' + k} position={[x, 0.31, 0.05 + k * 0.05]}>
          <Cy p={[0, 0.05, 0]} a={[0.028, 0.034, 0.1, 16]} c="#e6f4f8" r={0.05} op={0.4} />
        </group>
      ))}
      <group position={[0.22, 0.31, -0.08]}>
        <Cy p={[0, 0.045, 0]} a={[0.04, 0.04, 0.09, 18]} c="#e8584f" r={0.4} />
        <To p={[0.045, 0.045, 0]} a={[0.025, 0.007, 6, 14]} c="#e8584f" r={0.4} />
      </group>
      {/* wadah sendok di sisi */}
      <group position={[W / 2 + 0.06, 0, -0.06]}>
        <Cy p={[0, 0.08, 0]} a={[0.04, 0.035, 0.16, 16]} c="#d3d9dd" m={0.6} r={0.3} />
        {[0, 1, 2, 3, 4].map((k) => (
          <group key={k} position={[Math.cos(k * 1.3) * 0.015, 0.16, Math.sin(k * 1.3) * 0.015]} rotation={[Math.sin(k) * 0.15, 0, Math.cos(k * 2) * 0.15]}>
            <Cy p={[0, 0.04, 0]} a={[0.004, 0.004, 0.12, 6]} c={k === 4 ? '#7a4e25' : '#e0e4e7'} m={k === 4 ? 0 : 0.7} r={0.3} />
            {k < 3 ? <Bo p={[0, 0.1, 0]} a={[0.014, 10, 6]} sc={[1, 1.4, 0.4]} c="#e0e4e7" m={0.7} r={0.3} /> : null}
          </group>
        ))}
      </group>
    </group>
  );
};

/* ================= kabinet gantung ================= */
const KabinetGantung = ({ x0, x1, n, seed }) => {
  const w = x1 - x0, cx = (x0 + x1) / 2, y0 = 1.75, h = 0.7, d = 0.34;
  const zc = -3.25 + d / 2, zf = -3.25 + d;
  const lp = w / n;
  return (
    <group>
      <B p={[cx, y0 + h / 2, zc]} s={[w, h, d]} c={KAYU_MUDA[seed % 4]} r={0.7} />
      <B p={[cx, y0 + h + 0.015, zc + 0.01]} s={[w + 0.04, 0.03, d + 0.03]} c={KAYU[2]} r={0.6} />
      <B p={[cx, y0 - 0.01, zc + 0.005]} s={[w + 0.01, 0.02, d + 0.01]} c={KAYU[4]} r={0.6} />
      {/* noda jelaga di bawah kabinet dekat kompor */}
      {seed === 0 ? <B p={[-2.75, y0 - 0.022, zc]} s={[0.8, 0.002, d - 0.04]} c="#5a4a38" op={0.5} /> : null}
      {Array.from({ length: n }).map((_, k) => (
        <PintuKabinet key={k} p={[x0 + lp * (k + 0.5), y0 + h / 2, zf + 0.012]} w={lp - 0.012} h={h - 0.03}
          c={KAYU_MUDA[(seed + k) % 4]} c2={KAYU[(seed + k) % 6]} kiri={k % 2 === 1} />
      ))}
      {/* sisi samping dengan serat */}
      {[x0, x1].map((x, k) => <B key={'sd' + k} p={[x + (k ? 0.002 : -0.002), y0 + h / 2, zc]} s={[0.004, h - 0.04, d - 0.04]} c={KAYU_MUDA[(seed + 2) % 4]} r={0.8} />)}
      {/* braket penggantung */}
      {[x0 + 0.1, x1 - 0.1].map((x, k) => <B key={'bk' + k} p={[x, y0 - 0.05, -3.24]} s={[0.03, 0.1, 0.012]} c="#6d6d66" m={0.5} />)}
    </group>
  );
};

/* ================= perkakas dapur kecil ================= */
const AlatGantung = ({ frame }) => {
  const ALAT = ['sutil', 'irus', 'saring', 'sutil2', 'gunting', 'parut'];
  return (
    <group position={[-2.75, 1.62, -3.2]}>
      <Cy rot={[0, 0, PI / 2]} a={[0.008, 0.008, 1.2, 10]} c="#c9cfd3" m={0.7} r={0.25} />
      {[-0.6, 0.6].map((x, k) => <Cy key={k} p={[x, 0, -0.02]} rot={[PI / 2, 0, 0]} a={[0.012, 0.012, 0.04, 10]} c="#c9cfd3" m={0.7} />)}
      {ALAT.map((jenis, k) => {
        const ay = Math.sin(frame / 30 + k * 1.3) * 0.03;
        return (
          <group key={k} position={[-0.5 + k * 0.2, 0, 0.012]} rotation={[0, 0, ay]}>
            <To p={[0, -0.01, 0]} a={[0.012, 0.003, 6, 12]} c="#c9cfd3" m={0.7} />
            {jenis === 'sutil' || jenis === 'sutil2' ? (
              <group>
                <Cy p={[0, -0.12, 0]} a={[0.008, 0.008, 0.2, 8]} c={jenis === 'sutil' ? '#6e4521' : '#2b2b2b'} r={0.6} />
                <B p={[0, -0.27, 0]} s={[0.07, 0.11, 0.004]} c="#cfd5d9" m={0.7} r={0.3} />
                {[-0.02, 0, 0.02].map((x, j) => <B key={j} p={[x, -0.27, 0.003]} s={[0.006, 0.07, 0.002]} c="#7d868c" />)}
              </group>
            ) : jenis === 'irus' ? (
              <group>
                <Cy p={[0, -0.13, 0]} a={[0.006, 0.006, 0.24, 8]} c="#cfd5d9" m={0.7} r={0.3} />
                <Bo p={[0, -0.28, 0.02]} a={[0.04, 16, 10, 0, PI * 2, PI / 2, PI / 2]} c="#cfd5d9" m={0.7} r={0.3} />
              </group>
            ) : jenis === 'saring' ? (
              <group>
                <Cy p={[0, -0.08, 0]} a={[0.006, 0.006, 0.14, 8]} c="#2b2b2b" r={0.6} />
                <To p={[0, -0.21, 0]} a={[0.06, 0.005, 6, 24]} c="#cfd5d9" m={0.7} />
                <Cy p={[0, -0.21, 0]} rot={[PI / 2, 0, 0]} a={[0.058, 0.058, 0.002, 24]} c="#9aa3a8" m={0.5} op={0.55} />
              </group>
            ) : jenis === 'gunting' ? (
              <group>
                {[-1, 1].map((s) => <B key={s} p={[s * 0.012, -0.12, 0]} rot={[0, 0, s * 0.12]} s={[0.012, 0.13, 0.004]} c="#cfd5d9" m={0.7} />)}
                {[-1, 1].map((s) => <To key={'o' + s} p={[s * 0.02, -0.03, 0]} a={[0.018, 0.005, 6, 12]} c="#d23b2f" />)}
              </group>
            ) : (
              <group>
                <B p={[0, -0.16, 0]} s={[0.07, 0.24, 0.006]} c="#cfd5d9" m={0.6} r={0.35} />
                {Array.from({ length: 12 }).map((_, j) => <B key={j} p={[-0.02 + (j % 3) * 0.02, -0.07 - Math.floor(j / 3) * 0.05, 0.004]} s={[0.008, 0.006, 0.004]} c="#6b7378" />)}
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
};

const BarangMeja = () => (
  <group>
    {/* toples kerupuk besar */}
    <group position={[-3.68, 0.85, -3.02]}>
      <Cy p={[0, 0.15, 0]} a={[0.1, 0.1, 0.3, 24]} c="#e6f4f8" r={0.05} op={0.3} />
      {Array.from({ length: 9 }).map((_, k) => (
        <Cy key={k} p={[(acak(k) - 0.5) * 0.1, 0.03 + k * 0.028, (acak(k + 5) - 0.5) * 0.1]} rot={[acak(k + 9) * 0.8, 0, acak(k + 3) * 0.8]}
          a={[0.055, 0.055, 0.008, 14]} c={k % 3 === 0 ? '#f2b8b0' : '#f3e2a6'} r={0.8} />
      ))}
      <Cy p={[0, 0.31, 0]} a={[0.103, 0.103, 0.025, 24]} c="#c7362b" r={0.4} />
      <Cy p={[0, 0.33, 0]} a={[0.03, 0.03, 0.02, 14]} c="#c7362b" r={0.4} />
    </group>
    {/* toples garam & gula */}
    {[[-3.38, '#ffffff', '#3d72b8'], [-3.24, '#f4ead2', '#5aa05a']].map(([x, isi, tutup], k) => (
      <group key={k} position={[x, 0.85, -3.1]}>
        <Cy p={[0, 0.07, 0]} a={[0.05, 0.05, 0.14, 18]} c="#e6f4f8" r={0.05} op={0.35} />
        <Cy p={[0, 0.05, 0]} a={[0.046, 0.046, 0.09, 18]} c={isi} r={0.9} />
        <Cy p={[0, 0.15, 0]} a={[0.052, 0.052, 0.02, 18]} c={tutup} r={0.4} />
      </group>
    ))}
    {/* botol kecap & minyak goreng (merek fiktif) */}
    <group position={[-2.2, 0.85, -3.14]}>
      <Cy p={[0, 0.09, 0]} a={[0.035, 0.038, 0.18, 16]} c="#2b1a12" r={0.15} />
      <Cy p={[0, 0.21, 0]} a={[0.014, 0.03, 0.06, 14]} c="#2b1a12" r={0.15} />
      <Cy p={[0, 0.25, 0]} a={[0.016, 0.016, 0.02, 12]} c="#d4a017" r={0.4} />
      <Cy p={[0, 0.1, 0]} a={[0.0385, 0.0385, 0.07, 16, 1, true, -0.9, 1.8]} c="#f5d76e" r={0.5} />
    </group>
    <group position={[-2.05, 0.85, -3.12]}>
      <Cy p={[0, 0.12, 0]} a={[0.045, 0.05, 0.24, 16]} c="#f2c230" r={0.1} op={0.75} />
      <Cy p={[0, 0.26, 0]} a={[0.02, 0.02, 0.03, 12]} c="#e6662a" r={0.4} />
      <Cy p={[0, 0.12, 0]} a={[0.051, 0.051, 0.08, 16, 1, true, -0.9, 1.8]} c="#2f8a3e" r={0.5} />
    </group>
    {/* talenan bersandar + pisau */}
    <group position={[-1.75, 0.85, -3.2]} rotation={[-0.22, 0, 0]}>
      <B p={[0, 0.17, 0]} s={[0.32, 0.34, 0.025]} c={KAYU_MUDA[2]} r={0.85} />
      <Cy p={[0, 0.31, 0.013]} rot={[PI / 2, 0, 0]} a={[0.018, 0.018, 0.03, 12]} c="#4a3626" />
      {[0, 1, 2, 3, 4].map((k) => <B key={k} p={[-0.1 + k * 0.05, 0.12 + acak(k) * 0.05, 0.014]} rot={[0, 0, 0.1 * (k - 2)]} s={[0.08, 0.002, 0.002]} c="#9a7448" />)}
    </group>
    <group position={[-1.55, 0.865, -2.85]} rotation={[0, 0.5, 0]}>
      <B p={[0.07, 0, 0]} s={[0.15, 0.004, 0.03]} c="#d8dee2" m={0.7} r={0.25} />
      <B p={[-0.05, 0.004, 0]} s={[0.1, 0.016, 0.022]} c="#3a2618" r={0.6} />
    </group>
    {/* cobek & ulekan batu dengan sambal */}
    <group position={[-1.3, 0.85, -2.95]}>
      <Bubut prof={[[0, 0], [0.11, 0], [0.13, 0.02], [0.14, 0.05], [0.12, 0.052], [0.06, 0.03], [0, 0.025]]} seg={28} c="#4a4744" r={0.95} />
      <Cy p={[0, 0.035, 0]} a={[0.07, 0.05, 0.01, 20]} c="#c0392b" r={0.8} />
      <group position={[0.05, 0.06, 0.02]} rotation={[0, 0, 0.9]}>
        <Cy a={[0.022, 0.03, 0.13, 12]} c="#3f3c39" r={0.95} />
      </group>
    </group>
    {/* cabai, bawang merah, bawang putih, tomat */}
    {Array.from({ length: 8 }).map((_, k) => (
      <Cy key={'cb' + k} p={[-1.08 + (acak(k) - 0.5) * 0.08, 0.862, -2.78 + (acak(k + 3) - 0.5) * 0.08]} rot={[PI / 2, acak(k + 7) * 3, 0]} a={[0.006, 0.002, 0.06, 6]} c={k % 3 ? '#d62f22' : '#3f8a2c'} r={0.35} />
    ))}
    {Array.from({ length: 6 }).map((_, k) => (
      <Bo key={'bm' + k} p={[-0.98 + (acak(k + 20) - 0.5) * 0.1, 0.87, -2.95 + (acak(k + 22) - 0.5) * 0.1]} a={[0.018, 10, 8]} sc={[1, 1.2, 1]} c={k < 4 ? '#9b3b56' : '#efe7d6'} r={0.5} />
    ))}
    <Bo p={[-0.88, 0.878, -3.1]} a={[0.03, 14, 10]} c="#d8342b" r={0.3} />
    <Bo p={[-0.82, 0.872, -3.02]} a={[0.025, 14, 10]} c="#e2462d" r={0.3} />
    {/* termos air panas di ujung kanan meja */}
    <group position={[1.72, 0.85, -3.08]}>
      <Cy p={[0, 0.16, 0]} a={[0.07, 0.075, 0.32, 20]} c="#e7f0f7" r={0.4} />
      {[0.06, 0.14, 0.22].map((y, k) => <Bo key={k} p={[Math.cos(k * 2) * 0.07, y, Math.sin(k * 2) * 0.07 + 0.01]} a={[0.02, 8, 6]} sc={[1, 1, 0.3]} c={k % 2 ? '#e86f8a' : '#f2b8c6'} />)}
      <Cy p={[0, 0.34, 0]} a={[0.05, 0.065, 0.05, 18]} c="#d24b6a" r={0.4} />
      <To p={[0, 0.39, 0]} a={[0.045, 0.008, 6, 16, PI]} c="#d24b6a" />
    </group>
    {/* barang di atas kabinet: keranjang & kardus */}
    <group position={[-3.4, 2.47, -3.08]}>
      <Cy p={[0, 0.08, 0]} a={[0.16, 0.13, 0.16, 20, 1, true]} c="#c8a463" r={1} side={THREE.DoubleSide} />
      {[0.03, 0.07, 0.11, 0.15].map((y, k) => <To key={k} p={[0, y, 0]} rot={[PI / 2, 0, 0]} a={[0.135 + y * 0.18, 0.006, 4, 24]} c="#a8844a" r={1} />)}
    </group>
    <B p={[-2.3, 2.58, -3.1]} rot={[0, 0.1, 0]} s={[0.5, 0.22, 0.26]} c="#c9a67a" r={1} />
    <B p={[-2.3, 2.692, -3.1]} rot={[0, 0.1, 0]} s={[0.5, 0.004, 0.04]} c="#d9c28f" r={0.6} />
    <B p={[1.35, 2.54, -3.1]} s={[0.36, 0.14, 0.24]} c="#d2b48a" r={1} />
  </group>
);

/* ================= kipas angin (exhaust) ================= */
const KipasHisap = ({ frame }) => (
  <group position={[1.35, 2.72, -3.24]}>
    <B s={[0.32, 0.32, 0.03]} c="#ecebe6" r={0.5} />
    <To p={[0, 0, 0.018]} a={[0.125, 0.008, 6, 32]} c="#d8d7d0" r={0.5} />
    <Cy p={[0, 0, 0.005]} rot={[PI / 2, 0, 0]} a={[0.12, 0.12, 0.01, 28]} c="#3b3a36" r={0.9} />
    <group position={[0, 0, 0.012]} rotation={[0, 0, frame * 0.45]}>
      {[0, 1, 2, 3].map((k) => <B key={k} p={[Math.cos(k * PI / 2) * 0.06, Math.sin(k * PI / 2) * 0.06, 0]} rot={[0.4, 0, k * PI / 2]} s={[0.1, 0.045, 0.004]} c="#e6e4dc" r={0.5} />)}
      <Cy rot={[PI / 2, 0, 0]} a={[0.025, 0.025, 0.02, 14]} c="#cac8bf" />
    </group>
    {[-0.08, -0.04, 0, 0.04, 0.08].map((y, k) => <B key={'g' + k} p={[0, y, 0.025]} s={[0.24, 0.006, 0.004]} c="#cfcdc5" />)}
    <B p={[0.12, -0.2, 0.0]} s={[0.012, 0.1, 0.01]} c="#efefea" />
    <Cy p={[0.12, -0.27, 0.01]} a={[0.004, 0.004, 0.06, 6]} c="#e0e0da" />
  </group>
);

/* ================= kalender dinding ================= */
const Kalender = ({ frame }) => {
  const g = Math.sin(frame / 37) * 0.015;
  return (
    <group position={[2.55, 0, -3.236]}>
      <Cy p={[0, 2.12, 0.012]} rot={[PI / 2, 0, 0]} a={[0.006, 0.006, 0.03, 6]} c="#555" m={0.6} />
      <group position={[0, 2.12, 0.006]} rotation={[0, 0, g]}>
        <B p={[-0.07, -0.05, 0]} rot={[0, 0, 0.95]} s={[0.004, 0.12, 0.003]} c="#3a3a3a" />
        <B p={[0.07, -0.05, 0]} rot={[0, 0, -0.95]} s={[0.004, 0.12, 0.003]} c="#3a3a3a" />
        <group position={[0, -0.1, 0]}>
          <Cy rot={[0, 0, PI / 2]} a={[0.008, 0.008, 0.38, 8]} c="#b8b8b8" m={0.6} />
          <B p={[0, -0.035, 0]} s={[0.38, 0.06, 0.008]} c="#b3261e" r={0.6} />
          <B p={[0, -0.035, 0.005]} s={[0.2, 0.014, 0.002]} c="#f6d365" />
          {/* gambar pemandangan sawah & gunung */}
          <B p={[0, -0.19, 0]} s={[0.36, 0.25, 0.006]} c="#8cc4e6" r={0.8} />
          <mesh position={[-0.06, -0.2, 0.004]} scale={[1, 1, 0.05]}><coneGeometry args={[0.13, 0.14, 3]} /><M c="#4e7a63" r={0.9} /></mesh>
          <mesh position={[0.08, -0.215, 0.005]} scale={[1, 1, 0.05]}><coneGeometry args={[0.1, 0.1, 3]} /><M c="#6b8f78" r={0.9} /></mesh>
          <Cy p={[0.12, -0.11, 0.004]} rot={[PI / 2, 0, 0]} a={[0.025, 0.025, 0.002, 16]} c="#ffd34d" e="#ffb300" ei={0.2} />
          <B p={[0, -0.285, 0.005]} s={[0.36, 0.06, 0.002]} c="#7fb34a" />
          {[0, 1, 2].map((k) => <B key={k} p={[0, -0.27 - k * 0.018, 0.007]} s={[0.36, 0.003, 0.001]} c="#5d8f36" />)}
          {/* halaman tanggal */}
          <B p={[0, -0.45, -0.002]} s={[0.37, 0.28, 0.01]} c="#ecebe2" r={0.9} />
          <B p={[0, -0.45, 0]} s={[0.36, 0.27, 0.008]} c="#faf8f1" r={0.9} />
          <B p={[0, -0.335, 0.005]} s={[0.15, 0.022, 0.002]} c="#2f2f2f" />
          {Array.from({ length: 35 }).map((_, k) => {
            const col = k % 7, row = Math.floor(k / 7);
            return <B key={'t' + k} p={[-0.15 + col * 0.05, -0.375 - row * 0.042, 0.005]} s={[0.022, 0.02, 0.002]} c={col === 0 ? '#c62828' : (k === 17 ? '#1f4e8c' : '#5a5a5a')} />;
          })}
          {/* tanggal dilingkari spidol merah */}
          <To p={[-0.15 + 3 * 0.05, -0.375 - 2 * 0.042, 0.006]} a={[0.02, 0.003, 4, 16]} c="#d62f22" />
          {/* ujung bawah sedikit menggulung */}
          <Cy p={[0, -0.59, 0.01]} rot={[0, 0, PI / 2]} a={[0.01, 0.01, 0.36, 10, 1, true, 0, PI]} c="#f0ede2" side={THREE.DoubleSide} />
        </group>
      </group>
    </group>
  );
};

/* ================= kulkas 2 pintu di sudut ================= */
const Kulkas = ({ frame }) => {
  const X = 3.5, Z = -2.86, W = 0.68, D = 0.68;
  const zf = Z + D / 2;
  const sisi = '#b5c4ce', pintu = '#a4bccd', pintu2 = '#9cb5c8';
  return (
    <group position={[X, 0, 0]}>
      {/* kaki & kisi bawah */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], k) => <Cy key={k} p={[sx * (W / 2 - 0.05), 0.03, Z + sz * (D / 2 - 0.05)]} a={[0.022, 0.025, 0.06, 10]} c="#2b2b2b" r={0.7} />)}
      <B p={[0, 0.1, zf - 0.02]} s={[W - 0.02, 0.08, 0.02]} c="#3a3d40" r={0.6} />
      {Array.from({ length: 5 }).map((_, k) => <B key={'k' + k} p={[0, 0.075 + k * 0.013, zf - 0.008]} s={[W - 0.08, 0.005, 0.006]} c="#1f2123" />)}
      {/* badan */}
      <B p={[0, 0.9, Z - 0.02]} s={[W, 1.52, D - 0.04]} c={sisi} r={0.35} m={0.25} />
      {/* bagian atas */}
      <B p={[0, 1.665, Z - 0.02]} s={[W + 0.004, 0.012, D - 0.04]} c="#9aaab5" r={0.4} m={0.25} />
      {/* karet pintu */}
      <B p={[0, 1.42, zf - 0.035]} s={[W - 0.02, 0.44, 0.012]} c="#3b3f42" r={0.9} />
      <B p={[0, 0.66, zf - 0.035]} s={[W - 0.02, 1.0, 0.012]} c="#3b3f42" r={0.9} />
      {/* pintu freezer & pintu bawah */}
      <B p={[0, 1.42, zf - 0.005]} s={[W - 0.006, 0.43, 0.05]} c={pintu} r={0.3} m={0.25} />
      <B p={[0, 1.42, zf + 0.021]} s={[W - 0.04, 0.39, 0.004]} c={pintu2} r={0.28} m={0.25} />
      <B p={[0, 0.66, zf - 0.005]} s={[W - 0.006, 0.99, 0.05]} c={pintu} r={0.3} m={0.25} />
      <B p={[0, 0.66, zf + 0.021]} s={[W - 0.04, 0.95, 0.004]} c={pintu2} r={0.28} m={0.25} />
      <B p={[0, 1.195, zf + 0.01]} s={[W, 0.012, 0.03]} c="#2f3336" />
      {/* pegangan tanam vertikal */}
      {[[1.3, 0.22], [0.82, 0.38]].map(([y, h], k) => (
        <group key={'p' + k} position={[-W / 2 + 0.05, y, zf + 0.03]}>
          <B s={[0.028, h, 0.02]} c="#dfe5e9" m={0.7} r={0.2} />
          {[-1, 1].map((s) => <B key={s} p={[0, s * (h / 2 - 0.01), -0.012]} s={[0.03, 0.02, 0.02]} c="#c9d0d4" m={0.6} />)}
        </group>
      ))}
      {/* engsel kanan */}
      {[1.64, 1.2, 0.16].map((y, k) => <B key={'e' + k} p={[W / 2 - 0.03, y, zf + 0.022]} s={[0.04, 0.02, 0.02]} c="#8e9aa1" m={0.6} />)}
      {/* pelat merek fiktif */}
      <B p={[0.1, 1.58, zf + 0.025]} s={[0.14, 0.025, 0.004]} c="#e6eaec" m={0.7} r={0.2} />
      <B p={[0.1, 1.58, zf + 0.028]} s={[0.1, 0.008, 0.002]} c="#2f4f7a" />
      {/* stiker hemat energi */}
      <group position={[0.18, 0.98, zf + 0.025]}>
        <B s={[0.1, 0.14, 0.003]} c="#f7f2d5" />
        {['#2e8b3a', '#7fbf3f', '#f2d43a', '#f29a2e', '#d64529'].map((c, k) => <B key={k} p={[-0.02 + k * 0.005, 0.04 - k * 0.02, 0.002]} s={[0.04 + k * 0.01, 0.014, 0.002]} c={c} />)}
      </group>
      {/* magnet, catatan belanja, gambar anak */}
      <B p={[-0.08, 1.0, zf + 0.025]} rot={[0, 0, 0.06]} s={[0.12, 0.16, 0.003]} c="#ffffff" />
      {[0, 1, 2, 3, 4].map((k) => <B key={'n' + k} p={[-0.08, 1.05 - k * 0.025, zf + 0.027]} rot={[0, 0, 0.06]} s={[0.09 - acak(k) * 0.03, 0.004, 0.002]} c="#3d5fa8" />)}
      <Cy p={[-0.08, 1.075, zf + 0.03]} rot={[PI / 2, 0, 0]} a={[0.014, 0.014, 0.008, 12]} c="#e8473c" />
      <group position={[0.05, 0.62, zf + 0.025]} rotation={[0, 0, -0.08]}>
        <B s={[0.18, 0.14, 0.003]} c="#fffbe8" />
        <Cy p={[-0.04, 0.02, 0.003]} rot={[PI / 2, 0, 0]} a={[0.025, 0.025, 0.002, 12]} c="#ffd23f" />
        <B p={[0.03, -0.02, 0.003]} s={[0.07, 0.05, 0.002]} c="#e86f6f" />
        <mesh position={[0.03, 0.017, 0.003]} scale={[1, 1, 0.05]}><coneGeometry args={[0.045, 0.03, 3]} /><M c="#4a7bd1" /></mesh>
        <B p={[0, -0.06, 0.003]} s={[0.18, 0.015, 0.002]} c="#5aa05a" />
        <Bo p={[0.07, 0.06, 0.006]} a={[0.012, 8, 6]} c="#3fa34d" />
      </group>
      {[[0.15, 1.45, '#3d72b8'], [-0.18, 1.35, '#f2b134'], [-0.15, 0.4, '#e86f8a']].map(([x, y, c], k) => (
        <Bo key={'mg' + k} p={[x, y, zf + 0.03]} a={[0.018, 12, 8]} sc={[1, 1, 0.45]} c={c} r={0.3} />
      ))}
      {/* barang di atas kulkas: keranjang telur, kotak tisu, lap */}
      <group position={[-0.12, 1.672, Z]}>
        <B p={[0, 0.05, 0]} s={[0.26, 0.1, 0.2]} c="#c8a463" r={1} />
        {Array.from({ length: 6 }).map((_, k) => <Bo key={k} p={[-0.08 + (k % 3) * 0.08, 0.11, -0.05 + Math.floor(k / 3) * 0.09]} a={[0.03, 12, 10]} sc={[1, 1.3, 1]} c={k % 2 ? '#e8d4b0' : '#d9b98c'} r={0.6} />)}
      </group>
      <group position={[0.18, 1.672, Z + 0.05]}>
        <B p={[0, 0.045, 0]} s={[0.22, 0.09, 0.12]} c="#8fc7e8" r={0.6} />
        <B p={[0, 0.1, 0]} rot={[0, 0, Math.sin(frame / 25) * 0.1]} s={[0.04, 0.04, 0.003]} c="#ffffff" r={1} />
      </group>
      {/* lap tersampir di atas pintu */}
      <B p={[0.2, 1.63, zf + 0.04]} s={[0.16, 0.08, 0.006]} c="#ffcd5a" r={1} />
      <B p={[0.2, 1.672, zf - 0.02]} s={[0.16, 0.008, 0.12]} c="#ffcd5a" r={1} />
    </group>
  );
};

/* ================= tempat sampah pedal ================= */
const TempatSampah = () => (
  <group position={[2.5, 0, -2.95]}>
    <Cy p={[0, 0.025, 0]} a={[0.15, 0.155, 0.05, 28]} c="#2b2b2b" r={0.6} />
    <Cy p={[0, 0.235, 0]} a={[0.14, 0.135, 0.38, 32]} c="#c9d1d6" m={0.6} r={0.25} />
    {[0.1, 0.38].map((y, k) => <To key={k} p={[0, y, 0]} rot={[PI / 2, 0, 0]} a={[0.141, 0.004, 6, 32]} c="#aab2b7" m={0.6} />)}
    {/* tutup kubah */}
    <Cy p={[0, 0.43, 0]} a={[0.143, 0.143, 0.02, 32]} c="#d3dade" m={0.65} r={0.2} />
    <Bo p={[0, 0.438, 0]} a={[0.14, 28, 10, 0, PI * 2, 0, 0.5]} sc={[1, 0.25, 1]} c="#d3dade" m={0.65} r={0.2} />
    <B p={[0, 0.43, -0.145]} s={[0.06, 0.03, 0.02]} c="#2b2b2b" />
    {/* kantong plastik mengintip */}
    <To p={[0, 0.422, 0]} rot={[PI / 2, 0, 0]} a={[0.142, 0.006, 6, 28]} c="#2f3b2f" r={0.4} />
    <B p={[0.1, 0.4, 0.1]} rot={[0, -0.8, 0.2]} s={[0.06, 0.05, 0.004]} c="#2f3b2f" r={0.4} />
    {/* pedal */}
    <B p={[0, 0.03, 0.17]} rot={[-0.15, 0, 0]} s={[0.1, 0.014, 0.06]} c="#2b2b2b" r={0.5} />
    <B p={[0, 0.035, 0.205]} s={[0.1, 0.006, 0.012]} c="#c9d1d6" m={0.6} />
    {/* penyok & sidik jari */}
    <B p={[0.13, 0.25, 0.05]} rot={[0, -0.4, 0]} s={[0.002, 0.05, 0.04]} c="#9ea7ac" op={0.6} />
    {/* sampah kertas di lantai */}
    <Bo p={[0.25, 0.05, 0.1]} a={[0.035, 5, 4]} c="#f1ece0" r={1} />
    <Bo p={[-0.22, 0.035, 0.18]} a={[0.025, 5, 4]} c="#e7d9b8" r={1} />
  </group>
);

/* ================= dinding kiri: bufet, rice cooker, rak bumbu, jam, pintu, dispenser ================= */
const SisiKiri = ({ frame, fps }) => {
  const detik = (frame / (fps || 30)) * ((PI * 2) / 60);
  const lampuMasak = 0.7 + 0.3 * Math.sin(frame / 18);
  return (
    <group>
      {/* bufet kecil */}
      <group position={[-3.72, 0, -1.45]}>
        <B p={[0, 0.39, 0]} s={[0.5, 0.7, 0.9]} c={KAYU[2]} r={0.65} />
        <B p={[0.01, 0.76, 0]} s={[0.54, 0.04, 0.94]} c={KAYU[0]} r={0.55} />
        <B p={[0.0, 0.03, 0]} s={[0.46, 0.06, 0.86]} c={KAYU[3]} r={0.8} />
        {[-0.21, 0.21].map((z, k) => <PintuKabinet key={k} p={[0.262, 0.4, z]} w={0.42} h={0.6} rotY={PI / 2} c={KAYU[(k + 4) % 6]} c2={KAYU[1]} kiri={k === 1} />)}
        {/* taplak renda */}
        <B p={[0.02, 0.785, 0]} s={[0.44, 0.006, 0.8]} c="#f6f1e4" r={1} />
        {Array.from({ length: 10 }).map((_, k) => <Bo key={k} p={[0.245, 0.77, -0.36 + k * 0.08]} a={[0.02, 8, 6]} sc={[0.3, 1, 1]} c="#f6f1e4" r={1} />)}
      </group>
      {/* rice cooker */}
      <group position={[-3.7, 0.79, -1.68]}>
        <Cy p={[0, 0.11, 0]} a={[0.15, 0.14, 0.22, 28]} c="#f2f0ea" r={0.35} />
        {[0.03, 0.07].map((y, k) => <To key={k} p={[0, y, 0]} rot={[PI / 2, 0, 0]} a={[0.146, 0.004, 4, 28]} c="#e46a6a" />)}
        <Bo p={[0, 0.22, 0]} a={[0.15, 28, 10, 0, PI * 2, 0, 0.6]} sc={[1, 0.45, 1]} c="#ece9e2" r={0.3} />
        <B p={[0, 0.29, 0]} s={[0.04, 0.025, 0.16]} c="#d8d4cc" r={0.4} />
        <Cy p={[0.03, 0.31, 0.05]} a={[0.012, 0.012, 0.02, 10]} c="#c9c5bd" />
        <B p={[0.145, 0.08, 0]} rot={[0, PI / 2, 0]} s={[0.07, 0.05, 0.01]} c="#3a3a3a" />
        <Bo p={[0.152, 0.09, 0.015]} a={[0.008, 8, 6]} c="#ffb347" e="#ff8c1a" ei={1.5 * lampuMasak} />
        <Bo p={[0.152, 0.07, -0.015]} a={[0.008, 8, 6]} c="#6b6b6b" />
        <Pipa titik={[[-0.12, 0.04, -0.08], [-0.2, 0.02, -0.1], [-0.24, 0.01, 0.05], [-0.24, -0.1, 0.25]]} r={0.005} c="#2b2b2b" />
      </group>
      {/* teko & gelas di bufet */}
      <group position={[-3.68, 0.79, -1.15]}>
        <Bo p={[0, 0.08, 0]} a={[0.07, 18, 14]} sc={[1, 1.1, 1]} c="#e8e2d4" r={0.3} />
        <Cy p={[0.08, 0.1, 0]} rot={[0, 0, -0.9]} a={[0.008, 0.015, 0.07, 10]} c="#e8e2d4" r={0.3} />
        <To p={[-0.07, 0.09, 0]} a={[0.035, 0.008, 6, 12]} c="#e8e2d4" r={0.3} />
        <Cy p={[0, 0.165, 0]} a={[0.02, 0.03, 0.02, 12]} c="#c0392b" />
        {[[0.05, 0.18], [0.12, 0.12]].map(([x, z], k) => <Cy key={k} p={[x, 0.04, z]} a={[0.028, 0.024, 0.08, 14]} c="#e6f4f8" r={0.05} op={0.4} />)}
      </group>
      {/* rak bumbu dinding */}
      <group position={[-3.86, 1.45, -1.45]}>
        <B s={[0.22, 0.025, 0.9]} c={KAYU[4]} r={0.7} />
        <B p={[0.1, 0.03, 0]} s={[0.012, 0.04, 0.9]} c={KAYU[2]} />
        {[-0.38, 0.38].map((z, k) => <B key={k} p={[-0.07, -0.07, z]} rot={[0, 0, -0.7]} s={[0.025, 0.17, 0.025]} c={KAYU[3]} />)}
        {Array.from({ length: 9 }).map((_, k) => {
          const h = 0.08 + acak(k + 60) * 0.08;
          return (
            <group key={'bt' + k} position={[0, 0.0125, -0.38 + k * 0.095]}>
              <Cy p={[0, h / 2, 0]} a={[0.03, 0.03, h, 14]} c={['#c0392b', '#e67e22', '#f1c40f', '#7f5233', '#27ae60', '#ecf0f1'][k % 6]} r={0.5} op={k % 3 === 1 ? 0.8 : undefined} />
              <Cy p={[0, h + 0.01, 0]} a={[0.032, 0.032, 0.02, 14]} c={k % 2 ? '#c7362b' : '#2b2b2b'} r={0.5} />
              <B p={[0.031, h / 2, 0]} s={[0.002, h * 0.5, 0.035]} c="#f4f0e0" />
            </group>
          );
        })}
      </group>
      {/* jam dinding */}
      <group position={[-3.95, 2.3, -1.45]} rotation={[0, PI / 2, 0]}>
        <Cy rot={[PI / 2, 0, 0]} a={[0.17, 0.17, 0.04, 36]} c="#f7f6f0" r={0.4} />
        <To p={[0, 0, 0.02]} a={[0.17, 0.018, 8, 36]} c="#2f4f7a" r={0.4} />
        {Array.from({ length: 12 }).map((_, k) => {
          const a = (k / 12) * PI * 2;
          return <B key={k} p={[Math.sin(a) * 0.14, Math.cos(a) * 0.14, 0.022]} rot={[0, 0, -a]} s={[k % 3 ? 0.006 : 0.01, k % 3 ? 0.02 : 0.03, 0.002]} c="#222" />;
        })}
        <group position={[0, 0, 0.026]} rotation={[0, 0, -2.0]}><B p={[0, 0.045, 0]} s={[0.012, 0.09, 0.003]} c="#111" /></group>
        <group position={[0, 0, 0.028]} rotation={[0, 0, -0.6 - detik / 60]}><B p={[0, 0.065, 0]} s={[0.008, 0.13, 0.003]} c="#111" /></group>
        <group position={[0, 0, 0.03]} rotation={[0, 0, -detik]}><B p={[0, 0.05, 0]} s={[0.003, 0.15, 0.002]} c="#d62f22" /></group>
        <Cy p={[0, 0, 0.032]} rot={[PI / 2, 0, 0]} a={[0.01, 0.01, 0.006, 10]} c="#d62f22" />
      </group>
      {/* kusen pintu ke dalam rumah + gorden pintu */}
      <group position={[-3.97, 0, 0.8]}>
        <B p={[0, 2.13, 0]} s={[0.2, 0.06, 1.12]} c={KAYU[1]} r={0.7} />
        {[-0.53, 0.53].map((z, k) => <B key={k} p={[0, 1.05, z]} s={[0.2, 2.1, 0.06]} c={KAYU[k * 2]} r={0.7} />)}
        <B p={[0, 0.01, 0]} s={[0.2, 0.02, 1.0]} c="#8c8273" r={0.8} />
        <Cy p={[0.07, 2.05, 0]} rot={[PI / 2, 0, 0]} a={[0.01, 0.01, 1.04, 8]} c="#b0975a" m={0.5} />
        {Array.from({ length: 12 }).map((_, k) => {
          const ayun = Math.sin(frame / 26 + k * 0.6) * 0.04;
          const z = -0.47 + k * 0.085;
          return (
            <group key={'gp' + k} position={[0.07 + (k % 2 ? 0.015 : 0), 2.04, z]} rotation={[0, 0, ayun]}>
              <B p={[0, -0.85, 0]} s={[0.01, 1.7, 0.088]} c={['#8e3b5a', '#a24a6c', '#7a2f4b'][k % 3]} r={1} />
              {[0.3, 0.8, 1.3].map((y, j) => <Bo key={j} p={[0.006, -y, (j % 2 ? 0.02 : -0.02)]} a={[0.02, 8, 6]} sc={[0.3, 1, 1]} c="#f2c14e" r={1} />)}
              <B p={[0.006, -1.62, 0]} s={[0.004, 0.04, 0.088]} c="#f2c14e" r={1} />
            </group>
          );
        })}
      </group>
      {/* gantungan celemek */}
      <group position={[-3.95, 1.75, -0.3]}>
        <B s={[0.02, 0.05, 0.5]} c={KAYU[1]} r={0.7} />
        {[-0.15, 0.15].map((z, k) => <Cy key={k} p={[0.03, 0, z]} rot={[0, 0, PI / 2]} a={[0.006, 0.006, 0.06, 6]} c="#c9a24a" m={0.6} />)}
        <group position={[0.05, 0, -0.15]} rotation={[0, 0, Math.sin(frame / 34) * 0.04]}>
          <B p={[0, -0.32, 0]} s={[0.01, 0.55, 0.32]} c="#e86f6f" r={1} />
          <B p={[0.006, -0.42, 0]} s={[0.004, 0.14, 0.22]} c="#f6f1e4" r={1} />
          {Array.from({ length: 6 }).map((_, k) => <Bo key={k} p={[0.007, -0.12 - (k % 3) * 0.16, -0.1 + Math.floor(k / 3) * 0.2]} a={[0.015, 8, 6]} sc={[0.3, 1, 1]} c="#ffffff" />)}
          <B p={[0.004, -0.06, 0]} s={[0.004, 0.12, 0.012]} c="#c84f4f" />
        </group>
        <group position={[0.04, 0, 0.15]} rotation={[0, 0, Math.sin(frame / 29 + 1) * 0.05]}>
          <B p={[0, -0.18, 0]} s={[0.01, 0.3, 0.2]} c="#7fb3d5" r={1} />
          {[0, 1, 2].map((k) => <B key={k} p={[0.006, -0.08 - k * 0.09, 0]} s={[0.004, 0.02, 0.2]} c="#ffffff" />)}
        </group>
      </group>
      {/* kaligrafi / hiasan dinding di dekat dispenser */}
      <group position={[-3.955, 1.9, 2.3]} rotation={[0, PI / 2, -0.02]}>
        <B s={[0.5, 0.34, 0.03]} c="#3a2a1a" r={0.5} />
        <B p={[0, 0, 0.016]} s={[0.44, 0.28, 0.004]} c="#1f5d3a" r={0.6} />
        {Array.from({ length: 7 }).map((_, k) => <B key={k} p={[-0.17 + k * 0.057, (acak(k) - 0.5) * 0.06, 0.02]} rot={[0, 0, acak(k + 4) * 1.5]} s={[0.04, 0.008, 0.002]} c="#e0b23c" m={0.3} />)}
        <To p={[0, 0, 0.02]} a={[0.11, 0.004, 4, 28]} c="#e0b23c" m={0.3} />
      </group>
      {/* karung beras dekat bufet */}
      <group position={[-3.68, 0.03, -0.6]} rotation={[0, 0.3, 0]}>
        <Cy p={[0, 0.22, 0]} a={[0.18, 0.21, 0.44, 16]} c="#efe6cf" r={1} />
        <Bo p={[0, 0.45, 0]} a={[0.18, 14, 8, 0, PI * 2, 0, PI / 2]} sc={[1, 0.4, 1]} c="#efe6cf" r={1} />
        <B p={[0, 0.25, 0.195]} rot={[0.1, 0, 0]} s={[0.18, 0.12, 0.004]} c="#2f6fd1" />
        <B p={[0, 0.25, 0.198]} rot={[0.1, 0, 0]} s={[0.12, 0.03, 0.002]} c="#e8473c" />
        {[0.1, 0.2, 0.3].map((y, k) => <To key={k} p={[0, y, 0]} rot={[PI / 2, 0, 0]} a={[0.19 + y * 0.03, 0.003, 4, 20]} c="#d8cdb0" r={1} />)}
        <Cy p={[0, 0.52, 0]} a={[0.03, 0.06, 0.08, 10]} c="#e6dcc2" r={1} />
      </group>
      {/* dispenser galon (lapis depan kiri) */}
      <group position={[-3.55, 0, 2.15]} rotation={[0, 0.5, 0]}>
        <B p={[0, 0.48, 0]} s={[0.3, 0.96, 0.3]} c="#ecedea" r={0.4} />
        <B p={[0, 0.2, 0.151]} s={[0.26, 0.3, 0.004]} c="#d9dbd6" r={0.4} />
        <B p={[0, 0.62, 0.155]} s={[0.24, 0.16, 0.012]} c="#3a3d40" r={0.4} />
        {[[-0.06, '#d62f22'], [0.06, '#2f6fd1']].map(([x, c], k) => (
          <group key={k} position={[x, 0.65, 0.17]}>
            <B s={[0.04, 0.05, 0.03]} c={c} r={0.4} />
            <Cy p={[0, -0.035, 0.005]} a={[0.006, 0.006, 0.02, 8]} c="#e6e6e6" />
          </group>
        ))}
        <B p={[0, 0.5, 0.17]} s={[0.2, 0.02, 0.06]} c="#5b5f62" />
        <Bo p={[0.09, 0.8, 0.152]} a={[0.006, 8, 6]} c="#7cff7c" e="#2bd42b" ei={1.4} />
        <Cy p={[0, 0.99, 0]} a={[0.13, 0.14, 0.06, 24]} c="#dfe1dd" r={0.4} />
        {/* galon terbalik */}
        <group position={[0, 1.02, 0]}>
          <Cy p={[0, 0.03, 0]} a={[0.04, 0.04, 0.06, 16]} c="#4e9fd8" op={0.5} r={0.1} />
          <Bubut prof={[[0.04, 0.05], [0.1, 0.08], [0.135, 0.13], [0.14, 0.2], [0.135, 0.3], [0.14, 0.38], [0.135, 0.44], [0.1, 0.47], [0, 0.48]]} c="#6fb6e6" r={0.08} op={0.45} />
          <Cy p={[0, 0.2, 0]} a={[0.125, 0.12, 0.26, 24]} c="#3d8fd0" r={0.1} op={0.4} />
          {[0.2, 0.3].map((y, k) => <To key={k} p={[0, y, 0]} rot={[PI / 2, 0, 0]} a={[0.14, 0.005, 6, 24]} c="#9fd0f0" op={0.6} />)}
          <B p={[0, 0.25, 0.137]} s={[0.1, 0.06, 0.004]} c="#ffffff" />
          {/* gelembung naik */}
          {[0, 1, 2].map((k) => {
            const u = (frame / 45 + k / 3) % 1;
            return <Bo key={'gb' + k} p={[0.03 * Math.sin(k * 3), 0.06 + u * 0.36, 0.03]} a={[0.01 + k * 0.003, 8, 6]} c="#e8f7ff" op={0.7 * (1 - u)} />;
          })}
        </group>
        <Cy p={[0.06, 0.53, 0.18]} a={[0.03, 0.026, 0.07, 14]} c="#f0c33c" r={0.4} />
      </group>
    </group>
  );
};

/* ================= dinding kanan: pintu belakang, sapu, kucing, meja makan kecil ================= */
const SisiKanan = ({ frame }) => {
  const napas = 1 + Math.sin(frame / 14) * 0.035;
  return (
    <group>
      {/* pintu belakang kayu dengan kaca es */}
      <group position={[3.97, 0, -1.15]}>
        <B p={[0, 2.13, 0]} s={[0.2, 0.06, 1.02]} c={KAYU[3]} r={0.7} />
        {[-0.48, 0.48].map((z, k) => <B key={k} p={[0, 1.05, z]} s={[0.2, 2.1, 0.06]} c={KAYU[k]} r={0.7} />)}
        <group position={[-0.04, 0, 0]}>
          <B p={[0, 1.05, 0]} s={[0.04, 2.08, 0.9]} c={KAYU[2]} r={0.65} />
          {/* panel bawah timbul */}
          {[-0.2, 0.2].map((z, k) => (
            <group key={k}>
              <B p={[-0.024, 0.48, z]} s={[0.01, 0.7, 0.32]} c={KAYU[5]} r={0.6} />
              <B p={[-0.03, 0.48, z]} s={[0.004, 0.6, 0.24]} c={KAYU[0]} r={0.6} />
            </group>
          ))}
          {/* kaca es atas, bercahaya pagi */}
          <B p={[-0.022, 1.45, 0]} s={[0.006, 0.8, 0.7]} c="#fff6df" e="#ffe7b0" ei={0.55} r={0.5} />
          {Array.from({ length: 6 }).map((_, k) => <Cy key={'tr' + k} p={[-0.03, 1.45, -0.3 + k * 0.12]} a={[0.006, 0.006, 0.8, 6]} c="#2c2c2e" m={0.5} />)}
          <B p={[-0.03, 1.45, 0]} s={[0.012, 0.015, 0.7]} c="#2c2c2e" m={0.5} />
          {[1.04, 1.86].map((y, k) => <B key={'lk' + k} p={[-0.026, y, 0]} s={[0.012, 0.04, 0.72]} c={KAYU[4]} r={0.6} />)}
          {/* gagang & kunci */}
          <group position={[-0.04, 1.0, -0.36]}>
            <B s={[0.015, 0.16, 0.04]} c="#c9a24a" m={0.6} r={0.3} />
            <B p={[-0.03, 0.03, 0.02]} s={[0.04, 0.015, 0.08]} c="#c9a24a" m={0.6} r={0.3} />
            <Cy p={[-0.01, -0.05, 0]} rot={[0, 0, PI / 2]} a={[0.006, 0.006, 0.02, 8]} c="#222" />
            <B p={[-0.03, -0.05, 0]} s={[0.02, 0.03, 0.006]} c="#b8b8b8" m={0.6} />
          </group>
          {[0.3, 1.0, 1.8].map((y, k) => <B key={'en' + k} p={[-0.02, y, 0.44]} s={[0.02, 0.08, 0.02]} c="#9b9b92" m={0.6} />)}
          {/* grendel atas */}
          <B p={[-0.028, 1.95, -0.3]} s={[0.01, 0.02, 0.14]} c="#9b9b92" m={0.6} />
        </group>
      </group>
      {/* keset & kucing tidur */}
      <group position={[3.6, 0.028, -1.15]}>
        <B s={[0.45, 0.014, 0.7]} c="#a0522d" r={1} />
        {Array.from({ length: 8 }).map((_, k) => <B key={k} p={[0, 0.008, -0.31 + k * 0.088]} s={[0.44, 0.004, 0.03]} c="#7a3d20" r={1} />)}
        <group position={[-0.02, 0.0, 0.05]} rotation={[0, 0.6, 0]}>
          <Bo p={[0, 0.08, 0]} a={[0.13, 20, 14]} sc={[1.25, 0.6 * napas, 0.85]} c="#e0a35a" r={0.95} />
          {[-0.06, 0, 0.06].map((x, k) => <B key={k} p={[x, 0.14 * napas, 0]} rot={[0, 0, 0.2]} s={[0.02, 0.006, 0.14]} c="#b8742f" r={1} />)}
          <Bo p={[0.15, 0.08, 0.06]} a={[0.07, 16, 12]} c="#e0a35a" r={0.95} />
          {[-1, 1].map((s) => <Ko key={s} p={[0.17, 0.14, 0.06 + s * 0.035]} rot={[0, 0, -0.3]} a={[0.022, 0.05, 4]} c="#d0904a" r={0.95} />)}
          <B p={[0.21, 0.085, 0.06]} s={[0.003, 0.003, 0.05]} c="#3a2a1a" />
          <Bo p={[0.215, 0.065, 0.06]} a={[0.008, 8, 6]} c="#d77a7a" />
          <Pipa titik={[[-0.15, 0.04, 0], [-0.2, 0.02, 0.1], [-0.1, 0.015, 0.18], [0.05, 0.015, 0.17]]} r={0.022} c="#d0904a" />
        </group>
        {/* piring makan kucing */}
        <Cy p={[-0.05, 0.02, 0.5]} a={[0.07, 0.06, 0.03, 18]} c="#4a90d9" r={0.4} />
      </group>
      {/* sapu ijuk & pengki bersandar */}
      <group position={[3.85, 0, -2.25]} rotation={[0.12, 0, 0.12]}>
        <Cy p={[0, 0.85, 0]} a={[0.013, 0.013, 1.2, 10]} c="#2e7d4f" r={0.5} />
        <B p={[0, 0.24, 0]} s={[0.04, 0.05, 0.28]} c="#5a3a1e" r={0.8} />
        {Array.from({ length: 14 }).map((_, k) => <B key={k} p={[0, 0.11, -0.13 + k * 0.02]} rot={[(k - 7) * 0.03, 0, 0]} s={[0.025, 0.22, 0.012]} c={k % 2 ? '#2a1d14' : '#3a2a1c'} r={1} />)}
      </group>
      <group position={[3.82, 0.02, -1.85]} rotation={[0, -0.3, 0.05]}>
        <B p={[0, 0.0, 0]} s={[0.22, 0.012, 0.26]} c="#e84a3c" r={0.5} />
        <B p={[0.1, 0.06, 0]} s={[0.012, 0.12, 0.26]} c="#e84a3c" r={0.5} />
        <Cy p={[0.12, 0.25, 0]} rot={[0, 0, 0.2]} a={[0.012, 0.012, 0.3, 8]} c="#e84a3c" r={0.5} />
      </group>
      {/* kantong plastik berisi kantong plastik, tergantung di paku */}
      <group position={[3.94, 1.55, 0.25]}>
        <Cy rot={[0, 0, PI / 2]} a={[0.006, 0.006, 0.05, 6]} c="#555" />
        <Bo p={[-0.08, -0.18, 0]} rot={[0, 0, Math.sin(frame / 31) * 0.05]} a={[0.11, 14, 10]} sc={[0.7, 1.3, 1]} c="#e8e5e0" r={0.6} op={0.85} />
        {[-0.03, 0.03].map((z, k) => <To key={k} p={[-0.05, -0.02, z]} rot={[0, PI / 2, 0]} a={[0.035, 0.006, 6, 12]} c="#e8e5e0" r={0.6} />)}
      </group>
      {/* foto keluarga berbingkai */}
      <group position={[3.955, 1.95, 1.0]} rotation={[0, -PI / 2, 0.03]}>
        <B s={[0.5, 0.38, 0.03]} c={KAYU[3]} r={0.6} />
        <B p={[0, 0, 0.016]} s={[0.42, 0.3, 0.004]} c="#f4efe2" />
        <B p={[0, 0, 0.019]} s={[0.36, 0.24, 0.003]} c="#7fa7c9" />
        {[[-0.1, '#6b4a3a', 0.09], [0, '#8b5a4a', 0.11], [0.1, '#5a3a2a', 0.08]].map(([x, c, h], k) => (
          <group key={k} position={[x, -0.05, 0.022]}>
            <B p={[0, 0, 0]} s={[0.06, h, 0.002]} c={['#c0392b', '#2f6fd1', '#27ae60'][k]} />
            <Cy p={[0, h / 2 + 0.025, 0]} rot={[PI / 2, 0, 0]} a={[0.022, 0.022, 0.002, 12]} c={c} />
          </group>
        ))}
        <B p={[0, -0.11, 0.021]} s={[0.36, 0.02, 0.002]} c="#5d8f36" />
        <Cy p={[0, 0.24, -0.01]} rot={[PI / 2, 0, 0]} a={[0.006, 0.006, 0.03, 6]} c="#555" />
      </group>
      {/* rak dinding kecil: radio & tanaman sirih gantung */}
      <group position={[3.86, 1.6, 2.35]}>
        <B s={[0.22, 0.025, 0.6]} c={KAYU[4]} r={0.7} />
        {[-0.24, 0.24].map((z, k) => <B key={k} p={[0.07, -0.07, z]} rot={[0, 0, 0.7]} s={[0.025, 0.17, 0.025]} c={KAYU[3]} />)}
        <group position={[-0.02, 0.0125, -0.1]}>
          <B p={[0, 0.07, 0]} s={[0.12, 0.14, 0.26]} c="#3a3a3a" r={0.5} />
          <Cy p={[-0.061, 0.07, -0.05]} rot={[0, 0, PI / 2]} a={[0.045, 0.045, 0.004, 18]} c="#777" />
          <B p={[-0.061, 0.1, 0.07]} s={[0.004, 0.04, 0.08]} c="#e0d3a0" e="#ffcc66" ei={0.3} />
          <Cy p={[0.03, 0.22, 0.1]} rot={[0.3, 0, 0]} a={[0.004, 0.004, 0.2, 6]} c="#c9cfd3" m={0.6} />
        </group>
        <group position={[0, 0.0125, 0.18]}>
          <Cy p={[0, 0.06, 0]} a={[0.07, 0.05, 0.12, 16]} c="#e8e2d4" r={0.6} />
          {Array.from({ length: 6 }).map((_, k) => (
            <group key={k} rotation={[0, k * 1.05, 0]}>
              <Pipa titik={[[0, 0.12, 0], [0, 0.12, 0.08], [0, 0.0, 0.12], [0, -0.25 - k * 0.05, 0.1 + Math.sin(frame / 40 + k) * 0.01]]} r={0.004} c="#3f6b2c" seg={16} />
              {[0, 1, 2].map((j) => <Bo key={j} p={[0, 0.05 - j * 0.12 - k * 0.02, 0.12]} a={[0.025, 8, 6]} sc={[1, 1.3, 0.3]} c={pilih(DAUN, k * 3 + j)} r={0.8} />)}
            </group>
          ))}
        </group>
      </group>
      {/* ember & alat pel dekat pintu */}
      <group position={[3.7, 0.03, -0.3]}>
        <Cy p={[0, 0.14, 0]} a={[0.16, 0.12, 0.28, 20]} c="#2f9fd1" r={0.5} />
        <To p={[0, 0.28, 0]} rot={[PI / 2, 0, 0]} a={[0.16, 0.008, 6, 20]} c="#2a8ab8" r={0.5} />
        <Cy p={[0, 0.25, 0]} a={[0.15, 0.15, 0.004, 20]} c="#9fc7d6" op={0.6} r={0.05} />
        <Cy p={[0.05, 0.75, 0.02]} rot={[0.05, 0, -0.12]} a={[0.012, 0.012, 1.2, 8]} c="#cfd5d9" m={0.5} r={0.3} />
        {Array.from({ length: 8 }).map((_, k) => <B key={k} p={[Math.cos(k) * 0.05, 0.2, Math.sin(k) * 0.05]} rot={[Math.sin(k) * 0.3, 0, Math.cos(k) * 0.3]} s={[0.02, 0.14, 0.01]} c="#e8e2d0" r={1} />)}
      </group>
      {/* meja makan kecil berisi tudung saji (lapis depan kanan) */}
      <group position={[3.45, 0, 1.6]}>
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], k) => <B key={k} p={[sx * 0.34, 0.36, sz * 0.24]} s={[0.04, 0.72, 0.04]} c={KAYU[k % 6]} r={0.7} />)}
        <B p={[0, 0.12, 0]} s={[0.68, 0.025, 0.02]} c={KAYU[3]} />
        <B p={[0, 0.735, 0]} s={[0.8, 0.03, 0.6]} c={KAYU[2]} r={0.6} />
        {/* taplak kotak-kotak */}
        {Array.from({ length: 48 }).map((_, k) => {
          const ix = k % 8, iz = Math.floor(k / 8);
          return <B key={'tp' + k} p={[-0.35 + ix * 0.1, 0.753, -0.25 + iz * 0.1]} s={[0.1, 0.004, 0.1]} c={(ix + iz) % 2 ? '#d9534f' : '#f6f1e4'} r={1} />;
        })}
        {/* tudung saji anyaman */}
        <group position={[-0.08, 0.755, 0]}>
          <Bo a={[0.24, 28, 14, 0, PI * 2, 0, PI / 2]} sc={[1, 0.62, 1]} c="#d4a85a" r={1} side={THREE.DoubleSide} />
          {[0.03, 0.07, 0.11].map((y, k) => <To key={k} p={[0, y, 0]} rot={[PI / 2, 0, 0]} a={[0.24 * Math.sqrt(1 - (y / 0.149) ** 2) + 0.002, 0.004, 4, 32]} c="#a8783a" r={1} />)}
          {Array.from({ length: 12 }).map((_, k) => <B key={'r' + k} p={[Math.cos(k * PI / 6) * 0.16, 0.1, Math.sin(k * PI / 6) * 0.16]} rot={[0, -k * PI / 6, 0.75]} s={[0.004, 0.18, 0.004]} c="#b8884a" />)}
          <Cy p={[0, 0.16, 0]} a={[0.03, 0.04, 0.03, 12]} c="#a8783a" r={0.9} />
          <To p={[0, 0.2, 0]} a={[0.025, 0.006, 6, 12]} c="#a8783a" r={0.9} />
        </group>
        {/* gelas teh manis */}
        {[[0.24, 0.12], [0.28, -0.1]].map(([x, z], k) => (
          <group key={'gt' + k} position={[x, 0.755, z]}>
            <Cy p={[0, 0.05, 0]} a={[0.03, 0.026, 0.1, 14]} c="#e6f4f8" r={0.05} op={0.35} />
            <Cy p={[0, 0.035, 0]} a={[0.027, 0.024, 0.065, 14]} c="#b5651d" r={0.1} op={0.75} />
          </group>
        ))}
      </group>
      {/* kursi plastik merah */}
      <group position={[3.35, 0, 2.55]} rotation={[0, -0.4, 0]}>
        <Cy p={[0, 0.44, 0]} a={[0.17, 0.17, 0.03, 24]} c="#d63b30" r={0.45} />
        {[0, 1, 2, 3].map((k) => <Cy key={k} p={[Math.cos(k * PI / 2 + 0.78) * 0.13, 0.22, Math.sin(k * PI / 2 + 0.78) * 0.13]} rot={[Math.sin(k * PI / 2 + 0.78) * 0.15, 0, -Math.cos(k * PI / 2 + 0.78) * 0.15]} a={[0.02, 0.026, 0.44, 10]} c="#c7342a" r={0.45} />)}
        <To p={[0, 0.2, 0]} rot={[PI / 2, 0, 0]} a={[0.15, 0.01, 6, 24]} c="#c7342a" r={0.45} />
      </group>
    </group>
  );
};

/* ================= halaman belakang (terlihat lewat jendela) ================= */
const PohonPisang = ({ p, frame, i }) => (
  <group position={p}>
    <Cy p={[0, 1.1, 0]} a={[0.1, 0.16, 2.2, 14]} c="#7d8f4a" r={0.9} />
    {[0.4, 0.9, 1.5].map((y, k) => <B key={k} p={[0.09, y, 0.05]} rot={[0, k, 0.1]} s={[0.02, 0.4, 0.08]} c="#8a6a3a" r={1} />)}
    {Array.from({ length: 8 }).map((_, k) => {
      const a = (k / 8) * PI * 2 + i;
      const ay = Math.sin(frame / 35 + k + i) * 0.06;
      return (
        <group key={k} position={[0, 2.15, 0]} rotation={[0, a, 0.9 + (k % 3) * 0.25 + ay]}>
          <B p={[0, 0.65, 0]} s={[0.3, 1.3, 0.015]} c={pilih(DAUN, k + i * 10)} r={0.85} />
          <B p={[0, 0.65, 0.01]} s={[0.025, 1.3, 0.01]} c="#a9c27a" r={0.9} />
          {k % 3 === 0 ? <B p={[0.12, 0.9, 0]} s={[0.08, 0.2, 0.016]} c="#9a8a4a" r={1} /> : null}
        </group>
      );
    })}
    {/* tandan pisang & jantung */}
    <group position={[0.15, 1.75, 0.1]}>
      {Array.from({ length: 10 }).map((_, k) => <Cy key={k} p={[Math.cos(k) * 0.07, -k * 0.035, Math.sin(k) * 0.07]} rot={[0, 0, 0.6]} a={[0.02, 0.015, 0.14, 8]} c="#7fae3a" r={0.6} />)}
      <Ko p={[0.02, -0.5, 0]} rot={[PI, 0, 0]} a={[0.06, 0.18, 10]} c="#7a2a3a" r={0.6} />
    </group>
  </group>
);

const PohonKelapa = ({ p, h, frame, i }) => {
  const lengkung = 0.6 + acak(i) * 0.8;
  const puncak = [lengkung, h, 0];
  return (
    <group position={p}>
      <Pipa titik={[[0, 0, 0], [lengkung * 0.2, h * 0.35, 0], [lengkung * 0.6, h * 0.7, 0], puncak]} r={0.14} seg={24} c="#8c7a62" />
      {Array.from({ length: 9 }).map((_, k) => {
        const a = (k / 9) * PI * 2;
        const ay = Math.sin(frame / 40 + k + i) * 0.05;
        return (
          <group key={k} position={puncak} rotation={[0, a, 1.0 + ay + (k % 2) * 0.25]}>
            <B p={[0, 1.2, 0]} s={[0.05, 2.4, 0.05]} c="#5c7a33" r={0.9} />
            {[0.5, 0.9, 1.3, 1.7, 2.1].map((y, j) => <B key={j} p={[0, y, 0]} rot={[0, 0, 0]} s={[0.55 - j * 0.07, 0.12, 0.012]} c={pilih(DAUN, k * 7 + j + i)} r={0.9} />)}
          </group>
        );
      })}
      {[0, 1, 2].map((k) => <Bo key={'kl' + k} p={[puncak[0] + Math.cos(k * 2) * 0.15, h - 0.15, Math.sin(k * 2) * 0.15]} a={[0.11, 12, 10]} c="#6b8a2a" r={0.6} />)}
    </group>
  );
};

const Rumah = ({ p, w, d, h, warna, seed }) => {
  const sudut = 0.52, L = (d / 2 + 0.45) / Math.cos(sudut), ry = h + Math.tan(sudut) * (d / 2 + 0.45) - 0.25;
  const nBaris = Math.ceil(L / 0.3), nKolom = Math.ceil((w + 0.8) / 0.3);
  const genteng = [];
  for (let i = 0; i < nBaris; i++) {
    for (let j = 0; j < nKolom; j++) {
      const n = seed * 1000 + i * 50 + j;
      genteng.push(<B key={n} p={[-(w + 0.8) / 2 + 0.15 + j * 0.3, (i % 2) * 0.01, i * 0.3 + 0.15]} rot={[0.06, 0, 0]} s={[0.29, 0.06, 0.32]} c={pilih(GENTENG, n)} r={0.8} />);
    }
  }
  return (
    <group position={p}>
      <B p={[0, h / 2, 0]} s={[w, h, d]} c={warna} r={0.95} />
      <B p={[0, 0.2, d / 2 + 0.01]} s={[w + 0.02, 0.4, 0.02]} c="#7d7469" r={0.9} />
      {/* jendela & pintu */}
      {[-w / 3, w / 3].map((x, k) => (
        <group key={k} position={[x, h * 0.55, d / 2 + 0.02]}>
          <B s={[0.9, 0.9, 0.04]} c={KAYU[k + 1]} r={0.7} />
          <B p={[0, 0, 0.02]} s={[0.74, 0.74, 0.01]} c="#3b4f5e" r={0.2} m={0.2} />
          <B p={[0, 0, 0.03]} s={[0.04, 0.74, 0.01]} c={KAYU[k + 1]} />
        </group>
      ))}
      <B p={[0, 0.95, d / 2 + 0.02]} s={[0.9, 1.9, 0.05]} c={KAYU[seed % 6]} r={0.7} />
      {/* talang & lisplang */}
      <B p={[0, h + 0.02, d / 2 + 0.42]} s={[w + 0.8, 0.12, 0.03]} c="#f1ece0" r={0.8} />
      {/* atap genteng: sisi depan bergenteng satu-satu, sisi belakang lebih sederhana */}
      <group position={[0, ry, 0]} rotation={[sudut, 0, 0]}>{genteng}</group>
      <group position={[0, ry, 0]} rotation={[-sudut, 0, 0]}>
        <B p={[0, 0, -L / 2]} s={[w + 0.8, 0.06, L]} c={GENTENG[seed % 5]} r={0.85} />
      </group>
      <Cy p={[0, ry + 0.05, 0]} rot={[0, 0, PI / 2]} a={[0.09, 0.09, w + 0.85, 10]} c="#8e3a20" r={0.8} />
      {/* antena TV */}
      <Cy p={[w / 3, ry + 0.6, 0]} a={[0.015, 0.015, 1.2, 6]} c="#9aa3a8" m={0.6} />
      {[0, 1, 2].map((k) => <Cy key={'an' + k} p={[w / 3, ry + 0.8 + k * 0.15, 0]} rot={[PI / 2, 0, 0]} a={[0.01, 0.01, 0.6 - k * 0.12, 6]} c="#9aa3a8" m={0.6} />)}
    </group>
  );
};

const Halaman = ({ frame, malam }) => {
  const burung = [0, 1, 2].map((k) => {
    const u = ((frame / 260 + k * 0.13) % 1);
    const kepak = Math.sin(frame * 0.5 + k * 2) * 0.5;
    return (
      <group key={'br' + k} position={[-9 + u * 18, 5 + k * 0.3 + Math.sin(frame / 20 + k) * 0.15, -18 - k]}>
        <B p={[-0.1, 0, 0]} rot={[0, 0, 0.3 + kepak]} s={[0.22, 0.02, 0.04]} c="#2f3a44" />
        <B p={[0.1, 0, 0]} rot={[0, 0, -0.3 - kepak]} s={[0.22, 0.02, 0.04]} c="#2f3a44" />
      </group>
    );
  });
  return (
    <group>
      {/* rumput halaman */}
      <B p={[0, 0.0, -14.3]} s={[40, 0.02, 21.6]} c="#7a9a4c" r={1} />
      {Array.from({ length: 40 }).map((_, k) => (
        <Cy key={'rp' + k} p={[(acak(k) - 0.5) * 18, 0.012, -5 - acak(k + 40) * 15]} a={[0.3 + acak(k + 80) * 0.6, 0.3 + acak(k + 80) * 0.6, 0.006, 10]} c={pilih(['#6b8c40', '#86a957', '#5f7f38', '#8fae5c'], k)} r={1} />
      ))}
      {/* teras belakang semen + selokan */}
      <B p={[0, 0.02, -3.95]} s={[9, 0.04, 1.0]} c="#a6a29a" r={0.95} />
      <B p={[0, 0.0, -4.55]} s={[9, 0.05, 0.22]} c="#4b4a44" r={1} />
      {/* gentong air & ember di teras */}
      <group position={[-1.9, 0.04, -3.9]}>
        <Bubut prof={[[0, 0], [0.18, 0], [0.26, 0.15], [0.28, 0.32], [0.22, 0.5], [0.2, 0.55], [0.22, 0.57]]} c="#9b5a35" r={0.9} />
        <Cy p={[0, 0.53, 0]} a={[0.2, 0.2, 0.01, 20]} c="#6f8fa0" r={0.1} op={0.7} />
        <Cy p={[0.15, 0.58, 0.05]} rot={[0, 0, 0.3]} a={[0.06, 0.05, 0.04, 14]} c="#3d72b8" r={0.5} />
      </group>
      <group position={[1.6, 0.04, -3.95]}>
        <Cy p={[0, 0.13, 0]} a={[0.16, 0.12, 0.26, 20]} c="#2f8fd1" r={0.5} />
        <To p={[0, 0.27, 0]} a={[0.15, 0.006, 6, 20, PI]} c="#2b2b2b" />
      </group>
      {/* jemuran: tiang bambu, tali, pakaian berkibar */}
      {[-2.6, 2.6].map((x, k) => <Cy key={'tj' + k} p={[x, 1.0, -6.2]} a={[0.035, 0.04, 2.0, 10]} c="#c2a35a" r={0.8} />)}
      <Pipa titik={[[-2.6, 1.85, -6.2], [-1.3, 1.75, -6.2], [0, 1.72, -6.2], [1.3, 1.75, -6.2], [2.6, 1.85, -6.2]]} r={0.006} c="#e8e8e0" />
      {[
        { x: -1.9, w: 0.55, h: 0.6, c: '#3d72b8', jenis: 'baju' },
        { x: -1.1, w: 0.5, h: 0.9, c: '#9b3b56', jenis: 'sarung' },
        { x: -0.4, w: 0.45, h: 0.5, c: '#f2c14e', jenis: 'handuk' },
        { x: 0.3, w: 0.5, h: 0.55, c: '#f6f6f2', jenis: 'baju' },
        { x: 1.0, w: 0.3, h: 0.5, c: '#2f4f7a', jenis: 'celana' },
        { x: 1.7, w: 0.4, h: 0.4, c: '#d9534f', jenis: 'handuk' },
      ].map((b, k) => {
        const ayun = Math.sin(frame / 18 + k * 1.3) * 0.15;
        return (
          <group key={'kn' + k} position={[b.x, 1.73, -6.2]} rotation={[ayun, 0, Math.sin(frame / 27 + k) * 0.03]}>
            <B p={[0, -b.h / 2, 0]} s={[b.w, b.h, 0.015]} c={b.c} r={1} />
            {b.jenis === 'baju' ? [-1, 1].map((s) => <B key={s} p={[s * (b.w / 2 + 0.08), -0.1, 0]} rot={[0, 0, s * 0.5]} s={[0.18, 0.15, 0.015]} c={b.c} r={1} />) : null}
            {b.jenis === 'sarung' ? [0.15, 0.35, 0.55, 0.75].map((y, j) => <B key={j} p={[0, -y, 0.009]} s={[b.w, 0.04, 0.004]} c="#e0b23c" r={1} />) : null}
            {b.jenis === 'celana' ? <B p={[0, -b.h * 0.7, 0.009]} s={[0.02, b.h * 0.6, 0.004]} c="#1d3354" /> : null}
            {[-b.w / 3, b.w / 3].map((x, j) => <B key={'jp' + j} p={[x, 0, 0.01]} s={[0.015, 0.06, 0.02]} c={j ? '#e84a3c' : '#4a90d9'} />)}
          </group>
        );
      })}
      <PohonPisang p={[-3.6, 0, -6.8]} frame={frame} i={1} />
      <PohonPisang p={[-5.2, 0, -8.0]} frame={frame} i={4} />
      {/* pohon pepaya */}
      <group position={[3.4, 0, -7.2]}>
        <Cy p={[0, 1.4, 0]} a={[0.06, 0.1, 2.8, 10]} c="#9a9a7a" r={0.9} />
        {Array.from({ length: 7 }).map((_, k) => (
          <group key={k} position={[0, 2.8, 0]} rotation={[0, (k / 7) * PI * 2, 1.0 + Math.sin(frame / 33 + k) * 0.05]}>
            <Cy p={[0, 0.35, 0]} a={[0.012, 0.012, 0.7, 6]} c="#8aa04a" />
            <Bo p={[0, 0.75, 0]} a={[0.22, 10, 8]} sc={[1, 0.25, 1]} c={pilih(DAUN, k + 30)} r={0.85} />
          </group>
        ))}
        {[0, 1, 2, 3].map((k) => <Bo key={'pp' + k} p={[Math.cos(k * 1.6) * 0.1, 2.55 - (k % 2) * 0.12, Math.sin(k * 1.6) * 0.1]} a={[0.07, 12, 10]} sc={[1, 1.5, 1]} c={k === 0 ? '#e8a13a' : '#5e8a2e'} r={0.6} />)}
      </group>
      {/* pagar bambu */}
      <group position={[0, 0, -9.5]}>
        {Array.from({ length: 140 }).map((_, k) => {
          const h = 1.5 + acak(k) * 0.25;
          return <Cy key={k} p={[-10 + k * 0.143, h / 2, (k % 2) * 0.03]} a={[0.035, 0.04, h, 8]} c={pilih(['#c2a35a', '#b39250', '#cdb06a', '#a8884a'], k)} r={0.85} />;
        })}
        {[0.4, 1.2].map((y, k) => <Cy key={'rl' + k} p={[0, y, 0.06]} rot={[0, 0, PI / 2]} a={[0.03, 0.03, 20, 8]} c="#9a7d42" r={0.85} />)}
      </group>
      {/* rumah tetangga */}
      <Rumah p={[-5.5, 0, -18]} w={6} d={5} h={2.8} warna="#e8dcc0" seed={1} />
      <Rumah p={[5.0, 0, -19]} w={5} d={4.5} h={2.7} warna="#d6e2d0" seed={2} />
      <Rumah p={[12.5, 0, -20.5]} w={6} d={5} h={2.8} warna="#efd9c2" seed={3} />
      <Rumah p={[-13, 0, -20.5]} w={5.5} d={5} h={2.8} warna="#dfe3e8" seed={4} />
      {/* kelapa & pohon jauh */}
      <PohonKelapa p={[0.3, 0, -15]} h={7} frame={frame} i={2} />
      <PohonKelapa p={[-9.5, 0, -16]} h={8} frame={frame} i={5} />
      <PohonKelapa p={[9, 0, -15.5]} h={7.5} frame={frame} i={7} />
      {Array.from({ length: 10 }).map((_, k) => (
        <Bo key={'ph' + k} p={[-16 + k * 3.5 + acak(k) * 1.5, 1.6 + acak(k + 3), -21.5 - acak(k + 6) * 2]} a={[1.6 + acak(k + 9), 14, 10]} sc={[1.3, 0.9, 1]} c={pilih(['#5d7f48', '#6c8c55', '#527243'], k)} r={1} />
      ))}
      {/* gunung di kejauhan */}
      <Ko p={[-6, 3.2, -25]} a={[11, 6.4, 6]} c="#7f9bb0" r={1} />
      <Ko p={[7, 2.4, -24.5]} a={[9, 4.8, 6]} c="#90a9bc" r={1} />
      {/* matahari pagi rendah */}
      {malam ? null : (
        <group position={[-3.5, 4.6, -24]}>
          <Cy rot={[PI / 2, 0, 0]} a={[0.7, 0.7, 0.05, 32]} c="#fff1c2" e="#ffd27a" ei={2.2} r={1} />
          <Cy p={[0, 0, -0.05]} rot={[PI / 2, 0, 0]} a={[1.3 + Math.sin(frame / 30) * 0.05, 1.3, 0.02, 32]} c="#ffe3a0" e="#ffcf70" ei={1} op={0.35} />
        </group>
      )}
      {burung}
    </group>
  );
};

/* ================= komponen utama ================= */
export default function DapurRumah(props) {
  const frame = props.frame || 0;
  const fps = props.fps || 30;
  const malam = !!props.malam;
  return (
    <group>
      <Lantai />
      <Dinding malam={malam} />
      <Jendela frame={frame} malam={malam} />
      <MejaDapur frame={frame} />
      <Kompor frame={frame} />
      <BakCuci frame={frame} />
      <RakPiring />
      <KabinetGantung x0={-3.95} x1={-1.55} n={3} seed={0} />
      <KabinetGantung x0={0.75} x1={1.9} n={2} seed={2} />
      <AlatGantung frame={frame} />
      <BarangMeja />
      <KipasHisap frame={frame} />
      <Kalender frame={frame} />
      <Kulkas frame={frame} />
      <TempatSampah />
      <SisiKiri frame={frame} fps={fps} />
      <SisiKanan frame={frame} />
      <Halaman frame={frame} malam={malam} />

      {/* cahaya: matahari pagi masuk dari jendela + pantulan hangat di dalam ruangan */}
      <ambientLight intensity={malam ? 0.25 : 0.38} color={malam ? '#b8c8e8' : '#fff4e2'} />
      {malam ? null : <directionalLight position={[-4, 7, -14]} intensity={1.1} color="#ffd9a0" />}
      <pointLight position={[-0.2, 1.8, -2.4]} intensity={malam ? 0.2 : 1.6} distance={5.5} decay={1.6} color="#ffd9a0" />
      <pointLight position={[-0.2, 0.6, -0.3]} intensity={malam ? 0 : 0.7} distance={3.5} decay={1.8} color="#ffe9c0" />
      <pointLight position={[-2.7, 1.1, -2.6]} intensity={0.25} distance={1.2} color="#6fa0ff" />
    </group>
  );
}
