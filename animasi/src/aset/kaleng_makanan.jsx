import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Kaleng makanan (kaleng sanitasi 3 bagian, ukuran "300x407" ±7,8 x 11 cm) berisi SUP TOMAT merek fiktif "DAPURKU".
 * Ukuran asli diperbesar 3x (Ø 0,24 m x 0,33 m) supaya terbaca di samping manusia 1,75 m (sama seperti susu_karton).
 *
 * Bagian yang ditiru dari kaleng nyata:
 *  - badan pelat timah dengan sambungan las vertikal, manik (bead) penguat, leher menyempit di dekat ujung
 *  - sambungan lipat ganda (double seam) di atas & bawah, ujung bawah dengan countersink + cincin ekspansi
 *  - tutup "easy-open" berlapis lak emas: garis potong (score), paku keling, lidah & cincin tarik, cetak tanggal dot-matrix
 *  - label kertas melingkar dengan sambungan lem tumpang di belakang (-Z), pita atas/bawah, pita merek, ilustrasi mangkuk sup
 *    & tomat, sulur tomat melingkar, kotak "BAIK DIGUNAKAN SEBELUM" (teks tanggal bisa diganti), tabel gizi, kode batang
 *  - stiker harga di tutup, gores halus pada logam, noda kecil di label
 *
 * Arah: pita merek menghadap serong +X/+Z, kotak tanggal di serong -X/+Z (keduanya terlihat kamera saat hadap kanan).
 * Props: warna (aksen pita & bingkai tanggal, tetap di semua gaya), teks (tanggal, bawaan '12-06-27'), frame, bergerak, malam.
 * Gerak: kilau berjalan di bibir kaleng, goyang/angkat kecil saat bergerak, cincin sorot berdenyut bila diwarnai.
 */
export const meta = {
  nama: 'kaleng_makanan',
  jenis: 'properti',
  keterangan: 'kaleng makanan (sup tomat) Ø8 x 11 cm diperbesar 3x: tutup tarik easy-open, sambungan lipat, label kertas melingkar dengan kotak tanggal yang bisa diisi teks',
  ukuran: 0.34,
};

/* ---------- ukuran (meter, sudah x3) ---------- */
const RB = 0.117;          // jari-jari badan
const RS = 0.1215;         // jari-jari luar sambungan lipat
const H = 0.333;           // tinggi total
const RL = RB + 0.0012;    // jari-jari kertas label
const LY0 = 0.024;         // tepi bawah label
const LY1 = H - 0.024;     // tepi atas label
const YT = H - 0.0085;     // permukaan panel tutup

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const NAMA_WARNA = {
  hijau: '#2ecc40', green: '#2ecc40', kuning: '#ffd21f', yellow: '#ffd21f', merah: '#e53935', red: '#e53935',
  biru: '#1f6fd1', blue: '#1f6fd1', oranye: '#ff8c1a', jingga: '#ff8c1a', ungu: '#8e44ad', putih: '#ffffff',
};
const rapikanWarna = (w) => (w ? NAMA_WARNA[String(w).toLowerCase()] || w : null);

/* ---------- nada warna ---------- */
const TIMAH = ['#d7dce2', '#c6ccd3', '#e4e8ec', '#b6bdc6', '#cfd4da'];
const EMAS = ['#d4b26a', '#c49f55', '#e0c27e', '#b58f47'];
const KERTAS = ['#f7f1e1', '#f2ead6', '#fbf6ea', '#ece2cb'];
const HIJAU = ['#2f6b3a', '#285d32', '#3a7d45', '#1f4d28'];
const MERAH = ['#c7321f', '#a8261a', '#de4a2c', '#8f1f14'];
const DAUN = ['#3f8e3b', '#4c9c46', '#2f7a2c', '#5aa84f'];
const TINTA = '#1d2430';
const ABU = ['#9aa3ad', '#8a929c', '#b0b7bf', '#6f7781'];
const TIPIS = { garisTipis: 0 };

/* material umum */
const M = ({ c, r = 0.6, m = 0, e, ei = 1, op, ds }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} side={ds ? THREE.DoubleSide : THREE.FrontSide} />
);
const Logam = ({ c, r = 0.32, ds }) => <M c={c} r={r} m={0.55} ds={ds} />;
/* material aksen: bila diwarnai per adegan, warnanya dipertahankan di semua gaya gambar */
const MA = ({ c, tetap, r = 0.5 }) => (tetap ? <meshBasicMaterial color={c} toneMapped={false} /> : <M c={c} r={r} />);
const udA = (tetap) => (tetap ? { tetapMaterial: true, garisTipis: 0 } : TIPIS);

/* ---------- huruf 5x7 ---------- */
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
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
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
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
};

/* susun potongan huruf (koordinat bidang datar, pusat di 0,0) */
const susunTeks = (t, d, mode, rata) => {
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
      if (mode === 'titik') {
        for (let k = 0; k < 5; k++) if (baris[k] === '1') hasil.push({ x: xc + k * d + d / 2, y, w: d, k: `${ci}-${r}-${k}` });
      } else {
        let k = 0;
        while (k < 5) {
          if (baris[k] === '1') {
            let j = k; while (j < 5 && baris[j] === '1') j++;
            hasil.push({ x: xc + (k + j) / 2 * d, y, w: (j - k) * d, k: `${ci}-${r}-${k}` });
            k = j;
          } else k++;
        }
      }
    });
  });
  return hasil;
};

/* ================= PEMBANTU LABEL MELINGKAR =================
 * Sudut a mengikuti cylinderGeometry three.js: titik = (r sin a, y, r cos a). a = 0 menghadap +Z, a = π/2 menghadap +X.
 */
