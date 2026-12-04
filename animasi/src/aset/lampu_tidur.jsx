import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Lampu tidur / lampu meja kecil ±42 cm, mengacu lampu meja klasik kamar tidur:
 *  - alas kayu bubut bundar Ø16 cm berprofil (tepi dibevel), alas bawah kain flanel hijau, plat merek kuningan fiktif "LENTERA"
 *  - tiang kayu bubut (spindle) dengan manik-manik & cincin, ferrule kuningan atas-bawah
 *  - fitting E14 kuningan bergerigi + kenop putar (menghadap +X), harp kawat kuningan, finial bulat di puncak
 *  - bohlam bulat kecil (filamen menyala), kap kain kerucut lipit (pleated) Ø23 cm bawah / Ø14 cm atas,
 *    lis bias tape atas-bawah, jahitan tepi, sambungan kain di belakang, jari-jari rangka (spider) di atas
 *  - kabel kain keluar dari grommet di belakang alas (-X), saklar kabel (rocker) & steker 2 pin di lantai
 * Cahaya amber #FFB547 = pointLight sumber cahaya kamar. Berkedip sekali (±1 dtk) lalu menyala tenang.
 *
 * Props tambahan (opsional):
 *   nyala      : false → lampu mati (bawaan menyala)
 *   kedip      : false → tidak berkedip
 *   kedipDetik : detik mulai kedip (bawaan 1.0)
 *   warna      : warna kain kap (bawaan krem linen)
 */
export const meta = {
  nama: 'lampu_tidur',
  jenis: 'properti',
  keterangan: 'lampu meja tidur ±42 cm: kap kain kerucut lipit, tiang kayu bubut, alas bundar kayu, fitting kuningan; cahaya amber #FFB547 menerangi kamar, bisa berkedip sekali',
  ukuran: 0.45,
};

/* ---------- ukuran (meter) ---------- */
const Y_ALAS = 0.032;        // puncak alas
const Y_TIANG = 0.236;       // puncak tiang kayu
const Y_FIT0 = 0.246;        // bawah fitting
const Y_FIT1 = 0.29;         // atas fitting
const Y_BOH = 0.322;         // pusat bohlam
const K_Y0 = 0.255;          // bawah kap
const K_Y1 = 0.405;          // atas kap
const K_RB = 0.115;          // jari-jari bawah kap
const K_RT = 0.07;           // jari-jari atas kap
const AMBER = '#FFB547';

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const nada = (hex, dl = 0, ds = 0) => {
  const c = new THREE.Color(hex); const h = {}; c.getHSL(h);
  c.setHSL(h.h, klem(h.s + ds), klem(h.l + dl));
  return '#' + c.getHexString();
};

/* ---------- nada warna ---------- */
const KAYU = ['#8a5a34', '#7a4c2a', '#9c6a40', '#6b4024', '#a87a4c', '#5c361d'];
const KUNINGAN = ['#c9a25a', '#b08a44', '#dbb870', '#8f6f35'];
const FLANEL = '#2f4a3a';
const KABEL = ['#c8b48e', '#b9a37c', '#d6c49f'];
const PLASTIK = ['#f2ede2', '#e4ddcf', '#d6cdbd'];

