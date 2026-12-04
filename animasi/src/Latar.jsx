import React from 'react';

export const WAKTU = {
  siang: { langit: '#8fd3ff', atas: '#ffffff', bawah: '#7a8f6a', ambien: 1.1, matahari: 1.6, cahaya: '#fff6e0' },
  pagi: { langit: '#bfe6ff', atas: '#fff8ec', bawah: '#8a9a7a', ambien: 1.0, matahari: 1.4, cahaya: '#ffe9c4' },
  sore: { langit: '#ffb27a', atas: '#ffd9b0', bawah: '#6b5a4a', ambien: 0.9, matahari: 1.3, cahaya: '#ffb070' },
  malam: { langit: '#1b2a55', atas: '#b4bcff', bawah: '#2a2a3a', ambien: 1.05, matahari: 0.7, cahaya: '#c9d2ff' },
};

// Angka acak yang selalu sama (supaya tiap frame identik)
const acak = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const Kotak = ({ p, s, c, e }) => (
  <mesh position={p}>
    <boxGeometry args={s} />
    <meshLambertMaterial color={c} emissive={e || '#000000'} />
  </mesh>
);

const WARNA_GEDUNG = ['#f2c57c', '#e08e6d', '#9ec1cf', '#c6a4d8', '#f6e3b4', '#a3d9a5', '#f19ca1', '#d4d4d4'];

const Gedung = ({ x, z, w, h, d, warna, malam, seed }) => {
  const jendela = [];
  const kol = Math.max(1, Math.floor(w / 0.9));
  const bar = Math.max(1, Math.floor((h - 0.8) / 1.1));
  for (let i = 0; i < kol; i++) {
    for (let j = 0; j < bar; j++) {
      const nyala = malam && acak(seed * 31 + i * 7 + j) > 0.45;
      jendela.push(
        <Kotak key={i + '-' + j}
          p={[x - w / 2 + (i + 0.5) * (w / kol), 1 + j * 1.1, z + d / 2 + 0.01]}
          s={[0.45, 0.6, 0.02]}
          c={nyala ? '#ffe08a' : malam ? '#2a3350' : '#cfe8ff'}
          e={nyala ? '#c99a2e' : undefined} />
      );
    }
  }
  return (
    <group>
      <Kotak p={[x, h / 2, z]} s={[w, h, d]} c={warna} />
      <Kotak p={[x, h + 0.1, z]} s={[w + 0.15, 0.2, d + 0.15]} c="#6d6d6d" />
      {jendela}
    </group>
  );
};

const Pohon = ({ x, z, s = 1 }) => (
  <group position={[x, 0, z]} scale={s}>
    <mesh position={[0, 0.7, 0]}>
      <cylinderGeometry args={[0.12, 0.16, 1.4, 8]} />
      <meshLambertMaterial color="#7a5232" />
    </mesh>
    <mesh position={[0, 1.8, 0]}>
      <sphereGeometry args={[0.8, 14, 12]} />
      <meshLambertMaterial color="#4caf50" />
    </mesh>
    <mesh position={[0.35, 2.3, 0.1]}>
      <sphereGeometry args={[0.5, 12, 10]} />
      <meshLambertMaterial color="#5cc061" />
    </mesh>
  </group>
);

const Lampu = ({ x, z, malam }) => (
  <group position={[x, 0, z]}>
    <Kotak p={[0, 1.6, 0]} s={[0.08, 3.2, 0.08]} c="#555" />
    <Kotak p={[0.25, 3.15, 0]} s={[0.55, 0.08, 0.08]} c="#555" />
    <Kotak p={[0.48, 3.05, 0]} s={[0.22, 0.12, 0.22]} c={malam ? '#fff2a8' : '#ddd'} e={malam ? '#ffd76a' : undefined} />
  </group>
);

const Ruangan = ({ dinding = '#f1e3c8', lantai = '#c8935a', malam, children }) => (
  <group>
    <Kotak p={[0, -0.05, 0]} s={[14, 0.1, 10]} c={lantai} />
    <Kotak p={[0, 2.5, -3]} s={[14, 5, 0.1]} c={dinding} />
    <Kotak p={[-4.5, 2.5, 1]} s={[0.1, 5, 8]} c={dinding} />
    <Kotak p={[4.5, 2.5, 1]} s={[0.1, 5, 8]} c={dinding} />
    {/* jendela */}
    <Kotak p={[2.2, 2.6, -2.94]} s={[1.6, 1.3, 0.04]} c={malam ? '#1d2b55' : '#bfe6ff'} e={malam ? '#0b1430' : '#3c5d73'} />
    <Kotak p={[2.2, 2.6, -2.9]} s={[1.7, 0.06, 0.06]} c="#ffffff" />
    <Kotak p={[2.2, 2.6, -2.9]} s={[0.06, 1.4, 0.06]} c="#ffffff" />
    {/* lis bawah */}
    <Kotak p={[0, 0.08, -2.93]} s={[14, 0.16, 0.06]} c="#8a6a48" />
    {children}
  </group>
);

