import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Siluet otot lengan & kaki ala diagram anatomi (±1,3 m termasuk penangkal petir), biru #4C8DF0.
 *
 * Acuan benda nyata:
 *  - model anatomi otot untuk kelas (skala ±0,85x): lengan (deltoid, bisep, brakialis, trisep, otot lengan bawah,
 *    tendon pergelangan, tangan dengan ruas jari) dan kaki (gluteus, kuadrisep 3 kepala, hamstring, aduktor, sartorius,
 *    tempurung lutut, gastroknemius 2 kepala, soleus, tendon Achilles, tibialis, telapak + 5 jari kaki)
 *  - gaya diagram: kulit siluet tembus pandang, garis kontur & serat otot menyala, cincin sendi, saraf kuning
 *  - percobaan Galvani: anggota badan digantung dengan kait kuningan & rantai pada rangka besi, kawat dari penangkal
 *    petir ke saraf paha, botol Leyden, terminal kawat, nampan pisau bedah & kait cadangan
 *  - rangka pajang: alas kayu 4 papan berlis + pelindung sudut kuningan + kaki karet, dua tiang besi bersayap baut,
 *    palang atas, isolator kaca, papan diagram navy berkisi dengan label (merek fiktif "ANATOMIKA"),
 *    meteran tegangan berjarum (LEMAS - TEGANG), penggaris sentimeter di tiang
 *
 * Arah: ujung kaki & arah tendangan menghadap +X; siluet terbaca dari samping (kamera +Z). Alas di y = 0.
 * Props: warna (bawaan #4C8DF0), mode/keadaan: 'tegang' | 'lemas' | 'kilat' (otomatis bila kosong),
 *        tegang (0..1, menimpa), kilat (frame kilat; nilai <= 1 dianggap pecahan durasi).
 * Otomatis: mulai tegang (garis terang, lengan menekuk, kepal) → lemas (garis redup, menggantung berayun)
 *        → kilat menyambar penangkal petir pada ±70% durasi → denyut saraf → kaki menendang kecil & lengan berkedut.
 */
export const meta = {
  nama: 'siluet_otot',
  jenis: 'properti',
  keterangan: 'siluet otot lengan & kaki ala diagram anatomi biru pada rangka pajang; garis terang saat tegang, redup saat lemas, kaki menendang kecil saat kilat menyambar',
  ukuran: 1.3,
};

/* ================= BANTUAN ================= */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const kurva = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2] || 0)));
const ATAS = V(0, 1, 0);
const nada = (hex, dl, ds = 0) => '#' + new THREE.Color(hex).offsetHSL(0, ds, dl).getHexString();
const campur = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).getHexString();
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const halus = (p) => { const q = klem(p); return q * q * (3 - 2 * q); };

const TETAP = { tetapMaterial: true, garisTipis: 0 };
const TIPIS = { garisTipis: 0 };

const M = ({ c, r = 0.6, m = 0, e, ei = 0.4, op, ds }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null} side={ds ? THREE.DoubleSide : THREE.FrontSide} />
);
const G = ({ c, op }) => (
  <meshBasicMaterial color={c} toneMapped={false} transparent={op != null} opacity={op ?? 1} depthWrite={op == null} />
);

const orientasi = (a, b) => {
  const d = V(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0));
  const len = d.length() || 0.001;
  const q = new THREE.Quaternion().setFromUnitVectors(ATAS, d.clone().normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return { pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ((a[2] || 0) + (b[2] || 0)) / 2], rot: [e.x, e.y, e.z], len };
};
const Batang = ({ a, b, r = 0.01, r2, c, m = 0, rough = 0.5, seg = 12, ud, glow, op }) => {
  const o = orientasi(a, b);
  return (
    <mesh position={o.pos} rotation={o.rot} userData={ud}>
      <cylinderGeometry args={[r2 ?? r, r, o.len, seg]} />
      {glow ? <G c={c} op={op} /> : <M c={c} m={m} r={rough} op={op} />}
    </mesh>
  );
};
const Bola = ({ p, r, s, c, seg = 20, rough = 0.6, m = 0, ud, glow, op, e, ei }) => (
  <mesh position={p} scale={s} userData={ud}>
    <sphereGeometry args={[r, seg, Math.max(8, Math.round(seg * 0.7))]} />
    {glow ? <G c={c} op={op} /> : <M c={c} r={rough} m={m} e={e} ei={ei} op={op} />}
  </mesh>
);
const Kotak = ({ p, s, c, r = 0.6, m = 0, rot, ud, glow, op }) => (
  <mesh position={p} rotation={rot} userData={ud}>
    <boxGeometry args={s} />
    {glow ? <G c={c} op={op} /> : <M c={c} r={r} m={m} op={op} />}
  </mesh>
);
const Pipa = ({ pts, r, c, glow, op, seg = 32, rs = 6, rough = 0.5, m = 0, ud }) => {
  const kunci = pts.map((p) => p.map((v) => (v || 0).toFixed(4)).join(',')).join('|');
  const geo = useMemo(() => new THREE.TubeGeometry(kurva(pts), seg, r, rs, false), [kunci, r, seg, rs]);
  return (
    <mesh geometry={geo} userData={ud}>
      {glow ? <G c={c} op={op} /> : <M c={c} r={rough} m={m} op={op} />}
    </mesh>
  );
};

/* ================= HURUF 5x7 (satu mesh extrude per teks) ================= */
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
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
};
const lebarTeks = (t, d) => (t.length * 6 - 1) * d;
const Teks = ({ t, d = 0.005, tebal = 0.002, c = '#ffffff', glow, p = [0, 0, 0], rot }) => {
  const geo = useMemo(() => {
    const shapes = [];
    const W = lebarTeks(t, d);
    [...t].forEach((ch, i) => {
      const pola = HURUF[ch];
      if (!pola) return;
      pola.forEach((baris, r) => [...baris].forEach((b, k) => {
        if (b !== '1') return;
        const x = i * 6 * d + k * d - W / 2;
        const y = (3 - r) * d;
        const s = new THREE.Shape();
        const w = d * 0.94;
        s.moveTo(x, y); s.lineTo(x + w, y); s.lineTo(x + w, y + w); s.lineTo(x, y + w); s.lineTo(x, y);
        shapes.push(s);
      }));
    });
    return new THREE.ExtrudeGeometry(shapes, { depth: tebal, bevelEnabled: false });
  }, [t, d, tebal]);
  return (
    <mesh geometry={geo} position={p} rotation={rot} userData={TIPIS}>
      {glow ? <G c={c} /> : <M c={c} r={0.5} />}
    </mesh>
  );
};

/* ================= OTOT (perut otot + serat menyala) ================= */
const Otot = ({ a, b, r, sx = 0.85, c, T, gl, nf = 6, bulge = 0.12, tendon = '#dfeafa', seed = 0 }) => {
  const o = orientasi(a, b);
  const len = o.len;
  const serat = useMemo(() => {
    const arr = [];
    for (let i = 0; i < nf; i++) {
      const th = (i / nf) * Math.PI * 2 + 0.35 + acak(seed * 7 + i) * 0.4;
      const pts = [];
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        const y = (t - 0.5) * len * 0.94;
        const prof = Math.sqrt(Math.max(0, 1 - (2 * y / len) ** 2));
        const rr = r * prof * 1.035;
        const tw = th + (t - 0.5) * 0.35;
        pts.push(V(rr * Math.cos(tw), y, rr * Math.sin(tw) * sx));
      }
      arr.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0022, 4, false));
    }
    return arr;
  }, [len.toFixed(4), r, sx, nf, seed]);
  const sR = 1 + bulge * T;
  const sL = 1 - 0.05 * T;
  return (
    <group position={o.pos} rotation={o.rot}>
      <group scale={[sR, sL, sR]}>
        <mesh scale={[r, len / 2, r * sx]}>
          <sphereGeometry args={[1, 28, 20]} />
          <M c={c} r={0.5} e={c} ei={0.06 + 0.32 * T} />
        </mesh>
        {serat.map((g, i) => (
          <mesh key={i} geometry={g} userData={TETAP}><G c={gl} /></mesh>
        ))}
        <mesh position={[0, len / 2 + 0.006, 0]} userData={TIPIS}><cylinderGeometry args={[0.004, 0.006, 0.02, 10]} /><M c={tendon} r={0.35} /></mesh>
        <mesh position={[0, -len / 2 - 0.006, 0]} userData={TIPIS}><cylinderGeometry args={[0.006, 0.004, 0.02, 10]} /><M c={tendon} r={0.35} /></mesh>
      </group>
    </group>
  );
};

