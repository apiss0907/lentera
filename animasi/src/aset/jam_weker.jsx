import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Jam weker digital meja bergaya retro (ukuran nyata ±15 x 9 x 6,4 cm) merek fiktif "SEKARA".
 *
 * Acuan benda nyata (jam weker LCD/VFD meja berbaterai):
 *  - cangkang plastik ABS krem dua bagian, sudut membulat & tepi dibevel, garis sambungan (parting line) melingkar
 *  - bingkai layar menonjol, kaca/akrilik bening di atas layar 7-segmen berwarna hijau gelap dengan "segmen hantu"
 *    yang samar, titik dua berkedip, indikator AL (lonceng), PM, baterai dan baris hari MO..SU
 *  - tombol SNOOZE/LIGHT panjang beralur di atas, 4 tombol bulat SET / AL / + / - di belakangnya
 *  - sisi kanan: sakelar geser ALARM ON/OFF; sisi kiri: roda volume bergerigi; belakang: kisi speaker, tutup baterai
 *    dengan kait beralur, stiker model + kode batang, sekrup, lubang gantung; bawah: 4 kaki karet
 *  - lis logam tipis di bawah layar, LED alarm, sensor cahaya, lecet/noda kecil di cangkang
 *
 * Arah: layar menghadap +X (komponen dibangun menghadap +Z lalu diputar 90°).
 * Props: teks (isi layar, mis. '23.47' / '07:00' / '0730'), warna (aksen tombol snooze), malam, frame, fps,
 *        bergerak (alarm berdering: meloncat-loncat & bergetar), sentak (nomor frame / array frame: satu loncatan kecil).
 * Gerak: titik dua berkedip 1 Hz, LED alarm berkedip & garis getar saat berdering, loncatan saat sentakan.
 */
export const meta = {
  nama: 'jam_weker',
  jenis: 'properti',
  keterangan: 'jam weker digital retro ±15 cm, bodi krem, layar 7-segmen hijau gelap berisi teks (props.teks), tombol snooze, meloncat saat sentakan/berdering',
  ukuran: 0.15,
};

/* ---------- ukuran (meter) ---------- */
const W = 0.15;        // lebar (sumbu X lokal)
const H = 0.084;       // tinggi cangkang
const D = 0.064;       // tebal depan-belakang
const BS = 0.004;      // bevel size
const BT = 0.005;      // bevel thickness
const R = 0.016;       // jari-jari sudut
const FY = 0.006;      // tinggi kaki
const BY = FY + H / 2; // pusat cangkang
const ZF = D / 2;      // muka depan
const ZB = -D / 2;     // muka belakang
const YT = FY + H;     // permukaan atas
const XS = W / 2;      // dinding samping
const SY = 0.054;      // pusat layar

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const NAMA_WARNA = {
  hijau: '#2ecc40', green: '#2ecc40', kuning: '#ffd21f', yellow: '#ffd21f', merah: '#e53935', red: '#e53935',
  biru: '#1f6fd1', blue: '#1f6fd1', oranye: '#ff8c1a', jingga: '#ff8c1a', ungu: '#8e44ad', putih: '#ffffff',
};
const rapikanWarna = (w) => (w ? NAMA_WARNA[String(w).toLowerCase()] || w : null);

/* ---------- nada warna ---------- */
const KREM = ['#F5EBD8', '#EFE3CC', '#F9F2E4', '#E6D8BE', '#DCCBAE', '#FBF5EA'];
const COKLAT = ['#8a6f4e', '#6e5639', '#a3896a', '#5a4630'];
const KARET = ['#3a3532', '#2e2a28', '#47413d'];
const LOGAM = ['#d4cfc6', '#b5afa5', '#e6e2da', '#9c968c'];
const LAYAR = { dasar: '#143322', tepi: '#0b1f14', hantu: '#1f4732', nyala: '#b4ffc6', pijar: '#3cff78' };
const TIPIS = { garisTipis: 0 };

/* material umum */
const M = ({ c, r = 0.6, m = 0, e, ei = 1, op, ds }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} side={ds ? THREE.DoubleSide : THREE.FrontSide} />
);
const Plastik = ({ c, r = 0.48 }) => <M c={c} r={r} m={0.02} />;
const Logam = ({ c, r = 0.28 }) => <M c={c} r={r} m={0.75} />;
const MA = ({ c, tetap, r = 0.45 }) => (tetap ? <meshBasicMaterial color={c} toneMapped={false} /> : <Plastik c={c} r={r} />);

/* ---------- bentuk bantu ---------- */
const kotakBulat = (w, h, r, Kelas = THREE.Shape) => {
  const s = new Kelas();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
};
const cincinBulat = (wo, ho, ro, wi, hi, ri) => {
  const s = kotakBulat(wo, ho, ro);
  s.holes.push(kotakBulat(wi, hi, ri, THREE.Path));
  return s;
};

