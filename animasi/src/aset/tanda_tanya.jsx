import React from 'react';
import * as THREE from 'three';

/*
 * Tanda tanya 3D besar ±50 cm berwarna amber #FFB547 yang mengambang & bergoyang pelan (mis. di atas otak).
 *
 * Acuan benda nyata: huruf timbul papan nama "channel letter" dua muka (double-faced, model gantung):
 *  - badan (return) pelat aluminium tebal ±7 cm dicat amber tua, tepi dibevel, ada garis sambungan pelat & paku keling
 *  - muka depan & belakang akrilik amber (#FFB547) diterangi LED dari dalam → titik-titik terang (hotspot) samar
 *    mengikuti jalur modul LED di sepanjang garis tengah huruf
 *  - lis plastik "trim cap" keemasan di sekeliling muka, dikunci sekrup kecil di sisi tiap ±6 cm
 *  - dua baut mata (eyebolt) di atas untuk menggantung, lubang pembuangan air (weep hole) di bawah,
 *    grommet kabel, stiker pabrik fiktif "LENTERA SIGNWORKS", cat terkelupas, noda & debu
 * Karena ini simbol "bertanya", ditambah percikan kilau kecil yang mengorbit & cincin cahaya samar di bawahnya.
 *
 * Arah: muka huruf menghadap +X (dibangun menghadap +Z lalu diputar 90°). Kedua muka identik.
 * Alas di y = 0 (titik terbawah melayang ±1-4 cm di atas 0).
 * Gerak (dari props.frame): naik-turun mengambang, miring kiri-kanan pelan, menoleh pelan, LED berdenyut halus,
 * kilau mengorbit & berkelip, cincin cahaya bernapas.
 */
export const meta = {
  nama: 'tanda_tanya',
  jenis: 'properti',
  keterangan: 'tanda tanya 3D ±50 cm amber #FFB547 gaya huruf timbul papan nama (akrilik menyala, lis emas, sekrup, baut gantung), mengambang & bergoyang pelan',
  ukuran: 0.5,
};

/* ---------- ukuran (meter) ---------- */
const C = [0, 0.35];          // pusat lengkung kait
const RL = 0.148;             // jari-jari luar kait
const RD = 0.066;             // jari-jari dalam kait
const RM = (RL + RD) / 2;     // garis tengah goresan
const TB = (RL - RD) / 2;     // setengah tebal goresan (0.041)
const SW = 0.04;              // setengah lebar batang
const Y_BATANG = 0.142;       // ujung bawah batang
const TITIK = [0, 0.058];     // pusat titik
const RT = 0.046;             // jari-jari titik
const D = 0.062;              // kedalaman badan (tanpa bevel)
const BT = 0.004;             // bevel tebal
const BS = 0.004;             // bevel lebar
const ZM = D / 2 + BT;        // bidang muka badan
const PT = 0.004;             // tebal akrilik muka
const ZP = ZM + PT - 0.0005;  // permukaan akrilik
const PIVOT = 0.26;

const rad = (d) => (d * Math.PI) / 180;
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const pol = (r, a) => [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)];

/* ---------- nada warna ---------- */
const AMBER = ['#FFB547', '#FFC260', '#FFCB78', '#FFD48C', '#F5A93A', '#FFBE55'];
const BADAN = ['#C98328', '#B87420', '#D69236', '#A9681A', '#DE9E48', '#9A5E16'];
const TRIM = ['#E7A63C', '#D4922C', '#F0B856', '#C2801F'];
const KROM = ['#e6e6e6', '#c2c2c2', '#9d9d9d', '#f5f5f5'];
const GELAP = ['#2a2117', '#3a2e20', '#1d1812'];

/* ---------- bentuk ---------- */
const A0 = rad(205);   // ujung kiri kait
const A1 = rad(-45);   // pangkal leher kanan

