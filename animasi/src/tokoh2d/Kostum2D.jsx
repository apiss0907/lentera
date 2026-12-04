import React from 'react';

/*
 * Kostum untuk tokoh 2D (Raka, Pijar, Sekar, Bimo, Bu Ratna, Pak Darto, Oyen).
 * Kostum digambar di atas lapisan tokoh asli, mengikuti kotak (bbox) tiap lapisan, jadi satu kostum cocok untuk semua tokoh.
 * Warna sengaja kalem/membumi supaya tokoh menyatu dengan latar, bukan mencolok.
 *
 * Bagian kostum:
 *   topi   : penutup kepala (ikut berputar bersama kepala)
 *   badan  : pakaian di atas badan  ·  lengan: lengan baju (ikut berayun bersama lengan)
 *   belakang: benda di belakang badan (mis. jubah)
 *   sembunyi: lapisan asli yang disembunyikan (topi bawaan, tudung, pita…)
 */

const G = '#2a2140';          // warna garis tepi, sama dengan tokoh
const SW = 7;                 // tebal garis

export const KOSTUM_NAMA = {
  penambang: 'helm tambang berlampu + rompi kanvas',
  pelaut: 'topi tricorn + rompi pelaut + kemeja krem',
  bangsawan: 'baret beludru berbulu + tunik berlis emas + jubah',
  ksatria: 'helm besi + baju zirah',
  astronot: 'helm kaca + baju antariksa',
  ilmuwan: 'kacamata pelindung + jas lab',
  petani: 'caping + kemeja lusuh',
  musim_dingin: 'kupluk rajut + jaket tebal + syal',
  detektif: 'fedora + mantel panjang',
  samurai: 'ikat kepala + kimono & hakama',
  dokter: 'masker kepala + baju bedah hijau',
  pramuka: 'baret + seragam cokelat + hasduk',
};

// latar → kostum bawaan (kalau storyboard tidak menyebut kostum)
export const KOSTUM_LATAR = {
  terowongan_tambang: 'penambang',
  dek_kapal: 'pelaut',
  aula_kerajaan: 'bangsawan',
  laboratorium: 'ilmuwan',
  permukaan_bulan: 'astronot',
  halaman_kastil: 'ksatria',
  sawah_desa: 'petani',
};

/* ---------- pembantu bentuk ---------- */
const kotak = (b) => ({ x0: b[0], y0: b[1], x1: b[2], y1: b[3], w: b[2] - b[0], h: b[3] - b[1], cx: (b[0] + b[2]) / 2 });

// badan baju: trapesium membulat yang sedikit lebih lebar dari badan asli
const jalurBadan = (k, { lebar = 1.06, bawah = 1, atas = 0.86 } = {}) => {
  const cx = k.cx, wB = (k.w * lebar) / 2, wA = (k.w * lebar * atas) / 2;
  const y0 = k.y0 + k.h * 0.03, y1 = k.y0 + k.h * bawah;
  return `M ${cx - wA} ${y0} Q ${cx} ${y0 - k.h * 0.05} ${cx + wA} ${y0} L ${cx + wB} ${y1 - 18} Q ${cx + wB} ${y1} ${cx + wB - 18} ${y1} L ${cx - wB + 18} ${y1} Q ${cx - wB} ${y1} ${cx - wB} ${y1 - 18} Z`;
};
const Badan = ({ k, c, opsi }) => <path d={jalurBadan(k, opsi)} fill={c} stroke={G} strokeWidth={SW} strokeLinejoin="round" />;
const Kancing = ({ x, y0, y1, n = 3, c = '#d9c9a3' }) => (
  <g>{Array.from({ length: n }).map((_, i) => <circle key={i} cx={x} cy={y0 + ((y1 - y0) * (i + 0.5)) / n} r="9" fill={c} stroke={G} strokeWidth="4" />)}</g>
);
// lengan baju: menutup bagian atas lengan, tangan tetap terlihat
const Lengan = ({ b, c, panjang = 0.68, garis }) => {
  const k = kotak(b);
  const y1 = k.y0 + k.h * panjang;
  return (
    <g>
      <rect x={k.x0 - 6} y={k.y0 - 4} width={k.w + 12} height={y1 - k.y0 + 4} rx={Math.min(40, k.w / 2)} fill={c} stroke={G} strokeWidth={SW} />
      {garis ? <rect x={k.x0 - 6} y={y1 - 22} width={k.w + 12} height="16" fill={garis} stroke={G} strokeWidth="4" /> : null}
    </g>
  );
};

