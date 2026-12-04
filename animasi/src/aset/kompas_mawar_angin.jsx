import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Mawar angin khas atlas (garis tengah ±50 cm), medali dua muka di atas dudukan putar kayu & kuningan.
 *
 * Acuan benda nyata:
 *  - mawar angin peta laut / atlas abad 17-18: bintang 4 arah utama panjang, 4 arah antara lebih pendek,
 *    8 sinar kecil; tiap sinar dibelah dua nada (terang & gelap) seperti kena cahaya; 32 garis mata angin;
 *    cincin derajat belang; penanda utara berbentuk fleur-de-lis; huruf arah U (utara), T (timur), S (selatan), B (barat)
 *  - pajangan meja antik: piringan kayu/kuningan berbingkai, paku keling, poros atas-bawah pada garpu penyangga,
 *    kaki bubut bertingkat, alas bundar berlapis dengan pelat nama dan kaki bola
 *
 * Arah: muka menghadap +X (dibangun menghadap +Z lalu diputar). Muka belakang identik, jadi aman dilihat dari dua sisi.
 * Gerak (dari props.frame): cincin derajat berputar pelan searah jarum jam, cincin mata angin berputar berlawanan,
 * medali berayun menoleh pelan pada porosnya, bintang utama bergetar halus seperti jarum kompas (U tetap di atas),
 * kilau berkelip dan permata pusat berdenyut.
 */
export const meta = {
  nama: 'kompas_mawar_angin',
  jenis: 'properti',
  keterangan: 'ornamen mawar angin atlas kuning-krem 50 cm berhuruf U di utara, dua muka, di dudukan kayu-kuningan, berputar pelan (hadap depan)',
  ukuran: 0.72,
};

/* ================= util ================= */
const PI = Math.PI;
const TAU = PI * 2;
const acak = (i) => { const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };
const deret = (n) => Array.from({ length: n }, (_, i) => i);
/* sudut kompas: 0 = utara (atas), searah jarum jam */
const arah = (a, r, z = 0) => [Math.sin(a) * r, Math.cos(a) * r, z];
const HALUS = { garisTipis: 0 };
const GARIS = { garisTipis: 0.35 };

/* ================= warna ================= */
const KUNING = ['#ffd04f', '#f0b32e', '#ffe588', '#c98a1c'];
const KRIM = ['#ffe6a0', '#fbd37e', '#fff2c2', '#e3bb66'];
const EMAS = ['#d9ac4a', '#f2d27c', '#b58a32', '#8d6723'];
const COKELAT = ['#6b4423', '#4e2f18', '#87582f', '#3a2312'];
const MERAH = ['#b4442f', '#8f2f22'];
const HIJAU_LAUT = ['#4f7f7a', '#386059'];

/* ================= material & primitif ================= */
/* pendar sangat tipis agar kuning-krem tidak kusam. Dijaga di bawah ambang "menyala" Gaya.jsx (jumlah RGB linear 0,05),
   dan tidak bergantung pada emissiveIntensity karena gaya gambar hanya menyalin warna emissive. */
const TERANG = new Set([...KUNING, ...KRIM]);
const hangat = (c) => {
  const w = new THREE.Color(c);
  return '#' + w.multiplyScalar(0.045 / Math.max(0.05, w.r + w.g + w.b)).getHexString();
};
const M = ({ c, r = 0.65, m = 0, e, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || (TERANG.has(c) ? hangat(c) : '#000000')}
    transparent={op != null} opacity={op ?? 1} />
);
/* kuningan: logam hangat; sedikit emissive agar tetap kuning di gaya non-PBR */
const Logam = ({ c = EMAS[0], r = 0.34 }) => <M c={c} r={r} m={0.45} e="#2a1d04" />;