export const Latar = ({ jenis, waktu }) => {
  const malam = waktu === 'malam';
  switch (jenis) {
    case 'ruangan':
      return <Ruangan malam={malam} />;
    case 'kamar':
      return (
        <Ruangan dinding="#d9e7f5" lantai="#b98b63" malam={malam}>
          {/* kasur */}
          <Kotak p={[-2.6, 0.3, -1.6]} s={[2.2, 0.6, 1.5]} c="#6c8fd1" />
          <Kotak p={[-3.4, 0.68, -1.6]} s={[0.5, 0.2, 1.1]} c="#ffffff" />
          <Kotak p={[-2.6, 0.62, -1.6]} s={[1.5, 0.08, 1.52]} c="#f4d06f" />
          {/* meja belajar */}
          <Kotak p={[3.3, 0.75, -2.4]} s={[1.6, 0.08, 0.8]} c="#a5784d" />
          <Kotak p={[3.3, 0.37, -2.4]} s={[1.5, 0.74, 0.7]} c="#94693f" />
        </Ruangan>
      );
    case 'kelas': {
      const meja = [];
      for (let i = -1; i <= 1; i++) {
        for (let j = 0; j < 2; j++) {
          meja.push(
            <group key={i + '-' + j} position={[i * 2.2, 0, -1.0 - j * 1.05]}>
              <Kotak p={[0, 0.72, 0]} s={[1.2, 0.06, 0.7]} c="#c69c6d" />
              <Kotak p={[0, 0.36, 0]} s={[1.1, 0.7, 0.05]} c="#8d6e4f" />
            </group>
          );
        }
      }
      return (
        <Ruangan dinding="#e8efe0" lantai="#b88a5e" malam={malam}>
          <Kotak p={[-1, 2.2, -2.92]} s={[4.2, 1.8, 0.06]} c="#2f5d3a" />
          <Kotak p={[-1, 1.28, -2.85]} s={[4.3, 0.08, 0.15]} c="#8a6a48" />
          {meja}
        </Ruangan>
      );
    }
    case 'taman':
      return (
        <group>
          <Kotak p={[0, -0.05, 0]} s={[60, 0.1, 60]} c="#7cc66b" />
          <Kotak p={[0, 0.005, 1.2]} s={[60, 0.02, 1.8]} c="#e2cfa3" />
          {[-6, -3.2, 3.5, 6.5, -9, 9.5].map((x, i) => <Pohon key={i} x={x} z={-3 - (i % 3)} s={0.9 + acak(i) * 0.5} />)}
          <group position={[3.2, 0, -0.8]}>
            <Kotak p={[0, 0.45, 0]} s={[1.6, 0.08, 0.5]} c="#a0522d" />
            <Kotak p={[0, 0.8, -0.22]} s={[1.6, 0.5, 0.06]} c="#a0522d" />
            <Kotak p={[-0.7, 0.22, 0]} s={[0.08, 0.45, 0.45]} c="#444" />
            <Kotak p={[0.7, 0.22, 0]} s={[0.08, 0.45, 0.45]} c="#444" />
          </group>
          {malam ? <Lampu x={-2.8} z={-0.5} malam /> : null}
        </group>
      );
    case 'kota':
    case 'jalan':
    default: {
      const kota = jenis === 'kota';
      const gedung = [];
      let x = -16;
      let i = 0;
      while (x < 16) {
        const w = 2.4 + acak(i) * 2;
        const h = (kota ? 7 : 3.5) + acak(i + 50) * (kota ? 9 : 4);
        gedung.push(
          <Gedung key={i} x={x + w / 2} z={-6.5 - acak(i + 9) * 1.5} w={w} h={h} d={2.5}
            warna={WARNA_GEDUNG[i % WARNA_GEDUNG.length]} malam={malam} seed={i} />
        );
        x += w + 0.25;
        i++;
      }
      const garis = [];
      for (let k = -15; k <= 15; k += 2) garis.push(<Kotak key={k} p={[k, 0.012, -2.6]} s={[1, 0.02, 0.12]} c="#f5f5f5" />);
      return (
        <group>
          <Kotak p={[0, -0.05, 0]} s={[60, 0.1, 60]} c={kota ? '#9a9aa2' : '#8cc77a'} />
          {/* trotoar tempat karakter berdiri */}
          <Kotak p={[0, 0.01, 0.8]} s={[60, 0.02, 3]} c="#cfcfcf" />
          {/* jalan raya */}
          <Kotak p={[0, 0.0, -2.6]} s={[60, 0.02, 3.6]} c="#3d3d46" />
          {garis}
          {/* trotoar seberang */}
          <Kotak p={[0, 0.06, -5.2]} s={[60, 0.12, 1.6]} c="#c4c4c4" />
          {gedung}
          <Lampu x={-3.5} z={-0.4} malam={malam} />
          <Lampu x={4.5} z={-0.4} malam={malam} />
          {!kota ? <Pohon x={-7} z={-0.2} s={0.9} /> : null}
          {!kota ? <Pohon x={7.5} z={-0.2} s={1.1} /> : null}
        </group>
      );
    }
  }
};
