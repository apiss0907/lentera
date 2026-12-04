import React from 'react';
import * as THREE from 'three';

/*
 * Ikon "kemasan tersegel": ujung kotak karton gelombang (corrugated box, tipe RSC) yang ditutup rapat & dikunci.
 *
 * Acuan benda nyata:
 *  - kotak kardus kirim ±56 x 40 x 44 cm, dinding karton gelombang ±6 mm (alur/flute terlihat di tepi potongan tutup),
 *    tutup atas = 2 sayap besar yang bertemu di tengah, direkat lakban cokelat yang menjulur turun di kedua ujung,
 *    sambungan pabrik (manufacturer joint) dijepit staples, cap sertifikat pabrik kardus, panah "atas", gelas "mudah pecah",
 *    label kirim putih (kode batang), noda air, lecet di sudut, coretan spidol.
 *  - dua tali strapping PP biru melingkar dengan klip logam penjepit di atas.
 *  - di ujung depan (+X): hasp & staple baja (pelat engsel di tutup, daun hasp turun ke muka, gelang staple menembus celah)
 *    dengan gembok baja berlapis (laminated) bergagang krom, lubang kunci kuningan.
 *  - pita segel pengaman putih-hijau ("SEGEL AMAN") melilit ujung kotak, plus segel plastik tarik (pull-tight seal)
 *    hijau bernomor yang tergantung di mata baut.
 *  - lencana centang hijau #1F9E78 (rosette bergerigi) melayang di atas kotak sebagai ikon "terverifikasi".
 *
 * Kedua ujung kotak (±X lokal) dikunci hasp + gembok & segel plastik, pita segel melilit keempat sisi.
 * Arah: kotak diputar 45° sehingga ujung bersegel menghadap serong (+X+Z); dengan hadap kanan maupun depan
 * gembok tetap terlihat dari kamera. Lencana centang selalu menghadap kamera (+Z) sambil berayun. Alas di y = 0.
 * Gerak (dari props.frame): lencana naik-turun & berayun, cincin denyut melebar, kilau berkelip,
 * gembok & label segel berayun pelan.
 * props.warna (opsional) mengganti warna hijau lencana.
 */
export const meta = {
  nama: 'ikon_segel_kemasan',
  jenis: 'properti',
  keterangan: 'ujung kotak kardus tersegel rapat: lakban, tali strapping, hasp + gembok baja, pita segel & segel plastik hijau, lencana centang hijau #1F9E78 melayang',
  ukuran: 0.85,
};

/* ---------- ukuran (meter) ---------- */
const BX = 0.56;   // panjang kotak (sumbu X, ujung bersegel di +X)
const BY = 0.40;   // tinggi badan
const BZ = 0.44;   // lebar
const T = 0.006;   // tebal karton gelombang
const XF = BX / 2; // muka ujung depan
const ZF = BZ / 2;
const TOP = BY + T;

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const rentang = (n) => Array.from({ length: n }, (_, i) => i);

/* ---------- nada warna ---------- */
const KARTON = ['#C29767', '#B98D5F', '#CFA676', '#A97E52', '#BF9466', '#D4AE80'];
const LAKBAN = ['#C8964A', '#B98944', '#D3A766', '#BE8D47'];
const BAJA = ['#9aa1a8', '#b4bac0', '#868d94', '#c6cbd0', '#7c838a'];
const KROM = ['#e8ebee', '#cfd4d8', '#f6f7f8'];
const KUNINGAN = ['#c9a43c', '#b08a2a', '#e0bf5a'];
const TALI = ['#2b5fa8', '#2756a0', '#3368b5'];
const HIJAU0 = '#1F9E78';
const TINTA = '#2a2a2a';

const NAMA_WARNA = { hijau: '#1F9E78', green: '#1F9E78', biru: '#1f6fd1', merah: '#e53935', kuning: '#f2b400', ungu: '#8e44ad' };
const rapikan = (w) => (w ? NAMA_WARNA[String(w).toLowerCase()] || w : null);

/* material umum */
const M = ({ c, r = 0.8, m = 0, e, ei = 1, op, ds }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m * 0.55} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} side={ds ? THREE.DoubleSide : THREE.FrontSide} />
);
const Kotak = ({ p, s, c, r, m, rot, op, e }) => (
  <mesh position={p} rotation={rot}><boxGeometry args={s} /><M c={c} r={r} m={m} op={op} e={e} /></mesh>
);

/* ---------- huruf piksel 5x7 (cetakan tinta) ---------- */
const HURUF = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '10001', '11001', '10101', '10011', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

/* teks piksel di bidang XY lokal, menonjol ke +Z; baris piksel berurutan digabung jadi satu balok */
const Teks = ({ s, x = 0, y = 0, px = 0.005, c = TINTA, z = 0.0006, e }) => {
  const lebar = s.length * 6 * px - px;
  const balok = [];
  s.split('').forEach((h, k) => {
    const g = HURUF[h] || HURUF[' '];
    g.forEach((baris, r) => {
      let mulai = -1;
      for (let j = 0; j <= 5; j++) {
        const on = j < 5 && baris[j] === '1';
        if (on && mulai < 0) mulai = j;
        if (!on && mulai >= 0) {
          const n = j - mulai;
          balok.push({ x: x - lebar / 2 + (k * 6 + mulai + n / 2) * px, y: y + (3 - r) * px, w: n * px });
          mulai = -1;
        }
      }
    });
  });
  return (
    <group>
      {balok.map((b, i) => (
        <mesh key={i} position={[b.x, b.y, z]}>
          <boxGeometry args={[b.w * 0.96, px * 0.9, 0.0012]} />
          <M c={c} r={0.9} e={e} />
        </mesh>
      ))}
    </group>
  );
};