/* tempatkan anak di bidang singgung (XY lokal menghadap keluar) */
const Di = ({ a, y, r = RL, children }) => (
  <group position={[r * Math.sin(a), y, r * Math.cos(a)]} rotation={[0, a, 0]}>{children}</group>
);
/* tambalan lengkung (persegi panjang tercetak yang ikut melengkung) */
const Tambal = ({ a0, a1, y0, y1, r = RL + 0.0004, c, tetap, e, ei = 0.3, rough = 0.6 }) => {
  const da = a1 - a0;
  const seg = Math.max(3, Math.ceil(Math.abs(da) * 30));
  return (
    <mesh position={[0, (y0 + y1) / 2, 0]} userData={udA(tetap)}>
      <cylinderGeometry args={[r, r, Math.max(0.0005, y1 - y0), seg, 1, true, a0, da]} />
      {tetap ? <MA c={c} tetap /> : <M c={c} e={e} ei={ei} r={rough} />}
    </mesh>
  );
};
/* tambalan berpusat: sudut tengah a, lebar busur w (meter) */
const Kotak = ({ a, w, y, h, r = RL + 0.0004, c, tetap, e }) => (
  <Tambal a0={a - w / 2 / r} a1={a + w / 2 / r} y0={y - h / 2} y1={y + h / 2} r={r} c={c} tetap={tetap} e={e} />
);
/* teks yang dililitkan: tiap potongan huruf diletakkan pada sudutnya sendiri */
const TeksL = ({ t, a, y, d, c = TINTA, mode = 'piksel', r = RL + 0.0012, tebal = 0.0012, rata = 'tengah', tetap }) => {
  const isi = useMemo(() => susunTeks(t, d, mode, rata), [t, d, mode, rata]);
  const ud = udA(tetap);
  return (
    <group>
      {isi.map((h) => {
        const ang = a + h.x / r;
        const pos = [r * Math.sin(ang), y + h.y, r * Math.cos(ang)];
        return mode === 'titik' ? (
          <mesh key={h.k} position={pos} rotation={[0, ang, 0]} scale={[1, 1, 0.35]} userData={ud}>
            <sphereGeometry args={[d * 0.45, 6, 4]} />
            {tetap ? <meshBasicMaterial color={c} toneMapped={false} /> : <M c={c} r={0.85} />}
          </mesh>
        ) : (
          <mesh key={h.k} position={pos} rotation={[0, ang, 0]} userData={ud}>
            <boxGeometry args={[h.w - d * 0.12, d * 0.9, tebal]} />
            {tetap ? <meshBasicMaterial color={c} toneMapped={false} /> : <M c={c} e={c} ei={0.25} r={0.55} />}
          </mesh>
        );
      })}
    </group>
  );
};
/* teks datar (untuk tutup), bidang XY lokal menghadap +Z */
const TeksF = ({ t, p = [0, 0, 0], d, c = TINTA, mode = 'piksel', tebal = 0.0008, rata = 'tengah' }) => {
  const isi = useMemo(() => susunTeks(t, d, mode, rata), [t, d, mode, rata]);
  return (
    <group position={p}>
      {isi.map((h) => (mode === 'titik' ? (
        <mesh key={h.k} position={[h.x, h.y, tebal / 2]} scale={[1, 1, 0.35]} userData={TIPIS}>
          <sphereGeometry args={[d * 0.45, 6, 4]} /><M c={c} r={0.9} />
        </mesh>
      ) : (
        <mesh key={h.k} position={[h.x, h.y, tebal / 2]} userData={TIPIS}>
          <boxGeometry args={[h.w - d * 0.12, d * 0.9, tebal]} /><M c={c} r={0.5} />
        </mesh>
      )))}
    </group>
  );
};
/* bulatan tercetak (sedikit cembung supaya tepi menempel ke lengkung kaleng) */
const Bulat = ({ a, y, rad, c, sx = 1, sy = 1, z = 0, rot = 0, e }) => (
  <Di a={a} y={y} r={RL + 0.0006 + z}>
    <mesh rotation={[0, 0, rot]} scale={[sx, sy, 0.1]} userData={TIPIS}>
      <sphereGeometry args={[rad, 22, 12]} /><M c={c} r={0.5} e={e} ei={0.2} />
    </mesh>
  </Di>
);
/* garis tegak tipis di label */
const Tegak = ({ a, y, h, w = 0.0012, c = TINTA, z = 0.0009 }) => (
  <Di a={a} y={y} r={RL + z}>
    <mesh userData={TIPIS}><boxGeometry args={[w, h, 0.0008]} /><M c={c} r={0.6} /></mesh>
  </Di>
);
/* baris tulisan kecil tak terbaca */
const TulisanKecil = ({ a, y, lebar, baris, jarak = 0.0052, seed = 0, c = ABU[1] }) => (
  <group>
    {Array.from({ length: baris }).map((_, i) => {
      const L = lebar * (i === baris - 1 ? 0.35 + acak(seed + i) * 0.3 : 0.78 + acak(seed + i) * 0.22);
      const a0 = a - lebar / 2 / RL;
      return <Tambal key={i} a0={a0} a1={a0 + L / RL} y0={y - i * jarak - 0.0009} y1={y - i * jarak + 0.0009} r={RL + 0.0009} c={c} />;
    })}
  </group>
);

/* ================= BADAN LOGAM ================= */
/* profil sambungan lipat ganda (penampang dibulatkan), dibalik untuk bagian bawah */
const profilSambungan = (bawah) => {
  const p = [
    [0.1150, -0.0110], [0.1185, -0.0118], [0.1208, -0.0102], [RS, -0.0080], [RS + 0.0003, -0.0040],
    [RS - 0.0002, -0.0012], [0.1198, -0.0001], [0.1178, 0.0], [0.1160, -0.0010], [0.1152, -0.0040], [0.1148, -0.0090],
  ];
  return p.map(([r, y]) => new THREE.Vector2(r, bawah ? -y : H + y));
};

