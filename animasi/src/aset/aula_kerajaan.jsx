import React from 'react';

export const meta = {
  nama: 'aula_kerajaan',
  jenis: 'latar',
  keterangan: 'aula singgasana kerajaan: lantai marmer kotak-kotak, karpet merah berlis emas, deretan pilar berukir, panji kerajaan, obor, lampu gantung lilin, jendela lengkung bercahaya, singgasana emas di atas undakan',
  ukuran: 30,
  nuansaTokoh: '#ffe2bc',   // warna cahaya yang mewarnai tokoh 2D di gaya Hibrida
  langit: '#1a1210',
};

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const M = ({ c, r = 0.7, m = 0, e, ei = 1, side }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0} side={side} />
);
const EMAS = { c: '#e0b24a', r: 0.35, m: 0.35, e: '#5a3e0a', ei: 0.6 };   // metalness rendah: tanpa peta pantulan logam penuh tampak gelap
const Emas = (p) => <M {...EMAS} {...p} />;
const BATU = ['#cfc6b8', '#c4baa9', '#d8d0c2', '#bdb3a2'];

/* ---------- lantai marmer ---------- */
const Lantai = () => {
  const ubin = [];
  let n = 0;
  for (let x = -9; x < 9; x += 1.5) {
    for (let z = 6; z > -24; z -= 1.5) {
      const gelap = (Math.round(x / 1.5) + Math.round(z / 1.5)) % 2 === 0;
      const v = acak(n) * 0.06;
      ubin.push(
        <mesh key={n} position={[x + 0.75, 0, z - 0.75]}>
          <boxGeometry args={[1.48, 0.06, 1.48]} />
          <M c={gelap ? `hsl(25, 12%, ${18 + v * 100}%)` : `hsl(40, 25%, ${82 + v * 60}%)`} r={0.18} m={0.1} />
        </mesh>
      );
      n++;
    }
  }
  return (
    <group>
      <mesh position={[0, -0.04, -9]}><boxGeometry args={[19, 0.05, 31]} /><M c="#3a302a" /></mesh>
      {ubin}
    </group>
  );
};

/* ---------- karpet ---------- */
const Karpet = () => (
  <group position={[0, 0.035, -8.5]}>
    <mesh><boxGeometry args={[2.6, 0.02, 21]} /><M c="#8e1b1f" r={1} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} position={[s * 1.22, 0.012, 0]}><boxGeometry args={[0.16, 0.02, 21]} /><Emas r={0.5} /></mesh>)}
    {Array.from({ length: 9 }).map((_, k) => (
      <mesh key={k} position={[0, 0.013, 9 - k * 2.3]} rotation={[0, Math.PI / 4, 0]}><boxGeometry args={[0.38, 0.02, 0.38]} /><Emas r={0.5} /></mesh>
    ))}
    {/* rumbai di ujung depan */}
    {Array.from({ length: 13 }).map((_, k) => <mesh key={'r' + k} position={[-1.2 + k * 0.2, 0, 10.55]}><boxGeometry args={[0.05, 0.015, 0.14]} /><Emas r={0.6} /></mesh>)}
  </group>
);