const bentukKait = (() => {
  const s = new THREE.Shape();
  const p0 = pol(RL, A0);
  s.moveTo(p0[0], p0[1]);
  s.absarc(C[0], C[1], RL, A0, A1, true); // sisi luar lewat atas
  const pl = pol(RL, A1);
  const t = [Math.cos(A1 - Math.PI / 2), Math.sin(A1 - Math.PI / 2)];
  s.bezierCurveTo(pl[0] + t[0] * 0.05, pl[1] + t[1] * 0.05, SW, 0.245, SW, 0.205);
  s.lineTo(SW, Y_BATANG);
  s.lineTo(-SW, Y_BATANG);
  s.lineTo(-SW, 0.21);
  const pd = pol(RD, A1);
  s.bezierCurveTo(-SW, 0.255, pd[0] - (-t[0]) * 0.035, pd[1] - (-t[1]) * 0.035, pd[0], pd[1]);
  s.absarc(C[0], C[1], RD, A1, A0, false); // sisi dalam kembali
  const q = pol(RM, A0);
  s.absarc(q[0], q[1], TB, A0 + Math.PI, A0, true); // ujung membulat
  return s;
})();

const bentukTitik = (() => {
  const s = new THREE.Shape();
  s.absarc(TITIK[0], TITIK[1], RT, 0, Math.PI * 2, false);
  return s;
})();

const OPS_BADAN = { depth: D, bevelEnabled: true, bevelThickness: BT, bevelSize: BS, bevelSegments: 4, curveSegments: 48 };
const OPS_MUKA = { depth: PT - 0.0005, bevelEnabled: false, curveSegments: 48 };

/* ---------- garis tepi + normal keluar ---------- */
const dalamPoligon = (pts, x, y) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
};
const tepiDenganNormal = (bentuk, n) => {
  const pts = bentuk.getSpacedPoints(n).slice(0, -1);
  return pts.map((p, i) => {
    const a = pts[(i - 1 + pts.length) % pts.length];
    const b = pts[(i + 1) % pts.length];
    let nx = b.y - a.y, ny = -(b.x - a.x);
    const L = Math.hypot(nx, ny) || 1;
    nx /= L; ny /= L;
    if (dalamPoligon(pts, p.x + nx * 0.004, p.y + ny * 0.004)) { nx = -nx; ny = -ny; }
    return { x: p.x, y: p.y, nx, ny };
  });
};
const TEPI_KAIT = tepiDenganNormal(bentukKait, 360);
const TEPI_TITIK = tepiDenganNormal(bentukTitik, 96);
const kurva = (tepi, off) => new THREE.CatmullRomCurve3(
  tepi.map((p) => new THREE.Vector3(p.x + p.nx * off, p.y + p.ny * off, 0)), true, 'centripetal');
const KURVA_KAIT = kurva(TEPI_KAIT, BS - 0.0005);
const KURVA_TITIK = kurva(TEPI_TITIK, BS - 0.0005);

/* ---------- garis tengah (jalur modul LED) ---------- */
const kurvaLeher = new THREE.CubicBezierCurve(
  new THREE.Vector2(...pol(RM, A1)),
  new THREE.Vector2(pol(RM, A1)[0] - 0.028, pol(RM, A1)[1] - 0.028),
  new THREE.Vector2(0, 0.25),
  new THREE.Vector2(0, 0.205),
);
const LED = (() => {
  const arr = [];
  const n = 12;
  for (let i = 0; i < n; i++) arr.push(pol(RM, rad(198 - (i * 236) / (n - 1))));
  [0.35, 0.75].forEach((t) => { const p = kurvaLeher.getPoint(t); arr.push([p.x, p.y]); });
  arr.push([0, 0.19], [0, 0.163]);
  arr.push([TITIK[0] - 0.014, TITIK[1] + 0.008], [TITIK[0] + 0.015, TITIK[1] - 0.006]);
  return arr;
})();

