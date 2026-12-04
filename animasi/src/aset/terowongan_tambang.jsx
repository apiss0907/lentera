import React from 'react';

export const meta = {
  nama: 'terowongan_tambang',
  jenis: 'latar',
  keterangan: 'terowongan tambang tua: dinding batu kasar, rangka kayu penyangga, rel lori, lentera berkedip, urat emas, lori berisi bijih',
  ukuran: 30,
  nuansaTokoh: '#ffc68c',   // warna cahaya yang mewarnai tokoh 2D di gaya Hibrida
  langit: '#120d0a',   // latar tertutup: warna langit/kabut diganti gelap
};

// acak berbenih (deterministik)
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const M = ({ c, r = 0.9, m = 0, e, ei = 1 }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0} />
);
const BATU = ['#4a3b30', '#5a4636', '#3d3129', '#64503d', '#544438', '#463a33'];
const KAYU = ['#6b4a2b', '#5a3d22', '#7a5733', '#4d3520'];

/* ---------- batu dinding/atap: banyak bongkahan tak beraturan ---------- */
const Bongkah = ({ i, p, s }) => {
  const r = [acak(i) * 3, acak(i + 1) * 3, acak(i + 2) * 3];
  return (
    <mesh position={p} rotation={r} scale={[s * (0.8 + acak(i + 3) * 0.6), s * (0.7 + acak(i + 4) * 0.5), s * (0.8 + acak(i + 5) * 0.5)]}>
      <dodecahedronGeometry args={[1, 0]} />
      <M c={BATU[Math.floor(acak(i + 6) * BATU.length)]} r={0.95} />
    </mesh>
  );
};

const DindingBatu = () => {
  const b = [];
  let n = 0;
  // dua dinding samping + lengkung atap, dari dekat kamera sampai jauh
  for (let z = 3.4; z > -34; z -= 1.6) {
    for (let k = 0; k <= 10; k++) {
      const a = (k / 10) * Math.PI;                     // 0 = kanan bawah, PI = kiri bawah
      const rx = 4.6 + acak(n) * 0.5, ry = 4.2 + acak(n + 1) * 0.4;
      const x = Math.cos(a) * rx, y = Math.sin(a) * ry - 0.2;
      if (y > 2.4 && z > -2.5) { n++; continue; }   // mulut terowongan: atap mulai agak ke dalam supaya kamera tinggi tidak tertutup
      b.push(<Bongkah key={n} i={n * 7} p={[x, Math.max(-0.3, y), z + acak(n + 2) * 0.8]} s={0.9 + acak(n + 3) * 0.6} />);
      n++;
    }
  }
  return <group>{b}</group>;
};

/* ---------- rangka kayu penyangga ---------- */
const Rangka = ({ z, i, frame }) => {
  const kayu = KAYU[i % KAYU.length];
  const tiang = (x) => (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 1.75, 0]} rotation={[0, 0, (acak(i + x) - 0.5) * 0.04]}><boxGeometry args={[0.32, 3.5, 0.32]} /><M c={kayu} /></mesh>
      {/* serat & retak kayu */}
      {[0.6, 1.5, 2.6].map((y, j) => <mesh key={j} position={[0, y, 0.165]}><boxGeometry args={[0.04, 0.5 + acak(i + j) * 0.4, 0.01]} /><M c="#3a2716" /></mesh>)}
      {/* alas batu */}
      <mesh position={[0, 0.08, 0]}><boxGeometry args={[0.5, 0.16, 0.5]} /><M c="#5d544b" /></mesh>
      {/* pelat besi + baut */}
      <mesh position={[0, 3.2, 0.17]}><boxGeometry args={[0.36, 0.3, 0.02]} /><M c="#4b4f55" r={0.5} m={0.7} /></mesh>
      {[-0.1, 0.1].map((dx) => [3.12, 3.28].map((dy) => (
        <mesh key={dx + '' + dy} position={[dx, dy, 0.185]}><sphereGeometry args={[0.025, 8, 6]} /><M c="#8a8f96" r={0.3} m={0.9} /></mesh>
      )))}
    </group>
  );
  return (
    <group position={[0, 0, z]}>
      {tiang(-3.3)}{tiang(3.3)}
      {/* balok atas + sabuk */}
      <mesh position={[0, 3.62, 0]}><boxGeometry args={[7.2, 0.36, 0.38]} /><M c={kayu} /></mesh>
      <mesh position={[0, 3.62, 0.2]}><boxGeometry args={[7.0, 0.06, 0.02]} /><M c="#3a2716" /></mesh>
      {/* penyangga miring */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 2.75, 3.05, 0]} rotation={[0, 0, s * 0.8]}><boxGeometry args={[0.18, 1.3, 0.18]} /><M c={KAYU[(i + 1) % 4]} /></mesh>
      ))}
      {/* papan atap di atas balok */}
      {[-2.4, -1.2, 0, 1.2, 2.4].map((x, j) => (
        <mesh key={j} position={[x, 3.85, 0]} rotation={[0, 0, (acak(i * 5 + j) - 0.5) * 0.05]}><boxGeometry args={[1.1, 0.08, 1.4]} /><M c={KAYU[(i + j) % 4]} /></mesh>
      ))}
      {/* kabel lentera melintang + lentera gantung */}
      <Lentera x={(i % 2 ? -1 : 1) * 1.6} frame={frame} i={i} />
    </group>
  );
};

