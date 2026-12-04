import React from 'react';
import { ASET2D, adaAset2D } from './AsetBuatan2D.jsx';

/* Latar, properti, dan figuran gaya vektor datar untuk mesin 2D. Garis tepi #2a2140 (sama dengan tokoh 2D paket Raka & Pijar).
   Koordinat dunia dalam piksel: tanah di y = TANAH, 1 satuan x storyboard = SATUAN piksel. */
export const TANAH = 1500;
export const SATUAN = 250;
const G = '#2a2140';
const S = { stroke: G, strokeWidth: 6, strokeLinejoin: 'round', strokeLinecap: 'round' };

const LANGIT = { pagi: ['#cfeeff', '#fff3c4'], siang: ['#8fd3ff', '#fff6d0'], sore: ['#ffb38a', '#ffd27a'], malam: ['#232a52', '#f3efc8'] };

const Langit = ({ waktu }) => {
  const [c, mt] = LANGIT[waktu] || LANGIT.siang;
  return (
    <g>
      <rect x={-2000} y={-800} width={5200} height={3000} fill={c} />
      <circle cx={waktu === 'sore' ? 1500 : 860} cy={waktu === 'sore' ? 620 : 260} r={waktu === 'malam' ? 70 : 110} fill={mt} />
      {waktu === 'malam'
        ? Array.from({ length: 40 }).map((_, i) => <circle key={i} cx={-1400 + ((i * 397) % 4600)} cy={-200 + ((i * 211) % 900)} r={i % 3 ? 3 : 5} fill="#fff" opacity="0.8" />)
        : [[-600, 200], [300, 420], [1400, 160], [2200, 380]].map(([x, y], i) => (
          <g key={i} opacity="0.95"><ellipse cx={x} cy={y} rx="140" ry="46" fill="#fff" /><ellipse cx={x + 70} cy={y - 30} rx="90" ry="50" fill="#fff" /></g>
        ))}
    </g>
  );
};

const Gedung = ({ x, w, h, warna, malam }) => (
  <g>
    <rect x={x} y={TANAH - 120 - h} width={w} height={h} rx="10" fill={warna} {...S} />
    {Array.from({ length: Math.floor(h / 110) }).map((_, r) => Array.from({ length: Math.floor(w / 90) }).map((__, c) => (
      <rect key={r + '-' + c} x={x + 26 + c * 90} y={TANAH - 120 - h + 34 + r * 110} width="46" height="60" rx="6"
        fill={malam && (r + c) % 3 === 0 ? '#ffe08a' : '#cfe9f5'} stroke={G} strokeWidth="4" />
    )))}
  </g>
);

const Pohon = ({ x, s = 1, y = TANAH }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-22} y={-260} width="44" height="260" rx="10" fill="#8a5a3c" {...S} />
    <circle cx="0" cy="-330" r="130" fill="#5fbf6a" {...S} />
    <circle cx="-90" cy="-260" r="80" fill="#4fae5c" {...S} />
    <circle cx="95" cy="-270" r="85" fill="#4fae5c" {...S} />
  </g>
);

const Dinding = ({ warna, lantai }) => (
  <g>
    <rect x={-2000} y={-800} width={5200} height={TANAH + 820} fill={warna} />
    <rect x={-2000} y={TANAH - 40} width={5200} height={1400} fill={lantai} />
    <line x1={-2000} y1={TANAH - 40} x2={3200} y2={TANAH - 40} stroke={G} strokeWidth="6" />
  </g>
);

const Jendela = ({ x, y, waktu }) => (
  <g>
    <rect x={x} y={y} width="300" height="340" rx="14" fill={(LANGIT[waktu] || LANGIT.siang)[0]} {...S} />
    <line x1={x + 150} y1={y} x2={x + 150} y2={y + 340} stroke={G} strokeWidth="6" />
    <line x1={x} y1={y + 170} x2={x + 300} y2={y + 170} stroke={G} strokeWidth="6" />
  </g>
);

