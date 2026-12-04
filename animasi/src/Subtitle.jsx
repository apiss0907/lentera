import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

// Font dibundel (tidak perlu dipasang di Windows)
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/space-mono/latin-700.css';
import '@fontsource/special-elite/latin-400.css';
import '@fontsource/playfair-display/latin-700-italic.css';
import '@fontsource/patrick-hand/latin-400.css';
import '@fontsource/fredoka/latin-700.css';
import '@fontsource/chewy/latin-400.css';
import '@fontsource/varela-round/latin-400.css';
import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/bangers/latin-400.css';
import '@fontsource/audiowide/latin-400.css';
import '@fontsource/caveat/latin-700.css';
import '@fontsource/montserrat/latin-800.css';

/*
 * Gaya subtitle per gaya gambar.
 *  font/berat/ukuran/huruf : tipografi (huruf: 'besar' = kapital semua)
 *  warna, garis, garisWarna, bayang : isi, border, bayangan huruf
 *  wadah   : none | pita (latar memanjang) | dialog (kotak game) | label (pita mesin ketik) | balon (kotak komik)
 *  masuk   : pop | naik | ketik | tegas | langkah | goyang | geser | pudar
 *  sorot   : warna | kotak | stabilo | garis | balik   (kata yang sedang diucapkan)
 */
export const SUB = {
  standar: { font: 'Montserrat', berat: 800, ukuran: 74, huruf: 'besar', warna: '#ffffff', garis: 9, garisWarna: '#000000',
    masuk: 'pop', sorot: 'warna', sorotWarna: '#ffe14d' },
  kartun: { font: 'Baloo 2', berat: 800, ukuran: 80, warna: '#fffaf0', garis: 11, garisWarna: '#3b1f0e', bayang: '0 8px 0 #3b1f0e',
    masuk: 'pop', sorot: 'warna', sorotWarna: '#ffd23f' },
  relief: { font: 'Nunito', berat: 800, ukuran: 64, warna: '#22343a', garis: 0, wadah: 'pita', wadahWarna: 'rgba(240,246,242,0.92)',
    wadahGaris: '#8fb8ae', masuk: 'naik', sorot: 'garis', sorotWarna: '#2a9d8f' },
  sinema: { font: 'Inter', berat: 600, ukuran: 54, warna: '#f5efe6', garis: 0, bayang: '0 3px 14px rgba(0,0,0,0.9)', jarakHuruf: 1,
    masuk: 'pudar', sorot: 'warna', sorotWarna: '#ffb36b' },
  cetak_biru: { font: 'Space Mono', berat: 700, ukuran: 54, huruf: 'besar', warna: '#e6f3ff', garis: 0, wadah: 'pita',
    wadahWarna: 'rgba(11,61,122,0.85)', wadahGaris: '#e6f3ff', garisPutus: true, masuk: 'ketik', sorot: 'balik',
    sorotWarna: '#e6f3ff', sorotTeks: '#0b3d7a' },
  berkas_kasus: { font: 'Special Elite', berat: 400, ukuran: 60, warna: '#1d1a17', garis: 0, wadah: 'label', wadahWarna: '#f3ead2',
    masuk: 'tegas', sorot: 'stabilo', sorotWarna: 'rgba(214,40,40,0.55)' },
  atlas: { font: 'Playfair Display', berat: 700, gaya: 'italic', ukuran: 66, warna: '#3e2a14', garis: 0, wadah: 'pita',
    wadahWarna: 'rgba(239,224,190,0.94)', wadahGaris: '#7a5a36', masuk: 'pudar', sorot: 'garis', sorotWarna: '#a4161a' },
  stickman: { font: 'Patrick Hand', berat: 400, ukuran: 78, warna: '#1a1a1a', garis: 0, masuk: 'goyang', sorot: 'stabilo',
    sorotWarna: 'rgba(255,226,64,0.85)' },
  hibrida: { font: 'Fredoka', berat: 700, ukuran: 84, warna: '#ffffff', garis: 13, garisWarna: '#151018', bayang: '0 6px 0 rgba(21,16,24,0.55)', masuk: 'pop',
    sorot: 'warna', sorotWarna: '#ffd23f' },
  animasi_2d: { font: 'Fredoka', berat: 700, ukuran: 78, warna: '#ffffff', garis: 12, garisWarna: '#111111', masuk: 'pop',
    sorot: 'warna', sorotWarna: '#4dd2ff' },
  claymation: { font: 'Chewy', berat: 400, ukuran: 84, warna: '#fff4e2', garis: 10, garisWarna: '#6b3b1b', bayang: '0 7px 0 #4a2610',
    masuk: 'langkah', sorot: 'warna', sorotWarna: '#ff9f43' },
  anime: { font: 'Varela Round', berat: 400, ukuran: 66, warna: '#ffffff', garis: 10, garisWarna: '#ff4f8b', bayang: '0 0 18px rgba(255,79,139,0.6)',
    masuk: 'geser', sorot: 'warna', sorotWarna: '#fff35c' },
  pixel_art: { font: 'Press Start 2P', berat: 400, ukuran: 40, huruf: 'besar', warna: '#ffffff', garis: 0, wadah: 'dialog',
    wadahWarna: '#0b0b18', wadahGaris: '#ffffff', masuk: 'ketik', sorot: 'warna', sorotWarna: '#ffd400', tinggiBaris: 1.7, jarakKata: 0.45 },
  komik: { font: 'Bangers', berat: 400, ukuran: 86, huruf: 'besar', warna: '#111111', garis: 0, wadah: 'balon', wadahWarna: '#fff176',
    jarakHuruf: 2, masuk: 'tegas', sorot: 'warna', sorotWarna: '#e53935' },
  low_poly: { font: 'Audiowide', berat: 400, ukuran: 58, huruf: 'besar', warna: '#ffe8f6', garis: 0,
    bayang: '0 0 10px #ff3fa4, 0 0 26px #ff3fa4', masuk: 'geser', sorot: 'warna', sorotWarna: '#3ff0ff', sorotBayang: '0 0 10px #3ff0ff, 0 0 26px #3ff0ff' },
  storybook: { font: 'Caveat', berat: 700, ukuran: 84, warna: '#4a2f1a', garis: 0, bayang: '0 2px 0 rgba(255,250,235,0.9)',
    wadah: 'pita', wadahWarna: 'rgba(253,246,228,0.85)', masuk: 'pudar', sorot: 'garis', sorotWarna: '#c9952b' },
};

