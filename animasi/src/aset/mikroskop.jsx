import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Mikroskop cahaya majemuk binokuler laboratorium (merek fiktif "LUMERA", model B-120).
 *
 * Acuan benda nyata (mikroskop biologi sekolah/lab, mis. kelas Olympus CX / Nikon E100):
 *  - tinggi ±38 cm, alas ±22 x 17 cm, bodi logam cor dicat enamel krem/putih, bagian optik & meja hitam
 *  - alas berat berisi lampu LED + lensa kolektor & cincin diafragma lapangan, saklar ON/OFF di samping,
 *    roda pengatur terang, kabel listrik di belakang, 4 kaki karet
 *  - lengan (arm) melengkung dengan cekungan pegangan, kenop fokus kasar + halus koaksial di kedua sisi
 *  - meja preparat hitam berlubang tengah, meja mekanik dengan penjepit kaca preparat (jari pegas),
 *    skala vernier, kenop penggerak X/Y menggantung di kanan bawah meja
 *  - kondensor Abbe di bawah meja dengan tuas diafragma iris & dudukan filter biru
 *  - revolver (nosepiece) miring berisi 4 objektif dengan cincin warna standar
 *    (4x merah, 10x kuning, 40x biru muda, 100x putih + cincin hitam minyak imersi)
 *  - kepala binokuler Siedentopf miring 45°, dua tabung okular dengan karet mata, cincin dioptri, sekrup pengunci kepala
 *  - perlengkapan di sekitarnya: kotak preparat terbuka, botol minyak imersi, cawan petri, kaca preparat lepas
 *
 * Arah: pengguna duduk di sisi +X (okular menghadap +X), lengan di belakang (-X).
 * Gerak (deterministik dari props.frame): meja naik-turun pelan mengikuti kenop fokus yang berputar,
 *  kaca preparat bergeser (kenop X/Y berputar), lampu LED berdenyut halus & berkas cahaya di bawah meja.
 */
export const meta = {
  nama: 'mikroskop',
  jenis: 'properti',
  keterangan: 'mikroskop cahaya binokuler lab ±38 cm: bodi enamel krem, meja preparat hitam, revolver 4 objektif berwarna, lampu LED menyala, kenop fokus berputar, kotak preparat & botol minyak imersi',
  ukuran: 0.42,
};

/* ---------- utilitas ---------- */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const NAMA_WARNA = {
  hijau: '#9fd6a8', green: '#9fd6a8', kuning: '#f3df9a', yellow: '#f3df9a', merah: '#e9a39b', red: '#e9a39b',
  biru: '#a9c8ea', blue: '#a9c8ea', oranye: '#f2c08e', jingga: '#f2c08e', ungu: '#c9b3e0', putih: '#f6f4ef',
  abu: '#c9c9c9', hitam: '#3a3a3a',
};
const rapikanWarna = (w) => (w ? NAMA_WARNA[String(w).toLowerCase()] || w : null);

/* ---------- konstanta ukuran (meter) ---------- */
const X0 = 0.015;      // sumbu optik
const YB = 0.046;      // permukaan atas alas
const YS = 0.142;      // permukaan atas meja preparat (sebelum fokus)
const FX = -0.078;     // sumbu kenop fokus
const FYK = 0.085;
const TILT = 0.32;     // kemiringan revolver
const RREV = 0.021;    // jari-jari dudukan objektif pada revolver
const CX = 0.0321;     // pusat revolver
const CY = 0.208;

/* ---------- palet ---------- */
const HITAM = ['#26282b', '#1c1e21', '#33363a', '#404347', '#2d2a28'];
const KROM = ['#dfe2e5', '#bfc3c8', '#eef0f2', '#a7acb2'];
const KARET = ['#161616', '#222120', '#2b2927'];

/* ---------- material ---------- */
const M = ({ c, r = 0.55, m = 0, e, ei = 1, op, ds }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null || op > 0.6} side={ds ? THREE.DoubleSide : THREE.FrontSide} />
);
const Cat = ({ c }) => <M c={c} r={0.38} m={0.05} />;          // enamel cat oven
const Hitam = ({ i = 0, r = 0.5 }) => <M c={HITAM[i % HITAM.length]} r={r} m={0.15} />;
const Krom = ({ i = 0 }) => <M c={KROM[i % KROM.length]} r={0.18} m={0.92} />;
const Karet = ({ i = 0 }) => <M c={KARET[i % KARET.length]} r={0.9} m={0} />;
const Kaca = ({ c = '#cfe8f0', op = 0.35 }) => <M c={c} r={0.05} m={0.1} op={op} />;

/* ---------- bentuk bantu ---------- */
const kotakBulat = (w, h, r, Kelas = THREE.Shape) => {
  const s = new Kelas();
  const x = -w / 2, y = -h / 2;
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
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

/** Pelat mendatar bertepi bevel: lebar w (X), dalam d (Z), tebal h (Y), alas di y=0 lokal. lubang: [[x,z,r]] */
const Pelat = ({ w, d, h, r = 0.01, bv = 0.003, lubang, pos = [0, 0, 0], rot = [0, 0, 0], children }) => {
  const geo = useMemo(() => {
    const b = Math.min(bv, h / 2.2);
    const s = kotakBulat(w - 2 * b, d - 2 * b, Math.max(0.0005, r - b));
    (lubang || []).forEach(([x, z, rr]) => { const p = new THREE.Path(); p.absarc(x, -z, rr, 0, Math.PI * 2, true); s.holes.push(p); });
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0003, h - 2 * b), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 18 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, b, 0);
    return g;
  }, [w, d, h, r, bv, JSON.stringify(lubang || [])]);
  return <mesh geometry={geo} position={pos} rotation={rot}>{children}</mesh>;
};

/** Profil samping (bidang XY) yang diekstrusi sepanjang Z, terpusat di z=0 */
const Profil = ({ buat, tebal, bv = 0.004, pos = [0, 0, 0], rot = [0, 0, 0], children }) => {
  const geo = useMemo(() => {
    const s = buat();
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0005, tebal - 2 * bv), bevelEnabled: bv > 0, bevelSize: bv, bevelThickness: bv, bevelSegments: 4, curveSegments: 24 });
    g.translate(0, 0, -(tebal - 2 * bv) / 2);
    return g;
  }, [tebal, bv]);
  return <mesh geometry={geo} position={pos} rotation={rot}>{children}</mesh>;
};

/** Bentuk putar (lathe) di sekitar sumbu Y dari daftar [jari, y] */
const Putar = ({ titik, seg = 40, pos, rot, children }) => {
  const geo = useMemo(() => new THREE.LatheGeometry(titik.map(([x, y]) => new THREE.Vector2(x, y)), seg), [JSON.stringify(titik), seg]);
  return <mesh geometry={geo} position={pos} rotation={rot}>{children}</mesh>;
};