/* ---------- material & bentuk dasar ---------- */
const M = ({ c, r = 0.6, m = 0, e, op, sisi }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? 1 : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null || op > 0.6}
    side={sisi || THREE.FrontSide} />
);
const TIPIS = { garisTipis: 0 };
const K = ({ p = [0, 0, 0], s, c, r, m, rot, e, tipis }) => (
  <mesh position={p} rotation={rot} userData={tipis ? TIPIS : undefined}>
    <boxGeometry args={s} /><M c={c} r={r} m={m} e={e} />
  </mesh>
);
const S = ({ p = [0, 0, 0], r, rb, h, c, seg = 32, rot, rr, m, e, tipis, buka }) => (
  <mesh position={p} rotation={rot} userData={tipis ? TIPIS : undefined}>
    <cylinderGeometry args={[r, rb ?? r, h, seg, 1, !!buka]} /><M c={c} r={rr} m={m} e={e} sisi={buka ? THREE.DoubleSide : undefined} />
  </mesh>
);
const B = ({ p = [0, 0, 0], r, c, sc, rr, m, e, seg = 24, tipis }) => (
  <mesh position={p} scale={sc} userData={tipis ? TIPIS : undefined}>
    <sphereGeometry args={[r, seg, Math.max(8, Math.round(seg * 0.7))]} /><M c={c} r={rr} m={m} e={e} />
  </mesh>
);
const To = ({ p = [0, 0, 0], R, t, c, rot = [-Math.PI / 2, 0, 0], arc = Math.PI * 2, rr, m, e, seg = 48, tipis }) => (
  <mesh position={p} rotation={rot} userData={tipis ? TIPIS : undefined}>
    <torusGeometry args={[R, t, 8, seg, arc]} /><M c={c} r={rr} m={m} e={e} />
  </mesh>
);
const Bubut = ({ titik, c, rr = 0.6, m = 0, e, seg = 48, p }) => {
  const geo = useMemo(() => new THREE.LatheGeometry(titik.map(([x, y]) => new THREE.Vector2(x, y)), seg), [titik, seg]);
  return <mesh geometry={geo} position={p}><M c={c} r={rr} m={m} e={e} /></mesh>;
};
const Pipa = ({ titik, r, c, rr = 0.7, m = 0, e, seg = 64, tipis }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik.map((v) => new THREE.Vector3(...v))), seg, r, 8, false), [titik, r, seg]);
  return <mesh geometry={geo} userData={tipis ? TIPIS : undefined}><M c={c} r={rr} m={m} e={e} /></mesh>;
};

/* ---------- profil bubut ---------- */
const PROFIL_ALAS = [
  [0.0, 0.004], [0.072, 0.004], [0.077, 0.006], [0.079, 0.010], [0.0795, 0.015], [0.078, 0.019],
  [0.0745, 0.0215], [0.071, 0.0225], [0.069, 0.0245], [0.064, 0.026], [0.05, 0.0275], [0.034, 0.029],
  [0.028, 0.031], [0.0, 0.032],
];
const PROFIL_TIANG = [
  [0.0, 0.041], [0.0145, 0.041], [0.0175, 0.046], [0.0185, 0.052], [0.016, 0.057], [0.0125, 0.061],
  [0.0108, 0.075], [0.0102, 0.1], [0.0108, 0.122], [0.0125, 0.135], [0.0155, 0.143], [0.0195, 0.15],
  [0.0205, 0.156], [0.0195, 0.162], [0.0155, 0.168], [0.0122, 0.175], [0.0108, 0.19], [0.0105, 0.205],
  [0.0115, 0.215], [0.0145, 0.222], [0.0158, 0.228], [0.014, 0.233], [0.0105, Y_TIANG], [0.0, Y_TIANG],
];
/* bohlam bulat kecil (G45) — titik relatif pusat fitting atas */
const PROFIL_BOHLAM = [
  [0.0, 0.0], [0.0095, 0.0], [0.0105, 0.006], [0.013, 0.012], [0.019, 0.018], [0.0225, 0.026],
  [0.0235, 0.034], [0.0225, 0.042], [0.019, 0.05], [0.013, 0.0555], [0.006, 0.0585], [0.0, 0.059],
];
/* tinggi permukaan atas alas pada jari-jari r (untuk serat kayu) */
const yAlas = (r) => {
  for (let i = PROFIL_ALAS.length - 1; i > 8; i--) {
    const [r0, y0] = PROFIL_ALAS[i]; const [r1, y1] = PROFIL_ALAS[i - 1];
    if (r >= r0 && r <= r1) return y0 + ((r - r0) / (r1 - r0 || 1)) * (y1 - y0);
  }
  return 0.026;
};

