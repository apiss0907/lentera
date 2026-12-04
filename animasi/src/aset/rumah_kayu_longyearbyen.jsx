import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Rumah kayu panggung khas Longyearbyen ("spisshus", Svalbard).
 *
 * Acuan nyata:
 *  - dua lantai + loteng, panjang ±8 m (termasuk teras), lebar ±4,8 m, puncak ±7 m
 *  - kulit dinding papan tegak bercat (tømmermannskledning: papan + bilah penutup sambungan)
 *  - lis sudut, lis antar-lantai, kusen & palang jendela putih
 *  - atap pelana tertutup salju tebal, penahan salju, cerobong, pipa ventilasi, es gantung
 *  - berdiri di tiang pancang kayu karena tanah beku abadi (permafrost), pipa utilitas berinsulasi
 *  - tanduk rusa di atas pintu, ski, sekop salju, kereta luncur, drum bahan bakar
 *
 * Depan (pintu + teras) menghadap +X; tangga teras turun ke arah +Z.
 * Gerak (dari frame): asap cerobong, kerlip jendela & lampu, tirai bergoyang, ekor kucing,
 * bendera panji berkibar, tetes air dari es, serpihan salju tertiup dari atap.
 *
 * props.warna: 'merah' | 'kuning' | 'biru' | 'hijau' | kode hex.
 */
export const meta = {
  nama: 'rumah_kayu_longyearbyen',
  jenis: 'properti',
  keterangan: 'rumah kayu panggung dua lantai khas Longyearbyen: papan tegak, atap pelana bersalju, jendela putih menyala, tiang di tanah beku (merah/kuning/biru/hijau)',
  ukuran: 8,
};

/* ================= util ================= */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const deret = (n) => Array.from({ length: n }, (_, i) => i);
const pilih = (arr, i) => arr[Math.floor(acak(i) * arr.length) % arr.length];
const TANPA_GARIS = { garisTipis: 0 };
const KHUSUS = { garisTipis: 0, tetapMaterial: true };

/* ================= ukuran rumah (meter) ================= */
const X0 = -3.75;            // dinding belakang (gevel -X)
const X1 = 2.85;             // dinding depan (gevel +X, pintu)
const CX = (X0 + X1) / 2;
const PJ = X1 - X0;
const LB = 2.4;              // setengah lebar
const YB = 1.05;             // dasar dinding
const YA = 4.7;              // ujung atas dinding
const NAIK = 1.95;           // tinggi segitiga gevel
const SUDUT = Math.atan(NAIK / LB);
const TN = Math.tan(SUDUT);
const OZ = 0.38;            // tritisan samping
const OX = 0.34;             // tritisan gevel
const YP = YA + NAIK + 0.05; // puncak dek atap
const PANJANG_MIRING = (LB + OZ) / Math.cos(SUDUT);

/* ================= warna ================= */
const CAT = {
  merah: ['#9c3b2b', '#8f3426', '#a64331', '#842f23', '#ac4b36'],
  kuning: ['#cda954', '#c19d4b', '#d6b562', '#b59244', '#d1ae5d'],
  biru: ['#376290', '#305783', '#40709e', '#2a4d76', '#4876a1'],
  hijau: ['#47775a', '#3e6b4f', '#518463', '#375f46', '#598a69'],
};
const ALIAS = { merah: 'merah', merah_bata: 'merah', 'merah bata': 'merah', kuning: 'kuning', kuning_pudar: 'kuning', 'kuning pudar': 'kuning', biru: 'biru', hijau: 'hijau' };
const palet = (warna) => {
  if (!warna) return CAT.merah;
  const k = ALIAS[String(warna).toLowerCase()];
  if (k) return CAT[k];
  const dasar = new THREE.Color(warna);
  return [0, -0.035, 0.035, -0.065, 0.06].map((d) => '#' + dasar.clone().offsetHSL(0, 0, d).getHexString());
};
const SALJU = ['#e4ecf7', '#d8e3f3', '#eef3fb', '#cfdcef', '#e0e9f6'];
const PUTIH = ['#ece9df', '#e2dfd4', '#f3f0e7', '#d9d5c9'];
const KAYU = ['#7a5a3e', '#66492f', '#8b6a4a', '#533b28', '#857261'];
const KAYU_TUA = ['#4a382c', '#5b4636', '#3b2c23', '#6a5545', '#51423a'];
const BESI = ['#3b4048', '#4d535c', '#2c3036', '#656c76'];
const ATAP = ['#33383f', '#3c424a', '#2b3037', '#454b52'];
const BATA = ['#7d4233', '#8e4d3a', '#6c382c', '#9a5a43', '#745047'];
const KARAT = ['#7a4630', '#8d5636', '#63382a'];
const TANAH = ['#6d6259', '#5c534c', '#7d7167', '#8a8078', '#4f4843'];

/* ================= material & primitif ================= */
const M = ({ c, r = 0.85, m = 0, e }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} />
);
const B = ({ p, s, c, rot, r, m, e, ud }) => (
  <mesh position={p} rotation={rot} userData={ud}>
    <boxGeometry args={s} /><M c={c} r={r} m={m} e={e} />
  </mesh>
);
const S = ({ p, rt, rb, h, c, rot, seg = 16, r, m, e, ud, scale }) => (
  <mesh position={p} rotation={rot} scale={scale} userData={ud}>
    <cylinderGeometry args={[rt, rb ?? rt, h, seg]} /><M c={c} r={r} m={m} e={e} />
  </mesh>
);
const Bola = ({ p, rad, c, scale, rot, seg = 16, r, m, e, ud }) => (
  <mesh position={p} scale={scale} rotation={rot} userData={ud}>
    <sphereGeometry args={[rad, seg, Math.max(8, Math.round(seg * 0.7))]} /><M c={c} r={r} m={m} e={e} />
  </mesh>
);
const Torus = ({ p, rad, t, c, rot, r, m, arc = Math.PI * 2, scale }) => (
  <mesh position={p} rotation={rot} scale={scale}>
    <torusGeometry args={[rad, t, 8, 24, arc]} /><M c={c} r={r} m={m} />
  </mesh>
);
/* batang antara dua titik */
const Batang = ({ a, b, t = 0.03, c, kotak = false, r, m, seg = 8 }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return (
    <mesh position={va.add(vb).multiplyScalar(0.5)} quaternion={q}>
      {kotak ? <boxGeometry args={[t * 2, L, t * 2]} /> : <cylinderGeometry args={[t, t, L, seg]} />}
      <M c={c} r={r} m={m} />
    </mesh>
  );
};
/* pipa / kabel melengkung */
const Pipa = ({ titik, rad, c, r, m, seg = 40 }) => {
  const kurva = useMemo(() => new THREE.CatmullRomCurve3(titik.map((v) => new THREE.Vector3(...v)), false, 'catmullrom', 0.15), [titik]);
  return (
    <mesh>
      <tubeGeometry args={[kurva, seg, rad, 10, false]} /><M c={c} r={r} m={m} />
    </mesh>
  );
};
/* gundukan salju (setengah bola dipipihkan) */
const Gundukan = ({ p, s, i = 0, rot = 0 }) => (
  <mesh position={p} scale={s} rotation={[0, rot, 0]} userData={TANPA_GARIS}>
    <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c={SALJU[i % SALJU.length]} r={0.95} />
  </mesh>
);

/* ---------- huruf balok (tinggi 5, lebar 3) ---------- */
const HURUF = {
  V: '101101101101010', E: '111100110100111', I: '111010010010111',
  2: '110001010100111', 6: '011100110101010', 0: '010101101101010',
};
const Tulisan = ({ teks, p, px = 0.025, c = '#f4f4ee' }) => {
  const lebar = (teks.length * 4 - 1) * px;
  return (
    <group position={p}>
      {teks.split('').map((h, i) => (HURUF[h] || '').split('').map((v, k) => (v === '1' ? (
        <B key={i + '-' + k} p={[-lebar / 2 + (i * 4 + (k % 3) + 0.5) * px, (2 - Math.floor(k / 3)) * px, 0]}
          s={[px, px, 0.008]} c={c} r={0.5} ud={TANPA_GARIS} />
      ) : null)))}
    </group>
  );
};

/* =====================================================================
 *  DINDING: bidang lokal XY menghadap +Z lokal, papan tegak + bilah
 * ===================================================================== */
const atasGevel = (u) => YA + NAIK * Math.max(0, 1 - Math.abs(u) / LB);

const bentukPapan = (u0, u1, y0, f) => {
  const s = new THREE.Shape();
  s.moveTo(u0, y0);
  s.lineTo(u1, y0);
  s.lineTo(u1, f(u1));
  if (u0 < 0 && u1 > 0) s.lineTo(0, f(0));
  s.lineTo(u0, f(u0));
  s.closePath();
  return s;
};

const Papan = ({ lebar, gevel, cat, seed }) => {
  const n = Math.round(lebar / 0.2);
  const w = lebar / n;
  const f = gevel ? atasGevel : () => YA;
  return (
    <group>
      {deret(n).map((i) => {
        const u0 = -lebar / 2 + i * w, u1 = u0 + w;
        const dalam = 0.03 + acak(seed + i * 3) * 0.007;
        const warna = pilih(cat, seed + i * 7);
        return (
          <mesh key={i}>
            <extrudeGeometry args={[bentukPapan(u0 + 0.006, u1 - 0.006, YB - 0.04 - acak(seed + i) * 0.035, f), { depth: dalam, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 1 }]} />
            <M c={warna} r={0.82} />
          </mesh>
        );
      })}
      {/* bilah penutup sambungan */}
      {deret(n - 1).map((i) => {
        const u = -lebar / 2 + (i + 1) * w;
        const atas = f(u) - 0.05;
        return <B key={'b' + i} p={[u, (YB + atas) / 2, 0.047]} s={[0.055, atas - YB, 0.026]} c={pilih(cat, seed + i * 11 + 5)} r={0.8} />;
      })}
      {/* paku di baris bawah, tengah, atas */}
      {deret(n - 1).map((i) => {
        const u = -lebar / 2 + (i + 1) * w;
        return [YB + 0.2, 2.9, 3.15, YA - 0.22].map((y, k) => (
          <Bola key={i + '-' + k} p={[u, y + (acak(i * 5 + k) - 0.5) * 0.03, 0.061]} rad={0.008} seg={8} c="#2f2a28" r={0.45} m={0.6} />
        ));
      })}
      {/* serat, mata kayu, cat mengelupas */}
      {deret(Math.round(lebar * 9)).map((i) => {
        const j = Math.floor(acak(seed + i * 17) * n);
        const u = -lebar / 2 + (j + 0.28 + acak(seed + i * 19) * 0.3) * w;
        const y = YB + 0.15 + acak(seed + i * 23) * (YA - YB - 0.4);
        const jenis = i % 5;
        if (jenis === 0) return <Bola key={'s' + i} p={[u, y, 0.038]} rad={0.022} seg={10} scale={[0.8, 1.4, 0.25]} c="#4a2e22" r={0.9} ud={TANPA_GARIS} />;
        if (jenis === 1) return <B key={'s' + i} p={[u, y, 0.04]} s={[0.022 + acak(i) * 0.025, 0.05 + acak(i + 2) * 0.09, 0.004]} rot={[0, 0, (acak(i + 4) - 0.5) * 0.2]} c={KAYU[4]} r={0.95} ud={TANPA_GARIS} />;
        return <B key={'s' + i} p={[u, y, 0.039]} s={[0.006, 0.18 + acak(i + 9) * 0.45, 0.003]} c={cat[3]} r={0.95} ud={TANPA_GARIS} />;
      })}
      {/* ujung bawah papan lapuk + embun beku */}
      {deret(n).map((i) => (
        <B key={'f' + i} p={[-lebar / 2 + (i + 0.5) * w, YB + 0.035 + acak(seed + i * 31) * 0.03, 0.04]}
          s={[w * 0.6, 0.02 + acak(seed + i * 37) * 0.06, 0.004]} c={i % 3 ? cat[3] : '#b9c3d3'} r={0.95} ud={TANPA_GARIS} />
      ))}
    </group>
  );
};