/** Kenop bergerigi, sumbu lokal +Y, alas di y=0 */
const Kenop = ({ r, h, n = 28, i = 0, putar = 0, tanda = false, tutup = true }) => (
  <group rotation={[0, putar, 0]}>
    <mesh position={[0, h / 2, 0]}><cylinderGeometry args={[r * 0.96, r * 0.96, h, 40]} /><Hitam i={i} r={0.6} /></mesh>
    {Array.from({ length: n }).map((_, k) => {
      const a = (k / n) * Math.PI * 2;
      return (
        <mesh key={k} position={[Math.cos(a) * r * 0.96, h / 2, Math.sin(a) * r * 0.96]} rotation={[0, -a, 0]}>
          <boxGeometry args={[r * 0.1, h * 0.84, r * 0.12]} /><Hitam i={i + 1} r={0.75} />
        </mesh>
      );
    })}
    {tutup && (
      <group position={[0, h, 0]}>
        <mesh position={[0, 0.0006, 0]}><cylinderGeometry args={[r * 0.8, r * 0.9, 0.0012, 40]} /><Hitam i={i + 2} r={0.35} /></mesh>
        <mesh position={[0, 0.0013, 0]}><cylinderGeometry args={[r * 0.32, r * 0.32, 0.0008, 24]} /><Krom i={1} /></mesh>
        {tanda && Array.from({ length: 12 }).map((_, k) => {
          const a = (k / 12) * Math.PI * 2;
          return (
            <mesh key={k} position={[Math.cos(a) * r * 0.62, 0.0013, Math.sin(a) * r * 0.62]} rotation={[0, -a, 0]}>
              <boxGeometry args={[k % 3 === 0 ? r * 0.26 : r * 0.14, 0.0004, 0.0006]} /><M c="#f2f2ee" r={0.5} />
            </mesh>
          );
        })}
      </group>
    )}
  </group>
);

/* ---------- huruf piksel 5x7 untuk label cetak ---------- */
const HURUF = {
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};
/** Teks piksel di bidang XY menghadap +Z, terpusat */
const Teks = ({ s, px = 0.0011, c = '#2a2c30', pos = [0, 0, 0], rot = [0, 0, 0], tebal = 0.0005, e }) => {
  const piksel = [];
  const lebar = s.length * 6 - 1;
  s.split('').forEach((ch, li) => {
    const g = HURUF[ch] || HURUF[' '];
    g.forEach((baris, by) => baris.split('').forEach((v, bx) => {
      if (v === '1') piksel.push([(li * 6 + bx - lebar / 2 + 0.5) * px, (3 - by) * px]);
    }));
  });
  return (
    <group position={pos} rotation={rot}>
      {piksel.map(([x, y], k) => (
        <mesh key={k} position={[x, y, tebal / 2]}><boxGeometry args={[px * 0.92, px * 0.92, tebal]} /><M c={c} r={0.4} e={e} ei={e ? 1.2 : 0} /></mesh>
      ))}
    </group>
  );
};

