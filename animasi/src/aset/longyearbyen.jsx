import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Longyearbyen, Svalbard, pada malam kutub.
 *
 * Acuan nyata:
 *  - rumah "spisshus": kayu bercat, dua lantai, atap pelana curam, berdiri di atas tiang pancang (permafrost),
 *    papan tegak + lis putih di sudut dan jendela, tangga kayu ke pintu
 *  - pipa utilitas berinsulasi di atas tanah, snowmobile, kereta luncur, drum bahan bakar, tongkat batas salju
 *  - rambu segitiga merah beruang kutub, papan nama kota
 *  - rangka kayu kereta gantung batu bara (taubanebukk) di lereng, rumah muat tambang
 *  - gunung puncak datar berlapis batuan, tanpa satu pohon pun; rusa Svalbard berkaki pendek
 *
 * Gerak (dari frame): salju turun, aurora bergelombang, asap cerobong, lampu berkedip halus,
 * gondola & kabel berayun, bendera berkibar, rusa mengangguk, lampu rambu berkedip.
 */
export const meta = {
  nama: 'longyearbyen',
  jenis: 'latar',
  keterangan: 'kota kecil di lembah Svalbard saat malam kutub: rumah kayu panggung warna-warni, jalan bersalju, lampu jalan kuning, gunung salju, rangka kereta gantung tambang, aurora, salju turun',
  ukuran: 40,
  langit: '#1B2A44',
  nuansaTokoh: '#b9c6ee',
};

/* ================= util ================= */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const pilih = (arr, i) => arr[Math.floor(acak(i) * arr.length) % arr.length];
const deret = (n) => Array.from({ length: n }, (_, i) => i);
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const halus = (a, b, v) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const TANPA_GARIS = { garisTipis: 0 };
const KHUSUS = { garisTipis: 0, tetapMaterial: true };

/* ================= warna ================= */
const SALJU = ['#cbd8ec', '#d9e4f4', '#bccbe4', '#e6eefa', '#c3d2ea'];
const KAYU = ['#6a4c34', '#55392a', '#7b5a3e', '#463024', '#8a7563'];
const KAYU_TUA = ['#4a382c', '#5b4636', '#3b2c23', '#6a5545', '#51423a'];
const BESI = ['#3b4048', '#4d535c', '#2c3036', '#656c76'];
const PUTIH = ['#e8e6de', '#dcdad2', '#f1efe8'];
const BATU = ['#3a4052', '#4a5064', '#2f3546', '#575c6e'];
const KARAT = ['#7a4630', '#8d5636', '#63382a'];

const CAT = {
  merah: ['#a4432f', '#993c2a', '#ad4b35', '#8c3627', '#b2533a'],
  kuning: ['#cfae5c', '#c4a251', '#d8b968', '#b99a50', '#d3b56a'],
  biru: ['#3d658f', '#355a82', '#47719b', '#2f5076', '#4d769d'],
  hijau: ['#4d7a58', '#446f50', '#578562', '#3c6347', '#5e8a66'],
};