/* ---------- kap lipit (accordion) ---------- */
const N_LIPIT = 44;
const geoKapLipit = (skala = 1, dalam = 0.004) => {
  const seg = N_LIPIT * 2;
  const g = new THREE.CylinderGeometry(K_RT * skala, K_RB * skala, K_Y1 - K_Y0, seg, 6, true);
  const pos = g.attributes.position;
  const kolom = seg + 1;
  for (let i = 0; i < pos.count; i++) {
    const ix = i % kolom;
    const x = pos.getX(i), z = pos.getZ(i);
    const r = Math.hypot(x, z) || 1e-6;
    const y = pos.getY(i);
    const tBawah = 0.5 - y / (K_Y1 - K_Y0);               // 0 atas .. 1 bawah
    const d = (ix % 2 === 0 ? 1 : -1) * dalam * (0.7 + 0.3 * tBawah) * skala;
    const k = (r + d) / r;
    pos.setX(i, x * k); pos.setZ(i, z * k);
  }
  g.computeVertexNormals();
  g.translate(0, (K_Y0 + K_Y1) / 2, 0);
  return g;
};

/* ---------- tingkat cahaya (deterministik dari frame) ---------- */
const tingkatCahaya = ({ frame = 0, fps = 30, nyala = true, kedip = true, kedipDetik = 1.0 }) => {
  if (nyala === false) return 0;
  const t = frame / (fps || 30);
  let L = 1;
  if (kedip !== false) {
    const d = t - kedipDetik;
    if (d >= 0 && d < 0.07) L = 0.05;
    else if (d >= 0.07 && d < 0.12) L = 0.75;
    else if (d >= 0.12 && d < 0.17) L = 0.0;
    else if (d >= 0.17 && d < 0.3) L = 0.4 + (d - 0.17) * 3;
  }
  const getar = 1 + 0.025 * Math.sin(frame * 0.9) * Math.sin(frame * 0.23);   // dengung filamen halus
  return L * getar;
};

/* ===================================================================== */
const Alas = () => {
  const serat = useMemo(() => Array.from({ length: 26 }, (_, i) => {
    const R = 0.031 + acak(i + 3) * 0.036;
    return { R, y: yAlas(R) + 0.0004, a0: acak(i + 40) * Math.PI * 2, arc: 0.6 + acak(i + 80) * 2.4, c: KAYU[(i % 3) === 0 ? 5 : (i % 2 ? 1 : 3)] };
  }), []);
  const aus = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ a: acak(i + 200) * Math.PI * 2, arc: 0.15 + acak(i + 210) * 0.35 })), []);
  return (
    <group>
      {/* flanel bawah */}
      <S p={[0, 0.002, 0]} r={0.0735} h={0.004} c={FLANEL} rr={1} />
      <To p={[0, 0.0038, 0]} R={0.073} t={0.0007} c={nada(FLANEL, -0.06)} rr={1} tipis />
      {/* badan alas kayu bubut */}
      <Bubut titik={PROFIL_ALAS} c={KAYU[0]} rr={0.55} seg={64} />
      {/* lis gelap di alur tepi */}
      <To p={[0, 0.0215, 0]} R={0.0745} t={0.0012} c={KAYU[5]} rr={0.5} />
      <To p={[0, 0.0098, 0]} R={0.0792} t={0.0009} c={KAYU[3]} rr={0.5} tipis />
      {/* serat kayu di permukaan atas */}
      {serat.map((s, i) => (
        <To key={'s' + i} p={[0, s.y, 0]} rot={[-Math.PI / 2, 0, s.a0]} R={s.R} t={0.00045} arc={s.arc} c={s.c} rr={0.6} seg={24} tipis />
      ))}
      {/* sudut aus (cat/pernis terkikis, lebih terang) */}
      {aus.map((a, i) => (
        <To key={'a' + i} p={[0, 0.0185, 0]} rot={[-Math.PI / 2, 0, a.a]} R={0.0788} t={0.0011} arc={a.arc} c={KAYU[4]} rr={0.8} seg={10} tipis />
      ))}
      {/* plat merek kuningan di depan (+X) */}
      <group position={[0.0755, 0.0145, 0]} rotation={[0, Math.PI / 2, 0]}>
        <group rotation={[-0.05, 0, 0]}>
          <K s={[0.026, 0.008, 0.0012]} c={KUNINGAN[2]} r={0.3} m={0.85} />
          {[-0.009, 0.009].map((x) => <B key={x} p={[x, 0, 0.0008]} r={0.0009} c={KUNINGAN[3]} m={0.9} rr={0.3} seg={8} tipis />)}
          {/* tulisan "LENTERA" disederhanakan: guratan huruf */}
          {Array.from({ length: 7 }, (_, i) => (
            <K key={i} p={[-0.0054 + i * 0.0018, 0.0006, 0.0007]} s={[0.0011, 0.0028, 0.0004]} c="#4a3a1c" r={0.6} tipis />
          ))}
          <K p={[0, -0.0024, 0.0007]} s={[0.012, 0.0006, 0.0004]} c="#4a3a1c" r={0.6} tipis />
        </group>
      </group>
      {/* grommet kabel di belakang (-X) */}
      <group position={[-0.078, 0.011, 0]} rotation={[0, 0, Math.PI / 2]}>
        <To R={0.0035} t={0.0013} c="#2a2a2a" rot={[0, 0, 0]} rr={0.8} seg={16} />
        <S p={[0, 0.004, 0]} r={0.0034} rb={0.0042} h={0.008} c="#222" rr={0.85} seg={16} />
      </group>
    </group>
  );
};

