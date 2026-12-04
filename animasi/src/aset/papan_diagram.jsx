import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Papan diagram cetak biru melayang ±1,5 x 1 m (dua sisi).
 *
 * Acuan benda nyata:
 *  - lembar gambar teknik ukuran A0 (1189 x 841 mm) cetak biru: kertas biru dengan garis putih, bekas lipatan (dilipat ke A4),
 *    garis tepi ganda + penanda zona (1-8 / A-F), blok judul ISO 7200 di kanan bawah (logo, judul, skala, no. gambar, QR),
 *    tabel revisi di kanan atas, simbol proyeksi sudut pertama, batang skala, catatan, garis bantu kisi samar
 *  - isi gambar: tampak depan flens pompa (lingkaran baut, garis sumbu titik-garis, garis potong A-A),
 *    potongan A-A dengan arsiran 45°, garis ukur + panah, dan diagram alir pemeriksaan (kotak, belah ketupat, terminator)
 *  - coretan revisi tinta merah, catatan tempel kuning + selotip, cap tinta "LULUS QC"/"K3 AMAN", bekas gelas kopi, noda pudar
 *  - dipasang di bingkai pajang aluminium ("snap frame") tebal yang dicat warna kode: hijau = kualitas (mutu), merah = keamanan (K3);
 *    siku pengunci di sudut, sekrup, karet perapat, medali ikon (centang / segitiga peringatan), pelat inventaris
 *  - garis ukur teknik 3D di tepi luar (1500 / 1000) dengan garis bantu & mata panah
 *  - "melayang": dua pod pemancar di bawah bingkai + proyektor bundar di lantai yang memancarkan kipas cahaya tipis & partikel naik
 *
 * Arah: muka papan menghadap +X (dibangun menghadap +Z lalu diputar 90°). Kedua muka bergambar (sisi belakang terbaca normal).
 * Alas proyektor di y = 0, papan melayang di y ≈ 0,62 - 1,62 m.
 * Props: warna → warna bingkai & aksen ('hijau'/'kualitas' atau 'merah'/'keamanan' atau hex). judul → ganti judul besar.
 * Gerak: papan naik-turun & sedikit miring, garis pindai menyapu lembar, cincin pemancar berdenyut, partikel naik, LED berkedip,
 *        lingkaran coretan merah berdenyut.
 */
export const meta = {
  nama: 'papan_diagram',
  jenis: 'properti',
  keterangan: 'panel cetak biru melayang 1,5x1 m dua sisi: bingkai tebal berwarna (hijau kualitas / merah keamanan), judul besar, gambar teknik flens + diagram alir, garis ukur di tepi, proyektor lantai',
  ukuran: 1.75,
};

/* ---------- ukuran (meter) ---------- */
const PW = 1.5;             // lebar luar bingkai
const PH = 1.0;             // tinggi luar bingkai
const FW = 0.055;           // lebar profil bingkai
const FD = 0.06;            // tebal bingkai
const BT = 0.008;           // bevel
const OX = PW / 2 - FW;     // setengah lebar bukaan (0,695)
const OY = PH / 2 - FW;     // setengah tinggi bukaan (0,445)
const YB = 0.62;            // tepi bawah bingkai
const YC = YB + PH / 2;     // pusat papan
const ZS = 0.013;           // pusat lembar kertas
const ZP = 0.0142;          // lapisan cetak
const ZO = 0.0152;          // tempelan di atas cetak
const ZF = FD / 2;          // muka bingkai

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const pilih = (arr, i) => arr[Math.floor(acak(i) * arr.length) % arr.length];

/* ---------- nada warna ---------- */
const BIRU = ['#1d5fae', '#1a58a3', '#2166b6', '#18529a', '#1f62b0', '#235fa8'];
const KISI = '#2c6dbb';
const LIPAT = '#4580c6';
const TINTA = '#eaf4ff';
const TINTA_E = '#b9d6ff';
const LOGAM = ['#3a4048', '#2f343b', '#474e57', '#565e68'];
const KROM = ['#d3d8de', '#b3b9c0', '#e6e9ec', '#9ea5ad'];
const KARET = '#1a1f27';
const MERAH_TINTA = '#ff3b30';

const NAMA_WARNA = {
  hijau: '#1fb24a', green: '#1fb24a', kualitas: '#1fb24a', mutu: '#1fb24a', qc: '#1fb24a',
  merah: '#e2302a', red: '#e2302a', keamanan: '#e2302a', k3: '#e2302a', bahaya: '#e2302a',
  biru: '#1f6fd1', blue: '#1f6fd1', kuning: '#f2c21b', yellow: '#f2c21b', oranye: '#ff8a1a', jingga: '#ff8a1a', ungu: '#8e44ad',
};
const rapikanWarna = (w) => (w ? NAMA_WARNA[String(w).toLowerCase()] || w : null);
const nada = (hex, dl, ds = 0) => '#' + new THREE.Color(hex).offsetHSL(0, ds, dl).getHexString();

/* ---------- material ---------- */
const M = ({ c, r = 0.6, m = 0, e, ei = 0.4, op, dw, sisi }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={dw ?? (op == null || op > 0.6)}
    side={sisi ? THREE.DoubleSide : THREE.FrontSide} />
);
const Tinta = () => <M c={TINTA} r={0.9} e={TINTA_E} ei={0.35} />;
const TIPIS = { garisTipis: 0 };
const TETAP = { tetapMaterial: true, garisTipis: 0 };

