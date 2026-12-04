import React, { useMemo } from 'react';
import * as THREE from 'three';

const halus = (p) => p * p * (3 - 2 * p);
const klem = (v, a, b) => Math.max(a, Math.min(b, v));

const Kotak = ({ p, s, c, e, r }) => (
  <mesh position={p} rotation={r || [0, 0, 0]}>
    <boxGeometry args={s} />
    <meshLambertMaterial color={c} emissive={e || '#000000'} />
  </mesh>
);
const Roda = ({ p, r = 0.32 }) => (
  <mesh position={p} rotation={[Math.PI / 2, 0, 0]}>
    <cylinderGeometry args={[r, r, 0.22, 16]} />
    <meshLambertMaterial color="#1e1e1e" />
  </mesh>
);

const Truk = ({ warna = '#f5c518', malam }) => (
  <group>
    <Kotak p={[-0.6, 1.25, 0]} s={[3.2, 2, 1.9]} c={warna} />
    <Kotak p={[-0.6, 2.28, 0]} s={[3.25, 0.08, 1.95]} c="#d9a900" />
    <Kotak p={[1.7, 0.95, 0]} s={[1.3, 1.4, 1.8]} c="#e8e8e8" />
    <Kotak p={[2.15, 1.25, 0]} s={[0.42, 0.6, 1.6]} c={malam ? '#ffe9a0' : '#9fd2ff'} e={malam ? '#806a20' : undefined} />
    <Kotak p={[2.37, 0.55, 0.62]} s={[0.05, 0.2, 0.3]} c="#fff7c2" e="#c9b24a" />
    <Kotak p={[2.37, 0.55, -0.62]} s={[0.05, 0.2, 0.3]} c="#fff7c2" e="#c9b24a" />
    <Kotak p={[-0.6, 1.3, 0.96]} s={[2.2, 0.35, 0.02]} c="#2e7d32" />
    <Roda p={[-1.5, 0.32, 0.9]} /><Roda p={[-1.5, 0.32, -0.9]} />
    <Roda p={[1.6, 0.32, 0.9]} /><Roda p={[1.6, 0.32, -0.9]} />
  </group>
);

const Mobil = ({ warna = '#e53935' }) => (
  <group>
    <Kotak p={[0, 0.55, 0]} s={[2.6, 0.6, 1.3]} c={warna} />
    <Kotak p={[-0.15, 1.05, 0]} s={[1.5, 0.5, 1.2]} c={warna} />
    <Kotak p={[-0.15, 1.05, 0]} s={[1.3, 0.38, 1.22]} c="#a8dcff" />
    <Roda p={[-0.85, 0.28, 0.65]} r={0.28} /><Roda p={[-0.85, 0.28, -0.65]} r={0.28} />
    <Roda p={[0.85, 0.28, 0.65]} r={0.28} /><Roda p={[0.85, 0.28, -0.65]} r={0.28} />
  </group>
);

const Motor = ({ warna = '#1e88e5' }) => (
  <group>
    <Roda p={[-0.55, 0.3, 0]} r={0.3} /><Roda p={[0.55, 0.3, 0]} r={0.3} />
    <Kotak p={[0, 0.62, 0]} s={[1.0, 0.28, 0.3]} c={warna} />
    <Kotak p={[-0.2, 0.82, 0]} s={[0.6, 0.1, 0.3]} c="#222" />
    <Kotak p={[0.5, 0.95, 0]} s={[0.06, 0.5, 0.06]} c="#555" />
    <Kotak p={[0.5, 1.2, 0]} s={[0.06, 0.06, 0.6]} c="#555" />
  </group>
);

const KantongSampah = ({ warna = '#222222' }) => (
  <group>
    <mesh position={[0, 0.32, 0]} scale={[1, 0.85, 1]}>
      <sphereGeometry args={[0.36, 16, 12]} />
      <meshLambertMaterial color={warna} />
    </mesh>
    <mesh position={[0, 0.66, 0]}>
      <coneGeometry args={[0.1, 0.18, 8]} />
      <meshLambertMaterial color={warna} />
    </mesh>
  </group>
);

const TongSampah = ({ warna = '#2e7d32' }) => (
  <group>
    <mesh position={[0, 0.45, 0]}>
      <cylinderGeometry args={[0.32, 0.27, 0.9, 16]} />
      <meshLambertMaterial color={warna} />
    </mesh>
    <mesh position={[0, 0.93, 0]}>
      <cylinderGeometry args={[0.35, 0.35, 0.07, 16]} />
      <meshLambertMaterial color="#1b5e20" />
    </mesh>
  </group>
);

const Meja = ({ warna = '#a5784d' }) => (
  <group>
    <Kotak p={[0, 0.75, 0]} s={[1.4, 0.08, 0.8]} c={warna} />
    {[[-0.62, -0.32], [0.62, -0.32], [-0.62, 0.32], [0.62, 0.32]].map(([x, z], i) => (
      <Kotak key={i} p={[x, 0.37, z]} s={[0.07, 0.74, 0.07]} c="#6b4a2e" />
    ))}
  </group>
);