const Kotak = ({ p, s, c, r, m, rot, ud = HALUS }) => (
  <mesh position={p} rotation={rot} userData={ud}><boxGeometry args={s} /><M c={c} r={r} m={m} /></mesh>
);
const Sil = ({ p, rt, rb, h, c, r, m, rot, seg = 40, logam, ud = HALUS }) => (
  <mesh position={p} rotation={rot} userData={ud}>
    <cylinderGeometry args={[rt, rb ?? rt, h, seg]} />{logam ? <Logam c={c} r={r} /> : <M c={c} r={r} m={m} />}
  </mesh>
);
const Bola = ({ p, rad, c, r, m, sk, logam, e, seg = 20 }) => (
  <mesh position={p} scale={sk} userData={HALUS}>
    <sphereGeometry args={[rad, seg, Math.max(8, (seg * 0.7) | 0)]} />{logam ? <Logam c={c} r={r} /> : <M c={c} r={r} m={m} e={e} />}
  </mesh>
);
const Torus = ({ p, R, t, c, r = 0.35, rot, arc = TAU, seg = 96, logam = true, ud = HALUS }) => (
  <mesh position={p} rotation={rot} userData={ud}>
    <torusGeometry args={[R, t, 12, seg, arc]} />{logam ? <Logam c={c} r={r} /> : <M c={c} r={r} />}
  </mesh>
);

/* batang dari titik a ke b pada bidang XY */
const Garis = ({ a, b, w, t = 0.0012, z, c, logam }) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z]} rotation={[0, 0, Math.atan2(dy, dx)]} userData={HALUS}>
      <boxGeometry args={[Math.hypot(dx, dy), w, t]} />{logam ? <Logam c={c} /> : <M c={c} r={0.7} />}
    </mesh>
  );
};

/* poligon datar di-extrude (dengan bevel kecil) */
const Prisma = ({ titik, z = 0, d = 0.006, bevel = 0.0012, c, r = 0.5, m = 0, ud = HALUS }) => {
  const g = useMemo(() => {
    const s = new THREE.Shape(titik.map((p) => new THREE.Vector2(p[0], p[1])));
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2 });
  }, [JSON.stringify(titik), d, bevel]);
  return <mesh geometry={g} position={[0, 0, z]} userData={ud}><M c={c} r={r} m={m} /></mesh>;
};

/* cincin pipih / juring cincin */
const Juring = ({ R1, R2, a0 = 0, a1 = TAU, z, d = 0.003, c, r = 0.65 }) => {
  const g = useMemo(() => {
    const n = Math.max(3, Math.ceil(((a1 - a0) / TAU) * 128));
    const s = new THREE.Shape();
    const titik = (a, R) => [Math.sin(a) * R, Math.cos(a) * R];
    deret(n + 1).forEach((i) => {
      const p = titik(a0 + ((a1 - a0) * i) / n, R2);
      if (i === 0) s.moveTo(...p); else s.lineTo(...p);
    });
    deret(n + 1).forEach((i) => s.lineTo(...titik(a1 - ((a1 - a0) * i) / n, R1)));
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  }, [R1, R2, a0, a1, d]);
  return <mesh geometry={g} position={[0, 0, z]} userData={HALUS}><M c={c} r={r} /></mesh>;
};

/* satu sinar bintang: dua belahan (terang & gelap) bergaris tepi gelap */
const Sinar = ({ a, panjang, lebar, pangkal, z, d, terang, gelap, tepi = COKELAT[1] }) => {
  const ujung = [0, panjang];
  const kiri = [-lebar, pangkal];
  const kanan = [lebar, pangkal];
  return (
    <group rotation={[0, 0, -a]}>
      {/* alas tepi gelap */}
      <Prisma titik={[[0, 0], [lebar + 0.004, pangkal - 0.001], [0, panjang + 0.008], [-lebar - 0.004, pangkal - 0.001]]}
        z={z} d={d * 0.45} bevel={0} c={tepi} />
      <Prisma titik={[[-0.0003, 0], [-0.0003, ujung[1]], kiri]} z={z + d * 0.4} d={d} c={terang} r={0.42} />
      <Prisma titik={[[0.0003, 0], kanan, [0.0003, ujung[1]]]} z={z + d * 0.4} d={d} c={gelap} r={0.5} />
      {/* tulang tengah & paku di bahu sinar */}
      <Garis a={[0, pangkal * 0.7]} b={[0, panjang * 0.93]} w={0.0014} z={z + d * 1.4 + 0.0016} c={EMAS[1]} logam />
      <Bola p={[0, pangkal + (panjang - pangkal) * 0.22, z + d * 1.4 + 0.0022]} rad={0.0028} c={EMAS[1]} logam seg={12} />
    </group>
  );
};

