import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Pemakaman tua Longyearbyen, Svalbard, saat malam kutub.
 *
 * Acuan nyata:
 *  - gravlund kecil di lereng di atas kota: salib kayu bercat putih (±0,8-1,1 m) berbaris rapi,
 *    cat mengelupas, sebagian agak miring karena tanah beku-cair (permafrost), tanpa pohon
 *  - pagar tiang-dan-palang kayu rendah dengan pintu kecil, papan nama "GRAVLUND"
 *  - di lembah: rumah kayu panggung warna-warni, gereja berpuncak menara, pipa utilitas di atas tanah,
 *    pembangkit bercerobong, rangka kayu kereta gantung batu bara, fjord beku, gunung puncak datar berlapis
 *  - rambu segitiga beruang kutub, tongkat batas salju, rumput kapas kering, rusa Svalbard berkaki pendek
 *
 * Gerak (dari frame): salju turun, lilin lentera berkerlip, pita karangan bunga berkibar,
 * asap cerobong, jendela & lampu kota berkedip halus, rusa mengais salju.
 */
export const meta = {
  nama: 'pemakaman_longyearbyen',
  jenis: 'latar',
  keterangan: 'pemakaman tua kecil di lereng bersalju: barisan salib kayu putih, pagar kayu rendah, lentera, kota Longyearbyen jauh di bawah, malam biru dingin, salju turun',
  ukuran: 40,
  langit: '#1b2a48',
  nuansaTokoh: '#b4c4ee',
};

/* ================= util ================= */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const pilih = (arr, i) => arr[Math.floor(acak(i) * arr.length) % arr.length];
const deret = (n) => Array.from({ length: n }, (_, i) => i);
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const halus = (a, b, v) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const campur = (a, b, t) => a + (b - a) * t;
const TANPA_GARIS = { garisTipis: 0 };
const KHUSUS = { garisTipis: 0, tetapMaterial: true };

/* ================= warna ================= */
const SALJU = ['#93a8d2', '#a3b7de', '#8499c6', '#b3c6e8', '#99aed8'];
const PUTIH = ['#eeeee8', '#e4e5e4', '#f6f5ee', '#dbdde2', '#ebe9e0'];
const KAYU = ['#6b4e3a', '#58402f', '#7c5d45', '#493428', '#84705e'];
const LAPUK = ['#6c6460', '#7d746d', '#59524f', '#8a8078', '#635a52'];
const BESI = ['#353b46', '#474e5a', '#282d36', '#5d6573'];
const BATU = ['#464e66', '#566078', '#383f55', '#65687a'];
const KARAT = ['#7a4630', '#8d5636', '#63382a'];
const RUMPUT = ['#8a7a52', '#a08f60', '#6f6244', '#b3a274'];
const CAT = ['#94402f', '#b99a4c', '#38608a', '#47745a', '#a4592f', '#7c3a4e', '#5d7f8e'];