const Kursi = ({ warna = '#8d6e4f' }) => (
  <group>
    <Kotak p={[0, 0.45, 0]} s={[0.55, 0.07, 0.55]} c={warna} />
    <Kotak p={[0, 0.8, -0.25]} s={[0.55, 0.65, 0.06]} c={warna} />
    {[[-0.23, -0.23], [0.23, -0.23], [-0.23, 0.23], [0.23, 0.23]].map(([x, z], i) => (
      <Kotak key={i} p={[x, 0.22, z]} s={[0.05, 0.45, 0.05]} c="#5d4037" />
    ))}
  </group>
);

const Papan = ({ warna = '#e53935' }) => (
  <group>
    <Kotak p={[0, 1.1, 0]} s={[0.08, 2.2, 0.08]} c="#666" />
    <Kotak p={[0, 2.25, 0]} s={[1.3, 0.75, 0.06]} c={warna} />
    <Kotak p={[0, 2.25, 0.035]} s={[1.1, 0.12, 0.01]} c="#ffffff" />
  </group>
);

const Gelas = ({ warna = '#c69c6d' }) => (
  <group>
    <mesh position={[0, 0.15, 0]}>
      <cylinderGeometry args={[0.1, 0.08, 0.3, 14]} />
      <meshLambertMaterial color={warna} transparent opacity={0.9} />
    </mesh>
    <Kotak p={[0.03, 0.38, 0]} s={[0.025, 0.25, 0.025]} c="#ff4f8b" />
  </group>
);

const Piring = ({ warna = '#ffb74d' }) => (
  <group>
    <mesh position={[0, 0.04, 0]}>
      <cylinderGeometry args={[0.3, 0.25, 0.06, 20]} />
      <meshLambertMaterial color="#fafafa" />
    </mesh>
    <mesh position={[0, 0.12, 0]} scale={[1, 0.5, 1]}>
      <sphereGeometry args={[0.2, 14, 10]} />
      <meshLambertMaterial color={warna} />
    </mesh>
  </group>
);

const Hp = ({ warna = '#222' }) => (
  <group>
    <Kotak p={[0, 0, 0]} s={[0.18, 0.34, 0.03]} c={warna} />
    <Kotak p={[0, 0, 0.017]} s={[0.15, 0.29, 0.005]} c="#6fc3ff" e="#2a6f99" />
  </group>
);

const Buku = ({ warna = '#3f51b5' }) => <Kotak p={[0, 0.04, 0]} s={[0.45, 0.08, 0.32]} c={warna} />;

const Pohon = () => (
  <group>
    <mesh position={[0, 0.7, 0]}>
      <cylinderGeometry args={[0.12, 0.16, 1.4, 8]} />
      <meshLambertMaterial color="#7a5232" />
    </mesh>
    <mesh position={[0, 1.8, 0]}>
      <sphereGeometry args={[0.8, 14, 12]} />
      <meshLambertMaterial color="#4caf50" />
    </mesh>
  </group>
);

const KotakBarang = ({ warna = '#c8a165' }) => <Kotak p={[0, 0.3, 0]} s={[0.6, 0.6, 0.6]} c={warna} />;

const Uang = ({ warna = '#66bb6a' }) => (
  <group>
    {[0, 1, 2, 3].map((i) => <Kotak key={i} p={[0, 0.03 + i * 0.035, 0]} s={[0.5, 0.03, 0.25]} c={warna} r={[0, i * 0.15, 0]} />)}
  </group>
);