/* ================= huruf timbul ================= */
const busur = (cx, cy, rx, ry, a0, a1, n = 10) => deret(n + 1).map((i) => {
  const a = a0 + ((a1 - a0) * i) / n;
  return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
});
/* koordinat huruf dalam kotak -0.5..0.5 (lebar) x -0.65..0.65 (tinggi) */
const GLIF = {
  U: [[[-0.46, 0.65], [-0.46, -0.18], ...busur(0, -0.18, 0.46, 0.47, PI, TAU, 14), [0.46, 0.65]]],
  T: [[[-0.5, 0.65], [0.5, 0.65]], [[0, 0.65], [0, -0.65]]],
  S: [[...busur(0, 0.33, 0.42, 0.32, 0.12 * PI, 1.5 * PI, 12), ...busur(0, -0.33, 0.45, 0.32, 0.5 * PI, -0.85 * PI, 12)]],
  B: [[[-0.4, -0.65], [-0.4, 0.65]], [[-0.4, 0.65], ...busur(0.05, 0.34, 0.34, 0.31, PI / 2, -PI / 2, 8), [-0.4, 0.03]],
    [[-0.4, 0.03], ...busur(0.08, -0.31, 0.39, 0.34, PI / 2, -PI / 2, 8), [-0.4, -0.65]]],
};
Object.assign(GLIF, {
  A: [[[-0.45, -0.65], [0, 0.65], [0.45, -0.65]], [[-0.28, -0.18], [0.28, -0.18]]],
  R: [[[-0.4, -0.65], [-0.4, 0.65]], [[-0.4, 0.65], ...busur(0.05, 0.32, 0.36, 0.33, PI / 2, -PI / 2, 8), [-0.4, -0.01]], [[0, -0.01], [0.44, -0.65]]],
});
const Huruf = ({ h, p, skala, tebal = 0.2, c, z = 0, serif = true }) => (
  <group position={[p[0], p[1], z]}>
    {GLIF[h].map((garis, j) => (
      <group key={j}>
        {garis.slice(1).map((b, i) => (
          <Garis key={i} a={[garis[i][0] * skala, garis[i][1] * skala]} b={[b[0] * skala, b[1] * skala]}
            w={tebal * skala} t={0.005} z={0} c={c} />
        ))}
        {/* sambungan membulat */}
        {garis.map((q, i) => (
          <Sil key={i} p={[q[0] * skala, q[1] * skala, 0]} rt={(tebal * skala) / 2} h={0.005} rot={[PI / 2, 0, 0]} c={c} seg={12} />
        ))}
      </group>
    ))}
    {/* kait (serif) di ujung huruf */}
    {serif && h === 'U' && [-0.46, 0.46].map((x) => (
      <Kotak key={x} p={[x * skala, 0.65 * skala, 0]} s={[0.46 * skala, 0.11 * skala, 0.0052]} c={c} />
    ))}
  </group>
);

/* medalion huruf arah di tepi */
const Medalion = ({ h, a, R, rad, utama }) => {
  const p = arah(a, R);
  return (
    <group position={[p[0], p[1], 0]}>
      <Sil p={[0, 0, 0.022]} rt={rad} h={0.014} rot={[PI / 2, 0, 0]} c={COKELAT[0]} r={0.6} />
      <Sil p={[0, 0, 0.0295]} rt={rad * 0.9} h={0.004} rot={[PI / 2, 0, 0]} c={utama ? KRIM[2] : KRIM[0]} r={0.55} />
      <Torus p={[0, 0, 0.031]} R={rad * 0.92} t={rad * 0.11} c={EMAS[0]} seg={48} />
      <Torus p={[0, 0, 0.032]} R={rad * 0.7} t={0.0009} c={utama ? MERAH[0] : EMAS[3]} seg={40} logam={false} />
      <Huruf h={h} p={[0, 0]} skala={rad * (utama ? 0.92 : 0.82)} tebal={utama ? 0.24 : 0.2} c={utama ? MERAH[1] : COKELAT[1]} z={0.034} />
      {deret(utama ? 8 : 4).map((i) => (
        <Bola key={i} p={arah((i / (utama ? 8 : 4)) * TAU + PI / 4, rad * 0.92, 0.036)} rad={rad * 0.085} c={EMAS[1]} logam seg={10} />
      ))}
    </group>
  );
};