/* ================= material & primitif ================= */
const M = ({ c, r = 0.88, m = 0, e, ei = 1, op, side }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null} side={side ?? THREE.FrontSide} />
);
const B = ({ p, s, c, rot, r, m, e, ei, op, ud }) => (
  <mesh position={p} rotation={rot} userData={ud || (op != null ? KHUSUS : undefined)}>
    <boxGeometry args={s} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} />
  </mesh>
);
const S = ({ p, rt, rb, h, c, rot, seg = 12, r, m, e, ei, op, ud }) => (
  <mesh position={p} rotation={rot} userData={ud || (op != null ? KHUSUS : undefined)}>
    <cylinderGeometry args={[rt, rb ?? rt, h, seg]} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} />
  </mesh>
);
const Bola = ({ p, rad, c, scale, rot, seg = 12, r, m, e, ei, op, ud }) => (
  <mesh position={p} scale={scale} rotation={rot} userData={ud || (op != null ? KHUSUS : undefined)}>
    <sphereGeometry args={[rad, seg, Math.max(6, Math.round(seg * 0.7))]} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} />
  </mesh>
);
const Cincin = ({ p, R, t, c, rot, r, m, arc, scale }) => (
  <mesh position={p} rotation={rot} scale={scale}>
    <torusGeometry args={[R, t, 8, 28, arc ?? Math.PI * 2]} /><M c={c} r={r} m={m} />
  </mesh>
);
/* batang antara dua titik */
const Batang = ({ a, b, t = 0.03, c, kotak = false, r, m, ud }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return (
    <mesh position={va.add(vb).multiplyScalar(0.5)} quaternion={q} userData={ud}>
      {kotak ? <boxGeometry args={[t * 2, L, t * 2]} /> : <cylinderGeometry args={[t, t, L, 7]} />}
      <M c={c} r={r} m={m} />
    </mesh>
  );
};
/* gundukan salju lonjong (setengah bola) */
const Gundukan = ({ p, s, i = 0, rot = 0 }) => (
  <mesh position={p} scale={s} rotation={[0, rot, 0]} userData={TANPA_GARIS}>
    <sphereGeometry args={[1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c={SALJU[i % SALJU.length]} r={0.96} />
  </mesh>
);
const Batu = ({ p, s, i = 0 }) => (
  <group position={p}>
    <mesh position={[0, s * 0.35, 0]} rotation={[acak(i) * 3, acak(i + 1) * 3, acak(i + 2)]} scale={[1.3, 0.75, 1]}>
      <dodecahedronGeometry args={[s, 0]} /><M c={BATU[i % 4]} r={0.95} />
    </mesh>
    <mesh position={[0, s * 0.78, 0]} scale={[s * 1.0, s * 0.35, s * 0.8]} userData={TANPA_GARIS}>
      <sphereGeometry args={[1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c={SALJU[(i + 1) % 5]} />
    </mesh>
  </group>
);

/* ---------- huruf balok (lebar 3, tinggi 5) ---------- */
const HURUF = {
  A: '010101111101101', D: '110101101101110', G: '011100101101011', L: '100100100100111', N: '101111111111101',
  R: '110101110101101', U: '101101101101111', V: '101101101010010', E: '111100110100111', I: '111010010010111',
  M: '101111111101101', O: '010101101101010', S: '011100010001110', T: '111010010010010',
  1: '010110010010111', 9: '111101111001110', 8: '111101111101111',
};
const Tulisan = ({ teks, p, px = 0.025, c = '#e8e8e0' }) => {
  const huruf = teks.split('');
  const lebar = (huruf.length * 4 - 1) * px;
  return (
    <group position={p}>
      {huruf.map((h, i) => (HURUF[h] || '').split('').map((v, k) => (v === '1' ? (
        <mesh key={i + '-' + k} position={[-lebar / 2 + (i * 4 + (k % 3) + 0.5) * px, (2 - Math.floor(k / 3)) * px, 0]} userData={TANPA_GARIS}>
          <boxGeometry args={[px, px, 0.008]} /><M c={c} r={0.6} />
        </mesh>
      ) : null)))}
    </group>
  );
};

/* =====================================================================
 *  MEDAN: teras pemakaman (y = 0), turunan ke lembah, lereng naik di seberang & samping
 * ===================================================================== */
const derau = (x, z) => {
  const xi = Math.floor(x), zi = Math.floor(z);
  const fx = x - xi, fz = z - zi;
  const h = (a, b) => acak(a * 57.31 + b * 113.7);
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return (h(xi, zi) * (1 - u) + h(xi + 1, zi) * u) * (1 - v) + (h(xi, zi + 1) * (1 - u) + h(xi + 1, zi + 1) * u) * v;
};
const TEPI = -8.7;
/* tinggi dasar lembah: turun dari teras lalu naik pelan ke seberang supaya kota terlihat */
const lembah = (z) => (z > -18 ? campur(0, -5.2, halus(-TEPI, 18, -z)) : campur(-5.2, -2.5, halus(18, 34, -z)));
const tinggiMedan = (x, z) => {
  let y = lembah(z);
  // lereng bukit di kiri (naik) & punggung landai di kanan, hanya di dekat teras
  const dekat = 1 - halus(9, 19, -z);
  const kiri = halus(7.2, 17, -x), kanan = halus(9, 20, x);
  y += (kiri * 5.2 + kanan * 1.6) * dekat;
  // riak salju di luar area pijak
  const luar = Math.max(halus(6.8, 9, Math.abs(x)), halus(9.2, 11, -z));
  y += (derau(x * 0.55, z * 0.55) - 0.45) * 0.45 * luar + (derau(x * 1.7, z * 1.7) - 0.5) * 0.12 * luar;
  return y;
};

/* gunung puncak datar di seberang lembah */
const tinggiGunung = (x, z) => {
  const e = -z - 34;
  const dasar = lembah(z);
  if (e <= 0) return dasar;
  const celah = 1 - 0.5 * Math.exp(-((x - 7) * (x - 7)) / 22) - 0.28 * Math.exp(-((x + 14) * (x + 14)) / 14);
  const puncak = (5.6 + derau(x * 0.11 + 3, 5) * 2.2) * celah;
  const naik = halus(0, 9, e);
  const alur = Math.pow(Math.abs(Math.sin(x * 0.9 + derau(x * 0.25, z * 0.25) * 3.2)), 0.55);
  return dasar + naik * puncak - (1 - alur) * 1.15 * Math.sin(naik * Math.PI) + (derau(x * 1.1, z * 1.1) - 0.5) * 0.4 * naik;
};

const buatMedan = (x0, x1, z0, z1, nx, nz, fy, fw) => {
  const pos = [], warna = [];
  const titik = (i, j) => {
    const x = x0 + (i / nx) * (x1 - x0), z = z0 + (j / nz) * (z1 - z0);
    return new THREE.Vector3(x, fy(x, z), z);
  };
  const tri = (a, b, c, k) => {
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    [a, b, c].forEach((v) => {
      const w = fw(v, n, k, (a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3);
      pos.push(v.x, v.y, v.z); warna.push(w.r, w.g, w.b);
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
};

const Medan = React.memo(() => {
  const [tanah, gunung] = useMemo(() => {
    const s0 = new THREE.Color('#7e93bf'), s1 = new THREE.Color('#99add6'), bayang = new THREE.Color('#566a98');
    const g1 = buatMedan(-34, 34, -34, 14, 200, 150, tinggiMedan, (v) => {
      const t = derau(v.x * 0.5, v.z * 0.7) * 0.65 + derau(v.x * 2.1, v.z * 2.9) * 0.35;
      const w = s0.clone().lerp(s1, halus(0.2, 0.8, t));
      // turunan curam di belakang teras lebih gelap supaya tepinya terbaca
      const turun = halus(8.8, 11, -v.z) * (1 - halus(14, 18, -v.z));
      return w.lerp(bayang, turun * 0.55 + (v.z < -17 ? 0.25 : 0));
    });
    const batu = ['#47557e', '#516088', '#5d6790', '#3f4c74'].map((c) => new THREE.Color(c));
    const putih = ['#7d92bf', '#899ec9', '#7287b5', '#93a7d0'].map((c) => new THREE.Color(c));
    // warna per titik (halus): salju bergradasi + lapisan batu sedimen yang terputus-putus
    const g2 = buatMedan(-48, 48, -50, -34, 420, 110, tinggiGunung, (v) => {
      const w = putih[2].clone().lerp(putih[3], halus(0.25, 0.75, derau(v.x * 0.7, v.y * 1.1 + v.z * 0.4)));
      const lapis = Math.sin(v.y * 3.4 + derau(v.x * 0.22, v.z * 0.15) * 2.4);
      const kuat = halus(0.55, 0.95, lapis) * halus(0.3, 0.65, derau(v.x * 1.4, v.y * 2.2)) * halus(-0.6, 0.6, v.y);
      return w.lerp(batu[Math.floor(derau(v.x * 0.5, v.y) * 3.99)], kuat);
    });
    return [g1, g2];
  }, []);
  return (
    <group>
      <mesh geometry={tanah} userData={TANPA_GARIS}><meshLambertMaterial vertexColors /></mesh>
      <mesh geometry={gunung} userData={TANPA_GARIS}><meshLambertMaterial vertexColors /></mesh>
    </group>
  );
});

/* =====================================================================
 *  SALIB KAYU PUTIH
 * ===================================================================== */
const bentukSalib = (tinggi, lebar, tebal, jenis) => {
  const a = tebal / 2, L = lebar / 2, y1 = tinggi * 0.64, y2 = y1 + tebal, T = tinggi;
  const s = new THREE.Shape();
  s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(a, y1);
  s.lineTo(L, y1); s.lineTo(L, y2); s.lineTo(a, y2);
  s.lineTo(a, T);
  if (jenis === 0) s.lineTo(0, T + a * 0.9);                       // puncak lancip
  else if (jenis === 1) s.absarc(0, T, a, 0, Math.PI, false);      // puncak bulat
  s.lineTo(-a, T);
  s.lineTo(-a, y2); s.lineTo(-L, y2); s.lineTo(-L, y1); s.lineTo(-a, y1);
  s.closePath();
  return s;
};

const Salib = ({ p, i, s = 1 }) => {
  const jenis = i % 3;
  const T = 0.98 + acak(i + 3) * 0.22, L = 0.54 + acak(i + 4) * 0.1, t = 0.105 + acak(i + 5) * 0.015;
  const geo = useMemo(() => new THREE.ExtrudeGeometry(bentukSalib(T, L, t, jenis), {
    depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 10,
  }), [T, L, t, jenis]);
  const yLengan = T * 0.64 + t / 2;
  const miring = (acak(i + 7) - 0.5) * 0.13, condong = (acak(i + 8) - 0.5) * 0.09;
  const cat = pilih(PUTIH, i + 11);
  const depan = 0.064;
  return (
    <group position={p} scale={s} rotation={[0, (acak(i + 6) - 0.5) * 0.18, 0]}>
      <group rotation={[condong, 0, miring]}>
        <mesh geometry={geo} position={[0, -0.02, -0.014]}><M c={cat} r={0.75} e="#3a3d46" /></mesh>
        {/* paku & garis serat */}
        {[-0.022, 0.022].map((x) => <Bola key={x} p={[x, yLengan - 0.02, depan - 0.008]} rad={0.009} c={KARAT[i % 3]} m={0.6} r={0.5} seg={6} />)}
        <B p={[-t * 0.18, T * 0.22, depan - 0.012]} s={[0.006, T * 0.3, 0.004]} c="#a7a9b4" ud={TANPA_GARIS} />
        <B p={[t * 0.2, T * 0.45, depan - 0.012]} s={[0.005, T * 0.17, 0.004]} c="#b3b4bd" ud={TANPA_GARIS} />
        {/* cat mengelupas, kayu abu-abu tampak */}
        {deret(4).map((k) => (acak(i * 5 + k) > 0.35 ? (
          <B key={k} p={[(acak(i + k * 9) - 0.5) * t * 0.5, 0.1 + acak(i * 3 + k) * T * 0.4, depan - 0.012]}
            s={[0.012 + acak(i + k) * 0.022, 0.018 + acak(i + k + 1) * 0.05, 0.005]} rot={[0, 0, acak(k + i) - 0.5]} c={LAPUK[(i + k) % 5]} ud={TANPA_GARIS} />
        ) : null))}
        <B p={[(i % 2 ? 1 : -1) * L * 0.3, yLengan + t * 0.2, depan - 0.012]} s={[L * 0.17, 0.007, 0.004]} c={LAPUK[i % 5]} ud={TANPA_GARIS} />
        {/* pelat nama kecil (tanpa nama asli) */}
        {i % 4 !== 3 ? (
          <group position={[0, yLengan, depan - 0.004]}>
            <B p={[0, 0, 0]} s={[L * 0.46, t * 0.66, 0.008]} c={i % 5 === 0 ? '#8a7440' : '#323a4c'} m={0.55} r={0.45} />
            {[0.014, -0.014].map((y, k) => (
              <B key={k} p={[0, y, 0.006]} s={[L * (k ? 0.24 : 0.36), 0.008, 0.003]} c="#cfd3dc" ud={TANPA_GARIS} />
            ))}
            {[-1, 1].map((x) => <Bola key={x} p={[x * L * 0.205, 0, 0.007]} rad={0.006} c="#aeb4c0" m={0.8} r={0.3} seg={6} />)}
          </group>
        ) : null}
        {/* salju di atas lengan & puncak */}
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * (L / 4 + t / 4), T * 0.64 + t + 0.014, 0.012]} rotation={[0, 0, Math.PI / 2]} userData={TANPA_GARIS}>
            <capsuleGeometry args={[0.027 + acak(i + sx) * 0.012, Math.max(0.03, L / 2 - t / 2 - 0.05), 4, 10]} /><M c={SALJU[3]} />
          </mesh>
        ))}
        <Bola p={[0, T + (jenis === 2 ? 0.012 : 0.042), 0.012]} rad={t * 0.5} scale={[1.05, 0.55, 0.8]} c={SALJU[3]} ud={TANPA_GARIS} />
        {/* es gantung */}
        {deret(3).map((k) => {
          const h = 0.025 + acak(i * 7 + k) * 0.06;
          return (
            <mesh key={k} position={[(i % 2 ? 1 : -1) * (L / 2 - 0.03 - k * 0.04), T * 0.64 - h / 2 - 0.012, 0.02]} rotation={[Math.PI, 0, 0]} userData={TANPA_GARIS}>
              <coneGeometry args={[0.007, h, 5]} /><M c="#cfe4ff" r={0.15} e="#1c2e4c" />
            </mesh>
          );
        })}
      </group>
      {/* salju menumpuk di kaki + gundukan makam sangat landai berbingkai batu */}
      <Gundukan p={[0, 0, 0.01]} s={[0.17 + acak(i) * 0.07, 0.07 + acak(i + 1) * 0.06, 0.15]} i={i} />
      <Gundukan p={[0, -0.005, 0.42]} s={[0.23, 0.045, 0.4]} i={i + 1} />
      {deret(10).map((k) => {
        const sisi = k % 2 ? 1 : -1, z = 0.16 + Math.floor(k / 2) * 0.14;
        return acak(i * 13 + k) > 0.3 ? (
          <mesh key={k} position={[sisi * (0.25 + acak(i + k) * 0.025), 0.018, z]} rotation={[acak(k), acak(k + i) * 3, 0]} scale={[1, 0.7, 1.4]} userData={TANPA_GARIS}>
            <dodecahedronGeometry args={[0.028 + acak(i + k * 3) * 0.018, 0]} /><M c={BATU[(i + k) % 4]} />
          </mesh>
        ) : null;
      })}
    </group>
  );
};

/* barisan salib: jalan tengah sempit dibiarkan kosong menuju pintu pagar */
const BARIS = [
  { z: -2.35, xs: [-5.2, -4.05, -2.9, -1.8, 1.8, 2.9, 4.05, 5.2] },
  { z: -3.75, xs: [-5.5, -4.4, -3.3, -2.2, -1.1, 1.1, 2.2, 3.3, 4.4, 5.5] },
  { z: -5.15, xs: [-5.2, -4.1, -3.0, -1.9, -0.85, 0.85, 1.9, 3.0, 4.1, 5.2] },
  { z: -6.55, xs: [-5.5, -4.4, -3.3, -2.2, -1.15, 1.15, 2.2, 3.3, 4.4, 5.5] },
];
const SemuaSalib = React.memo(() => (
  <group>
    {BARIS.map((b, j) => b.xs.map((x, k) => {
      const i = j * 20 + k + 1;
      return <Salib key={i} i={i} p={[x + (acak(i) - 0.5) * 0.12, 0, b.z + (acak(i + 1) - 0.5) * 0.14]} />;
    }))}
  </group>
));

/* =====================================================================
 *  PAGAR KAYU RENDAH + PINTU
 * ===================================================================== */
const TiangPagar = ({ p, i, t = 0.82 }) => (
  <group position={p} rotation={[(acak(i + 2) - 0.5) * 0.07, 0, (acak(i) - 0.5) * 0.09]}>
    <S p={[0, t / 2, 0]} rt={0.058} rb={0.068} h={t} c={pilih(KAYU, i)} seg={9} />
    <mesh position={[0, t + 0.045, 0]}><coneGeometry args={[0.066, 0.09, 9]} /><M c={pilih(KAYU, i + 3)} /></mesh>
    <Bola p={[0, t + 0.085, 0]} rad={0.056} scale={[1, 0.6, 1]} c={SALJU[3]} ud={TANPA_GARIS} />
    <Cincin p={[0, t - 0.04, 0]} R={0.06} t={0.006} c={KAYU[3]} rot={[Math.PI / 2, 0, 0]} />
    <B p={[0.015, t * 0.42, 0.064]} s={[0.007, t * 0.35, 0.005]} c={KAYU[3]} ud={TANPA_GARIS} />
    <Gundukan p={[0, 0, 0]} s={[0.17, 0.07 + acak(i + 5) * 0.07, 0.15]} i={i} />
  </group>
);
const Pagar = ({ a, b, n, seed }) => {
  const titik = (k) => [campur(a[0], b[0], k / n), 0, campur(a[1], b[1], k / n)];
  return (
    <group>
      {deret(n + 1).map((k) => <TiangPagar key={k} p={titik(k)} i={seed + k} />)}
      {deret(n).map((k) => {
        const p0 = titik(k), p1 = titik(k + 1);
        return [0.34, 0.65].map((h, j) => {
          const i = seed + k * 3 + j;
          const y0 = h + (acak(i) - 0.5) * 0.05, y1 = h + (acak(i + 1) - 0.5) * 0.05;
          return (
            <group key={k + '-' + j}>
              <Batang a={[p0[0], y0, p0[2]]} b={[p1[0], y1, p1[2]]} t={0.033} c={pilih(KAYU, i + 8)} kotak />
              <Batang a={[campur(p0[0], p1[0], 0.08), y0 + 0.048, p0[2] + (p1[2] - p0[2]) * 0.08]}
                b={[campur(p0[0], p1[0], 0.55 + acak(i) * 0.35), y1 + 0.046, campur(p0[2], p1[2], 0.55 + acak(i) * 0.35)]} t={0.016} c={SALJU[(i) % 5]} ud={TANPA_GARIS} />
              <Bola p={[p0[0], y0, p0[2] + 0.07]} rad={0.012} c={BESI[3]} m={0.7} r={0.4} seg={6} />
              {acak(i + 4) > 0.55 ? (
                <mesh position={[campur(p0[0], p1[0], 0.4), y0 - 0.07, campur(p0[2], p1[2], 0.4)]} rotation={[Math.PI, 0, 0]} userData={TANPA_GARIS}>
                  <coneGeometry args={[0.01, 0.06 + acak(i) * 0.05, 5]} /><M c="#cfe4ff" r={0.15} e="#1c2e4c" />
                </mesh>
              ) : null}
            </group>
          );
        });
      })}
    </group>
  );
};
const DaunPintu = ({ lebar = 0.62, sisi }) => (
  <group>
    {deret(4).map((k) => (
      <group key={k} position={[sisi * (0.07 + k * (lebar - 0.12) / 3), 0, 0]}>
        <B p={[0, 0.42, 0]} s={[0.085, 0.64, 0.032]} c={KAYU[(k + (sisi > 0 ? 1 : 0)) % 5]} />
        <mesh position={[0, 0.775, 0]}><coneGeometry args={[0.06, 0.07, 4]} /><M c={KAYU[k % 5]} /></mesh>
        <Bola p={[0, 0.805, 0]} rad={0.032} scale={[1.2, 0.6, 0.8]} c={SALJU[3]} ud={TANPA_GARIS} />
      </group>
    ))}
    {[0.22, 0.62].map((y) => (
      <group key={y}>
        <B p={[sisi * lebar / 2, y, 0.028]} s={[lebar, 0.07, 0.028]} c={KAYU[3]} />
        <B p={[sisi * 0.08, y, 0.046]} s={[0.17, 0.028, 0.008]} c={BESI[0]} m={0.7} r={0.4} />
        {[0.03, 0.13].map((x) => <Bola key={x} p={[sisi * x, y, 0.054]} rad={0.008} c={BESI[3]} m={0.8} r={0.3} seg={6} />)}
      </group>
    ))}
    <Batang a={[sisi * 0.06, 0.24, 0.045]} b={[sisi * (lebar - 0.05), 0.6, 0.045]} t={0.018} c={KAYU[1]} kotak />
    <Cincin p={[sisi * (lebar - 0.06), 0.5, 0.055]} R={0.03} t={0.007} c={BESI[2]} m={0.8} r={0.35} />
  </group>
);
const SemuaPagar = React.memo(() => (
  <group>
    <Pagar a={[-6.4, -7.8]} b={[-0.75, -7.8]} n={6} seed={100} />
    <Pagar a={[0.75, -7.8]} b={[6.4, -7.8]} n={6} seed={130} />
    <Pagar a={[-6.4, -7.8]} b={[-6.4, 1.4]} n={9} seed={160} />
    <Pagar a={[6.4, -7.8]} b={[6.4, 1.4]} n={9} seed={200} />
    {/* pintu pagar: dua tiang tinggi + daun terbuka */}
    {[-1, 1].map((s) => (
      <group key={s}>
        <TiangPagar p={[s * 0.75, 0, -7.8]} i={240 + s} t={1.15} />
        <group position={[s * 0.72, 0, -7.76]} rotation={[0, s * 1.05, 0]}><DaunPintu sisi={-s} /></group>
      </group>
    ))}
  </group>
));

/* =====================================================================
 *  LENTERA LILIN, KARANGAN, BUNGA
 * ===================================================================== */
const Lentera = ({ p, frame, i, s = 1, terang = false, gantung = false }) => {
  const k = 1 + Math.sin(frame * 0.41 + i * 2.3) * 0.09 + Math.sin(frame * 1.13 + i) * 0.06;
  return (
    <group position={p} scale={s}>
      <S p={[0, 0.025, 0]} rt={0.08} rb={0.095} h={0.05} c={BESI[2]} m={0.7} r={0.45} />
      {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => <B key={x + '' + z} p={[x * 0.055, 0.14, z * 0.055]} s={[0.012, 0.19, 0.012]} c={BESI[0]} m={0.7} r={0.4} />)}
      <S p={[0, 0.095, 0]} rt={0.022} h={0.09} c="#e9dfc6" e="#5a3d18" />
      <Bola p={[Math.sin(frame * 0.7 + i) * 0.004, 0.165, 0]} rad={0.022} scale={[0.8, 1.5 * k, 0.8]} c="#ffe9a8" e="#ffab2e" ei={1.8} />
      <B p={[0, 0.14, 0]} s={[0.1, 0.17, 0.1]} c="#ffc766" e="#c9781c" ei={0.7} op={0.28} />
      <mesh position={[0, 0.265, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.11, 0.07, 4]} /><M c={BESI[0]} m={0.7} r={0.45} /></mesh>
      <Bola p={[0, 0.302, 0]} rad={0.045} scale={[1, 0.45, 1]} c={SALJU[3]} ud={TANPA_GARIS} />
      <Cincin p={[0, 0.34, 0]} R={0.026} t={0.006} c={BESI[3]} m={0.7} />
      <Bola p={[0, 0.16, 0]} rad={0.17 * k} c="#000000" e="#ffa832" op={0.13} />
      {(gantung ? [] : [[0.46, 0.1], [0.28, 0.13]]).map(([r, o], j) => (
        <mesh key={j} position={[0, 0.012 + j * 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={KHUSUS}>
          <circleGeometry args={[r * k, 28]} /><M c="#000000" e="#ffa63a" op={o} />
        </mesh>
      ))}
      {terang ? <pointLight position={[0, 0.3, 0.15]} intensity={1.1 * k} distance={2.6} decay={1.6} color="#ffb45a" /> : null}
    </group>
  );
};

const Karangan = ({ p, frame, i, rot }) => (
  <group position={p} rotation={rot}>
    <Cincin p={[0, 0, 0]} R={0.17} t={0.04} c="#2f5242" />
    {deret(34).map((k) => {
      const a = (k / 34) * Math.PI * 2;
      return (
        <mesh key={k} position={[Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.025 + acak(i + k) * 0.02]} rotation={[0, 0, a + (acak(k) - 0.5)]} scale={[0.5, 1.5, 0.35]}>
          <sphereGeometry args={[0.035, 8, 6]} /><M c={['#35604a', '#2a4a3a', '#416b50', '#53705a'][k % 4]} />
        </mesh>
      );
    })}
    {deret(7).map((k) => {
      const a = (k / 7) * Math.PI * 2 + 0.3;
      return <Bola key={'b' + k} p={[Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.065]} rad={0.024} c={['#a83a44', '#d9d2c4', '#8c2e3c'][k % 3]} seg={8} />;
    })}
    <Bola p={[0, 0.2, 0.02]} rad={0.08} scale={[1.5, 0.4, 0.8]} c={SALJU[3]} ud={TANPA_GARIS} />
    {/* pita berkibar */}
    <Bola p={[0, -0.17, 0.075]} rad={0.036} c="#8e2f3b" />
    {[-1, 1].map((s) => (
      <group key={s} position={[s * 0.02, -0.18, 0.08]} rotation={[0, 0, s * 0.4]}>
        {deret(5).map((k) => (
          <B key={k} p={[Math.sin(frame / 7 - k * 0.8 + s + i) * 0.009 * k, -0.025 - k * 0.043, Math.cos(frame / 9 - k * 0.7 + s) * 0.006 * k]}
            s={[0.034, 0.047, 0.006]} rot={[0, Math.sin(frame / 7 - k) * 0.35, 0]} c={k % 2 ? '#9c3644' : '#872b37'} />
        ))}
      </group>
    ))}
  </group>
);

const Bunga = ({ p, i }) => (
  <group position={p}>
    {deret(6).map((k) => {
      const x = (acak(i + k) - 0.5) * 0.17, h = 0.1 + acak(i + k * 3) * 0.1;
      return (
        <group key={k}>
          <Batang a={[x * 0.25, 0, 0]} b={[x, h, (k % 2) * 0.03]} t={0.005} c="#4d6a4a" />
          {deret(5).map((j) => (
            <Bola key={j} p={[x + Math.cos(j * 1.256) * 0.017, h + Math.sin(j * 1.256) * 0.017, (k % 2) * 0.03]} rad={0.013}
              c={['#b4485a', '#e3dccb', '#8f6aa6', '#c8873f'][(i + k) % 4]} seg={6} />
          ))}
          <Bola p={[x, h, (k % 2) * 0.03 + 0.01]} rad={0.009} c="#e0b23c" seg={6} />
        </group>
      );
    })}
    <S p={[0, 0.03, 0]} rt={0.045} rb={0.035} h={0.07} c="#6d4a3c" />
  </group>
);

/* =====================================================================
 *  BENDA PENDUKUNG
 * ===================================================================== */
const PapanNama = React.memo(() => (
  <group position={[1.42, 0, -1.5]} rotation={[0, -0.14, 0]} scale={0.9}>
    {[-0.46, 0.46].map((x, k) => (
      <group key={x}>
        <S p={[x, 0.46, -0.035]} rt={0.042} rb={0.05} h={0.92} c={KAYU[k + 1]} seg={9} />
        <Bola p={[x, 0.93, -0.035]} rad={0.055} scale={[1, 0.6, 1]} c={SALJU[3]} />
        <Gundukan p={[x, 0, 0]} s={[0.16, 0.09, 0.14]} i={k} />
      </group>
    ))}
    {[0.54, 0.665, 0.79].map((y, k) => <B key={y} p={[0, y, 0.012 + k * 0.001]} s={[1.08 - (k % 2) * 0.03, 0.118, 0.04]} c={KAYU[[0, 2, 1][k]]} />)}
    <Tulisan teks="GRAVLUND" p={[0, 0.7, 0.04]} px={0.027} />
    <Tulisan teks="1918" p={[0, 0.54, 0.04]} px={0.018} c="#c9c4b4" />
    {[-0.49, 0.49].map((x) => [0.55, 0.8].map((y) => <Bola key={x + '' + y} p={[x, y, 0.036]} rad={0.012} c={BESI[3]} m={0.7} r={0.35} seg={6} />))}
    <mesh position={[0, 0.87, 0.012]} rotation={[0, 0, Math.PI / 2]} userData={TANPA_GARIS}>
      <capsuleGeometry args={[0.035, 0.96, 4, 10]} /><M c={SALJU[3]} />
    </mesh>
  </group>
));

const BatuPeringatan = React.memo(() => (
  <group position={[-3.0, 0, -1.2]} rotation={[0, 0.2, 0]}>
    <mesh position={[0, 0.33, 0]} scale={[1.05, 1.2, 0.55]} rotation={[0.1, 0.3, 0.05]}><dodecahedronGeometry args={[0.37, 0]} /><M c="#59607a" r={0.95} /></mesh>
    <B p={[0.02, 0.4, 0.23]} s={[0.4, 0.27, 0.035]} c="#6b5a38" m={0.6} r={0.45} />
    <B p={[0.02, 0.4, 0.25]} s={[0.35, 0.22, 0.01]} c="#4b4332" m={0.5} r={0.5} />
    <Tulisan teks="MINNE" p={[0.02, 0.44, 0.262]} px={0.014} c="#d6c58c" />
    {[0.375, 0.335].map((y, k) => <B key={y} p={[0.02, y, 0.258]} s={[0.27 - k * 0.08, 0.012, 0.004]} c="#bba972" />)}
    {[[-0.15, 0.5], [0.19, 0.5], [-0.15, 0.3], [0.19, 0.3]].map(([x, y]) => <Bola key={x + '' + y} p={[x, y, 0.255]} rad={0.012} c="#c9b574" m={0.8} r={0.3} seg={6} />)}
    <Bola p={[0, 0.72, 0]} rad={0.24} scale={[1.2, 0.35, 0.8]} c={SALJU[3]} />
    {deret(7).map((k) => <Batu key={k} p={[-0.45 + k * 0.15, 0, 0.2 + Math.sin(k * 2) * 0.1]} s={0.045 + acak(k + 40) * 0.04} i={k} />)}
    <Gundukan p={[0, 0, -0.1]} s={[0.6, 0.15, 0.4]} i={2} />
  </group>
));

const Bangku = React.memo(() => (
  <group position={[-4.7, 0, -0.55]} rotation={[0, 0.55, 0]}>
    {[-0.62, 0.62].map((x) => (
      <group key={x} position={[x, 0, 0]}>
        <B p={[0, 0.21, 0.17]} s={[0.07, 0.42, 0.07]} c={BESI[2]} m={0.6} r={0.5} />
        <B p={[0, 0.43, -0.18]} s={[0.07, 0.86, 0.07]} c={BESI[2]} m={0.6} r={0.5} />
        <B p={[0, 0.39, 0]} s={[0.07, 0.05, 0.43]} c={BESI[0]} m={0.6} r={0.5} />
        <B p={[0, 0.59, 0.02]} s={[0.08, 0.045, 0.46]} c={KAYU[3]} />
        <B p={[0, 0.5, 0.18]} s={[0.05, 0.16, 0.05]} c={BESI[0]} m={0.6} r={0.5} />
        <Gundukan p={[0, 0, 0]} s={[0.15, 0.08, 0.28]} i={1} />
      </group>
    ))}
    {[-0.12, 0.02, 0.16].map((z, k) => <B key={z} p={[0, 0.435, z]} s={[1.45, 0.045, 0.12]} c={KAYU[[0, 2, 4][k]]} />)}
    {[0.63, 0.79].map((y, k) => <B key={y} p={[0, y, -0.14]} s={[1.45, 0.12, 0.04]} c={KAYU[k * 2]} />)}
    {[-0.62, 0.62].map((x) => [0.63, 0.79].map((y) => <Bola key={x + '' + y} p={[x, y, -0.115]} rad={0.014} c={BESI[3]} m={0.8} r={0.3} seg={6} />))}
    {deret(7).map((k) => <Bola key={k} p={[-0.6 + k * 0.2, 0.465, -0.03 + (acak(k) - 0.5) * 0.12]} rad={0.12} scale={[1.2, 0.3 + acak(k + 2) * 0.18, 1]} c={SALJU[k % 5]} ud={TANPA_GARIS} />)}
    <mesh position={[0, 0.865, -0.14]} rotation={[0, 0, Math.PI / 2]} userData={TANPA_GARIS}><capsuleGeometry args={[0.032, 1.36, 4, 10]} /><M c={SALJU[3]} /></mesh>
  </group>
));

const Sekop = React.memo(() => (
  <group position={[5.9, 0, -0.9]} rotation={[0, -0.5, 0.2]}>
    <S p={[0, 0.65, 0]} rt={0.022} h={0.95} c={KAYU[2]} />
    <Cincin p={[0, 1.19, 0]} R={0.07} t={0.018} c={KAYU[1]} />
    <S p={[0, 0.21, 0]} rt={0.035} h={0.1} c={BESI[1]} m={0.7} r={0.4} />
    <B p={[0, 0.1, 0.01]} s={[0.32, 0.26, 0.025]} c="#8e3b30" m={0.4} r={0.55} />
    {[-0.16, 0, 0.16].map((x) => <B key={x} p={[x, 0.1, 0.03]} s={[0.016, 0.25, 0.016]} c="#6f2d26" />)}
    <Gundukan p={[0, 0, 0]} s={[0.27, 0.12, 0.2]} i={3} />
  </group>
));

/* peti perbaikan: papan salib cadangan, palu, kaleng cat */
const PetiPerkakas = React.memo(() => (
  <group position={[4.95, 0, 0.15]} rotation={[0, -0.35, 0]}>
    {[0.07, 0.19, 0.31].map((y, k) => (
      <group key={y}>
        <B p={[0, y, 0.225]} s={[0.72, 0.11, 0.03]} c={KAYU[[0, 2, 4][k]]} />
        <B p={[0, y, -0.225]} s={[0.72, 0.11, 0.03]} c={KAYU[k]} />
        {[-0.35, 0.35].map((x) => <B key={x} p={[x, y, 0]} s={[0.03, 0.11, 0.45]} c={KAYU[(k + 1) % 5]} />)}
      </group>
    ))}
    {[-0.33, 0.33].map((x) => [0.07, 0.31].map((y) => <Bola key={x + '' + y} p={[x, y, 0.245]} rad={0.012} c={BESI[3]} m={0.8} r={0.3} seg={6} />))}
    <B p={[-0.1, 0.43, 0]} s={[0.085, 0.64, 0.04]} rot={[0.1, 0, 0.55]} c={PUTIH[1]} />
    <B p={[0.04, 0.44, -0.07]} s={[0.085, 0.6, 0.04]} rot={[-0.1, 0, 0.38]} c={PUTIH[3]} />
    <S p={[0.22, 0.4, 0.05]} rt={0.09} h={0.17} c="#cfd3da" m={0.7} r={0.35} seg={24} />
    <Cincin p={[0.22, 0.49, 0.05]} R={0.09} t={0.008} c={BESI[3]} m={0.8} rot={[Math.PI / 2, 0, 0]} />
    <B p={[0.22, 0.4, 0.142]} s={[0.1, 0.08, 0.004]} c="#38608a" />
    <B p={[0.22, 0.4, 0.146]} s={[0.07, 0.018, 0.003]} c="#e9e9e2" />
    <Cincin p={[0.22, 0.49, 0.05]} R={0.09} t={0.004} c={BESI[2]} arc={Math.PI} />
    <S p={[-0.23, 0.38, 0.12]} rt={0.016} h={0.32} c={KAYU[2]} rot={[0, 0, 1.35]} />
    <B p={[-0.39, 0.415, 0.12]} s={[0.055, 0.13, 0.05]} rot={[0, 0, -0.22]} c={BESI[1]} m={0.8} r={0.35} />
    <Gundukan p={[0.38, 0, 0.1]} s={[0.25, 0.12, 0.3]} i={1} />
  </group>
));

const RambuBeruang = React.memo(() => {
  const [luar, dalam] = useMemo(() => [0.34, 0.265].map((r) => {
    const s = new THREE.Shape();
    s.moveTo(0, r); s.lineTo(-r * 0.866, -r * 0.5); s.lineTo(r * 0.866, -r * 0.5); s.closePath();
    return s;
  }), []);
  const opsi = { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.012, bevelSegments: 2 };
  return (
    <group position={[-5.7, 0, -3.1]} rotation={[0, 0.25, -0.04]}>
      <S p={[0, 0.65, -0.03]} rt={0.032} h={1.3} c={BESI[3]} m={0.7} r={0.4} />
      <group position={[0, 1.4, 0]}>
        <mesh><extrudeGeometry args={[luar, opsi]} /><M c="#a83a34" r={0.5} /></mesh>
        <mesh position={[0, 0, 0.022]}><extrudeGeometry args={[dalam, { ...opsi, depth: 0.008 }]} /><M c="#20242e" r={0.6} /></mesh>
        {/* siluet beruang kutub */}
        <group position={[0, -0.04, 0.05]}>
          <Bola p={[0, 0, 0]} rad={0.07} scale={[1.45, 0.85, 0.15]} c="#e8e8e2" />
          <Bola p={[0.1, 0.035, 0.003]} rad={0.037} scale={[1.2, 0.9, 0.15]} c="#e8e8e2" />
          <Bola p={[0.145, 0.028, 0.003]} rad={0.018} scale={[1.4, 0.8, 0.2]} c="#e8e8e2" />
          <Bola p={[0.092, 0.072, 0.003]} rad={0.012} scale={[1, 1, 0.2]} c="#e8e8e2" />
          {[-0.075, -0.03, 0.03, 0.07].map((x, k) => <B key={x} p={[x, -0.062, 0]} s={[0.025, 0.065, 0.01]} rot={[0, 0, k % 2 ? 0.15 : -0.1]} c="#e8e8e2" />)}
        </group>
        <Bola p={[0, 0.34, 0]} rad={0.05} scale={[1, 0.6, 0.8]} c={SALJU[3]} />
      </group>
      <Gundukan p={[0, 0, 0]} s={[0.25, 0.14, 0.25]} i={0} />
    </group>
  );
});

/* tongkat batas salju jingga */
const Tongkat = ({ p, i }) => (
  <group position={p} rotation={[0, 0, (acak(i) - 0.5) * 0.14]}>
    <S p={[0, 0.55, 0]} rt={0.018} h={1.1} c="#c8672c" />
    {[0.86, 1.02].map((y) => <S key={y} p={[0, y, 0]} rt={0.024} h={0.07} c="#e8e8de" e="#4a463c" />)}
    <Gundukan p={[0, 0, 0]} s={[0.09, 0.04, 0.09]} i={i} />
  </group>
);

/* rumput kering menyembul */
const Rumput = ({ p, i, s = 1 }) => (
  <group position={p} scale={s}>
    {deret(11).map((k) => {
      const x = (acak(i + k) - 0.5) * 0.18, z = (acak(i + k * 5) - 0.5) * 0.14, h = 0.07 + acak(i + k * 3) * 0.14;
      return (
        <group key={k}>
          <Batang a={[x * 0.3, 0, z * 0.3]} b={[x * 1.4, h, z * 1.3]} t={0.0045} c={RUMPUT[(i + k) % 4]} ud={TANPA_GARIS} />
          {k % 4 === 0 ? <Bola p={[x * 1.4, h + 0.012, z * 1.3]} rad={0.018} c="#dcdfe6" seg={7} ud={TANPA_GARIS} /> : null}
        </group>
      );
    })}
  </group>
);

/* detail permukaan salju: riak angin, kerikil, jejak kaki */
const DetailTanah = React.memo(() => (
  <group>
    {deret(230).map((k) => {
      const x = (acak(k + 210) - 0.5) * 17, z = -8.4 + acak(k + 320) * 18;
      const tengah = Math.abs(x) < 3.2 && z > -1.2 && z < 2.2;
      return (
        <mesh key={'w' + k} position={[x, 0.001, z]} rotation={[0, -0.3 + (acak(k + 4) - 0.5) * 0.4, 0]}
          scale={[0.07 + acak(k + 5) * 0.17, tengah ? 0.004 : 0.008 + acak(k + 6) * 0.014, 0.025 + acak(k + 7) * 0.05]} userData={TANPA_GARIS}>
          <sphereGeometry args={[1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c={SALJU[[2, 0, 4][k % 3]]} r={0.95} />
        </mesh>
      );
    })}
    {/* jejak kaki menuju pintu pagar */}
    {deret(24).map((k) => (
      <Bola key={'j' + k} p={[(k % 2 ? 0.13 : -0.13) + Math.sin(k * 0.35) * 0.1, 0.004, -1.4 - k * 0.29]} rad={0.07} scale={[0.75, 0.09, 1.25]}
        rot={[0, (k % 2 ? 0.12 : -0.12), 0]} c="#7e92bd" seg={10} ud={TANPA_GARIS} />
    ))}
    {deret(120).map((k) => {
      const x = (acak(k + 80) - 0.5) * 15, z = -8 + acak(k + 90) * 11;
      if (Math.abs(x) < 3.2 && z > -1.2) return null;
      return (
        <mesh key={'c' + k} position={[x, 0.012, z]} rotation={[acak(k), acak(k + 1) * 3, 0]} scale={[1, 0.55, 1]} userData={TANPA_GARIS}>
          <dodecahedronGeometry args={[0.018 + acak(k + 2) * 0.045, 0]} /><M c={k % 4 === 0 ? BATU[k % 4] : SALJU[k % 5]} />
        </mesh>
      );
    })}
    {deret(54).map((k) => {
      const x = (k % 2 ? 1 : -1) * (3.4 + acak(k + 600) * 4.2), z = -1.8 + acak(k + 610) * 6.5;
      return <Rumput key={'r' + k} p={[x, 0, z]} i={k * 11} s={0.8 + acak(k) * 0.7} />;
    })}
    {deret(26).map((k) => <Rumput key={'q' + k} p={[-6 + k * 0.48 + acak(k) * 0.2, 0, -7.65 + acak(k + 3) * 0.2]} i={k * 7 + 3} />)}
    {/* tumpukan salju sepanjang pagar & tepi teras */}
    {deret(46).map((k) => <Gundukan key={'p' + k} p={[-7.6 + k * 0.34, -0.02, -8.2 - acak(k) * 0.35]} s={[0.35 + acak(k + 1) * 0.25, 0.09 + acak(k + 2) * 0.13, 0.28]} i={k} />)}
    {deret(24).map((k) => {
      const s = k % 2 ? 1 : -1, z = -7.5 + Math.floor(k / 2) * 0.8;
      return <Gundukan key={'s' + k} p={[s * (6.75 + acak(k) * 0.2), -0.02, z]} s={[0.38, 0.13 + acak(k + 9) * 0.18, 0.55]} i={k + 2} />;
    })}
    {[[-7.3, -6.8, 0.3], [7.2, -4.6, 0.36], [-7.6, -1.4, 0.45], [7.5, 0.3, 0.3], [5.7, 2.7, 0.24], [-5.4, 2.6, 0.3], [-7.1, 1.9, 0.18], [4.9, 3.4, 0.13], [-2.1, -8.9, 0.28], [3.4, -9.3, 0.36], [-5.6, -9.6, 0.42]].map(([x, z, s], i) => (
      <Batu key={i} p={[x, tinggiMedan(x, z) - 0.04, z]} s={s} i={i + 3} />
    ))}
    {[-6.1, -3.9, -1.6, 1.6, 3.9, 6.1].map((x, k) => <Tongkat key={x} p={[x, tinggiMedan(x, -8.55), -8.55]} i={k} />)}
    {/* batu & tongkat di lereng kiri */}
    {deret(60).map((k) => {
      const x = -7.6 - acak(k + 700) * 9, z = -9 + acak(k + 710) * 11;
      return <Batu key={'l' + k} p={[x, tinggiMedan(x, z) - 0.05, z]} s={0.06 + acak(k + 720) * acak(k) * 0.35} i={k} />;
    })}
    {deret(40).map((k) => {
      const x = (acak(k + 730) - 0.5) * 18, z = -8.45 - acak(k + 740) * 0.9;   // hanya di bibir teras (di bawahnya tak terlihat)
      return <Batu key={'t' + k} p={[x, tinggiMedan(x, z) - 0.06, z]} s={0.05 + acak(k + 750) * 0.2} i={k + 1} />;
    })}
  </group>
));

/* =====================================================================
 *  RUSA SVALBARD (mengais salju di sudut kiri depan)
 * ===================================================================== */
const Rusa = ({ p, frame, rot = 0.4 }) => {
  const kais = Math.sin(frame / 20) * 0.16;
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.5, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.22, 0.45, 8, 18]} /><M c="#8b8078" r={1} /></mesh>
      <Bola p={[0.02, 0.43, 0]} rad={0.2} scale={[1.7, 0.8, 1.02]} c="#b9b2aa" />
      <Bola p={[-0.46, 0.54, 0]} rad={0.13} scale={[0.7, 1, 1]} c="#d8d5ce" />
      {[-0.28, 0.27].map((x) => [-0.12, 0.12].map((z) => (
        <group key={x + '' + z} position={[x, 0, z]}>
          <S p={[0, 0.22, 0]} rt={0.055} rb={0.033} h={0.36} c="#6d625b" />
          <S p={[0.008, 0.028, 0]} rt={0.036} rb={0.05} h={0.055} c="#2e2a2a" />
        </group>
      )))}
      <group position={[0.4, 0.58, 0]} rotation={[0, 0, -0.35 + kais]}>
        <S p={[0.1, 0.03, 0]} rt={0.08} rb={0.12} h={0.28} rot={[0, 0, -1.1]} c="#c4bdb4" />
        <Bola p={[0.27, 0.1, 0]} rad={0.1} scale={[1.35, 0.95, 0.85]} c="#8b8078" />
        <Bola p={[0.39, 0.07, 0]} rad={0.055} scale={[1.2, 0.8, 0.9]} c="#d5d0c8" />
        <Bola p={[0.455, 0.075, 0]} rad={0.022} c="#26232a" />
        {[-1, 1].map((s) => (
          <group key={s}>
            <Bola p={[0.32, 0.13, s * 0.075]} rad={0.013} c="#17151a" />
            <mesh position={[0.2, 0.18, s * 0.075]} rotation={[s * 0.6, 0, 0.4]}><coneGeometry args={[0.03, 0.1, 8]} /><M c="#7d726a" /></mesh>
            <Batang a={[0.24, 0.17, s * 0.04]} b={[0.18, 0.38, s * 0.13]} t={0.014} c="#cbb894" />
            <Batang a={[0.18, 0.38, s * 0.13]} b={[0.3, 0.5, s * 0.17]} t={0.011} c="#cbb894" />
            <Batang a={[0.2, 0.32, s * 0.11]} b={[0.33, 0.35, s * 0.12]} t={0.009} c="#bda982" />
            <Batang a={[0.19, 0.38, s * 0.13]} b={[0.1, 0.49, s * 0.18]} t={0.009} c="#bda982" />
          </group>
        ))}
      </group>
    </group>
  );
};

/* =====================================================================
 *  KOTA DI LEMBAH
 * ===================================================================== */
const prisma = (w, h) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  return s;
};
const RumahJauh = ({ x, z, i, W = 1.5, H = 0.95, D = 0.95, warna, rot = 0 }) => {
  const y = lembah(z);
  const atap = H * 0.5;
  const geo = useMemo(() => new THREE.ExtrudeGeometry(prisma(W, atap), { depth: D, bevelEnabled: false }), [W, atap, D]);
  const c = warna || CAT[i % CAT.length];
  const sudut = Math.atan2(atap, W / 2), sisi = Math.hypot(atap, W / 2) + 0.1;
  const nJ = Math.max(2, Math.round(W / 0.45));
  const y0 = 0.22;
  return (
    <group position={[x, y, z]} rotation={[0, rot + (acak(i + 61) - 0.5) * 0.5, 0]} scale={0.72}>
      {deret(4).map((k) => <B key={'t' + k} p={[-W / 2 + 0.1 + k * (W - 0.2) / 3, y0 / 2, D / 2 - 0.08]} s={[0.08, y0 + 0.1, 0.08]} c={KAYU[3]} />)}
      <B p={[0, y0 + H / 2, 0]} s={[W, H, D]} c={c} />
      <B p={[0, y0 + 0.03, 0]} s={[W + 0.06, 0.07, D + 0.06]} c={KAYU[1]} />
      {[-1, 1].map((s) => <B key={s} p={[s * W / 2, y0 + H / 2, D / 2]} s={[0.06, H, 0.06]} c={PUTIH[1]} />)}
      <mesh geometry={geo} position={[0, y0 + H, -D / 2]}><M c={c} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * W / 4, y0 + H + atap / 2 + 0.03, 0]} rotation={[0, 0, -s * sudut]}>
          <B p={[0, 0, 0]} s={[sisi, 0.05, D + 0.14]} c={BESI[2]} />
          <B p={[0, 0.06, 0]} s={[sisi - 0.05, 0.08, D + 0.1]} c={SALJU[s > 0 ? 3 : 1]} />
          <B p={[0, 0, D / 2 + 0.08]} s={[sisi, 0.07, 0.03]} c={PUTIH[0]} />
        </group>
      ))}
      {deret(nJ).map((k) => {
        const nyala = acak(i * 17 + k) > 0.28;
        const xx = -W / 2 + (k + 0.5) * W / nJ;
        return (
          <group key={'j' + k} position={[xx, y0 + H * 0.56, D / 2 + 0.01]}>
            <B p={[0, 0, 0]} s={[0.24, 0.3, 0.02]} c={PUTIH[0]} />
            <B p={[0, 0, 0.014]} s={[0.19, 0.25, 0.012]} c={nyala ? '#ffe0a0' : '#17233c'} e={nyala ? '#ffac3c' : undefined}
              ei={1.7 + Math.sin(i * 3 + k) * 0.3} />
            <B p={[0, 0, 0.024]} s={[0.018, 0.24, 0.006]} c={PUTIH[2]} />
            <B p={[0, 0.02, 0.024]} s={[0.18, 0.018, 0.006]} c={PUTIH[2]} />
            <B p={[0, -0.17, 0.03]} s={[0.27, 0.04, 0.06]} c={SALJU[3]} />
          </group>
        );
      })}
      <B p={[0, y0 + H + atap * 0.36, D / 2 + 0.015]} s={[0.17, 0.15, 0.02]} c="#ffd488" e="#c7822a" />
      {[-1, 1].map((s) => <B key={'sj' + s} p={[s * (W / 2 + 0.008), y0 + H * 0.55, 0]} s={[0.016, 0.24, 0.22]} c="#ffd488" e="#b97724" />)}
      <B p={[W * 0.22, y0 + H + atap * 0.75, -D * 0.12]} s={[0.15, 0.36, 0.15]} c={KARAT[2]} />
      <B p={[W * 0.22, y0 + H + atap * 0.75 + 0.2, -D * 0.12]} s={[0.2, 0.05, 0.2]} c={SALJU[1]} />
      <Gundukan p={[0, 0, D / 2]} s={[W * 0.62, 0.12, 0.32]} i={i} />
    </group>
  );
};