/* ---------- jendela putih bercahaya ---------- */
const Jendela = ({ u, y, w = 0.8, h = 0.95, frame, i, malam, kucing, tanaman, lampu }) => {
  const kerlip = 1 + Math.sin(frame * 0.11 + i * 2.7) * 0.035 + Math.sin(frame * 0.27 + i) * 0.02;
  const dasar = new THREE.Color(i % 4 === 1 ? '#ffbd52' : i % 4 === 3 ? '#ffd27a' : '#ffc862');
  const nyala = '#' + dasar.clone().multiplyScalar((malam ? 0.95 : 0.7) * kerlip).getHexString();
  const goyang = Math.sin(frame / 22 + i * 1.9) * 0.012;
  const tirai = ['#c9694f', '#e8dcc0', '#7d93a8', '#d9a24a'][i % 4];
  return (
    <group position={[u, y, 0.05]}>
      {/* papan alas kusen */}
      <B p={[0, 0, 0.006]} s={[w + 0.18, h + 0.18, 0.025]} c={PUTIH[1]} r={0.7} />
      {/* kaca menyala + cahaya lebih terang di tengah */}
      <B p={[0, 0, 0.024]} s={[w - 0.04, h - 0.04, 0.014]} c="#7a5620" e={nyala} r={0.25} ud={TANPA_GARIS} />
      {/* ruang dalam: dinding, rak buku, lampu gantung */}
      <B p={[0, -h * 0.28, 0.0315]} s={[w - 0.08, h * 0.36, 0.002]} c="#6a4318" e="#c9802c" ud={TANPA_GARIS} />
      <B p={[0, -h * 0.1, 0.033]} s={[w - 0.08, 0.018, 0.004]} c="#6b3f1e" e="#3a1d05" ud={TANPA_GARIS} />
      {i % 2 === 0 && deret(7).map((k) => (
        <B key={'bk' + k} p={[-w * 0.2 + k * 0.034, -h * 0.1 + 0.05 + acak(i + k) * 0.012, 0.034]} s={[0.026, 0.08 + acak(i + k) * 0.025, 0.003]}
          c="#3a2418" e={['#6a2414', '#27452f', '#26364f', '#7a5210'][(i + k) % 4]} ud={TANPA_GARIS} />
      ))}
      <group position={[(i % 3 - 1) * w * 0.14, h / 2 - 0.06, 0.036]}>
        <B p={[0, -0.09, 0]} s={[0.008, 0.18, 0.004]} c="#3a2a1a" ud={TANPA_GARIS} />
        <S p={[0, -0.21, 0]} rt={0.03} rb={0.095} h={0.08} c="#8a4a22" e="#7a3408" scale={[1, 1, 0.15]} ud={TANPA_GARIS} />
        <Bola p={[0, -0.262, 0]} rad={0.032} seg={12} scale={[1, 0.8, 0.2]} c="#ffe9b0" e="#fff0c0" ud={TANPA_GARIS} />
      </group>
      {/* tirai berlipat di kiri-kanan + lambrekin */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (w / 2 - 0.1), 0, 0.038]} rotation={[0, 0, s * goyang]}>
          {deret(4).map((k) => (
            <S key={k} p={[s * (0.055 - k * 0.036), k * 0.03, 0]} rt={0.02} rb={0.027} h={h - 0.12 - k * 0.07} seg={10}
              c={tirai} r={0.95} scale={[1, 1, 0.45]} ud={TANPA_GARIS} />
          ))}
          <Torus p={[s * 0.03, -h * 0.12, 0.012]} rad={0.055} t={0.008} c="#8a6a3a" r={0.7} scale={[1, 0.35, 1]} />
        </group>
      ))}
      {deret(6).map((k) => (
        <Bola key={k} p={[-w / 2 + (k + 0.5) * (w / 6), h / 2 - 0.07, 0.044]} rad={w / 11} seg={12} scale={[1, 0.65, 0.2]} c={tirai} r={0.95} ud={TANPA_GARIS} />
      ))}
      {/* isi ruangan: tanaman, lampu meja, kucing */}
      {tanaman && (
        <group position={[-w * 0.17, -h / 2 + 0.07, 0.046]}>
          <S p={[0, 0.045, 0]} rt={0.055} rb={0.04} h={0.09} c="#a85a38" scale={[1, 1, 0.4]} />
          {deret(7).map((k) => (
            <Bola key={k} p={[(acak(i + k * 3) - 0.5) * 0.13, 0.12 + acak(i + k * 5) * 0.09, 0]} rad={0.035} seg={8}
              scale={[0.7, 1.2, 0.3]} rot={[0, 0, (acak(i + k) - 0.5) * 1.6]} c={k % 2 ? '#35603a' : '#4a7a46'} ud={TANPA_GARIS} />
          ))}
        </group>
      )}
      {lampu && (
        <group position={[w * 0.15, -h / 2 + 0.05, 0.046]}>
          <S p={[0, 0.07, 0]} rt={0.01} h={0.14} c="#4a3426" />
          <S p={[0, 0.17, 0]} rt={0.045} rb={0.095} h={0.1} c="#e0903a" e="#a85a14" scale={[1, 1, 0.3]} ud={TANPA_GARIS} />
        </group>
      )}
      {kucing && (
        <group position={[w * 0.14, -h / 2 + 0.06, 0.047]}>
          <Bola p={[0, 0.08, 0]} rad={0.085} scale={[0.9, 1.1, 0.25]} c="#2a2220" ud={TANPA_GARIS} />
          <Bola p={[-0.015, 0.2, 0]} rad={0.055} scale={[1, 0.95, 0.3]} c="#2a2220" ud={TANPA_GARIS} />
          {[-1, 1].map((s) => (
            <mesh key={s} position={[-0.015 + s * 0.033, 0.255, 0]} rotation={[0, 0, -s * 0.3]} scale={[1, 1, 0.35]}>
              <coneGeometry args={[0.022, 0.05, 8]} /><M c="#2a2220" />
            </mesh>
          ))}
          <group position={[0.06, 0.03, 0]} rotation={[0, 0, Math.sin(frame / 9) * 0.35 - 0.9]}>
            <mesh position={[0, 0.08, 0]} userData={TANPA_GARIS}><capsuleGeometry args={[0.012, 0.14, 4, 8]} /><M c="#2a2220" /></mesh>
          </group>
        </group>
      )}
      {/* daun jendela: bingkai & palang putih */}
      {[-1, 1].map((s) => <B key={'v' + s} p={[s * (w / 2 - 0.022), 0, 0.055]} s={[0.045, h, 0.04]} c={PUTIH[0]} r={0.65} />)}
      {[-1, 1].map((s) => <B key={'h' + s} p={[0, s * (h / 2 - 0.022), 0.056]} s={[w, 0.045, 0.042]} c={PUTIH[2]} r={0.65} />)}
      <B p={[0, 0, 0.056]} s={[0.04, h, 0.032]} c={PUTIH[0]} r={0.65} />
      <B p={[0, h * 0.16, 0.058]} s={[w, 0.028, 0.03]} c={PUTIH[2]} r={0.65} />
      {/* engsel & pegangan */}
      {[-1, 1].map((s) => [-0.28, 0.3].map((k) => (
        <S key={s + '-' + k} p={[s * (w / 2 - 0.012), k * h, 0.082]} rt={0.01} h={0.07} seg={8} c={BESI[3]} r={0.4} m={0.7} />
      )))}
      {[-1, 1].map((s) => <B key={'p' + s} p={[s * 0.045, -h * 0.1, 0.086]} s={[0.016, 0.065, 0.016]} c={BESI[1]} r={0.35} m={0.8} />)}
      {/* kusen luar (casing), topi tetes, ambang */}
      {[-1, 1].map((s) => <B key={'c' + s} p={[s * (w / 2 + 0.05), 0, 0.05]} s={[0.09, h + 0.1, 0.07]} c={PUTIH[0]} r={0.7} />)}
      <B p={[0, h / 2 + 0.07, 0.056]} s={[w + 0.24, 0.1, 0.08]} c={PUTIH[2]} r={0.7} />
      <B p={[0, h / 2 + 0.135, 0.075]} s={[w + 0.3, 0.035, 0.13]} rot={[0.18, 0, 0]} c={PUTIH[3]} r={0.7} />
      <B p={[0, -h / 2 - 0.06, 0.08]} s={[w + 0.26, 0.065, 0.15]} rot={[0.1, 0, 0]} c={PUTIH[1]} r={0.7} />
      <B p={[0, -h / 2 - 0.13, 0.045]} s={[w + 0.12, 0.07, 0.04]} c={PUTIH[3]} r={0.7} />
      {[-1, 1].map((s) => [-1, 1].map((t) => (
        <Bola key={s + '_' + t} p={[s * (w / 2 + 0.05), t * (h / 2 - 0.02), 0.087]} rad={0.01} seg={8} c="#6a6660" r={0.4} m={0.5} />
      )))}
      {/* salju di ambang & topi */}
      {deret(6).map((k) => (
        <Gundukan key={'s' + k} p={[-w / 2 + (k + 0.5) * (w / 6), -h / 2 - 0.025, 0.1]} i={i + k}
          s={[w / 9, 0.025 + acak(i * 9 + k) * 0.045, 0.062]} />
      ))}
      {deret(5).map((k) => (
        <Gundukan key={'t' + k} p={[-w / 2 + (k + 0.5) * (w / 5), h / 2 + 0.155, 0.08]} i={i + k + 2}
          s={[w / 8, 0.02 + acak(i * 13 + k) * 0.035, 0.058]} />
      ))}
      {/* es kecil di bawah ambang */}
      {deret(4).map((k) => (
        <mesh key={'e' + k} position={[(acak(i * 3 + k) - 0.5) * w, -h / 2 - 0.14 - acak(i + k * 7) * 0.03, 0.13]} rotation={[Math.PI, 0, 0]} userData={TANPA_GARIS}>
          <coneGeometry args={[0.011, 0.07 + acak(i * 5 + k) * 0.08, 8]} /><M c="#cfe6f7" r={0.15} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- lis dinding: sudut, antar-lantai, bawah ---------- */
const Lis = ({ lebar, seed }) => (
  <group>
    {/* lis antar-lantai (papan + talang kecil + salju tipis) */}
    <B p={[0, 3.02, 0.07]} s={[lebar + 0.04, 0.13, 0.05]} c={PUTIH[0]} r={0.75} />
    <B p={[0, 3.095, 0.09]} s={[lebar + 0.08, 0.025, 0.1]} rot={[0.22, 0, 0]} c={PUTIH[3]} r={0.75} />
    {deret(Math.round(lebar / 0.22)).map((i) => (
      <Gundukan key={i} p={[-lebar / 2 + 0.11 + i * 0.22, 3.1, 0.095]} i={seed + i} s={[0.13, 0.012 + acak(seed + i * 5) * 0.032, 0.045]} />
    ))}
    {/* papan alas bawah */}
    <B p={[0, YB + 0.04, 0.065]} s={[lebar + 0.06, 0.15, 0.05]} c={PUTIH[1]} r={0.85} />
    <B p={[0, YB - 0.045, 0.055]} s={[lebar + 0.02, 0.025, 0.07]} c={KAYU_TUA[2]} />
    {deret(Math.round(lebar / 0.45)).map((i) => (
      <Bola key={'p' + i} p={[-lebar / 2 + 0.25 + i * 0.45, YB + 0.04, 0.093]} rad={0.011} seg={8} c={BESI[1]} r={0.4} m={0.7} />
    ))}
    {/* lis di bawah atap */}
    <B p={[0, YA - 0.07, 0.07]} s={[lebar + 0.02, 0.13, 0.05]} c={PUTIH[2]} r={0.75} />
  </group>
);

const LisSudut = () => (
  <group>
    {[X0, X1].map((x) => [-LB, LB].map((z) => {
      const sx = x === X0 ? -1 : 1, sz = Math.sign(z);
      return (
        <group key={x + ':' + z}>
          <B p={[x - sx * 0.045, (YB + YA) / 2, z + sz * 0.072]} s={[0.17, YA - YB + 0.06, 0.04]} c={PUTIH[0]} r={0.7} />
          <B p={[x + sx * 0.072, (YB + YA) / 2, z - sz * 0.045]} s={[0.04, YA - YB + 0.06, 0.17]} c={PUTIH[1]} r={0.7} />
          <B p={[x + sx * 0.062, (YB + YA) / 2, z + sz * 0.062]} s={[0.055, YA - YB + 0.06, 0.055]} c={PUTIH[2]} r={0.7} />
          {deret(8).map((k) => (
            <Bola key={k} p={[x - sx * 0.045, YB + 0.25 + k * 0.45, z + sz * 0.095]} rad={0.01} seg={8} c="#77736b" r={0.4} m={0.6} />
          ))}
        </group>
      );
    }))}
  </group>
);

/* =====================================================================
 *  PINTU DEPAN (di gevel +X, koordinat lokal dinding)
 * ===================================================================== */
const Pintu = ({ u, frame, cat }) => {
  const h = 2.05, w = 0.95;
  const y0 = YB + 0.03;
  const nyala = '#' + new THREE.Color('#ffc15a').multiplyScalar(0.8 + Math.sin(frame * 0.13) * 0.03).getHexString();
  return (
    <group position={[u, y0, 0.07]}>
      <B p={[0, h / 2, 0.0]} s={[w + 0.06, h + 0.02, 0.04]} c={KAYU_TUA[2]} />
      {deret(6).map((i) => (
        <B key={i} p={[-w / 2 + (i + 0.5) * (w / 6), h / 2, 0.035]} s={[w / 6 - 0.008, h - 0.04, 0.045]} c={['#27424a', '#2d4b54', '#223a42'][i % 3]} r={0.7} />
      ))}
      {[0.12, 0.92, h - 0.1].map((y) => <B key={y} p={[0, y, 0.066]} s={[w - 0.04, 0.12, 0.022]} c="#33545d" r={0.65} />)}
      <Batang a={[-w / 2 + 0.08, 0.18, 0.068]} b={[w / 2 - 0.08, 0.86, 0.068]} t={0.025} c="#33545d" kotak />
      {/* jendela kecil di pintu */}
      <B p={[0, 1.5, 0.07]} s={[0.46, 0.5, 0.02]} c={PUTIH[0]} />
      <B p={[0, 1.5, 0.083]} s={[0.36, 0.4, 0.01]} c="#7a5620" e={nyala} r={0.2} ud={TANPA_GARIS} />
      <B p={[0, 1.5, 0.095]} s={[0.025, 0.42, 0.014]} c={PUTIH[2]} />
      <B p={[0, 1.5, 0.096]} s={[0.38, 0.025, 0.014]} c={PUTIH[2]} />
      {/* engsel besi panjang + paku */}
      {[0.35, 1.78].map((y) => (
        <group key={y}>
          <B p={[w / 2 - 0.22, y, 0.082]} s={[0.4, 0.045, 0.014]} c={BESI[2]} r={0.45} m={0.7} />
          <S p={[w / 2 - 0.015, y, 0.086]} rt={0.022} h={0.12} c={BESI[0]} r={0.4} m={0.7} />
          {deret(4).map((k) => <Bola key={k} p={[w / 2 - 0.08 - k * 0.09, y, 0.092]} rad={0.01} seg={8} c={BESI[3]} r={0.3} m={0.8} />)}
        </group>
      ))}
      {/* gagang & lubang kunci */}
      <B p={[-w / 2 + 0.12, 1.02, 0.083]} s={[0.07, 0.19, 0.016]} c="#b89a52" r={0.3} m={0.85} />
      <S p={[-w / 2 + 0.12, 1.06, 0.115]} rt={0.016} h={0.06} rot={[Math.PI / 2, 0, 0]} c="#b89a52" r={0.3} m={0.85} />
      <B p={[-w / 2 + 0.18, 1.06, 0.145]} s={[0.14, 0.026, 0.024]} c="#cdb066" r={0.25} m={0.9} />
      <Bola p={[-w / 2 + 0.12, 0.97, 0.095]} rad={0.012} seg={8} c="#1a1a1a" />
      {/* pelat tendang */}
      <B p={[0, 0.11, 0.082]} s={[w - 0.08, 0.17, 0.008]} c={BESI[3]} r={0.45} m={0.7} />
      {/* kusen */}
      {[-1, 1].map((s) => <B key={s} p={[s * (w / 2 + 0.07), h / 2 + 0.02, 0.035]} s={[0.12, h + 0.08, 0.11]} c={PUTIH[0]} />)}
      <B p={[0, h + 0.09, 0.045]} s={[w + 0.34, 0.13, 0.12]} c={PUTIH[2]} />
      <B p={[0, -0.01, 0.07]} s={[w + 0.2, 0.05, 0.18]} c={BESI[1]} r={0.5} m={0.6} />
      {/* nomor rumah: papan "VEI 226" */}
      <group position={[-w / 2 - 0.48, 1.62, 0.03]}>
        <B p={[0, 0, 0]} s={[0.62, 0.38, 0.03]} c="#1d3557" r={0.5} />
        <B p={[0, 0, -0.008]} s={[0.67, 0.43, 0.025]} c={PUTIH[0]} />
        <Tulisan teks="VEI" p={[0, 0.088, 0.02]} px={0.026} />
        <Tulisan teks="226" p={[0, -0.082, 0.02]} px={0.03} />
        {[-1, 1].map((s) => <Bola key={s} p={[s * 0.275, 0, 0.018]} rad={0.012} seg={8} c={BESI[3]} m={0.7} r={0.35} />)}
      </group>
      {/* kotak surat */}
      <group position={[-w / 2 - 0.45, 1.05, 0.07]}>
        <B p={[0, 0, 0]} s={[0.34, 0.26, 0.13]} c={cat === CAT.merah ? '#2f4a63' : '#8f3426'} r={0.5} m={0.3} />
        <S p={[0, 0.13, 0]} rt={0.066} h={0.35} rot={[0, 0, Math.PI / 2]} c={BESI[1]} r={0.45} m={0.6} />
        <B p={[0, 0.045, 0.07]} s={[0.22, 0.022, 0.008]} c="#141414" />
        <B p={[0, -0.05, 0.07]} s={[0.17, 0.07, 0.006]} c={PUTIH[1]} />
        <Gundukan p={[0, 0.18, 0]} s={[0.17, 0.05, 0.08]} />
      </group>
    </group>
  );
};

/* tanduk rusa Svalbard di atas pintu */
const Tanduk = () => (
  <group>
    <B p={[0, 0, 0]} s={[0.22, 0.2, 0.04]} c={KAYU[3]} />
    <Bola p={[0, -0.02, 0.07]} rad={0.07} scale={[0.85, 1.1, 0.8]} c="#d8cdb4" />
    <S p={[0, -0.11, 0.09]} rt={0.045} rb={0.028} h={0.12} c="#d8cdb4" />
    {[-1, 1].map((s) => (
      <group key={s}>
        <Pipa titik={[[s * 0.04, 0.02, 0.07], [s * 0.2, 0.1, 0.1], [s * 0.36, 0.22, 0.1], [s * 0.4, 0.38, 0.09], [s * 0.3, 0.48, 0.09]]} rad={0.018} c="#cdbd9b" r={0.7} seg={24} />
        <Batang a={[s * 0.2, 0.1, 0.1]} b={[s * 0.22, 0.27, 0.13]} t={0.012} c="#d6c7a6" />
        <Batang a={[s * 0.36, 0.22, 0.1]} b={[s * 0.52, 0.31, 0.11]} t={0.012} c="#d6c7a6" />
        <Batang a={[s * 0.4, 0.37, 0.09]} b={[s * 0.51, 0.47, 0.09]} t={0.01} c="#e0d3b5" />
        <Batang a={[s * 0.07, 0.03, 0.08]} b={[s * 0.1, -0.03, 0.18]} t={0.011} c="#c7b692" />
      </group>
    ))}
  </group>
);

/* =====================================================================
 *  BADAN RUMAH (4 dinding)
 * ===================================================================== */
const Badan = ({ cat, frame, malam }) => {
  const statis = useMemo(() => ({
    panjang: (seed) => (<><Papan lebar={PJ} cat={cat} seed={seed} /><Lis lebar={PJ} seed={seed} /></>),
    gevel: (seed) => (<><Papan lebar={LB * 2} gevel cat={cat} seed={seed} /><Lis lebar={LB * 2} seed={seed} /></>),
  }), [cat]);
  const kulit = useMemo(() => [statis.panjang(10), statis.panjang(300), statis.gevel(600), statis.gevel(900)], [statis]);
  const inti = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-LB + 0.01, YB);
    s.lineTo(LB - 0.01, YB);
    s.lineTo(LB - 0.01, YA);
    s.lineTo(0, YA + NAIK);
    s.lineTo(-LB + 0.01, YA);
    s.closePath();
    return s;
  }, []);
  const J = (props) => <Jendela frame={frame} malam={malam} {...props} />;
  return (
    <group>
      {/* inti gelap di balik papan */}
      <mesh position={[X0 + 0.01, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <extrudeGeometry args={[inti, { depth: PJ - 0.02, bevelEnabled: false }]} />
        <M c={cat[3]} />
      </mesh>
      {/* sisi panjang +Z */}
      <group position={[CX, 0, LB]}>
        {kulit[0]}
        {J({ u: -2.2, y: 2.14, w: 0.9, h: 1.05, i: 0, tanaman: true })}
        {J({ u: -0.3, y: 2.14, w: 1.3, h: 1.05, i: 1, kucing: true, lampu: false })}
        {J({ u: 1.85, y: 2.14, w: 0.9, h: 1.05, i: 2, lampu: true })}
        {J({ u: -2.2, y: 3.73, w: 0.82, h: 0.86, i: 3 })}
        {J({ u: -0.75, y: 3.73, w: 0.82, h: 0.86, i: 4, lampu: true })}
        {J({ u: 0.7, y: 3.73, w: 0.82, h: 0.86, i: 5 })}
        {J({ u: 2.15, y: 3.73, w: 0.7, h: 0.86, i: 6, tanaman: true })}
      </group>
      {/* sisi panjang -Z */}
      <group position={[CX, 0, -LB]} rotation={[0, Math.PI, 0]}>
        {kulit[1]}
        {J({ u: -2.1, y: 2.14, i: 7, w: 0.9, h: 1.05 })}
        {J({ u: 0, y: 2.14, i: 8, w: 0.9, h: 1.05, tanaman: true })}
        {J({ u: 2.1, y: 2.14, i: 9, w: 0.9, h: 1.05 })}
        {J({ u: -1.9, y: 3.73, i: 10, w: 0.82, h: 0.86, lampu: true })}
        {J({ u: 0, y: 3.73, i: 11, w: 0.82, h: 0.86 })}
        {J({ u: 1.9, y: 3.73, i: 12, w: 0.82, h: 0.86 })}
      </group>
      {/* gevel depan +X (u positif = -Z dunia) */}
      <group position={[X1, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        {kulit[2]}
        <Pintu u={-0.35} frame={frame} cat={cat} />
        {J({ u: 1.35, y: 2.14, i: 13, w: 0.9, h: 1.05, tanaman: true })}
        {J({ u: -1.05, y: 3.86, i: 14, w: 0.9, h: 0.92 })}
        {J({ u: 1.05, y: 3.86, i: 15, w: 0.9, h: 0.92, lampu: true })}
        {J({ u: 0, y: 5.38, i: 16, w: 0.7, h: 0.62 })}
      </group>
      {/* gevel belakang -X */}
      <group position={[X0, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        {kulit[3]}
        {J({ u: -1.1, y: 2.14, i: 17, w: 0.9, h: 1.05, lampu: true })}
        {J({ u: 1.1, y: 2.14, i: 18, w: 0.9, h: 1.05 })}
        {J({ u: -1.05, y: 3.86, i: 19, w: 0.82, h: 0.92 })}
        {J({ u: 1.05, y: 3.86, i: 20, w: 0.82, h: 0.92, tanaman: true })}
        {J({ u: 0, y: 5.38, i: 21, w: 0.7, h: 0.62 })}
      </group>
      <LisSudut />
    </group>
  );
};

/* =====================================================================
 *  ATAP: dek, papan tritisan, lisplang, salju tebal, penahan salju, es
 * ===================================================================== */
const bentukSalju = (setengah, panjang, seed) => {
  const s = new THREE.Shape();
  const n = 34;
  s.moveTo(-setengah, 0.0);
  s.lineTo(setengah, 0.0);
  deret(n + 1).forEach((k) => {
    const x = setengah - (k / n) * setengah * 2;
    const y = panjang + Math.sin(k * 0.9 + seed) * 0.07 + (acak(seed * 31 + k) - 0.5) * 0.14;
    s.lineTo(x, y);
  });
  s.closePath();
  return s;
};

const SisiAtap = ({ sisi }) => {
  const setengah = PJ / 2 + OX;
  const L = PANJANG_MIRING;
  const seed = sisi > 0 ? 3 : 11;
  const salju = useMemo(() => bentukSalju(setengah - 0.07, L - 0.34, seed), [setengah, L, seed]);
  return (
    <group position={[CX, YP, 0]} rotation={[0, sisi > 0 ? 0 : Math.PI, 0]}>
      <group rotation={[SUDUT, 0, 0]}>
        {/* dek atap */}
        <B p={[0, 0.0, L / 2]} s={[setengah * 2, 0.09, L]} c={ATAP[2]} r={0.8} />
        {/* lembaran logam bergelombang di bagian bawah */}
        {deret(Math.round(setengah * 2 / 0.24)).map((i) => {
          const n = Math.round(setengah * 2 / 0.24), w = setengah * 2 / n;
          const x = -setengah + (i + 0.5) * w;
          return (
            <group key={i}>
              <B p={[x, 0.052, L / 2]} s={[w - 0.012, 0.016, L - 0.01]} c={pilih(ATAP, i + seed)} r={0.55} m={0.45} />
              <S p={[x + w / 2 - 0.006, 0.062, L / 2]} rt={0.018} h={L - 0.02} rot={[Math.PI / 2, 0, 0]} seg={8} c={ATAP[3]} r={0.45} m={0.55} />
              <Bola p={[x + w / 2 - 0.006, 0.083, L - 0.1]} rad={0.012} seg={8} c={BESI[3]} r={0.35} m={0.8} />
              {i % 5 === 2 && <B p={[x, 0.062, L - 0.12 - acak(i) * 0.08]} s={[w * 0.5, 0.004, 0.14]} c={KARAT[i % 3]} r={0.9} ud={TANPA_GARIS} />}
            </group>
          );
        })}
        {/* salju utama, tepinya bergelombang & membulat */}
        <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TANPA_GARIS}>
          <extrudeGeometry args={[salju, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 5 }]} />
          <M c={SALJU[0]} r={0.93} />
        </mesh>
        {/* gundukan tak rata, alur angin, bayangan biru */}
        {deret(44).map((i) => {
          const pj = 0.35 + acak(i + seed) * 0.6;
          const x = -setengah + 0.1 + pj + acak(seed * 7 + i) * (setengah * 2 - 0.2 - pj * 2);
          const z = 0.22 + acak(seed * 13 + i * 3) * (L - 0.9);
          return <Gundukan key={'g' + i} p={[x, 0.25, z]} i={i} rot={(acak(i * 3 + seed) - 0.5) * 0.2} s={[pj, 0.028 + acak(i * 5) * 0.022, 0.05 + acak(i * 9) * 0.08]} />;
        })}
        {/* jendela atap (takvindu) bercahaya */}
        <group position={[sisi > 0 ? 0.35 : -0.6, 0.3, 1.55]}>
          <B p={[0, 0, 0]} s={[0.86, 0.14, 1.0]} c={BESI[2]} r={0.45} m={0.6} />
          <B p={[0, 0.074, 0]} s={[0.68, 0.02, 0.82]} c="#7a5a26" e="#c8903c" r={0.15} ud={TANPA_GARIS} />
          <B p={[0, 0.09, 0]} s={[0.035, 0.02, 0.84]} c={BESI[1]} r={0.4} m={0.7} />
          <B p={[0, 0.09, -0.08]} s={[0.7, 0.02, 0.03]} c={BESI[1]} r={0.4} m={0.7} />
          {[-1, 1].map((e) => <B key={'x' + e} p={[e * 0.385, 0.095, 0]} s={[0.09, 0.05, 1.02]} c={BESI[0]} r={0.4} m={0.7} />)}
          {[-1, 1].map((e) => <B key={'z' + e} p={[0, 0.095, e * 0.465]} s={[0.86, 0.05, 0.09]} c={BESI[0]} r={0.4} m={0.7} />)}
          {deret(6).map((k) => <Gundukan key={k} p={[-0.38 + k * 0.152, 0.11, -0.49]} s={[0.12, 0.07 + acak(k + seed) * 0.05, 0.11]} i={k} />)}
          <Gundukan p={[-0.24, 0.085, 0.36]} s={[0.2, 0.03, 0.1]} />
        </group>
        {/* tangga atap menuju cerobong (takstige) */}
        {sisi > 0 && (
          <group position={[-1.05, 0.34, 0]}>
            {[-0.18, 0.18].map((x) => <B key={x} p={[x, 0, (L + 0.55) / 2]} s={[0.045, 0.045, L - 0.55]} c={BESI[0]} r={0.45} m={0.7} />)}
            {deret(10).map((k) => <S key={k} p={[0, 0, 0.68 + k * ((L - 0.82) / 9)]} rt={0.017} h={0.36} rot={[0, 0, Math.PI / 2]} seg={8} c={BESI[1]} r={0.45} m={0.7} />)}
            {[0.7, 1.7, 2.7, L - 0.25].map((z) => [-0.18, 0.18].map((x) => <B key={z + ':' + x} p={[x, -0.07, z]} s={[0.035, 0.13, 0.035]} c={BESI[2]} r={0.45} m={0.7} />))}
          </group>
        )}
        {deret(24).map((i) => (
          <Gundukan key={'t' + i} p={[-setengah + 0.2 + i * ((setengah * 2 - 0.4) / 23), 0.2, L - 0.37 + (acak(seed + i) - 0.5) * 0.1]}
            i={i + 1} s={[0.17, 0.07 + acak(seed * 3 + i) * 0.05, 0.12]} />
        ))}
        {/* bercak salju tipis di logam yang terbuka */}
        {deret(16).map((i) => (
          <Gundukan key={'b' + i} p={[-setengah + 0.2 + acak(seed * 41 + i) * (setengah * 2 - 0.4), 0.06, L - 0.18 + acak(i * 11 + seed) * 0.1]}
            i={i + 3} s={[0.05 + acak(i) * 0.09, 0.025, 0.035 + acak(i * 3) * 0.05]} />
        ))}
        {/* penahan salju: dua pipa + braket */}
        {[0.12, 0.2].map((y) => (
          <S key={y} p={[0, y, L - 0.2]} rt={0.018} h={setengah * 2 - 0.2} rot={[0, 0, Math.PI / 2]} seg={10} c={BESI[2]} r={0.4} m={0.75} />
        ))}
        {deret(9).map((i) => {
          const x = -setengah + 0.2 + i * ((setengah * 2 - 0.4) / 8);
          return (
            <group key={'k' + i}>
              <B p={[x, 0.14, L - 0.2]} s={[0.03, 0.17, 0.035]} c={BESI[0]} r={0.4} m={0.7} />
              <B p={[x, 0.07, L - 0.14]} s={[0.06, 0.016, 0.16]} c={BESI[1]} r={0.4} m={0.7} />
            </group>
          );
        })}
        {/* lisplang gevel (dua lapis) + topi logam + salju tepi */}
        {[-1, 1].map((e) => (
          <group key={e}>
            <B p={[e * (setengah + 0.02), -0.045, L / 2]} s={[0.06, 0.2, L + 0.03]} c={PUTIH[0]} r={0.7} />
            <B p={[e * (setengah + 0.055), -0.005, L / 2]} s={[0.025, 0.08, L + 0.02]} c={PUTIH[3]} r={0.7} />
            <B p={[e * (setengah + 0.015), 0.068, L / 2]} s={[0.11, 0.025, L + 0.04]} c={ATAP[1]} r={0.45} m={0.6} />
            {deret(8).map((k) => (
              <Bola key={k} p={[e * (setengah + 0.07), -0.05, 0.2 + k * ((L - 0.35) / 7)]} rad={0.013} seg={8} c="#77736b" r={0.4} m={0.6} />
            ))}
            {deret(17).map((k) => (
              <Gundukan key={'s' + k} p={[e * (setengah - 0.04), 0.08, 0.1 + k * ((L - 0.45) / 16)]} i={k}
                s={[0.1, 0.09 + acak(seed + k * 3 + e) * 0.08, 0.15]} />
            ))}
          </group>
        ))}
        {/* lisplang bawah (talang) */}
        <B p={[0, -0.05, L + 0.015]} s={[setengah * 2 + 0.1, 0.14, 0.045]} c={PUTIH[1]} r={0.7} />
        <S p={[0, -0.025, L + 0.085]} rt={0.055} h={setengah * 2 + 0.08} rot={[0, 0, Math.PI / 2]} c={BESI[1]} r={0.4} m={0.7} />
        {deret(10).map((i) => (
          <Torus key={'c' + i} p={[-setengah + 0.2 + i * ((setengah * 2 - 0.4) / 9), -0.025, L + 0.085]} rad={0.06} t={0.008} rot={[0, Math.PI / 2, 0]} c={BESI[2]} r={0.4} m={0.7} />
        ))}
      </group>
    </group>
  );
};

/* ujung kasau di bawah tritisan + es gantung */
const BawahTritisan = () => {
  const zU = LB + OZ;
  const yU = YP - zU * TN;
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s}>
          {deret(12).map((i) => {
            const x = X0 + 0.15 + i * ((PJ - 0.3) / 11);
            return <B key={i} p={[x, yU + 0.22 * TN - 0.12, s * (LB + 0.18)]} s={[0.08, 0.11, 0.34]} rot={[s * SUDUT, 0, 0]} c={KAYU_TUA[i % 5]} />;
          })}
          {deret(46).map((i) => {
            const x = X0 - OX + 0.12 + i * ((PJ + OX * 2 - 0.24) / 45) + (acak(i + s * 7) - 0.5) * 0.08;
            const h = 0.07 + Math.pow(acak(i * 3 + s * 13), 2.2) * 0.42;
            return (
              <group key={'e' + i} position={[x, yU - 0.07, s * (zU + 0.075)]}>
                <mesh position={[0, -h / 2, 0]} rotation={[Math.PI, 0, 0]} userData={TANPA_GARIS}>
                  <coneGeometry args={[0.014 + h * 0.045, h, 9]} /><M c={i % 3 ? '#d3e9f8' : '#b9d8f0'} r={0.12} m={0.1} />
                </mesh>
                <Bola p={[0, 0, 0]} rad={0.022 + h * 0.025} seg={10} scale={[1, 0.6, 1]} c="#dcecf9" r={0.15} ud={TANPA_GARIS} />
              </group>
            );
          })}
        </group>
      ))}
    </group>
  );
};