/*
 * MODEL SUBTITLE (opsional, lepas dari gaya gambar): storyboard boleh isi "sub_model".
 *  posisi : bawah | tengah | tengah_bawah     ·  perKata: 1 kata per tampilan  ·  gabung: maks kata per tampilan
 */
export const SUB_MODEL = {
  ikut_gaya: null,   // bawaan: ikut gaya gambar
  satu_kata: { font: 'Montserrat', berat: 800, ukuran: 118, huruf: 'besar', warna: '#ffffff', garis: 16, garisWarna: '#0d0a0f',
    bayang: '0 8px 0 rgba(13,10,15,0.6)', masuk: 'pop', sorot: 'warna', sorotWarna: '#ffffff', posisi: 'tengah', perKata: true },
  karaoke: { font: 'Montserrat', berat: 800, ukuran: 70, huruf: 'besar', warna: '#ffffff', garis: 10, garisWarna: '#0d0a0f',
    masuk: 'naik', sorot: 'kotak', sorotWarna: '#ffd23f', sorotTeks: '#141018', posisi: 'bawah', gabung: 4 },
  kata_kunci: { font: 'Baloo 2', berat: 800, ukuran: 86, warna: '#ffffff', garis: 13, garisWarna: '#1a1020', masuk: 'pop',
    sorot: 'besar', sorotWarna: '#ff5a36', posisi: 'tengah_bawah', gabung: 3 },
  kotak_krem: { font: 'Fredoka', berat: 700, ukuran: 68, warna: '#2B1E16', garis: 0, wadah: 'stiker', wadahWarna: '#FAF3E3',
    wadahGaris: '#2B1E16', masuk: 'pop', sorot: 'stabilo', sorotWarna: 'rgba(255,194,61,0.9)', posisi: 'bawah', gabung: 4 },
  bioskop: { font: 'Inter', berat: 600, ukuran: 52, warna: '#f5efe6', garis: 0, bayang: '0 3px 14px rgba(0,0,0,0.95)', jarakHuruf: 1,
    masuk: 'pudar', sorot: 'warna', sorotWarna: '#ffd9a0', posisi: 'bawah', gabung: 7 },
  balon_komik: { ...SUB.komik, posisi: 'tengah_bawah', gabung: 3 },
};
const POSISI = { bawah: 1390, tengah_bawah: 1150, tengah: 840 };