/* ---------- pilar berukir ---------- */
const Pilar = ({ x, z, i, frame }) => (
  <group position={[x, 0, z]}>
    {/* alas bertingkat */}
    <mesh position={[0, 0.15, 0]}><boxGeometry args={[1.3, 0.3, 1.3]} /><M c={BATU[i % 4]} r={0.4} /></mesh>
    <mesh position={[0, 0.38, 0]}><cylinderGeometry args={[0.6, 0.62, 0.16, 24]} /><M c={BATU[(i + 1) % 4]} r={0.4} /></mesh>
    <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.52, 0.06, 8, 24]} /><M c={BATU[(i + 2) % 4]} r={0.4} /></mesh>
    {/* batang + alur (fluting) */}
    <mesh position={[0, 3.5, 0]}><cylinderGeometry args={[0.44, 0.5, 6, 24]} /><M c={BATU[(i + 3) % 4]} r={0.35} /></mesh>
    {Array.from({ length: 12 }).map((_, k) => {
      const a = (k / 12) * Math.PI * 2;
      return <mesh key={k} position={[Math.cos(a) * 0.46, 3.5, Math.sin(a) * 0.46]} rotation={[0, -a, 0]}><boxGeometry args={[0.03, 5.8, 0.06]} /><M c="#a99f8f" r={0.5} /></mesh>;
    })}
    {/* cincin emas */}
    {[1.2, 5.6].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.49, 0.045, 8, 28]} /><Emas /></mesh>)}
    {/* kepala pilar */}
    <mesh position={[0, 6.62, 0]}><cylinderGeometry args={[0.72, 0.46, 0.45, 24]} /><M c={BATU[i % 4]} r={0.4} /></mesh>
    {[0, 1, 2, 3].map((k) => (
      <mesh key={k} position={[Math.cos(k * 1.5708 + 0.785) * 0.62, 6.62, Math.sin(k * 1.5708 + 0.785) * 0.62]}><sphereGeometry args={[0.13, 12, 10]} /><M c={BATU[(i + 2) % 4]} r={0.4} /></mesh>
    ))}
    <mesh position={[0, 6.95, 0]}><boxGeometry args={[1.5, 0.25, 1.5]} /><M c={BATU[(i + 1) % 4]} r={0.4} /></mesh>
    {/* obor di sisi dalam pilar */}
    <Obor x={x > 0 ? -0.55 : 0.55} frame={frame} i={i} />
  </group>
);

const Obor = ({ x, frame, i }) => {
  const k = 0.8 + 0.2 * Math.sin(frame * 0.7 + i * 1.9) * Math.sin(frame * 0.31 + i);
  return (
    <group position={[x, 2.6, 0]} rotation={[0, 0, x > 0 ? -0.3 : 0.3]}>
      <mesh position={[0, -0.25, 0]}><cylinderGeometry args={[0.05, 0.035, 0.5, 8]} /><M c="#3a2b20" /></mesh>
      <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.11, 0.07, 0.14, 10]} /><Emas r={0.4} /></mesh>
      <mesh position={[0, 0.2 + 0.02 * Math.sin(frame * 0.9 + i), 0]} scale={[1, 1.2 + 0.25 * k, 1]}><coneGeometry args={[0.1, 0.3, 10]} /><M c="#ffcf66" e="#ff8a1e" ei={2.4 * k} /></mesh>
      <mesh position={[0, 0.16, 0]}><sphereGeometry args={[0.08, 10, 8]} /><M c="#fff0b0" e="#ffc04a" ei={3 * k} /></mesh>
      <pointLight position={[0, 0.3, 0.2]} intensity={1.8 * k} distance={6} decay={1.8} color="#ffad55" />
    </group>
  );
};

/* ---------- panji kerajaan ---------- */
const Panji = ({ x, z, frame, i }) => {
  const segmen = 6;
  return (
    <group position={[x, 6.2, z]}>
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 1.4, 8]} /><Emas /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.72, 0, 0]}><sphereGeometry args={[0.07, 10, 8]} /><Emas /></mesh>)}
      {Array.from({ length: segmen }).map((_, k) => {
        const g = Math.sin(frame / 22 + k * 0.6 + i) * 0.04 * k;
        return (
          <mesh key={k} position={[0, -0.32 - k * 0.55, g]} rotation={[g * 0.8, 0, 0]}>
            <boxGeometry args={[1.2 - (k === segmen - 1 ? 0.0 : 0), 0.56, 0.03]} /><M c={k % 2 ? '#7c1418' : '#8e1b1f'} r={1} />
          </mesh>
        );
      })}
      {/* ujung runcing + lambang mahkota */}
      <mesh position={[0, -3.6, Math.sin(frame / 22 + 3.6 + i) * 0.2]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.85, 0.85, 0.03]} /><M c="#7c1418" r={1} /></mesh>
      <group position={[0, -1.7, 0.03 + Math.sin(frame / 22 + 1.8 + i) * 0.1]}>
        <mesh><circleGeometry args={[0.36, 24]} /><Emas r={0.45} /></mesh>
        {[-0.18, 0, 0.18].map((dx, k) => <mesh key={k} position={[dx, 0.05 + (k === 1 ? 0.06 : 0), 0.01]}><coneGeometry args={[0.07, 0.24, 4]} /><M c="#8e1b1f" /></mesh>)}
        <mesh position={[0, -0.1, 0.01]}><boxGeometry args={[0.46, 0.1, 0.01]} /><M c="#8e1b1f" /></mesh>
      </group>
    </group>
  );
};