/* ---------- primitif cetak di bidang XY (menghadap +Z) ---------- */
const Garis = ({ a, b, w = 0.0016, z = ZP, c, e, ei, ud, op }) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z]} rotation={[0, 0, Math.atan2(dy, dx)]} userData={ud || TIPIS}>
      <boxGeometry args={[Math.hypot(dx, dy) + w * 0.5, w, 0.0006]} />
      {c ? <M c={c} r={0.8} e={e} ei={ei ?? 0.3} op={op} /> : <Tinta />}
    </mesh>
  );
};
const Poligaris = ({ pts, tutup, ...rest }) => (
  <group>
    {pts.map((p, i) => {
      if (i === pts.length - 1 && !tutup) return null;
      const q = pts[(i + 1) % pts.length];
      return <Garis key={i} a={p} b={q} {...rest} />;
    })}
  </group>
);
/* garis berpola (putus-putus / sumbu titik-garis) */
const potongPola = (a, b, pola) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  const hasil = [];
  let t = 0, k = 0;
  while (t < L) {
    const p = pola[k % pola.length];
    if (k % 2 === 0) {
      const t1 = Math.min(L, t + p);
      hasil.push([[a[0] + ux * t, a[1] + uy * t], [a[0] + ux * t1, a[1] + uy * t1]]);
    }
    t += p; k++;
  }
  return hasil;
};
const POLA_SUMBU = [0.022, 0.004, 0.003, 0.004];
const POLA_PUTUS = [0.009, 0.005];
const Pola = ({ a, b, pola = POLA_PUTUS, ...rest }) => (
  <group>{potongPola(a, b, pola).map(([p, q], i) => <Garis key={i} a={p} b={q} {...rest} />)}</group>
);
const Lingkar = ({ x, y, r, w = 0.0016, arc = Math.PI * 2, mulai = 0, z = ZP, c, e, ud, sx = 1, sy = 1, op }) => (
  <mesh position={[x, y, z]} rotation={[0, 0, mulai]} scale={[sx, sy, 0.4]} userData={ud || TIPIS}>
    <torusGeometry args={[r, w / 2, 4, Math.max(24, Math.round(r * 420)), arc]} />
    {c ? <M c={c} r={0.8} e={e} ei={0.3} op={op} /> : <Tinta />}
  </mesh>
);
const LingkarPutus = ({ x, y, r, n = 24, isi = 0.62, ...rest }) => (
  <group>
    {Array.from({ length: n }, (_, i) => (
      <Lingkar key={i} x={x} y={y} r={r} arc={(Math.PI * 2 * isi) / n} mulai={(Math.PI * 2 * i) / n} {...rest} />
    ))}
  </group>
);
/* mata panah datar; ujung di tip, menunjuk ke sudut */
const Panah = ({ tip, sudut, len = 0.016, lebar = 0.0055, z = ZP, c, ud }) => (
  <mesh position={[tip[0] - Math.cos(sudut) * len / 2, tip[1] - Math.sin(sudut) * len / 2, z]}
    rotation={[0, 0, sudut - Math.PI / 2]} scale={[1, 1, 0.12]} userData={ud || TIPIS}>
    <coneGeometry args={[lebar, len, 3]} />
    {c ? <M c={c} r={0.8} /> : <Tinta />}
  </mesh>
);
const Kotak = ({ x, y, w, h, ...rest }) => (
  <Poligaris tutup pts={[[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]} {...rest} />
);
const Isi = ({ x, y, w, h, z = ZP, c, ud, rot = 0 }) => (
  <mesh position={[x, y, z]} rotation={[0, 0, rot]} userData={ud || TIPIS}>
    <boxGeometry args={[w, h, 0.0006]} />
    {c ? <M c={c} r={0.8} /> : <Tinta />}
  </mesh>
);

/* ---------- huruf 5x7 ---------- */
const HURUF = {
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
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  'Ø': ['01111', '10011', '10101', '10101', '10101', '11001', '11110'],
};
const lebarTeks = (t, d) => String(t).length * 6 * d - d;
const Teks = ({ t, x = 0, y = 0, z = ZP, d = 0.003, rata = 'tengah', tebal = 0.0006, c, e, ei = 0.35, ud, rot = 0, r = 0.85 }) => {
  const isi = useMemo(() => {
    const kar = String(t).toUpperCase().split('');
    const total = lebarTeks(t, d);
    const x0 = rata === 'tengah' ? -total / 2 : rata === 'kanan' ? -total : 0;
    const hasil = [];
    kar.forEach((ch, ci) => {
      const g = HURUF[ch];
      if (!g) return;
      const xc = x0 + ci * 6 * d;
      g.forEach((baris, rr) => {
        let k = 0;
        while (k < 5) {
          if (baris[k] === '1') {
            let j = k; while (j < 5 && baris[j] === '1') j++;
            hasil.push({ x: xc + ((k + j) / 2) * d, y: (3 - rr) * d, w: (j - k) * d, k: `${ci}-${rr}-${k}` });
            k = j;
          } else k++;
        }
      });
    });
    return hasil;
  }, [t, d, rata]);
  return (
    <group position={[x, y, z]} rotation={[0, 0, rot]}>
      {isi.map((h) => (
        <mesh key={h.k} position={[h.x, h.y, 0]} userData={ud || TIPIS}>
          <boxGeometry args={[h.w * 0.97, d * 0.94, tebal]} />
          {c ? <M c={c} r={r} e={e} ei={ei} /> : <Tinta />}
        </mesh>
      ))}
    </group>
  );
};
/* baris tulisan kecil tak terbaca */
const Coretan = ({ x, y, lebar, baris, jarak = 0.006, seed = 0, tebal = 0.0016, c, ud }) => (
  <group>
    {Array.from({ length: baris }, (_, i) => {
      const L = lebar * (i === baris - 1 ? 0.35 + acak(seed + i) * 0.3 : 0.75 + acak(seed + i) * 0.25);
      return <Isi key={i} x={x + L / 2} y={y - i * jarak} w={L} h={tebal} c={c} ud={ud} />;
    })}
  </group>
);

/* ---------- garis ukur pada gambar ---------- */
const UkurH = ({ x0, x1, y, ref0, ref1 = ref0, teks, d = 0.0026 }) => {
  const s0 = Math.sign(y - ref0) || 1, s1 = Math.sign(y - ref1) || 1;
  return (
    <group>
      <Garis a={[x0, ref0 + s0 * 0.005]} b={[x0, y + s0 * 0.009]} w={0.0011} />
      <Garis a={[x1, ref1 + s1 * 0.005]} b={[x1, y + s1 * 0.009]} w={0.0011} />
      <Garis a={[x0, y]} b={[x1, y]} w={0.0011} />
      <Panah tip={[x0, y]} sudut={Math.PI} />
      <Panah tip={[x1, y]} sudut={0} />
      <Teks t={teks} x={(x0 + x1) / 2} y={y + 0.005 + 3.5 * d} d={d} />
    </group>
  );
};
const UkurV = ({ y0, y1, x, ref, teks, d = 0.0026, kiri }) => {
  const s = Math.sign(x - ref) || 1;
  return (
    <group>
      <Garis a={[ref + s * 0.005, y0]} b={[x + s * 0.009, y0]} w={0.0011} />
      <Garis a={[ref + s * 0.005, y1]} b={[x + s * 0.009, y1]} w={0.0011} />
      <Garis a={[x, y0]} b={[x, y1]} w={0.0011} />
      <Panah tip={[x, y0]} sudut={-Math.PI / 2} />
      <Panah tip={[x, y1]} sudut={Math.PI / 2} />
      <Teks t={teks} x={x + (kiri ? -1 : 1) * (0.005 + 3.5 * d)} y={(y0 + y1) / 2} d={d} rot={Math.PI / 2} />
    </group>
  );
};

/* ---------- data gambar (dihitung sekali) ---------- */
const V1 = [-0.4, -0.06];               // pusat tampak depan flens
const R1 = 0.15, RH = 0.085, RB = 0.035, RBC = 0.118, RL = 0.012;
const LUBANG = Array.from({ length: 6 }, (_, i) => {
  const a = ((30 + i * 60) * Math.PI) / 180;
  return [V1[0] + Math.cos(a) * RBC, V1[1] + Math.sin(a) * RBC];
});

/* arsiran 45° di dalam persegi */
const arsir = (x0, y0, x1, y1, jarak = 0.009) => {
  const seg = [];
  for (let c = y0 - x1; c <= y1 - x0; c += jarak) {
    const xa = Math.max(x0, y0 - c), xb = Math.min(x1, y1 - c);
    if (xb - xa > 0.002) seg.push([[xa, xa + c], [xb, xb + c]]);
  }
  return seg;
};
const ARSIR = [
  ...arsir(-0.13, -0.025, -0.1, 0.09), ...arsir(-0.1, -0.025, -0.02, 0.025),
  ...arsir(-0.13, -0.21, -0.1, -0.095), ...arsir(-0.1, -0.145, -0.02, -0.095),
];
const PROFIL_ATAS = [[-0.13, -0.025], [-0.13, 0.09], [-0.1, 0.09], [-0.1, 0.025], [-0.02, 0.025], [-0.02, -0.025]];
const PROFIL_BAWAH = [[-0.13, -0.095], [-0.13, -0.21], [-0.1, -0.21], [-0.1, -0.145], [-0.02, -0.145], [-0.02, -0.095]];

/* kode QR fiktif 9x9 */
const QR = (() => {
  const n = 9, sel = [];
  const pencari = (r, c) => (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    let on;
    if (pencari(r, c)) on = true;   // kotak penanda posisi di tiga sudut
    else on = acak(r * 9 + c + 300) > 0.5;
    if (on) sel.push([r, c]);
  }
  return sel;
})();

/* lipatan lembar: 6 kolom x 4 baris */
const KOLOM = 6, BARIS = 4;
const UBIN = Array.from({ length: KOLOM * BARIS }, (_, i) => {
  const c = i % KOLOM, r = Math.floor(i / KOLOM);
  const w = (2 * OX) / KOLOM, h = (2 * OY) / BARIS;
  return { x: -OX + w * (c + 0.5), y: -OY + h * (r + 0.5), w, h, warna: pilih(BIRU, i + 11), dz: acak(i + 50) * 0.0003 };
});
const NODA = Array.from({ length: 7 }, (_, i) => ({
  x: -0.6 + acak(i + 700) * 1.2, y: -0.38 + acak(i + 720) * 0.7, r: 0.03 + acak(i + 740) * 0.05,
  sx: 0.7 + acak(i + 760) * 0.8, c: i % 2 ? '#2a6dbb' : '#1b54a0',
}));

/* ================= LEMBAR CETAK BIRU (satu muka) ================= */
const Lembar = () => (
  <group>
    {/* ubin lipatan dengan nada biru bervariasi */}
    {UBIN.map((u, i) => (
      <mesh key={'u' + i} position={[u.x, u.y, ZS + u.dz]} userData={TIPIS}>
        <boxGeometry args={[u.w - 0.0008, u.h - 0.0008, 0.001]} />
        <M c={u.warna} r={0.95} />
      </mesh>
    ))}
    {/* garis lipatan */}
    {Array.from({ length: KOLOM - 1 }, (_, i) => {
      const x = -OX + ((2 * OX) / KOLOM) * (i + 1);
      return <Garis key={'lv' + i} a={[x, -OY]} b={[x, OY]} w={0.0022} z={ZS + 0.0007} c={LIPAT} />;
    })}
    {Array.from({ length: BARIS - 1 }, (_, i) => {
      const y = -OY + ((2 * OY) / BARIS) * (i + 1);
      return <Garis key={'lh' + i} a={[-OX, y]} b={[OX, y]} w={0.0022} z={ZS + 0.0007} c={LIPAT} />;
    })}
    {/* kisi bantu samar tiap 5 cm */}
    {Array.from({ length: 27 }, (_, i) => {
      const x = -0.65 + i * 0.05;
      return <Garis key={'kv' + i} a={[x, -0.405]} b={[x, 0.405]} w={0.0007} z={ZS + 0.0008} c={KISI} />;
    })}
    {Array.from({ length: 17 }, (_, i) => {
      const y = -0.4 + i * 0.05;
      return <Garis key={'kh' + i} a={[-0.655, y]} b={[0.655, y]} w={0.0007} z={ZS + 0.0008} c={KISI} />;
    })}
    {/* noda pudar (kertas cetak biru memudar tak rata) */}
    {NODA.map((n, i) => (
      <mesh key={'nd' + i} position={[n.x, n.y, ZS + 0.00075]} rotation={[Math.PI / 2, 0, 0]} scale={[n.sx, 1, 1]} userData={TIPIS}>
        <cylinderGeometry args={[n.r, n.r, 0.0002, 28]} />
        <M c={n.c} r={0.95} op={0.55} />
      </mesh>
    ))}
  </group>
);

/* ================= TEPI GAMBAR, ZONA & PENGGARIS ================= */
const Tepi = () => {
  const zx = 8, zy = 6;
  const lx = (2 * 0.655) / zx, ly = (2 * 0.405) / zy;
  return (
    <group>
      {/* garis tepi dalam tebal */}
      <Poligaris tutup w={0.0042} pts={[[-0.655, -0.405], [0.655, -0.405], [0.655, 0.405], [-0.655, 0.405]]} />
      {/* garis tepi luar tipis */}
      <Poligaris tutup w={0.0015} pts={[[-0.673, -0.423], [0.673, -0.423], [0.673, 0.423], [-0.673, 0.423]]} />
      {/* penanda zona angka (atas & bawah) */}
      {Array.from({ length: zx }, (_, i) => {
        const x = -0.655 + lx * (i + 0.5);
        return (
          <group key={'zx' + i}>
            {i > 0 ? <Garis a={[-0.655 + lx * i, 0.405]} b={[-0.655 + lx * i, 0.423]} w={0.0012} /> : null}
            {i > 0 ? <Garis a={[-0.655 + lx * i, -0.405]} b={[-0.655 + lx * i, -0.423]} w={0.0012} /> : null}
            <Teks t={String(i + 1)} x={x} y={0.414} d={0.0019} />
            <Teks t={String(i + 1)} x={x} y={-0.414} d={0.0019} />
          </group>
        );
      })}
      {/* penanda zona huruf (kiri & kanan) */}
      {Array.from({ length: zy }, (_, i) => {
        const y = 0.405 - ly * (i + 0.5);
        const h = 'ABCDEF'[i];
        return (
          <group key={'zy' + i}>
            {i > 0 ? <Garis a={[-0.655, 0.405 - ly * i]} b={[-0.673, 0.405 - ly * i]} w={0.0012} /> : null}
            {i > 0 ? <Garis a={[0.655, 0.405 - ly * i]} b={[0.673, 0.405 - ly * i]} w={0.0012} /> : null}
            <Teks t={h} x={-0.664} y={y} d={0.0019} />
            <Teks t={h} x={0.664} y={y} d={0.0019} />
          </group>
        );
      })}
      {/* tanda pusat (segitiga di tengah tiap sisi) */}
      <Panah tip={[0, 0.405]} sudut={-Math.PI / 2} len={0.014} lebar={0.006} />
      <Panah tip={[0, -0.405]} sudut={Math.PI / 2} len={0.014} lebar={0.006} />
      <Panah tip={[-0.655, 0]} sudut={0} len={0.014} lebar={0.006} />
      <Panah tip={[0.655, 0]} sudut={Math.PI} len={0.014} lebar={0.006} />
      {/* penggaris mm di tepi bawah & kiri (di luar garis tepi) */}
      {Array.from({ length: 135 }, (_, i) => {
        const x = -0.67 + i * 0.01;
        const p = i % 10 === 0 ? 0.013 : i % 5 === 0 ? 0.009 : 0.005;
        return <Garis key={'pb' + i} a={[x, -OY]} b={[x, -OY + p]} w={0.0009} />;
      })}
      {Array.from({ length: 85 }, (_, i) => {
        const y = -0.42 + i * 0.01;
        const p = i % 10 === 0 ? 0.013 : i % 5 === 0 ? 0.009 : 0.005;
        return <Garis key={'pk' + i} a={[-OX, y]} b={[-OX + p, y]} w={0.0009} />;
      })}
      {/* penggaris cm di tepi atas & kanan */}
      {Array.from({ length: 68 }, (_, i) => {
        const x = -0.67 + i * 0.02;
        return <Garis key={'pa' + i} a={[x, OY]} b={[x, OY - (i % 5 === 0 ? 0.012 : 0.006)]} w={0.0009} />;
      })}
      {Array.from({ length: 43 }, (_, i) => {
        const y = -0.42 + i * 0.02;
        return <Garis key={'pn' + i} a={[OX, y]} b={[OX - (i % 5 === 0 ? 0.012 : 0.006), y]} w={0.0009} />;
      })}
    </group>
  );
};

/* ================= JUDUL ================= */
const Judul = ({ judul, sub, warna }) => {
  const dJ = Math.min(0.011, 0.78 / (String(judul).length * 6));
  return (
    <group>
      {/* batang aksen warna kode di kiri judul */}
      <mesh position={[-0.641, 0.338, ZP]} userData={TETAP}>
        <boxGeometry args={[0.012, 0.09, 0.0012]} />
        <M c={warna} r={0.5} e={warna} ei={0.35} />
      </mesh>
      {/* bayangan judul (garis tebal bergeser) lalu judul */}
      <Teks t={judul} x={-0.627} y={0.3365} z={ZP - 0.0002} d={dJ} rata="kiri" c="#123f78" />
      <Teks t={judul} x={-0.63} y={0.34} d={dJ} rata="kiri" tebal={0.0012} />
      <Teks t={sub} x={-0.63} y={0.283} d={0.0034} rata="kiri" />
      <Garis a={[-0.63, 0.263]} b={[0.2, 0.263]} w={0.004} />
      <Garis a={[-0.63, 0.255]} b={[0.12, 0.255]} w={0.0012} />
      {/* nomor dokumen di ujung garis */}
      <Teks t="DOK. LT-0427" x={0.2} y={0.248} d={0.0016} rata="kanan" />
    </group>
  );
};

/* ================= TAMPAK DEPAN FLENS ================= */
const TampakDepan = () => (
  <group>
    <Lingkar x={V1[0]} y={V1[1]} r={R1} w={0.0034} />
    <Lingkar x={V1[0]} y={V1[1]} r={R1 - 0.008} w={0.0012} />
    <Lingkar x={V1[0]} y={V1[1]} r={RH} w={0.0028} />
    <Lingkar x={V1[0]} y={V1[1]} r={RB} w={0.0032} />
    <LingkarPutus x={V1[0]} y={V1[1]} r={RBC} n={30} w={0.0011} />
    {/* alur pasak di lubang poros */}
    <Poligaris w={0.0028} pts={[[V1[0] - 0.008, V1[1] + RB - 0.001], [V1[0] - 0.008, V1[1] + RB + 0.012], [V1[0] + 0.008, V1[1] + RB + 0.012], [V1[0] + 0.008, V1[1] + RB - 0.001]]} />
    {/* lubang baut + sumbu kecil */}
    {LUBANG.map(([x, y], i) => (
      <group key={'lb' + i}>
        <Lingkar x={x} y={y} r={RL} w={0.0026} />
        <Garis a={[x - 0.018, y]} b={[x + 0.018, y]} w={0.0008} />
        <Garis a={[x, y - 0.018]} b={[x, y + 0.018]} w={0.0008} />
      </group>
    ))}
    {/* garis sumbu titik-garis */}
    <Pola a={[V1[0] - 0.18, V1[1]]} b={[V1[0] + 0.18, V1[1]]} pola={POLA_SUMBU} w={0.0009} />
    <Pola a={[V1[0], V1[1] - 0.175]} b={[V1[0], V1[1] + 0.19]} pola={POLA_SUMBU} w={0.0009} />
    {/* garis potong A-A */}
    {[1, -1].map((s) => (
      <group key={'aa' + s}>
        <Garis a={[V1[0], V1[1] + s * 0.165]} b={[V1[0], V1[1] + s * 0.19]} w={0.0045} />
        <Garis a={[V1[0], V1[1] + s * 0.19]} b={[V1[0] + 0.03, V1[1] + s * 0.19]} w={0.0013} />
        <Panah tip={[V1[0] + 0.038, V1[1] + s * 0.19]} sudut={0} len={0.014} lebar={0.006} />
        <Teks t="A" x={V1[0] + 0.05} y={V1[1] + s * 0.19} d={0.003} />
      </group>
    ))}
    {/* keterangan diameter luar */}
    <Garis a={[V1[0] + Math.cos(-0.7) * R1, V1[1] + Math.sin(-0.7) * R1]} b={[-0.247, -0.195]} w={0.0011} />
    <Garis a={[-0.247, -0.195]} b={[-0.185, -0.195]} w={0.0011} />
    <Panah tip={[V1[0] + Math.cos(-0.7) * R1, V1[1] + Math.sin(-0.7) * R1]} sudut={Math.PI - 0.7} />
    <Teks t="Ø300" x={-0.216} y={-0.184} d={0.0024} />
    {/* keterangan lubang baut */}
    <Garis a={LUBANG[2]} b={[-0.56, 0.06]} w={0.0011} />
    <Garis a={[-0.56, 0.06]} b={[-0.625, 0.06]} w={0.0011} />
    <Panah tip={[LUBANG[2][0] - 0.008, LUBANG[2][1] + 0.006]} sudut={Math.atan2(LUBANG[2][1] - 0.06, LUBANG[2][0] + 0.56)} len={0.012} lebar={0.0045} />
    <Teks t="6X Ø24" x={-0.592} y={0.071} d={0.002} />
    {/* ukuran mendatar */}
    <UkurH x0={V1[0] - R1} x1={V1[0] + R1} y={-0.245} ref0={V1[1]} teks="300" />
    {/* label tampak */}
    <Teks t="TAMPAK DEPAN" x={V1[0]} y={-0.287} d={0.003} />
    <Garis a={[V1[0] - 0.072, -0.302]} b={[V1[0] + 0.072, -0.302]} w={0.0016} />
    <Teks t="SKALA 1:5" x={V1[0]} y={-0.315} d={0.0018} />
  </group>
);

/* ================= POTONGAN A-A ================= */
const Potongan = () => (
  <group>
    {ARSIR.map(([a, b], i) => <Garis key={'ar' + i} a={a} b={b} w={0.0008} />)}
    <Poligaris tutup pts={PROFIL_ATAS} w={0.003} />
    <Poligaris tutup pts={PROFIL_BAWAH} w={0.003} />
    {/* lubang baut tersembunyi (putus-putus) */}
    {[1, -1].map((s) => (
      <group key={'hb' + s}>
        <Pola a={[-0.13, -0.06 + s * (RBC - RL)]} b={[-0.1, -0.06 + s * (RBC - RL)]} w={0.0009} />
        <Pola a={[-0.13, -0.06 + s * (RBC + RL)]} b={[-0.1, -0.06 + s * (RBC + RL)]} w={0.0009} />
        <Pola a={[-0.14, -0.06 + s * RBC]} b={[-0.09, -0.06 + s * RBC]} pola={POLA_SUMBU} w={0.0008} />
      </group>
    ))}
    {/* tepi bevel (chamfer) */}
    <Garis a={[-0.13, 0.084]} b={[-0.124, 0.09]} w={0.0014} />
    <Garis a={[-0.13, -0.204]} b={[-0.124, -0.21]} w={0.0014} />
    <Pola a={[-0.15, -0.06]} b={[0.0, -0.06]} pola={POLA_SUMBU} w={0.0009} />
    <UkurH x0={-0.13} x1={-0.02} y={0.125} ref0={0.09} ref1={0.025} teks="110" />
    <UkurV y0={-0.145} y1={0.025} x={0.03} ref={-0.02} teks="Ø170" />
    <UkurV y0={-0.21} y1={0.09} x={-0.165} ref={-0.13} teks="Ø300" kiri />
    <Teks t="POTONGAN A-A" x={-0.075} y={-0.287} d={0.003} />
    <Garis a={[-0.075 - 0.072, -0.302]} b={[-0.075 + 0.072, -0.302]} w={0.0016} />
    <Teks t="SKALA 1:5" x={-0.075} y={-0.315} d={0.0018} />
  </group>
);

/* ================= DIAGRAM ALIR ================= */
const FX = 0.43;
const DiagramAlir = ({ label, warna }) => {
  const dk = 0.055;
  return (
    <group>
      <Teks t="DIAGRAM ALIR" x={FX} y={0.243} d={0.0022} />
      {/* kotak awal */}
      <Poligaris tutup w={0.0026} pts={[[FX - 0.075, 0.1775], [FX + 0.075, 0.1775], [FX + 0.075, 0.2225], [FX - 0.075, 0.2225]]} />
      <Teks t={label[0]} x={FX} y={0.2} d={0.0032} />
      {/* panah ke belah ketupat */}
      <Garis a={[FX, 0.1775]} b={[FX, 0.15]} w={0.0014} />
      <Panah tip={[FX, 0.145]} sudut={-Math.PI / 2} />
      {/* belah ketupat keputusan */}
      <Poligaris tutup w={0.0026} pts={[[FX, 0.09 + dk], [FX + dk, 0.09], [FX, 0.09 - dk], [FX - dk, 0.09]]} />
      <Teks t={label[1]} x={FX} y={0.09} d={0.003} />
      {/* ya: turun */}
      <Garis a={[FX, 0.035]} b={[FX, -0.003]} w={0.0014} />
      <Panah tip={[FX, -0.0075]} sudut={-Math.PI / 2} />
      <Teks t="YA" x={FX + 0.016} y={0.018} d={0.0017} />
      {/* tidak: ke kanan */}
      <Garis a={[FX + dk, 0.09]} b={[0.54, 0.09]} w={0.0014} />
      <Panah tip={[0.545, 0.09]} sudut={0} />
      <Teks t="TIDAK" x={0.515} y={0.101} d={0.0015} />
      {/* kotak ulang */}
      <Poligaris tutup w={0.0026} pts={[[0.545, 0.0675], [0.625, 0.0675], [0.625, 0.1125], [0.545, 0.1125]]} />
      <Teks t={label[3]} x={0.585} y={0.09} d={0.0026} />
      <Poligaris pts={[[0.585, 0.1125], [0.585, 0.2], [0.512, 0.2]]} w={0.0014} />
      <Panah tip={[0.505, 0.2]} sudut={Math.PI} />
      {/* kotak hasil */}
      <Poligaris tutup w={0.0026} pts={[[FX - 0.075, -0.0525], [FX + 0.075, -0.0525], [FX + 0.075, -0.0075], [FX - 0.075, -0.0075]]} />
      <Teks t={label[2]} x={FX} y={-0.03} d={0.0032} />
      <Garis a={[FX, -0.0525]} b={[FX, -0.103]} w={0.0014} />
      <Panah tip={[FX, -0.1075]} sudut={-Math.PI / 2} />
      {/* terminator (ujung membulat) */}
      <Garis a={[FX - 0.05, -0.1075]} b={[FX + 0.05, -0.1075]} w={0.0026} />
      <Garis a={[FX - 0.05, -0.1525]} b={[FX + 0.05, -0.1525]} w={0.0026} />
      <Lingkar x={FX - 0.05} y={-0.13} r={0.0225} w={0.0026} arc={Math.PI} mulai={Math.PI / 2} />
      <Lingkar x={FX + 0.05} y={-0.13} r={0.0225} w={0.0026} arc={Math.PI} mulai={-Math.PI / 2} />
      <Teks t={label[4]} x={FX} y={-0.13} d={0.003} />
      {/* centang tinta warna kode di samping tiap langkah yang sudah diperiksa */}
      {[0.2, -0.03, -0.13].map((y, i) => (
        <group key={'ct' + i} position={[FX - 0.1, y, 0]}>
          <Garis a={[-0.012, 0.001]} b={[-0.004, -0.008]} w={0.0032} c={warna} ud={TETAP} z={ZO} />
          <Garis a={[-0.004, -0.008]} b={[0.012, 0.012]} w={0.0032} c={warna} ud={TETAP} z={ZO} />
        </group>
      ))}
    </group>
  );
};

/* ================= TABEL REVISI ================= */
const TabelRevisi = () => {
  const x0 = 0.3, x1 = 0.655, y1 = 0.405, rh = 0.026;
  const kol = [0.3, 0.34, 0.52, 0.6, 0.655];
  return (
    <group>
      <Poligaris w={0.0022} pts={[[x0, y1], [x0, y1 - rh * 4], [x1, y1 - rh * 4]]} />
      {[1, 2, 3].map((i) => <Garis key={'rb' + i} a={[x0, y1 - rh * i]} b={[x1, y1 - rh * i]} w={i === 1 ? 0.0022 : 0.0011} />)}
      {kol.slice(1, -1).map((x, i) => <Garis key={'rk' + i} a={[x, y1]} b={[x, y1 - rh * 4]} w={0.0011} />)}
      <Teks t="REV" x={0.32} y={y1 - rh / 2} d={0.0016} />
      <Teks t="KETERANGAN" x={0.43} y={y1 - rh / 2} d={0.0016} />
      <Teks t="TGL" x={0.56} y={y1 - rh / 2} d={0.0016} />
      <Teks t="OLEH" x={0.6275} y={y1 - rh / 2} d={0.0016} />
      {['A', 'B', 'C'].map((h, i) => {
        const y = y1 - rh * (i + 1.5);
        return (
          <group key={'rv' + i}>
            {/* segitiga revisi */}
            <Poligaris tutup w={0.0011} pts={[[0.31, y - 0.007], [0.33, y - 0.007], [0.32, y + 0.009]]} />
            <Teks t={h} x={0.32} y={y - 0.0015} d={0.0011} />
            <Coretan x={0.346} y={y + 0.002} lebar={0.165} baris={2} jarak={0.006} seed={i * 7 + 400} tebal={0.0014} />
            <Teks t={`0${i + 2}/0${i + 4}`} x={0.56} y={y} d={0.0013} />
            <Teks t={['RW', 'DS', 'AT'][i]} x={0.6275} y={y} d={0.0016} />
          </group>
        );
      })}
    </group>
  );
};

/* ================= BLOK JUDUL ================= */
const BlokJudul = ({ judulGambar, warna }) => {
  const x0 = 0.22, x1 = 0.655, yA = -0.24, yB = -0.405;
  const baris = [-0.28, -0.32, -0.36];
  return (
    <group>
      <Poligaris tutup w={0.0034} pts={[[x0, yB], [x1, yB], [x1, yA], [x0, yA]]} />
      {baris.map((y, i) => <Garis key={'bj' + i} a={[x0, y]} b={[x1, y]} w={0.0014} />)}
      {/* kolom */}
      <Garis a={[0.33, yA]} b={[0.33, -0.28]} w={0.0014} />
      <Garis a={[0.36, -0.32]} b={[0.36, -0.36]} w={0.0014} />
      <Garis a={[0.48, -0.32]} b={[0.48, -0.36]} w={0.0014} />
      <Garis a={[0.56, -0.32]} b={[0.56, yB]} w={0.0014} />
      {/* logo fiktif LENTERA TEKNIK: lentera dalam lingkaran */}
      <Lingkar x={0.275} y={-0.26} r={0.015} w={0.0022} />
      <Poligaris tutup w={0.0018} pts={[[0.268, -0.27], [0.282, -0.27], [0.285, -0.255], [0.275, -0.247], [0.265, -0.255]]} />
      <Isi x={0.275} y={-0.26} w={0.004} h={0.007} />
      <Teks t="LENTERA TEKNIK" x={0.49} y={-0.255} d={0.0034} />
      <Teks t="DIVISI REKAYASA" x={0.49} y={-0.271} d={0.0015} />
      {/* judul gambar */}
      <Teks t="JUDUL:" x={0.228} y={-0.288} d={0.0013} rata="kiri" />
      <Teks t={judulGambar} x={0.44} y={-0.302} d={0.003} />
      {/* skala / lembar / ukuran kertas */}
      <Teks t="SKALA" x={0.29} y={-0.327} d={0.0012} />
      <Teks t="1:5" x={0.29} y={-0.343} d={0.0028} />
      <Teks t="LEMBAR" x={0.42} y={-0.327} d={0.0012} />
      <Teks t="1/1" x={0.42} y={-0.343} d={0.0028} />
      <Teks t="UKURAN" x={0.52} y={-0.327} d={0.0012} />
      <Teks t="A0" x={0.52} y={-0.343} d={0.0028} />
      <Teks t="MM" x={0.607} y={-0.34} d={0.0026} />
      {/* nomor gambar */}
      <Teks t="NO. GAMBAR" x={0.228} y={-0.367} d={0.0012} rata="kiri" />
      <Teks t="LT-0427-C" x={0.39} y={-0.385} d={0.0036} />
      {/* QR fiktif */}
      {QR.map(([r, c], i) => (
        <Isi key={'qr' + i} x={0.585 + c * 0.0048} y={-0.368 - r * 0.0048} w={0.0046} h={0.0046} />
      ))}
      {/* paraf: garis tanda tangan */}
      <Poligaris w={0.0012} pts={[[0.23, -0.395], [0.245, -0.389], [0.252, -0.398], [0.262, -0.388], [0.275, -0.396], [0.29, -0.392]]} />
      {/* simbol proyeksi sudut pertama */}
      <Poligaris tutup w={0.0016} pts={[[0.14, -0.31], [0.168, -0.302], [0.168, -0.338], [0.14, -0.33]]} />
      <Lingkar x={0.196} y={-0.32} r={0.018} w={0.0016} />
      <Lingkar x={0.196} y={-0.32} r={0.009} w={0.0016} />
      <Pola a={[0.132, -0.32]} b={[0.218, -0.32]} pola={POLA_SUMBU} w={0.0007} />
      {/* garis warna kode di bawah blok judul */}
      <mesh position={[(x0 + x1) / 2, yB + 0.004, ZP + 0.0002]} userData={TETAP}>
        <boxGeometry args={[x1 - x0 - 0.006, 0.004, 0.0008]} />
        <M c={warna} r={0.5} e={warna} ei={0.3} />
      </mesh>
    </group>
  );
};

/* ================= CATATAN & BATANG SKALA ================= */
const Catatan = () => (
  <group>
    <Teks t="CATATAN:" x={-0.63} y={-0.338} d={0.0024} rata="kiri" />
    <Teks t="1. SEMUA UKURAN DALAM MM" x={-0.63} y={-0.356} d={0.0017} rata="kiri" />
    <Teks t="2. TOLERANSI UMUM 0.1" x={-0.63} y={-0.37} d={0.0017} rata="kiri" />
    <Teks t="3. PERIKSA SEBELUM PAKAI" x={-0.63} y={-0.384} d={0.0017} rata="kiri" />
    {/* batang skala */}
    {Array.from({ length: 5 }, (_, i) => (
      i % 2 === 0
        ? <Isi key={'sk' + i} x={-0.13 + i * 0.04} y={-0.37} w={0.04} h={0.008} />
        : null
    ))}
    <Poligaris tutup w={0.001} pts={[[-0.15, -0.374], [0.05, -0.374], [0.05, -0.366], [-0.15, -0.366]]} />
    <Teks t="0" x={-0.15} y={-0.356} d={0.0015} />
    <Teks t="50" x={-0.05} y={-0.356} d={0.0015} />
    <Teks t="100" x={0.05} y={-0.356} d={0.0015} />
    <Teks t="MM" x={0.072} y={-0.37} d={0.0015} />
  </group>
);

/* ================= TEMPELAN (catatan kuning, cap, coretan, kopi) ================= */
const Tempelan = ({ warna, cap, frame }) => {
  const denyut = 1 + Math.sin(frame / 7) * 0.05;
  return (
    <group>
      {/* catatan tempel kuning, sudut bawah melengkung */}
      <group position={[0.17, 0.12, ZO + 0.0008]} rotation={[0, 0, 0.09]}>
        <mesh userData={TIPIS}><boxGeometry args={[0.085, 0.085, 0.0009]} /><M c="#ffe066" r={0.9} /></mesh>
        <mesh position={[0, 0.0375, 0.0005]} userData={TIPIS}><boxGeometry args={[0.085, 0.01, 0.0004]} /><M c="#f5d24b" r={0.9} /></mesh>
        <mesh position={[0.03, -0.033, 0.004]} rotation={[0.55, -0.35, 0.45]} userData={TIPIS}>
          <boxGeometry args={[0.028, 0.022, 0.0009]} /><M c="#ffe680" r={0.9} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={'cn' + i} position={[-0.033 + (0.06 * (0.55 + acak(i + 90) * 0.45)) / 2, 0.018 - i * 0.013, 0.0006]} userData={TIPIS}>
            <boxGeometry args={[0.06 * (0.55 + acak(i + 90) * 0.45), 0.0022, 0.0004]} /><M c="#2a3550" r={0.8} />
          </mesh>
        ))}
        {/* panah coretan ke gambar potongan */}
        <mesh position={[-0.03, -0.028, 0.0006]} rotation={[0, 0, 0.6]} userData={TIPIS}>
          <boxGeometry args={[0.025, 0.0024, 0.0004]} /><M c="#c0392b" r={0.8} />
        </mesh>
        {/* selotip */}
        <mesh position={[0, 0.043, 0.0011]} rotation={[0, 0, -0.12]} userData={TIPIS}>
          <boxGeometry args={[0.05, 0.016, 0.0005]} /><M c="#f4f1e6" r={0.3} op={0.55} />
        </mesh>
      </group>

      {/* cap tinta bundar */}
      <group position={[0.587, -0.188, ZO]} rotation={[0, 0, -0.22]}>
        <Lingkar x={0} y={0} r={0.042} w={0.004} c={warna} ud={TETAP} z={0} op={0.85} />
        <Lingkar x={0} y={0} r={0.034} w={0.0016} c={warna} ud={TETAP} z={0} op={0.85} />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <Isi key={'cb' + i} x={Math.cos(a) * 0.038} y={Math.sin(a) * 0.038} w={0.003} h={0.003} z={0} c={warna} ud={TETAP} rot={a} />;
        })}
        <Teks t={cap[0]} x={0} y={0.009} z={0} d={0.0028} c={warna} ud={TETAP} r={0.7} />
        <Teks t={cap[1]} x={0} y={-0.011} z={0} d={0.0024} c={warna} ud={TETAP} r={0.7} />
      </group>

      {/* coretan revisi tinta merah melingkari ukuran Ø300 */}
      <group position={[-0.216, -0.185, 0]} scale={[denyut, denyut, 1]}>
        <Lingkar x={0} y={0} r={0.024} w={0.003} sx={1.75} c={MERAH_TINTA} ud={TETAP} z={ZO} />
      </group>
      <Teks t="CEK!" x={-0.2} y={-0.218} z={ZO} d={0.0022} c={MERAH_TINTA} ud={TETAP} />
      <Garis a={[-0.245, -0.213]} b={[-0.27, -0.228]} w={0.0024} c={MERAH_TINTA} ud={TETAP} z={ZO} />

      {/* bekas gelas kopi */}
      <Lingkar x={-0.035} y={0.205} r={0.036} w={0.005} c="#7a5a3a" z={ZO - 0.0004} arc={Math.PI * 1.7} mulai={0.4} op={0.45} />
      <Lingkar x={-0.035} y={0.205} r={0.031} w={0.0015} c="#8a6a48" z={ZO - 0.0004} arc={Math.PI * 1.2} mulai={2.2} op={0.35} />
    </group>
  );
};

