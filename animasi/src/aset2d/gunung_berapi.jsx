import React from 'react';

/* Contoh aset 2D (juga panduan untuk Claude Code): titik (0,0) = tengah bawah benda, satuan piksel dunia
   (Raka setinggi ~560 px), garis tepi #2a2140 tebal 6, warna datar, animasi deterministik dari props.frame. */
export const meta = { nama: 'gunung_berapi', jenis: 'properti', keterangan: 'gunung berapi kerucut dengan kawah berasap dan lava' };

const G = '#2a2140';
export default function GunungBerapi({ frame = 0, warna = '#8a6a55' }) {
  const asap = (i) => {
    const t = ((frame + i * 20) % 60) / 60;
    return <circle key={i} cx={Math.sin(t * 6 + i) * 18} cy={-540 - t * 200} r={30 + t * 40} fill="#cfc8c2" stroke={G} strokeWidth="5" opacity={1 - t} />;
  };
  return (
    <g>
      {[0, 1, 2].map(asap)}
      <path d="M -420 0 L -80 -520 L 80 -520 L 420 0 Z" fill={warna} stroke={G} strokeWidth="6" strokeLinejoin="round" />
      <path d="M -80 -520 Q 0 -495 80 -520 L 60 -470 Q 0 -455 -60 -470 Z" fill="#ff6a3d" stroke={G} strokeWidth="5" strokeLinejoin="round" />
      <path d="M -10 -470 Q -40 -360 -20 -280 Q 0 -230 -30 -160" fill="none" stroke="#ff6a3d" strokeWidth="22" strokeLinecap="round" />
      <path d="M -240 -120 Q -200 -150 -150 -125" fill="none" stroke={G} strokeWidth="5" strokeLinecap="round" opacity="0.5" />
    </g>
  );
}
