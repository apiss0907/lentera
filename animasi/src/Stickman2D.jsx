import React, { useContext } from 'react';
import { VoKonteks } from './tokoh/Tokoh.jsx';
import { mulutVO } from './tokoh/gerak.js';

/* Gaya Stickman di mesin 2D: tokoh digambar sebagai orang-orangan garis di kertas buku.
   Tiap tokoh tetap dikenali lewat satu ciri + satu warna aksen (rambut Raka, telinga & baling-baling Pijar,
   topi Bimo, cepol Sekar, kerudung Bu Ratna, peci & kumis Pak Darto, Oyen jadi kucing garis).
   Kotak gambar 400 x 760, telapak kaki di y = 745 (sama dengan Figuran2D). */

const HITAM = '#1a1a1a';
const L = { stroke: HITAM, strokeWidth: 13, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' };
const klem = (v, a, b) => Math.max(a, Math.min(b, v));
const rad = (d) => (d * Math.PI) / 180;
// garis "bergetar" seperti digambar tangan: titik bergeser sedikit tiap 4 frame
const acak = (n) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
const getar = (f, i, k = 3) => (acak(Math.floor(f / 4) * 31 + i) - 0.5) * 2 * k;
const MOOD = { kaget: 'kaget', sedih: 'sedih', marah: 'marah', senang: 'senang', tertawa: 'senang', melambai: 'senang', menari: 'senang', berpikir: 'iseng' };

// ujung segmen dari titik (x,y), panjang p, sudut a (0 = lurus ke bawah, positif = ke depan/kanan)
const ujung = (x, y, p, a) => [x + Math.sin(rad(a)) * p, y + Math.cos(rad(a)) * p];

const Anggota = ({ dari, a1, a2, p1, p2, f, i }) => {
  const [sx, sy] = ujung(dari[0], dari[1], p1, a1);
  const [ex, ey] = ujung(sx, sy, p2, a2);
  return <path d={`M ${dari[0]} ${dari[1]} L ${sx + getar(f, i)} ${sy + getar(f, i + 1)} L ${ex + getar(f, i + 2)} ${ey + getar(f, i + 3)}`} {...L} />;
};

const Wajah = ({ cx, cy, r, mood, kd, buka, lebar, f }) => {
  const mataH = (mood === 'kaget' ? 15 : mood === 'iseng' ? 6 : 11) * (1 - kd * 0.9);
  const alisY = mood === 'kaget' ? -14 : mood === 'sedih' ? 4 : mood === 'marah' ? 6 : 0;
  const alisR = mood === 'marah' ? 14 : mood === 'sedih' ? -14 : 0;
  const ex = r * 0.36, ey = cy - r * 0.08;
  let mulut;
  if (buka > 0.12) mulut = <ellipse cx={cx} cy={cy + r * 0.42} rx={Math.max(10, r * 0.2 * lebar)} ry={5 + buka * 20} fill={HITAM} />;
  else if (mood === 'sedih') mulut = <path d={`M ${cx - r * 0.25} ${cy + r * 0.5} Q ${cx} ${cy + r * 0.3} ${cx + r * 0.25} ${cy + r * 0.5}`} {...L} strokeWidth="9" />;
  else if (mood === 'marah' || mood === 'iseng') mulut = <path d={`M ${cx - r * 0.22} ${cy + r * 0.44} L ${cx + r * 0.22} ${cy + r * 0.4 + getar(f, 40, 2)}`} {...L} strokeWidth="9" />;
  else mulut = <path d={`M ${cx - r * 0.3} ${cy + r * 0.32} Q ${cx} ${cy + r * 0.62} ${cx + r * 0.3} ${cy + r * 0.32}`} {...L} strokeWidth="9" />;
  return (
    <g>
      {[-1, 1].map((s) => <ellipse key={s} cx={cx + s * ex} cy={ey} rx="8" ry={Math.max(1.5, mataH)} fill={HITAM} />)}
      {[-1, 1].map((s) => (
        <line key={'a' + s} x1={cx + s * ex - 16} y1={ey - 30 + alisY} x2={cx + s * ex + 16} y2={ey - 30 + alisY}
          transform={`rotate(${s * alisR} ${cx + s * ex} ${ey - 30 + alisY})`} {...L} strokeWidth="7" />
      ))}
      {mulut}
    </g>
  );
};

/* ciri tiap tokoh, digambar relatif terhadap kepala (cx, cy, r). belakang = sebelum kepala, depan = sesudah kepala */
const CIRI = {
  raka: {
    belakang: ({ cx, cy, r }) => <path d={`M ${cx - r * 1.05} ${cy + r * 0.2} Q ${cx - r * 1.15} ${cy + r * 1.35} ${cx} ${cy + r * 1.25} Q ${cx + r * 1.15} ${cy + r * 1.35} ${cx + r * 1.05} ${cy + r * 0.2}`} fill="#ff8a3d" stroke={HITAM} strokeWidth="9" strokeLinejoin="round" />,
    depan: ({ cx, cy, r }) => {
      const t = [[-0.95, -0.15], [-0.85, -0.95], [-0.45, -0.75], [-0.25, -1.45], [0.1, -0.9], [0.45, -1.35], [0.55, -0.7], [1.0, -0.95], [0.95, -0.15]];
      return <path d={'M ' + t.map(([x, y]) => `${cx + x * r} ${cy + y * r}`).join(' L ') + ` Q ${cx} ${cy - r * 0.55} ${cx - r * 0.95} ${cy - r * 0.15} Z`} fill="#23264a" stroke={HITAM} strokeWidth="8" strokeLinejoin="round" />;
    },
    ekor: '#1f9e78',
  },
  raka_tudung: {
    depan: ({ cx, cy, r }) => <path d={`M ${cx - r * 1.12} ${cy + r * 0.3} Q ${cx - r * 1.2} ${cy - r * 1.3} ${cx} ${cy - r * 1.22} Q ${cx + r * 1.2} ${cy - r * 1.3} ${cx + r * 1.12} ${cy + r * 0.3} Q ${cx + r * 0.95} ${cy - r * 0.6} ${cx} ${cy - r * 0.72} Q ${cx - r * 0.95} ${cy - r * 0.6} ${cx - r * 1.12} ${cy + r * 0.3} Z`} fill="#ff8a3d" stroke={HITAM} strokeWidth="9" strokeLinejoin="round" />,
    ekor: '#1f9e78',
  },
  bimo: {
    depan: ({ cx, cy, r }) => <g><path d={`M ${cx - r * 0.98} ${cy - r * 0.3} Q ${cx - r * 0.9} ${cy - r * 1.18} ${cx} ${cy - r * 1.15} Q ${cx + r * 0.9} ${cy - r * 1.18} ${cx + r * 0.98} ${cy - r * 0.3} Z`} fill="#e53935" stroke={HITAM} strokeWidth="9" strokeLinejoin="round" /><path d={`M ${cx + r * 0.6} ${cy - r * 0.32} L ${cx + r * 1.55} ${cy - r * 0.22}`} {...L} stroke="#e53935" strokeWidth="18" /></g>,
  },
  sekar: {
    belakang: ({ cx, cy, r }) => <g>{[-1, 1].map((s) => <circle key={s} cx={cx + s * r * 0.85} cy={cy - r * 0.85} r={r * 0.42} fill={HITAM} />)}</g>,
    depan: ({ cx, cy, r }) => <g fill="none" stroke="#2bb39a" strokeWidth="7">{[-1, 1].map((s) => <circle key={s} cx={cx + s * r * 0.36} cy={cy - r * 0.08} r={r * 0.25} />)}<line x1={cx - r * 0.11} y1={cy - r * 0.08} x2={cx + r * 0.11} y2={cy - r * 0.08} /></g>,
  },
  ratna: {
    belakang: ({ cx, cy, r }) => <path d={`M ${cx} ${cy - r * 1.22} Q ${cx - r * 1.35} ${cy - r * 1.1} ${cx - r * 1.25} ${cy + r * 0.6} L ${cx - r * 1.15} ${cy + r * 1.9} L ${cx + r * 1.15} ${cy + r * 1.9} L ${cx + r * 1.25} ${cy + r * 0.6} Q ${cx + r * 1.35} ${cy - r * 1.1} ${cx} ${cy - r * 1.22} Z`} fill="#f48fb1" stroke={HITAM} strokeWidth="9" strokeLinejoin="round" />,
    depan: ({ cx, cy, r }) => <g fill="none" stroke={HITAM} strokeWidth="5">{[-1, 1].map((s) => <circle key={s} cx={cx + s * r * 0.36} cy={cy - r * 0.08} r={r * 0.2} />)}</g>,
    wajahPutih: true,
  },
  darto: {
    depan: ({ cx, cy, r }) => <g><path d={`M ${cx - r * 0.82} ${cy - r * 0.62} L ${cx - r * 0.75} ${cy - r * 1.2} L ${cx + r * 0.75} ${cy - r * 1.2} L ${cx + r * 0.82} ${cy - r * 0.62} Z`} fill={HITAM} /><path d={`M ${cx - r * 0.45} ${cy + r * 0.28} Q ${cx - r * 0.2} ${cy + r * 0.12} ${cx} ${cy + r * 0.24} Q ${cx + r * 0.2} ${cy + r * 0.12} ${cx + r * 0.45} ${cy + r * 0.28}`} {...L} strokeWidth="14" /></g>,
  },
};

export const STICK_ADA = ['raka', 'raka_tudung', 'pijar', 'sekar', 'bimo', 'ratna', 'darto', 'oyen'];

export const Stickman2D = ({ nama, cfg = {}, data = {}, frame, fps, bergerak }) => {
  const vo = useContext(VoKonteks);
  const t = frame / fps;
  const f = frame;
  const aksi = bergerak ? (data.aksi === 'lari' ? 'lari' : 'jalan') : (data.aksi || 'diam');
  const mood = data.ekspresi || MOOD[aksi] || 'biasa';
  const fase = ((data.x || 0) * 0.37 + String(nama || 'x').length * 0.11) % 1;
  // lip sync (sama dengan Tokoh2D: kata VO berlabel tokoh; narasi tanpa label = Raka)
  const dasar = String(nama || '').replace(/_tudung$/, '');
  const adaLabel = vo.kata.some((k) => k[3]);
  const milik = adaLabel ? vo.kata.filter((k) => (k[3] || 'raka') === dasar) : vo.kata;
  const tg = (vo.mulai + frame) / fps;
  const ngomong = adaLabel && milik.some((k) => tg >= k[0] - 0.05 && tg <= k[1] + 0.08);
  const bicara = (aksi === 'bicara' || data.bicara === true) ? (!adaLabel || milik.length > 0) : (!!nama && dasar !== 'raka' && ngomong);
  let [buka, lebar] = bicara ? mulutVO(milik, tg) : [0, 1];
  if (!bicara && aksi === 'tertawa') { buka = 0.45 + 0.35 * Math.abs(Math.sin(t * 9)); lebar = 1.15; }
  if (!bicara && mood === 'kaget') { buka = Math.max(buka, 0.55); lebar = 0.8; }
  const per = 3.1 + fase * 1.6, pk = ((t + fase * 1.7) % per) / 0.14, kd = pk < 1 ? Math.sin(pk * Math.PI) : 0;
  const hadapKiri = data.hadap === 'kiri' || (bergerak && data.ke_x != null && data.ke_x < (data.x || 0));

  // ---- pose (sudut lengan/kaki dalam derajat, 0 = lurus ke bawah) ----
  const ayun = Math.sin(t * (aksi === 'lari' ? 16 : 10));
  let y = 0, miring = 0, kepala = Math.sin(t * 1.3 + fase * 6) * 2;
  let lka = [20, 10], lki = [-20, -10], kka = [8, 0], kki = [-8, 0];   // [atas, bawah]
  switch (aksi) {
    case 'jalan': y = -Math.abs(ayun) * 10; lka = [ayun * 30, ayun * 30 + 15]; lki = [-ayun * 30, -ayun * 30 + 15]; kka = [ayun * 28, ayun * 28 - 10]; kki = [-ayun * 28, -ayun * 28 - 10]; break;
    case 'lari': y = -Math.abs(ayun) * 22; miring = 8; lka = [ayun * 60, ayun * 60 + 70]; lki = [-ayun * 60, -ayun * 60 + 70]; kka = [ayun * 45, ayun * 45 - 40]; kki = [-ayun * 45, -ayun * 45 - 40]; break;
    case 'melambai': lka = [150, 150 + Math.sin(t * 13) * 30]; kepala += 5; break;
    case 'menunjuk': lka = [95, 92]; kepala += 3; break;
    case 'berpikir': lka = [60, 165]; kepala += 8; break;
    case 'tertawa': y = -Math.abs(Math.sin(t * 9)) * 10; lka = [40, 120]; lki = [-40, -120]; kepala -= 5; break;
    case 'sedih': kepala += 10; y = 6; lka = [6, 0]; lki = [-6, 0]; break;
    case 'kaget': { const p = klem(t / 0.9, 0, 1); y = -Math.sin(p * Math.PI) * 60; lka = [130, 160]; lki = [-130, -160]; kka = [20, 0]; kki = [-20, 0]; break; }
    case 'lompat': { const p = klem(t / 1.0, 0, 1); y = -Math.sin(p * Math.PI) * 140; lka = [150, 170]; lki = [-150, -170]; kka = [30, -40]; kki = [-30, -40]; break; }
    case 'menari': { const s = Math.sin(t * 8); miring = s * 10; lka = [100 + s * 40, 140]; lki = [-100 + s * 40, -140]; kka = [15 + s * 15, 0]; kki = [-15 + s * 15, 0]; y = -Math.abs(s) * 16; break; }
    case 'bawa': lka = [70, 100]; lki = [-70, -100]; break;
    case 'duduk': y = 120; kka = [90, 0]; kki = [80, 0]; break;
    case 'bicara': kepala += Math.sin(t * 5) * 3; lka = [40 + Math.sin(t * 3) * 12, 80]; break;
    default: break;
  }

  // ---- Pijar: bola pijar bertelinga dengan baling-baling, melayang ----
  if (dasar === 'pijar') {
    const cx = 200, cy = 420, r = 170, baling = Math.sin(t * 30) * 70;
    return (
      <svg viewBox="0 0 400 760" width="100%" height="100%" style={{ overflow: 'visible' }}>
        <g transform={`translate(0 ${y + Math.sin(t * 2.2 + fase * 4) * 14}) ${hadapKiri ? 'translate(400 0) scale(-1 1)' : ''} rotate(${miring} 200 420)`}>
          {[-1, 1].map((s) => <ellipse key={s} cx={cx + s * r * 0.45} cy={cy - r * 1.25} rx={r * 0.2} ry={r * 0.48} transform={`rotate(${s * 18 + (mood === 'sedih' ? s * 40 : 0)} ${cx + s * r * 0.45} ${cy - r * 0.85})`} fill="#ff8a3d" stroke={HITAM} strokeWidth="11" />)}
          <line x1={cx} y1={cy - r} x2={cx} y2={cy - r * 1.55} {...L} />
          <ellipse cx={cx} cy={cy - r * 1.58} rx={Math.abs(baling) + 6} ry="12" fill="#8cc26b" stroke={HITAM} strokeWidth="8" />
          <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={HITAM} strokeWidth="13" />
          {[[-1, lki], [1, lka]].map(([s, a]) => <Anggota key={s} dari={[cx + s * r * 0.95, cy + r * 0.15]} a1={s * Math.abs(a[0]) * 0.6 + s * 30} a2={s * Math.abs(a[1]) * 0.6 + s * 30} p1={60} p2={50} f={f} i={s > 0 ? 10 : 20} />)}
          <Wajah cx={cx} cy={cy - 10} r={r * 0.8} mood={mood} kd={kd} buka={buka} lebar={lebar} f={f} />
          {[0, 1, 2].map((i) => { const a = -40 + i * 40 + getar(f, 50 + i, 4); const [x1, y1] = ujung(cx, cy, r + 26, 180 + a); const [x2, y2] = ujung(cx, cy, r + 62, 180 + a); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} {...L} stroke="#ffc23d" strokeWidth="10" opacity={0.6 + 0.4 * Math.sin(t * 6 + i)} />; })}
        </g>
      </svg>
    );
  }

  // ---- Oyen: kucing garis ----
  if (dasar === 'oyen') {
    const jl = aksi === 'jalan' || aksi === 'lari' ? ayun * 22 : 0;
    const ekor = Math.sin(t * (mood === 'senang' ? 9 : 2.4) + fase * 3) * 18;
    return (
      <svg viewBox="0 0 400 760" width="100%" height="100%" style={{ overflow: 'visible' }}>
        <g transform={`translate(0 ${y * 0.5}) ${hadapKiri ? 'translate(400 0) scale(-1 1)' : ''}`}>
          <path d={`M 70 560 Q ${10 + ekor} 450 ${70 + ekor * 1.5} 380`} {...L} stroke="#ff8a3d" strokeWidth="16" />
          <line x1="70" y1="560" x2="290" y2="560" {...L} strokeWidth="16" />
          {[[90, jl], [130, -jl], [240, -jl], [280, jl]].map(([x, a], i) => <Anggota key={i} dari={[x, 560]} a1={a} a2={a} p1={92} p2={93} f={f} i={60 + i * 4} />)}
          {[-1, 1].map((s) => <path key={s} d={`M ${310 + s * 78} 420 L ${310 + s * 92} 290 L ${310 + s * 12} 365 Z`} fill="#ff8a3d" stroke={HITAM} strokeWidth="11" strokeLinejoin="round" />)}
          <circle cx="310" cy="450" r="118" fill="#fff" stroke={HITAM} strokeWidth="13" />
          <Wajah cx={310} cy={450} r={104} mood={mood} kd={kd} buka={buka} lebar={lebar} f={f} />
          {[-1, 1].map((s) => [0, 1].map((j) => <line key={s + '' + j} x1={310 + s * 60} y1={485 + j * 20} x2={310 + s * 150} y2={472 + j * 34} {...L} strokeWidth="5" />))}
        </g>
      </svg>
    );
  }

  // ---- orang-orangan garis ----
  const ciri = CIRI[dasar === 'raka' && nama === 'raka_tudung' ? 'raka_tudung' : dasar] || {};
  const r = 92, cx = 200, cy = 158, leher = [200, 255], pinggul = [200, 505], bahu = [200, 300];
  const Bel = ciri.belakang, Dep = ciri.depan;
  // figuran: topi berwarna bila ada, selain itu syal kecil warna baju supaya figuran tidak tertukar
  const aksen = !ciri.depan && !ciri.belakang && !ciri.ekor;
  return (
    <svg viewBox="0 0 400 760" width="100%" height="100%" style={{ overflow: 'visible' }}>
      <ellipse cx="200" cy="748" rx="90" ry="10" fill={HITAM} opacity={klem(0.18 + y / 900, 0.05, 0.18)} />
      <g transform={`translate(0 ${y}) translate(200 745) scale(${hadapKiri ? -1 : 1} 1) rotate(${miring}) translate(-200 -745)`}>
        {ciri.ekor ? <path d={`M 200 500 Q 120 ${560 + getar(f, 70, 4)} 90 ${520 + Math.sin(t * 2.4) * 14}`} {...L} stroke={ciri.ekor} strokeWidth="16" /> : null}
        <Anggota dari={pinggul} a1={kki[0]} a2={kki[1]} p1={125} p2={118} f={f} i={1} />
        <Anggota dari={pinggul} a1={kka[0]} a2={kka[1]} p1={125} p2={118} f={f} i={5} />
        <path d={`M ${leher[0]} ${leher[1]} L ${pinggul[0] + getar(f, 9, 2)} ${pinggul[1]}`} {...L} />
        <Anggota dari={bahu} a1={lki[0]} a2={lki[1]} p1={105} p2={95} f={f} i={12} />
        {aksen && cfg.baju ? <path d={`M 168 268 L 232 268 L 200 318 Z`} fill={cfg.baju} stroke={HITAM} strokeWidth="7" strokeLinejoin="round" /> : null}
        <g transform={`rotate(${kepala} ${leher[0]} ${leher[1]})`}>
          {Bel ? <Bel cx={cx} cy={cy} r={r} /> : null}
          <circle cx={cx + getar(f, 30, 1.5)} cy={cy} r={r} fill="#fff" stroke={HITAM} strokeWidth="13" />
          <Wajah cx={cx} cy={cy} r={r} mood={mood} kd={kd} buka={buka} lebar={lebar} f={f} />
          {Dep ? <Dep cx={cx} cy={cy} r={r} /> : null}
          {aksen && cfg.topi ? <path d={`M ${cx - r * 0.95} ${cy - r * 0.35} Q ${cx} ${cy - r * 1.4} ${cx + r * 0.95} ${cy - r * 0.35} Z`} fill={cfg.topi} stroke={HITAM} strokeWidth="9" /> : null}
        </g>
        <Anggota dari={bahu} a1={lka[0]} a2={lka[1]} p1={105} p2={95} f={f} i={16} />
      </g>
    </svg>
  );
};