const Lentera = ({ x, frame, i }) => {
  const kedip = 0.75 + 0.25 * Math.sin(frame * 0.55 + i * 2.1) * Math.sin(frame * 0.23 + i);
  const ayun = Math.sin(frame / 20 + i) * 0.06;
  return (
    <group position={[x, 3.44, 0.05]} rotation={[0, 0, ayun]}>
      <mesh position={[0, -0.18, 0]}><cylinderGeometry args={[0.008, 0.008, 0.36, 6]} /><M c="#222" /></mesh>
      <group position={[0, -0.5, 0]}>
        <mesh position={[0, 0.17, 0]}><coneGeometry args={[0.13, 0.12, 12]} /><M c="#2e2b28" r={0.5} m={0.6} /></mesh>
        <mesh><cylinderGeometry args={[0.09, 0.09, 0.24, 12, 1, true]} /><M c="#ffe2a0" e="#ffb347" ei={1.6 * kedip} r={0.3} /></mesh>
        <mesh><sphereGeometry args={[0.05, 10, 8]} /><M c="#fff2c4" e="#ffcf66" ei={3 * kedip} /></mesh>
        {[0, 1, 2, 3].map((k) => (
          <mesh key={k} position={[Math.cos(k * 1.57) * 0.095, 0, Math.sin(k * 1.57) * 0.095]}><boxGeometry args={[0.015, 0.26, 0.015]} /><M c="#2e2b28" m={0.6} r={0.5} /></mesh>
        ))}
        <mesh position={[0, -0.14, 0]}><cylinderGeometry args={[0.11, 0.1, 0.04, 12]} /><M c="#2e2b28" r={0.5} m={0.6} /></mesh>
      </group>
      <pointLight position={[0, -0.5, 0.2]} intensity={2.2 * kedip} distance={7} decay={1.8} color="#ffb860" />
    </group>
  );
};

/* ---------- rel lori ---------- */
const Rel = () => {
  const bantalan = [];
  for (let z = 7, j = 0; z > -32; z -= 0.75, j++) {
    bantalan.push(
      <mesh key={j} position={[(acak(j) - 0.5) * 0.06, 0.05, z]} rotation={[0, (acak(j + 9) - 0.5) * 0.08, 0]}>
        <boxGeometry args={[1.5, 0.1, 0.24]} /><M c={KAYU[j % 4]} />
      </mesh>
    );
  }
  return (
    <group>
      {bantalan}
      {[-0.5, 0.5].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.15, -12.5]}><boxGeometry args={[0.07, 0.1, 39]} /><M c="#6e6a66" r={0.35} m={0.85} /></mesh>
          <mesh position={[x, 0.205, -12.5]}><boxGeometry args={[0.1, 0.02, 39]} /><M c="#a9a39c" r={0.25} m={0.9} /></mesh>
        </group>
      ))}
    </group>
  );
};