const RUMAH = [
  // baris depan (lebih rendah)
  ...[-13, -10.7, -8.3, -6.1, -3.5, -1.2, 1.3, 3.6, 6.2, 8.6].map((x, i) => ({ x: x * 0.92 + (acak(i) - 0.5) * 0.7, z: -21.4 - acak(i + 3) * 2.2, i, W: 1.4 + acak(i + 5) * 0.6, H: 0.85 + acak(i + 7) * 0.25 })),
  ...[-14.5, -11.8, -9.2, -4.8, -2.4, 0.3, 2.5, 5.2, 7.5, 10.2].map((x, i) => ({ x: x * 0.92 + (acak(i + 20) - 0.5) * 0.7, z: -25.8 - acak(i + 23) * 2.2, i: i + 11, W: 1.5 + acak(i + 25) * 0.7, H: 0.95 + acak(i + 27) * 0.3 })),
  ...[-13.2, -10.2, -7.6, -5.2, -0.8, 1.9, 4.2, 6.8, 9.3].map((x, i) => ({ x: x * 0.92 + (acak(i + 40) - 0.5) * 0.7, z: -30 - acak(i + 43) * 2.4, i: i + 23, W: 1.45 + acak(i + 45) * 0.8, H: 0.9 + acak(i + 47) * 0.3 })),
];

