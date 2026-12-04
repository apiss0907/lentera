import React from 'react';

export const meta = {
  nama: 'sawah_desa',
  jenis: 'latar',
  keterangan: 'sawah terasering di desa: petak padi hijau bergoyang, pematang tanah, air sawah memantul, gubuk bambu beratap ijuk, orang-orangan sawah, pohon kelapa, gunung di kejauhan, burung terbang',
  ukuran: 40,
  nuansaTokoh: '#fff4dc',
};

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const M = ({ c, r = 0.9, m = 0, e, ei = 1, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} />
);
const PADI = ['#6fae3f', '#7dbb47', '#5f9e35', '#8cc451', '#69a83c'];
const TANAH = '#7a5a3c';

/* satu petak: air + rumpun padi */
const Petak = ({ x, z, w, d, y, frame, i, rumpun = 5 }) => {
  const padi = [];
  for (let a = 0; a < rumpun; a++) for (let b = 0; b < rumpun; b++) {
    const k = i * 100 + a * rumpun + b;
    const px = x - w / 2 + (a + 0.5) * (w / rumpun) + (acak(k) - 0.5) * 0.15;
    const pz = z - d / 2 + (b + 0.5) * (d / rumpun) + (acak(k + 1) - 0.5) * 0.15;
    const g = Math.sin(frame / 18 + px * 0.6 + pz * 0.3) * 0.12;
    padi.push(
      <group key={k} position={[px, y, pz]} rotation={[g * 0.5, 0, g]}>
        <mesh position={[0, 0.22, 0]}><coneGeometry args={[0.13, 0.5 + acak(k + 2) * 0.15, 5]} /><M c={PADI[k % 5]} /></mesh>
        <mesh position={[0.05, 0.45, 0]} rotation={[0, 0, -0.5]}><coneGeometry args={[0.03, 0.22, 4]} /><M c="#d8c25a" /></mesh>
      </group>
    );
  }
  return (
    <group>
      <mesh position={[x, y - 0.15, z]}><boxGeometry args={[w + 0.3, 0.3, d + 0.3]} /><M c={TANAH} /></mesh>
      <mesh position={[x, y + 0.02, z]}><boxGeometry args={[w, 0.04, d]} /><M c="#6f8f92" r={0.15} m={0.2} op={0.9} /></mesh>
      {padi}
    </group>
  );
};

const Kelapa = ({ p, frame, i }) => (
  <group position={p}>
    {Array.from({ length: 8 }).map((_, k) => (
      <mesh key={k} position={[Math.sin(k * 0.25) * 0.25, 0.4 + k * 0.8, 0]} rotation={[0, 0, Math.sin(k * 0.25) * 0.08]}><cylinderGeometry args={[0.16 - k * 0.008, 0.18 - k * 0.008, 0.82, 10]} /><M c={k % 2 ? '#8a7055' : '#7a6248'} /></mesh>
    ))}
    {Array.from({ length: 7 }).map((_, k) => {
      const a = (k / 7) * Math.PI * 2, g = Math.sin(frame / 25 + k + i) * 0.08;
      return (
        <group key={'d' + k} position={[0.5, 6.6, 0]} rotation={[0, a, 0]}>
          <mesh position={[1.1, -0.35, 0]} rotation={[0, 0, -0.45 + g]} scale={[1, 0.12, 0.35]}><sphereGeometry args={[1.3, 10, 6]} /><M c={k % 2 ? '#4f8a3a' : '#5e9a45'} /></mesh>
        </group>
      );
    })}
    {[0, 1, 2].map((k) => <mesh key={'b' + k} position={[0.5 + Math.cos(k * 2.1) * 0.22, 6.35, Math.sin(k * 2.1) * 0.22]}><sphereGeometry args={[0.17, 10, 8]} /><M c="#6b8a2e" /></mesh>)}
  </group>
);

const Gubuk = ({ p }) => (
  <group position={p} rotation={[0, 0.4, 0]}>
    {[[-1, -0.8], [1, -0.8], [-1, 0.8], [1, 0.8]].map(([x, z], k) => <mesh key={k} position={[x, 0.9, z]}><cylinderGeometry args={[0.07, 0.08, 1.8, 8]} /><M c="#b59a5a" /></mesh>)}
    <mesh position={[0, 0.7, 0]}><boxGeometry args={[2.2, 0.08, 1.8]} /><M c="#c4a86a" /></mesh>
    {Array.from({ length: 9 }).map((_, k) => <mesh key={'l' + k} position={[-0.96 + k * 0.24, 0.75, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 1.78, 6]} /><M c={k % 2 ? '#b59a5a' : '#c9ae6c'} /></mesh>)}
    {/* atap ijuk */}
    {[-1, 1].map((s) => (
      <mesh key={s} position={[0, 2.2, s * 0.55]} rotation={[s * 0.75, 0, 0]}><boxGeometry args={[2.8, 0.14, 1.7]} /><M c="#3a2f24" r={1} /></mesh>
    ))}
    <mesh position={[0, 2.8, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.08, 0.08, 2.9, 8]} /><M c="#2c241b" /></mesh>
    {/* kendi & caping tergantung */}
    <mesh position={[0.6, 0.9, 0.3]}><sphereGeometry args={[0.16, 12, 10]} /><M c="#a0522d" /></mesh>
    <mesh position={[-0.9, 1.6, 0.82]} rotation={[Math.PI / 2 - 0.3, 0, 0]}><coneGeometry args={[0.35, 0.18, 16]} /><M c="#d1b277" /></mesh>
  </group>
);