/* ---------- huruf 5x7 (label cetak kecil) ---------- */
const HURUF = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
};
const susunTeks = (t, d, rata) => {
  const kar = String(t ?? '').toUpperCase().split('');
  const total = kar.length * 6 * d - d;
  const x0 = rata === 'tengah' ? -total / 2 : rata === 'kanan' ? -total : 0;
  const hasil = [];
  kar.forEach((ch, ci) => {
    const g = HURUF[ch];
    if (!g) return;
    const xc = x0 + ci * 6 * d;
    g.forEach((baris, r) => {
      const y = (3 - r) * d;
      let k = 0;
      while (k < 5) {
        if (baris[k] === '1') {
          let j = k; while (j < 5 && baris[j] === '1') j++;
          hasil.push({ x: xc + ((k + j) / 2) * d, y, w: (j - k) * d, k: `${ci}-${r}-${k}` });
          k = j;
        } else k++;
      }
    });
  });
  return hasil;
};
/* teks datar, bidang XY lokal menghadap +Z */
const TeksF = ({ t, p = [0, 0, 0], rot = [0, 0, 0], d, c = COKLAT[0], tebal = 0.0003, rata = 'tengah', e, ei = 1 }) => {
  const isi = useMemo(() => susunTeks(t, d, rata), [t, d, rata]);
  return (
    <group position={p} rotation={rot}>
      {isi.map((h) => (
        <mesh key={h.k} position={[h.x, h.y, tebal / 2]} userData={TIPIS}>
          <boxGeometry args={[h.w - d * 0.1, d * 0.92, tebal]} />
          <M c={c} r={0.6} e={e} ei={ei} />
        </mesh>
      ))}
    </group>
  );
};

/* ================= LAYAR 7-SEGMEN ================= */
const PETA = {
  '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg',
  '9': 'abcdfg', '-': 'g', '_': 'd', ' ': '', A: 'abcefg', b: 'cdefg', B: 'cdefg', C: 'adef', c: 'deg', d: 'bcdeg', D: 'bcdeg',
  E: 'adefg', F: 'aefg', G: 'acdef', H: 'bcefg', h: 'cefg', I: 'bc', i: 'c', J: 'bcde', L: 'def', l: 'ef', n: 'ceg', N: 'abcef',
  o: 'cdeg', O: 'abcdef', P: 'abefg', q: 'abcfg', r: 'eg', R: 'eg', S: 'afgcd', s: 'afgcd', t: 'defg', T: 'defg', U: 'bcdef',
  u: 'cde', y: 'bcdfg', Y: 'bcdfg', Z: 'abged',
};
const SEG = { a: [0, 1, 'h'], b: [1, 0.5, 'v'], c: [1, -0.5, 'v'], d: [0, -1, 'h'], e: [-1, -0.5, 'v'], f: [-1, 0.5, 'v'], g: [0, 0, 'h'] };
const MIRING = 0.1;

const uraiTeks = (teks) => {
  let s = String(teks ?? '23.47').trim();
  if (/^\d{3,4}$/.test(s)) s = s.slice(0, -2) + ':' + s.slice(-2);
  const el = [];
  for (const ch of s) {
    if (ch === '.' || ch === ':') el.push({ jenis: 'titik2' });
    else el.push({ jenis: 'digit', seg: PETA[ch] ?? PETA[ch.toUpperCase()] ?? PETA[ch.toLowerCase()] ?? '' });
    if (el.filter((x) => x.jenis === 'digit').length >= 6) break;
  }
  return el;
};

const Segmen = ({ id, dw, dh, t, z, tebal, nyala, malam }) => {
  const [sx, sy, arah] = SEG[id];
  const hw = dw / 2, hh = dh / 2;
  const y = sy * hh;
  const x = sx * hw + y * MIRING;
  const geo = arah === 'h' ? [dw - t * 1.15, t, tebal] : [t, hh - t * 1.15, tebal];
  return (
    <mesh position={[x, y, z]} rotation={[0, 0, arah === 'v' ? -Math.atan(MIRING) : 0]} userData={TIPIS}>
      <boxGeometry args={geo} />
      {nyala
        ? <M c={LAYAR.nyala} r={0.35} e={LAYAR.pijar} ei={malam ? 1.6 : 0.9} />
        : <M c={LAYAR.hantu} r={0.6} />}
    </mesh>
  );
};

const Digit = ({ seg, p, dw, dh, t, malam }) => (
  <group position={p}>
    {/* segmen hantu (tidak menyala) */}
    {Object.keys(SEG).map((id) => <Segmen key={'h' + id} id={id} dw={dw} dh={dh} t={t} z={0} tebal={0.0003} nyala={false} />)}
    {/* segmen menyala */}
    {seg.split('').filter((id) => SEG[id]).map((id) => (
      <Segmen key={'n' + id} id={id} dw={dw} dh={dh} t={t} z={0.0003} tebal={0.0004} nyala malam={malam} />
    ))}
  </group>
);

const TitikDua = ({ p, dh, nyala, malam }) => (
  <group position={p}>
    {[0.22, -0.22].map((f) => (
      <group key={f}>
        <mesh position={[f * dh * MIRING, f * dh, 0]} userData={TIPIS}>
          <boxGeometry args={[0.0026, 0.0026, 0.0003]} /><M c={LAYAR.hantu} r={0.6} />
        </mesh>
        {nyala && (
          <mesh position={[f * dh * MIRING, f * dh, 0.0003]} userData={TIPIS}>
            <boxGeometry args={[0.0026, 0.0026, 0.0004]} /><M c={LAYAR.nyala} r={0.35} e={LAYAR.pijar} ei={malam ? 1.6 : 0.9} />
          </mesh>
        )}
      </group>
    ))}
  </group>
);

/* teks indikator di layar: menyala atau hantu */
const TeksLayar = ({ t, p, d, nyala, malam, rata = 'tengah' }) => (
  <TeksF t={t} p={p} d={d} rata={rata} tebal={0.0003}
    c={nyala ? LAYAR.nyala : LAYAR.hantu} e={nyala ? LAYAR.pijar : null} ei={malam ? 1.4 : 0.8} />
);