/* ---------- lampu gantung lilin ---------- */
const LampuGantung = ({ z, frame, i }) => (
  <group position={[0, 7.4, z]} rotation={[0, frame * 0.002 + i, 0]}>
    <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.02, 0.02, 2.4, 6]} /><M c="#2e2b28" m={0.6} /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.0, 0.05, 8, 36]} /><Emas /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}><torusGeometry args={[0.55, 0.04, 8, 28]} /><Emas /></mesh>
    {[0, 1, 2, 3].map((k) => <mesh key={k} position={[0, 0.5, 0]} rotation={[0, (k * Math.PI) / 2, 0.5]}><cylinderGeometry args={[0.012, 0.012, 1.3, 6]} /><M c="#2e2b28" m={0.6} /></mesh>)}
    {Array.from({ length: 10 }).map((_, k) => {
      const a = (k / 10) * Math.PI * 2, f = 0.8 + 0.2 * Math.sin(frame * 0.8 + k * 2.3 + i);
      return (
        <group key={k} position={[Math.cos(a), 0.05, Math.sin(a)]}>
          <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.035, 0.035, 0.22, 8]} /><M c="#f4ecd8" /></mesh>
          <mesh position={[0, 0.28, 0]} scale={[1, 1 + 0.3 * f, 1]}><coneGeometry args={[0.03, 0.09, 8]} /><M c="#ffd27a" e="#ffb347" ei={2.5 * f} /></mesh>
        </group>
      );
    })}
    <pointLight position={[0, 0, 0]} intensity={2.6} distance={10} decay={1.6} color="#ffc27a" />
  </group>
);

/* ---------- dinding belakang, jendela, singgasana ---------- */
const JendelaLengkung = ({ x, y }) => (
  <group position={[x, y, 0.06]}>
    <mesh position={[0, 0, -0.02]}><boxGeometry args={[1.5, 3.0, 0.1]} /><M c="#ffe7b0" e="#ffc870" ei={0.9} /></mesh>
    <mesh position={[0, 1.5, -0.02]}><circleGeometry args={[0.75, 24, 0, Math.PI]} /><M c="#ffe7b0" e="#ffc870" ei={0.9} /></mesh>
    {/* kisi kaca patri */}
    {[-0.38, 0, 0.38].map((dx) => <mesh key={dx} position={[dx, 0.4, 0.03]}><boxGeometry args={[0.04, 3.8, 0.03]} /><M c="#2e2b28" m={0.5} /></mesh>)}
    {[-0.9, 0, 0.9].map((dy) => <mesh key={dy} position={[0, dy, 0.03]}><boxGeometry args={[1.5, 0.04, 0.03]} /><M c="#2e2b28" m={0.5} /></mesh>)}
    <mesh position={[0, 1.5, 0.03]}><torusGeometry args={[0.75, 0.06, 8, 24, Math.PI]} /><M c={BATU[0]} r={0.4} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} position={[s * 0.78, 0, 0.03]}><boxGeometry args={[0.12, 3.0, 0.12]} /><M c={BATU[1]} r={0.4} /></mesh>)}
    <mesh position={[0, -1.55, 0.06]}><boxGeometry args={[1.8, 0.14, 0.25]} /><M c={BATU[2]} r={0.4} /></mesh>
  </group>
);

