import React from 'react';

export const meta = {
  nama: 'halaman_kastil',
  jenis: 'latar',
  keterangan: 'halaman dalam kastil abad pertengahan: tembok batu bergerigi, menara bundar beratap kerucut, gerbang kayu berjeruji besi, panji berkibar, rak tombak & perisai, obor, tumpukan jerami, sumur batu, gerobak kayu',
  ukuran: 30,
  nuansaTokoh: '#fff0d8',
};

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const M = ({ c, r = 0.9, m = 0, e, ei = 1 }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0} />
);
const BATU = ['#8b8378', '#7d766b', '#958d81', '#6f685e', '#a09789'];
const KAYU = ['#6b4a2b', '#5a3d22', '#7a5733'];

/* tembok bata batu dengan gerigi di atas */
const Tembok = ({ p, panjang, tinggi, rot = 0, i0 = 0 }) => {
  const bata = [];
  let n = i0;
  for (let y = 0; y < tinggi; y += 0.5) {
    const geser = (Math.round(y / 0.5) % 2) * 0.45;
    for (let x = -panjang / 2 - geser; x < panjang / 2; x += 0.9) {
      const w = Math.min(0.88, panjang / 2 - x);
      if (w < 0.1) continue;
      bata.push(<mesh key={n} position={[x + w / 2, y + 0.25, (acak(n) - 0.5) * 0.06]}><boxGeometry args={[w - 0.02, 0.48, 0.6]} /><M c={BATU[Math.floor(acak(n + 1) * 5)]} /></mesh>);
      n++;
    }
  }
  const gerigi = [];
  for (let x = -panjang / 2 + 0.4; x < panjang / 2; x += 1.2) gerigi.push(<mesh key={'g' + x} position={[x, tinggi + 0.35, 0]}><boxGeometry args={[0.7, 0.7, 0.7]} /><M c={BATU[Math.floor(acak(x * 7) * 5)]} /></mesh>);
  return <group position={p} rotation={[0, rot, 0]}>{bata}{gerigi}<mesh position={[0, tinggi + 0.02, 0]}><boxGeometry args={[panjang, 0.06, 0.8]} /><M c="#6f685e" /></mesh></group>;
};

const Menara = ({ p, frame, i }) => (
  <group position={p}>
    <mesh position={[0, 4.5, 0]}><cylinderGeometry args={[2.0, 2.2, 9, 20]} /><M c={BATU[i % 5]} /></mesh>
    {Array.from({ length: 6 }).map((_, k) => <mesh key={k} position={[0, 1 + k * 1.5, 0]}><cylinderGeometry args={[2.21 - k * 0.03, 2.21 - k * 0.03, 0.05, 20]} /><M c="#6f685e" /></mesh>)}
    {[3.5, 6.5].map((y, k) => <mesh key={k} position={[0, y, 2.05]}><boxGeometry args={[0.35, 0.8, 0.3]} /><M c="#1d1a17" /></mesh>)}
    <mesh position={[0, 10.2, 0]}><coneGeometry args={[2.6, 3.4, 20]} /><M c="#7a2f2a" r={0.8} /></mesh>
    <mesh position={[0, 12.2, 0]}><cylinderGeometry args={[0.03, 0.03, 1.2, 6]} /><M c="#3a3634" /></mesh>
    {[0, 1, 2].map((k) => (
      <mesh key={k} position={[0.25 + k * 0.28, 12.55 + Math.sin(frame / 6 - k) * 0.03 * k, Math.sin(frame / 6 - k * 0.8) * 0.06 * k]}>
        <boxGeometry args={[0.29, 0.35, 0.02]} /><M c={k % 2 ? '#c9a24a' : '#2f4f8a'} />
      </mesh>
    ))}
  </group>
);

