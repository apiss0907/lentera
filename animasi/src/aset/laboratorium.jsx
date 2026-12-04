import React from 'react';

export const meta = {
  nama: 'laboratorium',
  jenis: 'latar',
  keterangan: 'laboratorium sains: meja kerja panjang berisi labu & tabung reaksi berwarna yang menggelegak, mikroskop, rak botol, papan rumus, lemari asam, lampu neon, poster tabel periodik',
  ukuran: 30,
  langit: '#1c2328',
  nuansaTokoh: '#e6f4ff',
};

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const M = ({ c, r = 0.6, m = 0, e, ei = 1, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} />
);
const CAIRAN = ['#4fc3f7', '#81c784', '#ffb74d', '#e57373', '#ba68c8', '#fff176'];

const Labu = ({ p, c, frame, i, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.12, 0]}><sphereGeometry args={[0.13, 16, 12]} /><M c="#dff3ff" r={0.05} op={0.35} /></mesh>
    <mesh position={[0, 0.1, 0]}><sphereGeometry args={[0.11, 16, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55]} /><M c={c} e={c} ei={0.35} r={0.2} /></mesh>
    <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.035, 0.04, 0.18, 12]} /><M c="#dff3ff" r={0.05} op={0.35} /></mesh>
    {[0, 1, 2].map((k) => {
      const t = ((frame / 40 + k / 3 + acak(i)) % 1);
      return <mesh key={k} position={[Math.sin(k * 2 + frame / 9) * 0.02, 0.2 + t * 0.35, 0]}><sphereGeometry args={[0.018 * (1 - t * 0.5), 8, 6]} /><M c={c} op={0.8 * (1 - t)} /></mesh>;
    })}
  </group>
);

const RakTabung = ({ p, i }) => (
  <group position={p}>
    <mesh position={[0, 0.06, 0]}><boxGeometry args={[0.5, 0.03, 0.14]} /><M c="#8d9ba3" m={0.6} r={0.4} /></mesh>
    <mesh position={[0, 0.16, 0]}><boxGeometry args={[0.5, 0.03, 0.14]} /><M c="#8d9ba3" m={0.6} r={0.4} /></mesh>
    {[-0.18, -0.06, 0.06, 0.18].map((x, k) => (
      <group key={k} position={[x, 0.17, 0]}>
        <mesh><cylinderGeometry args={[0.022, 0.022, 0.24, 10]} /><M c="#e8f6ff" r={0.05} op={0.4} /></mesh>
        <mesh position={[0, -0.05, 0]}><cylinderGeometry args={[0.019, 0.019, 0.12, 10]} /><M c={CAIRAN[(i + k) % 6]} e={CAIRAN[(i + k) % 6]} ei={0.25} /></mesh>
      </group>
    ))}
  </group>
);

const Mikroskop = ({ p }) => (
  <group position={p} rotation={[0, -0.5, 0]}>
    <mesh position={[0, 0.03, 0]}><boxGeometry args={[0.22, 0.05, 0.3]} /><M c="#2d3a44" r={0.4} m={0.3} /></mesh>
    <mesh position={[0, 0.2, -0.1]} rotation={[0.25, 0, 0]}><boxGeometry args={[0.06, 0.34, 0.06]} /><M c="#e9edf0" r={0.35} /></mesh>
    <mesh position={[0, 0.36, -0.02]} rotation={[-0.5, 0, 0]}><cylinderGeometry args={[0.03, 0.035, 0.22, 14]} /><M c="#e9edf0" r={0.35} /></mesh>
    <mesh position={[0, 0.46, -0.08]} rotation={[-0.5, 0, 0]}><cylinderGeometry args={[0.02, 0.02, 0.08, 12]} /><M c="#2d3a44" /></mesh>
    <mesh position={[0, 0.13, 0.03]}><boxGeometry args={[0.14, 0.015, 0.12]} /><M c="#2d3a44" /></mesh>
  </group>
);