/* ================= material & primitif ================= */
const M = ({ c, r = 0.85, m = 0, e, ei = 1, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null} />
);
const B = ({ p, s, c, rot, r, m, e, ei, op, ud }) => (
  <mesh position={p} rotation={rot} userData={ud || (op != null ? KHUSUS : undefined)}>
    <boxGeometry args={s} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} />
  </mesh>
);
const S = ({ p, rt, rb, h, c, rot, seg = 12, r, m, e, ei, op, ud, scale }) => (
  <mesh position={p} rotation={rot} scale={scale} userData={ud || (op != null ? KHUSUS : undefined)}>
    <cylinderGeometry args={[rt, rb ?? rt, h, seg]} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} />
  </mesh>
);
const Bola = ({ p, rad, c, scale, rot, seg = 14, r, m, e, ei, op, ud }) => (
  <mesh position={p} scale={scale} rotation={rot} userData={ud || (op != null ? KHUSUS : undefined)}>
    <sphereGeometry args={[rad, seg, Math.max(6, Math.round(seg * 0.7))]} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} />
  </mesh>
);
/* batang antara dua titik */
const Batang = ({ a, b, t = 0.05, c, kotak = false, r, m }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return (
    <mesh position={va.add(vb).multiplyScalar(0.5)} quaternion={q}>
      {kotak ? <boxGeometry args={[t * 2, L, t * 2]} /> : <cylinderGeometry args={[t, t, L, 7]} />}
      <M c={c} r={r} m={m} />
    </mesh>
  );
};
/* gundukan salju lonjong */
const Gundukan = ({ p, s, i = 0, rot = 0 }) => (
  <mesh position={p} scale={s} rotation={[0, rot, 0]} userData={TANPA_GARIS}>
    <sphereGeometry args={[1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c={SALJU[i % SALJU.length]} r={0.95} />
  </mesh>
);

/* ---------- huruf balok dari kotak kecil (tinggi 5, lebar 3; N lebar 4) ---------- */
const HURUF = {
  A: '010101111101101', B: '110101110101110', D: '110101101101110', E: '111100110100111', G: '011100101101011',
  L: '100100100100111', N: '10011101101110011001', O: '010101101101010', R: '110101110101101', S: '011100010001110',
  V: '101101101101010', Y: '101101010010010', H: '101101111101101', J: '001001001101010',
  7: '111001010010010', 8: '111101111101111', 1: '010110010010111', 2: '110001010100111', 4: '101101111001001',
};
const Tulisan = ({ teks, p, px = 0.03, c = '#f4f4ee' }) => {
  let kolom = 0;
  const glif = teks.split('').map((h) => {
    const bit = HURUF[h] || '';
    const w = bit.length / 5, x = kolom;
    kolom += w + 1;
    return { bit, w, x };
  });
  const lebar = (kolom - 1) * px;
  return (
    <group position={p}>
      {glif.map(({ bit, w, x }, i) => bit.split('').map((v, k) => (v === '1' ? (
        <mesh key={i + '-' + k} position={[-lebar / 2 + (x + (k % w) + 0.5) * px, (2 - Math.floor(k / w)) * px, 0]} userData={TANPA_GARIS}>
          <boxGeometry args={[px * 0.98, px * 0.98, 0.012]} /><M c={c} r={0.6} />
        </mesh>
      ) : null)))}
    </group>
  );
};

/* =====================================================================
 *  MEDAN: dasar lembah datar (y = 0), lereng kiri/kanan, punggung belakang
 * ===================================================================== */
const derau = (x, z) => {
  const xi = Math.floor(x), zi = Math.floor(z);
  const fx = x - xi, fz = z - zi;
  const h = (a, b) => acak(a * 57.31 + b * 113.7);
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return (h(xi, zi) * (1 - u) + h(xi + 1, zi) * u) * (1 - v) + (h(xi, zi + 1) * (1 - u) + h(xi + 1, zi + 1) * u) * v;
};
const tepiLembah = (z) => 10.2 - Math.max(0, -z - 8) * 0.2;
export const tinggiMedan = (x, z) => {
  // lereng samping berpuncak datar dengan alur erosi vertikal
  const d = Math.abs(x) - tepiLembah(z);
  let sisi = 0;
  if (d > 0) {
    const puncak = 6.4 + derau(z * 0.16 + (x > 0 ? 7 : 23), 3.1) * 2.2;
    const naik = halus(0, 8.5, d);
    const alur = Math.pow(Math.abs(Math.sin(z * 0.85 + derau(x * 0.3, z * 0.3) * 3.5)), 0.6);
    sisi = naik * puncak - (1 - alur) * 0.95 * Math.sin(naik * Math.PI) + (derau(x * 0.9, z * 0.9) - 0.5) * 0.7 * naik;
  }
  // punggung gunung di ujung lembah
  let blk = 0;
  const e = -z - 21;
  if (e > 0) {
    const profil = 3.5 + halus(1.5, 9, Math.abs(x + 1.5)) * 1.5 + derau(x * 0.22 + 4, 9) * 1.5 + derau(x * 0.7, 2) * 0.35;
    const naik = halus(0, 7, e);
    const alur = Math.pow(Math.abs(Math.sin(x * 0.95 + derau(x * 0.3, z * 0.3) * 3)), 0.6);
    blk = naik * profil - (1 - alur) * 0.8 * Math.sin(naik * Math.PI) + (derau(x * 1.1, z * 1.1) - 0.5) * 0.45 * naik;
  }
  return Math.max(0, sisi, blk);
};

const Medan = () => {
  const geo = useMemo(() => {
    const x0 = -32, x1 = 32, z0 = -34, z1 = 10, nx = 190, nz = 140;
    const pos = [], warna = [];
    const titik = (i, j) => {
      let x = x0 + (i / nx) * (x1 - x0), z = z0 + (j / nz) * (z1 - z0);
      let y = tinggiMedan(x, z);
      if (y > 0.05) { x += (acak(i * 31 + j) - 0.5) * 0.18; z += (acak(i * 7 + j * 13) - 0.5) * 0.18; y = tinggiMedan(x, z); }
      return new THREE.Vector3(x, y, z);
    };
    const salju = ['#c7d5ea', '#cfdcef', '#bfcee6', '#d6e2f3'].map((c) => new THREE.Color(c));
    const lereng = ['#b4c4e0', '#a3b4d4', '#c2d0e8', '#93a5c8'].map((c) => new THREE.Color(c));
    const batu = ['#4b5069', '#3c415a', '#5d6078', '#6b6474'].map((c) => new THREE.Color(c));
    const tri = (a, b, c, k) => {
      const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      const y = (a.y + b.y + c.y) / 3, x = (a.x + b.x + c.x) / 3, z = (a.z + b.z + c.z) / 3;
      let w;
      if (y < 0.04) w = salju[0];
      else {
        const lapis = Math.sin(y * 4.6 + derau(x * 0.12, z * 0.12) * 1.4);   // lapisan sedimen mendatar
        const curam = 1 - Math.abs(n.y);
        const terbuka = y > 1.3 && ((lapis > 0.66 && curam > 0.07 && derau(x * 0.9, z * 0.9) > 0.22) || (curam > 0.5 && derau(x * 2, y * 2) > 0.55));
        w = terbuka ? batu[Math.floor(acak(k) * 4) % 4] : lereng[Math.floor(derau(x * 1.3, y * 1.8 + z) * 3.99)];
      }
      [a, b, c].forEach((v) => {
        let wv = w;
        if (y < 0.04) {   // dasar lembah: gradasi halus per titik
          const t = derau(v.x * 0.55, v.z * 0.8) * 0.7 + derau(v.x * 2.3, v.z * 3.1) * 0.3;
          wv = salju[2].clone().lerp(salju[3], halus(0.2, 0.8, t));
        }
        pos.push(v.x, v.y, v.z); warna.push(wv.r, wv.g, wv.b);
      });
    };
    let k = 0;
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const a = titik(i, j), b = titik(i + 1, j), c = titik(i, j + 1), d = titik(i + 1, j + 1);
        tri(a, c, b, k++); tri(b, c, d, k++);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} userData={TANPA_GARIS}>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
};

/* batu menyembul & gumpalan salju di lereng */
const BatuLereng = () => (
  <group>
    {deret(170).map((i) => {
      const sisi = i % 2 ? 1 : -1;
      const z = -26 + acak(i) * 29;
      const x = sisi * (tepiLembah(z) + 0.2 + acak(i + 1) * 5.5);
      const y = tinggiMedan(x, z);
      const s = 0.07 + acak(i + 2) * acak(i + 2) * 0.3;
      return (
        <mesh key={i} position={[x, y + s * 0.15, z]} rotation={[acak(i + 3) * 3, acak(i + 4) * 3, acak(i + 5)]} scale={[s * 1.5, s * 0.75, s]}>
          <dodecahedronGeometry args={[1, 0]} /><M c={i % 3 === 0 ? SALJU[i % 5] : BATU[i % 4]} r={0.95} />
        </mesh>
      );
    })}
  </group>
);

/* =====================================================================
 *  RUMAH PANGGUNG DUA LANTAI
 * ===================================================================== */
const Jendela = ({ p, w = 0.62, h = 0.8, nyala, i, rinci }) => (
  <group position={p}>
    <B p={[0, 0, 0]} s={[w + 0.14, h + 0.14, 0.06]} c={PUTIH[i % 3]} />
    <B p={[0, 0, 0.035]} s={[w, h, 0.02]} c={nyala ? pilih(['#ffd98a', '#ffcc73', '#ffe4a8'], i) : '#1d2940'}
      e={nyala ? pilih(['#c98a2c', '#b87a24', '#d49a3a'], i + 1) : '#05080f'} r={0.2} m={0.1} />
    {rinci && nyala ? (
      <group>
        {[-1, 1].map((s) => <B key={s} p={[s * w * 0.36, 0.02, 0.048]} s={[w * 0.22, h * 0.95, 0.006]} c={pilih(['#b9503c', '#d8cfae', '#6d8a76'], i + 2)} e="#3a1e0c" rot={[0, 0, s * 0.06]} />)}
        <B p={[0, h * 0.4, 0.052]} s={[w, h * 0.14, 0.006]} c="#a8664a" e="#33180a" />
        {acak(i + 9) > 0.55 ? <Bola p={[w * 0.12, -h * 0.3, 0.05]} rad={0.065} c="#4a2f22" scale={[1, 1.1, 0.15]} /> : null}
      </group>
    ) : null}
    {/* kusen silang */}
    <B p={[0, 0, 0.058]} s={[0.035, h, 0.012]} c={PUTIH[0]} />
    <B p={[0, h * 0.14, 0.058]} s={[w, 0.035, 0.012]} c={PUTIH[0]} />
    {/* ambang atas & bawah + salju menumpuk */}
    <B p={[0, h / 2 + 0.1, 0.05]} s={[w + 0.24, 0.06, 0.12]} c={PUTIH[1]} />
    <B p={[0, -h / 2 - 0.08, 0.06]} s={[w + 0.2, 0.055, 0.14]} c={PUTIH[2]} />
    <mesh position={[0, -h / 2 - 0.04, 0.08]} rotation={[0, 0, Math.PI / 2]} userData={TANPA_GARIS}>
      <capsuleGeometry args={[0.035, w * 0.85, 4, 8]} /><M c={SALJU[3]} />
    </mesh>
  </group>
);

/* dinding papan tegak: lebar L, tinggi T, menghadap +Z */
const Papan = ({ L, T, warna, seed, rinci }) => {
  const n = Math.round(L / (rinci ? 0.17 : 0.34));
  const w = L / n;
  return (
    <group>
      {deret(n).map((k) => (
        <group key={k} position={[-L / 2 + (k + 0.5) * w, 0, 0]}>
          <B p={[0, 0, (acak(seed + k) - 0.5) * 0.012]} s={[w - 0.012, T, 0.05]} c={pilih(warna, seed + k * 3)} />
          {rinci && k % 2 === 0 ? <B p={[w / 2, 0, 0.032]} s={[0.035, T, 0.025]} c={warna[(k / 2) % warna.length]} /> : null}
          {rinci && acak(seed + k * 7) > 0.72 ? (
            <B p={[0, -T / 2 + 0.2 + acak(seed + k) * 0.4, 0.034]} s={[w * 0.35, 0.12 + acak(k + seed) * 0.3, 0.006]} c={KAYU[4]} />
          ) : null}
        </group>
      ))}
    </group>
  );
};

const Asap = ({ p, frame, seed }) => (
  <group position={p}>
    {deret(9).map((k) => {
      const t = ((frame / 95 + k / 9 + acak(seed)) % 1);
      return (
        <mesh key={k} position={[t * t * 1.1 + Math.sin(t * 7 + k) * 0.07, t * 1.5, Math.cos(t * 5 + k) * 0.08]} userData={KHUSUS}>
          <sphereGeometry args={[0.06 + t * 0.2, 10, 8]} />
          <meshLambertMaterial color="#c3cce0" emissive="#4a5470" transparent opacity={0.24 * (1 - t) * Math.min(1, t * 6)} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/* badan rumah statis: W lebar, D dalam; kaki 0.6, dinding 3.9, atap 1.35 */
const BadanRumah = React.memo(({ W, D, cat, seed, nomor, rinci }) => {
  const warna = CAT[cat];
  const y0 = 0.62, T = 3.8, yA = y0 + T, atap = 1.4;
  const miring = Math.atan2(atap, W / 2);
  const sisiAtap = Math.hypot(atap, W / 2) + 0.26;
  const bentukPelana = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(0, atap); s.closePath();
    return s;
  }, [W]);
  const nTiang = 4;
  const pintuX = (seed % 2 ? 1 : -1) * W * 0.24;
  const warnaPintu = cat === 'merah' ? '#2f4f6a' : '#7d2f26';
  return (
    <group>
      {/* ---- tiang pancang + palang silang ---- */}
      {deret(nTiang).map((k) => [D / 2 - 0.18, -D / 2 + 0.18].map((z, j) => {
        const x = -W / 2 + 0.18 + k * ((W - 0.36) / (nTiang - 1));
        return (
          <group key={k + '-' + j} position={[x, 0, z]}>
            <S p={[0, y0 / 2, 0]} rt={0.075} rb={0.09} h={y0} c={KAYU_TUA[(k + j + seed) % 5]} seg={10} />
            <B p={[0, y0 - 0.05, 0]} s={[0.22, 0.07, 0.22]} c={KAYU[1]} />
            {rinci ? <Gundukan p={[0, 0, 0]} s={[0.2, 0.09, 0.2]} i={k} /> : null}
          </group>
        );
      }))}
      {deret(nTiang - 1).map((k) => {
        const a = -W / 2 + 0.18 + k * ((W - 0.36) / (nTiang - 1)), b = a + (W - 0.36) / (nTiang - 1);
        return <Batang key={k} a={[a, k % 2 ? y0 - 0.1 : 0.08, D / 2 - 0.16]} b={[b, k % 2 ? 0.08 : y0 - 0.1, D / 2 - 0.16]} t={0.028} c={KAYU[(k + seed) % 4]} kotak />;
      })}
      <B p={[0, y0 + 0.04, 0]} s={[W + 0.1, 0.14, D + 0.1]} c={KAYU_TUA[seed % 5]} />

      {/* ---- inti dinding + papan ---- */}
      <B p={[0, y0 + T / 2, 0]} s={[W - 0.06, T, D - 0.06]} c={warna[3]} />
      <group position={[0, y0 + T / 2 + 0.05, D / 2 - 0.02]}><Papan L={W} T={T - 0.1} warna={warna} seed={seed * 11} rinci={rinci} /></group>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (W / 2 - 0.02), y0 + T / 2 + 0.05, 0]} rotation={[0, s * Math.PI / 2, 0]}>
          <Papan L={D} T={T - 0.1} warna={warna} seed={seed * 17 + s} rinci={rinci} />
          {[0.85, -0.95].map((y, j) => [-D * 0.22, D * 0.24].map((x, k) => (
            <Jendela key={j + '-' + k} p={[x, y, 0.05]} w={0.48} h={0.66} i={seed + j * 5 + k + s} nyala={acak(seed * 3 + j * 7 + k + s) > 0.45} rinci={false} />
          )))}
        </group>
      ))}
      {/* lis sudut, lis lantai, lis atas */}
      {[-1, 1].map((sx) => [-1, 1].map((sz) => (
        <B key={sx + '' + sz} p={[sx * W / 2, y0 + T / 2, sz * D / 2]} s={[0.13, T, 0.13]} c={PUTIH[1]} />
      )))}
      {[y0 + 0.13, y0 + 2.02, yA - 0.03].map((y, k) => (
        <B key={k} p={[0, y, D / 2 + 0.03]} s={[W + 0.08, k === 1 ? 0.1 : 0.12, 0.07]} c={PUTIH[k]} />
      ))}

      {/* ---- jendela depan ---- */}
      {[-W * 0.3, 0, W * 0.3].map((x, k) => (
        <Jendela key={'a' + k} p={[x, y0 + 2.92, D / 2 + 0.04]} w={W * 0.17} h={0.82} i={seed * 2 + k} nyala={acak(seed * 5 + k) > 0.28} rinci={rinci} />
      ))}
      <Jendela p={[-pintuX, y0 + 1.1, D / 2 + 0.04]} w={W * 0.27} h={0.88} i={seed * 4 + 1} nyala rinci={rinci} />

      {/* ---- pintu, kanopi, tangga ---- */}
      <group position={[pintuX, y0 + 0.08, D / 2 + 0.05]}>
        <B p={[0, 0.76, 0]} s={[0.82, 1.58, 0.05]} c={PUTIH[0]} />
        <B p={[0, 0.73, 0.03]} s={[0.66, 1.46, 0.04]} c={warnaPintu} />
        {[0.34, 0.8].map((y) => <B key={y} p={[0, y, 0.056]} s={[0.46, 0.34, 0.014]} c={warnaPintu} />)}
        <B p={[0, 1.2, 0.056]} s={[0.36, 0.3, 0.014]} c="#ffd27d" e="#b5761f" />
        <B p={[0, 1.2, 0.066]} s={[0.025, 0.3, 0.008]} c={PUTIH[0]} />
        <Bola p={[0.23, 0.68, 0.09]} rad={0.035} c="#c9a24a" m={0.8} r={0.3} />
        {[0.2, 1.2].map((y) => <B key={y} p={[-0.3, y, 0.058]} s={[0.05, 0.12, 0.012]} c={BESI[0]} m={0.7} r={0.4} />)}
        {/* kanopi */}
        <B p={[0, 1.74, 0.2]} s={[1.05, 0.07, 0.46]} c={BESI[2]} rot={[0.28, 0, 0]} />
        <B p={[0, 1.8, 0.2]} s={[1.0, 0.08, 0.42]} c={SALJU[1]} rot={[0.28, 0, 0]} />
        {[-0.44, 0.44].map((x) => <Batang key={x} a={[x, 1.38, 0.02]} b={[x, 1.68, 0.36]} t={0.02} c={KAYU[1]} />)}
        {/* lampu pintu */}
        <B p={[-0.52, 1.28, 0.05]} s={[0.1, 0.03, 0.1]} c={BESI[0]} />
        <B p={[-0.52, 1.18, 0.07]} s={[0.08, 0.14, 0.08]} c="#fff0b8" e="#ffb640" />
        <B p={[-0.52, 1.09, 0.07]} s={[0.1, 0.025, 0.1]} c={BESI[0]} />
        {/* nomor rumah */}
        <B p={[0.58, 1.3, 0.04]} s={[0.24, 0.17, 0.02]} c="#23324f" />
        <Tulisan teks={nomor} p={[0.58, 1.3, 0.058]} px={0.022} />
      </group>
      <group position={[pintuX, 0, D / 2 + 0.1]}>
        <B p={[0, y0, 0.24]} s={[1.05, 0.08, 0.48]} c={KAYU[0]} />
        {deret(4).map((k) => (
          <group key={k} position={[0, y0 - 0.13 - k * 0.135, 0.56 + k * 0.17]}>
            <B p={[0, 0, 0]} s={[0.9, 0.05, 0.2]} c={KAYU[(k + seed) % 4]} />
            <B p={[(acak(seed + k) - 0.5) * 0.2, 0.035, -0.02]} s={[0.5, 0.025, 0.12]} c={SALJU[k]} />
          </group>
        ))}
        {[-0.5, 0.5].map((x) => (
          <group key={x}>
            <Batang a={[x, y0, 0.46]} b={[x, y0 + 0.75, 0.46]} t={0.028} c={PUTIH[1]} />
            <Batang a={[x, 0.05, 1.18]} b={[x, 0.75, 1.18]} t={0.028} c={PUTIH[1]} />
            <Batang a={[x, y0 + 0.75, 0.46]} b={[x, 0.75, 1.18]} t={0.03} c={PUTIH[0]} />
            <Batang a={[x, y0 + 0.75, 0.02]} b={[x, y0 + 0.75, 0.46]} t={0.03} c={PUTIH[0]} />
          </group>
        ))}
      </group>

      {/* ---- pelana depan & belakang ---- */}
      {[D / 2 - 0.08, -D / 2].map((z, k) => (
        <mesh key={k} position={[0, yA, z]}>
          <extrudeGeometry args={[bentukPelana, { depth: 0.08, bevelEnabled: false }]} /><M c={warna[1]} />
        </mesh>
      ))}
      {deret(rinci ? 13 : 7).map((k) => {
        const n = rinci ? 13 : 7, x = -W / 2 + (k + 0.5) * (W / n);
        const h = atap * (1 - Math.abs(x) / (W / 2)) - 0.04;
        return h > 0.08 ? <B key={k} p={[x, yA + h / 2, D / 2 + 0.01]} s={[0.04, h, 0.03]} c={warna[k % 5]} /> : null;
      })}
      <group position={[0, yA + 0.42, D / 2 + 0.035]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.25, 0.25, 0.05, 24]} /><M c={PUTIH[0]} /></mesh>
        <mesh position={[0, 0, 0.012]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.19, 0.19, 0.05, 24]} /><M c="#ffd98a" e="#b87c26" /></mesh>
        <B p={[0, 0, 0.042]} s={[0.025, 0.4, 0.012]} c={PUTIH[0]} />
        <B p={[0, 0, 0.042]} s={[0.4, 0.025, 0.012]} c={PUTIH[0]} />
      </group>

      {/* ---- atap miring + salju + lisplang + es gantung ---- */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (W / 4 + 0.06), yA + atap / 2 + 0.02, 0]} rotation={[0, 0, -s * miring]}>
          <B p={[0, 0, 0]} s={[sisiAtap, 0.09, D + 0.34]} c={BESI[2]} r={0.6} m={0.3} />
          <B p={[-s * 0.04, 0.105, 0]} s={[sisiAtap - 0.16, 0.13, D + 0.26]} c={SALJU[s > 0 ? 1 : 0]} r={0.95} />
          {rinci ? deret(12).map((k) => (
            <Bola key={k} p={[(acak(seed + k * 3 + s) - 0.5) * (sisiAtap - 0.4), 0.15, (acak(seed + k * 5) - 0.5) * (D - 0.1)]} rad={0.16}
              scale={[1.5, 0.35, 1]} c={SALJU[k % 5]} seg={10} ud={TANPA_GARIS} />
          )) : null}
          {/* bibir salju di tepi bawah */}
          <mesh position={[s * (sisiAtap / 2 - 0.1), 0.09, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TANPA_GARIS}>
            <capsuleGeometry args={[0.085, D + 0.12, 4, 10]} /><M c={SALJU[3]} />
          </mesh>
          {/* lisplang putih (vindski) */}
          <B p={[0, -0.01, D / 2 + 0.19]} s={[sisiAtap, 0.14, 0.05]} c={PUTIH[0]} />
          <B p={[0, -0.01, -D / 2 - 0.19]} s={[sisiAtap, 0.14, 0.05]} c={PUTIH[1]} />
        </group>
      ))}
      <mesh position={[0, yA + atap + 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TANPA_GARIS}>
        <capsuleGeometry args={[0.11, D + 0.1, 4, 10]} /><M c={SALJU[1]} />
      </mesh>
      {rinci ? [-1, 1].map((s) => deret(11).map((k) => {
        const h = 0.07 + acak(seed * 13 + k + s) * 0.22;
        return (
          <mesh key={s + '-' + k} position={[s * (W / 2 + 0.2), yA - 0.14 - h / 2, -D / 2 + k * (D / 10)]} rotation={[Math.PI, 0, 0]} userData={TANPA_GARIS}>
            <coneGeometry args={[0.022, h, 6]} /><M c="#cfe6ff" r={0.15} m={0.2} e="#16263c" />
          </mesh>
        );
      })) : null}

      {/* ---- cerobong, ventilasi, antena ---- */}
      <group position={[-pintuX * 1.1, yA + atap * 0.72, -D * 0.1]}>
        <B p={[0, 0.1, 0]} s={[0.32, 0.75, 0.32]} c={KARAT[2]} />
        {[0, 0.16, 0.32].map((y) => <B key={y} p={[0, y + 0.05, 0]} s={[0.335, 0.02, 0.335]} c={KARAT[1]} />)}
        <B p={[0, 0.5, 0]} s={[0.42, 0.07, 0.42]} c={BESI[2]} />
        <B p={[0, 0.565, 0]} s={[0.36, 0.07, 0.36]} c={SALJU[3]} />
      </group>
      <S p={[pintuX * 0.8, yA + atap * 0.7, D * 0.2]} rt={0.05} h={0.5} c={BESI[1]} m={0.7} r={0.4} />
      <S p={[pintuX * 0.8, yA + atap * 0.7 + 0.27, D * 0.2]} rt={0.09} rb={0.09} h={0.05} c={BESI[0]} m={0.7} r={0.4} />
      {/* talang tegak */}
      <S p={[-W / 2 - 0.02, y0 + T / 2, D / 2 + 0.09]} rt={0.035} h={T} c={BESI[3]} m={0.6} r={0.45} />
      {[1.0, 2.4, 3.8].map((y) => <B key={y} p={[-W / 2 - 0.02, y, D / 2 + 0.08]} s={[0.11, 0.045, 0.09]} c={BESI[0]} />)}
      {/* kotak listrik & rak ski */}
      <B p={[pintuX > 0 ? 0.07 : -0.07, y0 + 0.9, D / 2 + 0.07]} s={[0.18, 0.26, 0.08]} c="#8a929e" m={0.5} r={0.5} />
      {rinci ? [0, 0.1, 0.24, 0.34].map((dx, k) => (
        <group key={k} position={[-pintuX * 0.2 + dx - 0.1 + (pintuX > 0 ? -0.1 : 0.1), 0, D / 2 + 0.5]} rotation={[-0.24, 0, (k % 2 ? 1 : -1) * 0.03]}>
          <B p={[0, 0.68, 0]} s={[0.055, 1.36, 0.025]} c={['#c0392b', '#c0392b', '#2d6f8f', '#2d6f8f'][k]} r={0.4} />
          <B p={[0, 1.39, 0.025]} s={[0.055, 0.1, 0.022]} c={BESI[2]} rot={[0.6, 0, 0]} />
        </group>
      )) : null}
      {/* salju menumpuk di kaki rumah */}
      {deret(6).map((k) => (
        <Gundukan key={k} p={[-W / 2 + k * (W / 5), 0, -D / 2 + (k % 2) * 0.2 + (k === 0 || k === 5 ? D * 0.8 : 0)]}
          s={[0.45 + acak(seed + k) * 0.25, 0.16 + acak(seed + k + 1) * 0.16, 0.4]} i={k} />
      ))}
    </group>
  );
});