/* bentuk datar tipis (cetakan / stiker) dari THREE.Shape, di bidang XY lokal menonjol ke +Z */
const Datar = ({ shape, c, z = 0.0004, d = 0.001, r = 0.85, e, p = [0, 0, 0], rot }) => (
  <mesh position={[p[0], p[1], p[2] + z]} rotation={rot}>
    <extrudeGeometry args={[shape, { depth: d, bevelEnabled: false, curveSegments: 24 }]} />
    <M c={c} r={r} e={e} />
  </mesh>
);
const bentukPersegi = (w, h) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.lineTo(-w / 2, -h / 2);
  return s;
};
const bentukPersegiBulat = (w, h, r) => {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
};
const bentukBulat = (r) => {
  const s = new THREE.Shape();
  s.absarc(0, 0, r, 0, Math.PI * 2, false);
  return s;
};
const bentukCincin = (ro, ri) => {
  const s = new THREE.Shape();
  s.absarc(0, 0, ro, 0, Math.PI * 2, false);
  const h = new THREE.Path();
  h.absarc(0, 0, ri, 0, Math.PI * 2, true);
  s.holes.push(h);
  return s;
};

/* muka kotak: grup yang memetakan bidang XY lokal ke permukaan (lokal +Z = keluar dari kotak) */
const MUKA = {
  zp: { p: [0, 0, ZF], r: [0, 0, 0] },              // lokal x = +X dunia
  zn: { p: [0, 0, -ZF], r: [0, Math.PI, 0] },       // lokal x = -X dunia
  xp: { p: [XF, 0, 0], r: [0, Math.PI / 2, 0] },    // lokal x = -Z dunia
  xn: { p: [-XF, 0, 0], r: [0, -Math.PI / 2, 0] },  // lokal x = +Z dunia
};
const Muka = ({ m, children }) => <group position={MUKA[m].p} rotation={MUKA[m].r}>{children}</group>;

/* ---------- ikon cetak ---------- */
const PanahAtas = ({ x, y, c = TINTA }) => {
  const panah = (() => {
    const s = new THREE.Shape();
    s.moveTo(-0.006, 0); s.lineTo(0.006, 0); s.lineTo(0.006, 0.03); s.lineTo(0.014, 0.03); s.lineTo(0, 0.048);
    s.lineTo(-0.014, 0.03); s.lineTo(-0.006, 0.03); s.lineTo(-0.006, 0);
    return s;
  })();
  return (
    <group position={[x, y, 0]}>
      <Datar shape={bentukPersegi(0.07, 0.07)} c="#d9bb8f" z={0.0003} d={0.0004} />
      <Datar shape={panah} c={c} p={[-0.015, -0.026, 0]} />
      <Datar shape={panah} c={c} p={[0.015, -0.026, 0]} />
      <Datar shape={bentukPersegi(0.05, 0.005)} c={c} p={[0, -0.03, 0]} />
    </group>
  );
};
const GelasPecah = ({ x, y, c = TINTA }) => {
  const mangkuk = (() => {
    const s = new THREE.Shape();
    s.moveTo(-0.016, 0.02); s.lineTo(0.016, 0.02);
    s.quadraticCurveTo(0.016, -0.008, 0.002, -0.01); s.lineTo(-0.002, -0.01);
    s.quadraticCurveTo(-0.016, -0.008, -0.016, 0.02);
    return s;
  })();
  const retak = (() => {
    const s = new THREE.Shape();
    s.moveTo(-0.002, 0.02); s.lineTo(0.004, 0.012); s.lineTo(-0.003, 0.006); s.lineTo(0.003, -0.002);
    s.lineTo(0.0, 0.006); s.lineTo(0.006, 0.012); s.lineTo(0.001, 0.02);
    return s;
  })();
  return (
    <group position={[x, y, 0]}>
      <Datar shape={bentukPersegi(0.07, 0.07)} c="#d9bb8f" z={0.0003} d={0.0004} />
      <Datar shape={mangkuk} c={c} p={[0, 0.006, 0]} />
      <Datar shape={retak} c="#d9bb8f" p={[0, 0.006, 0.0008]} />
      <Datar shape={bentukPersegi(0.004, 0.022)} c={c} p={[0, -0.014, 0]} />
      <Datar shape={bentukPersegi(0.022, 0.004)} c={c} p={[0, -0.026, 0]} />
    </group>
  );
};
/* cap sertifikat pabrik kardus (lingkaran + teks) */
const CapPabrik = ({ x, y }) => (
  <group position={[x, y, 0]}>
    <Datar shape={bentukCincin(0.052, 0.047)} c={TINTA} />
    <Datar shape={bentukCincin(0.036, 0.033)} c={TINTA} />
    <Teks s="KARTINDO" y={0.0} px={0.0032} />
    <Teks s="BC-32" y={-0.017} px={0.0026} />
    <Teks s="2026" y={0.019} px={0.0026} />
  </group>
);
/* label kirim putih: kotak teks, kode batang, stiker centang */
const LabelKirim = ({ x = 0, y = 0, hijau }) => {
  const garis = rentang(9).map((i) => 0.06 + acak(i + 40) * 0.07);
  const batang = rentang(34).map((i) => ({ w: 0.0012 + Math.floor(acak(i + 90) * 3) * 0.0011 }));
  let bx = -0.06;
  return (
    <group position={[x, y, 0]}>
      <Datar shape={bentukPersegiBulat(0.17, 0.12, 0.006)} c="#f6f5f0" d={0.0012} r={0.6} />
      {/* sudut label terkelupas */}
      <mesh position={[0.079, 0.054, 0.006]} rotation={[0.5, -0.6, 0.78]}>
        <planeGeometry args={[0.016, 0.016]} /><M c="#e8e6de" ds r={0.6} />
      </mesh>
      <group position={[0, 0, 0.0012]}>
        <Teks s="KIRIM" x={-0.045} y={0.042} px={0.0034} />
        <Datar shape={bentukPersegi(0.16, 0.0015)} c={TINTA} p={[0, 0.03, 0]} />
        {garis.slice(0, 5).map((w, i) => (
          <Datar key={i} shape={bentukPersegi(w * 0.75, 0.0035)} c="#4a4a4a" p={[-0.075 + (w * 0.75) / 2, 0.021 - i * 0.008, 0]} />
        ))}
        <Datar shape={bentukPersegi(0.16, 0.0015)} c={TINTA} p={[0, -0.02, 0]} />
        {batang.map((b, i) => {
          const px = bx + b.w / 2;
          bx += b.w + 0.0013;
          return <Datar key={i} shape={bentukPersegi(b.w, 0.03)} c={TINTA} p={[px, -0.04, 0]} />;
        })}
        <Teks s="0457-26" x={-0.025} y={-0.06} px={0.0018} />
        {/* stiker bundar centang */}
        <group position={[0.058, -0.04, 0]}>
          <Datar shape={bentukBulat(0.02)} c={hijau} d={0.0015} r={0.5} />
          <Datar shape={bentukCincin(0.017, 0.0155)} c="#ffffff" p={[0, 0, 0.0015]} />
          <Centang2D skala={0.25} c="#ffffff" z={0.0016} />
        </group>
      </group>
    </group>
  );
};
/* centang datar (stiker/cetak) */
const Centang2D = ({ skala = 1, c = '#fff', z = 0.001, e }) => {
  const s = new THREE.Shape();
  const k = skala;
  s.moveTo(-0.055 * k, 0.005 * k); s.lineTo(-0.035 * k, 0.025 * k); s.lineTo(-0.015 * k, 0.005 * k);
  s.lineTo(0.04 * k, 0.06 * k); s.lineTo(0.06 * k, 0.04 * k); s.lineTo(-0.015 * k, -0.035 * k);
  s.lineTo(-0.055 * k, 0.005 * k);
  return <Datar shape={s} c={c} z={z} d={0.0008} e={e} />;
};