const Gereja = React.memo(() => {
  const z = -27.6, x = -3.2;
  const atap = useMemo(() => new THREE.ExtrudeGeometry(prisma(1.6, 0.75), { depth: 1.3, bevelEnabled: false }), []);
  return (
    <group position={[x, lembah(z), z]} scale={0.8}>
      <B p={[0, 0.75, 0]} s={[1.6, 1.2, 1.3]} c="#7c3b30" />
      <mesh geometry={atap} position={[0, 1.35, -0.65]}><M c="#7c3b30" /></mesh>
      {[-1, 1].map((s) => <B key={s} p={[s * 0.42, 1.76, 0]} s={[1.14, 0.1, 1.44]} rot={[0, 0, -s * 0.753]} c={SALJU[s > 0 ? 3 : 1]} />)}
      <B p={[1.1, 1.25, 0.1]} s={[0.62, 2.3, 0.62]} c="#8a4436" />
      <B p={[1.1, 2.45, 0.1]} s={[0.74, 0.1, 0.74]} c={PUTIH[1]} />
      <mesh position={[1.1, 3.05, 0.1]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.48, 1.1, 4]} /><M c="#2c3a4c" /></mesh>
      <B p={[1.1, 3.78, 0.1]} s={[0.05, 0.4, 0.05]} c={PUTIH[2]} e="#6a6a60" />
      <B p={[1.1, 3.84, 0.1]} s={[0.24, 0.05, 0.05]} c={PUTIH[2]} e="#6a6a60" />
      <Bola p={[1.1, 2.0, 0.43]} rad={0.15} scale={[1, 1, 0.2]} c="#ffe0a0" e="#d99530" />
      {[-0.52, -0.1, 0.32].map((xx) => (
        <group key={xx} position={[xx, 0.82, 0.665]}>
          <B p={[0, 0, 0]} s={[0.22, 0.52, 0.02]} c={PUTIH[0]} />
          <B p={[0, 0, 0.016]} s={[0.15, 0.45, 0.012]} c="#ffd488" e="#e29a34" />
          <Bola p={[0, 0.25, 0.012]} rad={0.09} scale={[1, 1, 0.15]} c="#ffd488" e="#e29a34" />
          <B p={[0, 0, 0.026]} s={[0.018, 0.48, 0.006]} c={PUTIH[2]} />
        </group>
      ))}
      <B p={[1.1, 0.5, 0.42]} s={[0.3, 0.72, 0.03]} c="#3a2a24" />
      <Gundukan p={[0.3, 0, 0.7]} s={[1.4, 0.14, 0.45]} i={1} />
    </group>
  );
});