const Rumah = ({ p, rot = 0, s = 1, W = 3, D = 2.6, cat, seed, nomor, frame, rinci = true }) => (
  <group position={p} rotation={[0, rot, 0]} scale={s}>
    <BadanRumah W={W} D={D} cat={cat} seed={seed} nomor={nomor} rinci={rinci} />
    <Asap p={[-(seed % 2 ? 1 : -1) * W * 0.264, 6.1, -D * 0.1]} frame={frame} seed={seed} />
  </group>
);

/* =====================================================================
 *  JALAN BERSALJU
 * ===================================================================== */
const Jalan = React.memo(() => (
  <group>
    {/* jalan melintang & jalan ke ujung lembah (salju padat) */}
    <B p={[0, 0.006, -4.5]} s={[34, 0.012, 2.3]} c="#97a6c2" ud={TANPA_GARIS} />
    <B p={[0, 0.005, -13.8]} s={[1.9, 0.01, 16.4]} c="#97a6c2" ud={TANPA_GARIS} />
    {/* jejak ban */}
    {[-4.95, -4.72, -4.22, -3.98].map((z, j) => deret(46).map((k) => (
      <B key={j + '-' + k} p={[-15.8 + k * 0.7 + acak(k + j) * 0.1, 0.016, z + Math.sin(k * 0.4 + j) * 0.04]} s={[0.55 + acak(k * 3 + j) * 0.2, 0.006, 0.1]}
        c={k % 3 ? '#7d8cab' : '#8896b3'} ud={TANPA_GARIS} />
    )))}
    {[-0.52, -0.3, 0.3, 0.52].map((x, j) => deret(26).map((k) => (
      <B key={'v' + j + '-' + k} p={[x + Math.sin(k * 0.5 + j) * 0.03, 0.015, -5.9 - k * 0.6]} s={[0.1, 0.006, 0.48]} c={k % 3 ? '#7d8cab' : '#8896b3'} ud={TANPA_GARIS} />
    )))}
    {/* kerikil pasir anti-licin */}
    {deret(260).map((k) => (
      <B key={'g' + k} p={[-13 + acak(k) * 26, 0.017, -5.55 + acak(k + 500) * 2.1]} s={[0.03 + acak(k + 3) * 0.03, 0.008, 0.03]}
        rot={[0, acak(k + 7) * 3, 0]} c={k % 2 ? '#5d6275' : '#6e6a72'} ud={TANPA_GARIS} />
    ))}
    {/* tepian salju hasil bajak */}
    {deret(54).map((k) => {
      const x = -14 + k * 0.53;
      if (Math.abs(x) < 1.35) return null;
      return <Gundukan key={'s' + k} p={[x, 0, -5.8 - acak(k) * 0.18]} s={[0.42 + acak(k + 1) * 0.2, 0.12 + acak(k + 2) * 0.17, 0.3]} i={k} rot={acak(k) * 0.5} />;
    })}
    {deret(40).map((k) => {
      const x = (k % 2 ? 1 : -1) * (3.3 + Math.floor(k / 2) * 0.55);
      return <Gundukan key={'d' + k} p={[x, 0, -3.15 + acak(k + 40) * 0.2]} s={[0.4 + acak(k + 1) * 0.2, 0.08 + acak(k + 2) * 0.14, 0.26]} i={k + 2} />;
    })}
    {deret(30).map((k) => {
      const sisi = k % 2 ? 1 : -1;
      return <Gundukan key={'t' + k} p={[sisi * (1.15 + acak(k) * 0.12), 0, -6.4 - Math.floor(k / 2) * 1.05]} s={[0.26, 0.1 + acak(k + 4) * 0.13, 0.55]} i={k} />;
    })}
    {/* jejak kaki di salju */}
    {deret(18).map((k) => (
      <Bola key={'k' + k} p={[-6.2 + k * 0.28 + (k > 9 ? 0.05 : 0), 0.003, 1.9 - k * 0.27 + (k % 2) * 0.17]} rad={0.07} scale={[0.8, 0.08, 1.25]}
        rot={[0, -0.75, 0]} c="#9fb0d0" seg={8} ud={TANPA_GARIS} />
    ))}
    {deret(16).map((k) => (
      <Bola key={'q' + k} p={[5.9 - k * 0.2 - (k % 2) * 0.14, 0.003, 2.2 - k * 0.33]} rad={0.065} scale={[0.8, 0.08, 1.25]}
        rot={[0, 0.5, 0]} c="#9fb0d0" seg={8} ud={TANPA_GARIS} />
    ))}
    {/* riak salju tertiup angin */}
    {deret(190).map((k) => {
      const x = (acak(k + 210) - 0.5) * 20, z = -2.7 + acak(k + 320) * 10;
      return (
        <mesh key={'w' + k} position={[x, 0.001, z]} rotation={[0, -0.25 + (acak(k + 4) - 0.5) * 0.3, 0]}
          scale={[0.1 + acak(k + 5) * 0.2, 0.01 + acak(k + 6) * 0.008, 0.035 + acak(k + 7) * 0.05]} userData={TANPA_GARIS}>
          <sphereGeometry args={[1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c={k % 3 ? '#d3dff1' : '#c5d3ea'} r={0.95} />
        </mesh>
      );
    })}
    {/* gumpalan salju & kerikil tersebar (tepi saja) */}
    {deret(150).map((k) => {
      const x = (acak(k + 80) - 0.5) * 24, z = -2.9 + acak(k + 90) * 6.4;
      if (Math.abs(x) < 3.2) return null;
      return (
        <mesh key={'c' + k} position={[x, 0.02, z]} rotation={[acak(k), acak(k + 1) * 3, 0]} scale={[1, 0.55, 1]} userData={TANPA_GARIS}>
          <dodecahedronGeometry args={[0.025 + acak(k + 2) * 0.06, 0]} /><M c={k % 5 === 0 ? BATU[k % 4] : SALJU[k % 5]} />
        </mesh>
      );
    })}
    {/* tongkat batas salju bergaris jingga */}
    {[-9, -6.4, -3.6, -1.5, 1.5, 3.6, 6.4, 9].map((x, k) => (
      <group key={'m' + k} position={[x, 0, -3.2]} rotation={[0, 0, (acak(k) - 0.5) * 0.08]}>
        <S p={[0, 0.5, 0]} rt={0.022} h={1.0} c="#e8742a" />
        {[0.72, 0.9].map((y) => <S key={y} p={[0, y, 0]} rt={0.027} h={0.08} c="#f2f2ea" e="#555044" />)}
      </group>
    ))}
  </group>
));

/* =====================================================================
 *  LAMPU JALAN
 * ===================================================================== */
const LampuJalan = ({ p, hadap = 1, frame, i, sorot }) => {
  const k = 1 + Math.sin(frame * 0.23 + i * 2.1) * 0.04 + Math.sin(frame * 0.71 + i) * 0.025;
  return (
    <group position={p}>
      <S p={[0, 0.12, 0]} rt={0.1} rb={0.13} h={0.24} c={BESI[2]} m={0.6} r={0.5} />
      <S p={[0, 1.7, 0]} rt={0.045} rb={0.065} h={3.2} c={BESI[0]} m={0.7} r={0.4} />
      {[0.35, 1.5, 3.1].map((y) => <S key={y} p={[0, y, 0]} rt={0.075} h={0.05} c={BESI[3]} m={0.7} r={0.35} />)}
      <B p={[0, 0.7, 0.065]} s={[0.07, 0.2, 0.015]} c={BESI[3]} />
      {[0.63, 0.77].map((y) => <Bola key={y} p={[0, y, 0.076]} rad={0.01} c="#b8bec8" m={0.9} r={0.3} seg={6} />)}
      <Batang a={[0, 3.2, 0]} b={[hadap * 0.32, 3.55, 0]} t={0.022} c={BESI[0]} />
      <Batang a={[0, 3.28, 0]} b={[0, 3.62, 0]} t={0.035} c={BESI[0]} />
      <Bola p={[0, 3.65, 0]} rad={0.05} c={BESI[3]} m={0.7} r={0.4} />
      <Batang a={[0, 3.56, 0]} b={[hadap * 0.52, 3.56, 0]} t={0.03} c={BESI[0]} />
      <group position={[hadap * 0.55, 3.45, 0]}>
        <S p={[0, 0.09, 0]} rt={0.07} rb={0.19} h={0.14} c={BESI[2]} seg={20} m={0.6} r={0.45} />
        <Bola p={[0, 0.17, 0]} rad={0.13} scale={[1, 0.4, 1]} c={SALJU[3]} seg={12} />
        <Bola p={[0, -0.015, 0]} rad={0.115} scale={[1, 0.75, 1]} c="#fff0b0" e="#ffb52e" ei={1.3 * k} />
        <Bola p={[0, -0.02, 0]} rad={0.2 * k} c="#000000" e="#ffbe45" ei={1} op={0.17} />
        <Bola p={[0, -0.02, 0]} rad={0.34 * k} c="#000000" e="#ffae30" ei={1} op={0.05} />
        {/* kerucut cahaya */}
        <mesh position={[0, -1.7, 0]} userData={KHUSUS}>
          <coneGeometry args={[0.95, 3.35, 28, 1, true]} /><M c="#000000" e="#ffb640" ei={1} op={0.045 * k} />
        </mesh>
        {sorot ? <pointLight position={[0, -0.35, 0.2]} intensity={5 * k} distance={6.5} decay={1.5} color="#ffbd5c" /> : null}
      </group>
      {/* genangan cahaya di salju */}
      {[[1.15, 0.13], [0.75, 0.13], [0.4, 0.15]].map(([r, o], j) => (
        <mesh key={j} position={[hadap * 0.55, 0.022 + j * 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={KHUSUS}>
          <circleGeometry args={[r, 32]} /><M c="#000000" e="#ffb445" ei={0.75} op={o} />
        </mesh>
      ))}
      <Gundukan p={[0, 0, 0]} s={[0.3, 0.14, 0.3]} i={i} />
    </group>
  );
};

/* =====================================================================
 *  KERETA GANTUNG TAMBANG (rangka kayu tua)
 * ===================================================================== */
const Bukk = React.memo(({ x, z, h = 3.6, rot = 0, seed = 0, tebal = 1 }) => {
  const y = tinggiMedan(x, z) - 0.25;
  const alas = h * 0.34, atas = h * 0.12;
  const kaki = (sx, sz, t) => [sx * (alas + (atas - alas) * t), h * t, sz * (alas * 0.8 + (atas - alas * 0.8) * t)];
  const sudut = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  return (
    <group position={[x, y, z]} rotation={[0, rot, 0]}>
      {sudut.map(([sx, sz], k) => (
        <group key={k}>
          <Batang a={kaki(sx, sz, -0.08)} b={kaki(sx, sz, 1)} t={0.085 * tebal} c={KAYU_LAPUK[(k + seed) % 5]} kotak />
          {/* serat retak & pelat sambungan */}
          <Batang a={kaki(sx * 1.08, sz * 1.08, 0.36)} b={kaki(sx * 1.08, sz * 1.08, 0.47)} t={0.012} c={KAYU_TUA[2]} kotak />
          <B p={kaki(sx, sz, 0.66)} s={[0.21, 0.11, 0.21]} c={KARAT[k % 3]} m={0.5} r={0.7} />
          <B p={kaki(sx, sz, 0.03)} s={[0.28, 0.2, 0.28]} c={BATU[k]} />
          <Gundukan p={kaki(sx, sz, 0.05)} s={[0.28, 0.12, 0.28]} i={k} />
        </group>
      ))}
      {[0.28, 0.54, 0.78, 1].map((t, j) => sudut.map(([sx, sz], k) => {
        const [nx, nz] = sudut[(k + 1) % 4];
        const bawah = j === 0 ? 0.03 : [0.28, 0.54, 0.78][j - 1];
        return (
          <group key={j + '-' + k}>
            <Batang a={kaki(sx, sz, t)} b={kaki(nx, nz, t)} t={0.05 * tebal} c={KAYU_LAPUK[(j + k) % 5]} kotak />
            {/* salju menempel di atas palang */}
            <Batang a={[kaki(sx, sz, t)[0] * 0.94, h * t + 0.075, kaki(sx, sz, t)[2] * 0.94]}
              b={[kaki(nx, nz, t)[0] * 0.94, h * t + 0.075, kaki(nx, nz, t)[2] * 0.94]} t={0.03} c={SALJU[(j + k) % 5]} />
            <Batang a={kaki(sx, sz, bawah)} b={kaki(nx, nz, t)} t={0.033 * tebal} c={KAYU_LAPUK[(j + k + 2) % 5]} kotak />
            {/* satu palang silang sudah lepas */}
            {acak(seed * 9 + j * 4 + k) > 0.2 ? <Batang a={kaki(nx, nz, bawah)} b={kaki(sx, sz, t)} t={0.033 * tebal} c={KAYU_LAPUK[(j + k + 3) % 5]} kotak /> : null}
            <Bola p={kaki(sx, sz, t)} rad={0.065} c={KARAT[k % 3]} m={0.6} r={0.6} seg={6} />
          </group>
        );
      }))}
      {/* palang atas melebar + roda kabel */}
      {[-1, 1].map((sz) => (
        <group key={sz}>
          <B p={[0, h + 0.1, sz * atas]} s={[h * 0.55, 0.13, 0.13]} c={KAYU_LAPUK[1]} />
          <B p={[0, h + 0.19, sz * atas]} s={[h * 0.52, 0.06, 0.14]} c={SALJU[1]} />
        </group>
      ))}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * h * 0.25, h + 0.02, 0]}>
          <B p={[0, 0.07, 0]} s={[0.11, 0.1, atas * 2 + 0.3]} c={KAYU_TUA[3]} />
          <mesh position={[0, -0.09, 0]}><torusGeometry args={[0.12, 0.03, 8, 20]} /><M c={KARAT[0]} m={0.7} r={0.55} /></mesh>
          <S p={[0, -0.09, 0]} rt={0.03} h={0.12} rot={[Math.PI / 2, 0, 0]} c={BESI[2]} m={0.7} />
        </group>
      ))}
    </group>
  );
});