const Tiang = () => (
  <group>
    {/* ferrule kuningan bawah + mur */}
    <S p={[0, Y_ALAS + 0.0045, 0]} r={0.0145} rb={0.017} h={0.009} c={KUNINGAN[1]} m={0.85} rr={0.3} />
    <To p={[0, Y_ALAS + 0.0009, 0]} R={0.0168} t={0.0011} c={KUNINGAN[3]} m={0.85} rr={0.35} />
    {/* spindle kayu */}
    <Bubut titik={PROFIL_TIANG} c={KAYU[2]} rr={0.5} seg={40} />
    {/* cincin gelap ukiran pada manik */}
    {[0.0525, 0.1465, 0.1655, 0.2275].map((y, i) => (
      <To key={i} p={[0, y, 0]} R={[0.0182, 0.0178, 0.0172, 0.0156][i]} t={0.0007} c={KAYU[5]} rr={0.6} seg={32} tipis />
    ))}
    {/* serat memanjang di batang (garis tipis vertikal) */}
    {Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + acak(i + 300) * 0.3;
      const r = 0.0104;
      return <K key={'g' + i} p={[Math.cos(a) * r, 0.1 + acak(i + 310) * 0.01, Math.sin(a) * r]} rot={[0, -a, 0]}
        s={[0.0006, 0.035 + acak(i + 320) * 0.03, 0.0012]} c={KAYU[i % 2 ? 1 : 3]} r={0.6} tipis />;
    })}
    {/* ferrule kuningan atas & leher */}
    <S p={[0, Y_TIANG + 0.004, 0]} r={0.0105} rb={0.0115} h={0.008} c={KUNINGAN[0]} m={0.85} rr={0.3} />
    <S p={[0, Y_TIANG + 0.0095, 0]} r={0.0045} h={0.004} c={KUNINGAN[3]} m={0.9} rr={0.35} seg={6} />
  </group>
);

