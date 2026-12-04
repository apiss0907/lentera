import React from 'react';

export const meta = {
  nama: 'permukaan_bulan',
  jenis: 'latar',
  keterangan: 'permukaan bulan: tanah abu berkawah, batu-batu, modul pendarat berkaki emas, bendera, jejak sepatu, kendaraan penjelajah, Bumi besar di langit hitam penuh bintang',
  ukuran: 40,
  langit: '#05060c',
  nuansaTokoh: '#e8ecff',
};

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const M = ({ c, r = 0.9, m = 0, e, ei = 1, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} />
);
const ABU = ['#8e8e8a', '#9b9a95', '#7f7e7a', '#a7a6a0', '#87867f'];

const Kawah = ({ p, r, i }) => (
  <group position={p}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}><circleGeometry args={[r, 28]} /><M c="#6f6e69" /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><ringGeometry args={[r, r * 1.25, 28]} /><M c={ABU[i % 5]} /></mesh>
    <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r * 1.08, r * 0.1, 8, 28]} /><M c={ABU[(i + 2) % 5]} /></mesh>
  </group>
);

const Pendarat = ({ p }) => (
  <group position={p} rotation={[0, 0.5, 0]}>
    {/* badan bawah emas berlipat */}
    <mesh position={[0, 1.1, 0]}><cylinderGeometry args={[1.0, 1.0, 0.9, 8]} /><M c="#c9a23a" r={0.35} m={0.5} e="#4a3a0a" ei={0.4} /></mesh>
    {Array.from({ length: 8 }).map((_, k) => <mesh key={k} position={[Math.cos(k * 0.785) * 1.0, 1.1, Math.sin(k * 0.785) * 1.0]} rotation={[0, -k * 0.785, 0]}><boxGeometry args={[0.04, 0.9, 0.3]} /><M c="#a8842a" r={0.4} m={0.5} /></mesh>)}
    {/* kabin atas */}
    <mesh position={[0, 1.95, 0]}><cylinderGeometry args={[0.75, 0.9, 0.8, 8]} /><M c="#d9dcde" r={0.5} m={0.3} /></mesh>
    <mesh position={[0, 2.0, 0.78]}><boxGeometry args={[0.4, 0.3, 0.05]} /><M c="#1a2230" r={0.1} m={0.4} /></mesh>
    <mesh position={[0, 2.55, 0]}><cylinderGeometry args={[0.02, 0.02, 0.6, 6]} /><M c="#c7c9cb" m={0.7} /></mesh>
    <mesh position={[0, 2.85, 0]} rotation={[0.6, 0, 0]}><coneGeometry args={[0.25, 0.12, 14, 1, true]} /><M c="#e8eaec" m={0.4} r={0.4} /></mesh>
    {/* kaki */}
    {[0, 1, 2, 3].map((k) => {
      const a = k * Math.PI / 2 + Math.PI / 4;
      return (
        <group key={k}>
          <mesh position={[Math.cos(a) * 1.35, 0.6, Math.sin(a) * 1.35]} rotation={[Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]}><cylinderGeometry args={[0.05, 0.05, 1.3, 8]} /><M c="#c9a23a" m={0.5} r={0.35} /></mesh>
          <mesh position={[Math.cos(a) * 1.7, 0.04, Math.sin(a) * 1.7]}><cylinderGeometry args={[0.22, 0.25, 0.06, 14]} /><M c="#c7c9cb" m={0.6} /></mesh>
        </group>
      );
    })}
    {/* tangga */}
    {[0.25, 0.45, 0.65, 0.85].map((y) => <mesh key={y} position={[0, y, 1.15]}><boxGeometry args={[0.4, 0.03, 0.05]} /><M c="#c7c9cb" m={0.6} /></mesh>)}
  </group>
);

const Rover = ({ p }) => (
  <group position={p} rotation={[0, -0.6, 0]}>
    <mesh position={[0, 0.55, 0]}><boxGeometry args={[1.6, 0.08, 0.9]} /><M c="#b9bcbf" m={0.5} r={0.4} /></mesh>
    {[-0.6, 0.6].map((x) => [-0.5, 0.5].map((z) => (
      <group key={x + '' + z} position={[x, 0.3, z]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.28, 0.28, 0.14, 18]} /><M c="#9a8a5a" r={0.9} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.16, 10]} /><M c="#55606a" m={0.6} /></mesh>
      </group>
    )))}
    {[-0.3, 0.3].map((x) => <mesh key={x} position={[x, 0.75, 0]}><boxGeometry args={[0.4, 0.3, 0.6]} /><M c="#5a6770" r={0.5} /></mesh>)}
    <mesh position={[0.7, 1.15, 0]}><cylinderGeometry args={[0.015, 0.015, 0.8, 6]} /><M c="#c7c9cb" m={0.6} /></mesh>
    <mesh position={[0.7, 1.6, 0]} rotation={[0.4, 0, 0.3]}><coneGeometry args={[0.28, 0.1, 16, 1, true]} /><M c="#e8eaec" m={0.4} /></mesh>
  </group>
);