const Layar = ({ teks, frame, fps, malam, berdering }) => {
  const el = useMemo(() => uraiTeks(teks), [teks]);
  const dw = 0.0135, dh = 0.024, t = 0.0028, pitch = 0.0198, lebarTitik = 0.0085;
  const total = el.reduce((s, x) => s + (x.jenis === 'digit' ? pitch : lebarTitik), 0);
  const sk = Math.min(1, 0.09 / Math.max(total, 0.0001));
  const detik = (frame / (fps || 30)) % 1;
  const titikNyala = detik < 0.5;
  const jamM = String(teks ?? '23.47').match(/^\s*(\d{1,2})[.:]/);
  const pm = jamM ? Number(jamM[1]) >= 12 : false;
  const hari = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  const dy = 0.0005;
  let xa = -total / 2;
  const posisi = el.map((x) => {
    const w = x.jenis === 'digit' ? pitch : lebarTitik;
    const cx = xa + w / 2; xa += w; return cx;
  });
  const alKedip = berdering ? Math.floor(frame / ((fps || 30) * 0.25)) % 2 === 0 : true;
  const zL = ZF + 0.0021;
  return (
    <group>
      {/* panel layar hijau gelap */}
      <mesh position={[0, SY, ZF + 0.001]}>
        <boxGeometry args={[0.113, 0.043, 0.002]} /><M c={LAYAR.dasar} r={0.35} e={LAYAR.dasar} ei={malam ? 0.6 : 0.15} />
      </mesh>
      {/* bayangan dalam di tepi layar */}
      {[[0, 0.0205, 0.113, 0.002], [0, -0.0205, 0.113, 0.002], [-0.0555, 0, 0.002, 0.043], [0.0555, 0, 0.002, 0.043]].map(([x, y, w, h], i) => (
        <mesh key={'bd' + i} position={[x, SY + y, zL]} userData={TIPIS}>
          <boxGeometry args={[w, h, 0.0002]} /><M c={LAYAR.tepi} r={0.6} />
        </mesh>
      ))}
      {/* angka utama */}
      <group position={[0, SY - 0.0015, zL]} scale={[sk, sk, 1]}>
        {el.map((x, i) => (x.jenis === 'digit'
          ? <Digit key={i} seg={x.seg} p={[posisi[i], 0, 0]} dw={dw} dh={dh} t={t} malam={malam} />
          : <TitikDua key={i} p={[posisi[i], 0, 0]} dh={dh} nyala={titikNyala} malam={malam} />))}
      </group>
      {/* baris indikator atas: lonceng + AL, mode 24H, baterai */}
      <group position={[-0.047, SY + 0.0165, zL]}>
        <mesh position={[0, 0.0003, 0.0002]} rotation={[0, 0, 0]} userData={TIPIS}>
          <coneGeometry args={[0.0019, 0.0032, 12]} /><M c={alKedip ? LAYAR.nyala : LAYAR.hantu} e={alKedip ? LAYAR.pijar : null} ei={0.9} r={0.4} />
        </mesh>
        <mesh position={[0, -0.0017, 0.0002]} userData={TIPIS}>
          <sphereGeometry args={[0.0005, 8, 6]} /><M c={alKedip ? LAYAR.nyala : LAYAR.hantu} e={alKedip ? LAYAR.pijar : null} ei={0.9} />
        </mesh>
        <TeksLayar t="AL" p={[0.0055, -0.0002, 0]} d={0.00045} nyala={alKedip} malam={malam} rata="kiri" />
      </group>
      <TeksLayar t="ALARM 06.30" p={[-0.006, SY + 0.0163, zL]} d={0.00032} nyala={false} malam={malam} />
      {/* ikon baterai */}
      <group position={[0.046, SY + 0.0165, zL]}>
        <mesh userData={TIPIS}><boxGeometry args={[0.008, 0.0036, 0.0003]} /><M c={LAYAR.nyala} e={LAYAR.pijar} ei={0.6} r={0.4} /></mesh>
        <mesh position={[0, 0, 0.0002]} userData={TIPIS}><boxGeometry args={[0.0068, 0.0024, 0.0003]} /><M c={LAYAR.dasar} r={0.5} /></mesh>
        {[-0.0022, 0, 0.0022].map((x) => (
          <mesh key={x} position={[x, 0, 0.0004]} userData={TIPIS}><boxGeometry args={[0.0016, 0.0018, 0.0003]} /><M c={LAYAR.nyala} e={LAYAR.pijar} ei={0.7} /></mesh>
        ))}
        <mesh position={[0.0045, 0, 0]} userData={TIPIS}><boxGeometry args={[0.0008, 0.0016, 0.0003]} /><M c={LAYAR.nyala} e={LAYAR.pijar} ei={0.6} /></mesh>
      </group>
      {/* PM / AM di kiri angka */}
      <TeksLayar t="PM" p={[-0.0505, SY + 0.0055, zL]} d={0.00038} nyala={pm} malam={malam} />
      <TeksLayar t="AM" p={[-0.0505, SY - 0.0005, zL]} d={0.00038} nyala={!pm} malam={malam} />
      {/* derajat suhu kecil di kanan */}
      <TeksLayar t="27C" p={[0.0495, SY - 0.006, zL]} d={0.00034} nyala malam={malam} />
      {/* baris hari */}
      {hari.map((h, i) => (
        <TeksLayar key={h} t={h} p={[-0.0385 + i * 0.0128, SY - 0.0175, zL]} d={0.00036} nyala={i === 2} malam={malam} />
      ))}
      {/* garis bawah penanda hari aktif */}
      <mesh position={[-0.0385 + 2 * 0.0128, SY - 0.0195, zL + dy]} userData={TIPIS}>
        <boxGeometry args={[0.0055, 0.0005, 0.0003]} /><M c={LAYAR.nyala} e={LAYAR.pijar} ei={0.8} />
      </mesh>
      {/* kaca akrilik + pantulan */}
      <mesh position={[0, SY, ZF + 0.0033]} userData={{ tetapMaterial: true }}>
        <planeGeometry args={[0.112, 0.042]} />
        <meshStandardMaterial color="#d8efe0" roughness={0.05} metalness={0.1} transparent opacity={0.1} depthWrite={false} />
      </mesh>
      {/* kilau di pojok kiri atas kaca (tidak menutupi angka) */}
      {[[0, 0.0196, 0.108, 0.0016, 0.14], [-0.054, 0, 0.0012, 0.036, 0.08]].map(([x, y, w, h, op], i) => (
        <mesh key={'kl' + i} position={[x, SY + y, ZF + 0.0034]} userData={{ tetapMaterial: true }}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={op} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

/* ================= CANGKANG ================= */
const Cangkang = () => {
  const geoBadan = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(kotakBulat(W - 2 * BS, H - 2 * BS, R), {
      depth: D - 2 * BT, bevelEnabled: true, bevelThickness: BT, bevelSize: BS, bevelSegments: 6, curveSegments: 18,
    });
    return g;
  }, []);
  const geoSambung = useMemo(() => new THREE.ExtrudeGeometry(
    cincinBulat(W + 0.0008, H + 0.0008, R + BS + 0.0004, W - 0.004, H - 0.004, R + BS - 0.002),
    { depth: 0.0011, bevelEnabled: false, curveSegments: 18 },
  ), []);
  const geoBingkai = useMemo(() => new THREE.ExtrudeGeometry(
    cincinBulat(0.122, 0.05, 0.007, 0.1125, 0.0435, 0.0035),
    { depth: 0.0018, bevelEnabled: true, bevelThickness: 0.0007, bevelSize: 0.0007, bevelSegments: 3, curveSegments: 12 },
  ), []);
  const geoBingkaiLuar = useMemo(() => new THREE.ExtrudeGeometry(
    cincinBulat(0.128, 0.056, 0.009, 0.1235, 0.0515, 0.0075),
    { depth: 0.0005, bevelEnabled: false, curveSegments: 12 },
  ), []);
  return (
    <group>
      {/* bentuk utama: cangkang krem membulat */}
      <mesh geometry={geoBadan} position={[0, BY, -(D - 2 * BT) / 2]}>
        <Plastik c={KREM[0]} r={0.5} />
      </mesh>
      {/* garis sambungan cangkang depan/belakang */}
      <mesh geometry={geoSambung} position={[0, BY, -0.006]}>
        <Plastik c={KREM[4]} r={0.6} />
      </mesh>
      {/* alur tipis kedua di dekat muka depan (lis cetakan) */}
      <mesh geometry={geoSambung} position={[0, BY, 0.0215]} scale={[1, 1, 0.5]}>
        <Plastik c={KREM[3]} r={0.55} />
      </mesh>
      {/* bingkai layar menonjol */}
      <mesh geometry={geoBingkaiLuar} position={[0, SY, ZF]}>
        <Plastik c={KREM[4]} r={0.6} />
      </mesh>
      <mesh geometry={geoBingkai} position={[0, SY, ZF + 0.0004]}>
        <Plastik c={KREM[3]} r={0.42} />
      </mesh>
      {/* lis logam di bawah layar */}
      <mesh position={[0, 0.0245, ZF + 0.0005]}>
        <boxGeometry args={[0.116, 0.0013, 0.001]} /><Logam c={LOGAM[0]} />
      </mesh>
      {[-0.0585, 0.0585].map((x) => (
        <mesh key={x} position={[x, 0.0245, ZF + 0.0006]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0011, 0.0011, 0.0012, 12]} /><Logam c={LOGAM[3]} />
        </mesh>
      ))}
      {/* panel bibir bawah sedikit lebih gelap */}
      <mesh position={[0, 0.0165, ZF + 0.0002]}>
        <boxGeometry args={[0.1, 0.0115, 0.0004]} /><Plastik c={KREM[1]} r={0.55} />
      </mesh>
    </group>
  );
};

/* ================= MUKA DEPAN: merek, LED, sensor ================= */
const MukaDepan = ({ ledNyala, malam }) => (
  <group>
    <TeksF t="SEKARA" p={[0, 0.0183, ZF + 0.0004]} d={0.00068} c={COKLAT[1]} tebal={0.0004} />
    <TeksF t="DIGITAL ALARM CLOCK" p={[0, 0.0128, ZF + 0.0004]} d={0.00026} c={COKLAT[2]} tebal={0.0003} />
    {/* LED alarm */}
    <mesh position={[0.046, 0.0165, ZF + 0.0006]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.0021, 0.0021, 0.0008, 16]} /><Logam c={LOGAM[1]} />
    </mesh>
    <mesh position={[0.046, 0.0165, ZF + 0.001]} scale={[1, 1, 0.6]}>
      <sphereGeometry args={[0.0014, 16, 12]} />
      <M c={ledNyala ? '#ff5a3c' : '#7a2a1e'} r={0.25} e={ledNyala ? '#ff3a1a' : null} ei={malam ? 2 : 1.2} />
    </mesh>
    <TeksF t="AL" p={[0.0395, 0.0153, ZF + 0.0004]} d={0.00026} c={COKLAT[2]} />
    {/* sensor cahaya otomatis */}
    <mesh position={[-0.046, 0.0165, ZF + 0.0004]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.0022, 0.0022, 0.0006, 16]} /><Plastik c={KREM[4]} />
    </mesh>
    <mesh position={[-0.046, 0.0165, ZF + 0.0007]} scale={[1, 1, 0.5]}>
      <sphereGeometry args={[0.0015, 16, 12]} /><M c="#2a2622" r={0.15} m={0.2} />
    </mesh>
    <TeksF t="AUTO" p={[-0.0395, 0.0153, ZF + 0.0004]} d={0.00024} c={COKLAT[2]} rata="kiri" />
  </group>
);