export const LATAR2D = {
  jalan: ({ waktu }) => (
    <g>
      <Langit waktu={waktu} />
      {[[-1500, 360, 520, '#f2a65a'], [-1080, 300, 420, '#9b8fd8'], [-720, 380, 620, '#f6c95f'], [-280, 320, 460, '#7fc8a9'],
        [100, 400, 560, '#e98f8f'], [560, 340, 480, '#f2a65a'], [960, 380, 640, '#9b8fd8'], [1400, 320, 440, '#7fc8a9'], [1780, 380, 560, '#f6c95f']]
        .map(([x, w, h, c], i) => <Gedung key={i} x={x} w={w} h={h} warna={c} malam={waktu === 'malam'} />)}
      <rect x={-2000} y={TANAH - 120} width={5200} height={150} fill="#d8cfc0" {...S} />
      <rect x={-2000} y={TANAH + 30} width={5200} height={420} fill="#4a4a5a" {...S} />
      {Array.from({ length: 16 }).map((_, i) => <rect key={i} x={-1900 + i * 320} y={TANAH + 230} width="160" height="18" rx="9" fill="#f5f0dc" />)}
      <rect x={-2000} y={TANAH + 450} width={5200} height={600} fill="#7cc46a" />
    </g>
  ),
  kota: (p) => LATAR2D.jalan(p),
  taman: ({ waktu }) => (
    <g>
      <Langit waktu={waktu} />
      <ellipse cx="-200" cy={TANAH - 40} rx="1400" ry="260" fill="#8fd17a" {...S} />
      <ellipse cx="1500" cy={TANAH - 20} rx="1300" ry="230" fill="#7cc46a" {...S} />
      {[-1100, -500, 1250, 1900].map((x, i) => <Pohon key={i} x={x} y={TANAH - 60} s={0.9 + (i % 2) * 0.2} />)}
      <rect x={-2000} y={TANAH - 60} width={5200} height={1200} fill="#6db85c" />
      <path d={`M -2000 ${TANAH + 120} Q 540 ${TANAH + 20} 3200 ${TANAH + 140} L 3200 ${TANAH + 260} Q 540 ${TANAH + 150} -2000 ${TANAH + 250} Z`} fill="#e8d6a8" {...S} />
      {[[-300, 30], [200, 60], [900, 20], [1500, 70]].map(([x, d], i) => <circle key={i} cx={x} cy={TANAH + 330 + d} r="14" fill={['#ff8fa3', '#ffd84d', '#fff'][i % 3]} stroke={G} strokeWidth="4" />)}
    </g>
  ),
  ruangan: ({ waktu }) => (
    <g>
      <Dinding warna="#f6e7c9" lantai="#c99a6b" />
      <Jendela x={-300} y={520} waktu={waktu} />
      <rect x={760} y={560} width="260" height="190" rx="10" fill="#7fc8a9" {...S} />
      <circle cx={890} cy={655} r="50" fill="#ffd27a" stroke={G} strokeWidth="5" />
      <rect x={1300} y={TANAH - 420} width="140" height="380" rx="12" fill="#a97b56" {...S} />
    </g>
  ),
  kamar: ({ waktu }) => (
    <g>
      <Dinding warna="#cfe3f5" lantai="#b98b5e" />
      <Jendela x={900} y={480} waktu={waktu} />
      <rect x={-560} y={520} width="200" height="260" rx="8" fill="#ff9f68" {...S} />
      <rect x={-600} y={TANAH - 230} width="560" height="190" rx="18" fill="#8a6fd1" {...S} />
      <rect x={-600} y={TANAH - 300} width="140" height="110" rx="24" fill="#fff" {...S} />
      <rect x={-640} y={TANAH - 380} width="40" height="340" rx="10" fill="#a97b56" {...S} />
    </g>
  ),
  kelas: ({ waktu }) => (
    <g>
      <Dinding warna="#f3ecd6" lantai="#c99a6b" />
      <rect x={-220} y={480} width="900" height="420" rx="14" fill="#2f6b4a" stroke="#8a5a3c" strokeWidth="22" />
      <line x1={-120} y1={600} x2={300} y2={600} stroke="#f5f0dc" strokeWidth="8" strokeLinecap="round" opacity="0.8" />
      <line x1={-120} y1={680} x2={180} y2={680} stroke="#f5f0dc" strokeWidth="8" strokeLinecap="round" opacity="0.8" />
      <Jendela x={980} y={500} waktu={waktu} />
      <Jendela x={-760} y={500} waktu={waktu} />
    </g>
  ),
};
export const Latar2D = ({ jenis, waktu = 'siang', frame = 0 }) => {
  if (!LATAR2D[jenis] && adaAset2D(jenis, 'latar')) {
    const A = ASET2D[jenis].Komp;
    return <g><Langit waktu={waktu} /><A waktu={waktu} malam={waktu === 'malam'} frame={frame} /></g>;
  }
  const L = LATAR2D[jenis] || LATAR2D.taman;
  return <L waktu={waktu} />;
};
export const LATAR2D_ADA = Object.keys(LATAR2D);