/* ---------- lori berisi bijih ---------- */
const Lori = ({ z, frame }) => (
  <group position={[0, 0.2, z]}>
    <mesh position={[0, 0.55, 0]}><boxGeometry args={[1.3, 0.7, 1.7]} /><M c="#5b5f63" r={0.55} m={0.7} /></mesh>
    <mesh position={[0, 0.92, 0]}><boxGeometry args={[1.38, 0.06, 1.78]} /><M c="#3d4044" r={0.5} m={0.8} /></mesh>
    {[-0.5, 0, 0.5].map((dz) => <mesh key={dz} position={[0.66, 0.55, dz]}><boxGeometry args={[0.02, 0.62, 0.06]} /><M c="#3d4044" m={0.8} r={0.5} /></mesh>)}
    {[-0.5, 0.5].map((x) => [-0.55, 0.55].map((dz) => (
      <group key={x + '' + dz} position={[x, 0.12, dz]} rotation={[frame * 0.0, 0, Math.PI / 2]}>
        <mesh><cylinderGeometry args={[0.17, 0.17, 0.08, 16]} /><M c="#2a2c2f" m={0.8} r={0.4} /></mesh>
        <mesh><cylinderGeometry args={[0.05, 0.05, 0.1, 8]} /><M c="#8a8f96" m={0.9} r={0.3} /></mesh>
      </group>
    )))}
    {/* tumpukan bijih + kilau emas */}
    {Array.from({ length: 12 }).map((_, k) => (
      <mesh key={k} position={[(acak(k) - 0.5) * 1.0, 1.0 + acak(k + 3) * 0.18, (acak(k + 7) - 0.5) * 1.4]} rotation={[acak(k) * 3, acak(k + 1) * 3, 0]}>
        <dodecahedronGeometry args={[0.16 + acak(k + 2) * 0.1, 0]} />
        {k % 4 === 0 ? <M c="#e8b830" e="#a87a10" ei={0.5} r={0.3} m={0.8} /> : <M c={BATU[k % 6]} />}
      </mesh>
    ))}
  </group>
);

/* ---------- urat emas di dinding ---------- */
const UratEmas = ({ x, y, z, frame, i }) => (
  <group position={[x, y, z]} rotation={[0, x < 0 ? 0.5 : -0.5, 0]}>
    {Array.from({ length: 9 }).map((_, k) => (
      <mesh key={k} position={[0, Math.sin(k * 0.9) * 0.25, k * 0.22 - 0.9]} rotation={[acak(i + k), acak(i + k + 1), 0]}>
        <octahedronGeometry args={[0.07 + acak(i + k + 2) * 0.06, 0]} />
        <M c="#f2c440" e="#ffb000" ei={0.4 + 0.3 * Math.max(0, Math.sin(frame / 9 + k))} r={0.25} m={0.9} />
      </mesh>
    ))}
  </group>
);

/* ---------- barang pendukung ---------- */
const Tong = ({ p, c = '#6b4a2b' }) => (
  <group position={p}>
    <mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.36, 0.33, 0.9, 16]} /><M c={c} /></mesh>
    {[0.12, 0.45, 0.78].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.355, 0.02, 6, 20]} /><M c="#3b3d40" m={0.8} r={0.4} /></mesh>)}
    <mesh position={[0, 0.905, 0]}><cylinderGeometry args={[0.34, 0.34, 0.02, 16]} /><M c="#4d3520" /></mesh>
  </group>
);
const Peti = ({ p, r = 0, s = 1 }) => (
  <group position={p} rotation={[0, r, 0]} scale={s}>
    <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.8, 0.6, 0.6]} /><M c="#8a6a42" /></mesh>
    {[-0.36, 0.36].map((x) => <mesh key={x} position={[x, 0.3, 0.305]}><boxGeometry args={[0.07, 0.6, 0.02]} /><M c="#5a4028" /></mesh>)}
    {[0.05, 0.3, 0.55].map((y) => <mesh key={y} position={[0, y, 0.305]}><boxGeometry args={[0.8, 0.06, 0.02]} /><M c="#5a4028" /></mesh>)}
    <mesh position={[0, 0.3, 0.31]} rotation={[0, 0, 0.64]}><boxGeometry args={[0.95, 0.06, 0.02]} /><M c="#5a4028" /></mesh>
  </group>
);
const Beliung = ({ p, r }) => (
  <group position={p} rotation={r}>
    <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.025, 0.03, 1.0, 8]} /><M c="#7a5733" /></mesh>
    <mesh position={[0, 1.0, 0]} rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[0.04, 0.7, 8]} /><M c="#6e7378" m={0.8} r={0.4} /></mesh>
  </group>
);
const Sekop = ({ p, r }) => (
  <group position={p} rotation={r}>
    <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.022, 0.022, 1.1, 8]} /><M c="#7a5733" /></mesh>
    <mesh position={[0, 0.05, 0]}><boxGeometry args={[0.22, 0.28, 0.02]} /><M c="#6e7378" m={0.8} r={0.4} /></mesh>
  </group>
);