/* ================= ATAS: snooze bar & tombol ================= */
const Atas = ({ aksen, tetap, tekan }) => {
  const tombol = [
    { x: -0.039, l: 'SET', c: KREM[3] },
    { x: -0.013, l: 'AL', c: KREM[4] },
    { x: 0.013, l: '+', c: KREM[3] },
    { x: 0.039, l: '-', c: KREM[3] },
  ];
  return (
    <group>
      {/* celah tempat snooze bar */}
      <mesh position={[0, YT + 0.0002, 0.008]}>
        <boxGeometry args={[0.1, 0.0012, 0.0152]} /><Plastik c={KARET[1]} r={0.8} />
      </mesh>
      {/* snooze bar panjang (bisa diberi warna aksen) */}
      <group position={[0, YT + 0.0035 - tekan, 0.008]} scale={[1, 0.72, 1]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.0064, 0.084, 8, 24]} />
          <MA c={aksen} tetap={tetap} r={0.4} />
        </mesh>
      </group>
      {/* alur pegangan snooze */}
      {Array.from({ length: 13 }).map((_, i) => (
        <mesh key={'al' + i} position={[-0.036 + i * 0.006, YT + 0.0081 - tekan, 0.008]}>
          <boxGeometry args={[0.0011, 0.0007, 0.0078]} /><Plastik c={tetap ? '#000000' : COKLAT[2]} r={0.7} />
        </mesh>
      ))}
      <TeksF t="SNOOZE / LIGHT" p={[0, YT + 0.00005, -0.0035]} rot={[-Math.PI / 2, 0, 0]} d={0.00034} c={COKLAT[1]} />
      {/* tombol bulat */}
      {tombol.map((b, i) => (
        <group key={b.l} position={[b.x, YT, -0.016]}>
          <mesh position={[0, 0.0002, 0]}>
            <cylinderGeometry args={[0.0052, 0.0052, 0.0008, 28]} /><Plastik c={KARET[0]} r={0.85} />
          </mesh>
          <mesh position={[0, 0.0017, 0]}>
            <cylinderGeometry args={[0.0041, 0.0044, 0.0028, 28]} /><Plastik c={b.c} r={0.45} />
          </mesh>
          <mesh position={[0, 0.0032, 0]}>
            <cylinderGeometry args={[0.0036, 0.0041, 0.0004, 28]} /><Plastik c={KREM[i % 2 ? 2 : 5]} r={0.4} />
          </mesh>
          <TeksF t={b.l} p={[0, 0.0001, -0.0078]} rot={[-Math.PI / 2, 0, 0]} d={0.00034} c={COKLAT[0]} />
        </group>
      ))}
      {/* sekrup tutup atas kecil */}
      {[-0.052, 0.052].map((x) => (
        <group key={x} position={[x, YT, -0.016]}>
          <mesh><cylinderGeometry args={[0.0016, 0.0016, 0.0006, 16]} /><Logam c={LOGAM[1]} /></mesh>
          <mesh position={[0, 0.0003, 0]}><boxGeometry args={[0.0022, 0.0002, 0.0004]} /><M c={KARET[1]} /></mesh>
        </group>
      ))}
    </group>
  );
};

