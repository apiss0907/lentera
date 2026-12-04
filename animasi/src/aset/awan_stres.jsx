import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Awan stres — awan mendung kecil abu-ungu (#6E6F8A) ±60 cm yang melayang di atas kepala tokoh.
 *
 * Acuan dunia nyata: properti panggung / boneka plush "awan mendung" yang dijahit dari kain flanel/fleece
 * abu di atas busa: badan tersusun dari gumpalan bulat (bawah lebih rata & gelap, atas menggembung & terang),
 * dua muka kain dijahit di sisi (jahitan tepi kelihatan), "jendela" muka berisi coretan kusut dari tali wol
 * hitam yang dijahit tumpang-tindih (simbol komik stres), tanda urat marah merah di pojok, petir kecil
 * kuning dari kain kaku yang menggantung di bawah, tetesan gerimis dan kepulan uap kecil di atas.
 *
 * Arah: kedua muka menghadap ±X (aturan properti). Alas di y ≈ 0 (tetesan/petir), badan awan mulai ±0,1 m.
 * Untuk di atas kepala tokoh pasang y ≈ 1,8-1,9.
 * Props: warna (ganti warna dasar awan), teks (opsional, maks 10 huruf, mis. "ARGH!"), malam, frame, fps.
 * Gerak (dari frame): naik-turun pelan + miring sedikit, gumpalan "bernapas", coretan "mendidih" (digambar
 * ulang tiap 3 frame seperti animasi tangan), urat marah berdenyut, petir berkedip, gerimis jatuh,
 * kepulan uap naik dari puncak, garis getar di sisi berdenyut.
 */
export const meta = {
  nama: 'awan_stres',
  jenis: 'properti',
  keterangan: 'awan mendung kecil abu #6E6F8A ±60 cm (plush flanel berjahit) dengan coretan kusut hitam di kedua muka, urat marah merah, petir kecil, gerimis & uap; melayang naik-turun pelan; teks opsional (props.teks)',
  ukuran: 0.6,
};

/* ================= utilitas ================= */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const pilih = (arr, i) => arr[Math.floor(acak(i) * arr.length) % arr.length];
const nada = (hex, dl = 0, ds = 0) => '#' + new THREE.Color(hex).offsetHSL(0, ds, dl).getHexString();
const halus = (p) => p * p * (3 - 2 * p);

/* ================= ukuran ================= */
const S = 0.85;               // skala badan (unit lokal → meter)
const CY = 0.28;              // pusat badan awan (meter)
const CA = 0.27, CB = 0.17, CC = 0.168; // inti elips (muka awan)
const zMuka = (x, y) => CC * Math.sqrt(Math.max(0, 1 - (x / CA) ** 2 - (y / CB) ** 2));

/* ================= bahan & bentuk dasar ================= */
const M = ({ c, r = 0.9, m = 0, e, ei = 1, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null || op > 0.6} />
);
const Bola = ({ p = [0, 0, 0], r, c, sc, rot, seg = 24, rr = 0.95, e, ei, op }) => (
  <mesh position={p} scale={sc} rotation={rot}>
    <sphereGeometry args={[r, seg, Math.max(8, Math.round(seg * 0.7))]} />
    <M c={c} r={rr} e={e} ei={ei} op={op} />
  </mesh>
);
const Kotak = ({ p = [0, 0, 0], s, c, rot, rr = 0.8, e, ei }) => (
  <mesh position={p} rotation={rot}><boxGeometry args={s} /><M c={c} r={rr} e={e} ei={ei} /></mesh>
);
const Kapsul = ({ p = [0, 0, 0], r, l, c, rot, rr = 0.85 }) => (
  <mesh position={p} rotation={rot}><capsuleGeometry args={[r, l, 3, 6]} /><M c={c} r={rr} /></mesh>
);
const Busur = ({ p = [0, 0, 0], R, t, arc, c, rot, sc, e, ei, rr = 0.7 }) => (
  <mesh position={p} rotation={rot} scale={sc}>
    <torusGeometry args={[R, t, 8, 20, arc]} /><M c={c} r={rr} e={e} ei={ei} />
  </mesh>
);

/* ================= huruf 5x7 (teks opsional) ================= */
const H = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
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
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
  '#': ['01010', '01010', '11111', '01010', '11111', '01010', '01010'],
  '@': ['01110', '10001', '10111', '10101', '10111', '10000', '01111'],
  '$': ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '*': ['00000', '10101', '01110', '11111', '01110', '10101', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00000', '00100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};
const runHuruf = (ch) => {
  const pola = H[ch] || H[' '];
  const out = [];
  pola.forEach((baris, r) => {
    let mulai = -1;
    for (let c = 0; c <= 5; c++) {
      const isi = c < 5 && baris[c] === '1';
      if (isi && mulai < 0) mulai = c;
      if (!isi && mulai >= 0) { out.push({ r, c0: mulai, n: c - mulai }); mulai = -1; }
    }
  });
  return out;
};

/* teks di muka awan: huruf krem dengan bayangan gelap, menempel mengikuti lengkung muka */
const TeksMuka = ({ teks, f, y0, lebarMaks = 0.32, tinggiMaks = 0.044 }) => {
  const s = String(teks).toUpperCase().slice(0, 10);
  if (!s.trim()) return null;
  const kol = s.length * 6 - 1;
  const px = Math.min(tinggiMaks / 7, lebarMaks / kol);
  const x0 = (-kol * px) / 2;
  return (
    <group>
      {s.split('').map((ch, i) => {
        const cx = x0 + (i * 6 + 2.5) * px;
        const getar = Math.sin(f * 1.7 + i * 2.3) * px * 0.35; // huruf bergetar (gugup)
        const z = zMuka(cx, y0) + 0.006;
        return (
          <group key={i} position={[cx + getar * 0.5, y0 + getar, z]} rotation={[0, 0, Math.sin(f / 4 + i) * 0.06]}>
            {runHuruf(ch).map((u, k) => {
              const x = (u.c0 + u.n / 2 - 2.5) * px;
              const y = (3 - u.r) * px;
              return (
                <group key={k}>
                  <Kotak p={[x + px * 0.3, y - px * 0.3, -px * 0.2]} s={[u.n * px + px * 0.5, px * 1.5, px * 0.4]} c="#23232f" />
                  <Kotak p={[x, y, px * 0.15]} s={[u.n * px, px * 0.96, px * 0.6]} c={u.r < 3 ? '#f4efe2' : '#e6dfcf'} rr={0.6}
                    e="#fff6dd" ei={0.15} />
                </group>
              );
            })}
          </group>
        );
      })}
    </group>
  );
};

/* ================= data gumpalan (deterministik) ================= */
// cincin gumpalan di tepi muka (siluet awan)
const CINCIN = Array.from({ length: 12 }, (_, i) => {
  const t = (i / 12) * Math.PI * 2 + 0.26 + (acak(i + 3) - 0.5) * 0.12;
  const sy = Math.sin(t);
  const bawah = sy < -0.45;
  return {
    i, t,
    x: 0.262 * Math.cos(t), y: 0.15 * sy - (bawah ? 0.015 : 0),
    r: 0.094 + acak(i + 10) * 0.02 + Math.max(0, sy) * 0.02,
    sc: bawah ? [1.2, 0.68, 1.0] : [1, 0.96, 1.0],
    tingkat: sy, // -1 bawah (gelap) … +1 atas (terang)
  };
});
// kubah besar di puncak (bentuk awan cumulus)
const KUBAH = [
  { x: -0.125, y: 0.165, r: 0.13, sz: 0.95 },
  { x: 0.04, y: 0.205, r: 0.148, sz: 0.95 },
  { x: 0.185, y: 0.14, r: 0.11, sz: 0.95 },
  { x: -0.255, y: 0.055, r: 0.095, sz: 1.0 },
  { x: 0.27, y: 0.035, r: 0.088, sz: 1.0 },
];
// baris dasar yang rata & gelap (perut awan mendung)
const DASAR = Array.from({ length: 7 }, (_, i) => ({
  x: -0.24 + i * 0.08 + (acak(i + 30) - 0.5) * 0.01,
  y: -0.165 + (acak(i + 31) - 0.5) * 0.01,
  r: 0.07 + acak(i + 32) * 0.012,
}));
// gumpalan samping (di z ±) mengikuti tepi atas & sisi, di luar jendela muka
const SAMPING = Array.from({ length: 6 }, (_, i) => {
  const t = -0.3 + (i / 5) * (Math.PI + 0.6) + (acak(i + 300) - 0.5) * 0.1;
  const sy = Math.sin(t);
  return {
    x: 0.25 * Math.cos(t), y: 0.15 * sy + 0.03 + Math.max(0, sy) * 0.05,
    z: 0.05 + acak(i + 310) * 0.015,
    r: 0.085 + acak(i + 320) * 0.015 + Math.max(0, sy) * 0.015,
    tk: sy,
  };
});
// semua gumpalan "permukaan" untuk tempat bulu/benjolan kain
const SEMUA = [
  ...CINCIN.map((p) => ({ x: p.x, y: p.y, r: p.r, sz: 1.0, tk: p.tingkat })),
  ...KUBAH.map((p) => ({ x: p.x, y: p.y, r: p.r, sz: p.sz, tk: 1 })),
];
// benjolan kain kecil (tekstur fleece) di muka depan & belakang
const BENJOL = Array.from({ length: 14 }, (_, i) => {
  const p = SEMUA[i % SEMUA.length];
  const a = acak(i + 200) * Math.PI * 2;
  const k = 0.35 + acak(i + 210) * 0.45;
  const dx = Math.cos(a) * k, dy = Math.sin(a) * k;
  const dz = Math.sqrt(Math.max(0, 1 - k * k));
  return {
    x: p.x + dx * p.r, y: p.y + dy * p.r, z: dz * p.r * p.sz * 0.97,
    r: 0.016 + acak(i + 220) * 0.016, tk: p.tk + dy * 0.3, i,
  };
});
// jahitan tepi (sambungan muka depan & belakang) di sepanjang siluet, z = 0
const JAHIT_SISI = (() => {
  const out = [];
  CINCIN.forEach((p) => {
    for (let k = -1; k <= 1; k++) {
      const a = p.t + k * 0.42;
      const ry = p.r * p.sc[1];
      const atasBadan = Math.sin(a) > 0.2 && Math.abs(p.x) < 0.2; // tertutup kubah
      if (atasBadan) continue;
      out.push({ x: p.x + Math.cos(a) * p.r * p.sc[0] * 1.005, y: p.y + Math.sin(a) * ry * 1.005, a });
    }
  });
  KUBAH.slice(0, 3).forEach((p, j) => {
    for (let k = 0; k < 5; k++) {
      const a = 0.5 + k * 0.5 + j * 0.1;
      out.push({ x: p.x + Math.cos(a) * p.r * 1.005, y: p.y + Math.sin(a) * p.r * 1.005, a });
    }
  });
  return out;
})();
// jahitan di sekeliling "jendela" muka (tempat coretan dijahit)
const JAHIT_MUKA = Array.from({ length: 34 }, (_, i) => {
  const t = (i / 34) * Math.PI * 2;
  const x = 0.222 * Math.cos(t), y = 0.122 * Math.sin(t);
  const tx = -0.222 * Math.sin(t), ty = 0.122 * Math.cos(t);
  return { x, y, z: zMuka(x, y) + 0.003, rot: Math.atan2(ty, tx) - Math.PI / 2 };
});

/* ================= coretan kusut ================= */
const buatCoretan = (seed, n, ax, ay, oy, rebus, angkat) => {
  const pts = [];
  let ang = acak(seed) * 6;
  for (let i = 0; i < n; i++) {
    ang += 1.75 + acak(seed * 3 + i) * 1.35;
    const rad = 0.32 + acak(seed * 5 + i) * 0.6;
    const cx = 0.55 * Math.sin(i * 0.23 + seed) + 0.15 * Math.sin(i * 0.61 + seed * 2);
    const cy = 0.45 * Math.cos(i * 0.19 + seed * 2.3);
    let x = (cx * 0.55 + Math.cos(ang) * rad * 0.5) + (acak(seed + i * 7 + rebus * 31) - 0.5) * 0.09;
    let y = (cy * 0.5 + Math.sin(ang) * rad * 0.55) + (acak(seed + i * 11 + rebus * 17) - 0.5) * 0.09;
    const d = Math.hypot(x, y);
    if (d > 0.98) { x *= 0.98 / d; y *= 0.98 / d; }
    x *= ax; y = y * ay + oy;
    // tali wol menumpuk: tiap persilangan sedikit naik-turun
    const z = zMuka(x, y) + angkat + (acak(seed + i * 13) * 0.004);
    pts.push(new THREE.Vector3(x, y, z));
  }
  return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
};

const Coretan = ({ f, ada, seedDasar }) => {
  const rebus = Math.floor(f / 3); // "boil" ala animasi tangan, berganti tiap 3 frame
  const ay = ada ? 0.072 : 0.108;
  const oy = ada ? 0.035 : 0.005;
  const garis = useMemo(() => [
    { curve: buatCoretan(seedDasar + 1, 60, 0.205, ay, oy, rebus, 0.007), r: 0.0095, c: '#15151d' },
    { curve: buatCoretan(seedDasar + 7, 36, 0.175, ay * 0.88, oy, rebus + 5, 0.014), r: 0.007, c: '#26263a' },
    { curve: buatCoretan(seedDasar + 13, 20, 0.11, ay * 0.65, oy + 0.005, rebus + 9, 0.02), r: 0.0055, c: '#3a2d3e' },
  ], [rebus, ay, oy, seedDasar]);
  return (
    <group>
      {garis.map((g, i) => {
        const a = g.curve.getPoint(0), b = g.curve.getPoint(1);
        return (
          <group key={i}>
            <mesh>
              <tubeGeometry args={[g.curve, g.curve.points.length * 9, g.r, 6, false]} />
              <M c={g.c} r={0.95} />
            </mesh>
            {/* ujung tali (simpul kecil) */}
            <Bola p={[a.x, a.y, a.z]} r={g.r * 1.6} c={g.c} seg={8} />
            <Bola p={[b.x, b.y, b.z]} r={g.r * 1.6} c={g.c} seg={8} />
          </group>
        );
      })}
    </group>
  );
};

/* ================= urat marah (simbol manga) ================= */
const UratMarah = ({ f }) => {
  const denyut = 1 + Math.max(0, Math.sin(f / 4)) * 0.18;
  return (
    <group scale={denyut}>
      {[0, 1, 2, 3].map((k) => {
        const a = k * (Math.PI / 2) + Math.PI / 4;
        return (
          <Busur key={k} p={[Math.cos(a) * 0.024, Math.sin(a) * 0.024, 0]} R={0.016} t={0.0045} arc={Math.PI * 0.75}
            rot={[0, 0, a + Math.PI * 0.62]} c="#e0453c" e="#c2281f" ei={0.35} />
        );
      })}
    </group>
  );
};

/* ================= petir kecil ================= */
const BENTUK_PETIR = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.006, 0); s.lineTo(0.03, 0); s.lineTo(0.014, -0.04); s.lineTo(0.034, -0.04);
  s.lineTo(-0.008, -0.105); s.lineTo(0.004, -0.056); s.lineTo(-0.018, -0.056); s.lineTo(-0.006, 0);
  return s;
})();
const OPS_PETIR = { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.0025, bevelSegments: 2, curveSegments: 4 };
const Petir = ({ f, malam }) => {
  const kilat = acak(Math.floor(f / 3) + 501) > 0.6;
  const ei = kilat ? (malam ? 2.2 : 1.5) : 0.25;
  return (
    <group rotation={[0, 0, Math.sin(f / 6) * 0.08]}>
      {/* tali penggantung kecil (dijahit ke perut awan) */}
      <mesh position={[0.008, 0.008, 0.004]}><cylinderGeometry args={[0.0018, 0.0018, 0.018, 6]} /><M c="#3a3a48" /></mesh>
      <mesh position={[0, 0, -0.004]}>
        <extrudeGeometry args={[BENTUK_PETIR, OPS_PETIR]} />
        <M c="#ffd23f" r={0.5} e="#ffbf1a" ei={ei} />
      </mesh>
      {/* jahitan tepi petir */}
      {[[0.012, -0.004], [0.022, -0.03], [0.012, -0.058], [0.0, -0.078], [-0.008, -0.045]].map(([x, y], i) => (
        <Kotak key={i} p={[x, y, 0.0085]} s={[0.006, 0.0018, 0.001]} rot={[0, 0, 0.9]} c="#c98d12" />
      ))}
    </group>
  );
};