const Atap = () => {
  const setengah = PJ / 2 + OX;
  return (
    <group>
      <SisiAtap sisi={1} />
      <SisiAtap sisi={-1} />
      {/* bubungan + tumpukan salju puncak */}
      <S p={[CX, YP + 0.07, 0]} rt={0.09} h={setengah * 2 + 0.14} rot={[0, 0, Math.PI / 2]} c={ATAP[1]} r={0.45} m={0.6} />
      <mesh position={[CX, YP + 0.12, 0]} rotation={[0, 0, Math.PI / 2]} userData={TANPA_GARIS}>
        <capsuleGeometry args={[0.15, setengah * 2 - 0.4, 8, 24]} /><M c={SALJU[2]} r={0.92} />
      </mesh>
      {deret(22).map((i) => (
        <Bola key={i} p={[CX - setengah + 0.25 + i * ((setengah * 2 - 0.5) / 21), YP + 0.15 + acak(i * 5) * 0.04, (acak(i * 7) - 0.5) * 0.1]}
          rad={0.13} scale={[1.4, 0.6 + acak(i * 3) * 0.35, 1.15]} c={SALJU[i % 5]} r={0.93} ud={TANPA_GARIS} />
      ))}
      {/* papan puncak gevel (mahkota kayu) */}
      {[-1, 1].map((e) => (
        <group key={e} position={[CX + e * (setengah + 0.075), YP - 0.04, 0]}>
          <B p={[0, 0, 0]} s={[0.035, 0.24, 0.24]} rot={[Math.PI / 4, 0, 0]} c={PUTIH[2]} />
          <Bola p={[e * 0.03, 0, 0]} rad={0.035} c={BESI[2]} m={0.6} r={0.4} />
          <B p={[0, -0.26, 0]} s={[0.04, 0.34, 0.07]} c={PUTIH[0]} />
        </group>
      ))}
      <BawahTritisan />
    </group>
  );
};