/* ================= SAMPING ================= */
const SisiKanan = ({ alarmOn }) => {
  const zKnop = alarmOn ? 0.0065 : -0.0065;
  return (
    <group position={[XS, 0, 0]}>
      {/* jalur sakelar */}
      <mesh position={[0.0001, 0.058, 0]}>
        <boxGeometry args={[0.0006, 0.0052, 0.024]} /><Plastik c={KARET[1]} r={0.85} />
      </mesh>
      {/* knop sakelar geser */}
      <group position={[0.0013, 0.058, zKnop]}>
        <mesh><boxGeometry args={[0.0026, 0.0044, 0.0065]} /><Plastik c={KREM[3]} r={0.45} /></mesh>
        {[-0.0018, 0, 0.0018].map((z) => (
          <mesh key={z} position={[0.0014, 0, z]}><boxGeometry args={[0.0005, 0.0038, 0.0006]} /><Plastik c={KREM[4]} /></mesh>
        ))}
      </group>
      <TeksF t="ALARM" p={[0.0002, 0.0645, 0]} rot={[0, Math.PI / 2, 0]} d={0.00036} c={COKLAT[0]} />
      <TeksF t="ON" p={[0.0002, 0.0515, 0.0075]} rot={[0, Math.PI / 2, 0]} d={0.0003} c={COKLAT[1]} />
      <TeksF t="OFF" p={[0.0002, 0.0515, -0.0075]} rot={[0, Math.PI / 2, 0]} d={0.0003} c={COKLAT[1]} />
      {/* lubang reset */}
      <mesh position={[0.0001, 0.038, 0.012]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0009, 0.0009, 0.0004, 12]} /><M c={KARET[1]} r={0.9} />
      </mesh>
      <TeksF t="RESET" p={[0.0002, 0.034, 0.012]} rot={[0, Math.PI / 2, 0]} d={0.00022} c={COKLAT[2]} />
      {/* tombol lampu latar */}
      <mesh position={[0.0006, 0.038, -0.01]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0028, 0.003, 0.0014, 20]} /><Plastik c={KREM[2]} r={0.4} />
      </mesh>
    </group>
  );
};