/* Sekrup kepala bulat dengan alur, menghadap +Y lokal */
const Sekrup = ({ pos, rot = [0, 0, 0], r = 0.0028, i = 0 }) => (
  <group position={pos} rotation={rot}>
    <mesh position={[0, 0.0006, 0]} scale={[1, 0.45, 1]}><sphereGeometry args={[r, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><Krom i={i} /></mesh>
    <mesh position={[0, 0.0012 + r * 0.42, 0]} rotation={[0, acak(i * 3.1) * Math.PI, 0]}><boxGeometry args={[r * 1.7, 0.0005, r * 0.3]} /><Hitam i={1} /></mesh>
  </group>
);

/* ======================================================================
 *  ALAS (base) + lampu
 * ==================================================================== */
const Alas = ({ cat, cahaya, malam }) => {
  const kaki = [[-0.1, -0.068], [-0.1, 0.068], [0.08, -0.068], [0.08, 0.068]];
  return (
    <group>
      {/* kaki karet */}
      {kaki.map(([x, z], k) => (
        <mesh key={k} position={[x, 0.003, z]}><cylinderGeometry args={[0.0095, 0.011, 0.006, 24]} /><Karet i={k} /></mesh>
      ))}
      {/* lis bawah gelap */}
      <Pelat w={0.218} d={0.172} h={0.01} r={0.024} bv={0.003} pos={[-0.01, 0.006, 0]}><Hitam i={2} r={0.55} /></Pelat>
      {/* bodi alas enamel */}
      <Pelat w={0.214} d={0.168} h={0.03} r={0.026} bv={0.006} pos={[-0.01, 0.012, 0]}><Cat c={cat[0]} /></Pelat>
      {/* pelat dek atas sedikit lebih kecil */}
      <Pelat w={0.196} d={0.152} h={0.006} r={0.02} bv={0.0025} pos={[-0.012, 0.04, 0]}><Cat c={cat[2]} /></Pelat>
      {/* alur hias melingkari dek */}
      <Pelat w={0.2} d={0.156} h={0.0012} r={0.021} bv={0.0004} pos={[-0.012, 0.0395, 0]}><Hitam i={3} /></Pelat>

      {/* sekrup sudut dek */}
      {[[-0.1, -0.064], [-0.1, 0.064], [0.075, -0.064], [0.075, 0.064]].map(([x, z], k) => (
        <Sekrup key={k} pos={[x, YB, z]} i={k} r={0.0024} />
      ))}
      {/* lecet & noda halus di dek */}
      {Array.from({ length: 9 }).map((_, k) => (
        <mesh key={k} position={[-0.09 + acak(k) * 0.17, YB + 0.0002, -0.065 + acak(k + 20) * 0.13]} rotation={[-Math.PI / 2, 0, acak(k + 40) * 3]}>
          <circleGeometry args={[0.002 + acak(k + 9) * 0.004, 12]} /><M c={k % 3 === 0 ? '#bdb4a1' : cat[3]} r={0.8} op={0.55} />
        </mesh>
      ))}

      {/* ---- rumah lampu LED + diafragma lapangan ---- */}
      <group position={[X0, YB, 0]}>
        <mesh position={[0, 0.004, 0]}><cylinderGeometry args={[0.028, 0.03, 0.008, 40]} /><Cat c={cat[1]} /></mesh>
        <Kenop r={0.024} h={0.006} n={32} i={0} tutup={false} />
        <group position={[0, 0.008, 0]}><Kenop r={0.0235} h={0.005} n={32} i={1} tutup={false} /></group>
        <mesh position={[0, 0.0135, 0]}><torusGeometry args={[0.0165, 0.0018, 10, 36]} /><Krom i={0} /></mesh>
        {/* lensa kolektor menyala */}
        <mesh position={[0, 0.0136, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.0158, 36]} /><M c="#fff6da" r={0.1} e="#fff1c4" ei={cahaya * (malam ? 2.4 : 1.6)} />
        </mesh>
        {/* tuas diafragma lapangan */}
        <mesh position={[0.027, 0.011, 0.006]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.0015, 0.0015, 0.012, 10]} /><Krom i={2} /></mesh>
        <mesh position={[0.033, 0.011, 0.006]}><sphereGeometry args={[0.0028, 14, 10]} /><Hitam i={0} /></mesh>
      </group>
      {/* berkas cahaya samar dari lampu ke kondensor */}
      <mesh position={[X0, YB + 0.032, 0]}>
        <cylinderGeometry args={[0.012, 0.015, 0.035, 28, 1, true]} /><M c="#fff4cf" e="#fff0c0" ei={cahaya * 0.8} op={0.16 + (malam ? 0.1 : 0)} ds />
      </mesh>

      {/* ---- muka depan: label merek ---- */}
      <Teks s="LUMERA" px={0.0012} c="#3a3d42" pos={[0.0963, 0.026, 0]} rot={[0, Math.PI / 2, 0]} />
      <mesh position={[0.0962, 0.0175, 0]} rotation={[0, Math.PI / 2, 0]}><boxGeometry args={[0.05, 0.0012, 0.0004]} /><M c="#b8433a" r={0.5} /></mesh>

      {/* ---- sisi +Z: saklar ayun ON/OFF + LED indikator ---- */}
      <group position={[-0.075, 0.026, 0.0835]}>
        <mesh position={[0, 0, 0.002]}><boxGeometry args={[0.018, 0.012, 0.004]} /><Hitam i={1} /></mesh>
        <mesh position={[0, 0, 0.0045]} rotation={[0.18, 0, 0]}><boxGeometry args={[0.014, 0.0085, 0.003]} /><Hitam i={3} r={0.4} /></mesh>
        <mesh position={[-0.004, 0.0002, 0.0062]}><boxGeometry args={[0.0008, 0.004, 0.0004]} /><M c="#e8e8e4" /></mesh>
        <mesh position={[0.016, 0.003, 0.0015]}><sphereGeometry args={[0.0018, 12, 8]} /><M c="#4cff7a" e="#3cff6a" ei={1.5 * cahaya} /></mesh>
      </group>
      {/* ---- sisi -Z: roda pengatur terang ---- */}
      <group position={[0.035, 0.027, -0.084]}>
        <mesh position={[0, 0, -0.001]}><boxGeometry args={[0.03, 0.022, 0.003]} /><Hitam i={2} /></mesh>
        <group rotation={[-Math.PI / 2, 0, 0]}><Kenop r={0.012} h={0.007} n={26} i={0} putar={0.3} tanda /></group>
        {[0, 1, 2, 3, 4].map((k) => (
          <mesh key={k} position={[-0.012 + k * 0.006, -0.0095, 0.0008]}><boxGeometry args={[0.0008, 0.0015 + k * 0.0006, 0.0004]} /><M c="#e9e6de" /></mesh>
        ))}
      </group>
      {/* ---- belakang: kisi ventilasi + soket kabel ---- */}
      {Array.from({ length: 7 }).map((_, k) => (
        <mesh key={k} position={[-0.1185, 0.027, -0.05 + k * 0.009]}><boxGeometry args={[0.002, 0.012, 0.0035]} /><Hitam i={1} /></mesh>
      ))}
      <mesh position={[-0.119, 0.024, 0.045]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.007, 0.0075, 0.006, 20]} /><Hitam i={0} /></mesh>
      <mesh position={[-0.125, 0.024, 0.045]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.0045, 0.006, 0.012, 16]} /><Karet i={1} /></mesh>
      {/* stiker nomor seri di belakang */}
      <mesh position={[-0.1188, 0.03, 0.022]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.022, 0.012]} /><M c="#f1efe6" r={0.7} /></mesh>
      {[0, 1, 2].map((k) => (
        <mesh key={k} position={[-0.1191, 0.0325 - k * 0.0025, 0.022]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.016 - k * 0.003, 0.0008]} /><M c="#55585c" /></mesh>
      ))}
    </group>
  );
};

/* Kabel listrik dari belakang alas ke lantai */
const Kabel = () => {
  const geo = useMemo(() => {
    const kurva = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.13, 0.024, 0.045), new THREE.Vector3(-0.15, 0.016, 0.05), new THREE.Vector3(-0.17, 0.004, 0.06),
      new THREE.Vector3(-0.2, 0.0035, 0.04), new THREE.Vector3(-0.215, 0.0035, -0.01), new THREE.Vector3(-0.2, 0.0035, -0.06),
      new THREE.Vector3(-0.23, 0.0035, -0.11), new THREE.Vector3(-0.27, 0.0035, -0.12),
    ]);
    return new THREE.TubeGeometry(kurva, 90, 0.0032, 10, false);
  }, []);
  return (
    <group>
      <mesh geometry={geo}><Karet i={2} /></mesh>
      {/* steker di ujung */}
      <group position={[-0.282, 0.008, -0.12]} rotation={[0, 0.1, 0]}>
        <mesh><boxGeometry args={[0.024, 0.016, 0.03]} /><Hitam i={4} r={0.7} /></mesh>
        {[-0.006, 0.006].map((z, k) => (
          <mesh key={k} position={[-0.016, 0, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.002, 0.002, 0.012, 10]} /><Krom i={k} /></mesh>
        ))}
      </group>
    </group>
  );
};

/* ======================================================================
 *  LENGAN (arm) + kenop fokus
 * ==================================================================== */
const buatLengan = () => {
  const s = new THREE.Shape();
  s.moveTo(-0.106, 0.034);
  s.lineTo(-0.052, 0.034);
  s.lineTo(-0.052, 0.165);
  s.quadraticCurveTo(-0.052, 0.212, -0.014, 0.226);
  s.lineTo(-0.014, 0.244);
  s.lineTo(-0.068, 0.244);
  s.quadraticCurveTo(-0.106, 0.238, -0.106, 0.19);
  s.lineTo(-0.106, 0.034);
  return s;
};
const buatPegangan = () => {
  const s = new THREE.Shape();
  s.absellipse(0, 0, 0.011, 0.028, 0, Math.PI * 2, false, 0);
  return s;
};