const Fitting = ({ L }) => {
  const yM = (Y_FIT0 + Y_FIT1) / 2;
  return (
    <group>
      {/* sadel harp (pelat penahan) */}
      <K p={[0, Y_FIT0 + 0.0015, 0]} s={[0.012, 0.003, 0.062]} c={KUNINGAN[1]} r={0.35} m={0.85} />
      {/* cangkang fitting bergerigi */}
      <S p={[0, Y_FIT0 + 0.006, 0]} r={0.0145} rb={0.0125} h={0.008} c={KUNINGAN[3]} m={0.85} rr={0.35} />
      <S p={[0, yM + 0.003, 0]} r={0.0148} h={Y_FIT1 - Y_FIT0 - 0.014} c={KUNINGAN[0]} m={0.85} rr={0.3} />
      {Array.from({ length: 5 }, (_, i) => (
        <To key={i} p={[0, Y_FIT0 + 0.013 + i * 0.0055, 0]} R={0.0149} t={0.0008} c={KUNINGAN[i % 2 ? 2 : 1]} m={0.85} rr={0.3} seg={32} tipis />
      ))}
      {/* tulisan timbul kecil pada cangkang */}
      <K p={[-0.0147, yM + 0.006, 0]} s={[0.0008, 0.004, 0.009]} c={KUNINGAN[3]} r={0.4} m={0.8} tipis />
      {/* cincin isolator & bibir atas */}
      <S p={[0, Y_FIT1 - 0.0015, 0]} r={0.0135} h={0.003} c="#3b2a1a" rr={0.7} />
      <To p={[0, Y_FIT1, 0]} R={0.0135} t={0.0011} c={KUNINGAN[2]} m={0.85} rr={0.3} seg={32} />
      {/* kenop putar menghadap +X (bergerigi) */}
      <group position={[0.0148, yM + 0.004, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <S p={[0, 0.006, 0]} r={0.0016} h={0.012} c={KUNINGAN[1]} m={0.85} rr={0.35} seg={12} />
        <S p={[0, 0.0145, 0]} r={0.0055} h={0.006} c={KUNINGAN[2]} m={0.85} rr={0.3} seg={24} />
        <B p={[0, 0.0178, 0]} r={0.0055} sc={[1, 0.25, 1]} c={KUNINGAN[2]} m={0.85} rr={0.3} seg={20} />
        {Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return <K key={i} p={[Math.cos(a) * 0.0056, 0.0145, Math.sin(a) * 0.0056]} rot={[0, -a, 0]} s={[0.0008, 0.0058, 0.0009]} c={KUNINGAN[3]} r={0.35} m={0.85} tipis />;
        })}
      </group>
      {/* harp kawat kuningan (lengan di bidang Z) */}
      {[-1, 1].map((sZ) => (
        <Pipa key={sZ} r={0.0013} c={KUNINGAN[1]} m={0.85} rr={0.3} seg={40} tipis titik={[
          [0, Y_FIT0 + 0.0015, sZ * 0.03], [0, Y_FIT0 + 0.01, sZ * 0.034], [0, 0.3, sZ * 0.035],
          [0, 0.36, sZ * 0.033], [0, 0.392, sZ * 0.018], [0, K_Y1 - 0.002, sZ * 0.002],
        ]} />
      ))}
      {/* bohlam */}
      <Bohlam L={L} />
    </group>
  );
};

const Bohlam = ({ L }) => {
  const nyala = L > 0.45;
  const filamen = useMemo(() => {
    const t = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      t.push([Math.sin(u * Math.PI * 6) * 0.0018, 0.025 + Math.cos(u * Math.PI) * 0.0, -0.007 + u * 0.014]);
    }
    return t.map(([x, y, z]) => [x, y + Math.sin(z * 120) * 0.0006, z]);
  }, []);
  const yb = Y_FIT1;
  return (
    <group>
      {/* ulir dasar bohlam */}
      <S p={[0, yb + 0.003, 0]} r={0.0095} h={0.006} c="#d8d8d2" m={0.8} rr={0.3} />
      {[0, 1, 2].map((i) => <To key={i} p={[0, yb + 0.001 + i * 0.002, 0]} R={0.0097} t={0.0006} c="#b9b9b2" m={0.8} rr={0.3} seg={24} tipis />)}
      {/* kaca bohlam: versi nyala & mati ditukar via visible (aman untuk penggantian gaya) */}
      <group position={[0, yb + 0.004, 0]}>
        <mesh visible={nyala}>
          <latheGeometry args={[PROFIL_BOHLAM.map(([x, y]) => new THREE.Vector2(x, y)), 32]} />
          <meshStandardMaterial color="#fff1cf" emissive={AMBER} emissiveIntensity={1.4} roughness={0.2} />
        </mesh>
        <mesh visible={!nyala}>
          <latheGeometry args={[PROFIL_BOHLAM.map(([x, y]) => new THREE.Vector2(x, y)), 32]} />
          <meshStandardMaterial color="#eee9df" roughness={0.15} transparent opacity={0.7} />
        </mesh>
        {/* tiang & filamen */}
        <S p={[0, 0.012, 0]} r={0.0012} h={0.02} c="#d9d4c8" rr={0.2} seg={8} tipis />
        <Pipa r={0.00045} c={nyala ? '#ffe09a' : '#6b5a3c'} e={nyala ? '#ffcf70' : undefined} rr={0.4} seg={48} titik={filamen} tipis />
        {/* halo cahaya lembut di sekitar bohlam */}
        {L > 0.05 ? (
          <mesh userData={{ tetapMaterial: true, garisTipis: 0 }} position={[0, 0.03, 0]}>
            <sphereGeometry args={[0.042, 24, 16]} />
            <meshBasicMaterial color={AMBER} transparent opacity={0.22 * Math.min(1, L)} depthWrite={false} />
          </mesh>
        ) : null}
      </group>
    </group>
  );
};