const MejaKerja = ({ z, frame, i }) => (
  <group position={[0, 0, z]}>
    <mesh position={[0, 0.92, 0]}><boxGeometry args={[5.2, 0.08, 1.0]} /><M c="#2f3a40" r={0.3} /></mesh>
    <mesh position={[0, 0.5, 0]}><boxGeometry args={[5.0, 0.8, 0.9]} /><M c="#d9dee2" r={0.5} /></mesh>
    {[-2, -1, 0, 1, 2].map((x) => (
      <group key={x}>
        <mesh position={[x * 0.98, 0.5, 0.455]}><boxGeometry args={[0.9, 0.74, 0.02]} /><M c="#c9d0d5" r={0.5} /></mesh>
        <mesh position={[x * 0.98, 0.72, 0.47]}><boxGeometry args={[0.3, 0.04, 0.03]} /><M c="#8d9ba3" m={0.7} r={0.3} /></mesh>
      </group>
    ))}
    <Labu p={[-2.0, 0.96, 0]} c={CAIRAN[i % 6]} frame={frame} i={i} />
    <Labu p={[-1.55, 0.96, 0.15]} c={CAIRAN[(i + 2) % 6]} frame={frame} i={i + 3} s={0.8} />
    <RakTabung p={[-0.6, 0.96, -0.1]} i={i} />
    <Mikroskop p={[0.6, 0.96, 0]} />
    <Labu p={[1.5, 0.96, -0.1]} c={CAIRAN[(i + 4) % 6]} frame={frame} i={i + 7} s={1.2} />
    {/* pembakar bunsen */}
    <group position={[2.1, 0.96, 0]}>
      <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.07, 0.08, 0.04, 14]} /><M c="#55606a" m={0.6} /></mesh>
      <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.02, 0.025, 0.18, 10]} /><M c="#8d9ba3" m={0.7} r={0.3} /></mesh>
      <mesh position={[0, 0.27 + Math.sin(frame / 3) * 0.01, 0]} scale={[1, 1 + 0.15 * Math.sin(frame / 2.3 + i), 1]}><coneGeometry args={[0.03, 0.14, 10]} /><M c="#7fb8ff" e="#4a8cff" ei={2} op={0.85} /></mesh>
    </group>
    {/* buku catatan + pena */}
    <mesh position={[1.0, 0.975, 0.3]} rotation={[0, 0.3, 0]}><boxGeometry args={[0.3, 0.03, 0.22]} /><M c="#f4ecd8" /></mesh>
    <mesh position={[1.05, 0.995, 0.3]} rotation={[0, 1.1, Math.PI / 2]}><cylinderGeometry args={[0.008, 0.008, 0.18, 6]} /><M c="#1f4e8c" /></mesh>
  </group>
);