const Lengan = ({ cat, putarKasar, putarHalus }) => (
  <group>
    {/* kaki lengan menempel di alas */}
    <Pelat w={0.074} d={0.072} h={0.014} r={0.014} bv={0.004} pos={[-0.079, YB - 0.003, 0]}><Cat c={cat[1]} /></Pelat>
    {/* badan lengan melengkung */}
    <Profil buat={buatLengan} tebal={0.052} bv={0.0045}><Cat c={cat[0]} /></Profil>
    {/* lis gelap di punggung lengan */}
    <mesh position={[-0.1085, 0.12, 0]}><boxGeometry args={[0.002, 0.13, 0.03]} /><Hitam i={2} /></mesh>
    {/* cekungan pegangan di kedua sisi + logo */}
    {[1, -1].map((sz) => (
      <group key={sz}>
        <Profil buat={buatPegangan} tebal={0.002} bv={0.0006} pos={[-0.084, 0.188, sz * 0.026]}><Hitam i={1} r={0.8} /></Profil>
        <Teks s="LUMERA" px={0.00105} c="#4a4d52" pos={[-0.079, 0.138, sz * 0.0262]} rot={[0, sz > 0 ? 0 : Math.PI, 0]} />
        <Teks s="B-120" px={0.0008} c="#8a2f28" pos={[-0.079, 0.127, sz * 0.0262]} rot={[0, sz > 0 ? 0 : Math.PI, 0]} />
        {/* panel sisi tipis lebih gelap */}
        <mesh position={[-0.079, 0.062, sz * 0.0262]}><boxGeometry args={[0.044, 0.03, 0.0006]} /><Cat c={cat[3]} /></mesh>
        {[[-0.097, 0.05], [-0.061, 0.05], [-0.097, 0.073], [-0.061, 0.073]].map(([x, y], k) => (
          <Sekrup key={k} pos={[x, y, sz * 0.0265]} rot={[sz * Math.PI / 2, 0, 0]} r={0.0016} i={k + 2} />
        ))}
      </group>
    ))}

    {/* ---- kenop fokus koaksial di kedua sisi ---- */}
    {[1, -1].map((sz) => (
      <group key={sz} position={[FX, FYK, sz * 0.026]} rotation={[sz * Math.PI / 2, 0, 0]}>
        {/* rotasi X ±90° membuat +Y lokal mengarah ke ±Z dunia (keluar dari lengan) */}
        {/* bos/dudukan pada lengan */}
        <mesh position={[0, -0.0012, 0]} rotation={[Math.PI, 0, 0]}><cylinderGeometry args={[0.031, 0.031, 0.004, 40]} /><Cat c={cat[2]} /></mesh>
        {/* cincin pengatur tegangan */}
        <mesh position={[0, 0.0025, 0]}><cylinderGeometry args={[0.027, 0.028, 0.004, 40]} /><Krom i={1} /></mesh>
        {/* kenop kasar */}
        <group position={[0, 0.0045, 0]}><Kenop r={0.025} h={0.014} n={30} i={0} putar={putarKasar * sz} tutup={false} /></group>
        <mesh position={[0, 0.0192, 0]}><cylinderGeometry args={[0.019, 0.022, 0.002, 36]} /><Hitam i={2} /></mesh>
        {/* kenop halus dengan skala */}
        <group position={[0, 0.02, 0]}><Kenop r={0.0135} h={0.012} n={22} i={1} putar={putarHalus * sz} tanda /></group>
      </group>
    ))}
    {/* rak gigi fokus terlihat di muka lengan */}
    <mesh position={[-0.0525, 0.115, 0]}><boxGeometry args={[0.002, 0.05, 0.016]} /><Krom i={3} /></mesh>
    {Array.from({ length: 16 }).map((_, k) => (
      <mesh key={k} position={[-0.0513, 0.0915 + k * 0.003, 0]}><boxGeometry args={[0.0012, 0.0012, 0.014]} /><Krom i={k % 2} /></mesh>
    ))}
  </group>
);

/* ======================================================================
 *  MEJA PREPARAT + meja mekanik + kondensor (ikut naik-turun fokus)
 * ==================================================================== */
