import React, { useContext } from 'react';
import { DATA2D } from './data.js';
import { siapkanKostum } from './Kostum2D.jsx';
import { VoKonteks } from '../tokoh/Tokoh.jsx';
import { mulutVO } from '../tokoh/gerak.js';

/* Tokoh 2D boneka (puppet) dari SVG berlapis paket Raka & Pijar: lengan berputar di bahu, kepala di leher,
   mata berkedip, alis bergerak, mulut terbuka mengikuti suara (lip sync per pembicara seperti versi 3D). */

export const ada2D = (nama) => !!(nama && DATA2D[nama]);
// tinggi relatif tokoh (Raka = 1)
export const TINGGI2D = { raka: 1, raka_tudung: 1, pijar: 0.42, sekar: 0.97, bimo: 1, ratna: 1.12, darto: 1.14, oyen: 0.42 };

const klem = (v, a, b) => Math.max(a, Math.min(b, v));
const kedip = (t, fase) => { const per = 3.1 + (fase % 1) * 1.6; const p = ((t + fase * 1.7) % per) / 0.14; return p < 1 ? Math.sin(p * Math.PI) : 0; };
const MOOD = { kaget: 'kaget', sedih: 'sedih', marah: 'marah', senang: 'senang', tertawa: 'senang', melambai: 'senang', menari: 'senang', berpikir: 'iseng' };