/* ---------- coretan spidol (tabung mengikuti kurva) ---------- */
const Coretan = ({ titik, c = '#1d1d24', r = 0.0018 }) => {
  const kurva = React.useMemo(() => new THREE.CatmullRomCurve3(titik.map((t) => new THREE.Vector3(t[0], t[1], 0.0012))), [titik]);
  return (
    <mesh><tubeGeometry args={[kurva, 48, r, 6, false]} /><M c={c} r={0.5} /></mesh>
  );
};

/* ================= BADAN KOTAK ================= */
const BadanKotak = () => {
  /* lecet & bercak di sudut tiap muka */
  const Lecet = ({ m, w, h, seed }) => (
    <Muka m={m}>
      {rentang(7).map((i) => {
        const a = acak(seed + i * 3.1);
        const b = acak(seed + i * 5.7);
        const pojok = i % 4;
        const sx = pojok % 2 ? 1 : -1;
        const sy = pojok > 1 ? 1 : -1;
        const px = sx * (w / 2 - 0.02 - a * 0.05);
        const py = h / 2 + sy * (h / 2 - 0.02 - b * 0.05);
        const sh = new THREE.Shape();
        sh.absellipse(0, 0, 0.012 + a * 0.02, 0.008 + b * 0.012, 0, Math.PI * 2, false, a * 3);
        return <Datar key={i} shape={sh} c={i % 2 ? '#d8b68a' : '#9c7349'} p={[px, py, 0]} z={0.0002} d={0.0004} />;
      })}
    </Muka>
  );
  return (
    <group>
      {/* badan inti */}
      <mesh position={[0, BY / 2, 0]}><boxGeometry args={[BX, BY, BZ]} /><M c={KARTON[0]} r={0.95} /></mesh>

      {/* bidang samping dibagi panel nada berbeda (karton tak pernah rata warnanya) */}
      {['zp', 'zn'].map((m, k) => (
        <Muka key={m} m={m}>
          {rentang(3).map((i) => (
            <Datar key={i} shape={bentukPersegi(BX / 3 - 0.002, BY - 0.03)} c={KARTON[(i + k * 2 + 1) % 6]}
              p={[-BX / 3 + i * (BX / 3), BY / 2, 0]} z={0.0001} d={0.0003} r={0.95} />
          ))}
        </Muka>
      ))}
      {['xp', 'xn'].map((m, k) => (
        <Muka key={m} m={m}>
          {rentang(2).map((i) => (
            <Datar key={i} shape={bentukPersegi(BZ / 2 - 0.002, BY - 0.03)} c={KARTON[(i + k + 3) % 6]}
              p={[-BZ / 4 + i * (BZ / 2), BY / 2, 0]} z={0.0001} d={0.0003} r={0.95} />
          ))}
        </Muka>
      ))}

      {/* tepi tegak & bawah dibulatkan (karton tertekuk) */}
      {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz], i) => (
        <mesh key={`v${i}`} position={[sx * XF, BY / 2, sz * ZF]}>
          <cylinderGeometry args={[0.0065, 0.0065, BY, 12]} /><M c={KARTON[(i + 2) % 6]} r={0.95} />
        </mesh>
      ))}
      {[-1, 1].map((sz) => (
        <mesh key={`bx${sz}`} position={[0, 0.0065, sz * ZF]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.0065, 0.0065, BX, 12]} /><M c={KARTON[3]} r={0.95} />
        </mesh>
      ))}
      {[-1, 1].map((sx) => (
        <mesh key={`bz${sx}`} position={[sx * XF, 0.0065, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0065, 0.0065, BZ, 12]} /><M c={KARTON[3]} r={0.95} />
        </mesh>
      ))}

      {/* sambungan pabrik (lidah lem) di sudut -X/+Z + staples */}
      <Muka m="xn">
        <Datar shape={bentukPersegi(0.035, BY - 0.012)} c={KARTON[4]} p={[ZF - 0.018, BY / 2, 0]} d={0.0025} />
        {rentang(6).map((i) => (
          <group key={i} position={[ZF - 0.018, 0.04 + i * 0.065, 0.003]}>
            <Kotak p={[0, 0, 0.0006]} s={[0.016, 0.0018, 0.0012]} c={BAJA[i % 5]} r={0.35} m={0.8} />
            <Kotak p={[-0.0075, 0, 0.0003]} s={[0.0015, 0.0018, 0.0008]} c={BAJA[2]} r={0.35} m={0.8} />
            <Kotak p={[0.0075, 0, 0.0003]} s={[0.0015, 0.0018, 0.0008]} c={BAJA[2]} r={0.35} m={0.8} />
            {/* noda karat kecil */}
            {i % 3 === 1 ? <Datar shape={bentukBulat(0.004)} c="#8a5a2c" p={[0.004, -0.003, -0.0026]} /> : null}
          </group>
        ))}
      </Muka>

      {/* lecet di tiap muka */}
      <Lecet m="zp" w={BX} h={BY} seed={1} />
      <Lecet m="zn" w={BX} h={BY} seed={20} />
      <Lecet m="xp" w={BZ} h={BY} seed={40} />
      <Lecet m="xn" w={BZ} h={BY} seed={60} />

      {/* cetakan muka +Z: panah atas, gelas, merek, label kirim */}
      <Muka m="zp">
        <PanahAtas x={-0.235} y={0.32} />
        <GelasPecah x={-0.16} y={0.32} />
        <Teks s="KARTINDO" x={-0.19} y={0.07} px={0.0036} c="#3a2a1c" />
        <Teks s="MUDAH PECAH" x={-0.19} y={0.04} px={0.0025} c="#7a1f1a" />
      </Muka>
      {/* cetakan muka -Z: cap pabrik, panah, noda air */}
      <Muka m="zn">
        <CapPabrik x={0.19} y={0.2} />
        <PanahAtas x={0.24} y={0.33} />
        <GelasPecah x={0.165} y={0.33} />
        <Teks s="ATAS" x={0.2} y={0.272} px={0.0035} />
        {/* noda air: cincin-cincin pudar */}
        <Datar shape={bentukCincin(0.06, 0.054)} c="#9e7448" p={[-0.03, 0.17, 0]} z={0.0002} d={0.0003} />
        <Datar shape={bentukCincin(0.045, 0.041)} c="#a57b4f" p={[-0.02, 0.165, 0]} z={0.0002} d={0.0003} />
        <Datar shape={bentukBulat(0.05)} c="#b88d5e" p={[-0.03, 0.17, 0]} z={0.00012} d={0.0002} />
        <Teks s="0457" x={-0.2} y={0.32} px={0.0055} c="#1d1d24" />
      </Muka>
      {/* muka +X: stiker kurir oranye di pojok kanan atas */}
      <Muka m="xp">
        <group position={[0.135, 0.33, 0.0004]} rotation={[0, 0, 0.05]}>
          <Datar shape={bentukPersegiBulat(0.11, 0.06, 0.008)} c="#f08a24" d={0.0012} r={0.55} />
          <Datar shape={bentukPersegiBulat(0.1, 0.05, 0.006)} c="#f6f5f0" p={[0, 0, 0.0012]} d={0.0004} r={0.55} />
          <group position={[0, 0, 0.0016]}>
            <Teks s="KILAT" y={0.008} px={0.0026} c="#c4561a" />
            <Datar shape={bentukPersegi(0.07, 0.003)} c="#f08a24" p={[0, -0.006, 0]} />
            <Teks s="ANTAR-07" y={-0.015} px={0.0016} c={TINTA} />
          </group>
        </group>
      </Muka>
      {/* muka -X: lubang pegangan tangan + coretan spidol & nomor */}
      <Muka m="xn">
        <Teks s="NO 0457" x={-0.03} y={0.055} px={0.0042} c="#1d1d24" />
        <Coretan titik={[[-0.11, 0.028, 0], [-0.06, 0.024, 0], [-0.01, 0.03, 0], [0.05, 0.022, 0]]} />
        <PanahAtas x={0.14} y={0.2} />
      </Muka>
    </group>
  );
};