const Kap = ({ L, warna }) => {
  const nyala = L > 0.45;
  const kain = warna || '#efe3c8';
  const geoLuar = useMemo(() => geoKapLipit(1, 0.0035), []);
  const geoDalam = useMemo(() => geoKapLipit(0.975, 0.0035), []);
  const tJahit = 72;
  const tinggiMiring = Math.hypot(K_RB - K_RT, K_Y1 - K_Y0);
  const miring = Math.atan2(K_RB - K_RT, K_Y1 - K_Y0);
  return (
    <group>
      {/* kain luar: versi nyala (tembus cahaya hangat) & mati */}
      <mesh geometry={geoLuar} visible={nyala}><M c={nada(kain, -0.12, 0.2)} e="#b8691a" r={0.95} sisi={THREE.DoubleSide} /></mesh>
      {/* pendar hangat di tepi bawah dalam kap (cahaya memantul di kain) */}
      {nyala ? (
        <mesh position={[0, K_Y0 + 0.012, 0]} userData={{ tetapMaterial: true, garisTipis: 0 }}>
          <cylinderGeometry args={[K_RB - 0.008, K_RB - 0.002, 0.024, 64, 1, true]} />
          <meshBasicMaterial color={AMBER} transparent opacity={0.35 * Math.min(1, L)} side={THREE.BackSide} depthWrite={false} />
        </mesh>
      ) : null}
      <mesh geometry={geoLuar} visible={!nyala}><M c={kain} r={0.95} sisi={THREE.DoubleSide} /></mesh>
      {/* lapisan dalam (liner) memantulkan cahaya */}
      <mesh geometry={geoDalam} userData={{ tetapMaterial: true, garisTipis: 0 }}>
        <meshStandardMaterial color={nyala ? '#ffe3ad' : '#f3ead8'} emissive={nyala ? AMBER : '#000000'} emissiveIntensity={nyala ? 0.9 * Math.min(1.1, L) : 0}
          roughness={0.9} side={THREE.BackSide} />
      </mesh>
      {/* variasi nada kain: garis lipit bergantian lebih gelap */}
      {Array.from({ length: N_LIPIT }, (_, i) => {
        const a = ((i * 2 + 1) / (N_LIPIT * 2)) * Math.PI * 2;
        const rm = (K_RB + K_RT) / 2 - 0.0028;
        return (
          <group key={'l' + i} rotation={[0, -a, 0]}>
            <K p={[rm + 0.0003, (K_Y0 + K_Y1) / 2, 0]} rot={[0, 0, miring]} s={[0.0006, tinggiMiring * 0.97, 0.0011]}
              c={nada(kain, -0.07 - acak(i) * 0.05)} r={0.95} e={nyala ? '#6a3c0c' : undefined} tipis />
          </group>
        );
      })}
      {/* lis bias tape atas & bawah */}
      <To p={[0, K_Y0 + 0.0015, 0]} R={K_RB + 0.0005} t={0.0028} c={nada(kain, -0.12, 0.08)} rr={0.9} seg={72} />
      <To p={[0, K_Y1 - 0.0012, 0]} R={K_RT + 0.0003} t={0.0024} c={nada(kain, -0.12, 0.08)} rr={0.9} seg={64} />
      {/* jahitan tepi bawah */}
      {Array.from({ length: tJahit }, (_, i) => {
        const a = (i / tJahit) * Math.PI * 2;
        const y = K_Y0 + 0.0085;
        const r = K_RB - (K_RB - K_RT) * ((y - K_Y0) / (K_Y1 - K_Y0)) + 0.0042;
        return <K key={'j' + i} p={[Math.cos(a) * r, y, Math.sin(a) * r]} rot={[0, -a, 0]} s={[0.0006, 0.0006, 0.0028]} c={nada(kain, -0.25)} r={0.9} tipis />;
      })}
      {/* sambungan kain vertikal di belakang (-X) */}
      <group rotation={[0, Math.PI, 0]}>
        <K p={[(K_RB + K_RT) / 2 + 0.004, (K_Y0 + K_Y1) / 2, 0]} rot={[0, 0, miring]} s={[0.0016, tinggiMiring * 0.98, 0.007]} c={nada(kain, -0.09)} r={0.95} />
      </group>
      {/* rangka kawat kap: cincin bawah & atas + jari-jari spider ke finial */}
      <To p={[0, K_Y0 + 0.002, 0]} R={K_RB - 0.0035} t={0.0011} c="#d8d2c4" m={0.4} rr={0.5} seg={72} tipis />
      <To p={[0, K_Y1 - 0.002, 0]} R={K_RT - 0.003} t={0.001} c="#d8d2c4" m={0.4} rr={0.5} seg={64} tipis />
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
        return (
          <group key={'sp' + i} rotation={[0, -a, 0]}>
            <K p={[(K_RT - 0.003) / 2, K_Y1 - 0.0015, 0]} s={[K_RT - 0.003, 0.0018, 0.0018]} c="#cfc8b8" r={0.5} m={0.4} tipis />
          </group>
        );
      })}
      <To p={[0, K_Y1 - 0.0015, 0]} R={0.008} t={0.0016} c="#cfc8b8" m={0.4} rr={0.5} seg={24} />
      {/* label kain kecil di dalam tepi bawah belakang */}
      <group rotation={[0, Math.PI * 0.8, 0]}>
        <K p={[K_RB - 0.007, K_Y0 + 0.012, 0]} rot={[0, 0, miring]} s={[0.0008, 0.012, 0.016]} c="#f8f6f0" r={0.9} tipis />
        <K p={[K_RB - 0.0076, K_Y0 + 0.013, 0]} rot={[0, 0, miring]} s={[0.0004, 0.002, 0.01]} c="#8a2a2a" r={0.9} tipis />
      </group>
      {/* finial: cincin washer, mur, bola kuningan */}
      <S p={[0, K_Y1 + 0.001, 0]} r={0.0095} h={0.002} c={KUNINGAN[1]} m={0.85} rr={0.3} />
      <S p={[0, K_Y1 + 0.0035, 0]} r={0.0045} h={0.003} c={KUNINGAN[3]} m={0.85} rr={0.35} seg={6} />
      <B p={[0, K_Y1 + 0.0115, 0]} r={0.0075} c={KUNINGAN[2]} m={0.85} rr={0.25} seg={24} />
      <B p={[0, K_Y1 + 0.0195, 0]} r={0.0022} c={KUNINGAN[0]} m={0.85} rr={0.3} seg={12} />
    </group>
  );
};