/* ---------- cerobong bata + pipa ventilasi + antena ---------- */
const Cerobong = () => {
  const x = -2.1, z = 0.65;
  const yAtap = YP - z * TN;
  const y0 = yAtap - 0.35;
  const nLapis = 14, th = 0.088;
  return (
    <group position={[x, y0, z]}>
      <B p={[0, (nLapis * th) / 2, 0]} s={[0.48, nLapis * th, 0.48]} c="#b3a89a" />
      {deret(nLapis).map((j) => [0, 1, 2, 3].map((sisi) => (
        <group key={j + '-' + sisi} rotation={[0, (sisi * Math.PI) / 2, 0]}>
          {(j % 2 ? [[-0.185, 0.12], [0, 0.23], [0.185, 0.12]] : [[-0.125, 0.235], [0.125, 0.235]]).map(([u, w], k) => (
            <B key={k} p={[u, (j + 0.5) * th, 0.247]} s={[w, th - 0.014, 0.028]} c={pilih(BATA, j * 17 + sisi * 5 + k)} r={0.92} />
          ))}
        </group>
      )))}
      {/* apron logam di kaki cerobong */}
      <B p={[0, 0.37, 0.31]} s={[0.66, 0.03, 0.2]} rot={[SUDUT, 0, 0]} c={BESI[3]} r={0.45} m={0.6} />
      <Gundukan p={[0, 0.6, -0.33]} s={[0.35, 0.13, 0.2]} />
      {/* topi beton, pipa, tudung */}
      <B p={[0, nLapis * th + 0.04, 0]} s={[0.62, 0.08, 0.62]} c="#8f8a83" />
      <B p={[0, nLapis * th + 0.095, 0]} s={[0.52, 0.04, 0.52]} c="#7d7871" />
      <S p={[0, nLapis * th + 0.19, 0]} rt={0.1} h={0.16} c={BESI[2]} r={0.4} m={0.75} />
      {[-1, 1].map((s) => <B key={s} p={[s * 0.11, nLapis * th + 0.3, 0]} s={[0.018, 0.14, 0.03]} c={BESI[0]} m={0.7} r={0.4} />)}
      <mesh position={[0, nLapis * th + 0.4, 0]}>
        <coneGeometry args={[0.2, 0.1, 24]} /><M c={BESI[1]} r={0.4} m={0.75} />
      </mesh>
      {[-1, 1].map((s) => <Gundukan key={'s' + s} p={[s * 0.21, nLapis * th + 0.08, s * 0.1]} s={[0.11, 0.06, 0.2]} />)}
    </group>
  );
};