/* garis pindai yang menyapu lembar */
const GarisPindai = ({ frame, warna }) => {
  const t = ((frame * 0.011) % 1.25);
  if (t > 1) return null;
  const y = OY - t * 2 * OY;
  return (
    <group position={[0, y, ZO + 0.003]}>
      <mesh userData={TETAP}>
        <boxGeometry args={[2 * OX - 0.004, 0.003, 0.0006]} />
        <meshBasicMaterial color="#d9f2ff" transparent opacity={0.85} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.012, -0.0004]} userData={TETAP}>
        <boxGeometry args={[2 * OX - 0.004, 0.024, 0.0004]} />
        <meshBasicMaterial color={warna} transparent opacity={0.12} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
};

/* ================= SATU MUKA PAPAN ================= */
const Muka = ({ ctx, frame }) => (
  <group>
    <Lembar />
    <Tepi />
    <Judul judul={ctx.judul} sub={ctx.sub} warna={ctx.warna} />
    <TampakDepan />
    <Potongan />
    <DiagramAlir label={ctx.alir} warna={ctx.warna} />
    <TabelRevisi />
    <BlokJudul judulGambar={ctx.judulGambar} warna={ctx.warna} />
    <Catatan />
    <Tempelan warna={ctx.warna} cap={ctx.cap} frame={frame} />
    <GarisPindai frame={frame} warna={ctx.warna} />
  </group>
);