const SisiKiri = ({ putar }) => (
  <group position={[-XS, 0, 0]}>
    {/* celah roda */}
    <mesh position={[-0.0001, 0.052, 0]}>
      <boxGeometry args={[0.0006, 0.021, 0.0072]} /><Plastik c={KARET[1]} r={0.85} />
    </mesh>
    {/* roda volume bergerigi (poros sumbu Z) */}
    <group position={[0.0035, 0.052, 0]} rotation={[0, 0, putar]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0095, 0.0095, 0.0048, 36]} /><Plastik c={KREM[4]} r={0.5} />
      </mesh>
      {Array.from({ length: 30 }).map((_, i) => {
        const a = (i / 30) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.0096, Math.sin(a) * 0.0096, 0]} rotation={[0, 0, a]}>
            <boxGeometry args={[0.0007, 0.0007, 0.0044]} /><Plastik c={KREM[3]} r={0.6} />
          </mesh>
        );
      })}
    </group>
    <TeksF t="VOL" p={[-0.0002, 0.067, 0]} rot={[0, -Math.PI / 2, 0]} d={0.00036} c={COKLAT[0]} />
    <TeksF t="+" p={[-0.0002, 0.0625, 0]} rot={[0, -Math.PI / 2, 0]} d={0.0003} c={COKLAT[1]} />
    <TeksF t="-" p={[-0.0002, 0.0395, 0]} rot={[0, -Math.PI / 2, 0]} d={0.0003} c={COKLAT[1]} />
    {/* tutup karet colokan USB */}
    <mesh position={[-0.0004, 0.028, 0]}>
      <boxGeometry args={[0.0012, 0.0045, 0.011]} /><Plastik c={KARET[2]} r={0.9} />
    </mesh>
    <TeksF t="5V" p={[-0.0002, 0.0225, 0]} rot={[0, -Math.PI / 2, 0]} d={0.00024} c={COKLAT[2]} />
  </group>
);