/* kulit siluet tembus pandang (lathe) + garis kontur depan/belakang */
const Kulit = ({ prof, cx = 0, warna, gl, T }) => {
  const geo = useMemo(() => {
    const pts = [V(0.001, prof[0][0] + 0.012, 0)];
    prof.forEach(([y, rad]) => pts.push(new THREE.Vector2(rad, y)));
    pts.push(new THREE.Vector2(0.001, prof[prof.length - 1][0] - 0.012));
    return new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p.x, p.y)), 40);
  }, [JSON.stringify(prof)]);
  const depan = prof.map(([y, rad]) => [cx + rad, y, 0]);
  const blk = prof.map(([y, rad]) => [cx - rad, y, 0]);
  const sisi1 = prof.map(([y, rad]) => [cx, y, rad]);
  const sisi2 = prof.map(([y, rad]) => [cx, y, -rad]);
  return (
    <group>
      <mesh geometry={geo} position={[cx, 0, 0]} userData={TETAP}>
        <meshStandardMaterial color={nada(warna, 0.12)} roughness={0.25} transparent opacity={0.13 + 0.05 * T} depthWrite={false} />
      </mesh>
      <Pipa pts={depan} r={0.0032} c={gl} glow ud={TETAP} seg={40} />
      <Pipa pts={blk} r={0.0032} c={gl} glow ud={TETAP} seg={40} />
      <Pipa pts={sisi1} r={0.0018} c={gl} glow op={0.55} ud={TETAP} seg={30} rs={4} />
      <Pipa pts={sisi2} r={0.0018} c={gl} glow op={0.55} ud={TETAP} seg={30} rs={4} />
    </group>
  );
};

const CincinSendi = ({ p = [0, 0, 0], r = 0.03, c }) => (
  <group position={p}>
    <mesh userData={TETAP}><torusGeometry args={[r, 0.0028, 8, 40]} /><G c={c} /></mesh>
    <mesh userData={TETAP}><torusGeometry args={[r * 0.55, 0.0016, 6, 28]} /><G c={c} op={0.6} /></mesh>
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} position={[Math.cos(i * Math.PI / 2) * r * 1.25, Math.sin(i * Math.PI / 2) * r * 1.25, 0]}
        rotation={[0, 0, i * Math.PI / 2]} userData={TETAP}>
        <boxGeometry args={[r * 0.35, 0.003, 0.003]} /><G c={c} />
      </mesh>
    ))}
  </group>
);

/* saraf + denyut */
const Saraf = ({ pts, c, u, denyut }) => {
  const k = useMemo(() => kurva(pts), [JSON.stringify(pts)]);
  return (
    <group>
      <Pipa pts={pts} r={0.0042} c={c} rough={0.4} ud={TIPIS} seg={30} />
      {u != null && u >= 0 && u <= 1 ? (() => {
        const q = k.getPoint(u);
        return (
          <group position={[q.x, q.y, q.z]}>
            <Bola p={[0, 0, 0]} r={0.011} c="#fff6c8" glow ud={TETAP} seg={14} />
            <Bola p={[0, 0, 0]} r={0.024} c="#ffe066" glow op={0.35 * denyut} ud={TETAP} seg={14} />
          </group>
        );
      })() : null}
    </group>
  );
};

/* penjepit buaya kuningan */
const Penjepit = ({ p, rot = [0, 0, 0] }) => (
  <group position={p} rotation={rot}>
    <Kotak p={[0, 0.006, 0]} s={[0.034, 0.006, 0.014]} c="#c9a246" m={0.8} r={0.3} />
    <Kotak p={[0, -0.006, 0]} s={[0.034, 0.006, 0.014]} c="#b48d38" m={0.8} r={0.35} />
    {[-0.012, -0.004, 0.004, 0.012].map((x) => (
      <Kotak key={x} p={[x, 0, 0]} s={[0.002, 0.004, 0.012]} c="#8d6c27" m={0.7} />
    ))}
    <mesh position={[0.012, 0, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.005, 0.005, 0.018, 12]} /><M c="#9aa3ad" m={0.9} r={0.3} /></mesh>
    <mesh position={[0.022, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.005, 0.007, 0.014, 12]} /><M c="#c0392b" r={0.5} /></mesh>
  </group>
);

/* rantai + kait gantung */
const Rantai = ({ x, z, yAtas = 1.084, yBawah = 1.02 }) => {
  const n = 3;
  const pitch = (yAtas - yBawah) / n;
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => (
        <mesh key={i} position={[x, yAtas - pitch * (i + 0.5), z]} rotation={[0, i % 2 ? Math.PI / 2 : 0, 0]} scale={[0.75, 1.15, 1]}>
          <torusGeometry args={[pitch * 0.55, 0.0028, 8, 20]} />
          <M c={['#c79f45', '#b08a36', '#d4ad55'][i % 3]} m={0.85} r={0.3} />
        </mesh>
      ))}
    </group>
  );
};