// ---- tulisan di benda (label harga, papan, kemasan): tekstur kanvas, selalu tajam ----
const Tulisan = ({ teks, lebar = 1, tinggi = 0.5, latar = '#fff7d6', warna = '#2b1e16', p = [0, 0, 0], miring = 0 }) => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * tinggi / lebar);
    const g = c.getContext('2d');
    g.fillStyle = latar; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = '#2b1e16'; g.lineWidth = 14; g.strokeRect(7, 7, c.width - 14, c.height - 14);
    g.fillStyle = warna; g.textAlign = 'center'; g.textBaseline = 'middle';
    const t = String(teks || '');
    let uk = c.height * 0.62;
    g.font = `900 ${uk}px "Baloo 2", "Arial Black", sans-serif`;
    while (g.measureText(t).width > c.width * 0.86 && uk > 20) { uk -= 4; g.font = `900 ${uk}px "Baloo 2", "Arial Black", sans-serif`; }
    g.fillText(t, c.width / 2, c.height / 2 + uk * 0.05);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
  }, [teks, lebar, tinggi, latar, warna]);
  return (
    <mesh position={p} rotation={[miring, 0, 0]} userData={{ tetapMaterial: true }}>
      <planeGeometry args={[lebar, tinggi]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
};

// rak minimarket berisi barang warna-warni (label harga kecil di tiap tingkat)
const Rak = ({ warna = '#d9dde3', teks }) => {
  const warnaBarang = ['#e53935', '#ffb300', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00', '#00acc1', '#f06292'];
  const barang = [];
  [0.35, 0.95, 1.55].forEach((y, t) => {
    for (let i = 0; i < 7; i++) {
      const h = 0.32 + ((i * 7 + t * 3) % 5) * 0.04;
      barang.push(<Kotak key={`${t}-${i}`} p={[-1.05 + i * 0.35, y + h / 2 + 0.03, 0.05]} s={[0.26, h, 0.26]} c={warnaBarang[(i + t * 3) % warnaBarang.length]} />);
    }
  });
  return (
    <group>
      <Kotak p={[0, 1.05, -0.2]} s={[2.6, 2.1, 0.08]} c={warna} />
      {[-1.27, 1.27].map((x) => <Kotak key={x} p={[x, 1.05, 0]} s={[0.07, 2.1, 0.5]} c="#9aa1ab" />)}
      {[0.33, 0.93, 1.53, 2.08].map((y) => <Kotak key={y} p={[0, y, 0]} s={[2.6, 0.05, 0.5]} c="#b8bec7" />)}
      {barang}
      {[0.27, 0.87, 1.47].map((y, t) => <Tulisan key={y} teks={t === 1 && teks ? teks : ['9.900', '4.900', '14.900'][t]} lebar={0.42} tinggi={0.11} latar="#ffe14d" p={[-0.6 + t * 0.55, y, 0.26]} />)}
    </group>
  );
};

// label harga besar (kartu kuning di tiang kecil) — teks wajib diisi, mis. "Rp9.900"
const LabelHarga = ({ warna = '#ffe14d', teks = 'Rp9.900' }) => (
  <group>
    <Kotak p={[0, 0.45, -0.02]} s={[0.05, 0.9, 0.05]} c="#888" />
    <Kotak p={[0, 1.15, -0.03]} s={[1.24, 0.6, 0.04]} c="#2b1e16" />
    <Tulisan teks={teks} lebar={1.16} tinggi={0.52} latar={warna} p={[0, 1.15, 0.0]} />
  </group>
);

// kasir: meja kasir + mesin kasir dengan layar angka
const Kasir = ({ warna = '#e9edf2', teks }) => (
  <group>
    <Kotak p={[0, 0.5, 0]} s={[2.2, 1.0, 0.8]} c={warna} />
    <Kotak p={[0, 1.02, 0]} s={[2.3, 0.05, 0.9]} c="#5d6670" />
    <Kotak p={[0.5, 1.2, 0]} s={[0.55, 0.3, 0.45]} c="#37404a" />
    <Tulisan teks={teks || 'Rp9.900'} lebar={0.5} tinggi={0.18} latar="#0f2a1a" warna="#7dff9b" p={[0.5, 1.45, 0.05]} miring={-0.25} />
  </group>
);

const JENIS = {
  truk: Truk, truk_sampah: Truk, mobil: Mobil, motor: Motor,
  kantong_sampah: KantongSampah, tong_sampah: TongSampah,
  meja: Meja, kursi: Kursi, papan: Papan, gelas: Gelas, boba: Gelas,
  piring: Piring, makanan: Piring, hp: Hp, buku: Buku, pohon: Pohon,
  kotak: KotakBarang, kardus: KotakBarang, uang: Uang,
  rak: Rak, rak_minimarket: Rak, label_harga: LabelHarga, kasir: Kasir,
};

const TEKS_SENDIRI = new Set(['rak', 'rak_minimarket', 'label_harga', 'kasir']);

export const Properti = ({ data, frame, durasi, malam }) => {
  const Komp = JENIS[data.jenis];
  if (!Komp) return null;
  const x0 = data.x ?? 0;
  let x = x0;
  if (data.ke_x != null) {
    const mulai = data.mulai ?? 0;      // 0..1 bagian adegan saat mulai bergerak
    const p = halus(klem((frame / Math.max(1, durasi) - mulai) / Math.max(0.05, 1 - mulai), 0, 1));
    x = x0 + (data.ke_x - x0) * p;
  }
  const rotY = data.hadap === 'kiri' ? Math.PI : data.hadap === 'depan' ? -Math.PI / 2 : data.hadap === 'belakang' ? Math.PI / 2 : 0;
  const goyang = data.ke_x != null && (data.jenis.startsWith('truk') || data.jenis === 'mobil' || data.jenis === 'motor')
    ? Math.sin(frame / 2) * 0.015 : 0;
  return (
    <group position={[x, (data.y ?? 0) + goyang, data.z ?? 0]} rotation={[0, rotY, 0]} scale={data.skala || 1}>
      <Komp warna={data.warna} malam={malam} teks={data.teks} />
      {data.teks && !TEKS_SENDIRI.has(data.jenis) ? <Tulisan teks={data.teks} lebar={data.teks_lebar ?? 1.2} tinggi={data.teks_tinggi ?? 0.42} p={[0, data.teks_y ?? 1.6, 0.45]} /> : null}
    </group>
  );
};
