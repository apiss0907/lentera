import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import '@fontsource/baloo-2/latin-800.css';
import { useFontSiap } from './Subtitle.jsx';
import { MEREK } from './Sampul.jsx';

/* Paket branding channel Raka & Pijar: foto profil, banner YouTube, intro singkat, outro.
   Warna & font sama dengan template sampul (MEREK) supaya seluruh channel terlihat satu keluarga. */

const F = `"${MEREK.font}", sans-serif`;
const TAGLINE = MEREK.tagline;

// Suara branding: semua SFX & jingle disintesis sendiri (public/brand/audio), bebas hak cipta
const Suara = ({ file, dari = 0, vol = 1 }) => (
  <Sequence from={dari} layout="none"><Audio src={staticFile(`brand/audio/${file}`)} volume={vol} /></Sequence>
);

// Taburan simbol "fakta" (tanda tanya, seru, bintang, titik) di latar dongker
const Taburan = ({ w, h, n = 40, seed = 7, gerak = 0 }) => {
  let s = seed;
  const acak = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const simbol = ['?', '!', '★', '●', '?', '✦'];
  return (
    <AbsoluteFill>
      {Array.from({ length: n }).map((_, i) => {
        const x = acak() * w, y = acak() * h, uk = 26 + acak() * 50, r = acak() * 50 - 25;
        const warna = [MEREK.oranye, MEREK.kuning, MEREK.bingkai][i % 3];
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: y + Math.sin((gerak + i * 13) / 18) * 8, fontFamily: F, fontWeight: 800,
            fontSize: uk, color: warna, opacity: 0.16, transform: `rotate(${r}deg)` }}>{simbol[i % simbol.length]}</div>
        );
      })}
    </AbsoluteFill>
  );
};

const Wordmark = ({ ukuran = 200, skala = 1 }) => (
  <div style={{ fontFamily: F, fontWeight: 800, fontSize: ukuran, lineHeight: 0.9, color: MEREK.bingkai, whiteSpace: 'nowrap',
    WebkitTextStroke: `${Math.round(ukuran * 0.07)}px ${MEREK.latar}`, paintOrder: 'stroke fill', transform: `scale(${skala}) rotate(-3deg)`,
    textShadow: `0 ${Math.round(ukuran * 0.06)}px 0 rgba(0,0,0,0.3)` }}>
    <span style={{ color: MEREK.oranye }}>RA</span><span style={{ color: MEREK.kuning }}>JAR</span>
  </div>
);

const Pil = ({ teks, ukuran = 56 }) => (
  <div style={{ display: 'inline-block', fontFamily: F, fontWeight: 800, fontSize: ukuran, color: MEREK.latar, background: MEREK.kuning,
    padding: `${ukuran * 0.16}px ${ukuran * 0.6}px ${ukuran * 0.08}px`, borderRadius: 999, border: `${Math.round(ukuran * 0.1)}px solid ${MEREK.bingkai}` }}>{teks}</div>
);

/* ---------- foto profil 1024×1024 (aman dipotong lingkaran) ---------- */
export const Profil = () => {
  useFontSiap({ font: MEREK.font, berat: 800, ukuran: 60 });
  return (
    <AbsoluteFill style={{ backgroundColor: MEREK.latar }}>
      <Taburan w={1024} h={1024} n={22} seed={3} />
      <div style={{ position: 'absolute', left: 92, top: 92, width: 840, height: 840, borderRadius: '50%', background: MEREK.oranye,
        border: `22px solid ${MEREK.bingkai}` }} />
      {/* Raka: kepala & bahu memenuhi lingkaran */}
      <div style={{ position: 'absolute', left: 112, top: 112, width: 800, height: 800, borderRadius: '50%', overflow: 'hidden' }}>
        <Img src={staticFile('brand/raka.png')} style={{ position: 'absolute', width: 980, left: -80, top: 40 }} />
      </div>
      <Img src={staticFile('brand/pijar.png')} style={{ position: 'absolute', width: 270, right: 120, top: 110, transform: 'rotate(12deg)' }} />
    </AbsoluteFill>
  );
};