const Singgasana = ({ frame }) => (
  <group position={[0, 0, -19.5]}>
    {/* undakan */}
    {[0, 1, 2].map((k) => (
      <group key={k}>
        <mesh position={[0, 0.15 + k * 0.3, 1.2 - k * 0.6]}><boxGeometry args={[7 - k * 1.4, 0.3, 4.5 - k * 1.2]} /><M c={BATU[k]} r={0.35} /></mesh>
        <mesh position={[0, 0.31 + k * 0.3, 3.45 - k * 1.2]}><boxGeometry args={[7 - k * 1.4, 0.03, 0.06]} /><Emas /></mesh>
      </group>
    ))}
    <group position={[0, 0.9, 0]}>
      {/* dudukan */}
      <mesh position={[0, 0.45, 0]}><boxGeometry args={[1.5, 0.9, 1.2]} /><Emas r={0.35} /></mesh>
      <mesh position={[0, 0.95, 0.05]}><boxGeometry args={[1.3, 0.16, 1.0]} /><M c="#8e1b1f" r={0.9} /></mesh>
      {/* sandaran tinggi */}
      <mesh position={[0, 2.0, -0.55]}><boxGeometry args={[1.5, 2.4, 0.2]} /><Emas r={0.35} /></mesh>
      <mesh position={[0, 1.9, -0.43]}><boxGeometry args={[1.1, 1.9, 0.05]} /><M c="#8e1b1f" r={0.9} /></mesh>
      <mesh position={[0, 3.3, -0.55]}><sphereGeometry args={[0.35, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /><Emas r={0.3} /></mesh>
      {[-0.2, 0, 0.2].map((dx, k) => <mesh key={k} position={[dx, 3.6 + (k === 1 ? 0.12 : 0), -0.55]}><coneGeometry args={[0.08, 0.3, 6]} /><Emas r={0.3} /></mesh>)}
      <mesh position={[0, 2.3, -0.4]}><octahedronGeometry args={[0.13, 0]} /><M c="#2a7fd4" e="#1a4f9a" ei={0.6 + 0.3 * Math.sin(frame / 12)} r={0.1} m={0.4} /></mesh>
      {/* sandaran tangan */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.82, 0.9, 0]}>
          <mesh position={[0, 0.25, 0]}><boxGeometry args={[0.2, 0.5, 1.1]} /><Emas r={0.35} /></mesh>
          <mesh position={[0, 0.55, 0.5]}><sphereGeometry args={[0.14, 14, 10]} /><Emas r={0.3} /></mesh>
        </group>
      ))}
    </group>
    {/* tirai belakang singgasana */}
    {Array.from({ length: 9 }).map((_, k) => (
      <mesh key={k} position={[-2.4 + k * 0.6, 4.2, -2.1 + Math.sin(k * 1.3) * 0.08]}><cylinderGeometry args={[0.32, 0.32, 8.4, 10, 1, true, 0, Math.PI]} /><M c={k % 2 ? '#6e1216' : '#7c1418'} r={1} side={2} /></mesh>
    ))}
    <mesh position={[0, 8.45, -2.1]}><boxGeometry args={[5.8, 0.3, 0.5]} /><Emas /></mesh>
  </group>
);