/* fleur-de-lis penanda utara */
const FleurDeLis = ({ z }) => (
  <group>
    <Prisma titik={[[0, 0.062], [0.011, 0.043], [0.013, 0.029], [0.005, 0.008], [-0.005, 0.008], [-0.013, 0.029], [-0.011, 0.043]]}
      z={z} d={0.007} c={MERAH[0]} r={0.45} />
    {[-1, 1].map((s) => (
      <group key={s}>
        <Prisma titik={[[0.004, 0.01], [0.012, 0.032], [0.026, 0.04], [0.038, 0.033], [0.039, 0.019], [0.031, 0.015], [0.03, 0.026],
          [0.022, 0.028], [0.015, 0.018], [0.011, 0.007]].map(([x, y]) => [x * s, y])} z={z} d={0.006} c={KUNING[1]} />
        <Bola p={[0.032 * s, 0.016, z + 0.006]} rad={0.0038} c={EMAS[1]} logam seg={12} />
        <Prisma titik={[[0.003, 0], [0.018, -0.015], [0.01, -0.017], [0.002, -0.008]].map(([x, y]) => [x * s, y])} z={z} d={0.005} c={KUNING[1]} />
      </group>
    ))}
    <Prisma titik={[[0, 0], [0.006, -0.012], [0, -0.022], [-0.006, -0.012]]} z={z} d={0.006} c={MERAH[1]} />
    <Kotak p={[0, 0.004, z + 0.007]} s={[0.034, 0.008, 0.006]} c={COKELAT[1]} />
    <Kotak p={[0, 0.004, z + 0.0108]} s={[0.029, 0.003, 0.002]} c={EMAS[1]} />
  </group>
);