const Kabel = React.memo(({ a, b, kendur = 0.35, t = 0.016 }) => {
  const kurva = useMemo(() => {
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - kendur * 2, (a[2] + b[2]) / 2];
    return new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(...m), new THREE.Vector3(...b));
  }, [a, b, kendur]);
  return (
    <mesh userData={TANPA_GARIS}><tubeGeometry args={[kurva, 32, t, 5, false]} /><M c="#252a36" m={0.6} r={0.5} /></mesh>
  );
});

const Gondola = ({ p, frame, i }) => (
  <group position={p} rotation={[Math.sin(frame / 26 + i) * 0.05, 0, Math.sin(frame / 21 + i * 2) * 0.11]}>
    <S p={[0, 0, 0]} rt={0.07} h={0.06} rot={[Math.PI / 2, 0, 0]} c={BESI[1]} m={0.7} />
    <Batang a={[0, 0, 0]} b={[0, -0.28, 0]} t={0.018} c={BESI[0]} />
    <Batang a={[0, -0.28, 0]} b={[-0.26, -0.55, 0]} t={0.018} c={BESI[0]} />
    <Batang a={[0, -0.28, 0]} b={[0.26, -0.55, 0]} t={0.018} c={BESI[0]} />
    <S p={[0, -0.7, 0]} rt={0.27} rb={0.19} h={0.34} c={KARAT[i % 3]} seg={10} m={0.55} r={0.65} />
    {[-0.55, -0.84].map((y, k) => <mesh key={k} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[k ? 0.195 : 0.27, 0.018, 6, 20]} /><M c={BESI[2]} m={0.7} /></mesh>)}
    <Bola p={[0, -0.53, 0]} rad={0.23} scale={[1, 0.42, 1]} c={SALJU[2]} seg={12} />
    {[-0.07, 0.09].map((x, k) => <mesh key={k} position={[x, -0.45, 0.03]} rotation={[k, k * 2, 0]}><dodecahedronGeometry args={[0.07, 0]} /><M c="#17181d" r={0.5} /></mesh>)}
  </group>
);