export default function Laboratorium({ frame = 0 }) {
  const ubin = [];
  for (let x = -8; x < 8; x += 1) for (let z = 6; z > -16; z -= 1) {
    const n = ubin.length;
    ubin.push(<mesh key={n} position={[x + 0.5, 0, z - 0.5]}><boxGeometry args={[0.98, 0.04, 0.98]} /><M c={(Math.round(x) + Math.round(z)) % 2 ? '#d7dde0' : '#c8d0d4'} r={0.35} /></mesh>);
  }
  const neon = (z, k) => {
    const kedip = k === 2 && Math.sin(frame * 1.7) > 0.93 ? 0.3 : 1;
    return (
      <group key={z} position={[0, 4.35, z]}>
        <mesh><boxGeometry args={[2.4, 0.08, 0.3]} /><M c="#e9edf0" /></mesh>
        <mesh position={[0, -0.06, 0]}><boxGeometry args={[2.2, 0.04, 0.16]} /><M c="#ffffff" e="#e8f6ff" ei={1.6 * kedip} /></mesh>
        <pointLight position={[0, -0.4, 0]} intensity={2.2 * kedip} distance={9} color="#eaf6ff" />
      </group>
    );
  };
  return (
    <group>
      <mesh position={[0, -0.03, -5]}><boxGeometry args={[16, 0.04, 22]} /><M c="#b9c2c7" /></mesh>
      {ubin}
      {/* dinding */}
      <mesh position={[0, 2.3, -12]}><boxGeometry args={[16, 4.6, 0.2]} /><M c="#e4ebe8" r={0.8} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 7.5, 2.3, -3]}><boxGeometry args={[0.2, 4.6, 20]} /><M c="#dfe7e4" r={0.8} /></mesh>)}
      <mesh position={[0, 0.6, -11.85]}><boxGeometry args={[16, 1.2, 0.05]} /><M c="#9fb4ae" r={0.7} /></mesh>
      <mesh position={[0, 4.6, -4]}><boxGeometry args={[16, 0.1, 20]} /><M c="#f1f3f2" /></mesh>
      {[-1, -5.5].map(neon)}{neon(-9.5, 2)}
      {/* papan rumus */}
      <group position={[-2.8, 2.4, -11.85]}>
        <mesh><boxGeometry args={[3.4, 1.7, 0.06]} /><M c="#f7f8f6" r={0.3} /></mesh>
        <mesh position={[0, 0, -0.02]}><boxGeometry args={[3.55, 1.85, 0.05]} /><M c="#8d9ba3" m={0.6} r={0.4} /></mesh>
        {Array.from({ length: 6 }).map((_, k) => <mesh key={k} position={[-1.2 + (k % 2) * 1.5 + acak(k) * 0.3, 0.55 - Math.floor(k / 2) * 0.45, 0.04]}><boxGeometry args={[0.7 + acak(k + 3) * 0.5, 0.06, 0.01]} /><M c={k % 3 === 0 ? '#c62828' : '#1f4e8c'} /></mesh>)}
        <mesh position={[1.1, -0.45, 0.04]}><torusGeometry args={[0.22, 0.02, 6, 24]} /><M c="#1f4e8c" /></mesh>
      </group>
      {/* poster tabel periodik */}
      <group position={[2.6, 2.6, -11.85]}>
        <mesh><boxGeometry args={[2.4, 1.4, 0.03]} /><M c="#fafafa" /></mesh>
        {Array.from({ length: 54 }).map((_, k) => {
          const x = k % 18, y = Math.floor(k / 18);
          if (y === 0 && x > 0 && x < 17) return null;
          return <mesh key={k} position={[-1.08 + x * 0.127, 0.45 - y * 0.2, 0.02]}><boxGeometry args={[0.11, 0.17, 0.01]} /><M c={CAIRAN[(x + y * 3) % 6]} r={0.8} /></mesh>;
        })}
      </group>
      {/* lemari asam */}
      <group position={[-6.2, 0, -8]}>
        <mesh position={[0, 1.3, 0]}><boxGeometry args={[1.6, 2.6, 1.0]} /><M c="#cfd6da" r={0.5} /></mesh>
        <mesh position={[0, 1.4, 0.51]}><boxGeometry args={[1.3, 1.0, 0.02]} /><M c="#bfe3ff" op={0.35} r={0.05} /></mesh>
        <mesh position={[0, 2.8, 0]}><cylinderGeometry args={[0.2, 0.2, 0.4, 14]} /><M c="#8d9ba3" m={0.6} r={0.4} /></mesh>
        <Labu p={[0, 0.9, 0.1]} c="#81c784" frame={frame} i={40} />
      </group>
      {/* rak botol di dinding kanan */}
      {[1.2, 1.9, 2.6].map((y, r) => (
        <group key={y} position={[6.9, y, -6]}>
          <mesh><boxGeometry args={[0.4, 0.05, 3.2]} /><M c="#8a6d4f" /></mesh>
          {Array.from({ length: 9 }).map((_, k) => (
            <mesh key={k} position={[0, 0.16, -1.4 + k * 0.35]}><cylinderGeometry args={[0.07, 0.08, 0.28 + acak(k + r * 9) * 0.12, 12]} /><M c={k % 3 ? '#6d4c2f' : CAIRAN[(k + r) % 6]} r={0.15} op={0.85} /></mesh>
          ))}
        </group>
      ))}
      <MejaKerja z={-3.4} frame={frame} i={0} />
      <MejaKerja z={-7.4} frame={frame} i={3} />
      {/* bangku tinggi */}
      {[-1.8, 0.4, 2.2].map((x, k) => (
        <group key={k} position={[x, 0, -2.4]}>
          <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.2, 0.2, 0.06, 16]} /><M c="#2f3a40" /></mesh>
          <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.03, 0.03, 0.7, 8]} /><M c="#8d9ba3" m={0.7} r={0.3} /></mesh>
          <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.18, 0.2, 0.04, 16]} /><M c="#55606a" m={0.5} /></mesh>
        </group>
      ))}
      <ambientLight intensity={0.3} color="#eaf6ff" />
    </group>
  );
}