/* sekrup trim cap: tiap ±6 cm di sisi */
const pilihJarak = (tepi, jarak) => {
  const out = [];
  let akum = jarak / 2;
  for (let i = 1; i < tepi.length; i++) {
    akum += Math.hypot(tepi[i].x - tepi[i - 1].x, tepi[i].y - tepi[i - 1].y);
    if (akum >= jarak) { out.push(tepi[i]); akum = 0; }
  }
  return out;
};
const SEKRUP_KAIT = pilihJarak(TEPI_KAIT, 0.06);
const SEKRUP_TITIK = pilihJarak(TEPI_TITIK, 0.06);
const KELING = pilihJarak(TEPI_KAIT, 0.115);
const CAT_KELUPAS = TEPI_KAIT.filter((_, i) => acak(i + 7) > 0.955);

/* ---------- material ---------- */
const M = ({ c, r = 0.5, m = 0, e, ei = 1 }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0} />
);
const Pendar = ({ c, op }) => <meshBasicMaterial color={c} transparent opacity={op} depthWrite={false} toneMapped={false} />;

/* ---------- sekrup kepala bulat di sisi (sumbu sejajar normal) ---------- */
const Sekrup = ({ p, z, i, keluar = BS + 0.0004 }) => (
  <group position={[p.x + p.nx * keluar, p.y + p.ny * keluar, z]} rotation={[0, 0, Math.atan2(p.ny, p.nx) - Math.PI / 2]}>
    <mesh position={[0, 0.0007, 0]}>
      <cylinderGeometry args={[0.0034, 0.0036, 0.0014, 14]} />
      <M c={KROM[i % 3]} r={0.28} m={0.85} />
    </mesh>
    <mesh position={[0, 0.0016, 0]} scale={[1, 0.45, 1]}>
      <sphereGeometry args={[0.0032, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <M c={KROM[(i + 1) % 4]} r={0.25} m={0.85} />
    </mesh>
    <mesh position={[0, 0.0026, 0]} rotation={[0, acak(i) * Math.PI, 0]}>
      <boxGeometry args={[0.0045, 0.0006, 0.0008]} />
      <M c="#4a4a4a" r={0.6} m={0.3} />
    </mesh>
  </group>
);

/* ---------- satu muka akrilik (depan / belakang) ---------- */
const Muka = ({ frame, warna }) => {
  const denyut = 0.22 + Math.sin(frame / 13) * 0.05;
  return (
    <group>
      {/* akrilik muka kait & titik */}
      <mesh position={[0, 0, ZM - 0.0005]}>
        <extrudeGeometry args={[bentukKait, OPS_MUKA]} />
        <M c={warna} r={0.22} e={warna} ei={denyut} />
      </mesh>
      <mesh position={[0, 0, ZM - 0.0005]}>
        <extrudeGeometry args={[bentukTitik, OPS_MUKA]} />
        <M c={warna} r={0.22} e={warna} ei={denyut} />
      </mesh>

      {/* trim cap keemasan di tepi muka */}
      <mesh position={[0, 0, ZM + 0.0012]}>
        <tubeGeometry args={[KURVA_KAIT, 520, 0.0042, 10, true]} />
        <M c={TRIM[0]} r={0.32} m={0.25} />
      </mesh>
      <mesh position={[0, 0, ZM + 0.0012]}>
        <tubeGeometry args={[KURVA_TITIK, 140, 0.0042, 10, true]} />
        <M c={TRIM[0]} r={0.32} m={0.25} />
      </mesh>
      {/* bibir dalam trim cap (lebih gelap, menutup sambungan akrilik) */}
      <mesh position={[0, 0, ZP + 0.0002]}>
        <tubeGeometry args={[kurva(TEPI_KAIT, -0.0012), 520, 0.0016, 6, true]} />
        <M c={TRIM[3]} r={0.45} m={0.2} />
      </mesh>
      <mesh position={[0, 0, ZP + 0.0002]}>
        <tubeGeometry args={[kurva(TEPI_TITIK, -0.0012), 140, 0.0016, 6, true]} />
        <M c={TRIM[3]} r={0.45} m={0.2} />
      </mesh>

      {/* hotspot modul LED yang tembus akrilik (berdenyut bergiliran) */}
      {LED.map(([x, y], i) => {
        const k = 0.5 + 0.5 * Math.sin(frame / 9 - i * 0.7);
        return (
          <group key={'led' + i} position={[x, y, ZP + 0.0002]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.024, 0.024, 0.0004, 28]} />
              <M c={AMBER[1]} r={0.25} e={AMBER[1]} ei={0.18 + k * 0.15} />
            </mesh>
            <mesh position={[0, 0, 0.0003]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.014, 0.014, 0.0004, 24]} />
              <M c={AMBER[2]} r={0.22} e={AMBER[2]} ei={0.25 + k * 0.25} />
            </mesh>
            <mesh position={[0, 0, 0.0006]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.006, 0.006, 0.0004, 18]} />
              <M c={AMBER[3]} r={0.2} e="#FFE2A8" ei={0.6 + k * 0.6} />
            </mesh>
          </group>
        );
      })}

      {/* kilau pantulan di permukaan akrilik (garis miring) */}
      {[0, 1, 2].map((i) => {
        const a = rad(150 - i * 14);
        const [x, y] = pol(RM + 0.022, a);
        return (
          <mesh key={'kl' + i} position={[x, y, ZP + 0.0011]} rotation={[0, 0, a + Math.PI / 2]}>
            <boxGeometry args={[0.03 - i * 0.008, 0.0035, 0.0004]} />
            <M c="#FFF1D2" r={0.1} e="#FFF1D2" ei={0.5} />
          </mesh>
        );
      })}
      <mesh position={[TITIK[0] - 0.02, TITIK[1] + 0.02, ZP + 0.0011]} rotation={[0, 0, 0.8]}>
        <boxGeometry args={[0.016, 0.003, 0.0004]} />
        <M c="#FFF1D2" r={0.1} e="#FFF1D2" ei={0.5} />
      </mesh>

      {/* debu & noda tipis di akrilik */}
      {Array.from({ length: 14 }, (_, i) => {
        const a = rad(205 - acak(i + 3) * 250);
        const [x, y] = pol(RM + (acak(i + 40) - 0.5) * 0.05, a);
        return (
          <mesh key={'nd' + i} position={[x, y, ZP + 0.0009]} rotation={[Math.PI / 2, acak(i + 5) * 3, 0]}
            scale={[0.6 + acak(i + 9) * 1.2, 1, 1]}>
            <cylinderGeometry args={[0.0018 + acak(i + 80) * 0.004, 0.0018 + acak(i + 80) * 0.004, 0.0003, 12]} />
            <M c={['#E39E3A', '#D9A35A', '#F2B85E'][i % 3]} r={0.7} />
          </mesh>
        );
      })}

      {/* sekrup trim cap di sisi, dekat muka */}
      {SEKRUP_KAIT.map((p, i) => <Sekrup key={'sk' + i} p={p} z={ZM - 0.005} i={i} />)}
      {SEKRUP_TITIK.map((p, i) => <Sekrup key={'st' + i} p={p} z={ZM - 0.005} i={i + 3} />)}
    </group>
  );
};