/* ================= BINGKAI ================= */
const bentukBingkai = (() => {
  const s = new THREE.Shape();
  const ax = PW / 2 - BT, ay = PH / 2 - BT;
  s.moveTo(-ax, -ay); s.lineTo(ax, -ay); s.lineTo(ax, ay); s.lineTo(-ax, ay); s.closePath();
  const h = new THREE.Path();
  const bx = OX + BT, by = OY + BT;
  h.moveTo(-bx, -by); h.lineTo(-bx, by); h.lineTo(bx, by); h.lineTo(bx, -by); h.closePath();
  s.holes.push(h);
  return s;
})();
const OPS_BINGKAI = { depth: FD - 2 * BT, bevelEnabled: true, bevelThickness: BT, bevelSize: BT, bevelSegments: 3, curveSegments: 4 };

const Sekrup = ({ x, y, z = ZF, i = 0, r = 0.0065 }) => (
  <group position={[x, y, z]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.0015]}>
      <cylinderGeometry args={[r, r * 1.1, 0.003, 16]} /><M c={KROM[i % 4]} r={0.3} m={0.85} />
    </mesh>
    <mesh position={[0, 0, 0.0032]} rotation={[0, 0, acak(i + 5) * Math.PI]} userData={TIPIS}>
      <boxGeometry args={[r * 1.4, r * 0.28, 0.0008]} /><M c="#4a4f56" r={0.6} />
    </mesh>
    <mesh position={[0, 0, 0.0032]} rotation={[0, 0, acak(i + 5) * Math.PI + Math.PI / 2]} userData={TIPIS}>
      <boxGeometry args={[r * 1.4, r * 0.28, 0.0008]} /><M c="#4a4f56" r={0.6} />
    </mesh>
  </group>
);