const PerlengkapanAtap = () => {
  const y = (z) => YP - Math.abs(z) * TN;
  return (
    <group>
      {/* pipa ventilasi */}
      <group position={[0.9, y(0.9), 0.9]}>
        <S p={[0, 0.22, 0]} rt={0.075} h={0.6} c={BESI[3]} r={0.4} m={0.7} />
        <Torus p={[0, 0.4, 0]} rad={0.078} t={0.012} rot={[Math.PI / 2, 0, 0]} c={BESI[0]} r={0.4} m={0.7} />
        <S p={[0, 0.57, 0]} rt={0.05} rb={0.13} h={0.08} c={BESI[2]} r={0.4} m={0.7} />
        <Gundukan p={[0, 0.605, 0]} s={[0.1, 0.06, 0.1]} />
      </group>
      {/* antena TV + parabola */}
      <group position={[1.9, y(0.3), -0.3]}>
        <S p={[0, 0.2, 0]} rt={0.018} h={0.75} c={BESI[3]} r={0.35} m={0.8} />
        {deret(5).map((i) => <S key={i} p={[0, 0.25 + i * 0.075, 0]} rt={0.007} h={0.42 - i * 0.045} rot={[Math.PI / 2, 0, 0]} seg={8} c={BESI[3]} r={0.35} m={0.8} />)}
        <S p={[0, 0.4, 0]} rt={0.008} h={0.4} seg={8} c={BESI[1]} m={0.7} r={0.4} />
        <Batang a={[0, 0.2, 0]} b={[0.3, -0.12, 0]} t={0.005} c={BESI[2]} />
        <Batang a={[0, 0.2, 0]} b={[-0.3, -0.12, 0]} t={0.005} c={BESI[2]} />
      </group>
    </group>
  );
};

/* =====================================================================
 *  PANGGUNG: tiang pancang, balok, silang penguat, braket, pipa utilitas
 * ===================================================================== */
const Tiang = ({ x, z, i, tinggi = 0.86 }) => (
  <group position={[x, 0, z]}>
    <S p={[0, tinggi / 2, 0]} rt={0.115 + acak(i) * 0.012} rb={0.14 + acak(i * 3) * 0.012} h={tinggi} seg={20} c={KAYU_TUA[i % 5]} r={0.95} />
    {/* retakan & mata kayu */}
    {deret(7).map((k) => {
      const a = (k / 7) * Math.PI * 2 + acak(i + k);
      return <B key={k} p={[Math.sin(a) * 0.128, 0.18 + acak(i * 5 + k) * 0.4, Math.cos(a) * 0.128]} s={[0.011, 0.15 + acak(i + k * 9) * 0.3, 0.012]} rot={[0, a, 0]} c="#241a14" r={1} ud={TANPA_GARIS} />;
    })}
    {/* cincin baja + baut */}
    <S p={[0, tinggi - 0.08, 0]} rt={0.134} h={0.07} seg={20} c={BESI[i % 4]} r={0.5} m={0.7} />
    {[0, 1, 2, 3].map((k) => <Bola key={k} p={[Math.sin(k * 1.57) * 0.14, tinggi - 0.08, Math.cos(k * 1.57) * 0.14]} rad={0.017} seg={8} c={KARAT[k % 3]} r={0.55} m={0.6} />)}
    <B p={[0, tinggi + 0.01, 0]} s={[0.3, 0.035, 0.3]} c={BESI[2]} r={0.5} m={0.7} />
    {/* embun beku & salju di kaki */}
    <S p={[0, 0.11, 0]} rt={0.138} rb={0.15} h={0.1} seg={20} c="#b8c5d6" r={0.95} ud={TANPA_GARIS} />
    <Gundukan p={[0, 0, 0]} s={[0.27 + acak(i * 7) * 0.12, 0.08 + acak(i * 11) * 0.07, 0.25 + acak(i * 13) * 0.12]} i={i} rot={acak(i) * 3} />
  </group>
);

const TX = [-3.55, -2.0, -0.45, 1.1, 2.65];
const TZ = [-2.15, 0, 2.15];

const Panggung = () => (
  <group>
    {TX.map((x, a) => TZ.map((z, b) => <Tiang key={a + '-' + b} x={x} z={z} i={a * 3 + b} />))}
    {/* balok memanjang & melintang */}
    {TZ.map((z, i) => <B key={i} p={[CX, 0.925, z]} s={[PJ - 0.05, 0.13, 0.19]} c={KAYU_TUA[i]} r={0.95} />)}
    {deret(13).map((i) => (
      <B key={'j' + i} p={[X0 + 0.08 + i * ((PJ - 0.16) / 12), 0.985, 0]} s={[0.09, 0.07, LB * 2 + 0.08]} c={KAYU[i % 5]} r={0.95} />
    ))}
    {/* lantai bawah (papan) */}
    {deret(16).map((i) => <B key={'l' + i} p={[CX, 1.025, -LB + 0.15 + i * 0.3]} s={[PJ - 0.04, 0.035, 0.29]} c={KAYU_TUA[(i * 3) % 5]} />)}
    {/* silang penguat */}
    {[-2.15, 2.15].map((z) => [0, 2].map((a) => (
      <group key={z + ':' + a}>
        <Batang a={[TX[a], 0.2, z + Math.sign(z) * 0.14]} b={[TX[a + 1], 0.82, z + Math.sign(z) * 0.14]} t={0.036} c={KAYU[a]} kotak />
        <Batang a={[TX[a], 0.82, z + Math.sign(z) * 0.185]} b={[TX[a + 1], 0.2, z + Math.sign(z) * 0.185]} t={0.032} c={KAYU[a + 2]} kotak />
        {[a, a + 1].map((k) => [0.2, 0.82].map((y) => (
          <Bola key={k + '-' + y} p={[TX[k], y, z + Math.sign(z) * 0.22]} rad={0.022} seg={10} c={BESI[3]} r={0.4} m={0.8} />
        )))}
      </group>
    )))}
    {[TX[0] - 0.14, TX[4] + 0.14].map((x) => (
      <group key={x}>
        <Batang a={[x, 0.2, -2.15]} b={[x, 0.82, 0]} t={0.034} c={KAYU[1]} kotak />
        <Batang a={[x, 0.82, 0]} b={[x, 0.2, 2.15]} t={0.034} c={KAYU[3]} kotak />
      </group>
    ))}
  </group>
);

const PipaUtilitas = () => {
  const jalur = useMemo(() => [[-1.2, 1.0, 1.2], [-1.2, 0.55, 1.22], [-1.2, 0.34, 1.45], [-1.25, 0.3, 1.65], [-1.9, 0.3, 1.42], [-2.8, 0.3, 1.15], [-3.95, 0.3, 1.05], [-4.2, 0.24, 1.05], [-4.26, 0.0, 1.05]], []);
  const kabel = useMemo(() => [[-1.0, 1.0, 2.05], [-0.7, 0.55, 2.3], [-0.2, 0.62, 2.35], [0.3, 0.9, 2.2], [0.8, 0.99, 2.2]], []);
  return (
    <group>
      <Pipa titik={jalur} rad={0.13} c="#a9b0b8" r={0.4} m={0.7} seg={80} />
      {/* pita sambungan insulasi */}
      {[[-1.2, 0.75, 1.2, [Math.PI / 2, 0, 0]], [-1.9, 0.3, 1.42, [0, 1.25, 0]], [-2.8, 0.3, 1.15, [0, 1.4, 0]], [-3.8, 0.3, 1.05, [0, Math.PI / 2, 0]]].map(([x, y, z, rot], k) => (
        <Torus key={k} p={[x, y, z]} rad={0.133} t={0.018} c={BESI[2]} r={0.4} m={0.8} rot={rot} />
      ))}
      {/* penyangga pipa */}
      {[[-2.55, 1.22], [-3.85, 1.05]].map(([x, z]) => (
        <group key={x} position={[x, 0, z]}>
          <B p={[0, 0.085, 0]} s={[0.14, 0.17, 0.34]} c={KAYU_TUA[1]} />
          <Gundukan p={[0, 0, 0]} s={[0.22, 0.07, 0.28]} />
        </group>
      ))}
      <Pipa titik={kabel} rad={0.014} c="#1b1d20" r={0.6} />
      {[[-1.55, 1.54], [-1.9, 1.42], [-2.25, 1.31], [-2.8, 1.16], [-3.15, 1.12], [-3.5, 1.08]].map(([x, z], i) => (
        <Gundukan key={i} p={[x, 0.415, z]} s={[0.17, 0.035 + acak(i) * 0.03, 0.08]} i={i} rot={0.25} />
      ))}
    </group>
  );
};