/* ---------- properti (titik pusat = tengah bawah, ukuran dalam piksel dunia) ---------- */
const P = {
  truk: ({ warna = '#f5c518' }) => (
    <g>
      <rect x={-260} y={-300} width="330" height="230" rx="14" fill={warna} {...S} />
      <path d="M 70 -230 L 190 -230 L 250 -150 L 250 -70 L 70 -70 Z" fill="#e4572e" {...S} />
      <rect x={110} y={-212} width="80" height="60" rx="8" fill="#cfe9f5" stroke={G} strokeWidth="5" />
      {[-170, 160].map((x) => <circle key={x} cx={x} cy={-50} r="50" fill="#333" {...S} />)}
      {[-170, 160].map((x) => <circle key={'v' + x} cx={x} cy={-50} r="18" fill="#bbb" />)}
    </g>
  ),
  truk_sampah: (p) => <g>{P.truk({ warna: p.warna || '#3aa65a' })}<path d="M -230 -300 L -200 -350 L 40 -350 L 60 -300" fill="#2f8a4a" {...S} /></g>,
  mobil: ({ warna = '#e53935' }) => (
    <g>
      <path d="M -190 -60 L -190 -130 L -110 -130 L -60 -200 L 90 -200 L 140 -130 L 190 -120 L 190 -60 Z" fill={warna} {...S} />
      <path d="M -45 -185 L 80 -185 L 115 -135 L -80 -135 Z" fill="#cfe9f5" stroke={G} strokeWidth="5" />
      {[-110, 110].map((x) => <circle key={x} cx={x} cy={-50} r="40" fill="#333" {...S} />)}
    </g>
  ),
  motor: ({ warna = '#1e88e5' }) => (
    <g>{[-80, 80].map((x) => <circle key={x} cx={x} cy={-42} r="40" fill="#333" {...S} />)}
      <path d="M -80 -42 L -20 -120 L 60 -120 L 80 -42" fill="none" {...S} /><rect x={-40} y={-150} width="110" height="46" rx="18" fill={warna} {...S} /></g>
  ),
  kantong_sampah: ({ warna = '#333' }) => <g><path d="M -55 0 Q -75 -90 -20 -120 L -10 -140 L 10 -140 L 20 -120 Q 75 -90 55 0 Z" fill={warna} {...S} /></g>,
  tong_sampah: ({ warna = '#3aa65a' }) => <g><rect x={-65} y={-170} width="130" height="170" rx="12" fill={warna} {...S} /><rect x={-75} y={-195} width="150" height="34" rx="10" fill={warna} {...S} /></g>,
  meja: ({ warna = '#c08552' }) => <g><rect x={-170} y={-160} width="340" height="34" rx="8" fill={warna} {...S} />{[-140, 120].map((x) => <rect key={x} x={x} y={-130} width="22" height="130" fill={warna} {...S} />)}</g>,
  kursi: ({ warna = '#c08552' }) => <g><rect x={-60} y={-260} width="24" height="260" fill={warna} {...S} /><rect x={-60} y={-110} width="130" height="24" fill={warna} {...S} /><rect x={50} y={-110} width="20" height="110" fill={warna} {...S} /></g>,
  papan: ({ warna = '#2f6b4a' }) => <g><rect x={-160} y={-340} width="320" height="220" rx="10" fill={warna} stroke="#8a5a3c" strokeWidth="14" />{[-90, 70].map((x) => <rect key={x} x={x} y={-120} width="18" height="120" fill="#8a5a3c" {...S} />)}</g>,
  gelas: ({ warna = '#cfe9f5' }) => <g><path d="M -26 0 L -32 -90 L 32 -90 L 26 0 Z" fill={warna} {...S} /></g>,
  boba: ({ warna = '#d8b38a' }) => <g><path d="M -30 0 L -38 -110 L 38 -110 L 30 0 Z" fill={warna} {...S} />{[-14, 4, 18].map((x, i) => <circle key={i} cx={x} cy={-22 - (i % 2) * 14} r="8" fill="#3b2a24" />)}<rect x={6} y={-170} width="10" height="70" fill="#ff8fa3" stroke={G} strokeWidth="4" /></g>,
  piring: ({ warna = '#fff' }) => <g><ellipse cx="0" cy="-12" rx="70" ry="16" fill={warna} {...S} /></g>,
  makanan: ({ warna = '#ffb347' }) => <g><ellipse cx="0" cy="-12" rx="70" ry="16" fill="#fff" {...S} /><ellipse cx="0" cy="-34" rx="50" ry="30" fill={warna} {...S} /></g>,
  hp: ({ warna = '#333' }) => <g><rect x={-30} y={-110} width="60" height="110" rx="10" fill={warna} {...S} /><rect x={-20} y={-98} width="40" height="80" rx="4" fill="#8fd3ff" /></g>,
  buku: ({ warna = '#e4572e' }) => <g><rect x={-50} y={-70} width="100" height="70" rx="6" fill={warna} {...S} /><line x1="-38" y1="-50" x2="38" y2="-50" stroke="#fff" strokeWidth="5" /></g>,
  pohon: () => <Pohon x={0} y={0} s={1} />,
  kotak: ({ warna = '#d9a066' }) => <g><rect x={-70} y={-140} width="140" height="140" rx="8" fill={warna} {...S} /></g>,
  kardus: ({ warna = '#c99a6b' }) => <g><rect x={-85} y={-130} width="170" height="130" rx="6" fill={warna} {...S} /><line x1="-85" y1="-100" x2="85" y2="-100" stroke={G} strokeWidth="5" /></g>,
  uang: ({ warna = '#7cc46a' }) => <g>{[0, 1, 2].map((i) => <rect key={i} x={-70 + i * 6} y={-30 - i * 16} width="140" height="60" rx="6" fill={warna} {...S} />)}<circle cx="18" cy="-62" r="16" fill="none" stroke={G} strokeWidth="4" /></g>,
};
export const ada2DProp = (j) => !!P[j] || adaAset2D(j, 'properti');
export const PROPERTI2D_ADA = Object.keys(P);
const halus = (p) => p * p * (3 - 2 * p);
const klem = (v, a, b) => Math.max(a, Math.min(b, v));