export default function TerowonganTambang({ frame = 0 }) {
  const kerikil = Array.from({ length: 70 }).map((_, k) => {
    const x = (acak(k) - 0.5) * 8, z = 6 - acak(k + 50) * 36;
    if (Math.abs(x) < 3 && z > -1.5 && z < 2.5) return null;   // area tokoh tetap bersih
    return (
      <mesh key={k} position={[x, 0.03, z]} rotation={[acak(k) * 3, acak(k + 1) * 3, 0]}>
        <dodecahedronGeometry args={[0.04 + acak(k + 2) * 0.09, 0]} /><M c={BATU[k % 6]} />
      </mesh>
    );
  });
  const debu = Array.from({ length: 14 }).map((_, k) => {
    const t = (frame / 240 + acak(k)) % 1;
    return (
      <mesh key={k} position={[(acak(k + 3) - 0.5) * 5, 0.6 + t * 2.6, -2 - acak(k + 8) * 10]}>
        <sphereGeometry args={[0.018, 6, 4]} /><M c="#ffd9a0" e="#ffb860" ei={0.6 * Math.sin(t * Math.PI)} />
      </mesh>
    );
  });
  return (
    <group>
      {/* lantai tanah + jalur lebih gelap di rel */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -12]}><planeGeometry args={[40, 50]} /><M c="#5a4a3c" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -12]}><planeGeometry args={[2.2, 40]} /><M c="#43372d" /></mesh>
      {/* genangan air */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.3, 0.012, -3.5]}><circleGeometry args={[0.45, 20]} /><M c="#6b7480" r={0.12} m={0} /></mesh>
      {kerikil}
      <Rel />
      <DindingBatu />
      {[-0.8, -4.2, -7.6, -11, -14.4, -17.8, -21.2, -24.6].map((z, i) => <Rangka key={i} z={z} i={i} frame={frame} />)}
      <UratEmas x={-4.0} y={1.6} z={-5.5} frame={frame} i={3} />
      <UratEmas x={3.9} y={2.3} z={-9.5} frame={frame} i={11} />
      <UratEmas x={-3.8} y={0.9} z={-14} frame={frame} i={23} />
      <Lori z={-9} frame={frame} />
      <Tong p={[-3.0, 0, -2.6]} />
      <Tong p={[-2.4, 0, -3.3]} c="#5a3d22" />
      <Peti p={[3.0, 0, -2.3]} r={-0.3} />
      <Peti p={[2.7, 0.6, -2.4]} r={-0.1} s={0.8} />
      <Peti p={[-2.9, 0, -7.2]} r={0.4} />
      <Beliung p={[3.45, 0, -4.6]} r={[0.25, 0, -0.18]} />
      <Sekop p={[-3.45, 0, -4.9]} r={[0.2, 0, 0.2]} />
      {debu}
      {/* ujung terowongan gelap + cahaya kecil jauh */}
      <mesh position={[0, 2, -31]}><planeGeometry args={[12, 8]} /><M c="#0d0a08" /></mesh>
      <mesh position={[0.4, 1.4, -30.5]}><sphereGeometry args={[0.12, 10, 8]} /><M c="#ffd27a" e="#ffb347" ei={2} /></mesh>
      <ambientLight intensity={0.15} color="#ffcf9a" />
    </group>
  );
}
