import React from 'react';

export const meta = {
  nama: 'dek_kapal',
  jenis: 'latar',
  keterangan: 'dek kapal layar kayu tua di tengah laut: papan dek, pagar, tiang & layar tergulung, tali-temali, meriam, tong, peti, kemudi di anjungan belakang, bendera berkibar, kapal mengayun pelan',
  ukuran: 30,
};

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const M = ({ c, r = 0.85, m = 0, e, ei = 1, side, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    side={side} transparent={op != null} opacity={op ?? 1} />
);
const PAPAN = ['#9a6b3f', '#8a5e36', '#a8774a', '#7d5430', '#93663c', '#b0824f'];
const KAYU_GELAP = ['#5a3a22', '#4c311d', '#634128'];
const TALI = '#c8ad7f';

/* tali lurus antara dua titik */
const Tali = ({ a, b, t = 0.025, c = TALI }) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const L = Math.hypot(dx, dy, dz);
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  // arahkan silinder (sumbu Y) ke vektor a→b
  const yaw = Math.atan2(dx, dz), pitch = Math.acos(dy / L);
  return (
    <mesh position={mid} rotation={[pitch, yaw, 0, 'YXZ']}>
      <cylinderGeometry args={[t, t, L, 6]} /><M c={c} r={1} />
    </mesh>
  );
};

/* ---------- dek ---------- */
const Dek = () => {
  const papan = [];
  let n = 0;
  for (let x = -6.6; x <= 6.6; x += 0.42) {
    // papan dipotong-potong dengan sambungan berselang
    let z = 6 + acak(n) * 1.5;
    while (z > -13) {
      const p = 2.2 + acak(n + 1) * 2.2;
      const zz = Math.max(-13, z - p);
      papan.push(
        <mesh key={n} position={[x, 0.02 + (acak(n + 2) - 0.5) * 0.008, (z + zz) / 2]}>
          <boxGeometry args={[0.4, 0.08, z - zz - 0.02]} /><M c={PAPAN[Math.floor(acak(n + 3) * PAPAN.length)]} />
        </mesh>
      );
      // paku di ujung papan
      if (n % 2 === 0) papan.push(<mesh key={'p' + n} position={[x, 0.065, zz + 0.08]}><sphereGeometry args={[0.018, 6, 4]} /><M c="#3a3634" m={0.7} r={0.5} /></mesh>);
      z = zz; n++;
    }
  }
  return <group>{papan}</group>;
};

/* ---------- pagar sisi kapal ---------- */
const Pagar = ({ s }) => {
  const tiang = [];
  for (let z = 5.5, k = 0; z > -10.5; z -= 0.55, k++) {
    tiang.push(
      <mesh key={k} position={[s * 6.85, 0.5, z]}><cylinderGeometry args={[0.045, 0.055, 0.8, 8]} /><M c={KAYU_GELAP[k % 3]} /></mesh>
    );
  }
  return (
    <group>
      {/* dinding lambung atas */}
      <mesh position={[s * 7.0, 0.35, -2.5]}><boxGeometry args={[0.22, 0.7, 17]} /><M c="#6e4728" /></mesh>
      <mesh position={[s * 7.12, 0.12, -2.5]}><boxGeometry args={[0.06, 0.08, 17]} /><M c="#c9a04a" r={0.35} m={0.7} /></mesh>
      {tiang}
      <mesh position={[s * 6.85, 0.95, -2.5]}><boxGeometry args={[0.22, 0.12, 16.2]} /><M c="#5a3a22" /></mesh>
      {/* lubang meriam & meriam */}
      {[2.5, -1.5, -5.5].map((z, k) => <Meriam key={k} x={s * 6.1} z={z} s={s} />)}
    </group>
  );
};

const Meriam = ({ x, z, s }) => (
  <group position={[x, 0, z]} rotation={[0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
    {/* kereta kayu */}
    <mesh position={[0, 0.28, 0]}><boxGeometry args={[0.7, 0.3, 1.1]} /><M c="#5a3a22" /></mesh>
    {[-0.36, 0.36].map((dx) => [-0.4, 0.4].map((dz) => (
      <mesh key={dx + '' + dz} position={[dx, 0.14, dz]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.14, 0.14, 0.08, 14]} /><M c="#4c311d" /></mesh>
    )))}
    {/* laras */}
    <mesh position={[0, 0.55, -0.15]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.13, 0.19, 1.6, 18]} /><M c="#2b2d30" m={0.85} r={0.35} /></mesh>
    {[-0.6, 0, 0.5].map((dz) => <mesh key={dz} position={[0, 0.55, dz - 0.15]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.17 - dz * 0.02, 0.025, 6, 20]} /><M c="#3a3d41" m={0.85} r={0.35} /></mesh>)}
    <mesh position={[0, 0.55, 0.7]}><sphereGeometry args={[0.1, 10, 8]} /><M c="#2b2d30" m={0.85} r={0.35} /></mesh>
    {/* tumpukan peluru */}
    {[[0.45, 0.6], [0.65, 0.6], [0.55, 0.42]].map(([dx, dz], k) => (
      <mesh key={k} position={[dx, 0.12 + (k === 2 ? 0.14 : 0), dz]}><sphereGeometry args={[0.11, 12, 10]} /><M c="#1f2022" m={0.8} r={0.4} /></mesh>
    ))}
  </group>
);