/* ---------- banner YouTube 2560×1440 (teks & tokoh di area aman 1546×423 tengah) ---------- */
export const Banner = () => {
  useFontSiap({ font: MEREK.font, berat: 800, ukuran: 60 });
  return (
    <AbsoluteFill style={{ backgroundColor: MEREK.latar }}>
      <Taburan w={2560} h={1440} n={90} seed={11} />
      {/* pita oranye tipis di area aman supaya komposisi tetap terasa di semua perangkat */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 540, height: 360, background: 'rgba(255,244,224,0.05)' }} />
      <Img src={staticFile('brand/raka.png')} style={{ position: 'absolute', height: 420, left: 640, top: 500 }} />
      <Img src={staticFile('brand/pijar.png')} style={{ position: 'absolute', height: 280, left: 1640, top: 560, transform: 'rotate(10deg)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 575, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34 }}>
        <Wordmark ukuran={210} />
        <Pil teks={TAGLINE} ukuran={52} />
      </div>
    </AbsoluteFill>
  );
};

/* ---------- intro singkat 9:16, 1,2 detik (logo pop, opsional) ---------- */
export const Intro = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFontSiap({ font: MEREK.font, berat: 800, ukuran: 60 });
  const pop = spring({ frame: f - 4, fps, config: { damping: 9, stiffness: 170 } });
  const pijarX = interpolate(f, [0, 14], [1300, 700], { extrapolateRight: 'clamp', easing: (x) => 1 - Math.pow(1 - x, 3) });
  const keluar = interpolate(f, [28, 36], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ backgroundColor: MEREK.latar, opacity: keluar }}>
      <Suara file="whoosh.wav" vol={0.7} />
      <Suara file="jingle_intro.wav" dari={2} vol={0.9} />
      <Suara file="pop.wav" dari={6} vol={0.8} />
      <Taburan w={1080} h={1920} n={36} seed={5} gerak={f * 3} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ transform: `scale(${0.4 + 0.6 * pop})`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30 }}><Wordmark ukuran={230} /><Pil teks={TAGLINE} ukuran={46} /></div>
      </AbsoluteFill>
      <Img src={staticFile('brand/pijar.png')} style={{ position: 'absolute', height: 300, left: pijarX, top: 470 + Math.sin(f / 3) * 12, transform: 'rotate(10deg)' }} />
    </AbsoluteFill>
  );
};

