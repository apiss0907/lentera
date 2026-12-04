import React from 'react';
import { posisiKarakter } from './Karakter.jsx';

/*
 * Aset buatan Claude Code: setiap file src/aset/<nama>.jsx otomatis terdaftar.
 * Isi file:  export const meta = { nama, jenis: 'properti'|'karakter'|'latar', keterangan, ukuran }
 *            export default function Komponen(props) { return <group>…</group>; }
 */
const ctx = require.context('./aset', false, /\.jsx$/);
export const ASET = {};
ctx.keys().forEach((k) => {
  try {
    const mod = ctx(k);
    const nama = (mod.meta && mod.meta.nama) || k.replace(/^\.\//, '').replace(/\.jsx$/, '');
    if (mod.default) ASET[nama] = { Komp: mod.default, meta: { jenis: 'properti', ukuran: 2, ...(mod.meta || {}), nama } };
  } catch (e) {
    console.error('Aset rusak, dilewati:', k, e);
  }
});
export const adaAset = (nama, jenis) => !!(nama && ASET[nama] && (!jenis || ASET[nama].meta.jenis === jenis));

const halus = (p) => p * p * (3 - 2 * p);
const ROT_P = { kanan: 0, kiri: Math.PI, depan: -Math.PI / 2, belakang: Math.PI / 2 };
const ROT_K = { depan: 0, kanan: Math.PI / 2, kiri: -Math.PI / 2, belakang: Math.PI, serong_kanan: 0.6, serong_kiri: -0.6 };

export const AsetProperti = ({ data, frame, durasi, fps, malam }) => {
  const { Komp } = ASET[data.jenis];
  const x0 = data.x ?? 0;
  let x = x0;
  if (data.ke_x != null) {
    const mulai = data.mulai ?? 0;
    const p = Math.min(1, Math.max(0, (frame / Math.max(1, durasi) - mulai) / Math.max(0.05, 1 - mulai)));
    x = x0 + (data.ke_x - x0) * halus(p);
  }
  return (
    <group position={[x, data.y ?? 0, data.z ?? 0]} rotation={[0, ROT_P[data.hadap] ?? 0, 0]} scale={data.skala || 1}>
      <Komp warna={data.warna} malam={malam} frame={frame} fps={fps} durasi={durasi} bergerak={data.ke_x != null} />
    </group>
  );
};

export const AsetKarakter = ({ nama, data, cfg, frame, durasi, fps }) => {
  const { Komp } = ASET[nama];
  const pos = posisiKarakter(data, frame, durasi);
  const arah = data.ke_x != null ? Math.sign(data.ke_x - (data.x ?? 0)) : 0;
  const hadap = data.hadap || (pos.bergerak && arah ? (arah > 0 ? 'kanan' : 'kiri') : 'depan');
  return (
    <group position={[pos.x, 0, pos.z]} rotation={[0, ROT_K[hadap] ?? 0, 0]} scale={(cfg.tinggi || 1) * (data.skala || 1)}>
      <Komp aksi={data.aksi || 'diam'} ekspresi={data.ekspresi} bergerak={pos.bergerak} frame={frame} fps={fps} durasi={durasi}
        warna={cfg.warna || cfg.baju} />
    </group>
  );
};

export const AsetLatar = ({ jenis, waktu, frame }) => {
  const { Komp } = ASET[jenis];
  return <Komp malam={waktu === 'malam'} waktu={waktu || 'siang'} frame={frame} />;
};