/* ---------- badan aluminium (return) ---------- */
const Badan = () => (
  <group>
    <mesh position={[0, 0, -D / 2]}>
      <extrudeGeometry args={[bentukKait, OPS_BADAN]} />
      <M c={BADAN[0]} r={0.48} m={0.35} />
    </mesh>
    <mesh position={[0, 0, -D / 2]}>
      <extrudeGeometry args={[bentukTitik, OPS_BADAN]} />
      <M c={BADAN[0]} r={0.48} m={0.35} />
    </mesh>

    {/* garis sambungan pelat return (vertikal, dari muka ke muka) */}
    {[0.12, 0.31, 0.52, 0.74, 0.9].map((f, i) => {
      const p = TEPI_KAIT[Math.floor(f * TEPI_KAIT.length)];
      return (
        <mesh key={'sb' + i} position={[p.x + p.nx * (BS + 0.0002), p.y + p.ny * (BS + 0.0002), 0]}
          rotation={[0, 0, Math.atan2(p.ny, p.nx)]}>
          <boxGeometry args={[0.0012, 0.0028, D - 0.006]} />
          <M c={BADAN[5]} r={0.7} m={0.3} />
        </mesh>
      );
    })}

    {/* paku keling di tengah sisi */}
    {KELING.map((p, i) => (
      <mesh key={'kl' + i} position={[p.x + p.nx * (BS + 0.0002), p.y + p.ny * (BS + 0.0002), (i % 2 ? 1 : -1) * 0.008]}>
        <sphereGeometry args={[0.0026, 12, 8]} />
        <M c={KROM[(i + 2) % 3]} r={0.3} m={0.8} />
      </mesh>
    ))}

    {/* pita warna bervariasi di sisi (bekas sapuan cat / pantulan) */}
    {TEPI_KAIT.filter((_, i) => i % 9 === 0).map((p, i) => (
      <mesh key={'pc' + i} position={[p.x + p.nx * (BS + 0.0001), p.y + p.ny * (BS + 0.0001), (acak(i + 30) - 0.5) * 0.03]}
        rotation={[0, 0, Math.atan2(p.ny, p.nx)]}>
        <boxGeometry args={[0.0004, 0.006 + acak(i + 50) * 0.008, 0.008 + acak(i + 60) * 0.02]} />
        <M c={BADAN[[2, 4, 1, 3][i % 4]]} r={0.55} m={0.3} />
      </mesh>
    ))}

    {/* cat terkelupas: aluminium mengintip */}
    {CAT_KELUPAS.map((p, i) => (
      <mesh key={'ck' + i} position={[p.x + p.nx * (BS + 0.0003), p.y + p.ny * (BS + 0.0003), (acak(i + 11) - 0.5) * 0.045]}
        rotation={[0, 0, Math.atan2(p.ny, p.nx)]}>
        <boxGeometry args={[0.0004, 0.003 + acak(i + 12) * 0.004, 0.002 + acak(i + 13) * 0.005]} />
        <M c={KROM[1 + (i % 2)]} r={0.35} m={0.8} />
      </mesh>
    ))}

    {/* noda/aliran kotoran di bawah batang & titik */}
    {[-0.022, -0.006, 0.014, 0.028].map((x, i) => (
      <mesh key={'kt' + i} position={[x, Y_BATANG - BS - 0.0002, (acak(i + 70) - 0.5) * 0.03]}>
        <boxGeometry args={[0.004 + acak(i + 71) * 0.008, 0.0004, 0.006 + acak(i + 72) * 0.01]} />
        <M c={BADAN[5]} r={0.8} />
      </mesh>
    ))}

    {/* lubang pembuangan air (weep hole) + penutup cahaya di bawah batang */}
    {[-0.022, 0.022].map((x, i) => (
      <group key={'wh' + i} position={[x, Y_BATANG - BS - 0.0003, 0]}>
        <mesh><cylinderGeometry args={[0.0042, 0.0042, 0.0012, 16]} /><M c={KROM[2]} r={0.35} m={0.7} /></mesh>
        <mesh position={[0, -0.0004, 0]}><cylinderGeometry args={[0.0028, 0.0028, 0.0012, 14]} /><M c={GELAP[0]} r={0.9} /></mesh>
      </group>
    ))}
    {/* weep hole di bawah titik */}
    <group position={[TITIK[0], TITIK[1] - RT - BS - 0.0003, 0]}>
      <mesh><cylinderGeometry args={[0.0036, 0.0036, 0.0012, 16]} /><M c={KROM[2]} r={0.35} m={0.7} /></mesh>
      <mesh position={[0, -0.0004, 0]}><cylinderGeometry args={[0.0024, 0.0024, 0.0012, 14]} /><M c={GELAP[0]} r={0.9} /></mesh>
    </group>
    {/* weep hole di bawah ujung kait */}
    {(() => {
      const q = pol(RM, A0);
      return (
        <group position={[q[0] + 0.012, q[1] - TB - BS + 0.002, 0]} rotation={[0, 0, -0.5]}>
          <mesh><cylinderGeometry args={[0.0034, 0.0034, 0.0012, 16]} /><M c={KROM[2]} r={0.35} m={0.7} /></mesh>
          <mesh position={[0, -0.0004, 0]}><cylinderGeometry args={[0.0022, 0.0022, 0.0012, 14]} /><M c={GELAP[0]} r={0.9} /></mesh>
        </group>
      );
    })()}

    {/* grommet kabel listrik di bawah batang (kabel sudah dilepas, ditutup sumbat karet) */}
    <group position={[0, Y_BATANG - BS - 0.001, 0]}>
      <mesh><cylinderGeometry args={[0.0075, 0.0075, 0.003, 24]} /><M c={GELAP[1]} r={0.9} /></mesh>
      <mesh position={[0, -0.0022, 0]}><cylinderGeometry args={[0.0058, 0.0066, 0.0025, 20]} /><M c={GELAP[2]} r={0.95} /></mesh>
      <mesh position={[0, -0.0005, 0]}><torusGeometry args={[0.0075, 0.0011, 8, 24]} /><M c={KROM[1]} r={0.3} m={0.8} /></mesh>
    </group>

    {/* sambungan & keling di sisi titik */}
    {TEPI_TITIK.filter((_, i) => i % 12 === 0).map((p, i) => (
      <mesh key={'pt' + i} position={[p.x + p.nx * (BS + 0.0002), p.y + p.ny * (BS + 0.0002), 0]}>
        <sphereGeometry args={[0.0023, 10, 8]} />
        <M c={KROM[i % 3]} r={0.3} m={0.8} />
      </mesh>
    ))}
    <mesh position={[TITIK[0], TITIK[1], 0]}>
      <torusGeometry args={[RT + BS + 0.0001, 0.0009, 6, 64]} />
      <M c={BADAN[5]} r={0.7} m={0.3} />
    </mesh>

    {/* stiker pabrik fiktif di sisi kanan batang */}
    <group position={[SW + BS + 0.0004, 0.178, 0]} rotation={[0, Math.PI / 2, 0]}>
      <mesh><boxGeometry args={[0.04, 0.026, 0.0006]} /><M c="#f4f0e4" r={0.8} /></mesh>
      <mesh position={[0, 0.0085, 0.0005]}><boxGeometry args={[0.036, 0.0055, 0.0004]} /><M c="#2b4a7a" r={0.7} /></mesh>
      {[0, 1, 2].map((k) => (
        <mesh key={k} position={[-0.003 - (k === 2 ? 0.005 : 0), 0.0015 - k * 0.0045, 0.0005]}>
          <boxGeometry args={[0.028 - k * 0.006, 0.0014, 0.0004]} />
          <M c="#3c3a36" r={0.7} />
        </mesh>
      ))}
      {/* logo lingkaran kecil */}
      <mesh position={[0.014, -0.004, 0.0005]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0035, 0.0035, 0.0004, 16]} /><M c="#b8322a" r={0.7} />
      </mesh>
      {/* sudut stiker terkelupas */}
      <mesh position={[0.0185, -0.0115, 0.0012]} rotation={[0.5, 0.3, 0.785]}>
        <boxGeometry args={[0.004, 0.004, 0.0003]} /><M c="#e6e1d2" r={0.8} />
      </mesh>
    </group>

    {/* baut mata (eyebolt) gantungan di atas kait */}
    {[rad(112), rad(58)].map((a, i) => {
      const [x, y] = pol(RL + BS, a);
      const rot = a - Math.PI / 2;
      return (
        <group key={'eb' + i} position={[x, y, 0]} rotation={[0, 0, rot]}>
          {/* ring dasar + mur */}
          <mesh position={[0, 0.001, 0]}><cylinderGeometry args={[0.0085, 0.0085, 0.002, 6]} /><M c={KROM[1]} r={0.3} m={0.85} /></mesh>
          <mesh position={[0, 0.004, 0]}><cylinderGeometry args={[0.0062, 0.0062, 0.005, 6]} /><M c={KROM[0]} r={0.28} m={0.9} /></mesh>
          {/* batang ulir */}
          <mesh position={[0, 0.0095, 0]}><cylinderGeometry args={[0.0032, 0.0032, 0.007, 12]} /><M c={KROM[2]} r={0.35} m={0.85} /></mesh>
          {/* mata */}
          <mesh position={[0, 0.0195, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.0075, 0.0025, 10, 28]} />
            <M c={KROM[0]} r={0.25} m={0.9} />
          </mesh>
        </group>
      );
    })}
  </group>
);