/* rumah muat tambang tua di lereng */
const RumahTambang = React.memo(({ x, z, rot }) => {
  const y = tinggiMedan(x, z);
  return (
    <group position={[x, y, z]} rotation={[0, rot, 0]}>
      {[-0.9, -0.3, 0.3, 0.9].map((dx, k) => [-0.55, 0.55].map((dz, j) => (
        <Batang key={k + '' + j} a={[dx, -1.4, dz]} b={[dx, 0.35, dz]} t={0.06} c={KAYU_TUA[(k + j) % 5]} kotak />
      )))}
      {[-0.9, -0.3, 0.3].map((dx, k) => <Batang key={k} a={[dx, -0.9, 0.57]} b={[dx + 0.6, 0.3, 0.57]} t={0.03} c={KAYU_TUA[k]} kotak />)}
      <B p={[0, 0.9, 0]} s={[2.2, 1.1, 1.3]} c={KAYU_TUA[2]} />
      {deret(18).map((k) => (
        <B key={k} p={[-1.04 + k * 0.122, 0.9, 0.67]} s={[0.11, 1.1 - acak(k) * 0.1, 0.03]} c={pilih(KAYU_TUA, k * 3)} />
      ))}
      {[-0.55, 0.2].map((dx, k) => (
        <group key={k} position={[dx, 1.0, 0.7]}>
          <B p={[0, 0, 0]} s={[0.36, 0.4, 0.03]} c={KAYU[4]} />
          <B p={[0, 0, 0.02]} s={[0.28, 0.32, 0.015]} c={k ? '#101624' : '#ffca6e'} e={k ? '#000000' : '#a86a18'} />
          <B p={[0, 0, 0.035]} s={[0.025, 0.32, 0.01]} c={KAYU[4]} />
          <B p={[0, 0, 0.035]} s={[0.28, 0.025, 0.01]} c={KAYU[4]} />
        </group>
      ))}
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 1.67, s * 0.37]} rotation={[s * 0.55, 0, 0]}>
          <B p={[0, 0, 0]} s={[2.4, 0.07, 0.88]} c={BESI[2]} />
          <B p={[0, 0.08, 0]} s={[2.3, 0.09, 0.8]} c={SALJU[s > 0 ? 0 : 1]} />
        </group>
      ))}
      <B p={[0.8, 0.75, 0.72]} s={[0.34, 0.7, 0.03]} c={KAYU_TUA[3]} />
      <B p={[0.8, 0.75, 0.74]} s={[0.4, 0.05, 0.02]} c={KAYU[4]} rot={[0, 0, 0.8]} />
    </group>
  );
});

const TITIK_KIRI = [[-1.35, -24.2, 2.9], [-5.6, -21.4, 3.9], [-9.4, -14.6, 5.4], [-11.6, -8.6, 5.0]];
const TITIK_KANAN = [[2.1, -25.8, 2.4], [7.6, -19.6, 4.0], [10.8, -11.8, 5.2]];
/* kayu tua memutih kena cuaca (khusus rangka kereta gantung) */
const KAYU_LAPUK = ['#7d6552', '#6b5444', '#8c7563', '#5f4a3c', '#96806c'];
const puncakBukk = ([x, z, h]) => [x, tinggiMedan(x, z) - 0.25 + h - 0.1, z];
const KABEL_KIRI = TITIK_KIRI.map(puncakBukk);
const KABEL_KANAN = TITIK_KANAN.map(puncakBukk);

const KeretaGantung = ({ frame }) => {
  const diKabel = (a, b, t, kendur) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - kendur * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  return (
    <group>
      {TITIK_KIRI.map(([x, z, h], k) => <Bukk key={'l' + k} x={x} z={z} h={h} rot={k < 2 ? 0.25 : 0.65} seed={k + 1} tebal={1.1} />)}
      {TITIK_KANAN.map(([x, z, h], k) => <Bukk key={'r' + k} x={x} z={z} h={h} rot={k < 1 ? -0.25 : -0.7} seed={k + 7} tebal={1.1} />)}
      {KABEL_KIRI.slice(0, -1).map((a, k) => <Kabel key={'kl' + k} a={a} b={KABEL_KIRI[k + 1]} kendur={0.3} />)}
      {KABEL_KANAN.slice(0, -1).map((a, k) => <Kabel key={'kr' + k} a={a} b={KABEL_KANAN[k + 1]} kendur={0.35} />)}
      <Gondola p={diKabel(KABEL_KIRI[0], KABEL_KIRI[1], 0.5, 0.3)} frame={frame} i={0} />
      <Gondola p={diKabel(KABEL_KIRI[1], KABEL_KIRI[2], 0.4, 0.3)} frame={frame} i={1} />
      <Gondola p={diKabel(KABEL_KIRI[2], KABEL_KIRI[3], 0.55, 0.3)} frame={frame} i={3} />
      <Gondola p={diKabel(KABEL_KANAN[0], KABEL_KANAN[1], 0.2, 0.35)} frame={frame} i={2} />
      <RumahTambang x={-12.2} z={-14.2} rot={0.7} />
      <RumahTambang x={10.4} z={-17} rot={-0.65} />
    </group>
  );
};

/* =====================================================================
 *  PIPA UTILITAS berinsulasi di atas tanah
 * ===================================================================== */
const Pipa = React.memo(({ dari, ke, z }) => {
  const L = Math.abs(ke - dari), tengah = (dari + ke) / 2, n = Math.floor(L / 1.15);
  return (
    <group position={[0, 0, z]}>
      <S p={[tengah, 0.52, 0]} rt={0.16} h={L} rot={[0, 0, Math.PI / 2]} c="#8d96a8" seg={20} m={0.65} r={0.45} />
      <S p={[tengah, 0.34, 0.16]} rt={0.06} h={L} rot={[0, 0, Math.PI / 2]} c={KARAT[1]} m={0.5} r={0.6} />
      <S p={[tengah, 0.69, 0]} rt={0.055} h={L - 0.1} rot={[0, 0, Math.PI / 2]} c={SALJU[1]} ud={TANPA_GARIS} />
      {deret(n + 1).map((k) => {
        const x = Math.min(dari, ke) + k * (L / n);
        return (
          <group key={k} position={[x, 0, 0]}>
            <mesh position={[0, 0.52, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.165, 0.022, 8, 24]} /><M c={BESI[k % 4]} m={0.7} r={0.45} /></mesh>
            {[-0.17, 0.2].map((dz) => <B key={dz} p={[0.12, 0.18, dz]} s={[0.09, 0.36, 0.09]} c={KAYU_TUA[(k + 1) % 5]} />)}
            <B p={[0.12, 0.34, 0.01]} s={[0.11, 0.07, 0.52]} c={KAYU_TUA[k % 5]} />
            <Gundukan p={[0.12, 0, 0]} s={[0.24, 0.1, 0.4]} i={k} />
            {k % 3 === 1 ? <B p={[0.5, 0.52, 0.163]} s={[0.22, 0.1, 0.01]} c="#d9b13a" /> : null}
          </group>
        );
      })}
      {[dari, ke].map((x, k) => (
        <group key={k}>
          <Bola p={[x, 0.52, 0]} rad={0.17} c="#7d879a" m={0.65} r={0.45} />
          <S p={[x, 0.26, 0]} rt={0.16} h={0.52} c="#8d96a8" seg={20} m={0.65} r={0.45} />
        </group>
      ))}
    </group>
  );
});