const Meja = ({ cahaya, malam, geserX, geserZ, putarXY }) => {
  const sz = geserZ;
  const sx = geserX;
  return (
    <group>
      {/* braket meja pada lengan */}
      <Pelat w={0.03} d={0.056} h={0.036} r={0.005} bv={0.002} pos={[-0.048, YS - 0.047, 0]}><Hitam i={0} /></Pelat>
      {[[-0.052, -0.02], [-0.052, 0.02]].map(([x, z], k) => (
        <Sekrup key={k} pos={[-0.033, YS - 0.03, z]} rot={[0, 0, -Math.PI / 2]} r={0.002} i={k} />
      ))}
      {/* pelat meja utama berlubang */}
      <Pelat w={0.14} d={0.14} h={0.011} r={0.009} bv={0.0025} lubang={[[0, 0, 0.012]]} pos={[X0, YS - 0.011, 0]}><Hitam i={1} r={0.62} /></Pelat>
      {/* cincin lubang tengah */}
      <mesh position={[X0, YS + 0.0002, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.0128, 0.0012, 8, 32]} /><Krom i={0} /></mesh>
      {/* noda/lecet di meja */}
      {Array.from({ length: 7 }).map((_, k) => (
        <mesh key={k} position={[X0 - 0.05 + acak(k + 70) * 0.1, YS + 0.0003, -0.06 + acak(k + 80) * 0.12]} rotation={[-Math.PI / 2, 0, acak(k) * 3]}>
          <circleGeometry args={[0.0015 + acak(k + 90) * 0.003, 10]} /><M c={k % 2 ? '#4a4c50' : '#3a3530'} r={0.9} op={0.6} />
        </mesh>
      ))}
      {/* rel pemandu meja mekanik di belakang */}
      <mesh position={[X0 - 0.05, YS + 0.003, 0]}><boxGeometry args={[0.014, 0.006, 0.13]} /><Hitam i={3} r={0.45} /></mesh>
      {[-0.055, -0.02, 0.02, 0.055].map((z, k) => <Sekrup key={k} pos={[X0 - 0.05, YS + 0.006, z]} r={0.0016} i={k} />)}
      {/* skala vernier di tepi depan & samping */}
      {Array.from({ length: 25 }).map((_, k) => (
        <mesh key={k} position={[X0 + 0.0702, YS - 0.004, -0.06 + k * 0.005]}><boxGeometry args={[0.0004, k % 5 === 0 ? 0.005 : 0.0028, 0.0005]} /><M c="#f0efe8" /></mesh>
      ))}
      {Array.from({ length: 18 }).map((_, k) => (
        <mesh key={k} position={[X0 - 0.04 + k * 0.005, YS + 0.0062, 0.066]}><boxGeometry args={[0.0005, 0.0004, k % 5 === 0 ? 0.005 : 0.003]} /><M c="#f0efe8" /></mesh>
      ))}

      {/* ---- penjepit preparat bergerak (meja mekanik) ---- */}
      <group position={[sx, 0, sz]}>
        {/* lengan penahan berbentuk L */}
        <mesh position={[X0 - 0.0175, YS + 0.0025, -0.012]}><boxGeometry args={[0.006, 0.005, 0.07]} /><Hitam i={4} r={0.4} /></mesh>
        <mesh position={[X0 - 0.031, YS + 0.0025, -0.044]}><boxGeometry args={[0.032, 0.005, 0.008]} /><Hitam i={4} r={0.4} /></mesh>
        <mesh position={[X0 - 0.0175, YS + 0.0055, -0.012]}><boxGeometry args={[0.0035, 0.001, 0.06]} /><Krom i={2} /></mesh>
        {/* jari pegas melengkung menekan ujung kaca */}
        <mesh position={[X0 - 0.008, YS + 0.004, 0.044]}><cylinderGeometry args={[0.004, 0.004, 0.008, 18]} /><Krom i={0} /></mesh>
        <mesh position={[X0 - 0.002, YS + 0.0035, 0.044]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.009, 0.0011, 8, 20, Math.PI * 0.9]} /><Krom i={1} /></mesh>

        {/* kaca preparat */}
        <mesh position={[X0, YS + 0.0006, 0]}><boxGeometry args={[0.026, 0.0012, 0.076]} /><Kaca op={0.4} /></mesh>
        {/* ujung buram berlabel */}
        <mesh position={[X0, YS + 0.00125, 0.03]}><boxGeometry args={[0.025, 0.0002, 0.016]} /><M c="#f4f2ec" r={0.9} /></mesh>
        {[0, 1].map((k) => (
          <mesh key={k} position={[X0 - 0.003 + k * 0.006, YS + 0.0014, 0.03]}><boxGeometry args={[0.0012, 0.0002, 0.011 - k * 0.003]} /><M c="#2448a8" r={0.6} /></mesh>
        ))}
        {/* kaca penutup + spesimen terwarnai */}
        <mesh position={[X0, YS + 0.0014, -0.004]}><boxGeometry args={[0.018, 0.0003, 0.018]} /><Kaca c="#e8f6fa" op={0.3} /></mesh>
        <mesh position={[X0, YS + 0.0013, -0.004]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.0062, 24]} /><M c="#b8578f" r={0.6} e="#ff9ccf" ei={cahaya * 0.35} op={0.85} />
        </mesh>
        {Array.from({ length: 10 }).map((_, k) => (
          <mesh key={k} position={[X0 - 0.005 + acak(k + 3) * 0.01, YS + 0.00135, -0.009 + acak(k + 13) * 0.01]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.0007 + acak(k + 23) * 0.0008, 10]} /><M c={k % 3 ? '#5b2a78' : '#8e2f5e'} r={0.6} />
          </mesh>
        ))}
      </group>

      {/* ---- kenop penggerak X/Y koaksial menggantung kanan-bawah (sisi -Z) ---- */}
      <mesh position={[X0 + 0.01, YS - 0.016, -0.058]}><boxGeometry args={[0.1, 0.009, 0.014]} /><Hitam i={2} /></mesh>
      <group position={[X0 + 0.05, YS - 0.02, -0.058]}>
        <mesh position={[0, -0.022, 0]}><cylinderGeometry args={[0.0032, 0.0032, 0.045, 12]} /><Krom i={0} /></mesh>
        <group position={[0, -0.036, 0]} rotation={[Math.PI, 0, 0]}><Kenop r={0.011} h={0.011} n={22} i={0} putar={putarXY} tutup={false} /></group>
        <group position={[0, -0.034, 0]}><mesh><cylinderGeometry args={[0.006, 0.006, 0.003, 18]} /><Krom i={2} /></mesh></group>
        <group position={[0, -0.05, 0]} rotation={[Math.PI, 0, 0]}><Kenop r={0.009} h={0.01} n={18} i={2} putar={-putarXY * 1.4} /></group>
      </group>

      {/* ---- kondensor Abbe + dudukan ---- */}
      <group>
        {/* lengan pembawa kondensor dari braket */}
        <mesh position={[(X0 - 0.048) / 2 - 0.004, YS - 0.034, 0]}><boxGeometry args={[0.066, 0.008, 0.022]} /><Hitam i={0} /></mesh>
        <mesh position={[X0, YS - 0.033, 0]}><cylinderGeometry args={[0.025, 0.025, 0.01, 36]} /><Hitam i={3} /></mesh>
        {/* badan kondensor */}
        <mesh position={[X0, YS - 0.023, 0]}><cylinderGeometry args={[0.016, 0.019, 0.02, 36]} /><Hitam i={1} r={0.4} /></mesh>
        <mesh position={[X0, YS - 0.0125, 0]}><cylinderGeometry args={[0.011, 0.014, 0.003, 30]} /><Krom i={0} /></mesh>
        <mesh position={[X0, YS - 0.0112, 0]}><sphereGeometry args={[0.0105, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.4]} /><M c="#fff7dd" r={0.05} e="#fff0c4" ei={cahaya * 0.9} op={0.75} /></mesh>
        {/* cincin iris + tuas */}
        <group position={[X0, YS - 0.04, 0]}><Kenop r={0.021} h={0.004} n={30} i={2} tutup={false} /></group>
        <mesh position={[X0 + 0.028, YS - 0.038, 0.008]} rotation={[0, -0.3, Math.PI / 2]}><cylinderGeometry args={[0.0013, 0.0013, 0.014, 8]} /><Krom i={1} /></mesh>
        <mesh position={[X0 + 0.035, YS - 0.038, 0.01]}><sphereGeometry args={[0.0026, 12, 8]} /><Hitam i={0} /></mesh>
        {/* dudukan filter + filter biru */}
        <mesh position={[X0, YS - 0.045, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.019, 0.0022, 10, 36]} /><Hitam i={1} /></mesh>
        <mesh position={[X0, YS - 0.045, 0]}><cylinderGeometry args={[0.017, 0.017, 0.0015, 32]} /><M c="#4f8fd6" r={0.1} op={0.55} e="#3f7fd0" ei={cahaya * 0.25} /></mesh>
        {/* kenop fokus kondensor di sisi +Z */}
        <group position={[-0.02, YS - 0.034, 0.011]} rotation={[Math.PI / 2, 0, 0]}><Kenop r={0.007} h={0.008} n={14} i={1} /></group>
        {/* cahaya yang menembus spesimen */}
        <mesh position={[X0, YS + 0.0004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.011, 28]} /><M c="#fff2c8" e="#ffe9b0" ei={cahaya * (malam ? 1.6 : 1)} op={0.45} />
        </mesh>
      </group>
    </group>
  );
};

/* ======================================================================
 *  KEPALA + revolver objektif + binokuler
 * ==================================================================== */
const buatKepala = () => {
  const s = new THREE.Shape();
  s.moveTo(-0.082, 0.222);
  s.lineTo(0.048, 0.222);
  s.quadraticCurveTo(0.066, 0.222, 0.066, 0.236);
  s.lineTo(0.058, 0.262);
  s.quadraticCurveTo(0.053, 0.274, 0.04, 0.274);
  s.lineTo(-0.07, 0.274);
  s.quadraticCurveTo(-0.082, 0.274, -0.082, 0.262);
  s.lineTo(-0.082, 0.222);
  return s;
};
const buatRumahPrisma = () => kotakBulat(0.042, 0.052, 0.01);