/* ---------- penutup kepala ---------- */
// kp = kotak kepala, atas = titik tertinggi kepala+rambut, alis = garis alis (batas bawah topi)
const TOPI = {
  helm_tambang: ({ kp, atas, alis, frame }) => {
    const lebar = kp.w * 0.98, y1 = alis - 6, y0 = Math.min(atas, kp.y0) - 10;
    const nyala = 0.85 + 0.15 * Math.sin((frame || 0) * 0.4);
    return (
      <g>
        <path d={`M ${kp.cx - lebar / 2} ${y1} Q ${kp.cx - lebar / 2} ${y0} ${kp.cx} ${y0} Q ${kp.cx + lebar / 2} ${y0} ${kp.cx + lebar / 2} ${y1} Z`} fill="#c9a43a" stroke={G} strokeWidth={SW} />
        <path d={`M ${kp.cx - lebar * 0.12} ${y0 + 8} L ${kp.cx + lebar * 0.12} ${y0 + 8} L ${kp.cx + lebar * 0.08} ${y1 - 4} L ${kp.cx - lebar * 0.08} ${y1 - 4} Z`} fill="#b08f2e" opacity="0.9" />
        <rect x={kp.cx - lebar * 0.6} y={y1 - 10} width={lebar * 1.2} height="26" rx="13" fill="#b8932f" stroke={G} strokeWidth={SW} />
        {/* lampu kepala */}
        <rect x={kp.cx - 46} y={y0 + (y1 - y0) * 0.35} width="92" height="62" rx="14" fill="#55524c" stroke={G} strokeWidth="6" />
        <circle cx={kp.cx} cy={y0 + (y1 - y0) * 0.35 + 31} r="23" fill="#fff4c2" stroke={G} strokeWidth="5" />
        <circle cx={kp.cx} cy={y0 + (y1 - y0) * 0.35 + 31} r="34" fill="#ffd56a" opacity={0.35 * nyala} />
        {/* goresan & kotoran */}
        <path d={`M ${kp.cx + lebar * 0.22} ${y0 + 40} l 30 18 M ${kp.cx - lebar * 0.3} ${y1 - 40} l 26 -10`} stroke="#8a6d22" strokeWidth="5" strokeLinecap="round" />
      </g>
    );
  },
  tricorn: ({ kp, atas, alis }) => {
    const lebar = kp.w * 1.12, y1 = alis - 2, y0 = Math.min(atas, kp.y0) + 10;
    return (
      <g>
        <path d={`M ${kp.cx - kp.w * 0.36} ${y1} Q ${kp.cx - kp.w * 0.34} ${y0} ${kp.cx} ${y0 - 10} Q ${kp.cx + kp.w * 0.34} ${y0} ${kp.cx + kp.w * 0.36} ${y1} Z`} fill="#3b2a22" stroke={G} strokeWidth={SW} />
        <path d={`M ${kp.cx - lebar / 2} ${y1 - 70} Q ${kp.cx - lebar * 0.2} ${y1 + 10} ${kp.cx} ${y1 - 18} Q ${kp.cx + lebar * 0.2} ${y1 + 10} ${kp.cx + lebar / 2} ${y1 - 70} Q ${kp.cx + lebar * 0.3} ${y1 + 34} ${kp.cx} ${y1 + 14} Q ${kp.cx - lebar * 0.3} ${y1 + 34} ${kp.cx - lebar / 2} ${y1 - 70} Z`} fill="#4a352a" stroke={G} strokeWidth={SW} strokeLinejoin="round" />
        <path d={`M ${kp.cx - lebar * 0.42} ${y1 - 52} Q ${kp.cx} ${y1 + 30} ${kp.cx + lebar * 0.42} ${y1 - 52}`} fill="none" stroke="#b89b5e" strokeWidth="6" />
      </g>
    );
  },
  baret_bulu: ({ kp, atas, alis, frame }) => {
    const y1 = alis - 30, y0 = Math.min(atas, kp.y0) + 30, g = Math.sin((frame || 0) / 14) * 4;
    return (
      <g>
        <path d={`M ${kp.cx + kp.w * 0.2} ${y0 + 20} Q ${kp.cx + kp.w * 0.62} ${y0 - 90 + g} ${kp.cx + kp.w * 0.58} ${y0 - 150 + g} Q ${kp.cx + kp.w * 0.48} ${y0 - 60} ${kp.cx + kp.w * 0.12} ${y0 + 30} Z`} fill="#e8dcc2" stroke={G} strokeWidth="5" />
        <ellipse cx={kp.cx - kp.w * 0.04} cy={(y0 + y1) / 2} rx={kp.w * 0.52} ry={(y1 - y0) / 2 + 10} fill="#4a2a3e" stroke={G} strokeWidth={SW} />
        <rect x={kp.cx - kp.w * 0.46} y={y1 - 6} width={kp.w * 0.92} height="30" rx="15" fill="#b8913c" stroke={G} strokeWidth="6" />
        <circle cx={kp.cx + kp.w * 0.2} cy={y1 + 8} r="16" fill="#7a2230" stroke={G} strokeWidth="4" />
      </g>
    );
  },
  helm_besi: ({ kp, atas, alis }) => {
    const lebar = kp.w * 1.0, y1 = alis + 4, y0 = Math.min(atas, kp.y0) - 4;
    return (
      <g>
        <path d={`M ${kp.cx - lebar / 2} ${y1 + 60} L ${kp.cx - lebar / 2} ${y1 - 40} Q ${kp.cx - lebar / 2} ${y0} ${kp.cx} ${y0} Q ${kp.cx + lebar / 2} ${y0} ${kp.cx + lebar / 2} ${y1 - 40} L ${kp.cx + lebar / 2} ${y1 + 60} L ${kp.cx + lebar * 0.36} ${y1 + 60} L ${kp.cx + lebar * 0.36} ${y1} L ${kp.cx - lebar * 0.36} ${y1} L ${kp.cx - lebar * 0.36} ${y1 + 60} Z`} fill="#8d9298" stroke={G} strokeWidth={SW} strokeLinejoin="round" />
        <path d={`M ${kp.cx} ${y0 + 6} L ${kp.cx} ${y1 - 6}`} stroke="#6c7177" strokeWidth="16" />
        <path d={`M ${kp.cx - lebar * 0.3} ${y0 + 50} Q ${kp.cx - lebar * 0.36} ${y0 + 90} ${kp.cx - lebar * 0.4} ${y1 - 60}`} stroke="#c3c7cc" strokeWidth="10" fill="none" strokeLinecap="round" />
        {[-0.42, 0.42].map((s) => <circle key={s} cx={kp.cx + lebar * s} cy={y1 - 10} r="9" fill="#5c6167" />)}
      </g>
    );
  },
  helm_kaca: ({ kp, atas }) => {
    const r = Math.max(kp.w, kp.h) * 0.62, cy = (Math.min(atas, kp.y0) + kp.y1) / 2 + 10;
    return (
      <g>
        <circle cx={kp.cx} cy={cy} r={r} fill="#bfe3ff" opacity="0.22" stroke="#e9eef2" strokeWidth="26" />
        <circle cx={kp.cx} cy={cy} r={r} fill="none" stroke={G} strokeWidth={SW} />
        <circle cx={kp.cx} cy={cy} r={r + 13} fill="none" stroke={G} strokeWidth="5" />
        <path d={`M ${kp.cx - r * 0.6} ${cy - r * 0.45} Q ${kp.cx - r * 0.3} ${cy - r * 0.8} ${kp.cx + r * 0.05} ${cy - r * 0.78}`} stroke="#ffffff" strokeWidth="18" fill="none" strokeLinecap="round" opacity="0.8" />
        <rect x={kp.cx - r * 0.7} y={cy + r * 0.82} width={r * 1.4} height="46" rx="20" fill="#d5dade" stroke={G} strokeWidth={SW} />
      </g>
    );
  },
  kacamata_lab: ({ kp, atas, alis }) => {
    const y = alis - 50;
    return (
      <g>
        <rect x={kp.x0 + kp.w * 0.06} y={y - 10} width={kp.w * 0.88} height="22" rx="11" fill="#55606a" stroke={G} strokeWidth="5" />
        {[-1, 1].map((s) => <rect key={s} x={kp.cx + s * kp.w * 0.19 - 62} y={y - 38} width="124" height="78" rx="30" fill="#cfe9f2" opacity="0.85" stroke={G} strokeWidth="6" />)}
        {[-1, 1].map((s) => <path key={'k' + s} d={`M ${kp.cx + s * kp.w * 0.19 - 34} ${y - 18} l 30 0`} stroke="#fff" strokeWidth="8" strokeLinecap="round" />)}
      </g>
    );
  },
  caping: ({ kp, atas, alis }) => {
    const lebar = kp.w * 1.6, y1 = alis - 20, y0 = Math.min(atas, kp.y0) - 30;
    return (
      <g>
        <path d={`M ${kp.cx - lebar / 2} ${y1} L ${kp.cx} ${y0} L ${kp.cx + lebar / 2} ${y1} Q ${kp.cx} ${y1 + 40} ${kp.cx - lebar / 2} ${y1} Z`} fill="#d1b277" stroke={G} strokeWidth={SW} strokeLinejoin="round" />
        {[-0.3, -0.15, 0, 0.15, 0.3].map((s) => <path key={s} d={`M ${kp.cx} ${y0 + 10} L ${kp.cx + lebar * s * 1.4} ${y1 + 8}`} stroke="#a88a52" strokeWidth="4" />)}
        <path d={`M ${kp.cx - lebar * 0.25} ${(y0 + y1) / 2 + 20} Q ${kp.cx} ${(y0 + y1) / 2 + 40} ${kp.cx + lebar * 0.25} ${(y0 + y1) / 2 + 20}`} stroke="#8b6b3e" strokeWidth="10" fill="none" />
      </g>
    );
  },
  kupluk: ({ kp, atas, alis }) => {
    const lebar = kp.w * 0.98, y1 = alis - 14, y0 = Math.min(atas, kp.y0) + 6;
    return (
      <g>
        <path d={`M ${kp.cx - lebar / 2} ${y1} Q ${kp.cx - lebar / 2} ${y0} ${kp.cx} ${y0} Q ${kp.cx + lebar / 2} ${y0} ${kp.cx + lebar / 2} ${y1} Z`} fill="#5d7a8c" stroke={G} strokeWidth={SW} />
        {Array.from({ length: 7 }).map((_, i) => <path key={i} d={`M ${kp.cx - lebar * 0.36 + i * lebar * 0.12} ${y0 + 40} L ${kp.cx - lebar * 0.36 + i * lebar * 0.12} ${y1 - 40}`} stroke="#4c6576" strokeWidth="6" />)}
        <rect x={kp.cx - lebar * 0.54} y={y1 - 56} width={lebar * 1.08} height="62" rx="26" fill="#a7b9c4" stroke={G} strokeWidth={SW} />
        <circle cx={kp.cx} cy={y0 - 20} r="40" fill="#c9d4da" stroke={G} strokeWidth="6" />
      </g>
    );
  },
  fedora: ({ kp, atas, alis }) => {
    const lebar = kp.w * 1.3, y1 = alis - 18, y0 = Math.min(atas, kp.y0) + 20;
    return (
      <g>
        <path d={`M ${kp.cx - kp.w * 0.38} ${y1} L ${kp.cx - kp.w * 0.34} ${y0 + 30} Q ${kp.cx} ${y0 + 60} ${kp.cx + kp.w * 0.34} ${y0 + 30} L ${kp.cx + kp.w * 0.38} ${y1} Z`} fill="#5a5048" stroke={G} strokeWidth={SW} strokeLinejoin="round" />
        <rect x={kp.cx - kp.w * 0.38} y={y1 - 44} width={kp.w * 0.76} height="34" fill="#2f2924" />
        <ellipse cx={kp.cx} cy={y1} rx={lebar / 2} ry="34" fill="#4c433c" stroke={G} strokeWidth={SW} />
      </g>
    );
  },
  hachimaki: ({ kp, alis, frame }) => {
    const y = alis - 60, g = Math.sin((frame || 0) / 9) * 10;
    return (
      <g>
        <rect x={kp.x0 + kp.w * 0.04} y={y} width={kp.w * 0.92} height="44" rx="12" fill="#e8e2d4" stroke={G} strokeWidth="6" />
        <circle cx={kp.cx} cy={y + 22} r="16" fill="#9a2a2a" />
        <path d={`M ${kp.x1 - kp.w * 0.06} ${y + 22} q 70 ${-20 + g} 110 ${30 + g} M ${kp.x1 - kp.w * 0.06} ${y + 26} q 60 ${10 + g} 100 ${60 + g}`} stroke="#e8e2d4" strokeWidth="20" fill="none" strokeLinecap="round" />
      </g>
    );
  },
  topi_bedah: ({ kp, atas, alis }) => {
    const lebar = kp.w * 0.96, y1 = alis - 26, y0 = Math.min(atas, kp.y0) + 14;
    return <path d={`M ${kp.cx - lebar / 2} ${y1} Q ${kp.cx - lebar / 2} ${y0} ${kp.cx} ${y0} Q ${kp.cx + lebar / 2} ${y0} ${kp.cx + lebar / 2} ${y1} Q ${kp.cx} ${y1 + 16} ${kp.cx - lebar / 2} ${y1} Z`} fill="#5f9a86" stroke={G} strokeWidth={SW} />;
  },
  baret_pramuka: ({ kp, atas, alis }) => {
    const y1 = alis - 34, y0 = Math.min(atas, kp.y0) + 40;
    return (
      <g>
        <ellipse cx={kp.cx + kp.w * 0.05} cy={(y0 + y1) / 2} rx={kp.w * 0.5} ry={(y1 - y0) / 2 + 6} fill="#5b5a3a" stroke={G} strokeWidth={SW} />
        <circle cx={kp.cx - kp.w * 0.22} cy={y1 - 8} r="20" fill="#c9a43a" stroke={G} strokeWidth="4" />
      </g>
    );
  },
};