const Gerbang = () => (
  <group position={[0, 0, -17]}>
    <mesh position={[0, 3.2, 0.5]}><boxGeometry args={[4.2, 6.4, 1.2]} /><M c="#7d766b" /></mesh>
    <mesh position={[0, 2.0, 1.12]}><boxGeometry args={[2.6, 4.0, 0.1]} /><M c="#2a1f16" /></mesh>
    {/* pintu kayu */}
    {Array.from({ length: 6 }).map((_, k) => <mesh key={k} position={[-1.05 + k * 0.42, 1.8, 1.2]}><boxGeometry args={[0.4, 3.5, 0.08]} /><M c={KAYU[k % 3]} /></mesh>)}
    {[0.8, 2.6].map((y) => <mesh key={y} position={[0, y, 1.26]}><boxGeometry args={[2.5, 0.14, 0.04]} /><M c="#3a3d41" m={0.7} r={0.5} /></mesh>)}
    {[-0.9, -0.3, 0.3, 0.9].map((x) => [0.8, 2.6].map((y) => <mesh key={x + '' + y} position={[x, y, 1.29]}><sphereGeometry args={[0.04, 8, 6]} /><M c="#55595e" m={0.8} r={0.4} /></mesh>))}
    {/* lengkung atas */}
    <mesh position={[0, 3.9, 1.12]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[1.3, 1.3, 0.12, 20, 1, false, -Math.PI / 2, Math.PI]} /><M c="#2a1f16" /></mesh>
    {/* jeruji besi setengah turun */}
    {Array.from({ length: 7 }).map((_, k) => <mesh key={'j' + k} position={[-1.05 + k * 0.35, 4.3, 1.08]}><boxGeometry args={[0.06, 1.6, 0.06]} /><M c="#2f3134" m={0.8} r={0.5} /></mesh>)}
    <Tembok p={[-8.5, 0, 0]} panjang={13} tinggi={5} i0={100} />
    <Tembok p={[8.5, 0, 0]} panjang={13} tinggi={5} i0={300} />
  </group>
);

const Obor = ({ p, frame, i }) => {
  const k = 0.8 + 0.2 * Math.sin(frame * 0.7 + i * 1.9) * Math.sin(frame * 0.31 + i);
  return (
    <group position={p}>
      <mesh position={[0, -0.2, 0]}><cylinderGeometry args={[0.05, 0.035, 0.5, 8]} /><M c="#3a2b20" /></mesh>
      <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.1, 0.07, 0.12, 10]} /><M c="#3a3d41" m={0.7} r={0.4} /></mesh>
      <mesh position={[0, 0.22, 0]} scale={[1, 1.2 + 0.3 * k, 1]}><coneGeometry args={[0.1, 0.3, 10]} /><M c="#ffcf66" e="#ff8a1e" ei={2.4 * k} /></mesh>
      <pointLight position={[0, 0.3, 0.3]} intensity={1.6 * k} distance={6} color="#ffad55" />
    </group>
  );
};

const RakSenjata = ({ p, r }) => (
  <group position={p} rotation={[0, r, 0]}>
    <mesh position={[0, 0.9, 0]}><boxGeometry args={[1.6, 0.08, 0.2]} /><M c={KAYU[0]} /></mesh>
    <mesh position={[0, 0.3, 0]}><boxGeometry args={[1.6, 0.08, 0.3]} /><M c={KAYU[1]} /></mesh>
    {[-0.7, 0.7].map((x) => <mesh key={x} position={[x, 0.55, 0]}><boxGeometry args={[0.08, 1.1, 0.3]} /><M c={KAYU[2]} /></mesh>)}
    {Array.from({ length: 5 }).map((_, k) => (
      <group key={k} position={[-0.56 + k * 0.28, 0, 0]} rotation={[0, 0, (acak(k) - 0.5) * 0.08]}>
        <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.02, 0.02, 2.2, 6]} /><M c="#7a5733" /></mesh>
        <mesh position={[0, 2.38, 0]}><coneGeometry args={[0.05, 0.22, 4]} /><M c="#9aa0a6" m={0.8} r={0.3} /></mesh>
      </group>
    ))}
    {/* perisai bersandar */}
    {[-0.5, 0.45].map((x, k) => (
      <group key={x} position={[x, 0.45, 0.3]} rotation={[-0.2, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.38, 0.38, 0.06, 20]} /><M c={k ? '#2f4f8a' : '#7a2f2a'} /></mesh>
        <mesh position={[0, 0, 0.035]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.08, 0.08, 0.04, 12]} /><M c="#c9a24a" m={0.5} r={0.35} /></mesh>
      </group>
    ))}
  </group>
);