/* ================= BELAKANG ================= */
const Belakang = () => {
  const lubang = useMemo(() => {
    const out = [];
    const s = 0.0042;
    for (let r = -5; r <= 5; r++) {
      for (let c = -5; c <= 5; c++) {
        const x = c * s + (r % 2 ? s / 2 : 0);
        const y = r * s * 0.866;
        if (Math.hypot(x, y) < 0.0165) out.push([x, y]);
      }
    }
    return out;
  }, []);
  const batang = useMemo(() => {
    const out = []; let x = -0.012;
    for (let i = 0; x < 0.012; i++) { const w = 0.0003 + acak(i + 40) * 0.0007; out.push([x + w / 2, w]); x += w + 0.0003 + acak(i + 90) * 0.0005; }
    return out;
  }, []);
  const zb = ZB;
  return (
    <group>
      {/* kisi speaker */}
      <group position={[-0.034, 0.05, zb]}>
        <mesh position={[0, 0, -0.0003]}>
          <torusGeometry args={[0.0188, 0.0007, 8, 48]} /><Plastik c={KREM[4]} />
        </mesh>
        <mesh position={[0, 0, -0.0001]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0182, 0.0182, 0.0003, 48]} /><Plastik c={KREM[1]} r={0.6} />
        </mesh>
        {lubang.map(([x, y], i) => (
          <mesh key={i} position={[x, y, -0.0003]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.0012, 0.0012, 0.0004, 10]} /><M c="#1e1a17" r={0.9} />
          </mesh>
        ))}
      </group>
      {/* lubang gantung dinding */}
      <group position={[-0.034, 0.077, zb - 0.0002]}>
        <mesh scale={[1, 0.55, 1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0035, 0.0035, 0.0004, 24]} /><M c="#2a2420" r={0.9} />
        </mesh>
        <mesh position={[0, -0.0016, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0022, 0.0022, 0.0004, 20]} /><M c="#2a2420" r={0.9} />
        </mesh>
      </group>
      {/* tutup baterai */}
      <group position={[0.026, 0.046, zb]}>
        <mesh position={[0, 0, -0.0005]}>
          <boxGeometry args={[0.054, 0.048, 0.001]} /><Plastik c={KREM[1]} r={0.55} />
        </mesh>
        {[[0, 0.0245, 0.056, 0.0008], [0, -0.0245, 0.056, 0.0008], [-0.0275, 0, 0.0008, 0.05], [0.0275, 0, 0.0008, 0.05]].map(([x, y, w, h], i) => (
          <mesh key={'gr' + i} position={[x, y, -0.0004]}>
            <boxGeometry args={[w, h, 0.0009]} /><Plastik c={COKLAT[2]} r={0.8} />
          </mesh>
        ))}
        {/* kait beralur + panah */}
        <group position={[0, 0.0175, -0.0012]}>
          <mesh><boxGeometry args={[0.014, 0.0065, 0.0008]} /><Plastik c={KREM[3]} r={0.5} /></mesh>
          {[-0.0045, -0.0027, -0.0009, 0.0009, 0.0027, 0.0045].map((x) => (
            <mesh key={x} position={[x, -0.0005, -0.0005]}><boxGeometry args={[0.0006, 0.0045, 0.0005]} /><Plastik c={KREM[4]} /></mesh>
          ))}
          <mesh position={[0.0092, 0, -0.0003]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1, 0.2]}>
            <coneGeometry args={[0.0018, 0.003, 3]} /><Plastik c={COKLAT[0]} />
          </mesh>
        </group>
        {/* stiker model & kode batang */}
        <group position={[0, -0.006, -0.0011]} rotation={[0, Math.PI, 0]}>
          <mesh position={[0, 0, -0.0001]}><boxGeometry args={[0.036, 0.022, 0.0002]} /><M c="#fbfaf5" r={0.7} /></mesh>
          <mesh position={[0, 0.0083, 0]}><boxGeometry args={[0.036, 0.0035, 0.0002]} /><M c={COKLAT[1]} r={0.7} /></mesh>
          <TeksF t="SEKARA SK-15" p={[0, 0.0081, 0]} d={0.00032} c="#fbfaf5" tebal={0.0002} />
          <TeksF t="2 X AA 1,5V" p={[0, 0.0035, 0]} d={0.00028} c="#33302c" tebal={0.0002} />
          <TeksF t="MADE IN ID" p={[0, -0.0002, 0]} d={0.00022} c="#5a5650" tebal={0.0002} />
          {batang.map(([x, w], i) => (
            <mesh key={'bt' + i} position={[x, -0.0065, 0.0001]}><boxGeometry args={[w, 0.0055, 0.0002]} /><M c="#1d1b19" r={0.8} /></mesh>
          ))}
          {/* sudut stiker sedikit terkelupas */}
          <mesh position={[0.0172, -0.0102, 0.0006]} rotation={[0.5, 0.3, 0.785]}>
            <planeGeometry args={[0.0028, 0.0028]} /><M c="#ecebe4" r={0.8} ds />
          </mesh>
        </group>
        {/* simbol polaritas timbul */}
        <TeksF t="+ -" p={[0, -0.0205, -0.0011]} rot={[0, Math.PI, 0]} d={0.0004} c={KREM[4]} />
      </group>
      {/* sekrup cangkang */}
      {[[-0.058, 0.022], [0.058, 0.074], [-0.058, 0.074]].map(([x, y], i) => (
        <group key={'sk' + i} position={[x, y, zb]} rotation={[0, 0, acak(i + 5) * 3]}>
          <mesh position={[0, 0, -0.0002]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.0024, 0.0024, 0.0004, 16]} /><M c="#3b3631" r={0.9} />
          </mesh>
          <mesh position={[0, 0, -0.0004]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.0017, 0.0019, 0.0006, 16]} /><Logam c={LOGAM[i % 2 ? 1 : 3]} />
          </mesh>
          <mesh position={[0, 0, -0.0008]}><boxGeometry args={[0.0024, 0.0004, 0.0002]} /><M c="#2a2622" /></mesh>
          <mesh position={[0, 0, -0.0008]}><boxGeometry args={[0.0004, 0.0024, 0.0002]} /><M c="#2a2622" /></mesh>
        </group>
      ))}
      {/* tulisan timbul di cangkang */}
      <TeksF t="SPEAKER" p={[-0.034, 0.0265, zb - 0.0001]} rot={[0, Math.PI, 0]} d={0.00028} c={KREM[4]} />
      <TeksF t="SEKARA" p={[0.026, 0.0775, zb - 0.0001]} rot={[0, Math.PI, 0]} d={0.0005} c={KREM[4]} />
      <TeksF t="CAUTION: DO NOT MIX OLD AND NEW BATTERIES" p={[0.026, 0.0175, zb - 0.0001]} rot={[0, Math.PI, 0]} d={0.00016} c={COKLAT[2]} />
      {/* celah ventilasi kecil */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={'vn' + i} position={[-0.034, 0.0205 - i * 0.0022, zb - 0.0001]}>
          <boxGeometry args={[0.014, 0.0008, 0.0003]} /><M c="#3a322b" r={0.9} />
        </mesh>
      ))}
    </group>
  );
};

/* ================= BAWAH: kaki karet ================= */
const Kaki = () => (
  <group>
    {[[-0.052, 0.02], [0.052, 0.02], [-0.052, -0.02], [0.052, -0.02]].map(([x, z], i) => (
      <group key={i} position={[x, 0, z]}>
        <mesh position={[0, FY / 2 + 0.0005, 0]}>
          <cylinderGeometry args={[0.0052, 0.006, FY + 0.001, 24]} /><Plastik c={KARET[i % 3]} r={0.95} />
        </mesh>
        <mesh position={[0, 0.0004, 0]}>
          <cylinderGeometry args={[0.0058, 0.0058, 0.0008, 24]} /><Plastik c={KARET[1]} r={1} />
        </mesh>
      </group>
    ))}
  </group>
);