const OrangOrangan = ({ p, frame }) => {
  const g = Math.sin(frame / 15) * 0.08;
  return (
    <group position={p} rotation={[0, 0, g * 0.3]}>
      <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.04, 0.04, 1.8, 6]} /><M c="#7a5733" /></mesh>
      <mesh position={[0, 1.35, 0]} rotation={[0, 0, Math.PI / 2 + g]}><cylinderGeometry args={[0.03, 0.03, 1.3, 6]} /><M c="#7a5733" /></mesh>
      <mesh position={[0, 1.25, 0]}><boxGeometry args={[0.5, 0.5, 0.2]} /><M c="#a6463a" /></mesh>
      <mesh position={[0, 1.78, 0]}><sphereGeometry args={[0.18, 12, 10]} /><M c="#e8d9b0" /></mesh>
      <mesh position={[0, 1.94, 0]}><coneGeometry args={[0.4, 0.2, 16]} /><M c="#d1b277" /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.7, 1.35 + Math.sin(frame / 8 + s) * 0.05, 0]}><boxGeometry args={[0.08, 0.3, 0.02]} /><M c="#e8e2d4" /></mesh>)}
    </group>
  );
};

export default function SawahDesa({ frame = 0 }) {
  const petak = [];
  let i = 0;
  // petak depan (rata, tempat tokoh berdiri di pematang tengah) lalu terasering naik ke belakang
  [[-4.2, 3], [4.2, 3], [-4.2, -1.2], [4.2, -1.2]].forEach(([x, z]) => petak.push(<Petak key={i} x={x} z={z} w={4.6} d={3.6} y={0} frame={frame} i={i++} />));
  for (let r = 0; r < 4; r++) {
    for (let c = -2; c <= 2; c++) {
      const y = 0.6 + r * 1.0, z = -5.5 - r * 3.4;
      petak.push(<Petak key={i} x={c * 4.0 + (r % 2) * 1.2} z={z} w={3.7} d={3.0} y={y} frame={frame} i={i++} rumpun={r > 1 ? 3 : 4} />);
    }
  }
  const burung = [0, 1, 2, 3].map((k) => {
    const t = frame / 60 + k * 1.7;
    return (
      <group key={'br' + k} position={[-14 + ((t * 4) % 30), 10 + Math.sin(t * 2) * 0.5 + k * 0.6, -24 - k * 3]}>
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.2, 0, 0]} rotation={[0, 0, s * (0.3 + Math.sin(frame / 4 + k) * 0.35)]}><boxGeometry args={[0.4, 0.03, 0.1]} /><M c="#2b2b2b" /></mesh>)}
      </group>
    );
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, -20]}><planeGeometry args={[120, 80]} /><M c="#5c8a3a" /></mesh>
      {/* pematang tengah tempat tokoh */}
      <mesh position={[0, 0.06, 0]}><boxGeometry args={[3.4, 0.16, 12]} /><M c="#8a6a48" /></mesh>
      {Array.from({ length: 30 }).map((_, k) => <mesh key={'r' + k} position={[(acak(k) - 0.5) * 3.2, 0.15, 5 - acak(k + 3) * 10]}><coneGeometry args={[0.05, 0.18, 4]} /><M c={PADI[k % 5]} /></mesh>)}
      {petak}
      <Gubuk p={[-3.6, 1.65, -8.9]} />
      <OrangOrangan p={[4.6, 0, -1.4]} frame={frame} />
      <Kelapa p={[-7.5, 0, 1]} frame={frame} i={1} />
      <Kelapa p={[8.5, 0.6, -6]} frame={frame} i={2} />
      <Kelapa p={[-11, 1.5, -12]} frame={frame} i={3} />
      {/* gunung jauh + awan */}
      <mesh position={[-8, 0, -60]}><coneGeometry args={[22, 20, 24]} /><M c="#6a8a9a" /></mesh>
      <mesh position={[18, 0, -70]}><coneGeometry args={[26, 26, 24]} /><M c="#7896a4" /></mesh>
      <mesh position={[18, 12.5, -70]}><coneGeometry args={[4.5, 4.6, 24]} /><M c="#e8eef0" /></mesh>
      {[[-16, 16, -50], [6, 18, -55], [24, 15, -48]].map(([x, y, z], k) => (
        <group key={'aw' + k} position={[x + Math.sin(frame / 300 + k) * 1.5, y, z]}>
          {[0, 1, 2].map((j) => <mesh key={j} position={[j * 2.2 - 2.2, (j === 1 ? 0.8 : 0), 0]}><sphereGeometry args={[2.2 + (j === 1 ? 0.6 : 0), 14, 10]} /><M c="#ffffff" e="#ffffff" ei={0.15} /></mesh>)}
        </group>
      ))}
      {burung}
    </group>
  );
}