/* ================= TUTUP ATAS + LAKBAN ================= */
const Tutup = () => {
  const sayap = (sz) => {
    const w = ZF - 0.0025;
    const zc = sz * (0.0025 + w / 2);
    return (
      <group key={sz}>
        <mesh position={[0, BY + T / 2, zc]}><boxGeometry args={[BX, T, w]} /><M c={sz > 0 ? KARTON[2] : KARTON[5]} r={0.95} /></mesh>
        {/* lipatan sayap di tepi panjang (membulat) */}
        <mesh position={[0, BY + T / 2, sz * ZF]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[T / 2 + 0.0008, T / 2 + 0.0008, BX, 12]} /><M c={KARTON[1]} r={0.95} />
        </mesh>
        {/* alur gelombang (flute) terlihat di potongan ujung sayap */}
        {[-1, 1].map((sx) => (
          <group key={sx}>
            <mesh position={[sx * (XF + 0.0003), BY + T / 2, zc]}>
              <boxGeometry args={[0.0008, T * 0.55, w]} /><M c="#7d5a36" r={1} />
            </mesh>
            {rentang(Math.floor(w / 0.0055)).map((i) => (
              <mesh key={i} position={[sx * (XF + 0.0006), BY + T / 2 + (i % 2 ? 0.0011 : -0.0011), zc - w / 2 + 0.003 + i * 0.0055]}
                rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.0013, 0.0013, 0.0012, 6]} /><M c="#e2c79f" r={1} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    );
  };
  /* lakban: memanjang di atas sambungan + turun 9 cm di kedua ujung */
  const LB = 0.064;
  const turun = 0.09;
  return (
    <group>
      {sayap(1)}
      {sayap(-1)}
      {/* celah sambungan sayap */}
      <Kotak p={[0, BY + T - 0.001, 0]} s={[BX, 0.002, 0.005]} c="#5a3f22" r={1} />

      {/* lakban atas */}
      <mesh position={[0, TOP + 0.0006, 0]}><boxGeometry args={[BX + 0.002, 0.0012, LB]} /><M c={LAKBAN[0]} r={0.3} op={0.93} /></mesh>
      {/* kerut lakban */}
      {rentang(9).map((i) => (
        <mesh key={i} position={[-XF + 0.05 + i * 0.058 + acak(i) * 0.02, TOP + 0.0013, (acak(i + 7) - 0.5) * 0.03]}
          rotation={[0, 0.3 + acak(i + 3) * 1.2, 0]}>
          <boxGeometry args={[0.002, 0.0008, 0.02 + acak(i + 9) * 0.03]} /><M c={LAKBAN[(i % 3) + 1]} r={0.25} />
        </mesh>
      ))}
      {/* tepi lakban sedikit lebih gelap */}
      {[-1, 1].map((s) => (
        <Kotak key={s} p={[0, TOP + 0.0011, s * (LB / 2 - 0.0015)]} s={[BX, 0.0006, 0.003]} c={LAKBAN[3]} r={0.3} />
      ))}
      {/* ekor lakban turun di ujung ±X */}
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <mesh position={[sx * (XF + 0.0012), TOP - turun / 2, 0]}>
            <boxGeometry args={[0.0012, turun, LB]} /><M c={LAKBAN[1]} r={0.3} op={0.93} />
          </mesh>
          {/* tepi bawah lakban dipotong gerigi (dispenser) */}
          {rentang(8).map((i) => (
            <mesh key={i} position={[sx * (XF + 0.0012), TOP - turun - 0.002, -LB / 2 + 0.004 + i * 0.008]} rotation={[sx * Math.PI / 4, 0, 0]}>
              <boxGeometry args={[0.0012, 0.0045, 0.0045]} /><M c={LAKBAN[1]} r={0.3} />
            </mesh>
          ))}
        </group>
      ))}
      {/* lekuk lakban di tepi atas ujung */}
      {[-1, 1].map((sx) => (
        <mesh key={`k${sx}`} position={[sx * XF, TOP - 0.0005, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0028, 0.0028, LB, 10, 1, false, sx > 0 ? 0 : Math.PI, Math.PI]} /><M c={LAKBAN[2]} r={0.3} ds />
        </mesh>
      ))}

      {/* coretan spidol di sayap */}
      <group position={[-0.19, TOP + 0.0004, -0.12]} rotation={[-Math.PI / 2, 0, 0]}>
        <Teks s="SEGEL" px={0.005} c="#1d1d24" />
        <Coretan titik={[[-0.07, -0.026, 0], [-0.03, -0.03, 0], [0.03, -0.024, 0], [0.07, -0.029, 0]]} />
      </group>
      <group position={[0.03, TOP + 0.0004, 0.13]} rotation={[-Math.PI / 2, 0, 0.08]}>
        <Teks s="07" px={0.009} c="#1d1d24" />
      </group>
    </group>
  );
};

/* ================= TALI STRAPPING PP + KLIP ================= */
const Tali = ({ x, k }) => {
  const w = 0.016;
  const tb = 0.0022;
  const c = TALI[k % 3];
  return (
    <group position={[x, 0, 0]}>
      <Kotak p={[0, TOP + tb / 2 + 0.0012, 0]} s={[w, tb, BZ + 0.004]} c={c} r={0.45} />
      {[-1, 1].map((s) => (
        <Kotak key={s} p={[0, TOP / 2, s * (ZF + tb / 2 + 0.0034)]} s={[w, TOP, tb]} c={TALI[(k + 1) % 3]} r={0.45} />
      ))}
      {/* tali menekan tepi atas (sudut membulat) */}
      {[-1, 1].map((s) => (
        <mesh key={`u${s}`} position={[0, TOP, s * ZF]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.0052, 0.0052, w, 10]} /><M c={c} r={0.45} />
        </mesh>
      ))}
      {/* tekstur emboss tali (garis serong kecil) */}
      {rentang(14).map((i) => (
        <Kotak key={`e${i}`} p={[0, TOP + tb + 0.0013, -ZF + 0.03 + i * 0.03]} s={[w * 0.8, 0.0005, 0.0025]} rot={[0, 0.5, 0]} c={TALI[(k + 2) % 3]} r={0.5} />
      ))}
      {/* klip logam penjepit (seal) */}
      <group position={[0, TOP + tb + 0.003, 0.08 - k * 0.15]}>
        <Kotak p={[0, 0, 0]} s={[w + 0.006, 0.004, 0.034]} c={BAJA[k + 1]} r={0.35} m={0.85} />
        {rentang(4).map((i) => (
          <Kotak key={i} p={[0, 0.0024, -0.012 + i * 0.008]} s={[w + 0.007, 0.0014, 0.002]} c={BAJA[4]} r={0.3} m={0.85} />
        ))}
        {[-1, 1].map((s) => (
          <Kotak key={`l${s}`} p={[s * (w / 2 + 0.0035), -0.002, 0]} s={[0.0012, 0.006, 0.034]} c={BAJA[3]} r={0.35} m={0.85} />
        ))}
      </group>
    </group>
  );
};