const BadanLogam = () => {
  const sambAtas = useMemo(() => profilSambungan(false), []);
  const sambBawah = useMemo(() => profilSambungan(true), []);
  // ujung bawah: countersink + panel tengah naik (cekung dilihat dari bawah)
  const ujungBawah = useMemo(() => [
    [0.0, 0.0105], [0.04, 0.0105], [0.046, 0.0095], [0.052, 0.0105], [0.072, 0.0105], [0.078, 0.0092], [0.084, 0.0105],
    [0.100, 0.0105], [0.1065, 0.0080], [0.1085, 0.0035], [0.1115, 0.0030], [0.1150, 0.0080], [0.1152, 0.0110],
  ].map(([r, y]) => new THREE.Vector2(r, y)), []);
  return (
    <group>
      {/* bentuk utama: tabung pelat timah */}
      <mesh position={[0, H / 2, 0]}>
        <cylinderGeometry args={[RB, RB, H - 0.022, 64, 1, true]} /><Logam c={TIMAH[0]} ds />
      </mesh>
      {/* leher menyempit ke sambungan */}
      {[0.0125, H - 0.0125].map((y, i) => (
        <mesh key={i} position={[0, y, 0]}>
          <cylinderGeometry args={[i ? 0.1155 : RB, i ? RB : 0.1155, 0.004, 64, 1, true]} /><Logam c={TIMAH[3]} ds />
        </mesh>
      ))}
      {/* sambungan lipat ganda atas & bawah */}
      <mesh><latheGeometry args={[sambAtas, 72]} /><Logam c={TIMAH[2]} r={0.25} ds /></mesh>
      <mesh><latheGeometry args={[sambBawah, 72]} /><Logam c={TIMAH[1]} r={0.3} ds /></mesh>
      {/* garis tepi pada sambungan (lipatan terlihat) */}
      {[H - 0.0055, 0.0055].map((y, i) => (
        <mesh key={'gl' + i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}>
          <torusGeometry args={[RS + 0.0002, 0.0006, 6, 96]} /><Logam c={TIMAH[3]} r={0.4} />
        </mesh>
      ))}
      {/* ujung bawah */}
      <mesh><latheGeometry args={[ujungBawah, 64]} /><Logam c={EMAS[1]} r={0.38} ds /></mesh>
      {/* manik penguat di logam yang terbuka atas & bawah label */}
      {[0.0175, 0.0215, H - 0.0175, H - 0.0215].map((y, i) => (
        <mesh key={'mk' + i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[RB, 0.0011, 8, 96]} /><Logam c={TIMAH[i % 2 ? 4 : 1]} r={0.3} />
        </mesh>
      ))}
      {/* jejak las vertikal (sambungan samping) di belakang, terlihat di celah logam */}
      {[[0.012, LY0 - 0.012], [LY1, H - 0.012]].map(([y0, y1], i) => (
        <mesh key={'las' + i} position={[0, (y0 + y1) / 2, -RB - 0.0004]} userData={TIPIS}>
          <boxGeometry args={[0.0032, y1 - y0, 0.0012]} /><Logam c="#a9a59b" r={0.5} />
        </mesh>
      ))}
      {/* gores halus di logam terbuka */}
      {Array.from({ length: 14 }).map((_, i) => {
        const a = acak(i + 300) * Math.PI * 2;
        const y = i % 2 ? 0.014 + acak(i + 310) * 0.008 : H - 0.022 + acak(i + 320) * 0.008;
        return (
          <Di key={'g' + i} a={a} y={y} r={RB + 0.0003}>
            <mesh rotation={[0, 0, (acak(i + 330) - 0.5) * 0.6]} userData={TIPIS}>
              <boxGeometry args={[0.004 + acak(i + 340) * 0.01, 0.0005, 0.0004]} /><M c={TIMAH[3]} r={0.7} />
            </mesh>
          </Di>
        );
      })}
    </group>
  );
};