export const ambilSub = (kode, model) => (model && SUB_MODEL[model]) || SUB[kode] || SUB.standar;

// susun ulang potongan sesuai model (1 kata, atau maksimal n kata per tampilan)
const susunPotongan = (potongan, s) => {
  if (!s.perKata && !s.gabung) {
    // tanpa aturan khusus: pecah per 4 kata bila potongan berasal dari gabungan
    const hasil = [];
    potongan.forEach((p) => { for (let i = 0; i < p.kata.length; i += 4) { const k = p.kata.slice(i, i + 4); hasil.push({ s: k[0][0], e: k[k.length - 1][1], kata: k }); } });
    return hasil;
  }
  const kata = potongan.flatMap((p) => p.kata);
  const n = s.perKata ? 1 : s.gabung;
  const hasil = [];
  for (let i = 0; i < kata.length; i += n) {
    const k = kata.slice(i, i + n);
    hasil.push({ s: k[0][0], e: k[k.length - 1][1], kata: k });
  }
  return hasil;
};

// Tunggu font siap sebelum frame difoto
export const useFontSiap = (s) => {
  const [h] = useState(() => delayRender('font subtitle'));
  useEffect(() => {
    const t = setTimeout(() => continueRender(h), 4000);
    document.fonts.load(`${s.gaya || 'normal'} ${s.berat} ${s.ukuran}px "${s.font}"`)
      .then(() => document.fonts.ready)
      .finally(() => { clearTimeout(t); continueRender(h); });
  }, [h, s]);
};

const Kata = ({ teks, aktif, lewat, s, frameKata, fps, penting }) => {
  const pr = aktif ? Math.min(1, frameKata / Math.max(1, fps * 0.12)) : lewat ? 1 : 0;
  const st = {
    position: 'relative', display: 'inline-block', margin: `0 ${s.jarakKata || 0.16}em`, whiteSpace: 'pre',
    color: s.warna, WebkitTextStroke: s.garis ? `${s.garis}px ${s.garisWarna}` : undefined, paintOrder: 'stroke fill',
    textShadow: s.bayang, transition: 'none',
  };
  let latar = null;
  if (aktif || (lewat && s.sorot === 'stabilo')) {
    if (s.sorot === 'warna') {
      st.color = s.sorotWarna;
      if (s.sorotBayang) st.textShadow = s.sorotBayang;
      st.transform = `scale(${1 + 0.08 * pr})`;
    } else if (s.sorot === 'balik') {
      st.color = s.sorotTeks;
      latar = <span style={{ position: 'absolute', inset: '-0.08em -0.12em', background: s.sorotWarna, zIndex: -1 }} />;
    } else if (s.sorot === 'stabilo') {
      latar = <span style={{ position: 'absolute', left: '-0.1em', top: '0.18em', bottom: '0.02em', width: `calc(${pr * 100}% + 0.2em)`,
        background: s.sorotWarna, zIndex: -1, transform: 'rotate(-1.5deg)', borderRadius: '0.12em' }} />;
    } else if (s.sorot === 'kotak') {
      if (s.sorotTeks) { st.color = s.sorotTeks; st.WebkitTextStroke = undefined; }
      latar = <span style={{ position: 'absolute', inset: '-0.05em -0.15em', background: s.sorotWarna, borderRadius: '0.2em', zIndex: -1,
        transform: `scale(${0.85 + 0.15 * pr})` }} />;
    } else if (s.sorot === 'besar') {
      st.color = s.sorotWarna;
      st.transform = `scale(${1 + 0.3 * pr}) rotate(${-3 * pr}deg)`;
      st.margin = `0 ${0.3}em`;
    }
  }
  if (aktif && s.sorot === 'garis') {
    st.color = s.sorotWarna;
    latar = <span style={{ position: 'absolute', left: 0, bottom: '-0.04em', height: '0.09em', width: `${pr * 100}%`, background: s.sorotWarna }} />;
  }
  // kata sorotan (kata_sorot di storyboard): selalu menonjol di model apa pun
  if (penting) {
    const goyang = aktif ? Math.sin(frameKata / 1.6) * 3 * Math.max(0, 1 - frameKata / (fps * 0.6)) : 0;
    st.color = s.pentingWarna || '#ff5a36';
    st.WebkitTextStroke = `${Math.max(8, s.garis || 0)}px ${s.garis ? s.garisWarna : '#1a1020'}`;
    st.transform = `scale(${aktif ? 1.18 + 0.22 * pr : 1.12}) rotate(${-2 + goyang}deg)`;
    st.margin = '0 0.28em';
    latar = (
      <>
        {latar}
        {aktif ? <span style={{ position: 'absolute', inset: '-0.35em -0.4em', zIndex: -1, borderRadius: '50%',
          background: 'radial-gradient(closest-side, rgba(255,210,63,0.55), rgba(255,210,63,0))', transform: `scale(${0.6 + 0.6 * pr})` }} /> : null}
      </>
    );
  }
  return <span style={st}>{latar}{teks}</span>;
};

