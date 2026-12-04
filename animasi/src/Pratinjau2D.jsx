import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Adegan2D } from './Adegan2D.jsx';
import { ASET2D } from './AsetBuatan2D.jsx';

/** Pratinjau aset 2D buatan Claude Code: aset + Raka sebagai pembanding ukuran. props: { nama } */
export const Pratinjau2D = ({ nama }) => {
  const a = ASET2D[nama];
  const latar = a && a.meta.jenis === 'latar' ? nama : 'taman';
  const data = {
    latar, waktu: 'siang', kamera: 'jauh',
    karakter: [{ id: 'R', x: -1.6, aksi: 'menunjuk', ekspresi: 'senang' }],
    properti: a && a.meta.jenis === 'properti' ? [{ jenis: nama, x: 0.9 }] : [],
  };
  return (
    <AbsoluteFill style={{ backgroundColor: '#fff' }}>
      <Adegan2D data={data} karakter={{ R: { tokoh: 'raka' } }} durasi={30} gaya={{}} />
    </AbsoluteFill>
  );
};