/* ================= KAKI ================= */
const L_PAHA = 0.38;
const L_BETIS = 0.36;
const Kaki = ({ warna, gl, saraf, T, hip, knee, ankle, toe, pulsa, denyut }) => {
  const t = [nada(warna, 0), nada(warna, -0.07), nada(warna, 0.06), nada(warna, -0.13), nada(warna, 0.11)];
  const tulang = '#eef2f6';
  const tendon = '#dbe8fb';
  return (
    <group rotation={[0, 0, hip]}>
      {/* mata kait di puncak pinggul */}
      <mesh position={[0, -0.004, 0]}><torusGeometry args={[0.012, 0.003, 8, 20]} /><M c="#c79f45" m={0.85} r={0.3} /></mesh>
      <Batang a={[0, -0.012, 0]} b={[0, -0.05, 0]} r={0.004} c="#b08a36" m={0.8} />
      <group position={[0, -0.04, 0]}>
        {/* ---- PAHA ---- */}
        <Kulit warna={warna} gl={gl} T={T} cx={-0.006}
          prof={[[0.03, 0.05], [0.0, 0.085], [-0.08, 0.092], [-0.18, 0.085], [-0.28, 0.072], [-0.35, 0.06], [-0.39, 0.055]]} />
        <Otot a={[-0.035, 0.03, 0]} b={[-0.032, -0.11, 0]} r={0.058} sx={1.15} c={t[3]} T={T} gl={gl} nf={7} seed={1} />
        <Otot a={[0.03, -0.04, 0]} b={[0.04, -0.34, 0]} r={0.04} sx={0.9} c={t[0]} T={T} gl={gl} nf={6} seed={2} />
        <Otot a={[0.01, -0.07, -0.035]} b={[0.028, -0.35, -0.03]} r={0.04} sx={0.8} c={t[1]} T={T} gl={gl} nf={6} seed={3} />
        <Otot a={[0.015, -0.2, 0.035]} b={[0.032, -0.36, 0.03]} r={0.034} sx={0.8} c={t[2]} T={T} gl={gl} nf={5} seed={4} />
        <Otot a={[-0.035, -0.05, -0.022]} b={[-0.03, -0.36, -0.025]} r={0.04} sx={0.8} c={t[1]} T={T} gl={gl} nf={6} seed={5} />
        <Otot a={[-0.03, -0.08, 0.025]} b={[-0.02, -0.36, 0.03]} r={0.034} sx={0.8} c={t[4]} T={T} gl={gl} nf={5} seed={6} />
        <Otot a={[0.0, -0.02, 0.05]} b={[0.005, -0.25, 0.045]} r={0.03} sx={0.7} c={t[2]} T={T} gl={gl} nf={4} seed={7} />
        {/* sartorius: pita miring */}
        <Pipa pts={[[0.05, -0.01, -0.035], [0.045, -0.12, 0.01], [0.025, -0.25, 0.05], [0.0, -0.37, 0.058]]} r={0.009} c={t[4]} rough={0.5} />
        {/* tendon kuadrisep + tempurung lutut + kondilus */}
        <Pipa pts={[[0.045, -0.31, 0], [0.052, -0.345, 0], [0.056, -0.37, 0]]} r={0.009} c={tendon} rough={0.35} />
        <Bola p={[0.058, -0.378, 0]} r={0.022} s={[0.6, 1, 0.9]} c={tulang} rough={0.35} />
        <Bola p={[0, -0.378, 0.022]} r={0.026} c={nada(tulang, -0.04)} rough={0.4} />
        <Bola p={[0, -0.378, -0.022]} r={0.026} c={nada(tulang, -0.06)} rough={0.4} />
        {/* saraf iskiadikus */}
        <Saraf pts={[[-0.06, 0.0, 0.005], [-0.064, -0.12, 0.008], [-0.058, -0.26, 0.004], [-0.045, -0.37, 0]]} c={saraf}
          u={pulsa < 0.5 ? pulsa * 2 : null} denyut={denyut} />
        {/* penjepit elektroda di belakang paha */}
        <Penjepit p={[-0.1, -0.07, 0]} rot={[0, 0, Math.PI]} />
        <Batang a={[-0.086, -0.07, 0]} b={[-0.062, -0.07, 0.004]} r={0.0025} c="#c79f45" m={0.8} />
        <CincinSendi p={[0, 0.0, 0]} r={0.034} c={gl} />

        {/* ---- BETIS ---- */}
        <group position={[0, -L_PAHA, 0]} rotation={[0, 0, knee]}>
          <CincinSendi p={[0, 0, 0.0]} r={0.03} c={gl} />
          <Kulit warna={warna} gl={gl} T={T} cx={-0.008}
            prof={[[0.02, 0.056], [-0.04, 0.068], [-0.12, 0.07], [-0.2, 0.056], [-0.28, 0.042], [-0.36, 0.036]]} />
          <Otot a={[-0.03, -0.02, -0.02]} b={[-0.03, -0.2, -0.015]} r={0.04} sx={0.7} c={t[0]} T={T} gl={gl} nf={6} seed={11} />
          <Otot a={[-0.03, -0.02, 0.02]} b={[-0.028, -0.19, 0.02]} r={0.04} sx={0.7} c={t[2]} T={T} gl={gl} nf={6} seed={12} />
          <Otot a={[-0.02, -0.1, 0]} b={[-0.02, -0.29, 0]} r={0.03} sx={1.1} c={t[3]} T={T} gl={gl} nf={5} seed={13} />
          <Otot a={[0.025, -0.03, -0.01]} b={[0.02, -0.27, -0.005]} r={0.022} sx={0.9} c={t[1]} T={T} gl={gl} nf={4} seed={14} />
          <Otot a={[0.0, -0.04, -0.04]} b={[0.0, -0.26, -0.03]} r={0.018} sx={0.8} c={t[4]} T={T} gl={gl} nf={4} seed={15} />
          {/* tendon Achilles, puncak tulang kering, mata kaki */}
          <Pipa pts={[[-0.03, -0.23, 0], [-0.035, -0.31, 0], [-0.04, -0.37, 0]]} r={0.008} c={tendon} rough={0.35} />
          <Batang a={[0.04, -0.02, 0.014]} b={[0.033, -0.34, 0.012]} r={0.007} c={tulang} rough={0.35} />
          <Bola p={[0, -0.352, 0.03]} r={0.014} c={tulang} rough={0.35} />
          <Bola p={[0, -0.355, -0.03]} r={0.013} c={nada(tulang, -0.05)} rough={0.35} />
          {/* saraf tibialis & peroneus */}
          <Saraf pts={[[-0.045, 0.0, 0], [-0.05, -0.18, 0.004], [-0.03, -0.34, 0.005]]} c={saraf}
            u={pulsa >= 0.5 && pulsa <= 1 ? (pulsa - 0.5) * 2 : null} denyut={denyut} />
          <Saraf pts={[[-0.045, 0.0, 0], [-0.005, -0.05, -0.05], [0.028, -0.2, -0.022], [0.025, -0.33, -0.01]]} c={saraf}
            u={pulsa >= 0.5 && pulsa <= 1 ? (pulsa - 0.5) * 2 : null} denyut={denyut} />

          {/* ---- TELAPAK KAKI (menghadap +X) ---- */}
          <group position={[0, -L_BETIS, 0]} rotation={[0, 0, ankle]}>
            <CincinSendi p={[0, 0, 0]} r={0.024} c={gl} />
            <Bola p={[-0.025, -0.04, 0]} r={0.03} s={[1, 1, 1.1]} c={t[3]} />
            {/* telapak (sol) */}
            <group position={[0.055, -0.058, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 1.55]}>
              <mesh><capsuleGeometry args={[0.02, 0.13, 8, 20]} /><M c={t[1]} r={0.55} /></mesh>
            </group>
            <Otot a={[0.0, -0.028, 0]} b={[0.125, -0.045, 0]} r={0.024} sx={1.5} c={t[0]} T={T} gl={gl} nf={5} seed={21} />
            {/* kulit telapak tembus + kontur */}
            <group position={[0.06, -0.045, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 1.4]}>
              <mesh userData={TETAP}><capsuleGeometry args={[0.038, 0.13, 8, 24]} />
                <meshStandardMaterial color={nada(warna, 0.12)} roughness={0.25} transparent opacity={0.14} depthWrite={false} /></mesh>
            </group>
            <Pipa pts={[[-0.05, -0.06, 0], [0.02, -0.083, 0], [0.12, -0.083, 0], [0.18, -0.066, 0]]} r={0.003} c={gl} glow ud={TETAP} />
            <Pipa pts={[[-0.04, 0.0, 0], [0.04, -0.015, 0], [0.12, -0.032, 0], [0.18, -0.045, 0]]} r={0.003} c={gl} glow ud={TETAP} />
            {/* tendon ekstensor ke jari */}
            {[-0.03, -0.015, 0, 0.015, 0.032].map((z, i) => (
              <Pipa key={i} pts={[[0.02, -0.012, z * 0.3], [0.08, -0.028, z * 0.8], [0.14, -0.04, z]]} r={0.0028} c={tendon} rough={0.35} seg={16} rs={5} />
            ))}
            {/* jari kaki */}
            {[0.034, 0.017, 0, -0.016, -0.031].map((z, i) => {
              const pj = [0.034, 0.028, 0.025, 0.022, 0.019][i];
              const rr = [0.012, 0.009, 0.0085, 0.008, 0.0075][i];
              return (
                <group key={i} position={[0.15 - i * 0.006, -0.055, z]} rotation={[0, 0, toe]}>
                  <mesh position={[pj / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[rr, pj, 6, 14]} /><M c={t[(i + 2) % 5]} /></mesh>
                  <Kotak p={[pj * 0.85, rr * 0.75, 0]} s={[rr * 1.1, 0.002, rr * 1.2]} c="#e8f1fd" r={0.3} />
                </group>
              );
            })}
          </group>
        </group>
      </group>
    </group>
  );
};

/* ================= LENGAN ================= */
const L_ATAS = 0.3;
const L_BAWAH = 0.26;
const Lengan = ({ warna, gl, saraf, T, bahu, siku, pergelangan, kepal, pulsa, denyut }) => {
  const t = [nada(warna, 0), nada(warna, -0.07), nada(warna, 0.06), nada(warna, -0.13), nada(warna, 0.11)];
  const tulang = '#eef2f6';
  const tendon = '#dbe8fb';
  return (
    <group rotation={[0, 0, bahu]}>
      <mesh position={[0, -0.004, 0]}><torusGeometry args={[0.012, 0.003, 8, 20]} /><M c="#c79f45" m={0.85} r={0.3} /></mesh>
      <Batang a={[0, -0.012, 0]} b={[0, -0.05, 0]} r={0.004} c="#b08a36" m={0.8} />
      <group position={[0, -0.04, 0]}>
        {/* ---- LENGAN ATAS ---- */}
        <Kulit warna={warna} gl={gl} T={T}
          prof={[[0.035, 0.04], [0.0, 0.06], [-0.07, 0.06], [-0.15, 0.054], [-0.24, 0.047], [-0.3, 0.042]]} />
        <Otot a={[0.0, 0.03, 0]} b={[0.015, -0.12, 0]} r={0.054} sx={1.05} c={t[3]} T={T} gl={gl} nf={7} seed={31} />
        <Otot a={[0.024, -0.06, 0.005]} b={[0.028, -0.26, 0]} r={0.033} sx={0.9} c={t[0]} T={T} gl={gl} nf={6} bulge={0.3} seed={32} />
        <Otot a={[0.01, -0.16, 0.024]} b={[0.02, -0.28, 0.02]} r={0.021} sx={0.8} c={t[2]} T={T} gl={gl} nf={4} seed={33} />
        <Otot a={[-0.025, -0.04, 0.012]} b={[-0.028, -0.27, 0]} r={0.033} sx={0.8} c={t[1]} T={T} gl={gl} nf={6} seed={34} />
        <Otot a={[-0.02, -0.06, -0.02]} b={[-0.026, -0.25, -0.015]} r={0.029} sx={0.7} c={t[4]} T={T} gl={gl} nf={5} seed={35} />
        <Pipa pts={[[0.028, -0.25, 0], [0.026, -0.29, 0], [0.02, -0.32, 0]]} r={0.0055} c={tendon} rough={0.35} />
        <Bola p={[-0.03, -0.3, 0]} r={0.016} c={tulang} rough={0.35} />
        <Bola p={[0, -0.29, 0.034]} r={0.011} c={nada(tulang, -0.04)} rough={0.35} />
        <Bola p={[0, -0.29, -0.034]} r={0.011} c={nada(tulang, -0.06)} rough={0.35} />
        <Saraf pts={[[0.0, -0.01, 0.045], [0.008, -0.15, 0.04], [0.01, -0.29, 0.028]]} c={saraf}
          u={pulsa < 0.5 ? pulsa * 2 : null} denyut={denyut} />
        <Penjepit p={[-0.072, -0.12, 0.0]} rot={[0, 0, Math.PI]} />
        <Batang a={[-0.058, -0.12, 0]} b={[-0.04, -0.12, 0]} r={0.0025} c="#c79f45" m={0.8} />
        <CincinSendi p={[0, 0, 0]} r={0.03} c={gl} />

        {/* ---- LENGAN BAWAH ---- */}
        <group position={[0, -L_ATAS, 0]} rotation={[0, 0, siku]}>
          <CincinSendi p={[0, 0, 0]} r={0.026} c={gl} />
          <Kulit warna={warna} gl={gl} T={T}
            prof={[[0.02, 0.042], [-0.03, 0.048], [-0.1, 0.045], [-0.18, 0.034], [-0.26, 0.027]]} />
          <Otot a={[0.02, 0.01, -0.01]} b={[0.015, -0.18, -0.015]} r={0.026} sx={0.85} c={t[0]} T={T} gl={gl} nf={5} seed={41} />
          <Otot a={[-0.005, 0.0, 0.022]} b={[0.0, -0.19, 0.018]} r={0.026} sx={0.8} c={t[2]} T={T} gl={gl} nf={5} seed={42} />
          <Otot a={[-0.012, -0.01, -0.022]} b={[-0.01, -0.19, -0.02]} r={0.024} sx={0.8} c={t[1]} T={T} gl={gl} nf={5} seed={43} />
          <Otot a={[0.01, -0.02, 0.02]} b={[0.015, -0.08, 0.0]} r={0.013} sx={0.8} c={t[4]} T={T} gl={gl} nf={3} seed={44} />
          {[-0.018, -0.006, 0.006, 0.018].map((z, i) => (
            <Pipa key={i} pts={[[i % 2 ? 0.006 : -0.006, -0.16, z], [0.0, -0.21, z * 0.9], [0.0, -0.26, z * 0.8]]} r={0.0028} c={tendon} rough={0.35} seg={14} rs={5} />
          ))}
          <Bola p={[-0.018, -0.25, 0]} r={0.008} c={tulang} rough={0.35} />
          <Saraf pts={[[0.0, 0.0, 0.03], [0.004, -0.13, 0.022], [0.006, -0.25, 0.012]]} c={saraf}
            u={pulsa >= 0.5 && pulsa <= 1 ? (pulsa - 0.5) * 2 : null} denyut={denyut} />

          {/* ---- TANGAN (telapak menghadap +X) ---- */}
          <group position={[0, -L_BAWAH, 0]} rotation={[0, 0, pergelangan]}>
            <CincinSendi p={[0, 0, 0]} r={0.02} c={gl} />
            <Bola p={[0, -0.05, 0]} r={1} s={[0.017, 0.048, 0.04]} c={t[1]} seg={24} />
            <Bola p={[0.012, -0.04, 0.024]} r={0.017} s={[0.8, 1.3, 0.9]} c={t[2]} />
            <Bola p={[0.01, -0.055, -0.026]} r={0.013} s={[0.8, 1.6, 0.8]} c={t[0]} />
            {/* kulit tangan */}
            <mesh position={[0, -0.05, 0]} scale={[0.026, 0.058, 0.048]} userData={TETAP}>
              <sphereGeometry args={[1, 24, 18]} />
              <meshStandardMaterial color={nada(warna, 0.12)} roughness={0.25} transparent opacity={0.14} depthWrite={false} />
            </mesh>
            {[-0.018, -0.006, 0.006, 0.018].map((z, i) => (
              <Pipa key={i} pts={[[-0.016, -0.005, z * 0.5], [-0.017, -0.05, z * 0.9], [-0.012, -0.094, z]]} r={0.0022} c={tendon} rough={0.35} seg={12} rs={4} />
            ))}
            {[0.027, 0.009, -0.009, -0.027].map((z, i) => {
              const f = [0.95, 1.05, 1, 0.8][i];
              const ph = [0.038 * f, 0.025 * f, 0.019 * f];
              const rr = 0.0078 - i * 0.0004;
              return (
                <group key={i} position={[0, -0.094, z]}>
                  <Bola p={[-0.004, 0, 0]} r={0.0095} c={t[3]} />
                  <group rotation={[0, 0, kepal]}>
                    <mesh position={[0, -ph[0] / 2, 0]}><capsuleGeometry args={[rr, ph[0], 6, 14]} /><M c={t[i % 5]} /></mesh>
                    <group position={[0, -ph[0], 0]} rotation={[0, 0, kepal * 1.1]}>
                      <mesh position={[0, -ph[1] / 2, 0]}><capsuleGeometry args={[rr * 0.92, ph[1], 6, 14]} /><M c={t[(i + 2) % 5]} /></mesh>
                      <group position={[0, -ph[1], 0]} rotation={[0, 0, kepal * 0.8]}>
                        <mesh position={[0, -ph[2] / 2, 0]}><capsuleGeometry args={[rr * 0.85, ph[2], 6, 14]} /><M c={t[(i + 4) % 5]} /></mesh>
                        <Kotak p={[-rr * 0.75, -ph[2] * 0.75, 0]} s={[0.002, ph[2] * 0.6, rr * 1.3]} c="#e8f1fd" r={0.3} />
                      </group>
                    </group>
                  </group>
                </group>
              );
            })}
            {/* ibu jari */}
            <group position={[0.012, -0.03, 0.036]} rotation={[0.5, 0, 0.35 + kepal * 0.5]}>
              <mesh position={[0, -0.018, 0]}><capsuleGeometry args={[0.009, 0.03, 6, 14]} /><M c={t[2]} /></mesh>
              <group position={[0, -0.036, 0]} rotation={[0, 0, kepal * 0.6]}>
                <mesh position={[0, -0.013, 0]}><capsuleGeometry args={[0.008, 0.022, 6, 14]} /><M c={t[0]} /></mesh>
              </group>
            </group>
            <Pipa pts={[[0.03, 0.0, 0], [0.028, -0.06, 0], [0.02, -0.1, 0]]} r={0.0026} c={gl} glow ud={TETAP} seg={14} />
            <Pipa pts={[[-0.028, 0.0, 0], [-0.03, -0.06, 0], [-0.022, -0.1, 0]]} r={0.0026} c={gl} glow ud={TETAP} seg={14} />
          </group>
        </group>
      </group>
    </group>
  );
};

/* ================= RANGKA, ALAS & PAPAN ================= */
const LEBAR = 1.32;
const DALAM = 0.46;
const Y_ALAS = 0.082;
const X_TIANG = 0.61;
const Y_PALANG = 1.1;

const Alas = () => {
  const kayu = ['#8a5a34', '#7a4e2c', '#9b6a3f', '#6e4426', '#a47549'];
  const nPapan = 4;
  const lp = DALAM / nPapan;
  return (
    <group>
      {/* kaki karet */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
        <mesh key={i} position={[sx * (LEBAR / 2 - 0.06), 0.006, sz * (DALAM / 2 - 0.05)]}>
          <cylinderGeometry args={[0.026, 0.03, 0.012, 20]} /><M c="#1d1d1f" r={0.9} />
        </mesh>
      ))}
      {/* papan */}
      {Array.from({ length: nPapan }).map((_, i) => {
        const z = -DALAM / 2 + lp * (i + 0.5);
        const h = 0.066 + acak(i + 3) * 0.003;
        return (
          <group key={i}>
            <Kotak p={[0, 0.012 + h / 2, z]} s={[LEBAR - 0.004, h, lp - 0.004]} c={kayu[i % 5]} r={0.85} />
            {/* serat kayu */}
            {[0, 1, 2].map((k) => (
              <Kotak key={k} p={[(acak(i * 9 + k) - 0.5) * 0.6, 0.012 + h + 0.0004, z + (k - 1) * lp * 0.28]}
                s={[0.25 + acak(i * 5 + k) * 0.4, 0.0012, 0.003]} c={kayu[(i + k + 3) % 5]} r={0.9} />
            ))}
            {/* simpul kayu */}
            <mesh position={[(acak(i + 40) - 0.5) * 0.9, 0.012 + h + 0.0006, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.6, 1, 1]}>
              <circleGeometry args={[0.012, 16]} /><M c="#5a361d" r={0.9} />
            </mesh>
            {/* sekrup ujung papan */}
            {[-1, 1].map((s) => (
              <group key={s} position={[s * (LEBAR / 2 - 0.03), 0.012 + h + 0.001, z]}>
                <mesh><cylinderGeometry args={[0.006, 0.006, 0.002, 12]} /><M c="#9aa3ad" m={0.85} r={0.35} /></mesh>
                <Kotak p={[0, 0.0012, 0]} s={[0.009, 0.001, 0.0015]} c="#4a4f55" rot={[0, acak(i * 3 + s) * 3, 0]} />
              </group>
            ))}
          </group>
        );
      })}
      {/* lis bawah & atas */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Kotak p={[0, 0.02, s * (DALAM / 2 + 0.006)]} s={[LEBAR + 0.02, 0.016, 0.012]} c="#5c391f" r={0.8} />
          <Kotak p={[s * (LEBAR / 2 + 0.006), 0.02, 0]} s={[0.012, 0.016, DALAM + 0.02]} c="#5c391f" r={0.8} />
          <Kotak p={[0, Y_ALAS - 0.004, s * (DALAM / 2 + 0.004)]} s={[LEBAR + 0.012, 0.01, 0.01]} c="#6a4325" r={0.75} />
          <Kotak p={[s * (LEBAR / 2 + 0.004), Y_ALAS - 0.004, 0]} s={[0.01, 0.01, DALAM + 0.012]} c="#6a4325" r={0.75} />
        </group>
      ))}
      {/* pelindung sudut kuningan */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
        <group key={i} position={[sx * (LEBAR / 2 + 0.006), 0.05, sz * (DALAM / 2 + 0.006)]}>
          <Kotak p={[0, 0, 0]} s={[0.03, 0.074, 0.03]} c={i % 2 ? '#c39b45' : '#b48d38'} m={0.85} r={0.3} />
          <Bola p={[sx * 0.0155, 0.02, 0]} r={0.003} c="#8d6c27" m={0.8} seg={8} />
          <Bola p={[0, -0.02, sz * 0.0155]} r={0.003} c="#8d6c27" m={0.8} seg={8} />
        </group>
      ))}
      {/* goresan aus di tepi depan */}
      {[0, 1, 2, 3, 4].map((i) => (
        <Kotak key={i} p={[-0.5 + i * 0.24 + acak(i) * 0.1, Y_ALAS - 0.012, DALAM / 2 + 0.0105]} s={[0.03 + acak(i + 9) * 0.04, 0.002, 0.001]} c="#c49a6c" r={0.9} />
      ))}
      {/* pelat nama di muka depan */}
      <group position={[0.25, 0.045, DALAM / 2 + 0.013]}>
        <Kotak p={[0, 0, 0]} s={[0.26, 0.036, 0.003]} c="#cfa84c" m={0.85} r={0.28} />
        <Kotak p={[0, 0, 0.0016]} s={[0.25, 0.03, 0.001]} c="#2a2216" r={0.6} />
        <Teks t="ANATOMIKA" d={0.0028} tebal={0.0012} c="#e9c868" p={[0, 0, 0.0018]} />
        {[-1, 1].map((s) => <Bola key={s} p={[s * 0.12, 0, 0.002]} r={0.0035} c="#8d6c27" m={0.85} seg={8} />)}
      </group>
    </group>
  );
};