/* =====================================================================
 *  BENDA PENDUKUNG
 * ===================================================================== */
const Snowmobile = ({ p, rot = 0, c = '#c23b2e', frame, hidup }) => (
  <group position={p} rotation={[0, rot, 0]}>
    {/* rantai belakang */}
    <B p={[-0.38, 0.17, 0]} s={[0.95, 0.26, 0.42]} c="#1b1d23" />
    {[-0.86, 0.1].map((x) => <S key={x} p={[x, 0.17, 0]} rt={0.14} h={0.43} rot={[Math.PI / 2, 0, 0]} c="#22242b" seg={18} />)}
    {deret(12).map((k) => <B key={k} p={[-0.88 + k * 0.09, 0.035, 0]} s={[0.035, 0.045, 0.46]} c="#101116" />)}
    {[-0.7, -0.4, -0.1].map((x) => [-0.22, 0.22].map((z) => <S key={x + '' + z} p={[x, 0.16, z]} rt={0.085} h={0.03} rot={[Math.PI / 2, 0, 0]} c={BESI[3]} m={0.6} />))}
    {/* ski depan */}
    {[-0.34, 0.34].map((z) => (
      <group key={z}>
        <B p={[0.68, 0.05, z]} s={[0.72, 0.04, 0.13]} c={BESI[2]} r={0.3} m={0.6} />
        <B p={[1.1, 0.11, z]} s={[0.2, 0.035, 0.13]} c={BESI[2]} rot={[0, 0, 0.65]} />
        <Batang a={[0.65, 0.07, z]} b={[0.58, 0.4, z * 0.55]} t={0.025} c={BESI[1]} m={0.7} />
      </group>
    ))}
    {/* badan */}
    <B p={[-0.12, 0.38, 0]} s={[1.2, 0.18, 0.46]} c={c} r={0.35} m={0.2} />
    <mesh position={[0.45, 0.48, 0]} rotation={[0, 0, -1.4]} scale={[1, 1, 1.25]}>
      <capsuleGeometry args={[0.2, 0.38, 8, 18]} /><M c={c} r={0.3} m={0.25} />
    </mesh>
    <B p={[0.3, 0.5, 0.262]} s={[0.46, 0.05, 0.012]} c="#f0eee6" />
    {deret(4).map((k) => <B key={k} p={[0.38 + k * 0.07, 0.4, 0.258]} s={[0.025, 0.11, 0.012]} c="#15161a" rot={[0, 0, -0.4]} />)}
    {/* jok */}
    <mesh position={[-0.33, 0.57, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.13, 0.54, 6, 14]} /><M c="#1f2128" r={0.8} /></mesh>
    {/* rak belakang + jeriken */}
    {[-0.17, 0.17].map((z) => <Batang key={z} a={[-1.02, 0.53, z]} b={[-0.7, 0.53, z]} t={0.018} c={BESI[3]} />)}
    <Batang a={[-1.02, 0.53, -0.17]} b={[-1.02, 0.53, 0.17]} t={0.018} c={BESI[3]} />
    <B p={[-0.87, 0.69, 0]} s={[0.24, 0.3, 0.3]} c="#4f6b3c" />
    <B p={[-0.87, 0.86, 0.06]} s={[0.1, 0.05, 0.08]} c={BESI[2]} />
    <B p={[-0.87, 0.69, 0.155]} s={[0.17, 0.035, 0.01]} c="#3b522c" rot={[0, 0, 0.8]} />
    <B p={[-0.87, 0.69, 0.155]} s={[0.17, 0.035, 0.01]} c="#3b522c" rot={[0, 0, -0.8]} />
    {/* stang, kaca depan, lampu */}
    <Batang a={[0.2, 0.55, 0]} b={[0.1, 0.85, 0]} t={0.03} c={BESI[0]} m={0.6} />
    <Batang a={[0.1, 0.85, -0.3]} b={[0.1, 0.85, 0.3]} t={0.022} c={BESI[0]} m={0.6} />
    {[-0.29, 0.29].map((z) => <S key={z} p={[0.1, 0.85, z]} rt={0.035} h={0.11} rot={[Math.PI / 2, 0, 0]} c="#121318" />)}
    <B p={[0.34, 0.77, 0]} s={[0.025, 0.28, 0.38]} rot={[0, 0, 0.55]} c="#9cc4e8" r={0.1} m={0.3} op={0.45} />
    <Bola p={[0.82, 0.52, 0]} rad={0.07} scale={[0.6, 1, 1.4]} c="#fff6cc" e={hidup ? '#ffd060' : '#6a5422'} />
    <Bola p={[-1.0, 0.4, 0]} rad={0.04} c="#ff3b30" e="#a0120a" ei={0.7 + 0.4 * Math.sin(frame / 9)} />
    <Bola p={[-0.45, 0.31, 0]} rad={0.24} scale={[1.6, 0.18, 0.8]} c={SALJU[1]} />
  </group>
);

const Drum = ({ p, c = '#a63a2c', rot = 0 }) => (
  <group position={p} rotation={[0, rot, 0]}>
    <S p={[0, 0.44, 0]} rt={0.29} h={0.88} c={c} seg={24} m={0.45} r={0.55} />
    {[0.03, 0.3, 0.6, 0.86].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.293, 0.018, 8, 28]} /><M c={c} m={0.6} r={0.45} /></mesh>)}
    <S p={[0.12, 0.89, 0.05]} rt={0.045} h={0.03} c={BESI[3]} m={0.8} />
    <B p={[0, 0.45, 0.292]} s={[0.22, 0.15, 0.012]} c="#e5c13f" />
    <B p={[0, 0.45, 0.3]} s={[0.035, 0.1, 0.006]} c="#16171b" />
    {[0, 1, 2].map((k) => <B key={k} p={[-0.13 + k * 0.12, 0.18 + acak(k + rot * 9) * 0.1, 0.285 - Math.abs(k - 1) * 0.03]} s={[0.06, 0.09, 0.012]} c={KARAT[k]} />)}
    <Bola p={[0, 0.89, 0]} rad={0.25} scale={[1, 0.28, 1]} c={SALJU[3]} />
  </group>
);

const Peti = ({ p, rot = 0, s = 1, i = 0 }) => (
  <group position={p} rotation={[0, rot, 0]} scale={s}>
    <B p={[0, 0.3, 0]} s={[0.76, 0.56, 0.56]} c={KAYU_TUA[i % 5]} />
    {deret(4).map((k) => <B key={k} p={[0, 0.09 + k * 0.14, 0.285]} s={[0.76, 0.128, 0.02]} c={KAYU[(k + i) % 5]} />)}
    {[-0.34, 0.34].map((x) => <B key={x} p={[x, 0.3, 0.302]} s={[0.075, 0.58, 0.02]} c={KAYU[3]} />)}
    {[-0.34, 0.34].map((x) => [0.07, 0.53].map((y) => <Bola key={x + '' + y} p={[x, y, 0.316]} rad={0.014} c="#a8adb8" m={0.9} r={0.3} seg={6} />))}
    <Tulisan teks={i % 2 ? '78' : 'LY'} p={[0, 0.3, 0.308]} px={0.028} c="#1f1a17" />
    <B p={[0, 0.61, 0]} s={[0.8, 0.05, 0.6]} c={KAYU[1]} />
    <B p={[-0.04, 0.665, 0]} s={[0.68, 0.07, 0.5]} c={SALJU[1]} />
  </group>
);

const KeretaLuncur = ({ p, rot }) => (
  <group position={p} rotation={[0, rot, 0]}>
    {[-0.28, 0.28].map((z) => (
      <group key={z}>
        <B p={[0, 0.05, z]} s={[1.6, 0.045, 0.07]} c={KAYU[2]} />
        <mesh position={[0.8, 0.2, z]} rotation={[0, 0, -Math.PI / 2]}><torusGeometry args={[0.15, 0.028, 8, 18, Math.PI * 0.8]} /><M c={KAYU[2]} /></mesh>
        {[-0.6, -0.1, 0.4].map((x) => <B key={x} p={[x, 0.18, z]} s={[0.055, 0.24, 0.055]} c={KAYU[0]} />)}
        <B p={[-0.1, 0.31, z]} s={[1.35, 0.045, 0.055]} c={KAYU[0]} />
      </group>
    ))}
    {deret(9).map((k) => <B key={k} p={[-0.72 + k * 0.155, 0.34, 0]} s={[0.13, 0.035, 0.66]} c={KAYU[k % 5]} />)}
    <mesh position={[-0.34, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]}><capsuleGeometry args={[0.17, 0.3, 8, 16]} /><M c="#3f5f7d" r={0.95} /></mesh>
    <B p={[0.28, 0.53, 0]} s={[0.55, 0.32, 0.46]} c="#8a6c46" r={0.95} />
    {[0.14, 0.42].map((x) => <B key={x} p={[x, 0.54, 0]} s={[0.035, 0.345, 0.48]} c="#2c2d33" />)}
    <mesh position={[0.28, 0.76, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.11, 0.028, 8, 20]} /><M c="#c8ad7f" r={1} /></mesh>
    <Batang a={[-0.76, 0.3, -0.28]} b={[-0.86, 0.95, -0.28]} t={0.028} c={KAYU[2]} />
    <Batang a={[-0.76, 0.3, 0.28]} b={[-0.86, 0.95, 0.28]} t={0.028} c={KAYU[2]} />
    <Batang a={[-0.86, 0.95, -0.3]} b={[-0.86, 0.95, 0.3]} t={0.03} c={KAYU[0]} />
  </group>
);

const Sekop = ({ p, rot = 0 }) => (
  <group position={p} rotation={[-0.1, rot, 0.14]}>
    <B p={[0, 0.18, 0]} s={[0.34, 0.38, 0.03]} c="#c8912f" m={0.4} r={0.5} />
    <B p={[0, 0.36, 0.02]} s={[0.36, 0.035, 0.05]} c="#a8761f" />
    <S p={[0, 0.78, 0]} rt={0.022} h={0.86} c={KAYU[2]} />
    <mesh position={[0, 1.28, 0]}><torusGeometry args={[0.08, 0.018, 8, 18]} /><M c={BESI[2]} /></mesh>
  </group>
);