/* ---------- tiang utama + layar tergulung + tali ---------- */
const Tiang = ({ z, tinggi, frame }) => {
  const kibar = Math.sin(frame / 6) * 0.25;
  return (
    <group position={[1.8, 0, z]}>
      <mesh position={[0, tinggi / 2, 0]}><cylinderGeometry args={[0.2, 0.3, tinggi, 18]} /><M c="#7a5230" /></mesh>
      {[1.2, 3.5, 6.0].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.27 - y * 0.008, 0.035, 6, 20]} /><M c="#3a3d41" m={0.8} r={0.4} /></mesh>)}
      {/* tiang melintang (yard) + layar tergulung */}
      {[tinggi * 0.45, tinggi * 0.78].map((y, k) => (
        <group key={k} position={[0, y, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.09, 0.09, 7 - k * 2, 12]} /><M c="#6b4628" /></mesh>
          <mesh position={[0, -0.18, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.2, 5.6 - k * 2, 6, 14]} /><M c="#e9dcc0" r={1} /></mesh>
          {/* tali pengikat layar */}
          {Array.from({ length: 6 - k * 2 }).map((_, j) => (
            <mesh key={j} position={[-2.4 + k + j * (4.8 - k * 2) / Math.max(1, 5 - k * 2), -0.18, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.215, 0.02, 6, 16]} /><M c={TALI} r={1} />
            </mesh>
          ))}
        </group>
      ))}
      {/* sarang pengintai */}
      <group position={[0, tinggi * 0.62, 0]}>
        <mesh><cylinderGeometry args={[0.7, 0.55, 0.45, 16, 1, true]} /><M c="#6b4628" side={2} /></mesh>
        <mesh position={[0, -0.22, 0]}><cylinderGeometry args={[0.55, 0.55, 0.06, 16]} /><M c="#5a3a22" /></mesh>
      </group>
      {/* bendera di puncak */}
      <group position={[0, tinggi + 0.1, 0]}>
        {[0, 1, 2, 3].map((k) => (
          <mesh key={k} position={[0.2 + k * 0.3, -0.3 + Math.sin(frame / 6 - k) * 0.04 * k, Math.sin(frame / 6 - k * 0.9) * 0.08 * k]}
            rotation={[0, kibar * k * 0.4, 0]}>
            <boxGeometry args={[0.31, 0.5, 0.02]} /><M c={k % 2 ? '#b02a2a' : '#c93434'} r={1} />
          </mesh>
        ))}
      </group>
      {/* tali-temali ke pagar */}
      {[-1, 1].map((s) => [0.4, -0.8, -2.0].map((dz, j) => (
        <Tali key={s + '' + j} a={[s * 0.25, tinggi * 0.6, 0]} b={[s * 6.85 - 1.8, 1.0, dz]} t={0.022} />
      )))}
      {[-1, 1].map((s) => [0.6, 1.4, 2.2].map((h, j) => (
        <Tali key={'r' + s + j} a={[s * (6.85 - h * 0.4) - 1.8, 1.0 + h, 0.4 - h * 0.25]} b={[s * (6.85 - h * 0.4) - 1.8, 1.0 + h, -2.0 + h * 0.25]} t={0.014} />
      )))}
    </group>
  );
};