/* ================= PITA SEGEL PENGAMAN ================= */
const PitaSegel = ({ hijau }) => {
  const y0 = 0.115;
  const h = 0.05;
  const ekor = 0.13;
  /* pita di muka +X (lebar penuh) */
  const isiPita = (panjang, n, geser = 0) => (
    <group>
      <Datar shape={bentukPersegi(panjang, h)} c="#f4f6f3" d={0.0008} r={0.45} />
      <Datar shape={bentukPersegi(panjang, 0.006)} c={hijau} p={[0, h / 2 - 0.004, 0.0008]} d={0.0004} />
      <Datar shape={bentukPersegi(panjang, 0.006)} c={hijau} p={[0, -h / 2 + 0.004, 0.0008]} d={0.0004} />
      {rentang(n).map((i) => {
        const cx = -panjang / 2 + (i + 0.5) * (panjang / n) + geser;
        return (
          <group key={i} position={[cx, 0, 0.0008]}>
            <Teks s={i % 2 ? 'AMAN' : 'SEGEL'} y={-0.0005} px={0.0028} c={hijau} z={0.0004} />
            {/* pola "VOID" pudar di bawah tulisan */}
            <Datar shape={bentukPersegi(0.002, 0.024)} c="#dfe8e3" p={[panjang / n / 2 - 0.004, 0, 0]} d={0.0002} />
          </group>
        );
      })}
    </group>
  );
  /* pita melilit penuh keempat sisi kotak */
  return (
    <group>
      <Muka m="xp"><group position={[0, y0, 0.0012]}>{isiPita(BZ + 0.002, 5)}</group></Muka>
      <Muka m="xn"><group position={[0, y0, 0.0012]}>{isiPita(BZ + 0.002, 5, 0.01)}</group></Muka>
      <Muka m="zp"><group position={[0, y0, 0.0012]}>{isiPita(BX + 0.002, 6)}</group></Muka>
      <Muka m="zn"><group position={[0, y0, 0.0012]}>{isiPita(BX + 0.002, 6, -0.012)}</group></Muka>
      {/* sudut pita membulat di keempat tepi tegak */}
      {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz], i) => (
        <mesh key={i} position={[sx * XF, y0, sz * ZF]}>
          <cylinderGeometry args={[0.0082, 0.0082, h, 12, 1, true]} /><M c="#f4f6f3" r={0.45} ds />
        </mesh>
      ))}
    </group>
  );
};