/* detail di satu muka bingkai (dipakai depan & belakang) */
const MukaBingkai = ({ ctx, frame }) => {
  const { warna, terang, gelap, k3 } = ctx;
  const nyala = 0.55 + Math.sin(frame / 9) * 0.25;
  const SIKU = [[-1, 1], [-1, -1], [1, -1]];
  return (
    <group>
      {/* lis terang di tepi dalam & alur gelap di tepi luar */}
      {[
        [0, OY + 0.009, 2 * OX + 0.018, 0.005], [0, -OY - 0.009, 2 * OX + 0.018, 0.005],
        [OX + 0.009, 0, 0.005, 2 * OY + 0.018], [-OX - 0.009, 0, 0.005, 2 * OY + 0.018],
      ].map(([x, y, w, h], i) => (
        <mesh key={'ls' + i} position={[x, y, ZF + 0.0006]} userData={TETAP}>
          <boxGeometry args={[w, h, 0.0012]} /><M c={terang} r={0.35} m={0.3} e={warna} ei={0.25 * nyala} />
        </mesh>
      ))}
      {[
        [0, PH / 2 - 0.016, PW - 0.04, 0.003], [0, -PH / 2 + 0.016, PW - 0.04, 0.003],
        [PW / 2 - 0.016, 0, 0.003, PH - 0.04], [-PW / 2 + 0.016, 0, 0.003, PH - 0.04],
      ].map(([x, y, w, h], i) => (
        <mesh key={'al' + i} position={[x, y, ZF + 0.0004]} userData={TETAP}>
          <boxGeometry args={[w, h, 0.0009]} /><M c={gelap} r={0.6} />
        </mesh>
      ))}
      {/* karet perapat di tepi bukaan */}
      {[
        [0, OY - 0.002, 2 * OX, 0.005], [0, -OY + 0.002, 2 * OX, 0.005],
        [OX - 0.002, 0, 0.005, 2 * OY], [-OX + 0.002, 0, 0.005, 2 * OY],
      ].map(([x, y, w, h], i) => (
        <mesh key={'kr' + i} position={[x, y, ZS + 0.003]}>
          <boxGeometry args={[w, h, 0.005]} /><M c={KARET} r={0.95} />
        </mesh>
      ))}
      {/* siku pengunci logam di tiga sudut */}
      {SIKU.map(([sx, sy], i) => (
        <group key={'sk' + i}>
          <mesh position={[sx * (PW / 2 - 0.065), sy * (PH / 2 - 0.022), ZF + 0.003]}>
            <boxGeometry args={[0.12, 0.034, 0.006]} /><M c={LOGAM[i % 4]} r={0.4} m={0.7} />
          </mesh>
          <mesh position={[sx * (PW / 2 - 0.022), sy * (PH / 2 - 0.065), ZF + 0.003]}>
            <boxGeometry args={[0.034, 0.12, 0.006]} /><M c={LOGAM[(i + 1) % 4]} r={0.4} m={0.7} />
          </mesh>
          <mesh position={[sx * (PW / 2 - 0.022), sy * (PH / 2 - 0.022), ZF + 0.0062]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.03, 0.03, 0.001]} /><M c={LOGAM[3]} r={0.35} m={0.8} />
          </mesh>
          {[[0.022, 0.022], [0.1, 0.022], [0.022, 0.1]].map(([dx, dy], k) => (
            <Sekrup key={k} x={sx * (PW / 2 - dx)} y={sy * (PH / 2 - dy)} z={ZF + 0.006} i={i * 3 + k} r={0.0055} />
          ))}
        </group>
      ))}
      {/* sekrup di sepanjang bingkai */}
      {[-0.42, -0.14, 0.14, 0.42].map((x, i) => (
        <group key={'sh' + i}>
          <Sekrup x={x} y={PH / 2 - FW / 2} i={i + 20} />
          {x !== -0.42 ? <Sekrup x={x} y={-PH / 2 + FW / 2} i={i + 30} /> : null}
        </group>
      ))}
      {[-0.22, 0.22].map((y, i) => (
        <group key={'sv' + i}>
          <Sekrup x={PW / 2 - FW / 2} y={y} i={i + 40} />
          <Sekrup x={-PW / 2 + FW / 2} y={y} i={i + 44} />
        </group>
      ))}
      {/* pelat inventaris */}
      <group position={[-0.42, -PH / 2 + FW / 2, ZF + 0.0015]}>
        <mesh><boxGeometry args={[0.13, 0.03, 0.003]} /><M c={KROM[1]} r={0.3} m={0.8} /></mesh>
        <Teks t="LT-PNL-07" x={0} y={0.003} z={0.0018} d={0.0018} c="#2b2f35" ud={TIPIS} r={0.6} />
        <Coretan x={-0.05} y={-0.008} lebar={0.1} baris={1} c="#2b2f35" tebal={0.0012} />
        <Sekrup x={-0.058} y={0} z={0.0015} i={70} r={0.003} />
        <Sekrup x={0.058} y={0} z={0.0015} i={71} r={0.003} />
      </group>
      {/* goresan cat */}
      {Array.from({ length: 10 }, (_, i) => {
        const sisi = i % 4;
        const t = -0.6 + acak(i + 500) * 1.2;
        const x = sisi < 2 ? t : (sisi === 2 ? 1 : -1) * (PW / 2 - FW / 2 + (acak(i + 520) - 0.5) * 0.02);
        const y = sisi < 2 ? (sisi === 0 ? 1 : -1) * (PH / 2 - FW / 2 + (acak(i + 520) - 0.5) * 0.02) : t * 0.6;
        return (
          <mesh key={'gs' + i} position={[x, y, ZF + 0.0003]} rotation={[0, 0, acak(i + 540) * Math.PI]} userData={TETAP}>
            <boxGeometry args={[0.012 + acak(i + 560) * 0.025, 0.0012, 0.0006]} /><M c={i % 3 ? '#d9dde2' : terang} r={0.4} m={0.4} />
          </mesh>
        );
      })}
      {/* medali ikon di sudut kanan atas */}
      <group position={[PW / 2 - FW / 2, PH / 2 - FW / 2, ZF]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.004]}>
          <cylinderGeometry args={[0.056, 0.058, 0.008, 40]} /><M c={LOGAM[2]} r={0.35} m={0.75} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.0085]}>
          <cylinderGeometry args={[0.048, 0.048, 0.002, 40]} /><M c="#f4f6f8" r={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.0095]} userData={TETAP}>
          <torusGeometry args={[0.045, 0.0032, 8, 48]} /><M c={warna} r={0.4} e={warna} ei={0.35 * nyala} />
        </mesh>
        {k3 ? (
          <group position={[0, -0.004, 0.0105]}>
            {[0, 1, 2].map((k) => {
              const a0 = Math.PI / 2 + (k * 2 * Math.PI) / 3, a1 = a0 + (2 * Math.PI) / 3;
              const p = [Math.cos(a0) * 0.032, Math.sin(a0) * 0.032], q = [Math.cos(a1) * 0.032, Math.sin(a1) * 0.032];
              return <Garis key={k} a={p} b={q} w={0.0065} z={0} c={warna} ud={TETAP} />;
            })}
            <Isi x={0} y={0.003} w={0.0055} h={0.018} z={0.0004} c="#1d2229" ud={TIPIS} />
            <Isi x={0} y={-0.0115} w={0.0055} h={0.0055} z={0.0004} c="#1d2229" ud={TIPIS} />
          </group>
        ) : (
          <group position={[0, 0, 0.0105]}>
            {Array.from({ length: 16 }, (_, k) => {
              const a = (k / 16) * Math.PI * 2;
              return (
                <mesh key={k} position={[Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0]} userData={TETAP}>
                  <sphereGeometry args={[0.0028, 10, 8]} /><M c={warna} r={0.4} />
                </mesh>
              );
            })}
            <Garis a={[-0.018, 0.0]} b={[-0.005, -0.014]} w={0.0075} z={0} c={warna} ud={TETAP} />
            <Garis a={[-0.005, -0.014]} b={[0.02, 0.017]} w={0.0075} z={0} c={warna} ud={TETAP} />
          </group>
        )}
      </group>
    </group>
  );
};