/* ---------- anjungan belakang + kemudi ---------- */
const Anjungan = ({ frame }) => {
  const putar = Math.sin(frame / 40) * 0.25;
  return (
    <group position={[0, 0, -11]}>
      <mesh position={[0, 0.75, -1.2]}><boxGeometry args={[14, 1.5, 4]} /><M c="#6e4728" /></mesh>
      {Array.from({ length: 30 }).map((_, k) => (
        <mesh key={k} position={[-6.6 + k * 0.455, 1.52, -1.2]}><boxGeometry args={[0.44, 0.06, 4]} /><M c={PAPAN[k % 6]} /></mesh>
      ))}
      {/* tangga */}
      {[0, 1, 2, 3, 4].map((k) => (
        <mesh key={k} position={[-4.2, 0.15 + k * 0.3, 1.1 - k * 0.28]}><boxGeometry args={[1.4, 0.08, 0.32]} /><M c={PAPAN[(k + 2) % 6]} /></mesh>
      ))}
      {[-4.9, -3.5].map((x) => <mesh key={x} position={[x, 0.85, 0.5]} rotation={[0.85, 0, 0]}><boxGeometry args={[0.08, 0.08, 2.2]} /><M c="#5a3a22" /></mesh>)}
      {/* pagar anjungan */}
      {Array.from({ length: 22 }).map((_, k) => (
        <mesh key={'b' + k} position={[-6.3 + k * 0.6, 1.9, 0.75]}><cylinderGeometry args={[0.04, 0.05, 0.7, 8]} /><M c={KAYU_GELAP[k % 3]} /></mesh>
      ))}
      <mesh position={[0, 2.28, 0.75]}><boxGeometry args={[13.2, 0.1, 0.16]} /><M c="#5a3a22" /></mesh>
      {/* roda kemudi */}
      <group position={[1.2, 2.55, -0.6]} rotation={[0, 0, putar]}>
        <mesh><torusGeometry args={[0.55, 0.05, 8, 28]} /><M c="#7a4f2a" /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.16, 12]} /><M c="#c9a04a" m={0.7} r={0.35} /></mesh>
        {Array.from({ length: 8 }).map((_, k) => (
          <group key={k} rotation={[0, 0, (k / 8) * Math.PI * 2]}>
            <mesh position={[0, 0.42, 0]}><cylinderGeometry args={[0.025, 0.025, 0.85, 6]} /><M c="#7a4f2a" /></mesh>
            <mesh position={[0, 0.78, 0]}><cylinderGeometry args={[0.035, 0.03, 0.22, 8]} /><M c="#6b4628" /></mesh>
          </group>
        ))}
      </group>
      <mesh position={[1.2, 2.0, -0.75]}><boxGeometry args={[0.3, 0.9, 0.3]} /><M c="#5a3a22" /></mesh>
      {/* lentera buritan */}
      {[-5.8, 5.8].map((x, k) => (
        <group key={x} position={[x, 2.8, 0.7]}>
          <mesh position={[0, -0.4, 0]}><cylinderGeometry args={[0.04, 0.04, 0.8, 6]} /><M c="#2e2b28" /></mesh>
          <mesh><cylinderGeometry args={[0.13, 0.13, 0.3, 12]} /><M c="#ffe2a0" e="#ffb347" ei={1.4 + 0.3 * Math.sin(frame * 0.4 + k * 2)} /></mesh>
          <mesh position={[0, 0.2, 0]}><coneGeometry args={[0.17, 0.14, 12]} /><M c="#2e2b28" m={0.6} r={0.5} /></mesh>
        </group>
      ))}
    </group>
  );
};

/* ---------- barang di dek ---------- */
const Tong = ({ p, c = '#7a5733' }) => (
  <group position={p}>
    <mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.36, 0.32, 0.9, 16]} /><M c={c} /></mesh>
    <mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.375, 0.375, 0.5, 16, 1, true]} /><M c={c} /></mesh>
    {[0.1, 0.8].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.34, 0.02, 6, 20]} /><M c="#3a3d41" m={0.8} r={0.4} /></mesh>)}
  </group>
);
const Peti = ({ p, r = 0, s = 1, c = '#8a6a42' }) => (
  <group position={p} rotation={[0, r, 0]} scale={s}>
    <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.8, 0.6, 0.6]} /><M c={c} /></mesh>
    {[-0.37, 0.37].map((x) => <mesh key={x} position={[x, 0.3, 0.305]}><boxGeometry args={[0.06, 0.6, 0.02]} /><M c="#5a4028" /></mesh>)}
    {[0.05, 0.55].map((y) => <mesh key={y} position={[0, y, 0.305]}><boxGeometry args={[0.8, 0.06, 0.02]} /><M c="#5a4028" /></mesh>)}
    <mesh position={[0, 0.3, 0.31]} rotation={[0, 0, 0.64]}><boxGeometry args={[0.92, 0.06, 0.02]} /><M c="#5a4028" /></mesh>
  </group>
);
const GulunganTali = ({ p }) => (
  <group position={p}>
    {[0, 1, 2, 3].map((k) => <mesh key={k} position={[0, 0.04 + k * 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.32 - k * 0.04, 0.035, 6, 24]} /><M c={TALI} r={1} /></mesh>)}
  </group>
);