export const Wadah = ({ s, children }) => {
  const dasar = { display: 'inline-block', maxWidth: 940, padding: '0.28em 0.55em', textAlign: 'center' };
  switch (s.wadah) {
    case 'pita':
      return <div style={{ ...dasar, background: s.wadahWarna, borderRadius: 26,
        border: s.wadahGaris ? `3px ${s.garisPutus ? 'dashed' : 'solid'} ${s.wadahGaris}` : 'none',
        boxShadow: '0 10px 30px rgba(0,0,0,0.25)' }}>{children}</div>;
    case 'dialog':
      return <div style={{ ...dasar, background: s.wadahWarna, padding: '0.9em 0.9em', border: `8px solid ${s.wadahGaris}`,
        boxShadow: `0 0 0 8px ${s.wadahWarna}, 10px 10px 0 8px rgba(0,0,0,0.5)`, imageRendering: 'pixelated' }}>{children}</div>;
    case 'label':
      return <div style={{ ...dasar, background: s.wadahWarna, padding: '0.35em 0.7em', transform: 'rotate(-1.2deg)',
        boxShadow: '0 8px 18px rgba(0,0,0,0.45)', borderTop: '2px dashed rgba(0,0,0,0.15)', borderBottom: '2px dashed rgba(0,0,0,0.15)' }}>{children}</div>;
    case 'stiker':
      return <div style={{ ...dasar, background: s.wadahWarna, border: `5px solid ${s.wadahGaris}`, borderRadius: 22,
        boxShadow: `7px 7px 0 ${s.wadahGaris}`, padding: '0.22em 0.6em' }}>{children}</div>;
    case 'balon':
      return <div style={{ ...dasar, background: s.wadahWarna, border: '7px solid #111', padding: '0.25em 0.6em',
        boxShadow: '10px 10px 0 #111', transform: 'rotate(-1.5deg)' }}>{children}</div>;
    default:
      return <div style={dasar}>{children}</div>;
  }
};

