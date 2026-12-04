import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { Latar2D, Properti2D, Figuran2D, TANAH, SATUAN } from './Dunia2D.jsx';
import { Tokoh2D, ada2D, TINGGI2D } from './tokoh2d/Tokoh2D.jsx';
import { DATA2D } from './tokoh2d/data.js';
import { posisiKarakter } from './Karakter.jsx';
import { Stickman2D } from './Stickman2D.jsx';
import { pilihKostum } from './tokoh2d/Kostum2D.jsx';

/* Mesin 2D: satu adegan storyboard (format sama dengan mesin 3D) digambar sebagai panggung vektor datar
   dengan kamera 2D (zoom, geser, sorot). Dipakai bila storyboard/adegan punya "mesin": "2d". */

const klem = (v, a, b) => Math.max(a, Math.min(b, v));
const halus = (p) => p * p * (3 - 2 * p);
const lerp = (a, b, k) => a + (b - a) * k;
const TINGGI_DASAR = 560;   // tinggi Raka (px dunia) pada skala 1

function letakTokoh(t, cfg, frame, durasi) {
  const pos = posisiKarakter(t, frame, durasi);
  const nama = cfg.tokoh;
  const k = 1 / (1 - (pos.z || 0) * 0.12) * (t.skala || 1) * (cfg.tinggi || 1);
  const tinggi = TINGGI_DASAR * (ada2D(nama) ? TINGGI2D[nama] || 1 : 0.95) * k;
  const X = 540 + pos.x * SATUAN;
  const melayang = ada2D(nama) && DATA2D[nama].melayang;
  const Y = (melayang ? TANAH - TINGGI_DASAR * 0.95 * k : TANAH) + (pos.z || 0) * 60 - (t.y || 0) * SATUAN;
  return { pos, X, Y, tinggi, nama };
}