const Tiang = ({ x, kiri }) => (
  <group position={[x, 0, 0]}>
    {/* flens + baut */}
    <mesh position={[0, Y_ALAS + 0.006, 0]}><cylinderGeometry args={[0.05, 0.056, 0.012, 32]} /><M c="#2d3238" m={0.75} r={0.45} /></mesh>
    {[0, 1, 2, 3].map((i) => {
      const a = i * Math.PI / 2 + Math.PI / 4;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.036, Y_ALAS + 0.015, Math.sin(a) * 0.036]}>
          <cylinderGeometry args={[0.006, 0.006, 0.006, 6]} /><M c="#8a929b" m={0.85} r={0.35} />
        </mesh>
      );
    })}
    {/* batang besi + cincin */}
    <mesh position={[0, (Y_ALAS + Y_PALANG) / 2, 0]}><cylinderGeometry args={[0.017, 0.019, Y_PALANG - Y_ALAS, 24]} /><M c="#3a4047" m={0.8} r={0.4} /></mesh>
    {[0.2, 0.45, 0.7, 0.95].map((y, i) => (
      <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.022, 0.022, 0.016, 24]} /><M c={i % 2 ? '#4a5159' : '#2f343a'} m={0.8} r={0.38} /></mesh>
    ))}
    {/* bercak karat */}
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[Math.cos(i * 2.1) * 0.0185, 0.3 + acak(i + (kiri ? 7 : 17)) * 0.6, Math.sin(i * 2.1) * 0.0185]}
        rotation={[0, -i * 2.1 + Math.PI / 2, 0]} scale={[1, 1.8, 1]}>
        <circleGeometry args={[0.007, 10]} /><M c="#8b4a22" r={0.95} />
      </mesh>
    ))}
    {/* sambungan T di palang */}
    <Bola p={[0, Y_PALANG, 0]} r={0.028} c="#30353b" m={0.8} r2={0.4} />
    {kiri ? (
      <group>
        {/* isolator kaca + penangkal petir tembaga */}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, Y_PALANG + 0.035 + i * 0.022, 0]}>
            <cylinderGeometry args={[0.022 - i * 0.002, 0.03 - i * 0.002, 0.016, 24]} />
            <M c={['#5fae8f', '#6fc0a0', '#559f82'][i]} r={0.1} op={0.75} />
          </mesh>
        ))}
        <mesh position={[0, Y_PALANG + 0.025, 0]}><cylinderGeometry args={[0.01, 0.01, 0.06, 12]} /><M c="#3a4047" m={0.8} r={0.4} /></mesh>
        <mesh position={[0, Y_PALANG + 0.15, 0]}><cylinderGeometry args={[0.005, 0.007, 0.17, 12]} /><M c="#c06a3a" m={0.9} r={0.3} /></mesh>
        <mesh position={[0, Y_PALANG + 0.255, 0]}><coneGeometry args={[0.009, 0.045, 14]} /><M c="#d27a45" m={0.9} r={0.25} /></mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[Math.cos(i * 2.09) * 0.012, Y_PALANG + 0.235, Math.sin(i * 2.09) * 0.012]}
            rotation={[Math.sin(i * 2.09) * 0.5, 0, -Math.cos(i * 2.09) * 0.5]}>
            <coneGeometry args={[0.003, 0.03, 8]} /><M c="#b8642f" m={0.9} r={0.3} />
          </mesh>
        ))}
        {/* klem kawat di batang penangkal */}
        <mesh position={[0, Y_PALANG + 0.11, 0]}><cylinderGeometry args={[0.01, 0.01, 0.012, 12]} /><M c="#c9a246" m={0.85} r={0.3} /></mesh>
        <mesh position={[0.012, Y_PALANG + 0.11, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.003, 0.003, 0.016, 8]} /><M c="#c9a246" m={0.85} r={0.3} /></mesh>
      </group>
    ) : (
      <group>
        <mesh position={[0, Y_PALANG + 0.03, 0]}><cylinderGeometry args={[0.012, 0.017, 0.03, 16]} /><M c="#30353b" m={0.8} r={0.4} /></mesh>
        <Bola p={[0, Y_PALANG + 0.058, 0]} r={0.022} c="#c79f45" m={0.85} rough={0.28} />
      </group>
    )}
  </group>
);