/* ================= HASP, STAPLE & GEMBOK ================= */
const Paku = ({ p, rot, r = 0.0042, c = BAJA[3] }) => (
  <group position={p} rotation={rot}>
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[r, r, 0.0015, 16]} /><M c={c} r={0.35} m={0.85} /></mesh>
    <mesh position={[0, 0, 0.001]}><sphereGeometry args={[r * 0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c={KROM[1]} r={0.25} m={0.9} /></mesh>
  </group>
);

const Hasp = () => {
  const lebar = 0.056;
  const yBawah = BY - 0.13;
  return (
    <group>
      {/* pelat engsel di atas tutup */}
      <Kotak p={[XF - 0.04, TOP + 0.0042, 0]} s={[0.072, 0.003, lebar]} c={BAJA[0]} r={0.4} m={0.85} />
      {[[-0.065, -0.017], [-0.065, 0.017], [-0.025, -0.017], [-0.025, 0.017]].map(([dx, dz], i) => (
        <Paku key={i} p={[XF + dx, TOP + 0.0058, dz]} rot={[-Math.PI / 2, 0, 0]} />
      ))}
      {/* bengkokan & laras engsel di tepi atas ujung */}
      {rentang(3).map((i) => (
        <mesh key={i} position={[XF + 0.006, TOP + 0.0042, -lebar / 2 + 0.0095 + i * 0.0185]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0062, 0.0062, 0.017, 20]} /><M c={i === 1 ? BAJA[3] : BAJA[1]} r={0.35} m={0.85} />
        </mesh>
      ))}
      <mesh position={[XF + 0.006, TOP + 0.0042, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0022, 0.0022, lebar + 0.006, 10]} /><M c={KROM[0]} r={0.2} m={0.95} />
      </mesh>
      {/* daun hasp turun di muka depan, dengan celah staple */}
      <group position={[XF + 0.0095, 0, 0]}>
        <Kotak p={[0, (TOP + yBawah) / 2 - 0.002, 0]} s={[0.003, TOP - yBawah - 0.004, lebar]} c={BAJA[1]} r={0.4} m={0.85} />
        {/* rusuk penguat timbul */}
        <Kotak p={[0.002, BY - 0.035, 0]} s={[0.0015, 0.05, 0.01]} c={BAJA[0]} r={0.35} m={0.85} />
        {/* celah staple (gelap) + bibir celah */}
        <Kotak p={[0.0016, yBawah + 0.03, -0.024]} s={[0.0008, 0.011, 0.026]} c="#1a1c1f" r={1} />
        <Kotak p={[0.0018, yBawah + 0.037, -0.024]} s={[0.001, 0.002, 0.03]} c={BAJA[3]} r={0.35} m={0.85} />
      </group>
      {/* pelat staple di bawah daun hasp */}
      <group position={[XF + 0.003, yBawah + 0.005, -0.024]}>
        <Kotak p={[0, 0, 0]} s={[0.004, 0.06, 0.04]} c={BAJA[2]} r={0.45} m={0.8} />
        {[[-0.02, -0.013], [-0.02, 0.013]].map(([dy, dz], i) => (
          <Paku key={i} p={[0.0022, dy, dz]} rot={[0, Math.PI / 2, 0]} r={0.0035} />
        ))}
      </group>
      {/* gelang staple (U mendatar menembus celah daun) */}
      <group position={[XF, yBawah + 0.03, -0.024]}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0.0175, 0, s * 0.009]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.003, 0.003, 0.025, 12]} /><M c={KROM[1]} r={0.25} m={0.9} />
          </mesh>
        ))}
        <mesh position={[0.03, 0, 0]} rotation={[Math.PI / 2, 0, -Math.PI / 2]}>
          <torusGeometry args={[0.009, 0.003, 12, 24, Math.PI]} /><M c={KROM[1]} r={0.25} m={0.9} />
        </mesh>
      </group>
    </group>
  );
};
/* torus setengah di atas dibuat dari arc π mulai sudut 0 → perlu diputar supaya melengkung ke +X; lihat Gembok untuk gagang */

const Gembok = ({ goyang }) => {
  const ys = BY - 0.1;     // ketinggian staple
  const zs = -0.024;
  const xa = XF + 0.026;   // sumbu gagang
  const gs = 0.024;        // setengah jarak kaki gagang
  const bw = 0.078, bh = 0.066, bt = 0.03;
  const plat = 8;
  return (
    <group position={[xa, ys, zs]} rotation={[goyang, 0, 0]}>
      {/* gagang (shackle) krom: dua kaki + busur, kaki kiri menembus staple */}
      <group position={[0, 0, gs]}>
        <mesh position={[0, 0.018, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[gs, 0.0048, 16, 40, Math.PI]} /><M c={KROM[0]} r={0.15} m={0.95} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, -0.006, s * gs]}>
            <cylinderGeometry args={[0.0048, 0.0048, 0.048, 16]} /><M c={KROM[s > 0 ? 2 : 0]} r={0.15} m={0.95} />
          </mesh>
        ))}
        {/* kerah gagang di atas badan */}
        {[-1, 1].map((s) => (
          <mesh key={`k${s}`} position={[0, -0.028, s * gs]}>
            <cylinderGeometry args={[0.0068, 0.0075, 0.004, 16]} /><M c={BAJA[0]} r={0.3} m={0.85} />
          </mesh>
        ))}
        {/* badan gembok berlapis (laminated) */}
        <group position={[0, -0.03 - bh / 2, 0]}>
          {rentang(plat).map((i) => {
            const h = bh / plat;
            const sisip = i % 2 ? 0.0012 : 0;
            return (
              <mesh key={i} position={[0, bh / 2 - h * (i + 0.5), 0]}>
                <boxGeometry args={[bt - sisip, h * 0.94, bw - sisip]} /><M c={BAJA[i % 5]} r={0.38} m={0.85} />
              </mesh>
            );
          })}
          {/* paku keling 4 sudut (depan & belakang) */}
          {[-1, 1].map((sx) => [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b], i) => (
            <mesh key={`${sx}${i}`} position={[sx * (bt / 2 + 0.0006), a * (bh / 2 - 0.008), b * (bw / 2 - 0.008)]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.0038, 0.0038, 0.0016, 16]} /><M c={KROM[1]} r={0.2} m={0.9} />
            </mesh>
          )))}
          {/* pelindung bawah karet hitam */}
          <mesh position={[0, -bh / 2 - 0.0035, 0]}>
            <boxGeometry args={[bt + 0.002, 0.007, bw + 0.002]} /><M c="#1f2124" r={0.85} />
          </mesh>
          {/* silinder kunci kuningan di muka depan */}
          <group position={[bt / 2 + 0.001, -0.008, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.0115, 0.0115, 0.003, 32]} /><M c={KUNINGAN[1]} r={0.3} m={0.9} /></mesh>
            <mesh position={[0.0012, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.0085, 0.0085, 0.003, 32]} /><M c={KUNINGAN[2]} r={0.25} m={0.9} /></mesh>
            {/* lubang kunci */}
            <Kotak p={[0.0029, -0.001, 0]} s={[0.0008, 0.011, 0.0022]} c="#141414" r={1} />
            <Kotak p={[0.0029, 0.0042, 0]} s={[0.0008, 0.0022, 0.0042]} c="#141414" r={1} />
          </group>
          {/* stempel merek di muka depan */}
          <group position={[bt / 2 + 0.0005, 0.016, 0]} rotation={[0, Math.PI / 2, 0]}>
            <Teks s="KUAT" px={0.0024} c="#4a4f55" z={0.0002} />
          </group>
          {/* goresan di badan */}
          {rentang(3).map((i) => (
            <Kotak key={`g${i}`} p={[bt / 2 + 0.0004, -0.02 + acak(i + 31) * 0.03, -0.025 + acak(i + 33) * 0.05]}
              s={[0.0004, 0.0008, 0.012 + acak(i + 35) * 0.01]} rot={[acak(i + 37) * 0.8 - 0.4, 0, 0]} c={KROM[2]} r={0.3} m={0.9} />
          ))}
        </group>
      </group>
    </group>
  );
};