/* ---------- pakaian badan ---------- */
const BAJU = {
  rompi_kanvas: { lengan: '#6f7f86', badan: (k) => (
    <g>
      <Badan k={k} c="#6f7f86" opsi={{ lebar: 1.02 }} />
      {[-1, 1].map((s) => <path key={s} d={`M ${k.cx + s * 10} ${k.y0 + 10} L ${k.cx + s * k.w * 0.5} ${k.y0 + 20} L ${k.cx + s * k.w * 0.52} ${k.y1 - 6} L ${k.cx + s * 24} ${k.y1 - 6} Z`} fill="#8a6d46" stroke={G} strokeWidth={SW} strokeLinejoin="round" />)}
      {[-1, 1].map((s) => <rect key={'p' + s} x={k.cx + s * k.w * 0.28 - 34} y={k.y0 + k.h * 0.55} width="68" height="56" rx="8" fill="#7a5e3c" stroke={G} strokeWidth="5" />)}
      <rect x={k.x0 + 4} y={k.y0 + k.h * 0.42} width={k.w - 8} height="18" fill="#b9a46a" opacity="0.8" />
    </g>) },
  rompi_pelaut: { lengan: '#e4d9c0', badan: (k) => (
    <g>
      <Badan k={k} c="#e4d9c0" opsi={{ lebar: 1.03 }} />
      {[0.18, 0.36, 0.54, 0.72].map((f) => <rect key={f} x={k.cx - 26} y={k.y0 + k.h * f} width="52" height="14" fill="#4f6d8a" opacity="0.85" />)}
      {[-1, 1].map((s) => <path key={s} d={`M ${k.cx + s * 30} ${k.y0 + 12} L ${k.cx + s * k.w * 0.52} ${k.y0 + 26} L ${k.cx + s * k.w * 0.52} ${k.y1 - 4} L ${k.cx + s * 34} ${k.y1 - 4} Z`} fill="#5a3d2b" stroke={G} strokeWidth={SW} strokeLinejoin="round" />)}
      <rect x={k.x0} y={k.y1 - k.h * 0.2} width={k.w} height="34" fill="#3b2a22" stroke={G} strokeWidth="5" />
      <rect x={k.cx - 26} y={k.y1 - k.h * 0.2 - 4} width="52" height="42" rx="6" fill="#b89b5e" stroke={G} strokeWidth="5" />
    </g>) },
  tunik_bangsawan: { lengan: '#3d4f7a', garisLengan: '#c9a24a', belakang: (k) => (
    <path d={`M ${k.cx - k.w * 0.5} ${k.y0 + 20} Q ${k.cx - k.w * 0.95} ${k.y1 + k.h * 0.4} ${k.cx - k.w * 0.7} ${k.y1 + k.h * 0.32} L ${k.cx + k.w * 0.7} ${k.y1 + k.h * 0.32} Q ${k.cx + k.w * 0.95} ${k.y1 + k.h * 0.4} ${k.cx + k.w * 0.5} ${k.y0 + 20} Z`} fill="#6e2430" stroke={G} strokeWidth={SW} strokeLinejoin="round" />
  ), badan: (k) => (
    <g>
      <Badan k={k} c="#3d4f7a" opsi={{ lebar: 1.04, bawah: 1.06 }} />
      <path d={`M ${k.cx} ${k.y0 + 14} L ${k.cx} ${k.y1}`} stroke="#c9a24a" strokeWidth="18" />
      <rect x={k.x0} y={k.y0 + k.h * 0.62} width={k.w} height="30" fill="#2b2a30" stroke={G} strokeWidth="5" />
      <rect x={k.cx - 22} y={k.y0 + k.h * 0.62 - 6} width="44" height="42" rx="6" fill="#c9a24a" stroke={G} strokeWidth="5" />
      <path d={`M ${k.cx - k.w * 0.46} ${k.y0 + 16} Q ${k.cx} ${k.y0 + k.h * 0.28} ${k.cx + k.w * 0.46} ${k.y0 + 16}`} fill="#e8dcc2" stroke={G} strokeWidth="6" />
      <Kancing x={k.cx} y0={k.y0 + k.h * 0.25} y1={k.y0 + k.h * 0.6} n={3} c="#e4c15c" />
    </g>) },
  zirah: { lengan: '#8d9298', garisLengan: '#6c7177', badan: (k) => (
    <g>
      <Badan k={k} c="#8d9298" opsi={{ lebar: 1.08 }} />
      {[0.3, 0.5, 0.7].map((f) => <path key={f} d={`M ${k.x0 + 10} ${k.y0 + k.h * f} Q ${k.cx} ${k.y0 + k.h * f + 22} ${k.x1 - 10} ${k.y0 + k.h * f}`} stroke="#6c7177" strokeWidth="9" fill="none" />)}
      <path d={`M ${k.cx - k.w * 0.25} ${k.y0 + 40} Q ${k.cx - k.w * 0.3} ${k.y0 + k.h * 0.3} ${k.cx - k.w * 0.15} ${k.y0 + k.h * 0.4}`} stroke="#c3c7cc" strokeWidth="10" fill="none" strokeLinecap="round" />
      <rect x={k.x0 - 4} y={k.y1 - 40} width={k.w + 8} height="40" fill="#6e5236" stroke={G} strokeWidth="5" />
    </g>) },
  baju_antariksa: { lengan: '#e9edf0', garisLengan: '#c86a3a', badan: (k) => (
    <g>
      <Badan k={k} c="#e9edf0" opsi={{ lebar: 1.12 }} />
      <rect x={k.cx - k.w * 0.28} y={k.y0 + k.h * 0.3} width={k.w * 0.56} height={k.h * 0.3} rx="14" fill="#c7cdd2" stroke={G} strokeWidth="5" />
      {[['#d9534f', -0.14], ['#e0b84a', 0], ['#5a9a6e', 0.14]].map(([c, s]) => <circle key={c} cx={k.cx + k.w * s} cy={k.y0 + k.h * 0.45} r="13" fill={c} stroke={G} strokeWidth="3" />)}
      <rect x={k.x0 + 6} y={k.y0 + k.h * 0.72} width={k.w - 12} height="22" fill="#c86a3a" opacity="0.85" />
    </g>) },
  jas_lab: { lengan: '#f1efe8', badan: (k) => (
    <g>
      <Badan k={k} c="#f1efe8" opsi={{ lebar: 1.1, bawah: 1.18 }} />
      <path d={`M ${k.cx - k.w * 0.3} ${k.y0 + 10} L ${k.cx} ${k.y0 + k.h * 0.42} L ${k.cx + k.w * 0.3} ${k.y0 + 10}`} fill="#7a8a95" stroke={G} strokeWidth="6" strokeLinejoin="round" />
      <path d={`M ${k.cx} ${k.y0 + k.h * 0.42} L ${k.cx} ${k.y1 + k.h * 0.18}`} stroke={G} strokeWidth="5" />
      <rect x={k.cx + k.w * 0.14} y={k.y0 + k.h * 0.3} width="58" height="50" rx="6" fill="#e3e0d7" stroke={G} strokeWidth="4" />
      <path d={`M ${k.cx + k.w * 0.14 + 16} ${k.y0 + k.h * 0.3 - 18} l 0 34 M ${k.cx + k.w * 0.14 + 34} ${k.y0 + k.h * 0.3 - 12} l 0 28`} stroke="#3e6aa0" strokeWidth="7" strokeLinecap="round" />
      <Kancing x={k.cx - 22} y0={k.y0 + k.h * 0.48} y1={k.y1 + k.h * 0.1} n={2} c="#d8d4c9" />
    </g>) },
  kemeja_lusuh: { lengan: '#a8946a', badan: (k) => (
    <g>
      <Badan k={k} c="#a8946a" opsi={{ lebar: 1.02 }} />
      <path d={`M ${k.cx - 50} ${k.y0 + 8} L ${k.cx} ${k.y0 + 60} L ${k.cx + 50} ${k.y0 + 8}`} fill="#8f7c55" stroke={G} strokeWidth="5" />
      <rect x={k.x0 + k.w * 0.2} y={k.y0 + k.h * 0.55} width="54" height="44" fill="#8f7c55" stroke={G} strokeWidth="4" transform={`rotate(-6 ${k.x0 + k.w * 0.2} ${k.y0 + k.h * 0.55})`} />
      <Kancing x={k.cx} y0={k.y0 + k.h * 0.2} y1={k.y1} n={3} c="#6e5e40" />
    </g>) },
  jaket_tebal: { lengan: '#7d5a4a', badan: (k) => (
    <g>
      <Badan k={k} c="#7d5a4a" opsi={{ lebar: 1.16 }} />
      {[0.3, 0.5, 0.7, 0.88].map((f) => <path key={f} d={`M ${k.x0 - 2} ${k.y0 + k.h * f} Q ${k.cx} ${k.y0 + k.h * f + 14} ${k.x1 + 2} ${k.y0 + k.h * f}`} stroke="#5f4236" strokeWidth="6" fill="none" />)}
      <path d={`M ${k.cx} ${k.y0 + 20} L ${k.cx} ${k.y1}`} stroke="#4a332a" strokeWidth="6" />
      {/* syal */}
      <path d={`M ${k.cx - k.w * 0.46} ${k.y0 + 6} Q ${k.cx} ${k.y0 + 60} ${k.cx + k.w * 0.46} ${k.y0 + 6} L ${k.cx + k.w * 0.4} ${k.y0 + 50} Q ${k.cx} ${k.y0 + 104} ${k.cx - k.w * 0.4} ${k.y0 + 50} Z`} fill="#a64b3c" stroke={G} strokeWidth="6" />
      <rect x={k.cx + k.w * 0.12} y={k.y0 + 50} width="56" height={k.h * 0.4} rx="10" fill="#a64b3c" stroke={G} strokeWidth="6" />
      {[0, 1, 2].map((i) => <path key={i} d={`M ${k.cx + k.w * 0.12 + 10 + i * 18} ${k.y0 + 50 + k.h * 0.4} l 0 22`} stroke="#a64b3c" strokeWidth="8" strokeLinecap="round" />)}
    </g>) },
  mantel_panjang: { lengan: '#9a7f5c', badan: (k) => (
    <g>
      <Badan k={k} c="#9a7f5c" opsi={{ lebar: 1.12, bawah: 1.28 }} />
      {[-1, 1].map((s) => <path key={s} d={`M ${k.cx + s * 8} ${k.y0 + 8} L ${k.cx + s * k.w * 0.36} ${k.y0 + 14} L ${k.cx + s * 20} ${k.y0 + k.h * 0.46} Z`} fill="#86694a" stroke={G} strokeWidth="6" strokeLinejoin="round" />)}
      <rect x={k.x0 - 6} y={k.y0 + k.h * 0.6} width={k.w + 12} height="28" fill="#7a6044" stroke={G} strokeWidth="5" />
      <Kancing x={k.cx - 32} y0={k.y0 + k.h * 0.44} y1={k.y0 + k.h * 0.95} n={2} c="#4a3a2a" />
      <Kancing x={k.cx + 32} y0={k.y0 + k.h * 0.44} y1={k.y0 + k.h * 0.95} n={2} c="#4a3a2a" />
    </g>) },
  kimono: { lengan: '#3f4f5e', badan: (k) => (
    <g>
      <Badan k={k} c="#3f4f5e" opsi={{ lebar: 1.08, bawah: 1.08 }} />
      <path d={`M ${k.cx - k.w * 0.3} ${k.y0 + 6} L ${k.cx + k.w * 0.12} ${k.y0 + k.h * 0.56} M ${k.cx + k.w * 0.3} ${k.y0 + 6} L ${k.cx - k.w * 0.04} ${k.y0 + k.h * 0.4}`} stroke="#e8e2d4" strokeWidth="20" strokeLinecap="round" />
      <rect x={k.x0 - 2} y={k.y0 + k.h * 0.56} width={k.w + 4} height="46" fill="#8a3a32" stroke={G} strokeWidth="5" />
      <rect x={k.x0 + 4} y={k.y0 + k.h * 0.6 + 46} width={k.w - 8} height={k.h * 0.36} fill="#55606a" stroke={G} strokeWidth="5" />
      {[0.25, 0.5, 0.75].map((f) => <path key={f} d={`M ${k.x0 + 4 + (k.w - 8) * f} ${k.y0 + k.h * 0.6 + 50} l 0 ${k.h * 0.3}`} stroke="#3e464e" strokeWidth="5" />)}
    </g>) },
  baju_bedah: { lengan: '#6aa592', badan: (k) => (
    <g>
      <Badan k={k} c="#6aa592" opsi={{ lebar: 1.04 }} />
      <path d={`M ${k.cx - 50} ${k.y0 + 6} L ${k.cx} ${k.y0 + 66} L ${k.cx + 50} ${k.y0 + 6}`} fill="none" stroke="#4f8572" strokeWidth="10" />
      <rect x={k.cx - k.w * 0.32} y={k.y0 + k.h * 0.32} width="58" height="48" rx="6" fill="#5c9582" stroke={G} strokeWidth="4" />
    </g>) },
  seragam_pramuka: { lengan: '#8a7449', badan: (k) => (
    <g>
      <Badan k={k} c="#8a7449" opsi={{ lebar: 1.03 }} />
      <path d={`M ${k.cx - k.w * 0.44} ${k.y0 + 6} Q ${k.cx} ${k.y0 + 50} ${k.cx + k.w * 0.44} ${k.y0 + 6} L ${k.cx + 30} ${k.y0 + k.h * 0.42} L ${k.cx - 30} ${k.y0 + k.h * 0.42} Z`} fill="#b04a3a" stroke={G} strokeWidth="6" strokeLinejoin="round" />
      <circle cx={k.cx} cy={k.y0 + k.h * 0.3} r="16" fill="#c9a43a" stroke={G} strokeWidth="4" />
      {[-1, 1].map((s) => <rect key={s} x={k.cx + s * k.w * 0.26 - 30} y={k.y0 + k.h * 0.45} width="60" height="50" rx="6" fill="#7a6640" stroke={G} strokeWidth="4" />)}
    </g>) },
};