const Penggaris = ({ x }) => (
  <group position={[x + 0.028, 0, 0.0]}>
    <Kotak p={[0, 0.58, 0]} s={[0.04, 0.88, 0.006]} c="#e7dcb8" r={0.7} />
    {[0.25, 0.6, 0.95].map((y) => <Kotak key={'b' + y} p={[0.022, y, 0]} s={[0.012, 0.02, 0.012]} c="#30353b" m={0.75} r={0.45} />)}
    {Array.from({ length: 18 }).map((_, i) => {
      const y = 0.15 + i * 0.05;
      const besar = i % 4 === 1;
      return (
        <group key={i}>
          <Kotak p={[-0.02 + (besar ? 0.009 : 0.006), y, 0.0035]} s={[besar ? 0.018 : 0.012, 0.0018, 0.001]} c="#2a2a2a" r={0.6} />
          {besar ? <Teks t={String(Math.round(y * 100))} d={0.0024} tebal={0.0008} c="#7a1d1d" p={[0.008, y, 0.003]} /> : null}
        </group>
      );
    })}
    {[0.16, 1.0].map((y) => <Bola key={y} p={[0, y, 0.004]} r={0.003} c="#8a929b" m={0.85} seg={8} />)}
  </group>
);

const Papan = ({ warna, T }) => {
  const Z = -0.2;
  const x0 = -0.57, x1 = 0.57, y0 = 0.2, y1 = 1.06;
  const grid = campur('#24477e', '#5f93e6', T * 0.6);
  const label = [
    { t: 'DELTOID', p: [-0.44, 1.0], ke: [-0.37, 0.95] },
    { t: 'BISEP', p: [-0.1, 0.93], ke: [-0.3, 0.84] },
    { t: 'TRISEP', p: [-0.46, 0.7], ke: [-0.39, 0.8] },
    { t: 'PAHA', p: [0.46, 0.92], ke: [0.24, 0.86] },
    { t: 'SARAF', p: [0.46, 0.74], ke: [0.1, 0.8] },
    { t: 'BETIS', p: [0.46, 0.47], ke: [0.14, 0.46] },
    { t: 'TENDON', p: [-0.45, 0.32], ke: [-0.35, 0.42] },
  ];
  return (
    <group position={[0, 0, Z]}>
      {/* panel akrilik biru tembus pandang (dua lembar dengan sambungan kuningan) */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * x1 / 2, (y0 + y1) / 2, 0]} userData={TETAP}>
          <boxGeometry args={[x1 - 0.003, y1 - y0, 0.008]} />
          <meshStandardMaterial color={s < 0 ? '#1d3a6e' : '#21427a'} roughness={0.08} metalness={0.1} transparent opacity={0.3} depthWrite={false} />
        </mesh>
      ))}
      <Kotak p={[0, (y0 + y1) / 2, 0.005]} s={[0.012, y1 - y0, 0.004]} c="#c79f45" m={0.85} r={0.3} />
      {[0.3, 0.63, 0.96].map((y) => <Bola key={y} p={[0, y, 0.008]} r={0.004} c="#8d6c27" m={0.85} seg={8} />)}
      {[0, 1].map((i) => (
        <Kotak key={'k' + i} p={[-0.3 + i * 0.55, 0.62, 0.0055]} rot={[0, 0, 0.7]} s={[0.025 - i * 0.01, 0.6, 0.001]} c="#cfe3ff" glow op={0.12} ud={TETAP} />
      ))}
      {/* bingkai kayu */}
      <Kotak p={[0, y1 + 0.012, 0.004]} s={[x1 - x0 + 0.05, 0.024, 0.024]} c="#6a4325" r={0.75} />
      <Kotak p={[0, y0 - 0.012, 0.004]} s={[x1 - x0 + 0.05, 0.024, 0.024]} c="#5c391f" r={0.75} />
      <Kotak p={[x0 - 0.012, (y0 + y1) / 2, 0.004]} s={[0.024, y1 - y0, 0.024]} c="#7a4e2c" r={0.75} />
      <Kotak p={[x1 + 0.012, (y0 + y1) / 2, 0.004]} s={[0.024, y1 - y0, 0.024]} c="#6e4426" r={0.75} />
      {[[x0 - 0.012, y0 - 0.012], [x1 + 0.012, y0 - 0.012], [x0 - 0.012, y1 + 0.012], [x1 + 0.012, y1 + 0.012]].map(([x, y], i) => (
        <Bola key={i} p={[x, y, 0.017]} r={0.005} c="#c79f45" m={0.85} seg={10} />
      ))}
      {/* braket ke tiang */}
      {[-1, 1].map((s) => [0.36, 0.92].map((y) => (
        <Kotak key={s + '' + y} p={[s * (X_TIANG - 0.004), y, 0.1]} s={[0.012, 0.026, 0.2]} c="#30353b" m={0.75} r={0.45} />
      )))}
      {/* kisi */}
      {Array.from({ length: 11 }).map((_, i) => (
        <Kotak key={'v' + i} p={[x0 + 0.03 + i * 0.1, (y0 + y1) / 2, 0.0065]} s={[0.0018, y1 - y0 - 0.02, 0.001]} c={grid} glow ud={TETAP} op={0.55} />
      ))}
      {Array.from({ length: 9 }).map((_, i) => (
        <Kotak key={'h' + i} p={[0, y0 + 0.03 + i * 0.1, 0.0065]} s={[x1 - x0 - 0.02, 0.0018, 0.001]} c={grid} glow ud={TETAP} op={0.55} />
      ))}
      {/* judul */}
      <Kotak p={[0, 1.005, 0.007]} s={[0.36, 0.07, 0.002]} c="#0d1a33" r={0.6} />
      <Teks t="OTOT" d={0.009} tebal={0.002} c={campur('#9cc2ff', '#ffffff', T)} glow p={[-0.07, 1.005, 0.008]} />
      <Teks t="LENGAN-KAKI" d={0.0028} tebal={0.0015} c="#ffd76a" p={[0.1, 1.012, 0.008]} />
      <Teks t="SKALA 1:1.2" d={0.0022} tebal={0.0015} c="#9fb7da" p={[0.1, 0.99, 0.008]} />
      {/* label + garis penunjuk */}
      {label.map((l, i) => {
        const w = lebarTeks(l.t, 0.0042) + 0.024;
        return (
          <group key={i}>
            <Kotak p={[l.p[0], l.p[1], 0.008]} s={[w, 0.042, 0.003]} c={i % 2 ? '#f3f0e6' : '#e9e4d3'} r={0.7} />
            <Kotak p={[l.p[0] - w / 2 + 0.006, l.p[1], 0.0098]} s={[0.006, 0.03, 0.001]} c={nada(warna, -0.05)} r={0.5} />
            <Teks t={l.t} d={0.0042} tebal={0.0015} c="#14274a" p={[l.p[0] + 0.004, l.p[1], 0.0095]} />
            <Batang a={[l.p[0] + (l.ke[0] > l.p[0] ? w / 2 : -w / 2), l.p[1], 0.008]} b={[l.ke[0], l.ke[1], 0.008]} r={0.0016} c="#e6edf7" glow ud={TETAP} seg={6} />
            <Bola p={[l.ke[0], l.ke[1], 0.009]} r={0.006} c={campur('#5f93e6', '#ffffff', T)} glow ud={TETAP} seg={10} />
          </group>
        );
      })}
      {/* stiker inventaris & noda */}
      <Kotak p={[0.45, 0.24, 0.007]} s={[0.07, 0.03, 0.002]} c="#d8c690" r={0.8} />
      <Teks t="NO.07" d={0.0026} tebal={0.001} c="#3a2a10" p={[0.45, 0.24, 0.0082]} />
    </group>
  );
};