export default function AulaKerajaan({ frame = 0 }) {
  const pilar = [];
  [-4.6, 4.6].forEach((x, s) => [-2.5, -7, -11.5, -16].forEach((z, k) => pilar.push(<Pilar key={s + '-' + k} x={x} z={z} i={s * 4 + k} frame={frame} />)));
  return (
    <group>
      <Lantai />
      <Karpet />
      {pilar}
      {[[-4.6, -4.75], [4.6, -4.75], [-4.6, -9.25], [4.6, -9.25], [-4.6, -13.75], [4.6, -13.75]].map(([x, z], k) => (
        <Panji key={k} x={x * 1.0} z={z} frame={frame} i={k} />
      ))}
      {/* dinding samping dengan relung */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 8.2, 4.5, -9]}><boxGeometry args={[0.4, 9, 31]} /><M c="#b9ad99" r={0.6} /></mesh>
          {[-2.5, -7, -11.5, -16].map((z, k) => (
            <group key={k} position={[s * 7.95, 0, z - 2.25]}>
              <mesh position={[0, 3.2, 0]}><boxGeometry args={[0.15, 3.6, 1.8]} /><M c="#8f8473" r={0.6} /></mesh>
              <mesh position={[0, 5.0, 0]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.9, 20, 0, Math.PI]} /><M c="#8f8473" r={0.6} side={2} /></mesh>
              {/* guci di relung */}
              <mesh position={[-s * 0.2, 1.75, 0]}><sphereGeometry args={[0.32, 16, 12]} /><M c={k % 2 ? '#2a5b8c' : '#3a7a5a'} r={0.25} m={0.2} /></mesh>
              <mesh position={[-s * 0.2, 2.15, 0]}><cylinderGeometry args={[0.12, 0.2, 0.25, 14]} /><M c={k % 2 ? '#2a5b8c' : '#3a7a5a'} r={0.25} m={0.2} /></mesh>
              <mesh position={[-s * 0.2, 1.4, 0]}><boxGeometry args={[0.7, 0.1, 1.2]} /><M c={BATU[k % 4]} r={0.4} /></mesh>
            </group>
          ))}
          <mesh position={[s * 7.95, 0.25, -9]}><boxGeometry args={[0.3, 0.5, 31]} /><M c="#8f8473" r={0.5} /></mesh>
          <mesh position={[s * 7.95, 8.3, -9]}><boxGeometry args={[0.35, 0.3, 31]} /><Emas r={0.45} /></mesh>
        </group>
      ))}
      {/* dinding belakang + jendela lengkung */}
      <group position={[0, 0, -22.6]}>
        <mesh position={[0, 4.5, -0.1]}><boxGeometry args={[17, 9, 0.3]} /><M c="#b9ad99" r={0.6} /></mesh>
        {[-5.5, 5.5].map((x) => <JendelaLengkung key={x} x={x} y={4.2} />)}
        {[-5.5, 5.5].map((x) => <pointLight key={'l' + x} position={[x, 4.2, 1.2]} intensity={1.6} distance={8} color="#ffd9a0" />)}
      </group>
      <Singgasana frame={frame} />
      {/* langit-langit balok */}
      <mesh position={[0, 9.1, -9]}><boxGeometry args={[17, 0.3, 31]} /><M c="#3a2a20" /></mesh>
      {Array.from({ length: 8 }).map((_, k) => (
        <mesh key={k} position={[0, 8.85, 4 - k * 3.8]}><boxGeometry args={[16.5, 0.35, 0.4]} /><M c="#5a3d28" /></mesh>
      ))}
      {[-4.75, -13.75].map((z, k) => <LampuGantung key={k} z={z} frame={frame} i={k} />)}
      {/* debu melayang di cahaya */}
      {Array.from({ length: 16 }).map((_, k) => {
        const t = (frame / 300 + acak(k)) % 1;
        return <mesh key={'d' + k} position={[(acak(k + 4) - 0.5) * 8, 1 + t * 6, -6 - acak(k + 9) * 12]}><sphereGeometry args={[0.02, 6, 4]} /><M c="#fff2d0" e="#ffd9a0" ei={0.8 * Math.sin(t * Math.PI)} /></mesh>;
      })}
      <ambientLight intensity={0.25} color="#ffe2c0" />
    </group>
  );
}