export const Adegan2D = ({ data, karakter = {}, durasi, gaya = {} }) => {
  const { fps } = useVideoConfig();
  const frameAsli = useCurrentFrame();
  const frame = gaya.langkah ? Math.floor(frameAsli / gaya.langkah) * gaya.langkah : frameAsli;
  const tokoh = (data.karakter || []).map((t) => ({ t, cfg: karakter[t.id] || {}, ...letakTokoh(t, karakter[t.id] || {}, frame, durasi) }));
  const props = (data.properti || []).map((p, i) => ({ p, i }));

  // ---- kamera ----
  const p = halus(klem(frame / Math.max(1, durasi), 0, 1));
  const pusatX = tokoh.length ? tokoh.reduce((a, o) => a + o.X, 0) / tokoh.length : 540;
  const utama = tokoh[0];
  let k = data.kamera === 'dekat' ? 2.1 : data.kamera === 'jauh' ? 0.85 : 1.15;
  let fx = data.kamera === 'jauh' ? 540 : pusatX;
  let fy = data.kamera === 'dekat' && utama ? utama.Y - utama.tinggi * 0.72 : data.kamera === 'jauh' ? 1000 : 1020;
  const g = data.gerak_kamera;
  if (g === 'zoom_in') k *= 1 + 0.22 * p;
  if (g === 'zoom_out') k *= 1.22 - 0.22 * p;
  if (g === 'geser_kanan' || g === 'pan_kanan') fx += 240 * p;
  if (g === 'geser_kiri' || g === 'pan_kiri') fx -= 240 * p;
  // sorot: dorong/ikuti kamera ke tokoh atau properti tertentu
  const so = data.sorot;
  if (so && so.target) {
    let tx = null, ty = null;
    const m = /^properti:(\d+)$/.exec(String(so.target));
    if (m && data.properti && data.properti[+m[1]]) {
      const pr = data.properti[+m[1]];
      const x0 = pr.x ?? 0, xp = pr.ke_x != null ? x0 + (pr.ke_x - x0) * halus(klem((frame / durasi - (pr.mulai ?? 0)) / Math.max(0.05, 1 - (pr.mulai ?? 0)), 0, 1)) : x0;
      tx = 540 + xp * SATUAN; ty = TANAH + (pr.z ?? 0) * 60 - (pr.y || 0) * SATUAN - 140;
    } else {
      const o = tokoh.find((x) => x.t.id === so.target);
      if (o) { tx = o.X; ty = o.Y - o.tinggi * 0.7; }
    }
    if (tx != null) {
      const tt = frame / Math.max(1, durasi), dari = so.dari ?? 0, sampai = so.sampai ?? 1;
      const w = halus(klem((tt - dari) / 0.12, 0, 1)) * (sampai < 0.98 ? 1 - halus(klem((tt - sampai) / 0.12, 0, 1)) : 1);
      const kz = { dekat: 1.95, sedang: 1.5, jauh: 1.15 }[so.zoom || 'sedang'] * (so.gerak === 'dorong' ? 1 + 0.08 * w : 1);
      k = lerp(k, kz, w); fx = lerp(fx, tx, w); fy = lerp(fy, ty, w);
      if (so.gerak === 'kejut') k *= 1 + Math.max(0, 0.06 - (tt - dari) * 0.4) * w;
    }
  }
  if (g === 'goyang' || so?.gerak === 'kibas') { fx += Math.sin(frame * 1.7) * 6; fy += Math.cos(frame * 2.3) * 5; }

  const urutZ = (a) => (a.z ?? a.pos?.z ?? 0);
  const belakang = props.filter((o) => (o.p.z ?? 0) < 0);
  const depan = props.filter((o) => (o.p.z ?? 0) >= 0);
  // gaya Stickman: dunia vektor yang sama digambar ulang jadi garis pena di kertas buku, tokoh jadi orang-orangan garis
  const stick = gaya.karakter === 'stick';
  // ciri khas tiap gaya di mesin 2D (lihat "dua" di Gaya.jsx)
  const dua = gaya.dua || {};
  const benih = Math.floor(frameAsli / 3) % 40;
  const fTokoh = [dua.stiker && 'url(#g2-stiker)', dua.getar && 'url(#g2-getar)', dua.tinta && 'url(#g2-tinta)', dua.cel && 'url(#g2-cel)'].filter(Boolean).join(' ') || undefined;
  const fBenda = [dua.stiker && 'url(#g2-stiker)', dua.getar && 'url(#g2-getar)', dua.tinta && 'url(#g2-tinta)'].filter(Boolean).join(' ') || undefined;
  const fLatar = [dua.latarBlur && 'url(#g2-blur)'].filter(Boolean).join(' ') || undefined;
  // komik: garis aksi di belakang tokoh yang kaget/lari/lompat
  const AKSI_SERU = ['kaget', 'lari', 'lompat', 'menari', 'marah'];
  const pemicu = dua.garisAksi ? tokoh.find((o) => AKSI_SERU.includes(o.pos.bergerak ? 'lari' : o.t.aksi) || AKSI_SERU.includes(o.t.ekspresi)) : null;
  const KOTAK = { x: '-15%', y: '-15%', width: '130%', height: '130%', colorInterpolationFilters: 'sRGB' };
  const BESAR = { filterUnits: 'userSpaceOnUse', x: -2400, y: -1400, width: 6000, height: 4200, colorInterpolationFilters: 'sRGB' };
  const sketsa = (isi, kunci, warna) => (stick ? (
    <g key={kunci}>
      {warna ? <g opacity="0.28">{isi}</g> : null}
      <g filter="url(#sk-garis)">{isi}</g>
    </g>
  ) : <g key={kunci}>{isi}</g>);
  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      <defs>
        <filter id="g2-getar" {...KOTAK}>
          <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" seed={benih} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={dua.getar || 0} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="g2-tinta" {...KOTAK}>
          {/* siluet tinta tebal di luar + garis dalam ditebalkan */}
          <feGaussianBlur in="SourceAlpha" stdDeviation={(dua.tinta || 0) * 0.8} result="lb" /><feComponentTransfer in="lb" result="luar"><feFuncA type="linear" slope="14" intercept="-0.2" /></feComponentTransfer>
          <feMerge><feMergeNode in="luar" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="g2-sabit" {...BESAR}>
          {/* sisi bayangan (kanan-bawah) dari siluet: dipakai komik sebagai masker titik raster */}
          <feOffset in="SourceAlpha" dx="-22" dy="-12" result="geser" />
          <feComposite in="SourceAlpha" in2="geser" operator="out" result="sisi" />
          <feFlood floodColor="#fff" /><feComposite in2="sisi" operator="in" />
        </filter>
        <filter id="g2-cel" {...KOTAK}>
          {/* anime: bayangan tegas di sisi kanan-bawah + cahaya tepi di kiri-atas */}
          <feOffset in="SourceAlpha" dx="-20" dy="-10" result="g1" />
          <feComposite in="SourceAlpha" in2="g1" operator="out" result="sisi" />
          <feFlood floodColor="#3b2a78" floodOpacity="0.42" /><feComposite in2="sisi" operator="in" result="bayang" />
          <feOffset in="SourceAlpha" dx="9" dy="7" result="g2" />
          <feComposite in="SourceAlpha" in2="g2" operator="out" result="tepi0" />
          <feMorphology in="SourceAlpha" operator="erode" radius="9" result="dalam" />
          <feComposite in="tepi0" in2="dalam" operator="in" result="tepi" />
          <feFlood floodColor="#fff6e0" floodOpacity="0.55" /><feComposite in2="tepi" operator="in" result="kilap" />
          <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="bayang" /><feMergeNode in="kilap" /></feMerge>
        </filter>
        <filter id="g2-stiker" {...KOTAK}>
          {/* kartun: tokoh seperti stiker — tepi putih tebal, garis luar, bayangan jatuh */}
          {/* pelebaran siluet pakai blur + ambang (jauh lebih cepat daripada feMorphology radius besar) */}
          <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="b" />
          <feComponentTransfer in="b" result="d1"><feFuncA type="linear" slope="12" intercept="-0.6" /></feComponentTransfer>
          <feComponentTransfer in="b" result="d2"><feFuncA type="linear" slope="14" intercept="-0.1" /></feComponentTransfer>
          <feFlood floodColor="#fffdf6" /><feComposite in2="d1" operator="in" result="putih" />
          <feFlood floodColor="#2a2140" /><feComposite in2="d2" operator="in" result="garis" />
          <feOffset in="d2" dx="14" dy="16" result="d3" />
          <feFlood floodColor="#2a2140" floodOpacity="0.28" /><feComposite in2="d3" operator="in" result="jatuh" />
          <feMerge><feMergeNode in="jatuh" /><feMergeNode in="garis" /><feMergeNode in="putih" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="g2-blur" {...BESAR}><feGaussianBlur stdDeviation={dua.latarBlur || 0} /></filter>
        <pattern id="g2-titik" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="8" cy="8" r="4.2" fill="#1a1420" />
        </pattern>
      </defs>
      {stick ? (
        <defs>
          <filter id="sk-garis" filterUnits="userSpaceOnUse" x="-2400" y="-1400" width="6000" height="4200" colorInterpolationFilters="sRGB">
            {/* garis gelap (garis tepi asli) */}
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3.74 -7.34 -1.43 3.75 0" result="gelap" />
            {/* tepi antar-warna (mis. papan tulis di dinding, awan di langit) */}
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.299 0.587 0.114 0 0" result="terang" />
            <feConvolveMatrix in="terang" order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" divisor="1" result="tepi0" />
            <feComponentTransfer in="tepi0" result="tepi1"><feFuncA type="linear" slope="5" intercept="-0.35" /></feComponentTransfer>
            <feMorphology in="tepi1" operator="dilate" radius="1" result="tepi" />
            <feMerge result="semua"><feMergeNode in="gelap" /><feMergeNode in="tepi" /></feMerge>
            <feFlood floodColor="#1f1d1b" result="tinta" />
            <feComposite in="tinta" in2="semua" operator="in" result="garis" />
            <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed={Math.floor(frameAsli / 4) % 50} result="getar" />
            <feDisplacementMap in="garis" in2="getar" scale="7" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      ) : null}
      <g transform={`translate(540 960) scale(${k}) translate(${-fx} ${-fy})`}>
        {stick ? <rect x={-2400} y={-1400} width={6000} height={4200} fill="#fbfbf7" /> : null}
        <g style={{ filter: fLatar }}>{sketsa(<Latar2D jenis={data.latar} waktu={stick && data.waktu === 'malam' ? 'pagi' : data.waktu} frame={frame} />, 'latar', false)}</g>
        {pemicu ? (
          <g opacity="0.85">
            {Array.from({ length: 44 }).map((_, i) => {
              const a = (i / 44) * Math.PI * 2 + ((benih * 7 + i * 13) % 10) * 0.004, r1 = 330 + ((i * 97 + benih * 31) % 140), r2 = 2600, w = 0.012 + ((i * 53) % 7) * 0.003;
              const cx = pemicu.X, cy = pemicu.Y - pemicu.tinggi * 0.55;
              return <path key={'ga' + i} d={`M ${cx + Math.cos(a - w) * r2} ${cy + Math.sin(a - w) * r2} L ${cx + Math.cos(a) * r1} ${cy + Math.sin(a) * r1} L ${cx + Math.cos(a + w) * r2} ${cy + Math.sin(a + w) * r2} Z`} fill="#141018" />;
            })}
          </g>
        ) : null}
        {stick && data.waktu === 'malam' ? [[-300, 140], [260, 60], [700, 200], [1300, 90], [1800, 180]].map(([x, yy], i) => (
          <path key={'bt' + i} d={`M ${x} ${yy - 22} L ${x + 7} ${yy - 6} L ${x + 24} ${yy} L ${x + 7} ${yy + 6} L ${x} ${yy + 22} L ${x - 7} ${yy + 6} L ${x - 24} ${yy} L ${x - 7} ${yy - 6} Z`} fill="none" stroke="#1f1d1b" strokeWidth="5" strokeLinejoin="round" />
        )) : null}
        <g style={{ filter: fBenda }}>{sketsa(belakang.map(({ p: pr, i }) => <Properti2D key={'b' + i} data={pr} frame={frame} durasi={durasi} />), 'pb', true)}</g>
        {(() => { const isiTokoh = tokoh.slice().sort((a, b) => urutZ(a.pos) - urutZ(b.pos)).map((o, i) => {
          if (stick) {
            const kotakH = o.tinggi * 760 / 700, kotakW = kotakH * 400 / 760;
            return (
              <svg key={i} x={o.X - kotakW / 2} y={o.Y - kotakH * 745 / 760} width={kotakW} height={kotakH} style={{ overflow: 'visible' }}>
                <Stickman2D nama={o.nama} cfg={o.cfg} data={o.t} frame={frame} fps={fps} bergerak={o.pos.bergerak} />
              </svg>
            );
          }
          if (ada2D(o.nama)) {
            const d = DATA2D[o.nama];
            const kotakH = o.tinggi * d.h / (d.bawah - d.atas), kotakW = kotakH * d.w / d.h;
            return (
              <svg key={i} x={o.X - kotakW / 2} y={o.Y - kotakH * d.bawah / d.h} width={kotakW} height={kotakH} style={{ overflow: 'visible' }}>
                <g transform={dua.lentur ? (() => { const q = 1 + dua.lentur * Math.sin(frame / fps * 7 + i * 1.3); return `translate(${d.w / 2} ${d.bawah}) scale(${1 / Math.sqrt(q)} ${q}) translate(${-d.w / 2} ${-d.bawah})`; })() : undefined}>
                  <Tokoh2D nama={o.nama} data={o.t} frame={frame} fps={fps} durasi={durasi} bergerak={o.pos.bergerak} opsi={{ ...dua, kostum: pilihKostum(o.t, data, o.cfg) }} />
                </g>
              </svg>
            );
          }
          const kotakH = o.tinggi * 760 / 700, kotakW = kotakH * 400 / 760;
          return (
            <svg key={i} x={o.X - kotakW / 2} y={o.Y - kotakH * 745 / 760} width={kotakW} height={kotakH} style={{ overflow: 'visible' }}>
              <Figuran2D cfg={o.cfg} aksi={o.pos.bergerak ? 'jalan' : o.t.aksi} frame={frame} fps={fps} bicara={o.t.aksi === 'bicara'} />
            </svg>
          );
        });
          return (
            <g>
              <g style={{ filter: fTokoh }}>{isiTokoh}</g>
              {dua.raster ? (
                <>
                  <mask id="g2-masker" maskUnits="userSpaceOnUse" x="-2400" y="-1400" width="6000" height="4200"><g filter="url(#g2-sabit)">{isiTokoh}</g></mask>
                  <rect x="-2400" y="-1400" width="6000" height="4200" fill="url(#g2-titik)" mask="url(#g2-masker)" opacity="0.5" />
                </>
              ) : null}
            </g>
          ); })()}
        <g style={{ filter: fBenda }}>{sketsa(depan.map(({ p: pr, i }) => <Properti2D key={'d' + i} data={pr} frame={frame} durasi={durasi} />), 'pd', true)}</g>
      </g>
      {dua.panel ? (
        <g>
          {/* bingkai panel komik: talang krem + garis panel tebal, sedikit miring */}
          <path d="M -10 -10 L 1090 -10 L 1090 1930 L -10 1930 Z M 46 70 L 1040 40 L 1030 1872 L 40 1856 Z" fill="#fff8ea" fillRule="evenodd" />
          <path d="M 46 70 L 1040 40 L 1030 1872 L 40 1856 Z" fill="none" stroke="#111" strokeWidth="14" strokeLinejoin="round" />
        </g>
      ) : null}
    </svg>
  );
};