/* sisi tebal bingkai: pita anodisasi gelap + alur tengah terang + tutup ujung */
const SisiBingkai = ({ ctx }) => {
  const { gelap, terang, warna } = ctx;
  const e = 0.0015;
  const sisi = [
    { p: [0, PH / 2 + e, 0], s: [PW - 0.03, 0.002, FD - 0.022] },
    { p: [0, -PH / 2 - e, 0], s: [PW - 0.03, 0.002, FD - 0.022] },
    { p: [PW / 2 + e, 0, 0], s: [0.002, PH - 0.03, FD - 0.022] },
    { p: [-PW / 2 - e, 0, 0], s: [0.002, PH - 0.03, FD - 0.022] },
  ];
  return (
    <group>
      {sisi.map((b, i) => (
        <group key={'sb' + i}>
          <mesh position={b.p} userData={TETAP}>
            <boxGeometry args={b.s} /><M c={gelap} r={0.45} m={0.4} />
          </mesh>
          <mesh position={[b.p[0] * 1.0015, b.p[1] * 1.0015, 0]} userData={TETAP}>
            <boxGeometry args={[b.s[0] > 0.01 ? b.s[0] - 0.02 : 0.0025, b.s[1] > 0.01 ? b.s[1] - 0.02 : 0.0025, 0.005]} />
            <M c={terang} r={0.35} m={0.3} e={warna} ei={0.15} />
          </mesh>
        </group>
      ))}
      {/* sambungan potong-miring di empat sudut (garis gelap di bevel) */}
      {[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sy], i) => (
        <mesh key={'sm' + i} position={[sx * (PW / 2 - FW / 2), sy * (PH / 2 - FW / 2), 0]} rotation={[0, 0, sx * sy > 0 ? Math.PI / 4 : -Math.PI / 4]} userData={TETAP}>
          <boxGeometry args={[FW * 1.42, 0.0016, FD + 0.002]} /><M c={gelap} r={0.6} />
        </mesh>
      ))}
    </group>
  );
};