/* ================= SEGEL PLASTIK TARIK (pull-tight) ================= */
const SegelPlastik = ({ hijau, goyang }) => {
  const zMata = 0.13;
  const yMata = BY - 0.075;
  return (
    <group position={[XF, yMata, zMata]}>
      {/* mata baut (screw eye) */}
      <mesh position={[0.004, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.007, 0.007, 0.003, 16]} /><M c={BAJA[1]} r={0.35} m={0.85} /></mesh>
      <mesh position={[0.012, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.0022, 0.0022, 0.014, 10]} /><M c={BAJA[0]} r={0.35} m={0.85} /></mesh>
      <mesh position={[0.025, 0, 0]}><torusGeometry args={[0.0075, 0.0022, 10, 24]} /><M c={KROM[1]} r={0.25} m={0.9} /></mesh>
      {/* tali segel melingkar menembus mata */}
      <group position={[0.025, 0, 0]} rotation={[goyang, 0, 0]}>
        <mesh position={[0, -0.017, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.017, 0.0022, 10, 32]} /><M c={hijau} r={0.45} />
        </mesh>
        {/* kepala pengunci */}
        <group position={[0, -0.04, 0]}>
          <Kotak p={[0, 0, 0]} s={[0.008, 0.016, 0.014]} c={hijau} r={0.4} />
          {rentang(3).map((i) => <Kotak key={i} p={[0.0042, 0.005 - i * 0.005, 0]} s={[0.001, 0.0015, 0.012]} c="#17805F" r={0.4} />)}
          {/* bendera label bernomor */}
          <group position={[0, -0.03, 0]}>
            <mesh><boxGeometry args={[0.003, 0.044, 0.034]} /><M c={hijau} r={0.45} /></mesh>
            <Kotak p={[0.0017, 0, 0]} s={[0.0005, 0.036, 0.028]} c="#2BB58C" r={0.4} />
            <group position={[0.0021, 0.006, 0]} rotation={[0, Math.PI / 2, 0]}>
              <Teks s="0457" px={0.0018} c="#ffffff" z={0.0002} e="#ffffff" />
            </group>
            {/* kode batang mini */}
            {rentang(10).map((i) => (
              <Kotak key={`b${i}`} p={[0.0021, -0.01, -0.011 + i * 0.0024]} s={[0.0004, 0.008, 0.0009 + (i % 3) * 0.0004]} c="#ffffff" />
            ))}
          </group>
          {/* ekor tali sisa tarikan */}
          <mesh position={[0, -0.002, 0.02]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[0.0018, 0.004, 0.03]} /><M c={hijau} r={0.45} />
          </mesh>
          {rentang(6).map((i) => (
            <Kotak key={`r${i}`} p={[0.0011, -0.002 - (i * 0.005 + 0.0025) * Math.sin(0.25), 0.0075 + i * 0.005]} s={[0.0007, 0.0042, 0.0012]} rot={[0.25, 0, 0]} c="#17805F" />
          ))}
        </group>
      </group>
    </group>
  );
};