/* ================= satu muka mawar angin (menghadap +Z, pusat di 0,0) ================= */
const Muka = ({ frame, fps }) => {
  const t = frame / fps;
  const putarDerajat = -t * (TAU / 36);   // 1 putaran / 36 dtk, searah jarum jam
  const putarAngin = t * (TAU / 24);      // berlawanan arah
  const getar = Math.sin(t * 2.1) * 0.025 + Math.sin(t * 5.3) * 0.007;
  const denyut = 0.5 + 0.5 * Math.sin(t * 3);
  return (
    <group>
      {/* ---- kertas dasar & noda usia ---- */}
      <Sil p={[0, 0, 0.012]} rt={0.226} h={0.004} rot={[PI / 2, 0, 0]} c={KRIM[1]} r={0.9} seg={96} />
      <Juring R1={0.0} R2={0.178} z={0.0135} d={0.0012} c={KRIM[0]} r={0.9} />
      {deret(46).map((i) => (
        <Sil key={i} p={arah(acak(i) * TAU, 0.04 + acak(i + 50) * 0.13, 0.0149 + i * 0.000004)} rt={0.0015 + acak(i + 99) * 0.0045}
          h={0.0004} rot={[PI / 2, 0, 0]} c={[KRIM[3], '#d2ae6c', KRIM[1]][i % 3]} r={0.95} seg={10} />
      ))}

      {/* ---- 32 garis mata angin (rhumb) ---- */}
      {deret(32).map((i) => {
        const a = (i / 32) * TAU;
        return <Garis key={i} a={arah(a, 0.03)} b={arah(a, 0.177)} w={i % 2 ? 0.0006 : 0.0011} z={0.0158}
          c={i % 4 === 0 ? COKELAT[0] : i % 2 ? MERAH[0] : HIJAU_LAUT[0]} />;
      })}

      {/* ---- cincin mata angin dalam (berputar berlawanan) ---- */}
      <group rotation={[0, 0, putarAngin]}>
        {deret(32).map((i) => (
          <Juring key={i} R1={0.103} R2={0.117} a0={(i / 32) * TAU} a1={((i + 1) / 32) * TAU} z={0.0162} d={0.0024}
            c={[COKELAT[0], KRIM[2], KUNING[1], KRIM[2]][i % 4]} />
        ))}
        <Torus p={[0, 0, 0.019]} R={0.103} t={0.0018} c={EMAS[2]} />
        <Torus p={[0, 0, 0.019]} R={0.117} t={0.0018} c={EMAS[2]} />
        {deret(8).map((i) => (
          <group key={i} position={arah((i / 8) * TAU + TAU / 16, 0.11, 0.021)} rotation={[0, 0, -((i / 8) * TAU + TAU / 16)]}>
            <Prisma titik={[[0, 0.012], [0.0055, 0], [0, -0.012], [-0.0055, 0]]} d={0.003} c={i % 2 ? MERAH[0] : HIJAU_LAUT[0]} />
            <Bola p={[0, 0, 0.0045]} rad={0.0025} c={EMAS[1]} logam seg={10} />
          </group>
        ))}
      </group>

      {/* ---- cincin derajat luar (berputar searah jarum jam) ---- */}
      <group rotation={[0, 0, putarDerajat]}>
        {deret(36).map((i) => (
          <Juring key={i} R1={0.18} R2={0.19} a0={(i / 36) * TAU} a1={((i + 1) / 36) * TAU} z={0.0145} d={0.003}
            c={i % 2 ? KRIM[2] : i % 6 === 0 ? MERAH[1] : COKELAT[1]} />
        ))}
        <Juring R1={0.19} R2={0.214} z={0.0145} d={0.0028} c={KUNING[0]} r={0.55} />
        {deret(144).map((i) => {
          const a = (i / 144) * TAU;
          const besar = i % 12 === 0, sedang = i % 4 === 0;
          return <Garis key={i} a={arah(a, 0.192)} b={arah(a, besar ? 0.207 : sedang ? 0.202 : 0.197)}
            w={besar ? 0.0022 : 0.0009} z={0.018} c={COKELAT[1]} />;
        })}
        {/* 12 penanda sektor: belah ketupat & titik, supaya putaran terlihat */}
        {deret(12).map((i) => {
          const a = (i / 12) * TAU + TAU / 24;
          return (
            <group key={i} position={arah(a, 0.207, 0.019)} rotation={[0, 0, -a]}>
              {i % 3 === 0
                ? <Prisma titik={[[0, 0.007], [0.007, 0], [0, -0.007], [-0.007, 0]]} d={0.003} c={MERAH[0]} />
                : <Bola p={[0, 0, 0.001]} rad={0.0035} c={i % 2 ? HIJAU_LAUT[0] : COKELAT[0]} seg={12} />}
            </group>
          );
        })}
        <Torus p={[0, 0, 0.018]} R={0.18} t={0.0022} c={EMAS[0]} />
        <Torus p={[0, 0, 0.018]} R={0.19} t={0.0016} c={EMAS[2]} />
        <Torus p={[0, 0, 0.018]} R={0.214} t={0.0022} c={EMAS[0]} />
      </group>

      {/* ---- bingkai luar tetap: kuningan bertingkat + manik + paku keling ---- */}
      <Juring R1={0.216} R2={0.232} z={0.012} d={0.012} c={COKELAT[0]} r={0.55} />
      <Torus p={[0, 0, 0.024]} R={0.219} t={0.0034} c={EMAS[1]} seg={128} />
      <Torus p={[0, 0, 0.022]} R={0.235} t={0.0085} c={EMAS[0]} seg={128} />
      {deret(72).map((i) => (
        <Bola key={i} p={arah((i / 72) * TAU, 0.227, 0.0255)} rad={0.0031} c={i % 2 ? EMAS[1] : KRIM[0]} logam seg={10} />
      ))}
      {deret(16).map((i) => {
        const a = (i / 16) * TAU + TAU / 32;
        return (
          <group key={i} position={arah(a, 0.235, 0.0305)}>
            <Sil rt={0.0052} rb={0.006} h={0.003} rot={[PI / 2, 0, 0]} c={EMAS[2]} logam seg={16} />
            <Kotak p={[0, 0, 0.0018]} s={[0.0075, 0.0013, 0.0008]} c={COKELAT[3]} rot={[0, 0, acak(i + 7) * PI]} />
          </group>
        );
      })}

      {/* ---- bintang: 16 sinar rambut, 8 sinar tengah, 4 arah antara, 4 arah utama ---- */}
      <group rotation={[0, 0, getar]}>
        {deret(16).map((i) => {
          const a = (i / 16) * TAU + TAU / 32;
          return <Sinar key={i} a={a} panjang={0.099} lebar={0.006} pangkal={0.045} z={0.021} d={0.002} terang={KRIM[1]} gelap={HIJAU_LAUT[0]} />;
        })}
        {deret(8).map((i) => {
          const a = (i / 8) * TAU + TAU / 16;
          return <Sinar key={i} a={a} panjang={0.128} lebar={0.012} pangkal={0.043} z={0.024} d={0.0028} terang={KRIM[2]} gelap={MERAH[0]} />;
        })}
        {deret(4).map((i) => (
          <Sinar key={i} a={(i / 4) * TAU + TAU / 8} panjang={0.16} lebar={0.022} pangkal={0.043} z={0.028} d={0.0036} terang={KRIM[0]} gelap={KUNING[3]} />
        ))}
        {deret(4).map((i) => (
          <Sinar key={i} a={(i / 4) * TAU} panjang={0.196} lebar={0.031} pangkal={0.047} z={0.033} d={0.0046} terang={KUNING[2]} gelap={KUNING[1]} />
        ))}
      </group>

      {/* ---- pusat: roset berlapis & permata ---- */}
      <Sil p={[0, 0, 0.042]} rt={0.043} rb={0.046} h={0.008} rot={[PI / 2, 0, 0]} c={COKELAT[0]} />
      <Torus p={[0, 0, 0.047]} R={0.041} t={0.0042} c={EMAS[0]} />
      <Sil p={[0, 0, 0.047]} rt={0.036} h={0.004} rot={[PI / 2, 0, 0]} c={KRIM[2]} />
      {deret(12).map((i) => (
        <group key={i} rotation={[0, 0, (i / 12) * TAU]}>
          <Prisma titik={[[0, 0.01], [0.006, 0.025], [0, 0.034], [-0.006, 0.025]]} z={0.049} d={0.0022} c={i % 2 ? KUNING[0] : MERAH[0]} />
          <Bola p={[0.0087, 0.032, 0.0498]} rad={0.0018} c={COKELAT[1]} seg={8} />
        </group>
      ))}
      <Torus p={[0, 0, 0.0525]} R={0.015} t={0.003} c={EMAS[1]} seg={48} />
      <Bola p={[0, 0, 0.052]} rad={0.012} sk={[1, 1, 0.75]} c={MERAH[0]} r={0.15} m={0.2} e={'#' + new THREE.Color('#7a1c0c').multiplyScalar(0.15 + denyut * 0.45).getHexString()} />
      <Bola p={[-0.004, 0.004, 0.0615]} rad={0.0022} c="#ffffff" e="#8a8a8a" seg={8} />

      {/* ---- penanda utara & huruf arah ---- */}
      <group position={[0, 0.132, 0]}><FleurDeLis z={0.043} /></group>
      <Medalion h="U" a={0} R={0.222} rad={0.047} utama />
      <Medalion h="T" a={PI / 2} R={0.222} rad={0.027} />
      <Medalion h="S" a={PI} R={0.222} rad={0.027} />
      <Medalion h="B" a={-PI / 2} R={0.222} rad={0.027} />

      {/* ---- kilau berkelip ---- */}
      {[[-0.15, 0.17], [0.19, 0.12], [0.12, -0.2], [-0.2, -0.1]].map(([x, y], i) => {
        const k = Math.max(0, Math.sin(t * 2.4 + i * 1.7)) ** 6;
        return (
          <group key={i} position={[x, y, 0.045]} scale={0.05 + k} rotation={[0, 0, t * 0.6 + i]}>
            {[0, PI / 2].map((rz) => (
              <mesh key={rz} rotation={[0, 0, rz]} scale={[1, 0.1, 0.1]} userData={{ garisTipis: 0, tetapMaterial: true }}>
                <octahedronGeometry args={[0.022]} /><meshBasicMaterial color="#fffbe6" />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};

/* ================= dudukan ================= */
const profil = (titik) => titik.map(([x, y]) => new THREE.Vector2(x, y));
const Bubut = ({ titik, c, r = 0.55, logam, seg = 48 }) => {
  const g = useMemo(() => new THREE.LatheGeometry(profil(titik), seg), [JSON.stringify(titik), seg]);
  return <mesh geometry={g} userData={GARIS}>{logam ? <Logam c={c} /> : <M c={c} r={r} />}</mesh>;
};

const PUSAT_Y = 0.455;   // pusat medali
const R_GARPU = 0.272;

const Dudukan = () => (
  <group>
    {/* kaki bola kuningan */}
    {deret(4).map((i) => {
      const a = (i / 4) * TAU + PI / 4;
      return (
        <group key={i} position={[Math.sin(a) * 0.115, 0, Math.cos(a) * 0.115]}>
          <Bola p={[0, 0.017, 0]} rad={0.017} c={EMAS[2]} logam />
          <Sil p={[0, 0.032, 0]} rt={0.019} rb={0.012} h={0.008} c={EMAS[0]} logam seg={20} />
        </group>
      );
    })}
    {/* alas kayu bertingkat (profil bubut) */}
    <Bubut c={COKELAT[0]} titik={[[0, 0.034], [0.145, 0.034], [0.153, 0.04], [0.153, 0.05], [0.147, 0.055], [0.141, 0.058], [0.137, 0.078], [0.143, 0.084], [0.138, 0.09], [0, 0.09]]} />
    <Bubut c={COKELAT[2]} titik={[[0, 0.089], [0.116, 0.089], [0.119, 0.096], [0.108, 0.104], [0.092, 0.108], [0, 0.108]]} />
    <Torus p={[0, 0.056, 0]} R={0.1465} t={0.0035} rot={[PI / 2, 0, 0]} c={EMAS[0]} />
    <Torus p={[0, 0.0835, 0]} R={0.1405} t={0.003} rot={[PI / 2, 0, 0]} c={EMAS[2]} />
    <Torus p={[0, 0.1045, 0]} R={0.102} t={0.0028} rot={[PI / 2, 0, 0]} c={EMAS[0]} />
    {/* serat kayu & manik keliling alas */}
    {deret(48).map((i) => {
      const a = (i / 48) * TAU;
      return <Kotak key={i} p={[Math.sin(a) * 0.1392, 0.068 + (acak(i) - 0.5) * 0.008, Math.cos(a) * 0.1392]} rot={[0, a, (acak(i + 3) - 0.5) * 0.25]}
        s={[0.008 + acak(i + 11) * 0.012, 0.0012, 0.0016]} c={[COKELAT[1], COKELAT[2], COKELAT[3]][i % 3]} />;
    })}
    {deret(36).map((i) => {
      const a = (i / 36) * TAU;
      return <Bola key={i} p={[Math.sin(a) * 0.151, 0.045, Math.cos(a) * 0.151]} rad={0.0033} c={EMAS[1]} logam seg={10} />;
    })}
    {/* pelat nama di depan & belakang */}
    {[0, PI].map((ry) => (
      <group key={ry} rotation={[0, ry, 0]}>
        <group position={[0, 0.07, 0.1435]}>
          <Kotak p={[0, 0, -0.002]} s={[0.096, 0.027, 0.006]} c={EMAS[3]} />
          <Kotak p={[0, 0, 0.0015]} s={[0.088, 0.02, 0.003]} c={KRIM[0]} />
          {/* ukiran "UTARA" */}
          {['U', 'T', 'A', 'R', 'A'].map((h, i) => (
            <Huruf key={i} h={h} p={[-0.0236 + i * 0.0118, 0.0022]} skala={0.0078} tebal={0.2} c={COKELAT[3]} z={0.0022} serif={false} />
          ))}
          <Kotak p={[0, -0.006, 0.0034]} s={[0.046, 0.0012, 0.001]} c={MERAH[0]} />
          {[-0.041, 0.041].map((x) => <Bola key={x} p={[x, 0, 0.0035]} rad={0.0028} c={EMAS[1]} logam seg={10} />)}
        </group>
      </group>
    ))}
    {/* tiang bubut kuningan */}
    <Bubut logam c={EMAS[0]} titik={[[0, 0.106], [0.052, 0.106], [0.055, 0.114], [0.036, 0.122], [0.022, 0.134], [0.019, 0.148], [0.028, 0.158], [0.031, 0.168],
      [0.021, 0.178], [0.016, 0.184], [0.026, 0.19], [0, 0.192]]} />
    <Torus p={[0, 0.115, 0]} R={0.053} t={0.0032} rot={[PI / 2, 0, 0]} c={EMAS[1]} seg={64} />
    <Torus p={[0, 0.164, 0]} R={0.0305} t={0.0024} rot={[PI / 2, 0, 0]} c={EMAS[1]} seg={48} />
    {/* garpu setengah lingkaran penyangga */}
    <group position={[0, PUSAT_Y, 0]}>
      <Torus R={R_GARPU} t={0.0085} rot={[0, 0, PI]} arc={PI} c={EMAS[0]} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * R_GARPU, 0, 0]}>
          <Bola p={[0, 0, 0]} rad={0.015} c={EMAS[2]} logam />
          <Sil p={[0, 0.017, 0]} rt={0.007} rb={0.011} h={0.012} c={EMAS[1]} logam seg={18} />
          <Bola p={[0, 0.028, 0]} rad={0.0075} c={EMAS[1]} logam seg={14} />
          {/* baut kupu-kupu pengunci */}
          <Sil p={[s * 0.019, 0, 0]} rt={0.006} h={0.012} rot={[0, 0, PI / 2]} c={EMAS[3]} logam seg={14} />
          <Kotak p={[s * 0.027, 0, 0]} s={[0.005, 0.026, 0.008]} c={EMAS[1]} />
        </group>
      ))}
      {/* paku keling sepanjang garpu */}
      {deret(10).map((i) => {
        const a = PI * 0.5 + ((i + 0.5) / 10) * PI;
        return [-1, 1].map((s) => (
          <Bola key={`${i}${s}`} p={arah(a, R_GARPU, s * 0.0083)} rad={0.0028} c={KRIM[0]} logam seg={8} />
        ));
      })}
    </group>
    {/* kerah sambungan garpu-tiang */}
    <Sil p={[0, PUSAT_Y - R_GARPU - 0.002, 0]} rt={0.02} rb={0.024} h={0.022} c={EMAS[2]} logam seg={28} />
  </group>
);

/* ================= komponen utama ================= */
export default function KompasMawarAngin({ warna, malam = false, frame = 0, fps = 30 }) {
  const t = frame / (fps || 30);
  const toleh = Math.sin(t * (TAU / 9)) * 0.28;
  return (
    <group rotation={[0, PI / 2, 0]}>
      <Dudukan />
      {/* medali yang menoleh pelan pada poros vertikal */}
      <group position={[0, PUSAT_Y, 0]} rotation={[0, toleh, 0]}>
        {/* badan piringan */}
        <Sil rt={0.232} h={0.022} rot={[PI / 2, 0, 0]} c={warna || COKELAT[0]} seg={96} ud={GARIS} />
        <Torus R={0.239} t={0.006} c={EMAS[2]} seg={128} ud={GARIS} />
        {/* rumah medali U: satu tabung tembus dua muka, berlis kuningan */}
        <Sil p={[0, 0.222, 0]} rt={0.045} h={0.046} rot={[PI / 2, 0, 0]} c={EMAS[2]} logam ud={GARIS} />
        {[-0.009, 0.009].map((z) => <Torus key={z} p={[0, 0.222, z]} R={0.0455} t={0.0022} c={EMAS[1]} seg={48} />)}
        {/* gerigi tepi */}
        {deret(64).map((i) => {
          const a = (i / 64) * TAU;
          return <Kotak key={i} p={arah(a, 0.244)} rot={[0, 0, -a]} s={[0.007, 0.006, 0.014]} c={i % 2 ? EMAS[0] : EMAS[2]} r={0.35} m={0.45} />;
        })}
        {/* poros bawah menuju kerah garpu */}
        <Sil p={[0, -0.26, 0]} rt={0.007} h={0.03} c={EMAS[3]} logam seg={16} />
        <Muka frame={frame} fps={fps || 30} />
        <group rotation={[0, PI, 0]}><Muka frame={frame} fps={fps || 30} /></group>
        {malam && <pointLight position={[0, 0, 0.18]} color="#ffd98a" intensity={0.08} distance={0.8} />}
      </group>
    </group>
  );
}
