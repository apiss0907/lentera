import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { Adegan } from './Adegan.jsx';
import { Adegan2D } from './Adegan2D.jsx';
import { ambilGaya, mesinAdegan, Overlay } from './Gaya.jsx';
import { useFontSiap } from './Subtitle.jsx';

/**
 * Sampul/thumbnail 9:16 SERAGAM untuk semua video channel: bingkai, font, warna, posisi teks, label kategori, dan
 * tanda Pijar selalu sama, supaya grid profil YouTube/TikTok terlihat rapi. Yang berubah hanya gambar adegan di
 * dalam jendela (gaya gambar video itu) dan teksnya. Semua elemen penting ada di area aman crop 3:4 grid profil
 * (y 240–1680). props: storyboard lengkap + { sampul: {teks, kategori, adegan, tokoh, ekspresi} }
 */
export const MEREK = {
  latar: '#1F2A48',        // biru dongker (rambut Raka)
  bingkai: '#FFF4E0',      // krem
  oranye: '#FF7A2F',       // hoodie Raka / Pijar
  kuning: '#FFD23F',       // sorotan kata terakhir
  font: 'Baloo 2',
  nama: 'RAJAR',
  tagline: 'Raka Nanya, Pijar Jawab',
};
const KATEGORI = ['SAINS', 'SEJARAH', 'ALAM', 'TUBUH', 'TEKNO', 'HEWAN', 'MISTERI', 'BUDAYA', 'ANGKASA', 'FAKTA'];
export const Sampul = (props) => {
  const s = props.sampul || {};
  const adegan = props.adegan || [];
  const a0 = adegan[Math.max(0, Math.min(adegan.length - 1, Number(s.adegan) || 0))] || { latar: 'taman', karakter: [] };
  // sampul ikut gaya adegan yang dipilih (bisa berbeda dari gaya utama kalau videonya campuran)
  // props.cuplikan = kode gaya lain → render adegan yang sama tanpa bingkai, untuk perbandingan gaya
  const kode = props.cuplikan || (a0.gaya && a0.gaya !== 'auto' ? a0.gaya : props.gaya);
  const gaya = ambilGaya(kode);
  useFontSiap({ font: MEREK.font, berat: 800, ukuran: 140 });
  useCurrentFrame();
  const tokohAda = (a0.karakter || []).map((t) => t.id);
  const target = tokohAda.includes(s.tokoh) ? s.tokoh : tokohAda[0];
  const data = {
    ...a0,
    // semua tokoh diam di tempat, tokoh sampul pasang ekspresi kuat
    karakter: (a0.karakter || []).map((t) => ({
      ...t, ke_x: undefined,
      aksi: t.id === target ? (s.ekspresi === 'kaget' ? 'kaget' : s.ekspresi === 'senang' ? 'tertawa' : s.aksi || 'menunjuk') : (t.aksi === 'jalan' || t.aksi === 'lari' ? 'diam' : t.aksi),
      ekspresi: t.id === target ? s.ekspresi || 'kaget' : t.ekspresi,
      hadap: t.id === target ? 'depan' : t.hadap,
    })),
    properti: (a0.properti || []).map((p) => ({ ...p, ke_x: undefined, x: p.ke_x != null ? (p.x + p.ke_x) / 2 : p.x })),
    gerak_kamera: 'diam',
    sorot: target ? { target, gerak: 'dorong', dari: 0, sampai: 0.02, zoom: 'sedang', redup: false } : undefined,
  };
  const teks = String(s.teks || '').toUpperCase().trim();
  const kata = teks.split(/\s+/).filter(Boolean);
  const kat = String(s.kategori || '').toUpperCase().trim();
  const kategori = KATEGORI.includes(kat) ? kat : 'FAKTA';
  const ukuran = teks.length > 18 ? 118 : teks.length > 11 ? 138 : 158;
  const tepi = 34, garis = 10, radius = 56;
  if (props.cuplikan) {
    return (
      <AbsoluteFill style={{ backgroundColor: '#000' }}>
        <AbsoluteFill style={{ filter: gaya.filter || 'none' }}>
          {mesinAdegan(a0, props, kode) === '2d' ? <Adegan2D data={data} karakter={props.karakter || {}} durasi={30} gaya={gaya} /> : <Adegan data={data} karakter={props.karakter || {}} durasi={30} gaya={gaya} />}
        </AbsoluteFill>
        <Overlay jenis={gaya.overlay} nomor={1} />
        <div style={{ position: 'absolute', left: 48, top: 48, padding: '12px 34px 6px', borderRadius: 999,
          background: props.cuplikan === props.gaya ? MEREK.kuning : MEREK.bingkai, color: MEREK.latar, border: `6px solid ${MEREK.latar}`,
          fontFamily: `"${MEREK.font}", sans-serif`, fontWeight: 800, fontSize: 64 }}>
          {(gaya.nama || props.cuplikan) + (props.cuplikan === props.gaya ? ' ★' : '')}
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ backgroundColor: MEREK.latar }}>
      {/* gambar adegan */}
      <AbsoluteFill style={{ filter: gaya.filter || 'none' }}>
        {mesinAdegan(a0, props, kode) === '2d' ? <Adegan2D data={data} karakter={props.karakter || {}} durasi={30} gaya={gaya} /> : <Adegan data={data} karakter={props.karakter || {}} durasi={30} gaya={gaya} />}
      </AbsoluteFill>
      {/* tekstur khas gaya (titik komik, scanline, kertas, dll.) dibuat tipis supaya grid profil tetap bersih */}
      <AbsoluteFill style={{ opacity: 0.3 }}><Overlay jenis={gaya.overlay} nomor={1} /></AbsoluteFill>
      {/* gradasi bawah tetap sama di semua sampul supaya teks selalu terbaca */}
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(31,42,72,0) 60%, rgba(31,42,72,0.85) 80%, ${MEREK.latar} 100%)` }} />
      {/* bingkai: jendela membulat di atas latar dongker */}
      <div style={{ position: 'absolute', left: tepi, top: tepi, right: tepi, bottom: tepi, borderRadius: radius,
        border: `${garis}px solid ${MEREK.bingkai}`, boxShadow: `0 0 0 ${tepi + 40}px ${MEREK.latar}` }} />
      {/* label kategori */}
      <div style={{ position: 'absolute', left: 92, top: 270, padding: '10px 34px 6px', borderRadius: 999, background: MEREK.oranye,
        border: `6px solid ${MEREK.bingkai}`, color: '#fff', fontFamily: `"${MEREK.font}", sans-serif`, fontWeight: 800, fontSize: 54,
        letterSpacing: 3, transform: 'rotate(-4deg)', boxShadow: '0 8px 0 rgba(0,0,0,0.25)' }}>{kategori}</div>
      {/* judul sampul */}
      {kata.length ? (
        <div style={{ position: 'absolute', left: 70, right: 70, top: 1250, height: 340, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center', fontFamily: `"${MEREK.font}", sans-serif`, fontWeight: 800, fontSize: ukuran, lineHeight: 0.98,
            color: MEREK.bingkai, WebkitTextStroke: `16px ${MEREK.latar}`, paintOrder: 'stroke fill', transform: 'rotate(-3deg)',
            textShadow: `0 12px 0 ${MEREK.latar}` }}>
            {kata.map((w, i) => (
              <span key={i} style={{ color: i === kata.length - 1 ? MEREK.kuning : undefined }}>{w}{i < kata.length - 1 ? ' ' : ''}</span>
            ))}
          </div>
        </div>
      ) : null}
      {/* tanda channel */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1606, display: 'flex', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '8px 30px 8px 12px', borderRadius: 999,
          background: MEREK.bingkai, color: MEREK.latar, fontFamily: `"${MEREK.font}", sans-serif`, fontWeight: 800, fontSize: 40, letterSpacing: 2 }}>
          <Img src={staticFile('brand/pijar.png')} style={{ height: 58 }} />
          {MEREK.nama}
        </div>
      </div>
    </AbsoluteFill>
  );
};