// Animasi masuk/keluar satu potongan
const gerak = (s, f, sisa, fps) => {
  const keluar = interpolate(sisa, [0, 4], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const sp = spring({ frame: f, fps, config: { damping: 11, stiffness: 190 } });
  switch (s.masuk) {
    case 'pop': return { opacity: Math.min(1, sp * 1.5) * keluar, transform: `scale(${(0.55 + 0.45 * sp) * (0.9 + 0.1 * keluar)})` };
    case 'naik': {
      const p = interpolate(f, [0, 7], [0, 1], { extrapolateRight: 'clamp' });
      return { opacity: p * keluar, transform: `translateY(${(1 - p) * 40}px)` };
    }
    case 'tegas': {
      const p = interpolate(f, [0, 5], [0, 1], { extrapolateRight: 'clamp' });
      return { opacity: Math.min(1, p * 2) * keluar, transform: `scale(${1.7 - 0.7 * p}) rotate(${(1 - p) * -6}deg)` };
    }
    case 'langkah': { // patah-patah ala stop motion
      const q = Math.floor(f / 2) * 2;
      const p = Math.min(1, q / 6);
      const j = ((Math.floor(f / 2) * 7) % 3 - 1) * 1.2;
      return { opacity: (p > 0 ? 1 : 0) * keluar, transform: `scale(${0.7 + 0.3 * p}) rotate(${j}deg)` };
    }
    case 'goyang': {
      const p = interpolate(f, [0, 6], [0, 1], { extrapolateRight: 'clamp' });
      return { opacity: p * keluar, transform: `rotate(${Math.sin(f / 3) * 2.2}deg) scale(${0.9 + 0.1 * p})` };
    }
    case 'geser': {
      const p = 1 - Math.pow(1 - interpolate(f, [0, 8], [0, 1], { extrapolateRight: 'clamp' }), 3);
      return { opacity: p * keluar, transform: `translateX(${(1 - p) * -120}px) skewX(${(1 - p) * -12}deg)` };
    }
    case 'ketik': return { opacity: keluar };
    default: { // pudar
      const p = interpolate(f, [0, 9], [0, 1], { extrapolateRight: 'clamp' });
      return { opacity: p * keluar };
    }
  }
};

/** potongan: [{s, e, kata: [[mulai, selesai, teks], ...]}] dalam detik */
const bersih = (w) => String(w).toLowerCase().replace(/[^0-9a-zà-ÿ]/g, '');

/** hook: detik pembuka memakai model yang paling menahan mata (bawaan satu_kata) bila model utama kurang menonjol */
export const Subtitle = ({ potongan: asli, gaya, model, hook, hookDetik = 3, kataSorot = [] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const sUtama = ambilSub(gaya, model);
  const modelHook = hook === 'tanpa' ? null : hook || (['satu_kata', 'kata_kunci'].includes(model) ? null : 'satu_kata');
  const sHook = modelHook ? ambilSub(gaya, modelHook) : null;
  const semua = asli.flatMap((p) => p.kata);
  const pisah = sHook ? semua.findIndex((k) => k[0] >= hookDetik) : 0;
  const potHook = sHook && pisah !== 0 ? susunPotongan([{ kata: pisah < 0 ? semua : semua.slice(0, pisah) }], sHook) : [];
  const sisaKata = !sHook ? semua : pisah < 0 ? [] : semua.slice(pisah);
  const potUtama = !sHook ? susunPotongan(asli, sUtama) : sisaKata.length ? susunPotongan([{ kata: sisaKata }], sUtama) : [];
  const diHook = potHook.length && t < (potUtama.length ? potUtama[0].s : Infinity);
  const s = diHook ? sHook : sUtama;
  const potongan = diHook ? potHook : potUtama;
  // frasa (mis. "kotak oksigen") dipecah per kata supaya tetap tersorot
  const sorot = new Set(kataSorot.flatMap((k) => String(k).split(/\s+/)).map(bersih).filter(Boolean));
  useFontSiap(sUtama);
  useFontSiap(sHook || sUtama);
  const i = potongan.findIndex((p, k) => t >= p.s && t < (potongan[k + 1] ? Math.min(potongan[k + 1].s, p.e + 0.35) : p.e + 0.35));
  if (i < 0) return null;
  const p = potongan[i];
  const f = frame - Math.round(p.s * fps);
  const akhir = potongan[i + 1] ? Math.min(potongan[i + 1].s, p.e + 0.35) : p.e + 0.35;
  const sisa = Math.round(akhir * fps) - frame;
  const g = gerak(s, f, sisa, fps);

  // efek ketik: tampilkan huruf sedikit demi sedikit
  let batasHuruf = Infinity;
  if (s.masuk === 'ketik') batasHuruf = Math.floor(f * 2.2);

  let hitung = 0;
  const kata = p.kata.map(([a, b, w], k) => {
    let teks = s.huruf === 'besar' ? String(w).toUpperCase() : String(w);
    if (hitung >= batasHuruf) teks = '';
    else if (hitung + teks.length > batasHuruf) teks = teks.slice(0, batasHuruf - hitung);
    hitung += String(w).length + 1;
    const aktif = t >= a && t < b + 0.02;
    return <Kata key={k} teks={teks} aktif={aktif} lewat={t >= b} s={s} frameKata={frame - Math.round(a * fps)} fps={fps} penting={sorot.has(bersih(w))} />;
  });

  return (
    <AbsoluteFill style={{ justifyContent: 'flex-start', alignItems: 'center', paddingTop: POSISI[s.posisi] || 1390, pointerEvents: 'none' }}>
      <div style={{ ...g, transformOrigin: '50% 60%', isolation: 'isolate' }}>
        <Wadah s={s}>
          <div style={{ fontFamily: `"${s.font}", Arial, sans-serif`, fontWeight: s.berat, fontStyle: s.gaya || 'normal',
            fontSize: s.ukuran, lineHeight: s.tinggiBaris || 1.15, letterSpacing: s.jarakHuruf || 0, textAlign: 'center',
            isolation: 'isolate' }}>
            {kata}
          </div>
        </Wadah>
      </div>
    </AbsoluteFill>
  );
};