/* lampu sorot LED di atas muka papan (seperti lampu papan pajang) */
const LampuSorot = ({ ctx, frame }) => {
  const kedip = 1.1 + Math.sin(frame / 5) * 0.08 + (Math.floor(frame / 23) % 7 === 3 ? -0.5 : 0);
  return (
    <group position={[0, PH / 2, 0]}>
      {/* lengan */}
      {[-0.24, 0.24].map((x, i) => (
        <group key={'lg' + i}>
          <mesh position={[x, -0.012, ZF + 0.004]}>
            <boxGeometry args={[0.03, 0.03, 0.008]} /><M c={LOGAM[0]} r={0.4} m={0.7} />
          </mesh>
          <Sekrup x={x} y={-0.012} z={ZF + 0.008} i={90 + i} r={0.004} />
          <Batang a={[x, -0.005, ZF + 0.008]} b={[x, 0.03, ZF + 0.03]} rad={0.005}><M c={KROM[1]} r={0.3} m={0.85} /></Batang>
          <Batang a={[x, 0.03, ZF + 0.03]} b={[x, 0.025, ZF + 0.075]} rad={0.005}><M c={KROM[1]} r={0.3} m={0.85} /></Batang>
          <mesh position={[x, 0.03, ZF + 0.03]}><sphereGeometry args={[0.008, 14, 10]} /><M c={KROM[3]} r={0.3} m={0.85} /></mesh>
        </group>
      ))}
      {/* rumah lampu */}
      <group position={[0, 0.02, ZF + 0.085]} rotation={[0.55, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.6, 0.026, 0.04]} /><M c={LOGAM[1]} r={0.4} m={0.7} />
        </mesh>
        <mesh position={[0, -0.0135, 0]} userData={TETAP}>
          <boxGeometry args={[0.57, 0.002, 0.026]} /><M c="#fff7e0" r={0.2} e="#fff1c8" ei={kedip} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.302, 0, 0]}>
            <boxGeometry args={[0.006, 0.03, 0.044]} /><M c={LOGAM[3]} r={0.4} m={0.7} />
          </mesh>
        ))}
        {/* sirip pendingin di punggung */}
        {Array.from({ length: 14 }, (_, k) => (
          <mesh key={'sp' + k} position={[-0.26 + k * 0.04, 0.016, 0]}>
            <boxGeometry args={[0.004, 0.008, 0.034]} /><M c={LOGAM[2]} r={0.45} m={0.65} />
          </mesh>
        ))}
      </group>
      {/* sorot cahaya lembut ke lembar */}
      <mesh position={[0, -0.12, ZF + 0.045]} rotation={[0.38, 0, 0]} userData={TETAP}>
        <boxGeometry args={[0.62, 0.24, 0.001]} />
        <meshBasicMaterial color="#fff4d6" transparent opacity={0.06} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
};

/* ================= GARIS UKUR LUAR (3D, di tepi papan) ================= */
const PUTIH_UKUR = '#5fb4ff';
const MatUkur = () => <M c={PUTIH_UKUR} r={0.5} e="#2f8fff" ei={0.45} />;
const ATAS = new THREE.Vector3(0, 1, 0);
const Batang = ({ a, b, rad = 0.0025, children, ud }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const arah = vb.clone().sub(va);
  const pjg = arah.length();
  const q = new THREE.Quaternion().setFromUnitVectors(ATAS, arah.clone().normalize());
  return (
    <mesh position={va.clone().add(vb).multiplyScalar(0.5)} quaternion={q} userData={ud}>
      <cylinderGeometry args={[rad, rad, pjg, 10]} />
      {children || <MatUkur />}
    </mesh>
  );
};
const Kerucut = ({ tip, arah }) => {
  const v = new THREE.Vector3(...arah).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(ATAS, v);
  return (
    <mesh position={[tip[0] - v.x * 0.0175, tip[1] - v.y * 0.0175, tip[2] - v.z * 0.0175]} quaternion={q}>
      <coneGeometry args={[0.011, 0.035, 18]} /><MatUkur />
    </mesh>
  );
};
const TeksDuaSisi = ({ t, x, y, rot = 0, d, pelat = true }) => (
  <group position={[x, y, 0]}>
    {pelat ? (
      <group rotation={[0, 0, rot]}>
        {/* pelat label ukuran (memisahkan teks depan & belakang) */}
        <mesh>
          <boxGeometry args={[lebarTeks(t, d) + d * 5, d * 11, 0.004]} /><M c="#14365f" r={0.6} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (lebarTeks(t, d) / 2 + d * 2.5), 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[d * 5.5, d * 5.5, 0.004, 20, 1, false, s > 0 ? 0 : Math.PI, Math.PI]} /><M c="#14365f" r={0.6} />
          </mesh>
        ))}
      </group>
    ) : null}
    <group rotation={[0, 0, rot]}><Teks t={t} d={d} z={0.0025}tebal={0.004} c={PUTIH_UKUR} e="#2f8fff" ei={0.45} ud={{}} r={0.5} /></group>
    <group rotation={[0, Math.PI, 0]}>
      <group rotation={[0, 0, rot]}><Teks t={t} d={d} z={0.0025} tebal={0.004} c={PUTIH_UKUR} e="#2f8fff" ei={0.45} ud={{}} r={0.5} /></group>
    </group>
  </group>
);
const UkurLuar = () => {
  const yL = PH / 2 + 0.085, xL = -PW / 2 - 0.085;
  const celahX = 0.1, celahY = 0.085;
  return (
    <group>
      {/* lebar 1500 di atas */}
      {[-1, 1].map((s) => (
        <group key={'ua' + s}>
          <Batang a={[s * PW / 2, PH / 2 + 0.012, 0]} b={[s * PW / 2, yL + 0.025, 0]} rad={0.0018} />
          <Batang a={[s * PW / 2, yL, 0]} b={[s * celahX, yL, 0]} rad={0.0028} />
          <Kerucut tip={[s * PW / 2, yL, 0]} arah={[s, 0, 0]} />
          {/* garis miring penanda (tick arsitektural) */}
          <Batang a={[s * PW / 2 - 0.012, yL - 0.012, 0]} b={[s * PW / 2 + 0.012, yL + 0.012, 0]} rad={0.0016} />
        </group>
      ))}
      <TeksDuaSisi t="1500" x={0} y={yL} d={0.0068} />
      {/* tinggi 1000 di kiri */}
      {[-1, 1].map((s) => (
        <group key={'uk' + s}>
          <Batang a={[-PW / 2 - 0.012, s * PH / 2, 0]} b={[xL - 0.025, s * PH / 2, 0]} rad={0.0018} />
          <Batang a={[xL, s * PH / 2, 0]} b={[xL, s * celahY, 0]} rad={0.0028} />
          <Kerucut tip={[xL, s * PH / 2, 0]} arah={[0, s, 0]} />
          <Batang a={[xL - 0.012, s * PH / 2 - 0.012, 0]} b={[xL + 0.012, s * PH / 2 + 0.012, 0]} rad={0.0016} />
        </group>
      ))}
      <TeksDuaSisi t="1000" x={xL} y={0} rot={Math.PI / 2} d={0.0068} />
      {/* satuan */}
      <TeksDuaSisi t="MM" x={PW / 2 - 0.06} y={yL + 0.028} d={0.0035} />
    </group>
  );
};