const Kabel = () => {
  const titik = useMemo(() => [
    [-0.082, 0.011, 0], [-0.095, 0.009, 0.004], [-0.11, 0.0035, 0.012], [-0.14, 0.0028, 0.03],
    [-0.18, 0.0028, 0.05], [-0.215, 0.0028, 0.055],
  ], []);
  const titik2 = useMemo(() => [
    [-0.255, 0.0028, 0.056], [-0.285, 0.0028, 0.06], [-0.31, 0.0028, 0.085], [-0.318, 0.0028, 0.12],
    [-0.31, 0.0028, 0.15], [-0.29, 0.0028, 0.165],
  ], []);
  return (
    <group>
      {/* pelindung tekuk & kabel kain */}
      <group position={[-0.086, 0.0105, 0.001]} rotation={[0, 0, Math.PI / 2 + 0.25]}>
        <S r={0.0032} rb={0.0026} h={0.01} c="#2a2a2a" rr={0.8} seg={12} />
      </group>
      <Pipa titik={titik} r={0.0024} c={KABEL[0]} rr={0.95} seg={48} />
      <Pipa titik={titik2} r={0.0024} c={KABEL[1]} rr={0.95} seg={48} />
      {/* anyaman kain kabel: cincin tipis bergantian */}
      {Array.from({ length: 10 }, (_, i) => {
        const u = i / 10;
        const x = -0.12 - u * 0.09, z = 0.018 + u * 0.035;
        return <To key={i} p={[x, 0.0028, z]} rot={[0, Math.atan2(0.035, 0.09) + Math.PI / 2, 0]} R={0.0025} t={0.0004} c={KABEL[2]} rr={0.95} seg={12} tipis />;
      })}
      {/* saklar kabel (rocker) */}
      <group position={[-0.235, 0.0065, 0.0555]} rotation={[0, 0.05, 0]}>
        <mesh scale={[1, 0.55, 0.6]}><capsuleGeometry args={[0.0105, 0.018, 6, 16]} /><M c={PLASTIK[0]} r={0.5} /></mesh>
        <K p={[0, 0, 0]} s={[0.04, 0.0008, 0.0128]} c={PLASTIK[2]} r={0.6} tipis />
        <K p={[0.004, 0.0062, 0]} rot={[0, 0, 0.12]} s={[0.012, 0.0025, 0.0075]} c={PLASTIK[1]} r={0.45} />
        <K p={[0.0005, 0.0071, 0]} s={[0.0012, 0.0004, 0.004]} c="#c0392b" r={0.5} tipis />
        {[-0.012, 0.012].map((x) => <S key={x} p={[x, -0.0052, 0]} r={0.0012} h={0.0008} c="#b9b9b9" m={0.7} rr={0.4} seg={10} tipis />)}
      </group>
      {/* steker 2 pin (tipe C) */}
      <group position={[-0.272, 0.0105, 0.176]} rotation={[0, -0.7, Math.PI / 2]}>
        <S p={[0, 0.0, 0]} r={0.0095} rb={0.007} h={0.03} c="#1f1f1f" rr={0.7} seg={24} />
        {Array.from({ length: 5 }, (_, i) => <To key={i} p={[0, -0.006 + i * 0.003, 0]} R={0.0088 - i * 0.0004} t={0.0005} c="#333" rot={[0, 0, 0]} rr={0.7} seg={20} tipis />)}
        <S p={[0, -0.0175, 0]} r={0.0075} h={0.005} c="#2b2b2b" rr={0.7} seg={24} />
        {[-0.0045, 0.0045].map((x) => <S key={x} p={[x, -0.0305, 0]} r={0.0019} h={0.019} c="#d6d6d0" m={0.85} rr={0.25} seg={12} />)}
      </group>
    </group>
  );
};

/* ===================================================================== */
export default function LampuTidur(props) {
  const { frame = 0, fps = 30, malam, warna } = props;
  const L = tingkatCahaya({ frame, fps, nyala: props.nyala, kedip: props.kedip, kedipDetik: props.kedipDetik ?? 1.0 });
  const kuat = (malam ? 3.2 : 1.6) * L;
  return (
    <group>
      <Alas />
      <Tiang />
      <Fitting L={L} />
      <Kap L={L} warna={warna} />
      <Kabel />
      {/* sumber cahaya kamar: amber hangat */}
      {L > 0.01 ? (
        <>
          <pointLight position={[0, Y_BOH, 0]} intensity={kuat} distance={malam ? 6 : 4} decay={1.5} color={AMBER} />
          <pointLight position={[0, K_Y0 - 0.02, 0]} intensity={kuat * 0.35} distance={1.2} decay={1.8} color={AMBER} />
        </>
      ) : null}
    </group>
  );
}
