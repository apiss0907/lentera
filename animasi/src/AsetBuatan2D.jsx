/*
 * Aset 2D buatan Claude Code: setiap file src/aset2d/<nama>.jsx otomatis terdaftar.
 * Isi file:  export const meta = { nama, jenis: 'properti'|'latar', keterangan }
 *            export default function Komponen(props) { return <g>…</g>; }   // SVG, piksel dunia
 */
const ctx = require.context('./aset2d', false, /\.jsx$/);
export const ASET2D = {};
ctx.keys().forEach((k) => {
  try {
    const mod = ctx(k);
    const nama = (mod.meta && mod.meta.nama) || k.replace(/^\.\//, '').replace(/\.jsx$/, '');
    if (mod.default) ASET2D[nama] = { Komp: mod.default, meta: { jenis: 'properti', ...(mod.meta || {}), nama } };
  } catch (e) {
    console.error('Aset 2D rusak, dilewati:', k, e);
  }
});
export const adaAset2D = (nama, jenis) => !!(nama && ASET2D[nama] && (!jenis || ASET2D[nama].meta.jenis === jenis));