/* gerobak batu bara tua di rel pendek */
const Lori = ({ p, rot }) => (
  <group position={p} rotation={[0, rot, 0]}>
    {[-0.28, 0.28].map((z) => <B key={z} p={[0, 0.05, z]} s={[1.9, 0.05, 0.05]} c={KARAT[0]} m={0.7} r={0.5} />)}
    {deret(7).map((k) => <B key={k} p={[-0.84 + k * 0.28, 0.018, 0]} s={[0.12, 0.036, 0.8]} c={KAYU_TUA[k % 5]} />)}
    {[-0.3, 0.3].map((x) => [-0.28, 0.28].map((z) => (
      <group key={x + '' + z} position={[x, 0.19, z]} rotation={[Math.PI / 2, 0, 0]}>
        <S p={[0, 0, 0]} rt={0.12} h={0.06} c={BESI[2]} seg={20} m={0.7} r={0.45} />
        <S p={[0, 0, 0]} rt={0.045} h={0.09} c={BESI[3]} m={0.8} />
      </group>
    )))}
    <B p={[0, 0.31, 0]} s={[0.8, 0.09, 0.42]} c={BESI[0]} />
    <mesh position={[0, 0.6, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.35, 1, 0.9]}>
      <cylinderGeometry args={[0.46, 0.34, 0.5, 4]} /><meshStandardMaterial color={KARAT[0]} metalness={0.55} roughness={0.65} flatShading />
    </mesh>
    <B p={[0, 0.85, 0.3]} s={[0.92, 0.05, 0.05]} c={BESI[2]} />
    <B p={[0, 0.85, -0.3]} s={[0.92, 0.05, 0.05]} c={BESI[2]} />
    {[-0.24, 0, 0.24].map((x) => [0.5, 0.7].map((y) => <Bola key={x + '' + y} p={[x, y, 0.26 + (y - 0.5) * 0.28]} rad={0.018} c="#b08060" m={0.8} seg={6} />))}
    {deret(22).map((k) => (
      <mesh key={'c' + k} position={[(acak(k) - 0.5) * 0.66, 0.84 + acak(k + 1) * 0.1, (acak(k + 2) - 0.5) * 0.42]} rotation={[k, k * 2, 0]}>
        <dodecahedronGeometry args={[0.06 + acak(k + 3) * 0.05, 0]} /><M c={k % 3 ? '#15161b' : '#282a33'} r={0.4} m={0.3} />
      </mesh>
    ))}
  </group>
);

/* rambu awas beruang kutub */
const Segitiga = ({ r, c, z, e }) => (
  <mesh position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 1]}>
    <cylinderGeometry args={[r, r, 0.03, 3, 1, false, Math.PI]} /><M c={c} r={0.5} e={e} />
  </mesh>
);
const RambuBeruang = ({ p, rot = 0 }) => (
  <group position={p} rotation={[0, rot, 0]}>
    <S p={[0, 0.8, -0.04]} rt={0.035} h={1.6} c={BESI[3]} m={0.7} r={0.4} />
    <group position={[0, 1.72, 0]}>
      <Segitiga r={0.52} c="#e8e8e2" z={0} />
      <Segitiga r={0.48} c="#c62f26" z={0.012} e="#350604" />
      <Segitiga r={0.35} c="#14161c" z={0.024} />
      {/* beruang putih */}
      <group position={[0, -0.035, 0.05]}>
        <Bola p={[0, 0, 0]} rad={0.08} scale={[1.6, 0.9, 0.25]} c="#f4f4f0" e="#55554f" />
        <Bola p={[0.14, 0.035, 0]} rad={0.045} scale={[1.2, 0.9, 0.3]} c="#f4f4f0" e="#55554f" />
        <Bola p={[0.19, 0.02, 0]} rad={0.022} scale={[1.4, 0.8, 0.4]} c="#f4f4f0" e="#55554f" />
        <Bola p={[0.13, 0.08, 0]} rad={0.012} c="#f4f4f0" e="#55554f" seg={6} />
        {[-0.095, -0.035, 0.04, 0.095].map((x, k) => <B key={k} p={[x, -0.08, 0]} s={[0.033, 0.08, 0.012]} c="#f4f4f0" e="#55554f" rot={[0, 0, k % 2 ? 0.2 : -0.12]} />)}
      </group>
    </group>
    <group position={[0, 1.24, 0]}>
      <B p={[0, 0, 0]} s={[0.78, 0.2, 0.03]} c="#ecebe4" />
      <Tulisan teks="SVALBARD" p={[0, 0, 0.022]} px={0.022} c="#14161c" />
    </group>
    {[1.32, 1.52].map((y) => <Bola key={y} p={[0, y, 0.04]} rad={0.012} c="#7d848f" m={0.9} seg={6} />)}
    <Gundukan p={[0, 0, 0]} s={[0.32, 0.16, 0.3]} i={2} />
  </group>
);

const PapanKota = ({ p, rot = 0 }) => (
  <group position={p} rotation={[0, rot, 0]}>
    {[-0.62, 0.62].map((x) => (
      <group key={x}>
        <S p={[x, 0.55, -0.05]} rt={0.045} h={1.1} c={BESI[1]} m={0.6} />
        <Gundukan p={[x, 0, 0]} s={[0.26, 0.14, 0.26]} i={1} />
      </group>
    ))}
    <B p={[0, 1.08, 0]} s={[1.7, 0.42, 0.06]} c="#e9e9e2" />
    <B p={[0, 1.08, 0.034]} s={[1.62, 0.34, 0.012]} c="#24477a" />
    <Tulisan teks="LONGYEARBYEN" p={[0, 1.08, 0.05]} px={0.03} />
    {[-0.76, 0.76].map((x) => [0.95, 1.21].map((y) => <Bola key={x + '' + y} p={[x, y, 0.045]} rad={0.014} c="#c4c9d2" m={0.9} seg={6} />))}
    <B p={[0, 1.32, 0]} s={[1.68, 0.07, 0.1]} c={SALJU[3]} />
  </group>
);

const Bendera = ({ p, frame }) => (
  <group position={p}>
    <S p={[0, 1.65, 0]} rt={0.028} rb={0.045} h={3.3} c={PUTIH[0]} />
    <Bola p={[0, 3.33, 0]} rad={0.05} c="#c9a24a" m={0.8} r={0.3} />
    {deret(10).map((k) => {
      const g = Math.sin(frame / 5 - k * 0.65) * 0.013 * k;
      const h = 0.46 - k * 0.033;
      return (
        <group key={k} position={[0.07 + k * 0.085, 3.02 - k * 0.006, g]} rotation={[0, -Math.cos(frame / 5 - k * 0.65) * 0.3, 0]}>
          <B p={[0, 0, 0]} s={[0.092, h, 0.012]} c={k % 2 ? '#b8362c' : '#c23f33'} />
          <B p={[0, 0, 0]} s={[0.092, h * 0.22, 0.018]} c="#eef0f4" />
        </group>
      );
    })}
    <Batang a={[0.05, 3.28, 0]} b={[0.04, 0.9, 0.02]} t={0.006} c="#d8d2c0" />
    <Gundukan p={[0, 0, 0]} s={[0.35, 0.16, 0.35]} i={0} />
  </group>
);

/* rusa Svalbard: pendek, gempal, bulu pucat */
const Rusa = ({ p, rot = 0, s = 1, frame, i = 0 }) => {
  const angguk = Math.max(0, Math.sin(frame / 22 + i * 2.3));
  return (
    <group position={p} rotation={[0, rot, 0]} scale={s}>
      {[[-0.28, -0.13], [-0.26, 0.13], [0.24, -0.13], [0.27, 0.13]].map(([x, z], k) => (
        <group key={k}>
          <S p={[x, 0.2, z]} rt={0.058} rb={0.04} h={0.38} c="#6e5c4e" />
          <S p={[x, 0.025, z]} rt={0.048} rb={0.058} h={0.05} c="#2c2420" />
        </group>
      ))}
      <mesh position={[0, 0.53, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.22, 0.4, 10, 22]} /><M c="#c4b6a6" r={1} /></mesh>
      <Bola p={[0.02, 0.45, 0]} rad={0.22} scale={[1.4, 0.8, 1.02]} c="#e0d7ca" r={1} />
      <Bola p={[-0.43, 0.57, 0]} rad={0.11} scale={[0.6, 1, 1]} c="#ece6da" r={1} />
      {deret(14).map((k) => (
        <Bola key={'f' + k} p={[-0.28 + acak(k + i) * 0.55, 0.66 + acak(k + 3) * 0.08, (acak(k + 7) - 0.5) * 0.22]} rad={0.055} scale={[1.3, 0.6, 1]}
          c={k % 2 ? '#b3a393' : '#cdbfae'} seg={8} />
      ))}
      <group position={[0.34, 0.6, 0]} rotation={[0, 0, -angguk * 0.85]}>
        <mesh position={[0.1, 0.08, 0]} rotation={[0, 0, -0.9]}><capsuleGeometry args={[0.1, 0.17, 8, 14]} /><M c="#d8cfc2" r={1} /></mesh>
        <group position={[0.24, 0.2, 0]}>
          <Bola p={[0, 0, 0]} rad={0.115} c="#8d7b6c" r={1} />
          <mesh position={[0.11, -0.035, 0]} rotation={[0, 0, -1.85]}><capsuleGeometry args={[0.062, 0.09, 6, 12]} /><M c="#756355" r={1} /></mesh>
          <Bola p={[0.19, -0.055, 0]} rad={0.04} c="#2f2723" />
          {[-1, 1].map((sz) => (
            <group key={sz}>
              <Bola p={[0.075, 0.025, sz * 0.092]} rad={0.017} c="#0e0b0a" r={0.2} seg={8} />
              <mesh position={[-0.05, 0.1, sz * 0.09]} rotation={[sz * 0.6, 0, 0.3]}><coneGeometry args={[0.035, 0.1, 8]} /><M c="#8d7b6c" /></mesh>
              <Batang a={[-0.01, 0.09, sz * 0.05]} b={[-0.12, 0.33, sz * 0.13]} t={0.017} c="#6b543c" />
              <Batang a={[-0.12, 0.33, sz * 0.13]} b={[-0.02, 0.48, sz * 0.18]} t={0.014} c="#6b543c" />
              <Batang a={[-0.06, 0.21, sz * 0.09]} b={[0.07, 0.29, sz * 0.12]} t={0.011} c="#7a6248" />
              <Batang a={[-0.09, 0.37, sz * 0.145]} b={[-0.2, 0.46, sz * 0.16]} t={0.01} c="#7a6248" />
              <Batang a={[-0.05, 0.43, sz * 0.168]} b={[0.05, 0.47, sz * 0.2]} t={0.009} c="#7a6248" />
            </group>
          ))}
        </group>
      </group>
    </group>
  );
};