/* ---------- kilau bintang kecil ---------- */
const Kilau = ({ s, c }) => (
  <group scale={s}>
    <mesh scale={[1, 0.18, 0.18]}><octahedronGeometry args={[0.026, 0]} /><M c={c} e={c} ei={1.1} r={0.3} /></mesh>
    <mesh scale={[0.18, 1, 0.18]}><octahedronGeometry args={[0.026, 0]} /><M c={c} e={c} ei={1.1} r={0.3} /></mesh>
    <mesh><sphereGeometry args={[0.005, 12, 10]} /><M c="#ffffff" e="#FFE7B8" ei={1.4} /></mesh>
  </group>
);

const KILAU = [
  { r: 0.24, y: 0.42, f: 0.0, s: 1.0 },
  { r: 0.22, y: 0.2, f: 2.1, s: 0.7 },
  { r: 0.26, y: 0.31, f: 4.0, s: 0.85 },
  { r: 0.2, y: 0.5, f: 5.3, s: 0.6 },
  { r: 0.23, y: 0.1, f: 1.2, s: 0.55 },
];

/* ---------- komponen utama ---------- */
export default function TandaTanya(props) {
  const frame = props.frame || 0;
  const warna = props.warna || AMBER[0];
  const malam = !!props.malam;

  const naik = 0.026 + Math.sin(frame / 16) * 0.014;     // mengambang naik-turun (titik terbawah tetap di atas 0)
  const miring = Math.sin(frame / 21) * 0.09;            // goyang kiri-kanan pelan
  const tengok = Math.sin(frame / 37) * 0.22;            // menoleh pelan
  const angguk = Math.sin(frame / 27 + 1) * 0.04;
  const napas = 0.5 + 0.5 * Math.sin(frame / 16);        // cincin cahaya mengikuti ayunan

  return (
    <group>
      {/* cincin cahaya samar di bawah (pantulan pendar LED) */}
      <group position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh userData={{ tetapMaterial: true }}>
          <ringGeometry args={[0.05, 0.11 + napas * 0.015, 48]} />
          <Pendar c="#FFB547" op={0.1 + (1 - napas) * 0.08} />
        </mesh>
        <mesh userData={{ tetapMaterial: true }}>
          <circleGeometry args={[0.05, 40]} />
          <Pendar c="#FFC872" op={0.16 + (1 - napas) * 0.08} />
        </mesh>
      </group>

      <group position={[0, naik, 0]} rotation={[0, Math.PI / 2 + tengok, 0]}>
        {/* ===== huruf (berputar di sekitar titik tengah) ===== */}
        <group position={[0, PIVOT, 0]} rotation={[angguk, 0, miring]}>
          <group position={[0, -PIVOT, 0]}>
            <Badan />
            <Muka frame={frame} warna={warna} />
            <group scale={[1, 1, -1]}>
              <Muka frame={frame + 11} warna={warna} />
            </group>
            {malam ? <pointLight position={[0, 0.3, 0.15]} intensity={0.7} distance={1.8} color="#FFC268" /> : null}
          </group>
        </group>

        {/* ===== kilau kecil mengorbit & berkelip ===== */}
        {KILAU.map((k, i) => {
          const a = frame / 50 + k.f;
          const kedip = Math.max(0, Math.sin(frame / 10 + k.f * 1.7));
          return (
            <group key={'kl' + i} position={[Math.cos(a) * k.r, k.y + Math.sin(frame / 19 + k.f) * 0.015, Math.sin(a) * k.r * 0.6]}
              rotation={[0, 0, frame / 25 + k.f]}>
              <Kilau s={k.s * (0.5 + kedip * 1.0)} c={i % 2 ? '#FFE3A6' : '#FFC86A'} />
            </group>
          );
        })}
      </group>
    </group>
  );
}