/* ================= POD PEMANCAR DI BAWAH BINGKAI ================= */
const Pod = ({ x, warna, frame, i }) => {
  const denyut = 0.7 + 0.6 * Math.max(0, Math.sin(frame / 6 + i * 1.7));
  const y0 = -PH / 2;
  return (
    <group position={[x, y0, 0]}>
      <mesh position={[0, -0.012, 0]}>
        <boxGeometry args={[0.1, 0.024, 0.05]} /><M c={LOGAM[0]} r={0.4} m={0.7} />
      </mesh>
      {[-1, 1].map((s) => <Sekrup key={s} x={s * 0.035} y={-0.012} z={0.025} i={80 + s + i * 3} r={0.004} />)}
      <mesh position={[0, -0.042, 0]}>
        <cylinderGeometry args={[0.03, 0.022, 0.036, 28]} /><M c={LOGAM[2]} r={0.35} m={0.75} />
      </mesh>
      {[0, 1, 2, 3].map((k) => (
        <mesh key={'sr' + k} position={[Math.cos((k * Math.PI) / 2 + 0.785) * 0.03, -0.04, Math.sin((k * Math.PI) / 2 + 0.785) * 0.03]}
          rotation={[0, -((k * Math.PI) / 2 + 0.785), 0]}>
          <boxGeometry args={[0.012, 0.026, 0.003]} /><M c={LOGAM[3]} r={0.4} m={0.7} />
        </mesh>
      ))}
      <mesh position={[0, -0.061, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TETAP}>
        <torusGeometry args={[0.02, 0.004, 10, 32]} /><M c={warna} r={0.3} e={warna} ei={denyut} />
      </mesh>
      <mesh position={[0, -0.062, 0]} userData={TETAP}>
        <sphereGeometry args={[0.011, 20, 14]} /><M c="#e8f7ff" r={0.2} e="#bfe9ff" ei={0.8 + denyut * 0.5} />
      </mesh>
    </group>
  );
};

/* ================= PROYEKTOR LANTAI ================= */
const PROFIL_PUCK = [
  [0.0001, 0.008], [0.2, 0.008], [0.21, 0.016], [0.212, 0.044], [0.198, 0.062], [0.13, 0.074], [0.0001, 0.076],
].map(([x, y]) => new THREE.Vector2(x, y));
const KABEL = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0.03, -0.205), new THREE.Vector3(0, 0.02, -0.26), new THREE.Vector3(0.05, 0.009, -0.4),
  new THREE.Vector3(0.18, 0.009, -0.55), new THREE.Vector3(0.22, 0.009, -0.72),
]);
const Proyektor = ({ warna, frame }) => {
  const denyut = 0.6 + 0.4 * Math.sin(frame / 8);
  return (
    <group>
      {/* badan bundar */}
      <mesh>
        <latheGeometry args={[PROFIL_PUCK, 48]} /><M c={LOGAM[1]} r={0.45} m={0.65} />
      </mesh>
      {/* cincin krom di sisi */}
      <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.212, 0.004, 10, 64]} /><M c={KROM[0]} r={0.25} m={0.9} />
      </mesh>
      {/* kaki karet */}
      {[0, 1, 2, 3].map((k) => (
        <mesh key={'kk' + k} position={[Math.cos(k * 1.571 + 0.785) * 0.16, 0.004, Math.sin(k * 1.571 + 0.785) * 0.16]}>
          <cylinderGeometry args={[0.018, 0.02, 0.008, 18]} /><M c={KARET} r={0.95} />
        </mesh>
      ))}
      {/* cincin cahaya di atas */}
      <mesh position={[0, 0.069, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TETAP}>
        <torusGeometry args={[0.165, 0.006, 10, 64]} /><M c={warna} r={0.3} e={warna} ei={0.5 + denyut * 0.6} />
      </mesh>
      {/* kisi ventilasi radial */}
      {Array.from({ length: 16 }, (_, k) => {
        const a = (k / 16) * Math.PI * 2;
        return (
          <mesh key={'vn' + k} position={[Math.cos(a) * 0.09, 0.0755, Math.sin(a) * 0.09]} rotation={[0, -a, 0]}>
            <boxGeometry args={[0.04, 0.002, 0.005]} /><M c="#15181d" r={0.9} />
          </mesh>
        );
      })}
      {/* lensa kubah */}
      <mesh position={[0, 0.074, 0]}>
        <cylinderGeometry args={[0.055, 0.058, 0.006, 32]} /><M c={KROM[1]} r={0.3} m={0.85} />
      </mesh>
      <mesh position={[0, 0.077, 0]} userData={TETAP}>
        <sphereGeometry args={[0.045, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c="#d8f3ff" r={0.1} e="#9fdcff" ei={0.9 + denyut * 0.4} op={0.9} />
      </mesh>
      {/* LED status di sisi depan (+Z lokal = +X dunia) */}
      {[0, 1, 2].map((k) => {
        const a = Math.PI / 2 + (k - 1) * 0.12;
        const on = Math.floor(frame / 10 + k) % 3 !== 0;
        return (
          <mesh key={'led' + k} position={[Math.cos(a) * 0.211, 0.046, Math.sin(a) * 0.211]} userData={TETAP}>
            <sphereGeometry args={[0.005, 12, 10]} />
            <M c={k === 2 ? warna : '#6bff9a'} e={k === 2 ? warna : '#3dff7a'} ei={on ? 1.4 : 0.1} r={0.3} />
          </mesh>
        );
      })}
      {/* pelat nama */}
      <mesh position={[0.13, 0.04, 0.164]} rotation={[0, 0.67, 0]}>
        <boxGeometry args={[0.07, 0.018, 0.002]} /><M c={KROM[2]} r={0.3} m={0.8} />
      </mesh>
      {/* kabel daya ke colokan */}
      <mesh>
        <tubeGeometry args={[KABEL, 48, 0.007, 10, false]} /><M c={KARET} r={0.85} />
      </mesh>
      <group position={[0.22, 0.018, -0.75]}>
        <mesh><boxGeometry args={[0.05, 0.034, 0.06]} /><M c="#e8e8e4" r={0.6} /></mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.01, 0, -0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.003, 0.003, 0.02, 10]} /><M c={KROM[0]} r={0.3} m={0.9} />
          </mesh>
        ))}
      </group>
      {/* pendar di lantai */}
      <mesh position={[0, 0.0015, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={TETAP}>
        <ringGeometry args={[0.215, 0.34, 48]} />
        <meshBasicMaterial color={warna} transparent opacity={0.12 + denyut * 0.05} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
};

/* sinar kipas tipis dari proyektor ke papan + partikel naik */
const Sinar = ({ warna, frame, yBawah }) => {
  const y0 = 0.1;
  const H = yBawah - y0 - 0.07;
  return (
    <group>
      <mesh position={[0, y0 + H / 2, 0]} scale={[1, 1, 0.05]} userData={TETAP}>
        <cylinderGeometry args={[0.62, 0.035, H, 40, 1, true]} />
        <meshBasicMaterial color={warna} transparent opacity={0.07} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh position={[0, y0 + H / 2, 0]} scale={[1, 1, 0.08]} userData={TETAP}>
        <cylinderGeometry args={[0.25, 0.02, H, 32, 1, true]} />
        <meshBasicMaterial color="#cfefff" transparent opacity={0.09} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {/* tali cahaya ke dua pod */}
      {[-0.55, 0.55].map((x) => (
        <Batang key={x} a={[0, y0, 0]} b={[x, yBawah - 0.066, 0]} rad={0.0035} ud={TETAP}>
          <meshBasicMaterial color={warna} transparent opacity={0.35} depthWrite={false} toneMapped={false} />
        </Batang>
      ))}
      {/* partikel cahaya naik */}
      {Array.from({ length: 18 }, (_, i) => {
        const t = (frame * 0.008 + acak(i + 900)) % 1;
        const lebar = 0.04 + t * 0.5;
        const x = (acak(i + 920) - 0.5) * 2 * lebar;
        const op = Math.sin(t * Math.PI);
        return (
          <mesh key={'pt' + i} position={[x, y0 + t * H, (acak(i + 940) - 0.5) * 0.03]} userData={TETAP}>
            <sphereGeometry args={[0.005 + acak(i + 960) * 0.004, 10, 8]} />
            <meshBasicMaterial color={i % 3 ? '#dff6ff' : warna} transparent opacity={0.8 * op} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ================= KOMPONEN UTAMA ================= */
export default function PapanDiagram(props) {
  const frame = props.frame || 0;
  const warna = rapikanWarna(props.warna) || '#1fb24a';
  const hsl = new THREE.Color(warna).getHSL({});
  const k3 = (hsl.h < 0.12 || hsl.h > 0.92) && hsl.s > 0.3;
  const ctx = {
    warna, k3,
    terang: nada(warna, 0.14), gelap: nada(warna, -0.18),
    judul: props.judul || (k3 ? 'DIAGRAM K3' : 'DIAGRAM MUTU'),
    sub: k3 ? 'PROSEDUR KESELAMATAN KERJA - REV.C' : 'STANDAR KONTROL KUALITAS - REV.C',
    judulGambar: k3 ? 'PELINDUNG POMPA' : 'FLENS POMPA 300',
    alir: k3 ? ['APD', 'CEK', 'AMAN', 'STOP', 'KERJA'] : ['TERIMA', 'UJI', 'LOLOS', 'ULANG', 'KIRIM'],
    cap: k3 ? ['K3', 'AMAN'] : ['QC', 'LULUS'],
  };

  const naik = Math.sin(frame / 18) * 0.025;
  const miringX = Math.sin(frame / 27) * 0.012;
  const miringZ = Math.sin(frame / 33) * 0.008;
  const bingkaiMat = (
    <meshStandardMaterial color={warna} roughness={0.38} metalness={0.35} emissive={warna} emissiveIntensity={0.12 + Math.sin(frame / 9) * 0.04} />
  );

  return (
    <group rotation={[0, Math.PI / 2, 0]}>
      <Proyektor warna={warna} frame={frame} />
      <Sinar warna={warna} frame={frame} yBawah={YB + naik} />

      <group position={[0, YC + naik, 0]} rotation={[miringX, 0, miringZ]}>
        {/* ===== bingkai tebal berwarna ===== */}
        <mesh position={[0, 0, -(FD - 2 * BT) / 2]} userData={{ tetapMaterial: true }}>
          <extrudeGeometry args={[bentukBingkai, OPS_BINGKAI]} />
          {bingkaiMat}
        </mesh>
        <SisiBingkai ctx={ctx} />
        <MukaBingkai ctx={ctx} frame={frame} />
        <LampuSorot ctx={ctx} frame={frame} />
        <group rotation={[0, Math.PI, 0]}>
          <MukaBingkai ctx={ctx} frame={frame + 11} />
          <LampuSorot ctx={ctx} frame={frame + 9} />
        </group>

        {/* ===== lembar cetak biru dua muka ===== */}
        <Muka ctx={ctx} frame={frame} />
        <group rotation={[0, Math.PI, 0]}>
          <Muka ctx={ctx} frame={frame + 40} />
        </group>

        {/* ===== garis ukur teknik di tepi ===== */}
        <UkurLuar />

        {/* ===== pod pemancar ===== */}
        <Pod x={-0.55} warna={warna} frame={frame} i={0} />
        <Pod x={0.55} warna={warna} frame={frame} i={1} />
      </group>
    </group>
  );
}