/* ---------- laut ---------- */
const Laut = ({ frame }) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.4, -30]}><planeGeometry args={[220, 120]} /><M c="#1f5f86" r={0.25} m={0.1} /></mesh>
    {Array.from({ length: 40 }).map((_, k) => {
      const x = (acak(k) - 0.5) * 60, z = -12 - acak(k + 5) * 50;
      if (Math.abs(x) < 8 && z > -16) return null;
      const t = frame / 30 + acak(k + 9) * 6;
      return (
        <mesh key={k} position={[x + Math.sin(t) * 0.4, -1.35, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.25 + 0.2 * Math.sin(t * 1.3), 1]}>
          <circleGeometry args={[0.6 + acak(k + 2) * 0.9, 10]} /><M c="#e8f4fb" r={0.6} op={0.55 + 0.25 * Math.sin(t)} />
        </mesh>
      );
    })}
    {/* pulau jauh */}
    <mesh position={[-28, -1.4, -70]} scale={[1, 0.35, 0.6]}><sphereGeometry args={[9, 16, 10]} /><M c="#4f6f4a" /></mesh>
    <mesh position={[-20, -1.4, -72]} scale={[1, 0.25, 0.6]}><sphereGeometry args={[6, 16, 10]} /><M c="#5c7c55" /></mesh>
  </group>
);

export default function DekKapal({ frame = 0, malam = false }) {
  const goyang = Math.sin(frame / 45) * 0.025, angguk = Math.sin(frame / 60 + 1) * 0.012;
  return (
    <group>
      <Laut frame={frame} />
      <group rotation={[angguk, 0, goyang]} position={[0, Math.sin(frame / 38) * 0.04, 0]}>
        {/* lambung di bawah dek (terlihat dari jauh) */}
        <mesh position={[0, -0.7, -3]}><boxGeometry args={[14.2, 1.4, 20]} /><M c="#4c311d" /></mesh>
        <Dek />
        <Pagar s={1} /><Pagar s={-1} />
        <Tiang z={-4.5} tinggi={11} frame={frame} />
        <Anjungan frame={frame} />
        {/* lubang palka + kisi */}
        <group position={[0, 0.07, -7.6]}>
          <mesh><boxGeometry args={[2.4, 0.14, 1.8]} /><M c="#5a3a22" /></mesh>
          {Array.from({ length: 6 }).map((_, k) => <mesh key={k} position={[-1.0 + k * 0.4, 0.08, 0]}><boxGeometry args={[0.06, 0.04, 1.6]} /><M c="#3a2716" /></mesh>)}
          {Array.from({ length: 4 }).map((_, k) => <mesh key={'z' + k} position={[0, 0.08, -0.6 + k * 0.4]}><boxGeometry args={[2.2, 0.04, 0.06]} /><M c="#3a2716" /></mesh>)}
        </group>
        <Tong p={[-5.2, 0.06, -2.8]} /><Tong p={[-4.5, 0.06, -3.4]} c="#6b4a2b" /><Tong p={[-5.3, 0.96, -3.1]} c="#5a3d22" />
        <Peti p={[5.0, 0.06, -3.2]} r={0.3} /><Peti p={[4.4, 0.06, -4.0]} r={-0.2} c="#7a5a38" /><Peti p={[4.9, 0.66, -3.5]} r={0.1} s={0.75} />
        <GulunganTali p={[3.8, 0.06, -1.2]} />
        <GulunganTali p={[-3.9, 0.06, -6.5]} />
        {/* ember & pel */}
        <group position={[-4.0, 0.06, -0.9]}>
          <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.2, 0.16, 0.4, 14]} /><M c="#7a5733" /></mesh>
          <mesh position={[0, 0.4, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.2, 0.015, 6, 18]} /><M c="#3a3d41" m={0.8} /></mesh>
          <mesh position={[0.25, 0.7, 0]} rotation={[0, 0, -0.3]}><cylinderGeometry args={[0.02, 0.02, 1.4, 6]} /><M c="#8a6a42" /></mesh>
        </group>
      </group>
      {/* burung camar */}
      {[0, 1, 2].map((k) => {
        const t = frame / 50 + k * 2.1;
        return (
          <group key={k} position={[-8 + ((t * 3) % 22), 9 + Math.sin(t * 2) * 0.6 + k, -18 - k * 4]} rotation={[0, 0, Math.sin(frame / 4 + k) * 0.35]}>
            {[-1, 1].map((s) => <mesh key={s} position={[s * 0.25, 0, 0]} rotation={[0, 0, s * (0.35 + Math.sin(frame / 4 + k) * 0.3)]}><boxGeometry args={[0.5, 0.03, 0.12]} /><M c="#f4f4f4" /></mesh>)}
          </group>
        );
      })}
      {malam ? <pointLight position={[0, 3, -10]} intensity={3} distance={14} color="#ffb860" /> : null}
    </group>
  );
}