export const Properti2D = ({ data, frame, durasi }) => {
  const x0 = data.x ?? 0;
  let x = x0;
  if (data.ke_x != null) {
    const mulai = data.mulai ?? 0;
    x = x0 + (data.ke_x - x0) * halus(klem((frame / Math.max(1, durasi) - mulai) / Math.max(0.05, 1 - mulai), 0, 1));
  }
  const z = data.z ?? 0, k = 1 / (1 - z * 0.12);
  const X = 540 + x * SATUAN, Y = TANAH + z * 60 - (data.y || 0) * SATUAN;
  const kiri = data.hadap === 'kiri';
  const goyang = data.ke_x != null ? Math.sin(frame / 2) * 3 : 0;
  const Komp = P[data.jenis] || (adaAset2D(data.jenis, 'properti') ? ASET2D[data.jenis].Komp : null);
  return (
    <g transform={`translate(${X} ${Y + goyang}) scale(${(kiri ? -1 : 1) * k * (data.skala || 1)} ${k * (data.skala || 1)})`}>
      {Komp ? <Komp warna={data.warna} frame={frame} durasi={durasi} bergerak={data.ke_x != null} /> : (
        <g><rect x={-90} y={-150} width="180" height="150" rx="16" fill="#fff4e0" {...S} />
          <text x="0" y="-62" textAnchor="middle" fontFamily="Baloo 2, sans-serif" fontWeight="800" fontSize="30" fill={G}>{String(data.jenis || '?').slice(0, 10)}</text></g>
      )}
    </g>
  );
};