export const Tokoh2D = ({ nama, data, frame, fps, durasi, bergerak, opsi = {} }) => {
  const d = DATA2D[nama];
  const vo = useContext(VoKonteks);
  const t = frame / fps;
  const aksi = bergerak ? (data.aksi === 'lari' ? 'lari' : 'jalan') : (data.aksi || 'diam');
  const mood = data.ekspresi || MOOD[aksi] || 'biasa';
  const fase = ((data.x || 0) * 0.37 + nama.length * 0.11) % 1;
  // lip sync per pembicara (kata VO berlabel tokoh; narasi tanpa label = Raka)
  const dasar = nama.replace(/_tudung$/, '');
  const adaLabel = vo.kata.some((k) => k[3]);
  const milik = adaLabel ? vo.kata.filter((k) => (k[3] || 'raka') === dasar) : vo.kata;
  const tg = (vo.mulai + frame) / fps;
  const ngomong = adaLabel && milik.some((k) => tg >= k[0] - 0.05 && tg <= k[1] + 0.08);
  const bicara = (aksi === 'bicara' || data.bicara === true) ? (!adaLabel || milik.length > 0) : (dasar !== 'raka' && ngomong);
  let [buka, lebar] = bicara ? mulutVO(milik, tg) : [0, 1];
  if (!bicara && aksi === 'tertawa') { buka = 0.45 + 0.35 * Math.abs(Math.sin(t * 9)); lebar = 1.15; }
  if (!bicara && mood === 'kaget') { buka = Math.max(buka, 0.55); lebar = 0.8; }

  // ---- pose ----
  let y = 0, miring = 0, aKanan = 0, aKiri = 0, kepala = Math.sin(t * 1.3 + fase * 6) * 1.5, sx = 1, sy = 1 + Math.sin(t * 2.4 + fase * 5) * 0.008;
  const ayun = Math.sin(t * (aksi === 'lari' ? 16 : 10));
  switch (aksi) {
    case 'jalan': y = -Math.abs(ayun) * 14; miring = ayun * 2; aKanan = ayun * 18; aKiri = ayun * 18; break;
    case 'lari': y = -Math.abs(ayun) * 26; miring = 6 + ayun * 3; aKanan = ayun * 40; aKiri = ayun * 40; break;
    case 'melambai': aKiri = -150 + Math.sin(t * 13) * 22; kepala += 5; break;
    case 'menunjuk': aKiri = -95; kepala += 3; break;
    case 'berpikir': aKanan = 125; kepala += 7; break;
    case 'tertawa': y = -Math.abs(Math.sin(t * 9)) * 10; aKanan = 30; aKiri = -30; kepala -= 4; break;
    case 'sedih': kepala += 6; y = 6; aKanan = -6; aKiri = 6; break;
    case 'kaget': { const p = klem(t / 0.9, 0, 1); y = -Math.sin(p * Math.PI) * 60; aKanan = 55; aKiri = -55; break; }
    case 'lompat': { const p = klem(t / 1.0, 0, 1); y = -Math.sin(p * Math.PI) * 140; sy = p < 0.1 ? 0.92 : 1; aKanan = 70; aKiri = -70; break; }
    case 'menari': miring = Math.sin(t * 8) * 9; aKanan = 60 + Math.sin(t * 8) * 40; aKiri = -60 + Math.sin(t * 8) * 40; y = -Math.abs(Math.sin(t * 8)) * 18; break;
    case 'bawa': aKanan = -40; aKiri = 40; break;
    case 'duduk': sy = 0.86; y = 40; break;
    case 'bicara': kepala += Math.sin(t * 5) * 2; aKiri = -12 + Math.sin(t * 3) * 8; break;
    default: break;
  }
  if (d.melayang) y += Math.sin(t * 2.2 + fase * 4) * 18 - 40;
  const kd = kedip(t, fase);
  const mataS = (mood === 'kaget' ? 1.15 : mood === 'iseng' ? 0.75 : mood === 'sedih' ? 0.85 : 1) * (1 - kd * 0.92);
  const alisY = mood === 'kaget' ? -16 : mood === 'sedih' ? 4 : mood === 'marah' ? 6 : 0;
  const alisRot = mood === 'marah' ? 8 : mood === 'sedih' ? -8 : 0;
  const ekor = Math.sin(t * (mood === 'senang' ? 9 : 2.4) + fase * 3) * (mood === 'senang' ? 9 : 5);

  const hadapKiri = data.hadap === 'kiri' || (bergerak && data.ke_x != null && data.ke_x < (data.x || 0));
  const kaki = [d.w / 2, d.bawah];
  const lap = (l) => {
    const b = l.bbox || [0, 0, 0, 0];
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    let tf = '';
    if (l.id === 'lengan-kanan' && l.pivot) tf = `rotate(${aKanan} ${l.pivot[0]} ${l.pivot[1]})`;
    if (l.id === 'lengan-kiri' && l.pivot) tf = `rotate(${aKiri} ${l.pivot[0]} ${l.pivot[1]})`;
    if (l.id === 'mata') {
      const mb = opsi.mataBesar || 1;
      tf = `translate(${cx} ${cy}) scale(${(mood === 'kaget' ? 1.08 : 1) * mb} ${mataS * mb}) translate(${-cx} ${-cy})`;
      if (opsi.kilau && mataS > 0.4) {
        // kilau mata ala anime: dua titik cahaya di tiap mata
        const w = (b[2] - b[0]) * mb, h = (b[3] - b[1]) * mb * mataS;
        return (
          <g key={l.id}>
            <g transform={tf} dangerouslySetInnerHTML={{ __html: l.svg }} />
            {[-1, 1].map((s) => (
              <g key={s}>
                <circle cx={cx + s * w * 0.26 - w * 0.05} cy={cy - h * 0.18} r={Math.max(5, h * 0.17)} fill="#fff" />
                <circle cx={cx + s * w * 0.26 + w * 0.05} cy={cy + h * 0.16} r={Math.max(3, h * 0.08)} fill="#fff" opacity="0.9" />
              </g>
            ))}
          </g>
        );
      }
    }
    if (l.id === 'alis') tf = `translate(0 ${alisY}) rotate(${alisRot} ${cx} ${cy})`;
    if (l.id === 'ekor') tf = `rotate(${ekor} ${b[0]} ${b[3]})`;
    if (l.id === 'mulut' && buka > 0.12) {
      // mulut terbuka digambar ulang (gaya sama dengan bentuk mulut lip sync paket Raka)
      // ukuran mulut terbuka mengikuti besar wajah (tokoh berkepala kecil seperti Raka remaja tidak bermulut raksasa)
      const kb = (d.lapisan.find((q) => q.id === 'kepala') || {}).bbox;
      const sk = kb ? klem((kb[2] - kb[0]) / 576, 0.45, 1) : 1;
      const w = Math.max(26 * sk, (b[2] - b[0]) * 0.55) * lebar, h = (6 + buka * 34) * sk;
      return (
        <g key={l.id}>
          <ellipse cx={cx} cy={cy + 4 * sk} rx={w} ry={h} fill="#5a1d2a" stroke="#2a2140" strokeWidth={6 * Math.max(sk, 0.8)} />
          {h > 14 * sk ? <ellipse cx={cx} cy={cy + (4 + h * 0.5) * sk} rx={w * 0.6} ry={h * 0.35} fill="#ff7b8a" /> : null}
        </g>
      );
    }
    const lenganBaju = ks && ks.lengan && /^lengan-/.test(l.id) ? ks.lengan(b) : null;
    if (lenganBaju) return <g key={l.id} transform={tf || undefined}><g dangerouslySetInnerHTML={{ __html: l.svg }} />{lenganBaju}</g>;
    return <g key={l.id} transform={tf || undefined} dangerouslySetInnerHTML={{ __html: l.svg }} />;
  };
  // kostum (lihat Kostum2D.jsx): dipilih dari storyboard atau otomatis dari latar
  const ks = siapkanKostum(nama, d, opsi.kostum, frame);
  const putarKepala = d.leher ? `rotate(${kepala} ${d.leher[0]} ${d.leher[1]})` : '';
  const bay = d.lapisan.find((l) => l.id === 'bayangan');
  return (
    <svg viewBox={`0 0 ${d.w} ${d.h}`} width="100%" height="100%" style={{ overflow: 'visible' }}>
      {d.defs ? <defs dangerouslySetInnerHTML={{ __html: d.defs }} /> : null}
      {bay ? <g opacity={klem(1 + y / 200, 0.3, 1)} dangerouslySetInnerHTML={{ __html: bay.svg }} /> : null}
      <g transform={`translate(${kaki[0]} ${kaki[1] + y}) scale(${hadapKiri ? -sx : sx} ${sy}) rotate(${miring}) translate(${-kaki[0]} ${-kaki[1]})`}>
        {ks && ks.belakang ? ks.belakang : null}
        {d.lapisan.filter((l) => l.id !== 'bayangan' && !(ks && ks.sembunyi && ks.sembunyi.includes(l.id))).map((l) => {
          // lapisan wajah ikut berputar di leher, urutan lapisan tetap seperti file asli
          const isi = l.wajah && putarKepala ? <g key={l.id} transform={putarKepala}>{lap(l)}</g> : lap(l);
          return ks && ks.badan && /^badan-/.test(l.id) ? <g key={l.id}>{isi}{ks.badan}</g> : isi;
        })}
        {ks && ks.topi ? <g transform={putarKepala || undefined}>{ks.topi}</g> : null}
      </g>
    </svg>
  );
};