/* ---------- outro 9:16, 3,5 detik (ajakan follow) ---------- */
export const Outro = ({ vo = false }) => {
  const f = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  // jingle mengecil saat suara tokoh bicara, lalu memudar di akhir
  const volJingle = (fr) => (vo ? 0.32 : 0.85) * interpolate(fr, [durationInFrames - 20, durationInFrames], [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  useFontSiap({ font: MEREK.font, berat: 800, ukuran: 60 });
  const masuk = (d) => spring({ frame: f - d, fps, config: { damping: 11, stiffness: 140 } });
  const raka = masuk(0), pijar = masuk(6), teks = masuk(12), pil = masuk(20);
  const lambai = Math.sin(f / 4) * 4;
  return (
    <AbsoluteFill style={{ backgroundColor: MEREK.latar }}>
      <Audio src={staticFile('brand/audio/jingle_outro.wav')} volume={volJingle} />
      <Suara file="whoosh.wav" dari={5} vol={0.55} />
      <Suara file="pop.wav" dari={12} vol={0.7} />
      <Suara file="sparkle.wav" dari={20} vol={0.5} />
      {vo ? <Suara file="outro_vo.mp3" dari={10} vol={1} /> : null}
      <Taburan w={1080} h={1920} n={40} seed={9} gerak={f * 2} />
      <div style={{ position: 'absolute', left: 90, right: 90, top: 300, display: 'flex', justifyContent: 'center', transform: `scale(${teks})` }}>
        <div style={{ textAlign: 'center', fontFamily: F, fontWeight: 800, fontSize: 108, lineHeight: 1.0, color: MEREK.bingkai,
          WebkitTextStroke: `12px ${MEREK.latar}`, paintOrder: 'stroke fill', transform: 'rotate(-3deg)' }}>
          FOLLOW BIAR NGGAK KETINGGALAN <span style={{ color: MEREK.kuning }}>FAKTA BERIKUTNYA!</span>
        </div>
      </div>
      <Img src={staticFile('brand/raka.png')} style={{ position: 'absolute', height: 740, left: 90, top: 1960 - 1200 * raka, transform: `rotate(${lambai}deg)`, transformOrigin: '50% 100%' }} />
      <Img src={staticFile('brand/pijar.png')} style={{ position: 'absolute', height: 380, left: 1160 - 480 * pijar, top: 830 + Math.sin(f / 5) * 16, transform: 'rotate(10deg)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 110, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22,
        transform: `translateY(${(1 - pil) * 300}px)` }}>
        <Wordmark ukuran={150} />
        <Pil teks={TAGLINE} ukuran={40} />
      </div>
    </AbsoluteFill>
  );
};


/* ---------- kartu judul episode / judul film (untuk video gabungan seri) ----------
   props: seri (judul seri), judul (judul episode), label ("Episode 2 dari 4" / "Kisah 3"), jenis ("nyata"|"fiksi"), film (true = kartu pembuka) */
export const KartuEpisode = ({ seri = 'Judul Seri', judul = 'Judul episode', label = 'Episode 1', jenis = 'nyata', film = false }) => {
  const f = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  useFontSiap({ font: MEREK.font, berat: 800, ukuran: 60 });
  const datar = width > height;
  const s = datar ? height / 1080 * 0.95 : width / 1080;           // skala relatif
  const masuk = (d) => spring({ frame: f - d, fps, config: { damping: 11, stiffness: 150 } });
  const keluar = interpolate(f, [durationInFrames - 8, durationInFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const a = masuk(0), b = masuk(5), c = masuk(10);
  return (
    <AbsoluteFill style={{ backgroundColor: MEREK.latar, opacity: keluar }}>
      <Suara file="whoosh.wav" vol={0.6} />
      <Suara file={film ? 'jingle_intro.wav' : 'pop.wav'} dari={4} vol={0.8} />
      <Taburan w={width} h={height} n={datar ? 30 : 36} seed={film ? 9 : 3} gerak={f * 3} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', padding: 80 * s }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34 * s, textAlign: 'center', maxWidth: datar ? width * 0.8 : width * 0.88 }}>
          <div style={{ transform: `scale(${a})` }}><Pil teks={film ? (jenis === 'fiksi' ? 'Cerita RAJAR' : 'Kisah nyata RAJAR') : label} ukuran={48 * s} /></div>
          <div style={{ fontFamily: F, fontWeight: 800, fontSize: (film ? 120 : 96) * s, lineHeight: 1.0, color: MEREK.bingkai,
            WebkitTextStroke: `${Math.round(9 * s)}px ${MEREK.latar}`, paintOrder: 'stroke fill', transform: `scale(${b}) rotate(-2deg)`,
            textShadow: `0 ${8 * s}px 0 rgba(0,0,0,0.35)` }}>{film ? seri : judul}</div>
          {!film ? <div style={{ fontFamily: F, fontWeight: 800, fontSize: 44 * s, color: MEREK.kuning, opacity: c }}>{seri}</div> : null}
          {film && jenis === 'fiksi' ? <div style={{ fontFamily: F, fontWeight: 800, fontSize: 34 * s, color: MEREK.bingkai, opacity: 0.75 * c }}>cerita fiksi</div> : null}
        </div>
      </AbsoluteFill>
      <Img src={staticFile('brand/pijar.png')} style={{ position: 'absolute', height: 260 * s, right: 60 * s, bottom: 80 * s + Math.sin(f / 3) * 10 * s,
        transform: `rotate(10deg) scale(${c})` }} />
    </AbsoluteFill>
  );
};

/* Semua kartu satu seri berurutan (kartu film + kartu tiap episode), 75 frame per kartu. Worker memotongnya per 2,5 detik. */
export const KARTU_FRAME = 75;
export const KartuSeri = ({ seri = 'Judul Seri', jenis = 'nyata', episode = [] }) => (
  <AbsoluteFill>
    <Sequence durationInFrames={KARTU_FRAME}><KartuEpisode seri={seri} jenis={jenis} film /></Sequence>
    {episode.map((e, i) => (
      <Sequence key={i} from={(i + 1) * KARTU_FRAME} durationInFrames={KARTU_FRAME}>
        <KartuEpisode seri={seri} jenis={jenis} judul={e.judul} label={e.label} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