export default function HalamanKastil({ frame = 0 }) {
  const batuLantai = [];
  let n = 0;
  for (let x = -12; x < 12; x += 1.1) for (let z = 6; z > -17; z -= 0.9) {
    batuLantai.push(<mesh key={n} position={[x + (acak(n) - 0.5) * 0.1, 0, z]} rotation={[0, (acak(n + 1) - 0.5) * 0.15, 0]}><boxGeometry args={[1.02, 0.08, 0.82]} /><M c={BATU[n % 5]} /></mesh>);
    n++;
  }
  return (
    <group>
      <mesh position={[0, -0.05, -5]}><boxGeometry args={[26, 0.05, 26]} /><M c="#5d574e" /></mesh>
      {batuLantai}
      <Gerbang />
      <Tembok p={[-11, 0, -5.5]} panjang={23} tinggi={5} rot={Math.PI / 2} i0={500} />
      <Tembok p={[11, 0, -5.5]} panjang={23} tinggi={5} rot={-Math.PI / 2} i0={800} />
      <Menara p={[-9, 0, -17]} frame={frame} i={1} />
      <Menara p={[9, 0, -17]} frame={frame} i={3} />
      {[-2.3, 2.3].map((x, k) => <Obor key={x} p={[x, 3.2, -15.7]} frame={frame} i={k} />)}
      {[-10.5, 10.5].map((x, k) => <Obor key={'s' + x} p={[x, 3, -4]} frame={frame} i={k + 2} />)}
      {/* panji besar di tembok gerbang */}
      {[-5, 5].map((x, k) => (
        <group key={x} position={[x, 4.6, -16.3]}>
          {Array.from({ length: 5 }).map((_, j) => (
            <mesh key={j} position={[0, -j * 0.55, Math.sin(frame / 20 + j * 0.7 + k) * 0.05 * j]}><boxGeometry args={[1.3, 0.56, 0.03]} /><M c={j % 2 ? '#25406e' : '#2f4f8a'} /></mesh>
          ))}
          <mesh position={[0, -1.1, 0.06]}><circleGeometry args={[0.38, 20]} /><M c="#c9a24a" m={0.4} r={0.4} /></mesh>
        </group>
      ))}
      <RakSenjata p={[-6.5, 0, -6]} r={0.3} />
      <RakSenjata p={[6.8, 0, -7]} r={-0.4} />
      {/* sumur batu */}
      <group position={[5.6, 0, -2.6]}>
        <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.9, 0.95, 0.8, 20, 1, true]} /><M c="#8b8378" /></mesh>
        <mesh position={[0, 0.82, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.9, 0.1, 8, 24]} /><M c="#7d766b" /></mesh>
        <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.82, 0.82, 0.02, 20]} /><M c="#1f3a4a" r={0.1} /></mesh>
        {[-0.85, 0.85].map((x) => <mesh key={x} position={[x, 1.4, 0]}><boxGeometry args={[0.1, 1.3, 0.1]} /><M c={KAYU[0]} /></mesh>)}
        <mesh position={[0, 2.0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.06, 0.06, 1.9, 8]} /><M c={KAYU[1]} /></mesh>
        <mesh position={[0, 1.5, 0]}><cylinderGeometry args={[0.012, 0.012, 1.0, 4]} /><M c="#c8ad7f" /></mesh>
        <mesh position={[0, 1.0, 0]}><cylinderGeometry args={[0.14, 0.12, 0.22, 10]} /><M c={KAYU[2]} /></mesh>
      </group>
      {/* tumpukan jerami + gerobak */}
      <group position={[-5.4, 0, -2.2]}>
        {Array.from({ length: 4 }).map((_, k) => <mesh key={k} position={[(k % 2) * 0.9 - 0.45, 0.35 + Math.floor(k / 2) * 0.6, 0]}><boxGeometry args={[0.85, 0.6, 0.7]} /><M c={k % 2 ? '#c9a95a' : '#d7b86a'} /></mesh>)}
        <group position={[1.6, 0, -1.0]} rotation={[0, 0.5, 0]}>
          <mesh position={[0, 0.7, 0]}><boxGeometry args={[1.6, 0.5, 1.0]} /><M c={KAYU[1]} /></mesh>
          {[-1, 1].map((s) => <mesh key={s} position={[0, 0.45, s * 0.56]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.45, 0.45, 0.08, 16]} /><M c={KAYU[0]} /></mesh>)}
          <mesh position={[1.3, 0.6, 0]} rotation={[0, 0, -0.2]}><boxGeometry args={[1.2, 0.07, 0.07]} /><M c={KAYU[2]} /></mesh>
        </group>
      </group>
      <ambientLight intensity={0.25} color="#fff0d8" />
    </group>
  );
}