const PagarSalju = ({ p, n = 8, rot = 0 }) => (
  <group position={p} rotation={[0, rot, 0]}>
    {deret(n).map((k) => (
      <group key={k} position={[k * 0.5, 0, 0]}>
        <B p={[0, 0.45, 0]} s={[0.08, 0.9 - acak(k) * 0.12, 0.08]} c={KAYU_TUA[k % 5]} rot={[0, 0, (acak(k + 2) - 0.5) * 0.14]} />
        <B p={[0, 0.93 - acak(k) * 0.07, 0]} s={[0.11, 0.07, 0.11]} c={SALJU[k % 5]} />
        {k < n - 1 ? [0.32, 0.52, 0.72].map((y, j) => (
          <B key={y} p={[0.25, y + (acak(k + j) - 0.5) * 0.05, 0.045]} s={[0.52, 0.09, 0.025]} c={KAYU[(k + j) % 5]} rot={[0, 0, (acak(k * 3 + j) - 0.5) * 0.1]} />
        )) : null}
      </group>
    ))}
    {deret(n).map((k) => <Gundukan key={'g' + k} p={[k * 0.5, 0, -0.06]} s={[0.36, 0.09 + acak(k + 9) * 0.13, 0.24]} i={k} />)}
  </group>
);

/* =====================================================================
 *  AURORA & SALJU TURUN
 * ===================================================================== */
const Tirai = ({ frame, z, y, tinggi, x0, x1, fase, warna, kuat }) => {
  const N = 110;
  const baris = [[0, 0], [0.12, 1], [0.45, 0.42], [1, 0]];
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const idx = [];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < 3; j++) {
        const a = i * 4 + j, b = (i + 1) * 4 + j;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 12), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array((N + 1) * 16), 4));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(Array.from({ length: (N + 1) * 4 }, () => [0, 0, 1]).flat()), 3));
    return g;
  }, []);
  useMemo(() => {
    const p = geo.attributes.position, c = geo.attributes.color;
    const t = frame / 30;
    for (let i = 0; i <= N; i++) {
      const u = i / N, x = x0 + (x1 - x0) * u;
      const dasar = y + Math.sin(u * 8 + fase + t * 0.35) * 0.55 + Math.sin(u * 19 + fase * 2 - t * 0.5) * 0.18;
      const h = tinggi * (0.7 + 0.3 * Math.sin(u * 13 + fase + t * 0.6));
      const garis = 0.5 + 0.3 * Math.sin(u * 83 + fase + t * 1.1) + 0.2 * Math.sin(u * 37 - t * 0.8);
      const ujung = Math.min(1, u * 5) * Math.min(1, (1 - u) * 5);
      baris.forEach(([f, a], j) => {
        p.setXYZ(i * 4 + j, x + f * 0.5, dasar + f * h, z + Math.sin(u * 6 + t * 0.3 + fase) * 0.9);
        c.setXYZW(i * 4 + j, 1, 1, 1, a * klem(garis) * ujung);
      });
    }
    p.needsUpdate = true;
    c.needsUpdate = true;
    geo.computeBoundingSphere();
  }, [geo, frame, x0, x1, y, z, tinggi, fase]);
  return (
    <mesh geometry={geo} userData={KHUSUS} frustumCulled={false}>
      <meshStandardMaterial color="#000000" emissive={warna} emissiveIntensity={1} vertexColors transparent opacity={kuat}
        depthWrite={false} side={THREE.DoubleSide} fog={false} toneMapped={false} />
    </mesh>
  );
};

const Aurora = ({ frame }) => (
  <group>
    <Tirai frame={frame} z={-31} y={5.7} tinggi={5.2} x0={-24} x1={17} fase={0.4} warna="#35e58c" kuat={0.55} />
    <Tirai frame={frame} z={-33} y={7.4} tinggi={4.4} x0={-12} x1={25} fase={2.7} warna="#5cf0b0" kuat={0.4} />
    <Tirai frame={frame} z={-32} y={5.0} tinggi={2.6} x0={-8} x1={22} fase={4.6} warna="#2fbf9a" kuat={0.32} />
  </group>
);

const SaljuTurun = ({ frame }) => (
  <group>
    {deret(520).map((i) => {
      const H = 8.5;
      const laju = 0.24 + acak(i + 3) * 0.3;
      const t = frame / 30;
      const y = H - ((acak(i + 1) * H + t * laju) % H);
      const x = (acak(i + 2) - 0.5) * 24 + Math.sin(t * 0.9 + i) * 0.14 + Math.sin(t * 0.33 + i * 0.7) * 0.12;
      const z = -17 + acak(i + 4) * 19 + Math.cos(t * 0.7 + i * 1.3) * 0.1;
      return (
        <mesh key={i} position={[x, y, z]} userData={KHUSUS}>
          <sphereGeometry args={[0.011 + acak(i + 5) * 0.016, 6, 4]} />
          <meshStandardMaterial color="#ffffff" emissive="#9fb2d8" emissiveIntensity={0.7} transparent opacity={0.85} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/* =====================================================================
 *  KOTA
 * ===================================================================== */
export default function Longyearbyen({ frame = 0 }) {
  return (
    <group>
      <Medan />
      <BatuLereng />
      <Jalan />
      <Aurora frame={frame} />

      {/* ---------- lapis tengah: deretan rumah utama ---------- */}
      <Rumah p={[-3.15, 0, -9.2]} rot={0.1} s={0.8} W={2.9} cat="merah" seed={1} nomor="12" frame={frame} />
      <Rumah p={[3.15, 0, -9.4]} rot={-0.1} s={0.8} W={2.9} cat="kuning" seed={2} nomor="14" frame={frame} />
      <Rumah p={[-6.45, 0, -8.5]} rot={0.2} s={0.8} W={3.0} cat="biru" seed={3} nomor="18" frame={frame} />
      <Rumah p={[6.45, 0, -8.7]} rot={-0.2} s={0.8} W={3.0} cat="hijau" seed={4} nomor="21" frame={frame} />

      {/* ---------- tepi kiri/kanan lapis depan ---------- */}
      <Rumah p={[-9.0, 0, -2.1 - 4.9]} rot={0.55} s={0.82} W={2.8} cat="kuning" seed={9} nomor="41" frame={frame} />
      <Rumah p={[9.1, 0, -6.9]} rot={-0.55} s={0.82} W={2.8} cat="merah" seed={10} nomor="44" frame={frame} />

      {/* ---------- lapis belakang ---------- */}
      <Rumah p={[-2.35, 0, -14.6]} rot={0.05} s={0.68} cat="hijau" seed={5} nomor="24" frame={frame} />
      <Rumah p={[2.35, 0, -15.0]} rot={-0.05} s={0.68} cat="biru" seed={6} nomor="27" frame={frame} />
      <Rumah p={[-5.1, 0, -13.9]} rot={0.14} s={0.68} cat="kuning" seed={7} nomor="28" frame={frame} />
      <Rumah p={[5.15, 0, -14.1]} rot={-0.14} s={0.68} cat="merah" seed={8} nomor="72" frame={frame} />
      {[[-2.2, -19.6, 'merah'], [2.2, -20.2, 'kuning'], [-4.4, -18.8, 'biru'], [4.5, -19.0, 'hijau'], [-1.7, -23.2, 'kuning'], [1.5, -23.8, 'merah']].map(([x, z, c], k) => (
        <Rumah key={k} p={[x, tinggiMedan(x, z) * 0.7, z]} rot={x > 0 ? -0.12 : 0.12} s={k > 3 ? 0.36 : 0.46} cat={c} seed={20 + k} nomor="11" frame={frame} rinci={false} />
      ))}

      {/* ---------- lampu jalan ---------- */}
      <LampuJalan p={[-3.7, 0, -3.35]} hadap={1} frame={frame} i={0} sorot />
      <LampuJalan p={[3.9, 0, -3.35]} hadap={-1} frame={frame} i={1} sorot />
      <LampuJalan p={[-9.4, 0, -3.35]} hadap={1} frame={frame} i={2} />
      <LampuJalan p={[9.6, 0, -3.35]} hadap={-1} frame={frame} i={3} />
      <LampuJalan p={[-1.35, 0, -7.2]} hadap={1} frame={frame} i={4} sorot />
      <LampuJalan p={[1.35, 0, -11.6]} hadap={-1} frame={frame} i={5} sorot />
      <LampuJalan p={[-1.3, 0, -17]} hadap={1} frame={frame} i={6} />
      <LampuJalan p={[1.3, 0, -21]} hadap={-1} frame={frame} i={7} />

      {/* ---------- pipa utilitas ---------- */}
      <Pipa dari={-12} ke={-1.7} z={-6.35} />
      <Pipa dari={1.7} ke={12} z={-6.35} />

      <KeretaGantung frame={frame} />

      {/* ---------- depan kiri: snowmobile, drum, rambu ---------- */}
      <PapanKota p={[-1.5, 0, -3.05]} rot={0.12} />
      <Snowmobile p={[-4.1, 0, -1.25]} rot={0.35} frame={frame} />
      <RambuBeruang p={[-3.9, 0, -2.8]} rot={0.22} />
      <Drum p={[-5.15, 0, -2.3]} />
      <Drum p={[-5.77, 0, -2.1]} c="#2f5d7c" rot={0.5} />
      <Drum p={[-5.5, 0, -2.75]} c="#56693c" rot={-0.3} />
      <Peti p={[-5.0, 0, -0.1]} rot={0.4} i={0} />
      <Peti p={[-5.75, 0, -0.25]} rot={-0.15} i={1} />
      <Peti p={[-5.35, 0.68, -0.2]} rot={0.15} s={0.72} i={2} />
      <Sekop p={[-4.5, 0, -0.1]} rot={0.3} />
      <PagarSalju p={[-11.2, 0, -1.3]} n={8} rot={0.12} />
      <Gundukan p={[-7.9, 0, -1.7]} s={[1.3, 0.5, 0.9]} i={1} />
      <Gundukan p={[-9.5, 0, 0.8]} s={[1.8, 0.45, 1.2]} i={0} />

      {/* ---------- depan kanan: lori, kereta luncur, rusa, bendera ---------- */}
      <Lori p={[4.9, 0, -2.15]} rot={-0.25} />
      <KeretaLuncur p={[4.25, 0, -0.35]} rot={-2.75} />
      <Snowmobile p={[6.7, 0, -1.45]} rot={2.7} c="#d8a021" frame={frame} hidup />
      <Bendera p={[4.3, 0, -3.0]} frame={frame} />
      <Rusa p={[2.05, 0, -2.6]} rot={Math.PI + 0.45} s={1.05} frame={frame} i={0} />
      <Rusa p={[4.65, 0, 1.45]} rot={Math.PI - 0.35} s={0.9} frame={frame} i={1} />
      <Peti p={[5.9, 0, -2.6]} rot={-0.3} i={3} />
      <Drum p={[6.6, 0, -2.75]} c="#a63a2c" rot={-0.4} />
      <PagarSalju p={[7.6, 0, -0.1]} n={8} rot={-0.15} />
      <Gundukan p={[8.9, 0, -2.5]} s={[1.2, 0.42, 0.8]} i={2} />
      <Gundukan p={[9.8, 0, 1.2]} s={[1.9, 0.45, 1.2]} i={4} />

      <SaljuTurun frame={frame} />
    </group>
  );
}