/* meteran tegangan (LEMAS - TEGANG) */
const Meteran = ({ Te, frame }) => {
  const sudut = 0.95 - 1.9 * Te + Math.sin(frame * 1.7) * 0.015 * Te;
  return (
    <group position={[-0.1, Y_ALAS, 0.14]}>
      <Kotak p={[0, 0.062, 0]} s={[0.15, 0.124, 0.06]} c="#2b3138" m={0.5} r={0.45} />
      <Kotak p={[0, 0.003, 0]} s={[0.16, 0.006, 0.07]} c="#1f2429" m={0.5} r={0.5} />
      {[-1, 1].map((s) => <Bola key={s} p={[s * 0.065, 0.115, 0.031]} r={0.004} c="#8a929b" m={0.85} seg={8} />)}
      <group position={[0, 0.072, 0.031]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 0.006, 40]} /><M c="#c79f45" m={0.85} r={0.3} /></mesh>
        <mesh position={[0, 0, 0.0035]}><circleGeometry args={[0.045, 40]} /><M c="#f4efe2" r={0.7} /></mesh>
        {Array.from({ length: 11 }).map((_, i) => {
          const a = Math.PI / 2 + 0.95 - i * 0.19;
          return (
            <Kotak key={i} p={[Math.cos(a) * 0.034, Math.sin(a) * 0.034 - 0.012, 0.0042]} rot={[0, 0, a]}
              s={[i % 5 === 0 ? 0.01 : 0.006, 0.0014, 0.001]} c={i > 7 ? '#c0392b' : '#222'} r={0.5} />
          );
        })}
        <mesh position={[0, -0.012, 0.0041]} rotation={[0, 0, Math.PI / 2 - 0.95 - 0.02]}>
          <torusGeometry args={[0.04, 0.0018, 4, 24, 0.55]} /><M c="#c0392b" r={0.5} />
        </mesh>
        <group position={[0, -0.012, 0.005]} rotation={[0, 0, sudut]}>
          <Kotak p={[0, 0.019, 0]} s={[0.0022, 0.038, 0.001]} c="#b3261e" r={0.4} />
        </group>
        <Bola p={[0, -0.012, 0.006]} r={0.004} c="#222" m={0.6} seg={10} />
        <Teks t="LEMAS" d={0.0016} tebal={0.0006} c="#2a4b8a" p={[-0.022, -0.028, 0.0042]} />
        <Teks t="TEGANG" d={0.0016} tebal={0.0006} c="#b3261e" p={[0.022, -0.028, 0.0042]} />
        <mesh position={[0, 0, 0.0075]} userData={TETAP}><circleGeometry args={[0.046, 40]} />
          <meshStandardMaterial color="#dff1ff" roughness={0.05} transparent opacity={0.18} depthWrite={false} /></mesh>
      </group>
      {/* kenop & sakelar */}
      <mesh position={[0.05, 0.022, 0.032]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.009, 0.01, 0.01, 16]} /><M c="#111" r={0.6} /></mesh>
      <Kotak p={[-0.05, 0.022, 0.032]} s={[0.012, 0.018, 0.004]} c="#444b52" r={0.5} />
      <Kotak p={[-0.05, 0.026, 0.036]} s={[0.004, 0.01, 0.006]} rot={[0.4, 0, 0]} c="#d0d4d8" m={0.8} r={0.3} />
      <Bola p={[0.0, 0.016, 0.031]} r={0.004} c={Te > 0.5 ? '#ff5a4a' : '#5a1f1a'} glow={Te > 0.5} ud={TETAP} seg={8} />
    </group>
  );
};