/* ================= TUTUP EASY-OPEN ================= */
const Tutup = ({ teks, frame }) => {
  const panel = useMemo(() => [
    [0.0, YT], [0.084, YT], [0.0875, YT + 0.0012], [0.091, YT], [0.1005, YT], [0.1035, YT - 0.0018], [0.1065, YT - 0.0028],
    [0.1095, YT - 0.0012], [0.1130, YT + 0.0050], [0.1150, YT + 0.0070],
  ].map(([r, y]) => new THREE.Vector2(r, y)), []);
  const lidah = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0.058, -0.011); s.lineTo(0.082, -0.0085); s.quadraticCurveTo(0.094, 0, 0.082, 0.0085);
    s.lineTo(0.058, 0.011); s.lineTo(0.058, -0.011);
    return s;
  }, []);
  const tgl = String(teks || '12-06-27');
  return (
    <group>
      {/* panel tutup berlapis lak emas */}
      <mesh><latheGeometry args={[panel, 72]} /><Logam c={EMAS[0]} r={0.3} ds /></mesh>
      {/* garis potong (score) melingkar + cincin bantu */}
      <mesh position={[0, YT + 0.0002, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}>
        <torusGeometry args={[0.0965, 0.0009, 6, 96]} /><M c={EMAS[3]} r={0.5} m={0.4} />
      </mesh>
      <mesh position={[0, YT + 0.0003, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}>
        <torusGeometry args={[0.0948, 0.0005, 6, 96]} /><M c={EMAS[2]} r={0.4} m={0.4} />
      </mesh>
      {/* cincin ekspansi timbul */}
      {[0.03, 0.062].map((r, i) => (
        <mesh key={i} position={[0, YT + 0.0004, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.5]} userData={TIPIS}>
          <torusGeometry args={[r, 0.0016, 8, 80]} /><Logam c={EMAS[2]} r={0.28} />
        </mesh>
      ))}
      {/* panel tengah sedikit timbul */}
      <mesh position={[0, YT + 0.0004, 0]} userData={TIPIS}>
        <cylinderGeometry args={[0.028, 0.029, 0.0008, 48]} /><Logam c={EMAS[2]} r={0.3} />
      </mesh>

      {/* ---- tuas tarik (menghadap +X) ---- */}
      <group position={[0, YT, 0]}>
        {/* cekungan jari di bawah cincin */}
        <mesh position={[0.034, 0.0003, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.25, 1, 1]} userData={TIPIS}>
          <circleGeometry args={[0.024, 36]} /><M c={EMAS[3]} r={0.5} m={0.4} ds />
        </mesh>
        {/* paku keling */}
        <mesh position={[0.072, 0.0012, 0]}>
          <cylinderGeometry args={[0.0062, 0.0075, 0.0024, 24]} /><Logam c={EMAS[1]} r={0.3} />
        </mesh>
        <mesh position={[0.072, 0.0048, 0]} scale={[1, 0.45, 1]}>
          <sphereGeometry args={[0.0052, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><Logam c={TIMAH[2]} r={0.25} />
        </mesh>
        {/* lidah tuas (hidung yang menekan garis potong) */}
        <mesh position={[0, 0.0038, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <extrudeGeometry args={[lidah, { depth: 0.0014, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0006, bevelSegments: 2, curveSegments: 12 }]} />
          <Logam c={TIMAH[0]} r={0.22} />
        </mesh>
        {/* cincin tarik */}
        <mesh position={[0.03, 0.0046, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.15, 1, 0.55]}>
          <torusGeometry args={[0.025, 0.0042, 12, 56]} /><Logam c={TIMAH[2]} r={0.2} />
        </mesh>
        {/* jembatan cincin ke lidah */}
        <mesh position={[0.06, 0.0044, 0]}>
          <boxGeometry args={[0.014, 0.0022, 0.018]} /><Logam c={TIMAH[4]} r={0.25} />
        </mesh>
        {/* rusuk penguat di lidah */}
        {[-0.0055, 0.0055].map((z, i) => (
          <mesh key={i} position={[0.072, 0.0062, z]} userData={TIPIS}>
            <boxGeometry args={[0.02, 0.0008, 0.0012]} /><Logam c={TIMAH[3]} r={0.3} />
          </mesh>
        ))}
        {/* panah timbul "TARIK" di dekat paku */}
        <group position={[0.09, 0.0008, -0.03]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
          <TeksF t="TARIK" d={0.0017} c={EMAS[3]} />
        </group>
        <mesh position={[0.085, 0.0009, -0.012]} rotation={[0, Math.PI, 0]} userData={TIPIS}>
          <coneGeometry args={[0.0035, 0.008, 3]} /><M c={EMAS[3]} r={0.5} />
        </mesh>
      </group>

      {/* ---- cetak tanggal dot-matrix di tutup (sisi -X) ---- */}
      <group position={[-0.05, YT + 0.0005, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <TeksF t={'EXP ' + tgl} p={[0, 0, 0]} d={Math.min(0.0019, 0.11 / Math.max(1, (tgl.length + 4) * 6 - 1))} mode="titik" c="#262a33" />
        <TeksF t="L2611 0842" p={[0, -0.02, 0]} d={0.0014} mode="titik" c="#33373f" />
      </group>
      {/* stiker harga toko */}
      <group position={[-0.006, YT + 0.0012, 0.052]} rotation={[-Math.PI / 2, 0, 0.35]}>
        <mesh userData={TIPIS}><boxGeometry args={[0.052, 0.026, 0.0006]} /><M c="#fdfbf4" r={0.8} /></mesh>
        <mesh position={[0, 0.009, 0.0004]} userData={TIPIS}><boxGeometry args={[0.052, 0.008, 0.0004]} /><M c="#f08a1c" r={0.7} /></mesh>
        <TeksF t="TOKO MAJU" p={[0, 0.009, 0.0006]} d={0.00075} c="#ffffff" />
        <TeksF t="RP 18.500" p={[0, -0.003, 0.0004]} d={0.0012} c={TINTA} />
        {/* sudut stiker sedikit terangkat */}
        <mesh position={[0.025, -0.012, 0.0008]} rotation={[0.4, 0, 0.6]} userData={TIPIS}>
          <boxGeometry args={[0.006, 0.004, 0.0005]} /><M c="#efe9db" r={0.8} />
        </mesh>
      </group>
      {/* setitik karat kecil di countersink */}
      {[0, 1, 2].map((i) => {
        const a = 2.4 + i * 0.07 + acak(i) * 0.05;
        return (
          <mesh key={'kr' + i} position={[Math.sin(a) * 0.104, YT - 0.0015, Math.cos(a) * 0.104]} userData={TIPIS}>
            <sphereGeometry args={[0.0012 + acak(i + 5) * 0.001, 8, 6]} /><M c={['#8a5a2b', '#9b6a35', '#7a4a22'][i]} r={0.95} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ================= LABEL KERTAS ================= */
const A_MEREK = 0.45;   // pusat pita merek (serong +X/+Z)
const A_TGL = -0.86;    // pusat kotak tanggal (serong -X/+Z)
const A_GIZI = 2.02;    // tabel gizi (belakang kanan)
const A_KODE = -1.98;   // kode batang (belakang kiri)
const A_SAMB = Math.PI; // sambungan lem label

const LabelDasar = ({ aksen, tetap }) => (
  <group>
    {/* kertas dasar (hampir satu putaran, ujungnya bertumpuk di belakang) */}
    <Tambal a0={A_SAMB + 0.03} a1={A_SAMB + 0.03 + Math.PI * 2 - 0.01} y0={LY0} y1={LY1} r={RL} c={KERTAS[0]} />
    {/* lidah tumpang + garis lem */}
    <Tambal a0={A_SAMB - 0.035} a1={A_SAMB + 0.05} y0={LY0} y1={LY1} r={RL + 0.0003} c={KERTAS[3]} />
    <Tegak a={A_SAMB - 0.035} y={(LY0 + LY1) / 2} h={LY1 - LY0} w={0.0009} c={ABU[2]} z={0.0006} />
    {/* pita atas & bawah */}
    <Tambal a0={0} a1={Math.PI * 2} y0={LY1 - 0.046} y1={LY1} c={aksen} tetap={tetap} />
    <Tambal a0={0} a1={Math.PI * 2} y0={LY0} y1={LY0 + 0.033} c={aksen} tetap={tetap} />
    {/* garis emas di tepi pita */}
    {[LY1 - 0.0045, LY1 - 0.042, LY0 + 0.0045, LY0 + 0.029].map((y, i) => (
      <Tambal key={i} a0={0} a1={Math.PI * 2} y0={y - 0.0011} y1={y + 0.0011} r={RL + 0.0008}
        c={i % 2 ? EMAS[0] : EMAS[2]} e={EMAS[0]} ei={0.15} />
    ))}
    {/* tepi kertas sedikit gelap (aus) */}
    {[LY0 + 0.0006, LY1 - 0.0006].map((y, i) => (
      <Tambal key={'tp' + i} a0={0} a1={Math.PI * 2} y0={y - 0.0006} y1={y + 0.0006} r={RL + 0.001} c={HIJAU[3]} />
    ))}
    {/* motif titik halus di pita atas (tekstur cetak) */}
    {Array.from({ length: 60 }).map((_, i) => {
      const a = A_SAMB + 0.12 + i * ((Math.PI * 2 - 0.24) / 60);
      if (Math.abs(((a - A_MEREK + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.95) return null; // tidak di bawah pita merek
      return <Bulat key={'mt' + i} a={a} y={LY1 - 0.023 + (i % 2 ? 0.008 : -0.008)} rad={0.0022} c={HIJAU[2]} z={0.0003} />;
    })}
    {/* tulisan berulang di pita bawah */}
    {[-2.6, -1.25, 1.35, 2.75].map((a, i) => (
      <TeksL key={'pb' + i} t="SIAP SAJI" a={a} y={LY0 + 0.0165} d={0.0017} c={KERTAS[2]} r={RL + 0.0012} />
    ))}
  </group>
);

/* pita merek "DAPURKU" + nama produk + ilustrasi */
const PanelMerek = ({ frame }) => {
  const a = A_MEREK;
  const yR = LY1 - 0.041;
  return (
    <group>
      {/* pita merah dengan ekor bertakik */}
      <Kotak a={a} w={0.19} y={yR} h={0.042} r={RL + 0.0013} c={MERAH[0]} />
      <Kotak a={a} w={0.182} y={yR + 0.0175} h={0.0018} r={RL + 0.0017} c={EMAS[2]} />
      <Kotak a={a} w={0.182} y={yR - 0.0175} h={0.0018} r={RL + 0.0017} c={EMAS[2]} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Kotak a={a + s * (0.104 / RL)} w={0.022} y={yR - 0.008} h={0.034} r={RL + 0.001} c={MERAH[3]} />
          {/* takik ekor */}
          <Bulat a={a + s * (0.114 / RL)} y={yR - 0.008} rad={0.008} sx={0.9} sy={1.4} c={KERTAS[0]} z={0.0008} />
        </group>
      ))}
      <TeksL t="DAPURKU" a={a} y={yR} d={0.0041} c="#fff6dc" r={RL + 0.0024} />
      {/* bintang kecil di pita */}
      {[-1, 1].map((s) => (
        <Bulat key={'bt' + s} a={a + s * (0.087 / RL)} y={yR} rad={0.0035} c={EMAS[2]} z={0.0014} e={EMAS[2]} />
      ))}
      {/* nama produk */}
      <TeksL t="SUP" a={a} y={0.205} d={0.0074} c={MERAH[1]} />
      <TeksL t="TOMAT" a={a} y={0.161} d={0.0052} c={MERAH[0]} />
      {/* bayangan cetak di bawah huruf (efek 3D cetak) */}
      <TeksL t="SUP" a={a + 0.0016 / RL * 1.2} y={0.2035} d={0.0074} c={MERAH[3]} r={RL + 0.0008} />
      <Kotak a={a} w={0.13} y={0.138} h={0.0012} c={EMAS[3]} r={RL + 0.0008} />
      <TeksL t="KENTAL & GURIH" a={a} y={0.129} d={0.0014} c={HIJAU[1]} />
      {/* ilustrasi mangkuk sup */}
      <Mangkuk a={a} y={0.089} frame={frame} />
      {/* tomat utuh & potongan di kiri-kanan mangkuk */}
      <Tomat a={a - 0.085 / RL} y={0.095} rad={0.019} seed={1} />
      <Tomat a={a - 0.058 / RL} y={0.083} rad={0.013} seed={2} />
      <Tomat a={a + 0.084 / RL} y={0.094} rad={0.018} seed={3} potong />
      <Tomat a={a + 0.06 / RL} y={0.081} rad={0.012} seed={4} />
      {/* daun seledri/basil */}
      {[[-0.1, 0.108, 0.8], [-0.072, 0.112, -0.5], [0.1, 0.11, -0.9], [0.07, 0.107, 0.6]].map(([x, y, r], i) => (
        <Bulat key={'dn' + i} a={a + x / RL} y={y} rad={0.008} sx={0.45} sy={1} rot={r} c={DAUN[i % 4]} z={0.0006} />
      ))}
      {/* berat bersih di pita bawah */}
      <TeksL t="BERAT BERSIH 400 G" a={a} y={LY0 + 0.0165} d={0.0017} c="#fff6dc" r={RL + 0.0014} />
    </group>
  );
};

/* mangkuk sup dari irisan-irisan lengkung (setengah elips) */
const Mangkuk = ({ a, y }) => {
  const W = 0.092, Hm = 0.03, N = 10;
  return (
    <group>
      {/* badan mangkuk putih-krem dengan pita biru */}
      {Array.from({ length: N }).map((_, i) => {
        const t0 = i / N, t1 = (i + 1) / N;
        const w = W * Math.sqrt(1 - Math.pow(1 - (t0 + t1) / 2, 2));
        const c = i === 6 || i === 7 ? '#2f66a8' : i % 2 ? '#f3f0e8' : '#ffffff';
        return <Kotak key={i} a={a} w={w} y={y - Hm + Hm * (t0 + t1) / 2} h={Hm / N + 0.0003} c={c} r={RL + 0.001} />;
      })}
      {/* kaki mangkuk */}
      <Kotak a={a} w={0.04} y={y - Hm - 0.003} h={0.006} c="#e3ded2" r={RL + 0.001} />
      {/* permukaan sup (elips merah-oranye) */}
      <Bulat a={a} y={y + 0.002} rad={0.046} sx={1} sy={0.13} c={MERAH[2]} z={0.0011} />
      <Bulat a={a} y={y + 0.003} rad={0.03} sx={1} sy={0.1} c="#ec6a3d" z={0.0017} />
      {/* krim & daun di atas sup */}
      <Bulat a={a - 0.008 / RL} y={y + 0.003} rad={0.007} sx={1} sy={0.35} c="#fff3df" z={0.0022} />
      <Bulat a={a + 0.012 / RL} y={y + 0.004} rad={0.004} sx={0.5} sy={1} rot={1.1} c={DAUN[0]} z={0.0024} />
      {/* uap tercetak (tiga lekuk titik-titik) */}
      {[-0.016, 0, 0.016].map((x, k) => (
        <group key={k}>
          {Array.from({ length: 7 }).map((_, i) => (
            <Bulat key={i} a={a + (x + Math.sin(i * 1.1 + k) * 0.003) / RL} y={y + 0.012 + i * 0.0035} rad={0.0016 - i * 0.00012}
              c={['#e9e2d2', '#ddd5c3', '#e4ddcc'][k]} z={0.0006} />
          ))}
        </group>
      ))}
    </group>
  );
};

/* tomat tercetak: badan + kilau + kelopak; 'potong' menampilkan irisan dengan biji */
const Tomat = ({ a, y, rad, seed, potong }) => (
  <group>
    <Bulat a={a} y={y} rad={rad} sx={1.08} c={MERAH[seed % 3]} z={0.0006} />
    {potong ? (
      <group>
        <Bulat a={a} y={y} rad={rad * 0.78} c="#ef6a4a" z={0.0012} />
        {Array.from({ length: 6 }).map((_, i) => {
          const t = (i / 6) * Math.PI * 2;
          return <Bulat key={i} a={a + Math.cos(t) * rad * 0.45 / RL} y={y + Math.sin(t) * rad * 0.45} rad={rad * 0.14} sx={0.7} c="#f7d27a" z={0.0018} rot={t} />;
        })}
        <Bulat a={a} y={y} rad={rad * 0.18} c="#f59a7a" z={0.0018} />
      </group>
    ) : (
      <group>
        <Bulat a={a - rad * 0.35 / RL} y={y + rad * 0.35} rad={rad * 0.22} sx={1.4} rot={0.6} c="#f7a38c" z={0.0013} />
        {Array.from({ length: 5 }).map((_, i) => {
          const t = (i / 5) * Math.PI * 2 + seed;
          return <Bulat key={i} a={a + Math.cos(t) * rad * 0.22 / RL} y={y + rad * 0.85 + Math.sin(t) * rad * 0.18} rad={rad * 0.22} sx={0.35} rot={t} c={DAUN[(i + seed) % 4]} z={0.0015} />;
        })}
      </group>
    )}
  </group>
);

/* sulur tomat kecil yang melingkari label di atas pita bawah */
const Sulur = () => {
  const N = 34;
  return (
    <group>
      {/* batang sulur (garis hijau berkelok dari tambalan pendek) */}
      {Array.from({ length: N * 3 }).map((_, i) => {
        const a = A_SAMB + 0.07 + i * ((Math.PI * 2 - 0.14) / (N * 3));
        const y = LY0 + 0.042 + Math.sin(i * 0.7) * 0.003;
        if (Math.abs(((a - A_MEREK + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.55) return null; // diselingi mangkuk
        return <Kotak key={'b' + i} a={a} w={0.0075} y={y} h={0.0013} c={DAUN[2]} r={RL + 0.0009} />;
      })}
      {Array.from({ length: N }).map((_, i) => {
        const a = A_SAMB + 0.12 + i * ((Math.PI * 2 - 0.24) / N);
        if (Math.abs(((a - A_MEREK + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.6) return null;
        const y = LY0 + 0.042 + Math.sin(i * 2.1) * 0.003;
        const jenis = Math.floor(acak(i + 70) * 3);
        return (
          <group key={'s' + i}>
            {jenis === 0 && <Bulat a={a} y={y + 0.006} rad={0.0055} c={MERAH[i % 3]} z={0.0006} />}
            {jenis === 0 && <Bulat a={a - 0.0015 / RL} y={y + 0.0078} rad={0.0013} c="#f7a38c" z={0.0012} />}
            {jenis !== 0 && <Bulat a={a} y={y + (jenis === 1 ? 0.005 : -0.004)} rad={0.0055} sx={0.42} rot={jenis === 1 ? 0.7 : -0.8} c={DAUN[(i + 1) % 4]} z={0.0006} />}
            {acak(i + 90) > 0.6 && <Bulat a={a + 0.009 / RL} y={y - 0.003} rad={0.0022} c="#f5d33f" z={0.0007} />}
          </group>
        );
      })}
    </group>
  );
};

/* kotak "BAIK DIGUNAKAN SEBELUM" dengan teks tanggal dot-matrix (props.teks) */
const PanelTanggal = ({ teks, aksen, tetap }) => {
  const a = A_TGL;
  const t = String(teks || '12-06-27');
  const lebar = 0.112;
  const d = Math.min(0.0026, (lebar - 0.012) / Math.max(1, t.length * 6 - 1));
  const yc = 0.17;
  return (
    <group>
      {/* bingkai aksen + bidang putih */}
      <Kotak a={a} w={lebar + 0.008} y={yc} h={0.104} c={aksen} tetap={tetap} r={RL + 0.0005} />
      <Kotak a={a} w={lebar} y={yc} h={0.096} c="#fefdf9" r={RL + 0.0009} />
      {/* judul */}
      <Kotak a={a} w={lebar} y={yc + 0.038} h={0.02} c={HIJAU[1]} r={RL + 0.0012} />
      <TeksL t="BAIK DIGUNAKAN" a={a} y={yc + 0.0415} d={0.00118} c="#ffffff" r={RL + 0.0018} />
      <TeksL t="SEBELUM:" a={a} y={yc + 0.032} d={0.00118} c="#ffffff" r={RL + 0.0018} />
      {/* garis putus-putus tempat cetak */}
      {Array.from({ length: 12 }).map((_, i) => (
        <Kotak key={'pt' + i} a={a + (-0.05 + i * 0.0091) / RL} w={0.005} y={yc + 0.019} h={0.0008} c={ABU[2]} r={RL + 0.0013} />
      ))}
      {/* tinta tanggal dot-matrix */}
      <TeksL t={t} a={a} y={yc + 0.003} d={d} mode="titik" c="#10141c" r={RL + 0.0014} />
      {/* kode produksi */}
      <TeksL t="KODE L2611 A" a={a} y={yc - 0.019} d={0.0011} mode="titik" c="#2a3142" r={RL + 0.0014} />
      {/* ikon penyimpanan: termometer + kepingan salju */}
      <group>
        <Kotak a={a - 0.044 / RL} w={0.003} y={yc - 0.034} h={0.014} c="#c9302c" r={RL + 0.0013} />
        <Bulat a={a - 0.044 / RL} y={yc - 0.042} rad={0.0035} c="#c9302c" z={0.0007} />
        {[0, 1, 2].map((k) => (
          <Di key={k} a={a + 0.044 / RL} y={yc - 0.037} r={RL + 0.0015}>
            <mesh rotation={[0, 0, (k * Math.PI) / 3]} userData={TIPIS}><boxGeometry args={[0.013, 0.0013, 0.0006]} /><M c="#2f7fc8" /></mesh>
          </Di>
        ))}
        <TeksL t="SIMPAN SEJUK" a={a} y={yc - 0.037} d={0.0007} c={ABU[3]} r={RL + 0.0014} />
      </group>
    </group>
  );
};

/* tabel informasi nilai gizi */
const BARIS_GIZI = [
  ['TAKARAN SAJI', '200 G'], ['ENERGI', '90 KKAL'], ['LEMAK', '2 G'], ['PROTEIN', '3 G'], ['KARBOHIDRAT', '15 G'], ['NATRIUM', '18%'],
];
const PanelGizi = () => {
  const a = A_GIZI;
  const L = 0.112;
  const yc = 0.17;
  return (
    <group>
      <Kotak a={a} w={L} y={yc} h={0.118} c="#ffffff" r={RL + 0.0005} />
      {/* bingkai */}
      <Kotak a={a} w={L} y={yc + 0.058} h={0.0018} c={TINTA} r={RL + 0.0009} />
      <Kotak a={a} w={L} y={yc - 0.058} h={0.0018} c={TINTA} r={RL + 0.0009} />
      <Tegak a={a - (L / 2) / RL} y={yc} h={0.118} w={0.0018} />
      <Tegak a={a + (L / 2) / RL} y={yc} h={0.118} w={0.0018} />
      <Kotak a={a} w={L - 0.003} y={yc + 0.045} h={0.022} c={TINTA} r={RL + 0.0009} />
      <TeksL t="INFORMASI" a={a} y={yc + 0.05} d={0.0013} c="#ffffff" r={RL + 0.0016} />
      <TeksL t="NILAI GIZI" a={a} y={yc + 0.04} d={0.0013} c="#ffffff" r={RL + 0.0016} />
      {BARIS_GIZI.map(([kiri, kanan], i) => {
        const y = yc + 0.024 - i * 0.0145;
        return (
          <group key={i}>
            <TeksL t={kiri} a={a - (L / 2 - 0.004) / RL} y={y} d={0.00095} rata="kiri" />
            <TeksL t={kanan} a={a + (L / 2 - 0.004) / RL} y={y} d={0.00095} rata="kanan" />
            <Kotak a={a} w={L - 0.006} y={y - 0.0072} h={i === 0 ? 0.0016 : 0.0007} c={i === 0 ? TINTA : ABU[2]} r={RL + 0.0009} />
          </group>
        );
      })}
      {/* komposisi */}
      <TeksL t="KOMPOSISI:" a={a - 0.05 / RL} y={0.096} d={0.001} rata="kiri" />
      <TulisanKecil a={a} y={0.088} lebar={0.104} baris={3} seed={21} />
    </group>
  );
};

/* kode batang + nomor izin + logo daur ulang */
const PanelKode = () => {
  const a = A_KODE;
  const batang = [];
  let x = -0.032, i = 0;
  while (x < 0.032) {
    const w = 0.0007 + Math.floor(acak(i + 100) * 3) * 0.0006;
    const panjang = i < 3 || i > 46 || (i > 22 && i < 26) ? 0.036 : 0.031;
    if (i % 2 === 0) batang.push(<Tegak key={i} a={a + (x + w / 2) / RL} y={0.168 - (0.036 - panjang) / 2} h={panjang} w={w} c="#111111" z={0.0011} />);
    x += w + 0.00035; i++;
  }
  return (
    <group>
      <Kotak a={a} w={0.078} y={0.162} h={0.058} c="#ffffff" r={RL + 0.0005} />
      {batang}
      <TeksL t="8 996001 234567" a={a} y={0.141} d={0.00078} c="#111111" />
      <TeksL t="MD 245131001234" a={a} y={0.12} d={0.001} />
      <TulisanKecil a={a} y={0.108} lebar={0.08} baris={3} seed={41} />
      {/* logo daur ulang logam (lingkaran panah) */}
      <Bulat a={a} y={0.218} rad={0.014} c="#e5efe5" z={0.0003} />
      {[0, 1, 2].map((k) => {
        const t = (k / 3) * Math.PI * 2;
        return (
          <Di key={k} a={a + Math.cos(t) * 0.0085 / RL} y={0.218 + Math.sin(t) * 0.0085} r={RL + 0.0012}>
            <mesh rotation={[0, 0, t + Math.PI / 2]} userData={TIPIS}><boxGeometry args={[0.009, 0.0022, 0.0006]} /><M c="#2e8b57" /></mesh>
          </Di>
        );
      })}
      <TeksL t="FE" a={a} y={0.218} d={0.0009} c="#2e8b57" r={RL + 0.0012} />
    </group>
  );
};

/* teks petunjuk & produsen di sisi belakang */
const PanelBelakang = () => (
  <group>
    <TeksL t="CARA PENYAJIAN" a={2.79} y={0.236} d={0.00085} c={HIJAU[1]} />
    {[0, 1, 2].map((k) => (
      <group key={k}>
        <Bulat a={2.82 - 0.024 / RL} y={0.215 - k * 0.022} rad={0.0042} c={HIJAU[2]} z={0.0003} />
        <TeksL t={String(k + 1)} a={2.82 - 0.024 / RL} y={0.215 - k * 0.022} d={0.0008} c="#ffffff" r={RL + 0.0016} />
        <TulisanKecil a={2.82 + 0.006 / RL} y={0.218 - k * 0.022} lebar={0.036} baris={2} seed={50 + k} />
      </group>
    ))}
    <TeksL t="PT DAPURKU" a={-2.72} y={0.236} d={0.001} c={HIJAU[1]} />
    <TulisanKecil a={-2.72} y={0.222} lebar={0.05} baris={7} seed={61} />
    {/* lencana "OK" bulat */}
    <Bulat a={-2.72} y={0.152} rad={0.012} c="#2e8b57" z={0.0003} />
    <Bulat a={-2.72} y={0.152} rad={0.0095} c="#ffffff" z={0.0008} />
    <TeksL t="OK" a={-2.72} y={0.152} d={0.0011} c="#2e8b57" r={RL + 0.0022} />
    {/* sedikit ilustrasi tomat kecil di area belakang */}
    <Tomat a={2.8} y={0.135} rad={0.011} seed={5} />
    <Tomat a={1.38} y={0.2} rad={0.008} seed={6} />
    <Tomat a={-1.42} y={0.115} rad={0.008} seed={7} potong />
  </group>
);

/* motif latar cetak samar (titik daun & tomat mini berselang) di area krem yang kosong */
const beda = (a, b) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
const ZONA = [
  { a: A_MEREK, da: 0.92, y0: 0.06, y1: 0.27 },
  { a: A_TGL, da: 0.56, y0: 0.112, y1: 0.228 },
  { a: A_GIZI, da: 0.53, y0: 0.08, y1: 0.236 },
  { a: A_KODE, da: 0.38, y0: 0.1, y1: 0.235 },
  { a: 2.82, da: 0.34, y0: 0.12, y1: 0.245 },
  { a: -2.72, da: 0.3, y0: 0.13, y1: 0.245 },
  { a: A_SAMB, da: 0.07, y0: 0, y1: 1 },
  { a: 1.38, da: 0.1, y0: 0.185, y1: 0.215 },
  { a: -1.42, da: 0.1, y0: 0.1, y1: 0.13 },
  { a: 2.8, da: 0.12, y0: 0.115, y1: 0.155 },
];
const Motif = () => {
  const titik = useMemo(() => {
    const h = [];
    for (let j = 0; j < 9; j++) {
      const y = 0.088 + j * 0.0205;
      for (let i = 0; i < 48; i++) {
        const a = (i + (j % 2) * 0.5) * (Math.PI * 2 / 48);
        if (ZONA.some((z) => beda(a, z.a) < z.da && y > z.y0 - 0.006 && y < z.y1 + 0.006)) continue;
        h.push({ a, y, k: `${i}-${j}`, n: (i * 7 + j * 3) % 5 });
      }
    }
    return h;
  }, []);
  return (
    <group>
      {titik.map((p) => (p.n === 0
        ? <Bulat key={p.k} a={p.a} y={p.y} rad={0.0032} c="#eab89c" z={0.0002} />
        : <Bulat key={p.k} a={p.a} y={p.y} rad={0.0034} sx={0.45} rot={p.n * 0.9} c={['#d3dcae', '#cbd6a4', '#dcd6ad', '#d0dbb2'][p.n - 1]} z={0.0002} />))}
    </group>
  );
};

/* noda & keausan kecil di label */
const Noda = () => (
  <group>
    {/* noda sup kering kecil */}
    {[[1.25, 0.07, 0.006], [1.3, 0.064, 0.0025], [-2.4, 0.1, 0.004]].map(([a, y, r], i) => (
      <Bulat key={i} a={a} y={y} rad={r} sx={1.3} c={['#d9a27c', '#cf946c', '#e0b593'][i]} z={0.0012} />
    ))}
    {/* lecet putih di pita bawah dekat alas */}
    {Array.from({ length: 6 }).map((_, i) => (
      <Kotak key={'lc' + i} a={acak(i + 200) * Math.PI * 2} w={0.004 + acak(i + 210) * 0.008} y={LY0 + 0.003 + acak(i + 220) * 0.004}
        h={0.0012} c={KERTAS[1]} r={RL + 0.0013} />
    ))}
  </group>
);

/* ================= KOMPONEN UTAMA ================= */
export default function KalengMakanan(props) {
  const frame = props.frame || 0;
  const warnaProp = rapikanWarna(props.warna);
  const tetap = !!warnaProp;
  const aksen = warnaProp || HIJAU[0];
  // dibawa/dipindah: bergoyang & terangkat sedikit; diam: tenang
  const goyang = props.bergerak ? Math.sin(frame / 6) * 0.06 : 0;
  const angkat = props.bergerak ? Math.abs(Math.sin(frame / 6)) * 0.02 : 0;
  // kilau berjalan mengelilingi bibir kaleng
  const sudutKilau = frame * 0.06;
  const kuatKilau = 0.35 + 0.25 * Math.sin(frame / 11);
  const denyut = (frame % 36) / 36;

  return (
    <group>
      {/* bayangan kontak */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0012, 0]} userData={{ tetapMaterial: true }}>
        <circleGeometry args={[RS * 1.12, 48]} /><meshBasicMaterial color="#000000" transparent opacity={0.18} depthWrite={false} />
      </mesh>
      {tetap && (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} userData={{ tetapMaterial: true }}>
            <ringGeometry args={[RS * 1.2, RS * 1.3, 56]} /><meshBasicMaterial color={aksen} transparent opacity={0.85} toneMapped={false} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0025, 0]} scale={1 + denyut * 0.5} userData={{ tetapMaterial: true }}>
            <ringGeometry args={[RS * 1.25, RS * 1.3, 56]} /><meshBasicMaterial color={aksen} transparent opacity={0.6 * (1 - denyut)} toneMapped={false} depthWrite={false} />
          </mesh>
        </group>
      )}

      <group position={[0, angkat, 0]} rotation={[goyang * 0.4, 0, goyang]}>
        {/* bentuk utama & bentuk kedua: badan, sambungan, tutup */}
        <BadanLogam />
        <Tutup teks={props.teks} frame={frame} />
        {/* label kertas melingkar & isinya */}
        <LabelDasar aksen={aksen} tetap={tetap} />
        <PanelMerek frame={frame} />
        <Sulur />
        <PanelTanggal teks={props.teks} aksen={aksen} tetap={tetap} />
        <PanelGizi />
        <PanelKode />
        <PanelBelakang />
        <Motif />
        <Noda />
        {/* kilau berjalan di bibir atas */}
        <mesh position={[0, H - 0.004, 0]} rotation={[Math.PI / 2, 0, sudutKilau]} userData={{ tetapMaterial: true }}>
          <torusGeometry args={[RS + 0.0006, 0.0014, 6, 32, 0.7]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={klem(kuatKilau, 0, 1)} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