/* Objektif: dibangun sepanjang -Y lokal dari y=0 */
const Objektif = ({ p, warna, cincinMinyak, i }) => (
  <group>
    {/* ulir & kerah */}
    <mesh position={[0, -0.002, 0]}><cylinderGeometry args={[0.0095, 0.0095, 0.004, 28]} /><Krom i={i} /></mesh>
    {Array.from({ length: 3 }).map((_, k) => (
      <mesh key={k} position={[0, -0.0008 - k * 0.0012, 0]}><torusGeometry args={[0.0094, 0.00035, 6, 28]} /><Krom i={3} /></mesh>
    ))}
    <mesh position={[0, -0.006, 0]}><cylinderGeometry args={[0.0105, 0.0105, 0.004, 28]} /><Krom i={2} /></mesh>
    {/* badan */}
    <mesh position={[0, -0.008 - (p * 0.55) / 2, 0]}><cylinderGeometry args={[0.0098, 0.0098, p * 0.55, 28]} /><Krom i={i + 1} /></mesh>
    {/* cincin warna perbesaran */}
    <mesh position={[0, -0.011, 0]}><cylinderGeometry args={[0.0101, 0.0101, 0.0028, 28]} /><M c={warna} r={0.4} m={0.1} /></mesh>
    {cincinMinyak && <mesh position={[0, -0.008 - p * 0.42, 0]}><cylinderGeometry args={[0.0099, 0.0099, 0.002, 28]} /><Hitam i={0} r={0.3} /></mesh>}
    {/* label grafir (garis) */}
    {[0, 1].map((k) => (
      <mesh key={k} position={[0.0099, -0.016 - k * 0.0028, 0]}><boxGeometry args={[0.0004, 0.0012, 0.006 - k * 0.002]} /><Hitam i={1} /></mesh>
    ))}
    {/* ujung meruncing + lensa depan */}
    <mesh position={[0, -0.008 - p * 0.55 - (p * 0.35) / 2, 0]}><cylinderGeometry args={[0.0098, 0.0066 - p * 0.03, p * 0.35, 28]} /><Krom i={i} /></mesh>
    <mesh position={[0, -0.008 - p * 0.9 - 0.0006, 0]}><cylinderGeometry args={[0.0034, 0.0034, 0.0012, 20]} /><M c="#7ea9c4" r={0.05} m={0.5} /></mesh>
  </group>
);