/* botol Leyden */
const BotolLeyden = ({ F }) => (
  <group position={[0.42, Y_ALAS, 0.1]}>
    <mesh position={[0, 0.004, 0]}><cylinderGeometry args={[0.055, 0.058, 0.008, 32]} /><M c="#4a2e18" r={0.8} /></mesh>
    <mesh position={[0, 0.075, 0]} userData={TETAP}><cylinderGeometry args={[0.045, 0.045, 0.14, 32, 1, true]} />
      <meshStandardMaterial color="#cfe9e2" roughness={0.05} transparent opacity={0.3} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 0.048, 0]}><cylinderGeometry args={[0.0465, 0.0465, 0.08, 32]} /><M c="#bfc5cc" m={0.9} r={0.25} /></mesh>
    <mesh position={[0, 0.048, 0]}><cylinderGeometry args={[0.04, 0.04, 0.078, 24]} /><M c="#a9b0b8" m={0.9} r={0.3} /></mesh>
    <mesh position={[0, 0.151, 0]}><cylinderGeometry args={[0.049, 0.049, 0.014, 32]} /><M c="#6e4426" r={0.75} /></mesh>
    <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.004, 0.004, 0.09, 10]} /><M c="#c79f45" m={0.85} r={0.3} /></mesh>
    <Bola p={[0, 0.25, 0]} r={0.014} c="#d4ad55" m={0.9} rough={0.22} />
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} position={[0, 0.135 - i * 0.012, 0]} rotation={[0, i % 2 ? Math.PI / 2 : 0, 0]}>
        <torusGeometry args={[0.005, 0.0012, 6, 12]} /><M c="#b08a36" m={0.85} r={0.35} />
      </mesh>
    ))}
    {F > 0.05 ? <Bola p={[0, 0.25, 0]} r={0.03} c="#bfe2ff" glow op={0.5 * F} ud={TETAP} seg={14} /> : null}
  </group>
);

/* terminal kawat (binding post) */
const Terminal = ({ p, c }) => (
  <group position={p}>
    <mesh position={[0, 0.008, 0]}><cylinderGeometry args={[0.014, 0.016, 0.016, 16]} /><M c="#1d1d1f" r={0.6} /></mesh>
    <mesh position={[0, 0.026, 0]}><cylinderGeometry args={[0.004, 0.004, 0.03, 10]} /><M c="#c79f45" m={0.85} r={0.3} /></mesh>
    <mesh position={[0, 0.026, 0]}><cylinderGeometry args={[0.009, 0.009, 0.01, 12]} /><M c="#d4ad55" m={0.85} r={0.3} /></mesh>
    <mesh position={[0, 0.044, 0]}><cylinderGeometry args={[0.007, 0.009, 0.012, 16]} /><M c={c} r={0.45} /></mesh>
  </group>
);

/* nampan alat: pisau bedah & kait cadangan */
const Nampan = () => (
  <group position={[0.17, Y_ALAS, 0.16]}>
    <Kotak p={[0, 0.004, 0]} s={[0.16, 0.008, 0.08]} c="#bcc3cb" m={0.85} r={0.3} />
    {[-1, 1].map((s) => <Kotak key={s} p={[0, 0.011, s * 0.039]} s={[0.16, 0.008, 0.003]} c="#a8b0b9" m={0.85} r={0.3} />)}
    {[-1, 1].map((s) => <Kotak key={'x' + s} p={[s * 0.079, 0.011, 0]} s={[0.003, 0.008, 0.08]} c="#a8b0b9" m={0.85} r={0.3} />)}
    {/* pisau bedah */}
    <group position={[-0.01, 0.011, -0.012]} rotation={[0, 0.25, 0]}>
      <Kotak p={[-0.02, 0, 0]} s={[0.07, 0.004, 0.009]} c="#d9dde2" m={0.9} r={0.25} />
      {[0, 1, 2, 3].map((i) => <Kotak key={i} p={[-0.045 + i * 0.012, 0.0022, 0]} s={[0.004, 0.001, 0.009]} c="#9aa3ad" m={0.9} />)}
      <mesh position={[0.025, 0, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.35]}>
        <cylinderGeometry args={[0.008, 0.008, 0.002, 3, 1, false, 0, Math.PI]} /><M c="#eef1f4" m={1} r={0.15} />
      </mesh>
    </group>
    {/* kait cadangan */}
    {[0, 1].map((i) => (
      <group key={i} position={[0.03 + i * 0.025, 0.012, 0.015]} rotation={[Math.PI / 2, 0, i * 0.6]}>
        <mesh><torusGeometry args={[0.01, 0.0022, 6, 16, Math.PI * 1.3]} /><M c="#c79f45" m={0.85} r={0.3} /></mesh>
        <Batang a={[0.01, 0, 0]} b={[0.01, -0.03, 0]} r={0.0022} c="#c79f45" m={0.85} />
      </group>
    ))}
    {/* tetes air */}
    <mesh position={[-0.05, 0.0085, 0.02]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.007, 12]} /><M c="#9fc7e8" r={0.05} op={0.6} /></mesh>
  </group>
);

/* gulungan kawat cadangan */
const Gulungan = () => (
  <group position={[-0.3, Y_ALAS, 0.17]}>
    <mesh position={[0, 0.006, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.028, 0.028, 0.012, 20]} /><M c="#6e4426" r={0.8} /></mesh>
    {[0, 1, 2, 3, 4].map((i) => (
      <mesh key={i} position={[0, 0.014 + i * 0.006, 0]} rotation={[Math.PI / 2, 0, i * 0.4]}>
        <torusGeometry args={[0.022 - (i % 2) * 0.002, 0.003, 6, 24]} /><M c={i % 2 ? '#b86a3c' : '#c77a48'} m={0.85} r={0.35} />
      </mesh>
    ))}
    <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.028, 0.028, 0.006, 20]} /><M c="#7a4e2c" r={0.8} /></mesh>
    <Pipa pts={[[0.022, 0.03, 0], [0.05, 0.02, 0.01], [0.07, 0.003, 0.02]]} r={0.0018} c="#c77a48" m={0.85} seg={10} rs={4} />
  </group>
);

/* sambaran kilat */
const Kilat = ({ ujung, f, b }) => {
  const pts = useMemo(() => {
    const awal = [-0.95, 2.15, 0.12];
    const n = 9;
    const arr = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const j = i === 0 || i === n ? 0 : 1;
      arr.push([
        awal[0] + (ujung[0] - awal[0]) * t + j * (acak(i * 3 + f * 11) - 0.5) * 0.14,
        awal[1] + (ujung[1] - awal[1]) * t + j * (acak(i * 5 + f * 7) - 0.5) * 0.04,
        awal[2] + (ujung[2] - awal[2]) * t + j * (acak(i * 7 + f * 3) - 0.5) * 0.05,
      ]);
    }
    return arr;
  }, [f, ujung[0], ujung[1]]);
  const cabang = [pts[3], [pts[3][0] - 0.12, pts[3][1] - 0.1, pts[3][2]], [pts[3][0] - 0.16, pts[3][1] - 0.22, pts[3][2] + 0.02]];
  const cabang2 = [pts[6], [pts[6][0] + 0.1, pts[6][1] - 0.06, pts[6][2]], [pts[6][0] + 0.12, pts[6][1] - 0.13, pts[6][2]]];
  const Zig = ({ p, r, c, op }) => (
    <>{p.slice(1).map((q, i) => <Batang key={i} a={p[i]} b={q} r={r} c={c} glow op={op} ud={TETAP} seg={6} />)}</>
  );
  return (
    <group>
      <Zig p={pts} r={0.006} c="#ffffff" />
      <Zig p={pts} r={0.02} c="#9fd0ff" op={0.35 * b} />
      <Zig p={cabang} r={0.003} c="#e6f4ff" />
      <Zig p={cabang2} r={0.0025} c="#e6f4ff" />
      <Bola p={ujung} r={0.05} c="#cfe9ff" glow op={0.45 * b} ud={TETAP} seg={16} />
    </group>
  );
};

/* percik di ujung penangkal */
const Percik = ({ p, F, frame }) => (
  <group position={p}>
    {Array.from({ length: 9 }).map((_, i) => {
      const a = i * 0.7 + frame * 0.3;
      const el = (acak(i + 3) - 0.3) * 1.6;
      const l = 0.03 + F * 0.06 * acak(i + frame);
      return (
        <Batang key={i} a={[0, 0, 0]} b={[Math.cos(a) * Math.cos(el) * l, Math.sin(el) * l + 0.01, Math.sin(a) * Math.cos(el) * l]}
          r={0.0018} c={i % 2 ? '#ffffff' : '#ffe680'} glow ud={TETAP} seg={4} />
      );
    })}
  </group>
);

/* ================= KOMPONEN UTAMA ================= */
const modeDari = (p) => String(p.mode ?? p.keadaan ?? p.status ?? '').toLowerCase();