/* =====================================================================
 *  TERAS + TANGGA + KANOPI (di depan, +X)
 * ===================================================================== */
const PZ0 = -0.65, PZ1 = 1.5, PX1 = 4.1, DEK = 1.06;

const SALJU_KANOPI = (() => {
  const s = new THREE.Shape();
  s.moveTo(0.06, -0.72);
  deret(9).forEach((k) => s.lineTo(0.86 + (k % 2 ? 0.045 : -0.01) + acak(k + 90) * 0.02, -0.72 + k * 0.18));
  s.lineTo(0.06, 0.72);
  s.closePath();
  return s;
})();

const Pagar = ({ a, b, n, seed }) => {
  const pos = (t, y) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t];
  return (
    <group>
      <Batang a={pos(0, 0.92)} b={pos(1, 0.92)} t={0.037} c={PUTIH[0]} kotak />
      <Batang a={pos(0, 0.16)} b={pos(1, 0.16)} t={0.022} c={PUTIH[3]} kotak />
      {deret(n).map((i) => {
        const t = (i + 0.5) / n;
        return <Batang key={i} a={pos(t, 0.15)} b={pos(t, 0.9)} t={0.018} c={PUTIH[(seed + i) % 4]} kotak />;
      })}
      {[0, 1].map((t) => (
        <group key={t}>
          <Batang a={pos(t, -0.02)} b={pos(t, 1.0)} t={0.048} c={PUTIH[1]} kotak />
          <Bola p={pos(t, 1.045)} rad={0.055} c={PUTIH[2]} />
          <Gundukan p={pos(t, 1.08)} s={[0.065, 0.055, 0.065]} />
        </group>
      ))}
    </group>
  );
};