/* ================= LENCANA CENTANG HIJAU ================= */
const bentukRoset = (() => {
  const s = new THREE.Shape();
  const n = 192;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 0.12 * (1 + 0.055 * Math.cos(a * 16));
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  return s;
})();
const TEBAL_R = 0.02;
const Lencana = ({ hijau, frame }) => {
  const f = frame;
  const naik = Math.sin(f / 18) * 0.015;
  // muka lencana menghadap kamera (+Z dunia) dengan sedikit serong, lalu berayun ±0.3 rad
  const ayun = 0.15 - Math.PI / 2 + Math.sin(f / 30) * 0.3;
  const miring = Math.sin(f / 23) * 0.06;
  const p = (f % 45) / 45;
  const hc = new THREE.Color(hijau);
  const gelap = '#' + hc.clone().multiplyScalar(0.72).getHexString();
  const terang = '#' + hc.clone().lerp(new THREE.Color('#ffffff'), 0.25).getHexString();
  const goresCentang = [[[-0.052, 0.004], [-0.016, -0.036]], [[-0.016, -0.036], [0.056, 0.05]]];
  return (
    <group position={[0, TOP + 0.2 + 0.13 + naik, 0]}>
      {/* bayangan lembut di lakban (lingkaran gelap pudar, ikut naik-turun) */}
      <mesh position={[0, -0.2 - 0.13 - naik + 0.0035, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={1 - naik * 3}>
        <circleGeometry args={[0.085, 40]} /><meshBasicMaterial color="#3b2a18" transparent opacity={0.16} depthWrite={false} />
      </mesh>
      <group rotation={[0, ayun, miring]}>
        {/* badan roset bergerigi, ditegakkan menghadap +X lokal */}
        <group rotation={[0, Math.PI / 2, 0]}>
          <mesh position={[0, 0, -TEBAL_R / 2]}>
            <extrudeGeometry args={[bentukRoset, { depth: TEBAL_R, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 4, curveSegments: 64 }]} />
            <M c={hijau} r={0.35} m={0.1} e={hijau} ei={0.12} />
          </mesh>
          {/* dua sisi: cincin putih, cakram dalam, centang tebal */}
          {[1, -1].map((s) => (
            <group key={s} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
              <mesh position={[0, 0, TEBAL_R / 2 + 0.005]}>
                <torusGeometry args={[0.094, 0.0045, 12, 64]} /><M c="#ffffff" r={0.3} e="#ffffff" ei={0.25} />
              </mesh>
              <mesh position={[0, 0, TEBAL_R / 2 + 0.0035]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.086, 0.086, 0.003, 64]} /><M c={gelap} r={0.4} />
              </mesh>
              {/* titik-titik hias di cincin luar */}
              {rentang(16).map((i) => {
                const a = (i / 16) * Math.PI * 2;
                return (
                  <mesh key={i} position={[Math.cos(a) * 0.108, Math.sin(a) * 0.108, TEBAL_R / 2 + 0.0045]}>
                    <sphereGeometry args={[0.003, 12, 8]} /><M c={terang} r={0.3} />
                  </mesh>
                );
              })}
              {/* centang (kapsul membulat) */}
              {goresCentang.map(([a, b], i) => {
                const dx = b[0] - a[0];
                const dy = b[1] - a[1];
                const len = Math.hypot(dx, dy);
                return (
                  <group key={i}>
                    <mesh position={[(a[0] + b[0]) / 2 - 0.003, (a[1] + b[1]) / 2 - 0.004, TEBAL_R / 2 + 0.006]}
                      rotation={[0, 0, Math.atan2(dy, dx) - Math.PI / 2]} scale={[1, 1, 0.5]}>
                      <capsuleGeometry args={[0.0145, len, 8, 20]} /><M c={gelap} r={0.5} />
                    </mesh>
                    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, TEBAL_R / 2 + 0.009]}
                      rotation={[0, 0, Math.atan2(dy, dx) - Math.PI / 2]} scale={[1, 1, 0.55]}>
                      <capsuleGeometry args={[0.0145, len, 8, 20]} /><M c="#ffffff" r={0.3} e="#ffffff" ei={0.35} />
                    </mesh>
                  </group>
                );
              })}
            </group>
          ))}
          {/* cincin denyut melebar & memudar */}
          <mesh scale={1 + p * 0.7}>
            <torusGeometry args={[0.13, 0.004, 8, 64]} />
            <meshBasicMaterial color={hijau} transparent opacity={0.55 * (1 - p)} depthWrite={false} />
          </mesh>
        </group>
      </group>
      {/* kilau bintang berkelip di sekitar lencana */}
      {rentang(6).map((i) => {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        const r = 0.17 + acak(i + 70) * 0.05;
        const k = Math.max(0, Math.sin(f / 7 + i * 2.1));
        return (
          <group key={i} position={[Math.cos(a) * r * 0.75, Math.sin(a) * r, Math.sin(a + 1) * 0.06]} scale={0.25 + k * 0.85}>
            <mesh><octahedronGeometry args={[0.012, 0]} /><M c="#fffbe6" e="#fff3b0" ei={1} r={0.3} /></mesh>
            <mesh scale={[0.25, 1.8, 0.25]}><octahedronGeometry args={[0.012, 0]} /><M c="#fffbe6" e="#fff3b0" ei={1} /></mesh>
            <mesh scale={[1.8, 0.25, 0.25]}><octahedronGeometry args={[0.012, 0]} /><M c="#fffbe6" e="#fff3b0" ei={1} /></mesh>
          </group>
        );
      })}
    </group>
  );
};

/* ================= KOMPONEN UTAMA ================= */
export default function IkonSegelKemasan(props) {
  const f = props.frame || 0;
  const hijau = rapikan(props.warna) || HIJAU0;
  const goyangGembok = Math.sin(f / 22) * 0.05;
  const goyangSegel = Math.sin(f / 17 + 1) * 0.09;
  return (
    <group>
      {/* kotak diputar 45°: ujung bersegel (+X lokal) menghadap serong ke kamera, terlihat baik saat hadap kanan maupun depan */}
      <group rotation={[0, -Math.PI / 4, 0]}>
      {/* bentuk utama: kotak kardus */}
      <BadanKotak />
      <Tutup />
      {/* bentuk kedua: tali, pita segel, hasp & gembok */}
      <Tali x={-0.1} k={0} />
      <Tali x={0.12} k={1} />
      <PitaSegel hijau={hijau} />
      {/* ujung depan (+X) dan ujung belakang (-X, diputar 180°) sama-sama dikunci & disegel */}
      {[0, 1].map((k) => (
        <group key={k} rotation={[0, k * Math.PI, 0]}>
          <Hasp />
          <Gembok goyang={k ? -goyangGembok * 0.8 : goyangGembok} />
          <SegelPlastik hijau={hijau} goyang={k ? Math.sin(f / 19 + 2) * 0.08 : goyangSegel} />
        </group>
      ))}
      {/* label kirim di muka +Z (terlihat kamera saat hadap kanan) */}
      <Muka m="zp">
        <group position={[0.01, 0.27, 0.0004]} rotation={[0, 0, -0.03]}>
          <LabelKirim hijau={hijau} />
        </group>
      </Muka>
      </group>
      {/* ikon: lencana centang hijau melayang */}
      <Lencana hijau={hijau} frame={f} />
    </group>
  );
}