/* ---------- figuran (karakter tanpa tokoh identitas) ---------- */
export const Figuran2D = ({ cfg = {}, aksi, frame, fps, bicara }) => {
  const t = frame / fps;
  const kulit = cfg.kulit || '#e8b98a', baju = cfg.baju || '#ff7a59', celana = cfg.celana || '#3a4a6b', rambut = cfg.rambut || '#1e140d';
  const ayun = aksi === 'jalan' || aksi === 'lari' ? Math.sin(t * 10) : 0;
  const lambai = aksi === 'melambai' ? -140 + Math.sin(t * 13) * 20 : aksi === 'menunjuk' ? -90 : ayun * 18;
  const buka = bicara ? 6 + Math.abs(Math.sin(t * 11)) * 14 : aksi === 'kaget' ? 16 : 0;
  return (
    <svg viewBox="0 0 400 760" width="100%" height="100%" style={{ overflow: 'visible' }}>
      <ellipse cx="200" cy="745" rx="110" ry="14" fill="#000" opacity=".12" />
      <g transform={`translate(0 ${-Math.abs(ayun) * 10})`}>
        <rect x="140" y="560" width="50" height="180" rx="20" fill={celana} {...S} transform={`rotate(${ayun * 8} 165 560)`} />
        <rect x="210" y="560" width="50" height="180" rx="20" fill={celana} {...S} transform={`rotate(${-ayun * 8} 235 560)`} />
        <rect x="120" y="340" width="160" height="250" rx="50" fill={baju} {...S} />
        <rect x="88" y="350" width="44" height="190" rx="22" fill={baju} {...S} transform={`rotate(${-ayun * 18 + 10} 110 360)`} />
        <rect x="268" y="350" width="44" height="190" rx="22" fill={baju} {...S} transform={`rotate(${lambai - 10} 290 360)`} />
        <circle cx="200" cy="220" r="140" fill={kulit} {...S} />
        <path d="M 62 210 Q 70 70 200 72 Q 330 70 338 210 Q 300 140 200 150 Q 100 140 62 210 Z" fill={rambut} {...S} />
        <ellipse cx="150" cy="235" rx="16" ry={aksi === 'kaget' ? 24 : 20} fill={rambut} />
        <ellipse cx="250" cy="235" rx="16" ry={aksi === 'kaget' ? 24 : 20} fill={rambut} />
        {buka > 2 ? <ellipse cx="200" cy="300" rx="26" ry={buka} fill="#5a1d2a" stroke={G} strokeWidth="5" />
          : <path d="M 170 292 Q 200 316 230 292" fill="none" stroke={G} strokeWidth="6" strokeLinecap="round" />}
      </g>
    </svg>
  );
};