/* ================= muka (depan / belakang) ================= */
const Muka = ({ f, teks, warnaTali, seed }) => {
  const ada = !!(teks && String(teks).trim());
  return (
    <group>
      {/* panel jendela sedikit lebih gelap (kain tambalan tempat coretan dijahit) */}
      <mesh position={[0, 0, 0.0005]} scale={[0.222, 0.122, CC * 0.985]}>
        <sphereGeometry args={[1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <M c={warnaTali.panel} r={0.98} />
      </mesh>
      {/* jahitan putus-putus mengelilingi jendela */}
      {JAHIT_MUKA.map((j, i) => (
        <Kapsul key={'jm' + i} p={[j.x, j.y, j.z]} r={0.0018} l={0.008} c={warnaTali.benang} rot={[0, 0, j.rot]} />
      ))}
      {/* coretan kusut */}
      <Coretan f={f} ada={ada} seedDasar={seed} />
      {/* teks opsional */}
      {ada ? <TeksMuka teks={teks} f={f} y0={-0.062} /> : null}
      {/* urat marah di pojok kanan atas (menempel di kubah) */}
      <group position={[0.17, 0.19, 0.125]} rotation={[-0.3, 0.25, 0]} scale={1.7}>
        <UratMarah f={f} />
      </group>
    </group>
  );
};

/* ================= komponen utama ================= */
export default function AwanStres(props) {
  const f = props.frame || 0;
  const malam = !!props.malam;
  const teks = props.teks != null ? props.teks : (props.text != null ? props.text : '');
  const dasar = props.warna || '#6E6F8A';

  // 5 nada kain + bayangan & sorotan dari warna dasar
  const W = useMemo(() => ({
    badan: [dasar, nada(dasar, -0.03), nada(dasar, 0.035), nada(dasar, -0.015, -0.03), nada(dasar, 0.02, 0.03)],
    perut: [nada(dasar, -0.1), nada(dasar, -0.12, -0.02), nada(dasar, -0.08), nada(dasar, -0.14)],
    terang: [nada(dasar, 0.08), nada(dasar, 0.1, -0.02), nada(dasar, 0.065)],
    sorot: nada(dasar, 0.12, -0.03),
    panel: nada(dasar, 0.07, -0.05),
    benang: nada(dasar, 0.2, -0.08),
    jahit: nada(dasar, -0.1),
  }), [dasar]);
  const warnaTingkat = (tk, i) => (tk < -0.45 ? pilih(W.perut, i) : tk > 0.55 ? pilih(W.terang, i + 1) : pilih(W.badan, i + 2));

  // naik-turun pelan (hanya ke atas supaya alas tetap di y ≥ 0) + miring
  const naik = (1 - Math.cos(f / 22)) * 0.018;
  const miring = Math.sin(f / 31) * 0.035;
  const angguk = Math.sin(f / 27 + 1) * 0.03;

  return (
    <group rotation={[0, Math.PI / 2, 0]}>
      {/* ===================== BADAN AWAN ===================== */}
      <group position={[0, CY + naik, 0]} rotation={[angguk, 0, miring]} scale={S}>
        {/* inti elips (muka depan & belakang menyatu) */}
        <Bola r={1} sc={[CA, CB, CC]} c={W.badan[0]} seg={48} />
        {/* pengisi dalam supaya tak ada celah di antara gumpalan */}
        <Bola p={[0, 0.03, 0]} r={1} sc={[0.25, 0.17, 0.07]} c={W.badan[1]} seg={32} />

        {/* cincin gumpalan (siluet) */}
        {CINCIN.map((p, i) => {
          const napas = 1 + Math.sin(f / 13 + i * 0.9) * 0.03;
          return <Bola key={'c' + i} p={[p.x, p.y, 0]} r={p.r * napas} sc={p.sc} c={warnaTingkat(p.tingkat, i)} seg={32} />;
        })}

        {/* kubah cumulus di puncak */}
        {KUBAH.map((p, i) => {
          const napas = 1 + Math.sin(f / 15 + i * 1.7) * 0.025;
          return <Bola key={'k' + i} p={[p.x, p.y, 0]} r={p.r * napas} sc={[1, 0.95, p.sz]} c={pilih(i < 3 ? W.terang : W.badan, i + 40)} seg={36} />;
        })}

        {/* perut rata & gelap */}
        {DASAR.map((p, i) => (
          <Bola key={'d' + i} p={[p.x, p.y, 0]} r={p.r * (1 + Math.sin(f / 12 + i) * 0.02)} sc={[1.2, 0.6, 0.95]} c={pilih(W.perut, i + 50)} seg={28} />
        ))}
        {/* lipatan kain di perut (garis jahit bawah) */}
        {DASAR.slice(0, 6).map((p, i) => (
          <Kapsul key={'lp' + i} p={[p.x + 0.04, p.y - 0.03, 0]} r={0.004} l={0.03} rot={[Math.PI / 2, 0, 0]} c={W.jahit} />
        ))}

        {/* benjolan fleece di kedua muka */}
        {BENJOL.map((b, i) => [-1, 1].map((s) => (
          <Bola key={'b' + i + s} p={[b.x, b.y, s * b.z * 0.97]} r={b.r} sc={[1, 0.9, 0.4]} c={warnaTingkat(b.tk, i + 70)} seg={14} />
        )))}

        {/* gumpalan samping depan/belakang: siluet profil tetap bergelombang seperti cumulus */}
        {SAMPING.map((p, i) => [-1, 1].map((s) => {
          const napas = 1 + Math.sin(f / 14 + i * 1.1 + s) * 0.03;
          return (
            <Bola key={'sp' + i + s} p={[p.x, p.y, s * p.z]} r={p.r * napas} sc={[1, 0.95, 0.9]}
              c={warnaTingkat(p.tk, i + 90 + (s > 0 ? 0 : 7))} seg={28} />
          );
        }))}

        {/* jahitan sambungan sisi (muka depan + belakang) */}
        {JAHIT_SISI.map((j, i) => (
          <Kapsul key={'js' + i} p={[j.x, j.y, 0]} r={0.0022} l={0.01} rot={[Math.PI / 2, 0, 0]} c={W.jahit} />
        ))}

        {/* ===== muka depan (+Z → +X dunia) & belakang ===== */}
        <Muka f={f} teks={teks} warnaTali={W} seed={3} />
        <group rotation={[0, Math.PI, 0]}>
          <Muka f={f + 11} teks={teks} warnaTali={W} seed={21} />
        </group>

        {/* garis getar di kiri & kanan (stres!) */}
        {[-1, 1].map((s) => (
          <group key={'g' + s} position={[s * 0.36, 0.06, 0]} rotation={[0, 0, s > 0 ? 0 : Math.PI]}>
            {[0, 1, 2].map((k) => {
              const fase = (f / 6 + k * 0.33 + (s > 0 ? 0 : 0.5)) % 1;
              const sk = 0.85 + Math.sin(fase * Math.PI) * 0.25;
              return (
                <Busur key={k} p={[k * 0.022, 0, 0]} R={0.04 + k * 0.022} t={0.0042} arc={Math.PI * 0.55}
                  rot={[0, 0, -Math.PI * 0.275]} sc={[sk, sk, 1]} c="#2b2b3a" />
              );
            })}
          </group>
        ))}

        {/* petir kecil menggantung di perut kanan */}
        <group position={[0.1, -0.2, 0]}>
          <Petir f={f} malam={malam} />
        </group>
        {/* petir kecil kedua di kiri, lebih kecil & miring */}
        <group position={[-0.14, -0.195, 0]} scale={0.7} rotation={[0, 0.6, 0.25]}>
          <Petir f={f + 7} malam={malam} />
        </group>

        {/* kepulan uap stres dari puncak */}
        {[0, 1, 2, 3].map((k) => {
          const per = 42;
          const t = ((f + k * (per / 4)) % per) / per;
          const x = (acak(k + 600) - 0.5) * 0.24 + Math.sin(t * 6 + k) * 0.02;
          const y = 0.31 + t * 0.2;
          const r = 0.018 + halus(Math.min(1, t * 2.5)) * 0.03 * (1 - t * 0.5);
          const op = Math.max(0, 0.85 - t * 0.9);
          return (
            <group key={'u' + k} position={[x, y, (acak(k + 610) - 0.5) * 0.06]}>
              <Bola r={r} c={W.terang[0]} op={op} seg={16} />
              <Bola p={[r * 0.8, -r * 0.2, 0]} r={r * 0.7} c={W.terang[1]} op={op} seg={12} />
              <Bola p={[-r * 0.7, -r * 0.25, 0]} r={r * 0.6} c={W.badan[2]} op={op} seg={12} />
            </group>
          );
        })}
      </group>

      {/* ===================== GERIMIS (jatuh dari perut ke y=0) ===================== */}
      {Array.from({ length: 7 }, (_, k) => {
        const per = 26 + Math.floor(acak(k + 700) * 10);
        const t = ((f + acak(k + 710) * per) % per) / per;
        const x = (acak(k + 720) - 0.5) * 0.36;
        const z = (acak(k + 730) - 0.5) * 0.16;
        const y = (0.1 + naik) * (1 - t * t);
        const s = t > 0.88 ? (1 - t) / 0.12 : Math.min(1, t * 6);
        if (s <= 0.01) return null;
        return (
          <group key={'h' + k} position={[z, y, x]} scale={s}>
            <Bola r={0.0075} c="#8fb6dd" rr={0.15} op={0.85} seg={12} e="#5d86b5" ei={0.15} />
            <mesh position={[0, 0.009, 0]}>
              <coneGeometry args={[0.0068, 0.014, 12]} />
              <M c="#8fb6dd" r={0.15} op={0.85} e="#5d86b5" ei={0.15} />
            </mesh>
            <Bola p={[0.002, 0.002, 0.005]} r={0.0022} c="#ffffff" e="#ffffff" ei={0.6} seg={6} />
          </group>
        );
      })}
    </group>
  );
}