export const KOSTUM = {
  penambang: { topi: 'helm_tambang', baju: 'rompi_kanvas', sembunyi: ['topi-terbalik', 'peci', 'pita', 'tudung-turun', 'handuk', 'rambut', 'tepi-tudung', 'rambut-poni'] },
  pelaut: { topi: 'tricorn', baju: 'rompi_pelaut', sembunyi: ['topi-terbalik', 'peci', 'pita', 'tudung-turun', 'handuk', 'rambut', 'tepi-tudung'] },
  bangsawan: { topi: 'baret_bulu', baju: 'tunik_bangsawan', sembunyi: ['topi-terbalik', 'peci', 'pita', 'tudung-turun', 'handuk', 'tepi-tudung'] },
  ksatria: { topi: 'helm_besi', baju: 'zirah', sembunyi: ['topi-terbalik', 'peci', 'pita', 'tudung-turun', 'handuk', 'rambut', 'tepi-tudung', 'rambut-poni'] },
  astronot: { topi: 'helm_kaca', baju: 'baju_antariksa', sembunyi: ['topi-terbalik', 'peci', 'tudung-turun', 'handuk', 'tepi-tudung'] },
  ilmuwan: { topi: 'kacamata_lab', baju: 'jas_lab', sembunyi: ['topi-terbalik', 'tudung-turun', 'handuk', 'tepi-tudung'] },
  petani: { topi: 'caping', baju: 'kemeja_lusuh', sembunyi: ['topi-terbalik', 'peci', 'pita', 'tudung-turun', 'handuk', 'rambut', 'tepi-tudung'] },
  musim_dingin: { topi: 'kupluk', baju: 'jaket_tebal', sembunyi: ['topi-terbalik', 'peci', 'pita', 'tudung-turun', 'handuk', 'rambut', 'tepi-tudung', 'rambut-poni'] },
  detektif: { topi: 'fedora', baju: 'mantel_panjang', sembunyi: ['topi-terbalik', 'peci', 'pita', 'tudung-turun', 'handuk', 'rambut', 'tepi-tudung'] },
  samurai: { topi: 'hachimaki', baju: 'kimono', sembunyi: ['topi-terbalik', 'peci', 'tudung-turun', 'handuk', 'tepi-tudung'] },
  dokter: { topi: 'topi_bedah', baju: 'baju_bedah', sembunyi: ['topi-terbalik', 'peci', 'pita', 'tudung-turun', 'handuk', 'rambut', 'tepi-tudung'] },
  pramuka: { topi: 'baret_pramuka', baju: 'seragam_pramuka', sembunyi: ['topi-terbalik', 'peci', 'pita', 'tudung-turun', 'handuk', 'tepi-tudung'] },
};
// tokoh yang hanya memakai penutup kepala (bentuk badannya bukan manusia)
const HANYA_TOPI = ['pijar', 'oyen'];
// Bu Ratna berhijab: penutup kepala yang menutup rambut diganti versi di atas hijab saja (helm/topi tetap boleh), rambut tidak relevan
export const kostumUntuk = (id) => (id && id !== 'tanpa' ? KOSTUM[id] || null : null);