const Kepala = ({ cat }) => {
  const objektif = [
    { phi: Math.PI, p: 0.038, warna: '#e8c21c' },                 // 10x aktif (vertikal)
    { phi: Math.PI * 1.5, p: 0.044, warna: '#5fb7e6' },           // 40x
    { phi: 0, p: 0.047, warna: '#f4f4f2', minyak: true },         // 100x minyak
    { phi: Math.PI * 0.5, p: 0.03, warna: '#d6382f' },            // 4x
  ];
  return (
    <group>
      {/* badan kepala */}
      <Profil buat={buatKepala} tebal={0.07} bv={0.004}><Cat c={cat[2]} /></Profil>
      {/* lis aksen di sisi kepala */}
      {[1, -1].map((sz) => (
        <group key={sz}>
          <mesh position={[-0.012, 0.248, sz * 0.0352]}><boxGeometry args={[0.13, 0.003, 0.0008]} /><Hitam i={2} /></mesh>
          <Teks s="B-120" px={0.0009} c="#4a4d52" pos={[-0.045, 0.259, sz * 0.0353]} rot={[0, sz > 0 ? 0 : Math.PI, 0]} />
          <Sekrup pos={[0.035, 0.235, sz * 0.0352]} rot={[sz * Math.PI / 2, 0, 0]} r={0.0016} i={5} />
          <Sekrup pos={[-0.07, 0.235, sz * 0.0352]} rot={[sz * Math.PI / 2, 0, 0]} r={0.0016} i={6} />
        </group>
      ))}
      {/* tutup atas kepala (pelat terpisah) + alur sambungan */}
      <Pelat w={0.118} d={0.062} h={0.003} r={0.01} bv={0.001} pos={[-0.014, 0.2735, 0]}><Cat c={cat[0]} /></Pelat>
      <mesh position={[-0.008, 0.2235, 0]}><boxGeometry args={[0.15, 0.0012, 0.0705]} /><Hitam i={3} /></mesh>
      {[[-0.065, 0.022], [-0.065, -0.022], [0.035, 0.022], [0.035, -0.022]].map(([x, z], k) => (
        <Sekrup key={k} pos={[x, 0.2765, z]} r={0.0016} i={k + 11} />
      ))}
      {/* muka depan kepala miring: label "LUMERA" */}
      <Teks s="LUMERA" px={0.0009} c="#3a3d42" pos={[0.0625, 0.249, 0]} rot={[0, Math.PI / 2, -0.29]} />

      {/* ---- revolver (nosepiece) miring ---- */}
      <group position={[CX, CY, 0]} rotation={[0, 0, TILT]}>
        <Putar titik={[[0.0001, 0.013], [0.01, 0.0127], [0.019, 0.011], [0.026, 0.0075], [0.0305, 0.002], [0.031, -0.002], [0.029, -0.008], [0.0001, -0.009]]} seg={48}>
          <Krom i={1} />
        </Putar>
        {/* gerigi pegangan di tepi revolver */}
        {Array.from({ length: 36 }).map((_, k) => {
          const a = (k / 36) * Math.PI * 2;
          return (
            <mesh key={k} position={[Math.cos(a) * 0.031, 0.0, Math.sin(a) * 0.031]} rotation={[0, -a, 0]}>
              <boxGeometry args={[0.0014, 0.0035, 0.0016]} /><Krom i={3} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.0135, 0]}><cylinderGeometry args={[0.006, 0.008, 0.003, 20]} /><Hitam i={1} /></mesh>
        {objektif.map((o, k) => (
          <group key={k} rotation={[0, -o.phi, 0]}>
            <group position={[RREV, -0.009, 0]} rotation={[0, 0, TILT]}>
              <Objektif p={o.p} warna={o.warna} cincinMinyak={o.minyak} i={k} />
            </group>
          </group>
        ))}
      </group>

      {/* ---- dudukan putar binokuler + sekrup pengunci ---- */}
      <mesh position={[0.0, 0.279, 0]}><cylinderGeometry args={[0.03, 0.033, 0.01, 40]} /><Hitam i={1} r={0.45} /></mesh>
      <mesh position={[0.0, 0.2843, 0]}><torusGeometry args={[0.0295, 0.0012, 8, 40]} /><Krom i={0} /></mesh>
      <group position={[0.0, 0.279, 0.032]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh position={[0, 0.004, 0]}><cylinderGeometry args={[0.0025, 0.0025, 0.008, 12]} /><Krom i={1} /></mesh>
        <group position={[0, 0.008, 0]}><Kenop r={0.0055} h={0.006} n={12} i={0} /></group>
      </group>

      {/* ---- binokuler miring 45° menghadap +X ---- */}
      <group position={[0.0, 0.284, 0]} rotation={[0, 0, -Math.PI / 4]}>
        <Profil buat={buatRumahPrisma} tebal={0.1} bv={0.004} pos={[0, 0.024, 0]}><Cat c={cat[1]} /></Profil>
        <mesh position={[0.0218, 0.024, 0]}><boxGeometry args={[0.0008, 0.03, 0.07]} /><Hitam i={2} /></mesh>
        <Teks s="LUMERA" px={0.0007} c="#e9e6dc" pos={[0.0224, 0.024, 0]} rot={[0, Math.PI / 2, Math.PI / 2]} />
        {/* alur sambungan cangkang prisma */}
        <mesh position={[0, 0.006, 0]}><boxGeometry args={[0.0425, 0.0012, 0.1005]} /><Hitam i={3} /></mesh>
        {/* sekrup & pelat di kedua sisi rumah prisma */}
        {[1, -1].map((s2) => (
          <group key={s2}>
            <mesh position={[0, 0.028, s2 * 0.0502]}><boxGeometry args={[0.026, 0.03, 0.0008]} /><Cat c={cat[3]} /></mesh>
            {[[-0.009, 0.017], [0.009, 0.017], [-0.009, 0.039], [0.009, 0.039]].map(([x, y], k) => (
              <Sekrup key={k} pos={[x, y, s2 * 0.0506]} rot={[s2 * Math.PI / 2, 0, 0]} r={0.0013} i={k + 7} />
            ))}
          </group>
        ))}
        {/* punggung: stiker peringatan & kisi */}
        <mesh position={[-0.0215, 0.03, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.03, 0.012]} /><M c="#f2d34b" r={0.6} /></mesh>
        <mesh position={[-0.0216, 0.03, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.026, 0.0016]} /><M c="#2a2a2a" r={0.6} /></mesh>
        {/* skala jarak pupil */}
        <mesh position={[0, 0.051, 0]}><boxGeometry args={[0.016, 0.004, 0.03]} /><Hitam i={0} /></mesh>
        {Array.from({ length: 9 }).map((_, k) => (
          <mesh key={k} position={[0.0081, 0.0512, -0.012 + k * 0.003]}><boxGeometry args={[0.0004, 0.0042, k % 4 === 0 ? 0.0007 : 0.0004]} /><M c="#f0efe8" /></mesh>
        ))}
        {[-0.031, 0.031].map((z, k) => (
          <group key={k} position={[0, 0.048, z]}>
            {/* tabung okular */}
            <mesh position={[0, 0.018, 0]}><cylinderGeometry args={[0.0118, 0.0135, 0.036, 32]} /><Cat c={cat[k ? 0 : 2]} /></mesh>
            <mesh position={[0, 0.037, 0]}><cylinderGeometry args={[0.0128, 0.0128, 0.004, 32]} /><Krom i={k} /></mesh>
            {/* cincin dioptri pada tabung kiri */}
            {k === 0 && (
              <group position={[0, 0.039, 0]}>
                <Kenop r={0.0128} h={0.006} n={24} i={1} tutup={false} />
                {Array.from({ length: 6 }).map((_, j) => {
                  const a = -0.6 + j * 0.25;
                  return <mesh key={j} position={[Math.cos(a) * 0.0131, 0.003, Math.sin(a) * 0.0131]} rotation={[0, -a, 0]}><boxGeometry args={[0.0004, j % 2 ? 0.002 : 0.0035, 0.0006]} /><M c="#f0efe8" /></mesh>;
                })}
              </group>
            )}
            {/* okular */}
            <mesh position={[0, 0.054, 0]}><cylinderGeometry args={[0.0104, 0.0104, 0.026, 32]} /><Hitam i={k + 1} r={0.4} /></mesh>
            <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.0106, 0.0106, 0.0022, 32]} /><Krom i={2} /></mesh>
            <mesh position={[0, 0.048, 0.0104 * (k ? 1 : -1)]}><boxGeometry args={[0.004, 0.0015, 0.0004]} /><M c="#f0efe8" /></mesh>
            {/* karet mata */}
            <Putar titik={[[0.0105, 0.0], [0.0128, 0.001], [0.0134, 0.006], [0.0138, 0.011], [0.012, 0.0115], [0.0095, 0.0085], [0.0085, 0.006]]} seg={32} pos={[0, 0.067, 0]}>
              <Karet i={k} />
            </Putar>
            {/* lensa mata */}
            <mesh position={[0, 0.0728, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.0085, 28]} /><M c="#2c4a63" r={0.05} m={0.6} /></mesh>
            <mesh position={[0.003, 0.0729, -0.003]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.002, 12]} /><M c="#d9ecf7" r={0.05} op={0.7} /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/* ======================================================================
 *  PERLENGKAPAN pendukung di sekitar mikroskop
 * ==================================================================== */
const KotakPreparat = () => {
  const label = ['#e0574a', '#f2c84b', '#5aa6e0', '#7bc67b', '#f4f2ec', '#c389d8', '#e0574a', '#5aa6e0', '#f2c84b'];
  return (
    <group position={[0.05, 0, 0.165]} rotation={[0, 0.25, 0]}>
      {/* badan kotak plastik abu */}
      <Pelat w={0.045} d={0.085} h={0.028} r={0.004} bv={0.0015}><M c="#2f6db3" r={0.45} /></Pelat>
      <Pelat w={0.039} d={0.079} h={0.0015} r={0.003} bv={0.0005} pos={[0, 0.0268, 0]}><M c="#244f82" r={0.7} /></Pelat>
      {/* label di muka depan kotak */}
      <mesh position={[0.0228, 0.014, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.05, 0.012]} /><M c="#f3f0e6" r={0.8} /></mesh>
      {[0, 1].map((k) => (
        <mesh key={k} position={[0.0229, 0.016 - k * 0.004, -0.006 + k * 0.004]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.03 - k * 0.012, 0.0012]} /><M c="#3a3d42" /></mesh>
      ))}
      {/* engsel */}
      <mesh position={[-0.0228, 0.028, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0018, 0.0018, 0.08, 10]} /><M c="#244f82" r={0.5} /></mesh>
      {/* tutup terbuka bersandar ke belakang */}
      <group position={[-0.0225, 0.028, 0]} rotation={[0, 0, 1.95]}>
        <Pelat w={0.045} d={0.085} h={0.006} r={0.004} bv={0.0015} pos={[0.0225, 0, 0]}><M c="#3a7fc8" r={0.4} op={0.85} /></Pelat>
        <mesh position={[0.0225, 0.0062, 0]}><boxGeometry args={[0.03, 0.0003, 0.05]} /><M c="#f3f0e6" r={0.8} /></mesh>
        {Array.from({ length: 6 }).map((_, k) => (
          <mesh key={k} position={[0.0225, 0.0065, -0.02 + k * 0.008]}><boxGeometry args={[0.022, 0.0002, 0.0008]} /><M c="#6a6d72" /></mesh>
        ))}
      </group>
      {/* sekat & kaca preparat berdiri */}
      {label.map((c, k) => (
        <group key={k} position={[0, 0.02, -0.036 + k * 0.009]} rotation={[0, 0, (acak(k + 5) - 0.5) * 0.12]}>
          <mesh><boxGeometry args={[0.038, 0.026, 0.0012]} /><Kaca op={0.45} /></mesh>
          <mesh position={[0, 0.0085, 0.0008]}><boxGeometry args={[0.024, 0.008, 0.0003]} /><M c={c} r={0.7} /></mesh>
        </group>
      ))}
    </group>
  );
};

const BotolMinyak = () => (
  <group position={[0.095, 0, -0.135]}>
    <Putar titik={[[0.0001, 0], [0.012, 0], [0.013, 0.002], [0.013, 0.03], [0.011, 0.034], [0.006, 0.037], [0.006, 0.04], [0.0001, 0.04]]} seg={32}>
      <M c="#c98a2a" r={0.15} op={0.7} />
    </Putar>
    <mesh position={[0, 0.016, 0]}><cylinderGeometry args={[0.0133, 0.0133, 0.018, 32, 1, true]} /><M c="#f4f1e8" r={0.8} ds /></mesh>
    <mesh position={[0, 0.019, 0.0134]}><planeGeometry args={[0.012, 0.003]} /><M c="#c0392b" r={0.6} /></mesh>
    {/* tutup pipet */}
    <mesh position={[0, 0.044, 0]}><cylinderGeometry args={[0.0068, 0.0068, 0.008, 24]} /><M c="#1f1f22" r={0.6} /></mesh>
    <mesh position={[0, 0.052, 0]}><cylinderGeometry args={[0.002, 0.0045, 0.008, 16]} /><M c="#1f1f22" r={0.6} /></mesh>
  </group>
);

const CawanPetri = () => (
  <group position={[0.145, 0, 0.045]}>
    <mesh position={[0, 0.006, 0]}><cylinderGeometry args={[0.03, 0.03, 0.012, 40, 1, true]} /><Kaca op={0.3} /></mesh>
    <mesh position={[0, 0.0006, 0]}><cylinderGeometry args={[0.03, 0.03, 0.0012, 40]} /><Kaca op={0.35} /></mesh>
    {/* agar kekuningan + koloni */}
    <mesh position={[0, 0.004, 0]}><cylinderGeometry args={[0.0285, 0.0285, 0.005, 40]} /><M c="#e9d58f" r={0.3} op={0.8} /></mesh>
    {Array.from({ length: 12 }).map((_, k) => {
      const a = acak(k + 50) * Math.PI * 2, rr = acak(k + 60) * 0.022;
      return (
        <mesh key={k} position={[Math.cos(a) * rr, 0.0066, Math.sin(a) * rr]} scale={[1, 0.35, 1]}>
          <sphereGeometry args={[0.0012 + acak(k + 70) * 0.0018, 12, 8]} /><M c={k % 4 ? '#f3f0e3' : '#d98c4a'} r={0.5} />
        </mesh>
      );
    })}
    {/* tutup cawan tergeletak terbalik di sampingnya */}
    <group position={[0.012, 0, 0.062]}>
      <mesh position={[0, 0.004, 0]}><cylinderGeometry args={[0.0315, 0.0315, 0.008, 40, 1, true]} /><Kaca op={0.28} /></mesh>
      <mesh position={[0, 0.0006, 0]}><cylinderGeometry args={[0.0315, 0.0315, 0.0012, 40]} /><Kaca op={0.3} /></mesh>
      <mesh position={[0.008, 0.0013, -0.01]} rotation={[-Math.PI / 2, 0, 0.4]}><planeGeometry args={[0.022, 0.006]} /><M c="#f6f3ea" r={0.8} /></mesh>
    </group>
  </group>
);

const PreparatLepas = () => (
  <group>
    {[[0.135, -0.05, 0.4], [0.15, -0.065, 0.62]].map(([x, z, r], k) => (
      <group key={k} position={[x, 0.0006 + k * 0.0012, z]} rotation={[0, r, 0]}>
        <mesh><boxGeometry args={[0.026, 0.0012, 0.076]} /><Kaca op={0.45} /></mesh>
        <mesh position={[0, 0.0007, 0.03]}><boxGeometry args={[0.025, 0.0002, 0.016]} /><M c={k ? '#f2c84b' : '#f4f2ec'} r={0.9} /></mesh>
        <mesh position={[0, 0.0007, -0.004]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.005, 20]} /><M c={k ? '#4f7fc2' : '#b8578f'} r={0.6} /></mesh>
      </group>
    ))}
  </group>
);

/* ======================================================================
 *  KOMPONEN UTAMA
 * ==================================================================== */
export default function Mikroskop(props) {
  const f = props.frame || 0;
  const fps = props.fps || 30;
  const malam = !!props.malam;
  const t = f / fps;

  const dasar = rapikanWarna(props.warna);
  const cat = useMemo(() => {
    if (!dasar) return ['#ECE7DA', '#E3DCCB', '#F3EFE6', '#D6CDB9', '#E8E1D2'];
    const c = new THREE.Color(dasar);
    return [0, -0.04, 0.04, -0.09, -0.02].map((d) => { const k = c.clone(); k.offsetHSL(0, 0, d); return '#' + k.getHexString(); });
  }, [dasar]);

  /* fokus: meja naik-turun ±2 mm, kenop ikut berputar */
  const fokus = Math.sin(t * 0.9) * 0.002;
  const putarKasar = Math.sin(t * 0.9) * 1.1;
  const putarHalus = t * 1.6;
  /* meja mekanik menggeser preparat */
  const geserZ = Math.sin(t * 0.55) * 0.008;
  const geserX = Math.cos(t * 0.4) * 0.003;
  const putarXY = Math.sin(t * 0.55) * 2.2 + Math.cos(t * 0.4) * 0.8;
  /* lampu LED berdenyut halus (+ kedip kecil sesekali) */
  const cahaya = 1 + Math.sin(t * 5.3) * 0.05 + (Math.sin(t * 17.1) > 0.97 ? -0.15 : 0);

  return (
    <group>
      <Alas cat={cat} cahaya={cahaya} malam={malam} />
      <Kabel />
      <Lengan cat={cat} putarKasar={putarKasar} putarHalus={putarHalus} />
      <group position={[0, fokus, 0]}>
        <Meja cahaya={cahaya} malam={malam} geserX={geserX} geserZ={geserZ} putarXY={putarXY} />
      </group>
      <Kepala cat={cat} />
      <KotakPreparat />
      <BotolMinyak />
      <CawanPetri />
      <PreparatLepas />
    </group>
  );
}