export default function SiluetOtot(props) {
  const frame = props.frame || 0;
  const fps = props.fps || 30;
  const durasi = Math.max(1, props.durasi || 90);
  const warna = props.warna || '#4C8DF0';
  const mode = modeDari(props);

  /* --- ketegangan T --- */
  let T;
  const p = frame / durasi;
  if (props.tegang != null) T = klem(Number(props.tegang));
  else if (/tegang|kontraksi|kaku/.test(mode)) T = 1;
  else if (/lemas|rileks|santai|redup/.test(mode)) T = 0;
  else if (/kilat|tendang|setrum/.test(mode)) T = 0;
  else T = 1 - halus((p - 0.08) / 0.42);

  /* --- kilat & tendangan --- */
  let fKilat = null;
  if (props.kilat != null) fKilat = Number(props.kilat) <= 1 ? Number(props.kilat) * durasi : Number(props.kilat);
  else if (!/tegang|kontraksi|kaku|lemas|rileks|santai|redup/.test(mode)) fKilat = Math.round(durasi * 0.7);
  if (/kilat|tendang|setrum/.test(mode) && props.kilat == null) fKilat = Math.round(durasi * 0.35);
  const d = fKilat == null ? -999 : frame - fKilat;
  const durTendang = 0.6 * fps;
  const K = d >= 0 && d < durTendang ? Math.sin(Math.PI * d / durTendang) * (1 - 0.25 * d / durTendang) : 0;
  const kedut = d >= durTendang && d < durTendang * 2.2 ? Math.sin(d * 1.4) * 0.12 * (1 - (d - durTendang) / (durTendang * 1.2)) : 0;
  const durKilat = Math.max(3, 0.15 * fps);
  const bolt = d >= -2 && d <= durKilat;
  const F = d >= -2 && d < 0.3 * fps ? 1 - Math.max(0, d) / (0.3 * fps) : 0;
  const pulsa = d >= -1 && d < 0.4 * fps ? (d + 1) / (0.4 * fps) : -1;
  const denyut = pulsa >= 0 ? 1 : 0;

  const Te = klem(Math.max(T, K * 0.95, F));
  const tremor = T > 0.4 ? Math.sin(frame * 2.1) * 0.006 * T : 0;
  const ayun = Math.sin(frame / 21) * 0.035 * (1 - Te);

  /* --- warna garis --- */
  const redup = nada(warna, -0.22, -0.1);
  const terang = '#e4f2ff';
  const gl = F > 0.4 ? '#ffffff' : campur(redup, terang, Te);
  const saraf = campur('#9a7a2a', '#ffd84a', Math.max(Te * 0.6, F));

  /* --- sudut sendi --- */
  const hip = 0.04 + 0.1 * T + 0.32 * K + kedut * 0.4 + ayun + tremor;
  const knee = Math.min(0.05, -0.05 - 0.27 * (1 - T) + 0.25 * K);
  const ankle = -0.42 * (1 - T) + 0.12 * T + 0.35 * K + kedut * 0.5;
  const toe = -(0.1 + 0.3 * T) + 0.3 * K;
  const bahu = 0.03 + 0.1 * T + 0.12 * K + ayun * 0.8 + tremor;
  const siku = 0.18 + 0.82 * T + 0.25 * K + kedut * 0.3;
  const pergelangan = 0.05 + 0.15 * T + 0.1 * K;
  const kepal = Math.min(1.5, 0.22 + 1.15 * T + 0.3 * K);

  /* --- posisi gantung --- */
  const KAKI = [0.16, 1.02, -0.06];
  const LENGAN = [-0.34, 1.02, 0.08];
  const putar = (o, lx, ly, a) => [o[0] + lx * Math.cos(a) - ly * Math.sin(a), o[1] + lx * Math.sin(a) + ly * Math.cos(a), o[2]];
  const jepitKaki = putar(KAKI, -0.1 - 0.02, -0.11, hip);
  const jepitLengan = putar(LENGAN, -0.072 - 0.02, -0.16, bahu);
  const ujungPetir = [-X_TIANG, Y_PALANG + 0.28, 0];
  const kawatGl = F > 0.05;

  return (
    <group>
      <Alas />
      <Tiang x={-X_TIANG} kiri />
      <Tiang x={X_TIANG} />
      <Penggaris x={-X_TIANG - 0.056} />
      {/* palang atas */}
      <mesh position={[0, Y_PALANG, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.016, 0.016, 2 * X_TIANG, 24]} /><M c="#3a4047" m={0.8} r={0.4} /></mesh>
      {/* isolator porselen kawat petir */}
      {[-0.42, -0.16].map((x) => (
        <group key={x} position={[x, Y_PALANG + 0.016, 0]}>
          <mesh position={[0, 0.01, 0]}><cylinderGeometry args={[0.008, 0.011, 0.02, 14]} /><M c="#f1eee6" r={0.25} /></mesh>
          <mesh position={[0, 0.021, 0]}><torusGeometry args={[0.007, 0.002, 6, 14]} /><M c="#e2ddd0" r={0.3} /></mesh>
        </group>
      ))}
      {/* lengan braket + rantai untuk kaki & lengan */}
      {[KAKI, LENGAN].map((o, i) => (
        <group key={i}>
          <mesh position={[o[0], Y_PALANG, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.02, 0.006, 10, 24]} /><M c="#c79f45" m={0.85} r={0.3} /></mesh>
          <Batang a={[o[0], Y_PALANG - 0.004, 0]} b={[o[0], Y_PALANG - 0.004, o[2]]} r={0.005} c="#c79f45" m={0.85} />
          <Bola p={[o[0], Y_PALANG - 0.004, o[2]]} r={0.008} c="#b08a36" m={0.85} seg={12} />
          <Rantai x={o[0]} z={o[2]} yAtas={Y_PALANG - 0.01} yBawah={o[1]} />
        </group>
      ))}

      <Papan warna={warna} T={Te} />

      {/* anggota badan */}
      <group position={KAKI}>
        <Kaki warna={warna} gl={gl} saraf={saraf} T={Te} hip={hip} knee={knee} ankle={ankle} toe={toe} pulsa={pulsa} denyut={denyut} />
      </group>
      <group position={LENGAN}>
        <Lengan warna={warna} gl={gl} saraf={saraf} T={Te} bahu={bahu} siku={siku} pergelangan={pergelangan} kepal={kepal}
          pulsa={pulsa} denyut={denyut} />
      </group>

      {/* kawat petir: penangkal → isolator → penjepit paha */}
      <Pipa pts={[[-X_TIANG + 0.016, Y_PALANG + 0.11, 0], [-0.5, Y_PALANG + 0.045, 0.005], [-0.42, Y_PALANG + 0.038, 0],
        [-0.16, Y_PALANG + 0.038, 0], [-0.06, Y_PALANG + 0.03, -0.03], [jepitKaki[0] - 0.03, (Y_PALANG + jepitKaki[1]) / 2 - 0.01, -0.06],
        [jepitKaki[0], jepitKaki[1], -0.06]]}
        r={0.0026} c={kawatGl ? '#fff2b0' : '#b8642f'} glow={kawatGl} m={0.8} rough={0.35} seg={60} rs={5} ud={kawatGl ? TETAP : undefined} />
      {/* kawat terminal → penjepit lengan */}
      <Terminal p={[-0.5, Y_ALAS, 0.17]} c="#c0392b" />
      <Terminal p={[-0.43, Y_ALAS, 0.17]} c="#1d1d1f" />
      <Pipa pts={[[-0.5, Y_ALAS + 0.05, 0.17], [-0.52, 0.3, 0.15], [-0.48, 0.62, 0.12], [jepitLengan[0] - 0.03, jepitLengan[1] - 0.04, 0.09],
        [jepitLengan[0], jepitLengan[1], 0.08]]} r={0.0024} c={kawatGl ? '#fff2b0' : '#a33a2a'} glow={kawatGl} rough={0.6} seg={40} rs={5} ud={kawatGl ? TETAP : undefined} />
      {/* kawat botol Leyden → terminal hitam (tergeletak di alas) */}
      <Pipa pts={[[0.42, Y_ALAS + 0.25, 0.1], [0.36, Y_ALAS + 0.2, 0.15], [0.3, Y_ALAS + 0.004, 0.2], [0.0, Y_ALAS + 0.003, 0.21],
        [-0.3, Y_ALAS + 0.003, 0.215], [-0.43, Y_ALAS + 0.05, 0.17]]} r={0.0022} c="#2c2c2e" rough={0.7} seg={40} rs={5} />

      <Meteran Te={Te} frame={frame} />
      <BotolLeyden F={F} />
      <Nampan />
      <Gulungan />

      {/* kilat */}
      {bolt ? <Kilat ujung={ujungPetir} f={Math.floor(frame / 2)} b={F} /> : null}
      {F > 0.05 ? <Percik p={ujungPetir} F={F} frame={frame} /> : null}
      {F > 0.05 ? <Bola p={[jepitKaki[0], jepitKaki[1], -0.06]} r={0.035} c="#fff2b0" glow op={0.5 * F} ud={TETAP} seg={14} /> : null}
    </group>
  );
}