const LampuKota = ({ x, z, frame, i }) => {
  const k = 1 + Math.sin(frame * 0.19 + i * 1.7) * 0.07;
  return (
    <group position={[x, lembah(z), z]} scale={0.8}>
      <S p={[0, 0.55, 0]} rt={0.025} h={1.1} c={BESI[2]} seg={6} />
      <Bola p={[0, 1.14, 0]} rad={0.07} c="#ffe6a8" e="#ffaa30" ei={1.6 * k} seg={10} />
      <Bola p={[0, 1.14, 0]} rad={0.19 * k} c="#000000" e="#ffae3a" op={0.18} seg={12} />
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={KHUSUS}>
        <circleGeometry args={[0.55, 20]} /><M c="#000000" e="#ffa63a" op={0.15} />
      </mesh>
    </group>
  );
};

const Asap = ({ p, frame, seed, s = 1 }) => (
  <group position={p} scale={s}>
    {deret(8).map((k) => {
      const t = (frame / 100 + k / 8 + acak(seed)) % 1;
      return (
        <mesh key={k} position={[t * t * 1.3 + Math.sin(t * 7 + k) * 0.06, t * 1.3, Math.cos(t * 5 + k) * 0.07]} userData={KHUSUS}>
          <sphereGeometry args={[0.07 + t * 0.22, 10, 8]} />
          <meshLambertMaterial color="#b4c0dc" emissive="#3c4868" transparent opacity={0.34 * (1 - t) * Math.min(1, t * 6)} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/* pipa utilitas berinsulasi di atas tanah */
const Pipa = React.memo(() => (
  <group>
    {deret(30).map((k) => {
      const x = -15 + k, z = -24.5 + Math.sin(k * 0.5) * 0.18, z1 = -24.5 + Math.sin((k + 1) * 0.5) * 0.18;
      const y = lembah(z) + 0.38;
      return (
        <group key={k}>
          <Batang a={[x, y, z]} b={[x + 1, y, z1]} t={0.085} c={k % 3 ? '#7c8496' : '#8c93a3'} m={0.5} r={0.5} />
          <Batang a={[x, y + 0.085, z]} b={[x + 1, y + 0.085, z1]} t={0.025} c={SALJU[k % 5]} />
          <S p={[x, y, z]} rt={0.105} h={0.07} rot={[0, 0, Math.PI / 2]} c={BESI[1]} m={0.6} />
          <B p={[x, y - 0.28, z]} s={[0.07, 0.46, 0.07]} c={KAYU[k % 5]} />
          <B p={[x, y - 0.1, z]} s={[0.1, 0.05, 0.28]} c={KAYU[3]} />
        </group>
      );
    })}
  </group>
));

const Pembangkit = React.memo(() => {
  const x = 12, z = -27;
  return (
    <group position={[x, lembah(z), z]} scale={0.78}>
      <B p={[0, 0.8, 0]} s={[3.0, 1.6, 1.5]} c="#4a5268" />
      <B p={[0, 1.66, 0]} s={[3.1, 0.14, 1.6]} c={SALJU[1]} />
      <B p={[-0.8, 2.0, 0]} s={[1.2, 0.6, 1.2]} c="#566078" />
      <B p={[-0.8, 2.36, 0]} s={[1.3, 0.12, 1.3]} c={SALJU[3]} />
      {deret(12).map((k) => <B key={k} p={[-1.38 + k * 0.25, 0.8, 0.76]} s={[0.04, 1.58, 0.03]} c="#3c4358" />)}
      {deret(14).map((k) => {
        const nyala = acak(k + 900) > 0.3;
        return <B key={'j' + k} p={[-1.26 + (k % 7) * 0.42, 0.6 + Math.floor(k / 7) * 0.55, 0.79]} s={[0.2, 0.22, 0.02]} c={nyala ? '#ffdc96' : '#16203a'} e={nyala ? '#cf8c30' : undefined} />;
      })}
      <S p={[0.9, 2.9, -0.2]} rt={0.18} rb={0.25} h={2.7} c="#6c6a74" seg={20} />
      {[2.4, 3.3, 4.2].map((y) => <S key={y} p={[0.9, y, -0.2]} rt={0.225} h={0.09} c="#8a3a30" seg={20} />)}
      <Bola p={[0.9, 4.32, 0.02]} rad={0.06} c="#ff6a5a" e="#e02a1a" ei={1.5} />
    </group>
  );
});

/* rangka kayu kereta gantung batu bara */
const Bukk = ({ p, h = 2.4 }) => {
  const kaki = (sx, sz, t) => [sx * campur(h * 0.3, h * 0.1, t), h * t, sz * campur(h * 0.24, h * 0.1, t)];
  const sudut = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  return (
    <group position={p}>
      {sudut.map(([sx, sz], k) => <Batang key={k} a={kaki(sx, sz, -0.1)} b={kaki(sx, sz, 1)} t={0.05} c={LAPUK[k]} kotak />)}
      {[0.33, 0.66, 1].map((t, j) => sudut.map(([sx, sz], k) => {
        const [nx, nz] = sudut[(k + 1) % 4];
        return (
          <group key={j + '-' + k}>
            <Batang a={kaki(sx, sz, t)} b={kaki(nx, nz, t)} t={0.028} c={LAPUK[(j + k) % 5]} kotak />
            <Batang a={kaki(sx, sz, t - 0.33)} b={kaki(nx, nz, t)} t={0.018} c={LAPUK[(j + k + 2) % 5]} kotak />
          </group>
        );
      }))}
      <B p={[0, h + 0.07, 0]} s={[h * 0.46, 0.09, 0.12]} c={LAPUK[1]} />
      <B p={[0, h + 0.14, 0]} s={[h * 0.44, 0.05, 0.13]} c={SALJU[1]} />
      {[-1, 1].map((s) => <Cincin key={s} p={[s * h * 0.2, h - 0.03, 0]} R={0.07} t={0.018} c={KARAT[0]} m={0.6} r={0.6} />)}
    </group>
  );
};
const BUKK = [[-8.1, -11, 3.3], [-9.8, -18.5, 4.4], [8.5, -11.6, 3.0]];
const KeretaGantung = React.memo(() => {
  const puncak = BUKK.map(([x, z, h]) => [x, tinggiMedan(x, z) + h - 0.05, z]);
  const jalur = [[-17, tinggiMedan(-17, -9) + 2.8, -9], puncak[0], puncak[1], [-6.5, lembah(-23) + 1.6, -23]];
  return (
    <group>
      {BUKK.map(([x, z, h], i) => <Bukk key={i} p={[x, tinggiMedan(x, z), z]} h={h} />)}
      {[-1, 1].map((s) => deret(jalur.length - 1).map((k) => {
        const a = jalur[k], b = jalur[k + 1];
        return <Batang key={s + '' + k} a={[a[0] + s * 0.45, a[1], a[2]]} b={[b[0] + s * 0.45, b[1], b[2]]} t={0.012} c="#222838" ud={TANPA_GARIS} />;
      }))}
      {/* gerobak batu bara tua tergantung */}
      {[[-12.55, -10], [-8.95, -14.75]].map(([x, z], i) => {
        const y = (i ? (puncak[0][1] + puncak[1][1]) / 2 : (jalur[0][1] + puncak[0][1]) / 2);
        return (
          <group key={i} position={[x + 0.45, y, z]}>
            <Batang a={[0, 0, 0]} b={[0, -0.34, 0]} t={0.014} c={BESI[0]} />
            <S p={[0, -0.46, 0]} rt={0.18} rb={0.12} h={0.24} c={KARAT[i]} seg={10} />
            <Bola p={[0, -0.34, 0]} rad={0.15} scale={[1, 0.4, 1]} c={SALJU[1]} />
          </group>
        );
      })}
    </group>
  );
});

const Fjord = React.memo(() => (
  <group>
    {deret(34).map((k) => {
      const x = 11 + acak(k + 300) * 14, z = -19 - acak(k + 310) * 13;
      return (
        <mesh key={k} position={[x, lembah(z) + 0.28, z]} rotation={[0, acak(k) * 3, 0]} scale={[1, 1, 0.65]} userData={TANPA_GARIS}>
          <cylinderGeometry args={[0.35 + acak(k + 1) * 0.7, 0.4 + acak(k + 1) * 0.7, 0.1, 6]} /><M c={k % 4 === 0 ? '#2a4a72' : SALJU[k % 5]} r={k % 4 === 0 ? 0.25 : 0.7} />
        </mesh>
      );
    })}
  </group>
));

const KotaStatis = React.memo(() => (
  <group>
    {RUMAH.map((r) => <RumahJauh key={r.i} {...r} />)}
    <Gereja />
    <Pipa />
    <Pembangkit />
    <Fjord />
    {/* jalan kota + gudang panjang */}
    {[-22.8, -27.4].map((z) => deret(34).map((k) => (
      <B key={z + '-' + k} p={[-17 + k, lembah(z) + 0.14, z]} s={[1.02, 0.06, 0.8]} c={k % 3 ? '#647298' : '#6e7ca2'} ud={TANPA_GARIS} />
    )))}
    <RumahJauh x={-17.2} z={-23.4} i={70} W={2.8} H={0.9} D={1.1} warna="#5d6a7e" />
    <RumahJauh x={13.2} z={-21.8} i={71} W={2.2} H={0.8} D={1.0} warna="#8d6a46" />
    <RumahJauh x={-15.8} z={-31} i={72} W={2.4} H={1.0} warna="#47745a" />
    {/* tumpukan salju & batu di lembah */}
    {deret(90).map((k) => {
      const x = (acak(k + 400) - 0.5) * 34, z = -17.5 - acak(k + 410) * 16;
      return <Gundukan key={'g' + k} p={[x, lembah(z) - 0.03, z]} s={[0.3 + acak(k) * 0.7, 0.08 + acak(k + 1) * 0.14, 0.3 + acak(k + 2) * 0.35]} i={k} />;
    })}
  </group>
));

const Kota = ({ frame }) => (
  <group>
    <KotaStatis />
    {RUMAH.filter((r) => r.i % 3 === 0).map((r) => {
      const atap = r.H * 0.5;
      return <Asap key={r.i} p={[r.x + r.W * 0.16, lembah(r.z) + (0.22 + r.H + atap * 0.75 + 0.3) * 0.72, r.z - 0.08]} frame={frame} seed={r.i} s={0.7} />;
    })}
    <Asap p={[12.7, lembah(-27) + 3.4, -27.15]} frame={frame} seed={99} s={1.4} />
    {[-12, -7.2, -2.4, 2.4, 7.2, 11].map((x, i) => <LampuKota key={'a' + i} x={x} z={-22.8} frame={frame} i={i} />)}
    {[-9.6, -6, 0.6, 5.4, 9.8].map((x, i) => <LampuKota key={'b' + i} x={x} z={-27.4} frame={frame} i={i + 9} />)}
  </group>
);

/* kereta luncur kayu berisi ranting cemara */
const KeretaLuncur = React.memo(() => (
  <group position={[-4.5, 0, 2.1]} rotation={[0, 0.5, 0]}>
    {[-0.27, 0.27].map((z) => (
      <group key={z} position={[0, 0, z]}>
        <B p={[0, 0.045, 0]} s={[1.25, 0.04, 0.05]} c={BESI[3]} m={0.7} r={0.4} />
        <Cincin p={[0.62, 0.165, 0]} R={0.12} t={0.022} c={BESI[3]} m={0.7} arc={Math.PI} rot={[0, 0, -Math.PI / 2]} />
        {[-0.45, 0, 0.42].map((x) => <B key={x} p={[x, 0.15, 0]} s={[0.05, 0.2, 0.045]} c={KAYU[3]} />)}
        <B p={[0, 0.27, 0]} s={[1.18, 0.05, 0.06]} c={KAYU[2]} />
      </group>
    ))}
    {deret(7).map((k) => <B key={k} p={[-0.49 + k * 0.163, 0.31, 0]} s={[0.14, 0.03, 0.66]} c={KAYU[k % 5]} />)}
    {deret(46).map((k) => (
      <mesh key={'c' + k} position={[-0.35 + acak(k + 1) * 0.65, 0.35 + acak(k + 2) * 0.09, (acak(k + 3) - 0.5) * 0.46]}
        rotation={[acak(k) - 0.5, acak(k + 4) * 3, 1.45]}>
        <coneGeometry args={[0.035, 0.24, 6]} /><M c={['#35604a', '#2a4a3a', '#416b50'][k % 3]} />
      </mesh>
    ))}
    <Cincin p={[0.92, 0.04, 0]} R={0.22} t={0.012} c="#b59b72" rot={[Math.PI / 2, 0, 0]} scale={[1.3, 0.8, 1]} />
    <Gundukan p={[-0.45, 0.32, 0.05]} s={[0.15, 0.09, 0.26]} i={3} />
  </group>
));

const Drum = React.memo(() => (
  <group position={[4.85, 0, 2.2]}>
    <S p={[0, 0.34, 0]} rt={0.26} h={0.68} c="#3f5c74" m={0.55} r={0.55} seg={32} />
    {[0.03, 0.23, 0.46, 0.67].map((y) => <Cincin key={y} p={[0, y, 0]} R={0.262} t={0.015} c={BESI[3]} m={0.7} r={0.45} rot={[Math.PI / 2, 0, 0]} />)}
    {deret(9).map((k) => {
      const a = -1.1 + k * 0.27;
      return <B key={k} p={[Math.sin(a) * 0.262, 0.1 + acak(k) * 0.12, Math.cos(a) * 0.262]} rot={[0, a, 0]} s={[0.04 + acak(k + 1) * 0.05, 0.05 + acak(k + 2) * 0.1, 0.006]} c={KARAT[k % 3]} />;
    })}
    <S p={[0.1, 0.69, 0.07]} rt={0.045} h={0.03} c={BESI[1]} m={0.8} />
    <Bola p={[-0.03, 0.68, -0.02]} rad={0.24} scale={[1, 0.35, 1]} c={SALJU[3]} ud={TANPA_GARIS} />
    <Gundukan p={[0, 0, 0]} s={[0.4, 0.12, 0.4]} i={2} />
  </group>
));

/* =====================================================================
 *  SALJU TURUN
 * ===================================================================== */
const SaljuTurun = ({ frame }) => (
  <group>
    {deret(260).map((k) => {
      const laju = 0.011 + acak(k + 1) * 0.012;
      const y = 6.5 - ((frame * laju + acak(k + 2) * 7) % 6.8);
      const x = (acak(k + 3) - 0.5) * 17 + Math.sin(frame / 28 + k) * 0.16;
      const z = -14 + acak(k + 4) * 18;
      return (
        <mesh key={k} position={[x, y, z]} userData={KHUSUS}>
          <sphereGeometry args={[0.009 + acak(k + 5) * 0.012, 6, 4]} />
          <meshBasicMaterial color="#e6eeff" transparent opacity={0.8} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/* =====================================================================
 *  ADEGAN
 * ===================================================================== */
export default function PemakamanLongyearbyen({ frame = 0 }) {
  return (
    <group>
      <Medan />

      {/* lapis tengah: pemakaman */}
      <SemuaSalib />
      <SemuaPagar />
      <DetailTanah />
      <Lentera p={[-1.8, 0.02, -1.95]} frame={frame} i={1} terang />
      <Lentera p={[2.9 + 0.28, 0.02, -3.4]} frame={frame} i={2} terang />
      <Lentera p={[-3.05, 0.02, -4.85]} frame={frame} i={3} />
      <Lentera p={[1.12, 0.02, -6.15]} frame={frame} i={4} />
      <Lentera p={[4.35, 0.02, -2.05]} frame={frame} i={5} />
      {/* lentera tergantung pada siku besi di tiang pintu */}
      <Batang a={[-0.75, 1.1, -7.74]} b={[-0.75, 1.1, -7.5]} t={0.016} c={BESI[0]} />
      <Batang a={[-0.75, 0.92, -7.74]} b={[-0.75, 1.1, -7.58]} t={0.012} c={BESI[1]} />
      <Cincin p={[-0.75, 1.085, -7.52]} R={0.022} t={0.006} c={BESI[3]} m={0.7} />
      <Lentera p={[-0.75, 0.81, -7.52]} frame={frame} i={6} s={0.75} gantung />
      <Karangan p={[2.9, 0.24, -2.18]} rot={[-0.25, 0, 0]} frame={frame} i={3} />
      <Karangan p={[-4.05, 0.24, -2.18]} rot={[-0.3, 0.1, 0]} frame={frame} i={8} />
      <Karangan p={[-2.2, 0.24, -3.55]} rot={[-0.25, 0, 0]} frame={frame} i={12} />
      <Bunga p={[-1.62, 0.03, -2.1]} i={2} />
      <Bunga p={[3.1, 0.03, -2.1]} i={5} />
      <Bunga p={[1.28, 0.03, -3.55]} i={7} />
      <Bunga p={[-0.75, 0.03, -4.9]} i={9} />
      <Bunga p={[5.35, 0.03, -3.55]} i={4} />

      {/* lapis depan: tepi kiri & kanan */}
      <BatuPeringatan />
      <Lentera p={[-2.58, 0.02, -0.88]} frame={frame} i={7} s={0.9} />
      <PapanNama />
      <Bangku />
      <Sekop />
      <PetiPerkakas />
      <RambuBeruang />
      <Lentera p={[4.5, 0.02, 0.55]} frame={frame} i={8} s={1.15} />

      <Rusa p={[-3.5, -0.02, 3.7]} rot={0.35} frame={frame} />
      {/* kelompok batu & rumput di sudut kanan depan */}
      <Batu p={[3.5, -0.03, 3.9]} s={0.22} i={5} />
      <Batu p={[3.9, -0.03, 3.65]} s={0.12} i={8} />
      <Rumput p={[3.2, 0, 4.05]} i={31} s={1.3} />
      <Rumput p={[4.1, 0, 4.1]} i={47} />
      <Tongkat p={[3.85, 0, 3.3]} i={9} />

      {/* lapis belakang: lembah & kota */}
      <KeretaGantung />
      <KeretaLuncur />
      <Drum />
      <Kota frame={frame} />

      <SaljuTurun frame={frame} />
    </group>
  );
}