export default function PermukaanBulan({ frame = 0 }) {
  const batu = Array.from({ length: 60 }).map((_, k) => {
    const x = (acak(k) - 0.5) * 30, z = 6 - acak(k + 40) * 40;
    if (Math.abs(x) < 2.6 && z > -1.5 && z < 2.5) return null;
    const s = 0.08 + acak(k + 7) * (z < -12 ? 0.9 : 0.35);
    return <mesh key={k} position={[x, s * 0.3, z]} rotation={[acak(k) * 3, acak(k + 1) * 3, 0]} scale={[s, s * 0.7, s]}><dodecahedronGeometry args={[1, 0]} /><M c={ABU[k % 5]} /></mesh>;
  });
  const bintang = Array.from({ length: 120 }).map((_, k) => {
    const a = acak(k) * Math.PI - Math.PI / 2, b = 0.15 + acak(k + 3) * 1.2;
    const R = 90, kd = 0.6 + 0.4 * Math.sin(frame / 7 + k);
    return <mesh key={'b' + k} position={[Math.sin(a) * R, Math.sin(b) * R * 0.6, -Math.cos(a) * R]}><sphereGeometry args={[0.12 + acak(k + 9) * 0.18, 6, 4]} /><M c="#ffffff" e="#ffffff" ei={kd} /></mesh>;
  });
  const jejak = Array.from({ length: 14 }).map((_, k) => (
    <mesh key={'j' + k} rotation={[-Math.PI / 2, 0, 0.3]} position={[-3.2 + k * 0.32 + (k % 2) * 0.08, 0.015, -4 + k * 0.28 + (k % 2) * 0.12]}><boxGeometry args={[0.12, 0.26, 0.01]} /><M c="#6a6964" /></mesh>
  ));
  return (
    <group>
      {/* tanah bergelombang */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]}><planeGeometry args={[120, 90]} /><M c="#8f8e89" /></mesh>
      {[[-14, -28, 9], [12, -34, 12], [-4, -45, 14], [22, -22, 7]].map(([x, z, r], k) => (
        <mesh key={k} position={[x, -r * 0.75, z]} scale={[1, 0.4, 1]}><sphereGeometry args={[r, 20, 12]} /><M c={ABU[k % 5]} /></mesh>
      ))}
      <Kawah p={[-3.8, 0, -3]} r={0.9} i={1} />
      <Kawah p={[3.5, 0, -6]} r={1.5} i={2} />
      <Kawah p={[-1.5, 0, -11]} r={2.4} i={3} />
      <Kawah p={[6, 0, -14]} r={1.1} i={4} />
      <Kawah p={[3.2, 0, 1.5]} r={0.5} i={5} />
      {batu}
      {jejak}
      <Pendarat p={[-5.2, 0, -8.5]} />
      <Rover p={[4.6, 0, -4.2]} />
      {/* bendera */}
      <group position={[-2.6, 0, -6.2]}>
        <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.02, 0.02, 1.8, 8]} /><M c="#dcdfe2" m={0.6} /></mesh>
        <mesh position={[0.38, 1.6, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.012, 0.012, 0.76, 6]} /><M c="#dcdfe2" m={0.6} /></mesh>
        <mesh position={[0.38, 1.44, 0]}><boxGeometry args={[0.74, 0.16, 0.01]} /><M c="#1f4e8c" r={0.8} /></mesh>
        <mesh position={[0.38, 1.28, 0]}><boxGeometry args={[0.74, 0.16, 0.01]} /><M c="#e8eaec" r={0.8} /></mesh>
      </group>
      {/* Bumi + bintang */}
      <group position={[14, 22, -70]}>
        <mesh><sphereGeometry args={[7, 40, 28]} /><M c="#2a6fc9" e="#123a7a" ei={0.6} r={0.6} /></mesh>
        {Array.from({ length: 7 }).map((_, k) => (
          <mesh key={k} position={[Math.cos(k * 0.9 + frame * 0.002) * 6.2, Math.sin(k * 1.7) * 4, 3.3]} scale={[1.6, 0.9, 0.3]}><sphereGeometry args={[1.1 + acak(k) * 0.8, 12, 8]} /><M c="#4f9d4a" e="#1f4a1a" ei={0.4} /></mesh>
        ))}
        {Array.from({ length: 6 }).map((_, k) => (
          <mesh key={'a' + k} position={[Math.cos(k * 1.3 + frame * 0.004) * 5.6, Math.sin(k * 2.1) * 5, 4.2]} scale={[2, 0.4, 0.2]}><sphereGeometry args={[1, 12, 8]} /><M c="#ffffff" e="#ffffff" ei={0.5} op={0.85} /></mesh>
        ))}
      </group>
      {bintang}
      <directionalLight position={[-8, 10, 6]} intensity={1.4} color="#ffffff" />
      <ambientLight intensity={0.12} color="#c8d0ff" />
    </group>
  );
}