/** Siapkan potongan kostum untuk satu tokoh; dipanggil Tokoh2D. */
export const siapkanKostum = (nama, d, id, frame) => {
  const ks = kostumUntuk(id);
  if (!ks) return null;
  const cari = (pola) => d.lapisan.find((l) => pola.test(l.id) && l.bbox);
  const kepala = cari(/^kepala$/) || cari(/^badan$/);
  if (!kepala) return null;
  const kp = kotak(kepala.bbox);
  // titik tertinggi kepala (rambut/telinga/topi bawaan)
  const atas = Math.min(...d.lapisan.filter((l) => l.wajah && l.bbox && !/telinga|tunas/.test(l.id)).map((l) => l.bbox[1]), kp.y0);
  const alisL = cari(/^alis$/) || cari(/^mata$/);
  const alis = alisL ? alisL.bbox[1] - (alisL.id === 'mata' ? 30 : 0) : kp.y0 + kp.h * 0.4;
  const Topi = TOPI[ks.topi];
  const pijar = nama === 'pijar';
  const kpT = pijar ? { ...kp, y0: kp.y0 + 20, w: kp.w * 0.8, x0: kp.x0 + kp.w * 0.1, x1: kp.x1 - kp.w * 0.1 } : kp;
  // Pijar: kepala = bagian atas badan bulat, topi duduk di antara telinga
  const topi = Topi ? <Topi kp={kpT} atas={pijar ? kp.y0 - 20 : atas} alis={pijar ? kp.y0 + 95 : alis} frame={frame} /> : null;
  if (HANYA_TOPI.includes(nama.replace(/_tudung$/, ''))) return { topi, sembunyi: ['tunas'].filter(() => ks.topi !== 'kacamata_lab') };
  const badanL = cari(/^badan-/);
  const b = BAJU[ks.baju];
  if (!badanL || !b) return { topi, sembunyi: ks.sembunyi };
  const k = kotak(badanL.bbox);
  return {
    topi,
    badan: b.badan(k),
    belakang: b.belakang ? b.belakang(k) : null,
    lengan: (lb) => <Lengan b={lb} c={b.lengan} garis={b.garisLengan} />,
    sembunyi: ks.sembunyi,
  };
};

/** Urutan pilihan kostum: per tokoh di adegan → seluruh adegan → setelan tokoh → bawaan latar. "tanpa" = baju asli. */
export const pilihKostum = (t = {}, adegan = {}, cfg = {}) => {
  const id = t.kostum || adegan.kostum || cfg.kostum || KOSTUM_LATAR[adegan.latar] || null;
  return id === 'tanpa' ? null : id;
};
