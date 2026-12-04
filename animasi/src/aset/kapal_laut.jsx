import React from 'react';

export const meta = {
  nama: 'kapal_laut',
  jenis: 'properti',
  keterangan: 'kapal penumpang putih dengan lambung merah-biru, dua cerobong, bergoyang pelan',
  ukuran: 4.2,
};

const M = ({ c, e }) => <meshLambertMaterial color={c} emissive={e || '#000000'} />;

export default function KapalLaut({ warna = '#1f4e8c', malam = false, frame = 0 }) {
  const goyang = Math.sin(frame / 18) * 0.03;
  const naik = Math.sin(frame / 22) * 0.04;
  const jendela = malam ? '#ffe9a6' : '#2b3f57';
  return (
    <group position={[0, 0.05 + naik, 0]} rotation={[goyang, 0, goyang * 0.5]}>
      {/* lambung */}
      <mesh position={[0, 0.35, 0]}><boxGeometry args={[3.6, 0.7, 1.1]} /><M c={warna} /></mesh>
      <mesh position={[1.95, 0.42, 0]} rotation={[0, 0, 0.25]}><boxGeometry args={[0.5, 0.62, 1.1]} /><M c={warna} /></mesh>
      <mesh position={[0, 0.06, 0]}><boxGeometry args={[3.5, 0.12, 1.05]} /><M c="#c0392b" /></mesh>
      {/* geladak & kabin */}
      <mesh position={[0, 0.72, 0]}><boxGeometry args={[3.7, 0.06, 1.12]} /><M c="#e8e2d0" /></mesh>
      <mesh position={[-0.3, 1.05, 0]}><boxGeometry args={[2.4, 0.6, 0.9]} /><M c="#ffffff" /></mesh>
      <mesh position={[-0.5, 1.5, 0]}><boxGeometry args={[1.6, 0.4, 0.8]} /><M c="#f4f4f4" /></mesh>
      {[-1.3, -0.8, -0.3, 0.2, 0.7].map((x) => (
        <mesh key={x} position={[x, 1.08, 0.455]}><boxGeometry args={[0.28, 0.18, 0.02]} /><M c={jendela} e={malam ? '#806a2a' : null} /></mesh>
      ))}
      {/* cerobong */}
      {[-0.9, -0.1].map((x) => (
        <group key={x} position={[x, 1.95, 0]}>
          <mesh><cylinderGeometry args={[0.16, 0.2, 0.55, 14]} /><M c="#e74c3c" /></mesh>
          <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.17, 0.17, 0.08, 14]} /><M c="#222222" /></mesh>
        </group>
      ))}
      {/* tiang */}
      <mesh position={[1.2, 1.4, 0]}><cylinderGeometry args={[0.03, 0.03, 1.3, 8]} /><M c="#555555" /></mesh>
    </group>
  );
}