/* ================= KEAUSAN: lecet, noda, debu ================= */
const Keausan = () => (
  <group>
    {/* lecet di sudut muka depan */}
    {Array.from({ length: 9 }).map((_, i) => {
      const kiri = i % 2 === 0;
      const x = (kiri ? -1 : 1) * (0.05 + acak(i) * 0.012);
      const y = 0.013 + acak(i + 11) * 0.07;
      return (
        <mesh key={'lf' + i} position={[x, y, ZF + 0.0002]} rotation={[0, 0, acak(i + 21) * Math.PI]}>
          <boxGeometry args={[0.002 + acak(i + 31) * 0.004, 0.0004 + acak(i + 41) * 0.0004, 0.0002]} />
          <Plastik c={KREM[3 + (i % 2)]} r={0.7} />
        </mesh>
      );
    })}
    {/* noda kekuningan di permukaan atas (bekas tangan/umur) */}
    {Array.from({ length: 7 }).map((_, i) => (
      <mesh key={'na' + i} position={[-0.05 + acak(i + 60) * 0.1, YT + 0.00005, -0.026 + acak(i + 70) * 0.008]}
        rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.6 + acak(i + 80) * 0.6, 1]}>
        <circleGeometry args={[0.0018 + acak(i + 90) * 0.003, 16]} />
        <M c={['#e9dbbd', '#e2d2b0', '#ecdfc4'][i % 3]} r={0.7} />
      </mesh>
    ))}
    {/* debu halus di celah bingkai layar */}
    {Array.from({ length: 10 }).map((_, i) => (
      <mesh key={'db' + i} position={[-0.055 + acak(i + 120) * 0.11, SY - 0.0228, ZF + 0.0024]}>
        <boxGeometry args={[0.001 + acak(i + 130) * 0.002, 0.0004, 0.0003]} /><M c="#cbbfa8" r={1} />
      </mesh>
    ))}
    {/* goresan tipis di samping kanan */}
    {Array.from({ length: 4 }).map((_, i) => (
      <mesh key={'gk' + i} position={[XS + 0.00005, 0.03 + acak(i + 150) * 0.045, -0.02 + acak(i + 160) * 0.04]}
        rotation={[acak(i + 170) * Math.PI, 0, 0]}>
        <boxGeometry args={[0.0002, 0.0003, 0.004 + acak(i + 180) * 0.005]} /><Plastik c={KREM[3]} r={0.7} />
      </mesh>
    ))}
  </group>
);

/* ================= GETAR SAAT BERDERING ================= */
const GarisGetar = ({ frame, aktif }) => {
  if (!aktif) return null;
  return (
    <group>
      {[-1, 1].map((sisi) => [0, 1, 2].map((k) => {
        const fase = ((frame / 4 + k * 0.33) % 1);
        const op = klem(1 - fase) * 0.85;
        const r = 0.012 + k * 0.007 + fase * 0.004;
        return (
          <mesh key={`${sisi}-${k}`} position={[sisi * 0.07, YT + 0.004, 0]} rotation={[0, 0, sisi > 0 ? -0.3 : Math.PI - 0.3]}
            userData={{ tetapMaterial: true }}>
            <torusGeometry args={[r, 0.0011, 6, 20, 1.1]} />
            <meshBasicMaterial color="#3a2e22" transparent opacity={op} depthWrite={false} />
          </mesh>
        );
      }))}
    </group>
  );
};

/* ================= KOMPONEN UTAMA ================= */
export default function JamWeker(props) {
  const frame = props.frame || 0;
  const fps = props.fps || 30;
  const malam = !!props.malam;
  const t = frame / fps;
  const warnaProp = rapikanWarna(props.warna);
  const tetap = !!warnaProp;
  const aksen = warnaProp || '#d8c29c';
  const berdering = !!props.bergerak;

  // loncatan: saat berdering meloncat berulang, saat sentakan (props.sentak = frame) satu loncatan kecil
  let lompat = 0, miring = 0, geser = 0, tekan = 0;
  if (berdering) {
    const p = (t * 2.6) % 1;
    lompat = p < 0.45 ? Math.sin(Math.PI * (p / 0.45)) * 0.011 : 0;
    miring = Math.sin(t * 2.6 * Math.PI) * 0.07 + Math.sin(frame * 2.3) * 0.012;
    geser = Math.sin(frame * 1.7) * 0.0012;
  }
  const daftarSentak = props.sentak == null ? [] : [].concat(props.sentak);
  daftarSentak.forEach((f0) => {
    const dt = (frame - Number(f0)) / fps;
    if (dt >= 0 && dt < 0.32) {
      lompat = Math.max(lompat, Math.sin(Math.PI * (dt / 0.32)) * 0.016);
      miring += Math.sin(Math.PI * (dt / 0.32)) * 0.09;
    } else if (dt >= 0.32 && dt < 0.46) {
      lompat = Math.max(lompat, Math.sin(Math.PI * ((dt - 0.32) / 0.14)) * 0.003);
    }
  });
  const ledNyala = berdering ? Math.floor(t * 4) % 2 === 0 : Math.floor(t * 0.5) % 2 === 0;
  const putarRoda = 0.4;
  const bayang = 1 - lompat * 18;

  return (
    <group rotation={[0, Math.PI / 2, 0]}>
      {/* bayangan kontak */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0008, 0]} scale={[bayang, bayang * 0.5, 1]} userData={{ tetapMaterial: true }}>
        <circleGeometry args={[0.09, 40]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.16 * bayang} depthWrite={false} />
      </mesh>

      <group position={[geser, lompat, 0]} rotation={[0, 0, miring]}>
        {/* bentuk utama */}
        <Cangkang />
        <Kaki />
        {/* bentuk kedua: layar, tombol, sakelar, panel belakang */}
        <Layar teks={props.teks} frame={frame} fps={fps} malam={malam} berdering={berdering} />
        <MukaDepan ledNyala={ledNyala} malam={malam} />
        <Atas aksen={aksen} tetap={tetap} tekan={tekan} />
        <SisiKanan alarmOn />
        <SisiKiri putar={putarRoda} />
        <Belakang />
        {/* detail kecil */}
        <Keausan />
        {malam && <pointLight position={[0, SY, ZF + 0.06]} color="#5cff8a" intensity={0.25} distance={0.6} decay={2} />}
      </group>
      <GarisGetar frame={frame} aktif={berdering} />
    </group>
  );
}