const Teras = ({ cat }) => {
  const nAnak = 6, naik = DEK / nAnak, maju = 0.25;
  const xT0 = 3.07, xT1 = 4.07, xTm = (xT0 + xT1) / 2;
  const ujung = PZ1 + (nAnak - 1) * maju;
  return (
    <group>
      {/* tiang & balok teras */}
      {[[3.1, PZ0 + 0.12], [PX1 - 0.14, PZ0 + 0.12], [3.1, PZ1 - 0.12], [PX1 - 0.14, PZ1 - 0.12]].map(([x, z], i) => <Tiang key={i} x={x} z={z} i={i + 20} />)}
      <B p={[PX1 - 0.07, DEK - 0.12, (PZ0 + PZ1) / 2]} s={[0.1, 0.14, PZ1 - PZ0]} c={KAYU[3]} />
      {[PZ0 + 0.05, PZ1 - 0.05].map((z) => <B key={z} p={[(X1 + PX1) / 2, DEK - 0.12, z]} s={[PX1 - X1, 0.14, 0.1]} c={KAYU[1]} />)}
      {/* papan dek */}
      {deret(14).map((i) => {
        const w = (PZ1 - PZ0) / 14, z = PZ0 + (i + 0.5) * w;
        return (
          <group key={i}>
            <B p={[(X1 + PX1) / 2 + 0.03, DEK - 0.025, z]} s={[PX1 - X1 - 0.02, 0.05, w - 0.014]} c={pilih(KAYU, i * 5 + 2)} r={0.95} />
            {[3.1, PX1 - 0.07].map((x) => <Bola key={x} p={[x, DEK + 0.002, z]} rad={0.009} seg={8} c={BESI[2]} m={0.6} r={0.4} />)}
          </group>
        );
      })}
      {/* keset */}
      <B p={[3.22, DEK + 0.01, 0.35]} s={[0.42, 0.02, 0.8]} c="#5a4630" r={1} />
      {deret(9).map((i) => <B key={'k' + i} p={[3.22, DEK + 0.022, 0.0 + i * 0.087]} s={[0.36, 0.006, 0.035]} c={i % 2 ? '#7a6242' : '#3f3022'} r={1} />)}
      {/* anak tangga turun ke +Z */}
      {deret(nAnak - 1).map((i) => {
        const y = DEK - (i + 1) * naik, z = PZ1 + (i + 0.5) * maju;
        return (
          <group key={'a' + i}>
            {[0, 1].map((k) => <B key={k} p={[xTm, y - 0.025, z - 0.062 + k * 0.126]} s={[xT1 - xT0, 0.05, 0.118]} c={KAYU[(i + k * 2) % 5]} r={0.95} />)}
            <B p={[xTm, y + 0.003, z + 0.1]} s={[xT1 - xT0 - 0.04, 0.012, 0.035]} c={BESI[1]} r={0.6} m={0.5} />
            <Gundukan p={[xT0 + 0.12, y, z]} s={[0.12, 0.04 + acak(i) * 0.03, 0.1]} i={i} />
            <Gundukan p={[xT1 - 0.1, y, z]} s={[0.09, 0.03 + acak(i * 3) * 0.03, 0.1]} i={i + 2} />
          </group>
        );
      })}
      {/* ibu tangga */}
      {[xT0 + 0.02, xT1 - 0.02].map((x) => (
        <Batang key={x} a={[x, DEK - 0.14, PZ1]} b={[x, 0.04, ujung + 0.04]} t={0.045} c={KAYU_TUA[0]} kotak />
      ))}
      {/* pagar */}
      <Pagar a={[PX1 - 0.07, DEK, PZ0 + 0.07]} b={[PX1 - 0.07, DEK, PZ1 - 0.04]} n={12} seed={1} />
      <Pagar a={[3.0, DEK, PZ0 + 0.07]} b={[PX1 - 0.07, DEK, PZ0 + 0.07]} n={6} seed={2} />
      <Pagar a={[xT1, DEK - 0.04, PZ1]} b={[xT1, 0.06, ujung]} n={6} seed={3} />
      <Pagar a={[xT0, DEK - 0.04, PZ1]} b={[xT0, 0.06, ujung]} n={6} seed={0} />
      {/* kanopi pintu */}
      <group position={[X1 + 0.06, 3.5, 0.35]}>
        <group rotation={[0, 0, -0.32]}>
          <B p={[0.45, 0, 0]} s={[0.95, 0.07, 1.55]} c={ATAP[1]} r={0.5} m={0.4} />
          {deret(8).map((i) => <S key={i} p={[0.45, 0.042, -0.68 + i * 0.195]} rt={0.014} h={0.93} rot={[0, 0, Math.PI / 2]} seg={8} c={ATAP[3]} r={0.45} m={0.55} />)}
          {[-1, 1].map((s) => <B key={s} p={[0.45, -0.025, s * 0.79]} s={[0.97, 0.12, 0.04]} c={PUTIH[0]} />)}
          <B p={[0.94, -0.025, 0]} s={[0.04, 0.12, 1.62]} c={PUTIH[1]} />
          {/* lapisan salju menerus + riak halus */}
          <mesh position={[0, 0.095, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TANPA_GARIS}>
            <extrudeGeometry args={[SALJU_KANOPI, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.04, bevelSegments: 4 }]} />
            <M c={SALJU[0]} r={0.93} />
          </mesh>
          {deret(7).map((i) => <Gundukan key={'t' + i} p={[0.25 + acak(i * 5) * 0.4, 0.12, -0.6 + i * 0.2]} s={[0.22, 0.022 + acak(i * 3) * 0.025, 0.13]} i={i + 1} />)}
          {deret(11).map((i) => (
            <mesh key={'e' + i} position={[0.97, -0.12 - acak(i * 7) * 0.05, -0.74 + i * 0.148]} rotation={[Math.PI, 0, 0]} userData={TANPA_GARIS}>
              <coneGeometry args={[0.015, 0.08 + acak(i * 9) * 0.14, 8]} /><M c="#d3e9f8" r={0.12} />
            </mesh>
          ))}
        </group>
        {[-0.7, 0.7].map((z) => (
          <group key={z}>
            <Batang a={[0.02, -0.55, z]} b={[0.62, -0.24, z]} t={0.032} c={PUTIH[0]} kotak />
            <B p={[0.025, -0.32, z]} s={[0.05, 0.55, 0.07]} c={PUTIH[3]} />
          </group>
        ))}
      </group>
      {/* tanduk rusa di atas kanopi */}
      <group position={[X1 + 0.11, 4.16, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.9}><Tanduk /></group>
      {/* tiang kecil tempat sepatu salju */}
      <group position={[3.0, DEK, -0.4]}>
        {[-0.1, 0.1].map((z, i) => (
          <group key={z} position={[0.14, 0, z]}>
            <S p={[0, 0.2, 0]} rt={0.06} rb={0.065} h={0.3} c={i ? '#33302d' : '#3d3935'} r={0.85} />
            <Bola p={[0.05, 0.06, 0]} rad={0.075} scale={[1.45, 0.8, 0.95]} c="#2b2825" r={0.8} />
            <Torus p={[0, 0.345, 0]} rad={0.062} t={0.018} rot={[Math.PI / 2, 0, 0]} c="#8a7a64" r={1} />
          </group>
        ))}
      </group>
    </group>
  );
};

/* ---------- lentera dinding di samping pintu ---------- */
const Lentera = ({ frame }) => {
  const k = 1 + Math.sin(frame * 0.31) * 0.07 + Math.sin(frame * 0.83) * 0.04;
  const nyala = '#' + new THREE.Color('#ffc65c').multiplyScalar(k).getHexString();
  return (
    <group position={[X1 + 0.07, 2.62, -0.45]}>
      <B p={[0.01, 0.02, 0]} s={[0.03, 0.26, 0.12]} c={BESI[2]} m={0.7} r={0.4} />
      <Pipa titik={LENGAN} rad={0.012} c={BESI[2]} m={0.7} r={0.4} seg={16} />
      <group position={[0.19, -0.04, 0]}>
        <mesh position={[0, 0.11, 0]}><coneGeometry args={[0.11, 0.09, 6]} /><M c={BESI[0]} m={0.7} r={0.4} /></mesh>
        <S p={[0, -0.01, 0]} rt={0.075} rb={0.058} h={0.15} seg={6} c="#8a6420" e={nyala} r={0.2} ud={TANPA_GARIS} />
        {deret(6).map((i) => <B key={i} p={[Math.cos(i * 1.047) * 0.07, -0.01, Math.sin(i * 1.047) * 0.07]} s={[0.01, 0.16, 0.01]} c={BESI[2]} m={0.7} r={0.4} />)}
        <S p={[0, -0.1, 0]} rt={0.065} rb={0.035} h={0.035} seg={6} c={BESI[0]} m={0.7} r={0.4} />
        <Bola p={[0, 0.17, 0]} rad={0.018} c={BESI[1]} m={0.7} r={0.4} />
        <mesh userData={KHUSUS}>
          <sphereGeometry args={[0.19 * k, 20, 14]} />
          <meshBasicMaterial color="#ffc465" transparent opacity={0.13} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
};
const LENGAN = [[0.02, 0.06, 0], [0.1, 0.16, 0], [0.19, 0.14, 0]];

/* =====================================================================
 *  PERLENGKAPAN DINDING: talang tegak, meteran listrik, ski, sekop
 * ===================================================================== */
const TalangTegak = ({ x, s }) => {
  const zU = LB + OZ + 0.08;
  const jalur = useMemo(() => [[x, YP - (LB + OZ) * TN - 0.08, s * zU], [x, 4.35, s * (LB + 0.14)], [x, 3.3, s * (LB + 0.14)], [x, 1.4, s * (LB + 0.14)], [x, 1.1, s * (LB + 0.16)], [x, 0.85, s * (LB + 0.34)]], [x, s, zU]);
  return (
    <group>
      <Pipa titik={jalur} rad={0.042} c={BESI[1]} r={0.4} m={0.7} seg={60} />
      {[4.2, 3.3, 2.4, 1.5].map((y) => (
        <group key={y}>
          <Torus p={[x, y, s * (LB + 0.14)]} rad={0.046} t={0.011} rot={[Math.PI / 2, 0, 0]} c={BESI[2]} r={0.4} m={0.7} />
          <B p={[x, y, s * (LB + 0.09)]} s={[0.03, 0.03, 0.08]} c={BESI[2]} m={0.7} r={0.4} />
        </group>
      ))}
    </group>
  );
};

const Ski = () => (
  <group>
    {[0, 0.13].map((dx, i) => (
      <group key={i} position={[dx, 0, 0]}>
        <B p={[0, 0.98, 0]} s={[0.075, 1.9, 0.025]} c={i ? '#c2452f' : '#cd5038'} r={0.4} />
        <B p={[0, 1.95, 0.022]} s={[0.072, 0.17, 0.022]} rot={[0.38, 0, 0]} c={i ? '#c2452f' : '#cd5038'} r={0.4} />
        <B p={[0, 1.0, 0.015]} s={[0.022, 1.6, 0.006]} c={PUTIH[0]} r={0.4} />
        <B p={[0, 0.95, 0.028]} s={[0.085, 0.14, 0.035]} c={BESI[2]} m={0.6} r={0.4} />
        <Torus p={[0, 0.88, 0.04]} rad={0.035} t={0.007} c={BESI[3]} m={0.8} r={0.3} />
      </group>
    ))}
    {[-0.14, 0.27].map((x) => (
      <group key={x} position={[x, 0, 0.05]}>
        <S p={[0, 0.7, 0]} rt={0.011} h={1.35} c="#b9bec4" m={0.8} r={0.3} />
        <S p={[0, 1.34, 0]} rt={0.021} h={0.14} c="#22252a" r={0.8} />
        <Torus p={[0, 0.14, 0]} rad={0.055} t={0.008} rot={[Math.PI / 2, 0, 0]} c="#22252a" />
      </group>
    ))}
  </group>
);

const Sekop = () => (
  <group>
    <S p={[0, 0.78, 0]} rt={0.022} h={1.15} c={KAYU[2]} />
    <Torus p={[0, 1.4, 0]} rad={0.065} t={0.018} c="#2a2d32" r={0.7} />
    <B p={[0, 0.2, 0.01]} s={[0.36, 0.32, 0.022]} c="#d9822b" r={0.55} m={0.2} />
    {[-1, 0, 1].map((s) => <B key={s} p={[s * 0.17, 0.2, 0.032]} s={[0.018, 0.32, 0.026]} c="#b96a1e" r={0.55} />)}
    <B p={[0, 0.045, 0.012]} s={[0.37, 0.045, 0.028]} c={BESI[3]} m={0.7} r={0.35} />
    <S p={[0, 0.38, 0]} rt={0.032} h={0.12} c={BESI[1]} m={0.7} r={0.4} />
  </group>
);

const Meteran = () => (
  <group>
    <B p={[0, 0, 0]} s={[0.36, 0.46, 0.11]} c="#aeb4ba" r={0.45} m={0.5} />
    <B p={[0, 0, 0.06]} s={[0.31, 0.41, 0.012]} c="#c3c8cd" r={0.45} m={0.4} />
    <S p={[0, 0.07, 0.07]} rt={0.075} h={0.025} rot={[Math.PI / 2, 0, 0]} c="#e9eef0" r={0.15} />
    <B p={[0, 0.09, 0.087]} s={[0.08, 0.025, 0.006]} c="#20252a" />
    <B p={[0, -0.08, 0.07]} s={[0.12, 0.09, 0.006]} c="#f2c230" />
    <B p={[0, -0.08, 0.076]} s={[0.016, 0.055, 0.004]} rot={[0, 0, 0.4]} c="#1a1a1a" />
    <Bola p={[0.12, -0.15, 0.07]} rad={0.016} c={BESI[2]} m={0.7} r={0.4} />
    <Gundukan p={[0, 0.23, 0]} s={[0.2, 0.05, 0.08]} />
  </group>
);

/* =====================================================================
 *  BENDA DI HALAMAN: drum, peti, kereta luncur, tabung gas, tongkat salju
 * ===================================================================== */
const Drum = ({ p, c, i }) => (
  <group position={p}>
    <S p={[0, 0.37, 0]} rt={0.24} h={0.74} seg={32} c={c} r={0.55} m={0.45} />
    {[0.02, 0.25, 0.5, 0.73].map((y) => <Torus key={y} p={[0, y, 0]} rad={0.242} t={0.016} rot={[Math.PI / 2, 0, 0]} c={BESI[1]} r={0.45} m={0.65} />)}
    <S p={[0.1, 0.75, 0.06]} rt={0.035} h={0.025} c={BESI[2]} m={0.7} r={0.4} />
    {deret(10).map((k) => {
      const a = acak(i * 9 + k) * Math.PI * 2;
      return <B key={k} p={[Math.sin(a) * 0.241, 0.08 + acak(i + k * 7) * 0.58, Math.cos(a) * 0.241]} s={[0.04 + acak(k) * 0.05, 0.03 + acak(k + 5) * 0.08, 0.004]} rot={[0, a, 0]} c={KARAT[k % 3]} r={0.95} ud={TANPA_GARIS} />;
    })}
    <B p={[0, 0.38, 0.242]} s={[0.18, 0.13, 0.004]} c="#f2c230" />
    <mesh position={[0, 0.385, 0.247]} scale={[1, 1, 0.1]}><coneGeometry args={[0.04, 0.075, 3]} /><M c="#1a1a1a" /></mesh>
    <Gundukan p={[-0.03, 0.75, 0]} s={[0.2, 0.09, 0.2]} i={i} />
  </group>
);

const Peti = ({ p, s = 0.5, i = 0, rot = 0 }) => (
  <group position={p} rotation={[0, rot, 0]}>
    <B p={[0, s / 2, 0]} s={[s - 0.05, s - 0.05, s - 0.05]} c={KAYU[3]} />
    {[0, 1, 2, 3].map((sisi) => (
      <group key={sisi} position={[0, s / 2, 0]} rotation={[0, (sisi * Math.PI) / 2, 0]}>
        {deret(4).map((k) => <B key={k} p={[0, -s / 2 + (k + 0.5) * (s / 4), s / 2 - 0.018]} s={[s - 0.04, s / 4 - 0.012, 0.022]} c={KAYU[(i + k + sisi) % 5]} />)}
        {[-1, 1].map((e) => <B key={e} p={[e * (s / 2 - 0.035), 0, s / 2]} s={[0.055, s, 0.022]} c={KAYU[4]} />)}
        <B p={[0, 0, s / 2 - 0.002]} s={[0.05, s * 1.15, 0.012]} rot={[0, 0, 0.78]} c={KAYU[2]} />
        {[-1, 1].map((e) => [-1, 1].map((f) => <Bola key={e + '' + f} p={[e * (s / 2 - 0.035), f * (s / 2 - 0.05), s / 2 + 0.014]} rad={0.01} seg={8} c={BESI[2]} m={0.6} r={0.4} />))}
      </group>
    ))}
    <B p={[0, s - 0.012, 0]} s={[s, 0.025, s]} c={KAYU[i % 5]} />
    <Gundukan p={[0.02, s, 0]} s={[s * 0.45, 0.07, s * 0.42]} i={i} />
  </group>
);

const KeretaLuncur = () => {
  const luncur = useMemo(() => [-1, 1].map((s) => [[-0.65, 0.04, s * 0.27], [0, 0.035, s * 0.27], [0.55, 0.05, s * 0.27], [0.76, 0.17, s * 0.27], [0.72, 0.31, s * 0.27]]), []);
  return (
    <group>
      {[-1, 1].map((s, i) => (
        <group key={s}>
          <Pipa titik={luncur[i]} rad={0.028} c={KAYU[2]} />
          {[-0.45, 0, 0.45].map((x) => <B key={x} p={[x, 0.16, s * 0.27]} s={[0.04, 0.24, 0.04]} c={KAYU[0]} />)}
          <B p={[0, 0.28, s * 0.27]} s={[1.18, 0.04, 0.05]} c={KAYU[1]} />
          <Batang a={[-0.55, 0.28, s * 0.27]} b={[-0.7, 0.7, s * 0.27]} t={0.022} c={KAYU[0]} />
        </group>
      ))}
      <Batang a={[-0.7, 0.7, -0.29]} b={[-0.7, 0.7, 0.29]} t={0.024} c={KAYU[3]} />
      {deret(5).map((i) => <B key={i} p={[0, 0.315, -0.22 + i * 0.11]} s={[1.14, 0.028, 0.095]} c={KAYU[(i * 2) % 5]} />)}
      {/* muatan: karung & tali */}
      <mesh position={[-0.15, 0.46, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.14, 0.4, 8, 18]} /><M c="#566b4a" r={0.97} /></mesh>
      <Bola p={[0.34, 0.43, 0.02]} rad={0.15} scale={[1.1, 0.75, 1.15]} c="#9a8663" r={1} />
      {[-0.3, 0.02].map((x) => <Torus key={x} p={[x, 0.45, 0]} rad={0.147} t={0.011} rot={[0, Math.PI / 2, 0]} c="#c9a24a" r={0.9} />)}
      <Pipa titik={TALI} rad={0.011} c="#c9a24a" r={0.9} />
    </group>
  );
};
const TALI = [[0.72, 0.28, 0.27], [0.96, 0.05, 0.15], [1.05, 0.03, -0.1], [0.86, 0.03, -0.3], [0.72, 0.28, -0.27]];

const TabungGas = ({ p, c }) => (
  <group position={p}>
    <S p={[0, 0.28, 0]} rt={0.14} h={0.46} seg={28} c={c} r={0.4} m={0.5} />
    <Bola p={[0, 0.51, 0]} rad={0.14} scale={[1, 0.55, 1]} c={c} r={0.4} m={0.5} />
    <Torus p={[0, 0.045, 0]} rad={0.12} t={0.022} rot={[Math.PI / 2, 0, 0]} c={BESI[1]} m={0.6} r={0.45} />
    <S p={[0, 0.61, 0]} rt={0.03} h={0.07} c="#b89a52" m={0.85} r={0.3} />
    <Torus p={[0, 0.63, 0]} rad={0.085} t={0.012} rot={[Math.PI / 2, 0, 0]} c={BESI[2]} m={0.6} r={0.4} />
    <B p={[0, 0.3, 0.14]} s={[0.1, 0.12, 0.006]} c={PUTIH[0]} />
  </group>
);

const KayuBakar = () => (
  <group>
    {deret(4).map((baris) => deret(6 - baris).map((i) => {
      const k = baris * 7 + i, r = 0.075 + acak(k) * 0.012;
      const x = -0.4 + i * 0.16 + baris * 0.08, y = 0.08 + baris * 0.138;
      return (
        <group key={k} position={[x, y, (acak(k * 3) - 0.5) * 0.05]}>
          <S p={[0, 0, 0]} rt={r} h={0.46} rot={[Math.PI / 2, 0, 0]} seg={12} c={KAYU_TUA[k % 5]} r={1} />
          {[-1, 1].map((s) => (
            <group key={s} position={[0, 0, s * 0.231]}>
              <S p={[0, 0, 0]} rt={r * 0.85} h={0.006} rot={[Math.PI / 2, 0, 0]} seg={16} c={['#c49a66', '#b3895a', '#d0a974'][k % 3]} />
              <Torus p={[0, 0, s * 0.005]} rad={r * 0.45} t={0.006} c="#8a6540" />
            </group>
          ))}
        </group>
      );
    }))}
    <Gundukan p={[-0.02, 0.55, 0]} s={[0.26, 0.09, 0.25]} />
    {[-0.52, 0.52].map((x) => <B key={x} p={[x, 0.3, 0]} s={[0.07, 0.6, 0.08]} c={KAYU[3]} />)}
  </group>
);

/* tongkat penanda salju bergaris */
const Tongkat = ({ p, t = 1.3 }) => (
  <group position={p}>
    {deret(6).map((i) => <S key={i} p={[0, (i + 0.5) * (t / 6), 0]} rt={0.024} h={t / 6} seg={10} c={i % 2 ? '#e8e6de' : '#d4492c'} r={0.55} />)}
    <S p={[0, t + 0.02, 0]} rt={0.033} h={0.05} c="#f2c230" e="#5a4300" />
    <Gundukan p={[0, 0, 0]} s={[0.16, 0.09, 0.16]} />
  </group>
);

/* ---------- tiang panji berkibar di gevel belakang ---------- */
const Panji = ({ frame }) => {
  const n = 10;
  let y = 0, z = 0;
  const ruas = deret(n).map((i) => {
    const sud = Math.sin(frame / 6 - i * 0.75) * (0.1 + i * 0.035);
    const hasil = { i, x: z, geser: Math.sin(sud) * 0.115, y, sud };
    z += Math.sin(sud) * 0.115;
    y += 0.115;
    return hasil;
  });
  return (
    <group position={[X0 - 0.06, 3.35, 1.78]}>
      <B p={[-0.01, 0, 0]} s={[0.04, 0.16, 0.14]} c={BESI[2]} m={0.7} r={0.4} />
      <Batang a={[0, 0, 0]} b={[-0.95, 0.45, 0]} t={0.022} c={PUTIH[0]} />
      <Bola p={[-0.97, 0.46, 0]} rad={0.035} c="#c9a24a" m={0.85} r={0.3} />
      {/* panji panjang meruncing (vimpel) menjuntai & berkibar */}
      <group position={[-0.86, 0.41, 0]}>
        {ruas.map(({ i, x, geser, sud }) => (
          <B key={i} p={[0, -0.06 - i * 0.11, x + geser / 2]} s={[0.24 - i * 0.019, 0.125, 0.012]} rot={[-sud, 0, 0]}
            c={i < 3 ? '#b52f3a' : i < 5 ? '#eef0f2' : i < 7 ? '#24477f' : '#b52f3a'} r={0.9} />
        ))}
      </group>
    </group>
  );
};

/* =====================================================================
 *  TANAH BEKU: poligon permafrost, kerikil, salju, rumput kering
 * ===================================================================== */
const TanahBeku = () => (
  <group>
    {/* retak poligon tanah beku */}
    {deret(11).map((i) => deret(7).map((j) => {
      const k = i * 13 + j;
      const x = -4.1 + i * 0.82 + (j % 2) * 0.4 + (acak(k) - 0.5) * 0.18;
      const z = -2.75 + j * 0.9 + (acak(k * 3) - 0.5) * 0.18;
      if (x > 4.4) return null;
      return (
        <S key={k} p={[x, 0.006 + acak(k * 5) * 0.012, z]} rt={0.36 + acak(k * 7) * 0.11} rb={0.45 + acak(k * 7) * 0.11} h={0.012} seg={7}
          rot={[0, acak(k * 9) * 3, 0]} c={TANAH[k % 5]} r={1} ud={TANPA_GARIS} />
      );
    }))}
    {/* kerikil & batu */}
    {deret(170).map((i) => {
      const x = -4.4 + acak(i * 3 + 1) * 8.8, z = -3.1 + acak(i * 7 + 2) * 6.3;
      const r = 0.018 + Math.pow(acak(i * 11), 3) * 0.1;
      return (
        <mesh key={'k' + i} position={[x, r * 0.55, z]} rotation={[acak(i) * 3, acak(i + 1) * 3, 0]} scale={[1.25, 0.7, 1]} userData={TANPA_GARIS}>
          <dodecahedronGeometry args={[r, 0]} /><M c={['#777a80', '#5d6068', '#8f8a82', '#4a4a4e', '#a3a5a8'][i % 5]} r={0.95} />
        </mesh>
      );
    })}
    {/* gumpalan salju sekeliling */}
    {deret(48).map((i) => {
      const a = (i / 48) * Math.PI * 2;
      const x = Math.cos(a) * (4.2 + acak(i * 5) * 0.35), z = Math.sin(a) * (2.95 + acak(i * 9) * 0.4);
      return <Gundukan key={'s' + i} p={[x, 0, z]} i={i} rot={acak(i) * 3} s={[0.22 + acak(i * 13) * 0.35, 0.06 + acak(i * 17) * 0.13, 0.18 + acak(i * 19) * 0.25]} />;
    })}
    {deret(22).map((i) => (
      <Gundukan key={'t' + i} p={[-3.8 + acak(i * 23) * 7.2, 0.005, -2.4 + acak(i * 29) * 4.8]} i={i + 1} rot={acak(i) * 3}
        s={[0.14 + acak(i * 31) * 0.3, 0.025 + acak(i * 37) * 0.03, 0.1 + acak(i * 41) * 0.22]} />
    ))}
    {/* rumput arktik kering */}
    {deret(26).map((i) => {
      const x = -4.3 + acak(i * 43 + 5) * 8.6;
      const z = (i % 2 ? 1 : -1) * (2.6 + acak(i * 47) * 0.55);
      return (
        <group key={'r' + i} position={[x, 0, z]}>
          {deret(7).map((k) => (
            <mesh key={k} position={[(acak(i + k * 3) - 0.5) * 0.14, 0.08, (acak(i + k * 5) - 0.5) * 0.14]}
              rotation={[(acak(i * k + 1) - 0.5) * 0.8, 0, (acak(i * k + 2) - 0.5) * 0.8]} userData={TANPA_GARIS}>
              <coneGeometry args={[0.012, 0.17 + acak(i + k) * 0.09, 5]} /><M c={['#a8915c', '#8f7a4a', '#bba56e'][k % 3]} r={1} />
            </mesh>
          ))}
        </group>
      );
    })}
  </group>
);

/* =====================================================================
 *  BAGIAN HIDUP: asap, tetes air, serpihan salju
 * ===================================================================== */
const Asap = ({ frame, fps }) => {
  const t0 = frame / fps;
  return (
    <group position={[-2.1, YP - 0.65 * TN + 1.36, 0.65]}>
      {deret(14).map((i) => {
        const t = (t0 / 3.2 + i / 14) % 1;
        const r = 0.09 + t * 0.27;
        return (
          <mesh key={i} userData={KHUSUS}
            position={[-t * t * 1.15 + Math.sin(t * 8 + i) * 0.08, t * 1.35, Math.cos(t * 6 + i * 2) * 0.1]}
            scale={[1, 0.85, 1]}>
            <sphereGeometry args={[r, 18, 12]} />
            <meshStandardMaterial color={['#b9bfc9', '#c9ced7', '#a9b0bc'][i % 3]} roughness={1} transparent
              opacity={0.55 * Math.min(1, t * 7) * (1 - t)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

const Tetesan = ({ frame, fps }) => {
  const yU = YP - (LB + OZ) * TN - 0.4;
  return (
    <group>
      {[[-3.1, 1], [-1.0, 1], [1.4, 1], [-2.2, -1], [0.8, -1]].map(([x, s], i) => {
        const t = (frame / fps / 1.7 + acak(i * 7)) % 1;
        if (t > 0.55) return null;
        const q = t / 0.55;
        return <Bola key={i} p={[x, yU - q * q * (yU - 0.15), s * (LB + OZ + 0.075)]} rad={0.022} seg={10} scale={[1, 1.5, 1]} c="#bfe0f6" r={0.1} ud={TANPA_GARIS} />;
      })}
    </group>
  );
};

const Serpihan = ({ frame, fps }) => (
  <group>
    {deret(34).map((i) => {
      const t = (frame / fps / (2.4 + acak(i) * 1.6) + acak(i * 3)) % 1;
      const x = X0 + 0.1 + acak(i * 5) * (PJ - 0.2) - t * 0.9;
      const y = YP + 0.28 + Math.sin(t * Math.PI) * 0.22 - t * 0.35 + acak(i * 7) * 0.12;
      return (
        <Bola key={i} p={[x, y, (acak(i * 11) - 0.5) * 0.4 + Math.sin(t * 7 + i) * 0.12]} rad={0.013 + acak(i * 13) * 0.012} seg={8}
          c="#f4f8ff" e="#59606b" ud={TANPA_GARIS} />
      );
    })}
  </group>
);

/* =====================================================================
 *  KOMPONEN UTAMA
 * ===================================================================== */
export default function RumahKayuLongyearbyen(props) {
  const frame = props.frame || 0;
  const fps = props.fps || 30;
  const malam = !!props.malam;
  const cat = useMemo(() => palet(props.warna), [props.warna]);

  const statis = useMemo(() => (
    <group>
      <TanahBeku />
      <Panggung />
      <PipaUtilitas />
      <Atap />
      <Cerobong />
      <PerlengkapanAtap />
    </group>
  ), []);

  const perabot = useMemo(() => (
    <group>
      <Teras cat={cat} />
      <TalangTegak x={X0 + 0.34} s={1} />
      <TalangTegak x={X0 + 0.34} s={-1} />
      <TalangTegak x={X1 - 0.3} s={-1} />
      {/* ski & tongkat bersandar di dinding depan teras */}
      <group position={[0.3, 0, 2.86]} rotation={[-0.19, 0, 0]}><Ski /></group>
      <group position={[2.45, 0, 2.84]} rotation={[-0.24, 0, 0.05]}><Sekop /></group>
      <group position={[X0 - 0.12, 2.2, -0.05]} rotation={[0, -Math.PI / 2, 0]}><Meteran /></group>
      <Pipa titik={KABEL_METER} rad={0.016} c="#1b1d20" r={0.6} />
      {/* halaman */}
      <Drum p={[-3.75, 0, 2.85]} c="#b5472e" i={1} />
      <Drum p={[-3.18, 0, 3.02]} c="#3f6f8c" i={2} />
      <Peti p={[-2.5, 0, 2.95]} s={0.48} i={1} rot={0.25} />
      <Peti p={[-2.52, 0.5, 2.95]} s={0.3} i={3} rot={-0.3} />
      <group position={[-0.95, 0, 3.02]} rotation={[0, 0.12, 0]}><KeretaLuncur /></group>
      <TabungGas p={[3.35, 0, -1.15]} c="#c0392b" />
      <TabungGas p={[3.68, 0, -1.28]} c="#a3aab0" />
      <group position={[-1.2, 0, -2.85]}><KayuBakar /></group>
      <Peti p={[1.3, 0, -2.9]} s={0.55} i={2} rot={-0.2} />
      <Drum p={[2.1, 0, -2.85]} c="#5a7a4a" i={3} />
      <Tongkat p={[4.4, 0, 2.75]} t={1.4} />
      <Tongkat p={[-4.4, 0, -2.4]} t={1.2} />
      <Tongkat p={[4.35, 0, -2.2]} t={1.1} />
    </group>
  ), [cat]);

  return (
    <group>
      {statis}
      {perabot}
      <Badan cat={cat} frame={frame} malam={malam} />
      <Lentera frame={frame} />
      <Panji frame={frame} />
      <Asap frame={frame} fps={fps} />
      <Tetesan frame={frame} fps={fps} />
      <Serpihan frame={frame} fps={fps} />
    </group>
  );
}

const KABEL_METER = [[X0 - 0.12, 2.43, -0.05], [X0 - 0.13, 3.0, 0.0], [X0 - 0.17, 3.15, 0.1], [X0 - 0.13, 3.4, 0.15], [X0 - 0.12, 4.55, 0.2]];
