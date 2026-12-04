import React from 'react';
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Adegan } from './Adegan.jsx';
import { Adegan2D } from './Adegan2D.jsx';
import { ambilGaya, mesinAdegan, Overlay, PapanKasus } from './Gaya.jsx';
import { Subtitle, ambilSub, Wadah, useFontSiap } from './Subtitle.jsx';
import { VoKonteks } from './tokoh/Tokoh.jsx';

// Teks besar di bagian atas (opsional per adegan). Subtitle mengikuti gaya gambar (Subtitle.jsx).
const TeksBesar = ({ teks, gaya }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sb = ambilSub(gaya);
  useFontSiap(sb);
  const sp = spring({ frame, fps, config: { damping: 12, stiffness: 160 } });
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 230 }}>
      <div style={{ transform: `scale(${0.6 + 0.4 * sp}) rotate(${sb.wadah === 'balon' || sb.wadah === 'label' ? -2 : 0}deg)`, opacity: sp }}>
        <Wadah s={sb}>
          <div style={{
            maxWidth: 900, textAlign: 'center', fontFamily: `"${sb.font}", Arial, sans-serif`, fontWeight: sb.berat,
            fontStyle: sb.gaya || 'normal', fontSize: Math.round(sb.ukuran * 1.15), lineHeight: 1.08,
            letterSpacing: sb.jarakHuruf || 0, textTransform: 'uppercase', color: sb.warna,
            WebkitTextStroke: sb.garis ? `${Math.round(sb.garis * 1.1)}px ${sb.garisWarna}` : undefined, paintOrder: 'stroke fill',
            textShadow: sb.bayang,
          }}>
            {teks}
          </div>
        </Wadah>
      </div>
    </AbsoluteFill>
  );
};

// Not musik melayang (efek "musik")
const Musik = () => {
  const frame = useCurrentFrame();
  const notes = [0, 1, 2, 3, 4, 5];
  return (
    <AbsoluteFill>
      {notes.map((i) => {
        const t = (frame + i * 17) % 90;
        const y = interpolate(t, [0, 90], [1250, 700]);
        const x = 160 + ((i * 173) % 760) + Math.sin((frame + i * 10) / 9) * 30;
        const o = interpolate(t, [0, 15, 70, 90], [0, 1, 1, 0]);
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: y, opacity: o, fontSize: 90, color: '#ffd54a',
            fontFamily: 'Arial, sans-serif', WebkitTextStroke: '6px #222', paintOrder: 'stroke fill' }}>
            {i % 2 ? '♪' : '♫'}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const Transisi = () => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, 6], [1, 0], { extrapolateRight: 'clamp' });
  return <AbsoluteFill style={{ backgroundColor: '#000', opacity: o }} />;
};

// Pergantian gaya gambar antar-adegan: sapuan miring dua lapis supaya perpindahan terasa disengaja, bukan glitch
const GantiGaya = ({ warna = '#141414' }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: (x) => x * x * (3 - 2 * x) });
  const geser = -320 + t * 2100;            // panel menutup layar lalu menyapu keluar ke kanan
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: -300, bottom: -300, width: 1700, left: geser, background: warna, transform: 'skewX(-12deg)' }} />
      <div style={{ position: 'absolute', top: -300, bottom: -300, width: 46, left: geser - 70, background: '#ffd23f', transform: 'skewX(-12deg)' }} />
    </AbsoluteFill>
  );
};

/** Gaya per adegan: adegan boleh punya "gaya" sendiri (campuran), selain itu pakai gaya utama video. */
export const gayaAdegan = (a, utama) => (a && a.gaya && a.gaya !== 'auto' ? a.gaya : utama);

export const Video = (props) => {
  const adegan = props.adegan || [];
  // kata bertimer dari subtitle (dipakai lip sync tokoh yang sedang 'bicara')
  const voKata = (props.subtitle || []).flatMap((p) => p.kata || []);
  let mulai = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      {adegan.map((a, i) => {
        const durasi = Math.max(1, Math.round(a.durasi_frame || 90));
        const from = mulai;
        mulai += durasi;
        const efek = a.efek || [];
        const kode = gayaAdegan(a, props.gaya);
        // Tokoh harus konsisten satu video: kalau gaya utama Hibrida (tokoh 2D), adegan 3D bergaya lain
        // (relief, cetak biru, dll.) hanya mengganti tampilan latar — tokohnya tetap versi 2D yang sama.
        const gayaAsli = ambilGaya(kode);
        // (filter warna layar juga dilepas, supaya warna tokoh tidak ikut berubah, mis. Pijar jadi cokelat di relief)
        const gaya = props.gaya === 'hibrida'
          ? { ...gayaAsli, hibrida: true, filter: kode === 'hibrida' ? gayaAsli.filter : 'none' }
          : { ...gayaAsli, hibrida: false };
        const sebelum = i > 0 ? gayaAdegan(adegan[i - 1], props.gaya) : kode;
        return (
          <Sequence key={i} from={from} durationInFrames={durasi}>
            <VoKonteks.Provider value={{ kata: voKata, mulai: from }}>
            {gaya.bingkai === 'foto' ? (
              <PapanKasus nomor={i + 1}>
                <AbsoluteFill style={{ filter: gaya.filter || 'none' }}>
                  {mesinAdegan(a, props, kode) === '2d' ? <Adegan2D data={a} karakter={props.karakter || {}} durasi={durasi} gaya={gaya} /> : <Adegan data={a} karakter={props.karakter || {}} durasi={durasi} gaya={gaya} />}
                </AbsoluteFill>
              </PapanKasus>
            ) : (
              <AbsoluteFill style={{ filter: gaya.filter || 'none' }}>
                {mesinAdegan(a, props, kode) === '2d' ? <Adegan2D data={a} karakter={props.karakter || {}} durasi={durasi} gaya={gaya} /> : <Adegan data={a} karakter={props.karakter || {}} durasi={durasi} gaya={gaya} />}
              </AbsoluteFill>
            )}
            {/^#[0-9a-f]{6}$/i.test(String(a.nuansa || '')) ? (
              // nuansa warna dari Riset Visual: grading halus, tidak menutupi tokoh
              <AbsoluteFill style={{ backgroundColor: a.nuansa, mixBlendMode: 'soft-light', opacity: 0.32 }} />
            ) : null}
            <Overlay jenis={gaya.overlay} nomor={i + 1} />
            {efek.includes('musik') ? <Musik /> : null}
            {a.teks_besar ? <TeksBesar teks={a.teks_besar} gaya={kode} /> : null}
            {i > 0 ? (sebelum !== kode ? <GantiGaya warna={gaya.warnaTransisi || '#141414'} /> : <Transisi />) : null}
            </VoKonteks.Provider>
          </Sequence>
        );
      })}
      {props.subtitle && props.subtitle.length ? <Subtitle potongan={props.subtitle} gaya={props.gaya} model={props.sub_model} hook={props.sub_hook} hookDetik={props.hook_detik || 3} kataSorot={props.kata_sorot || []} /> : null}
    </AbsoluteFill>
  );
};
