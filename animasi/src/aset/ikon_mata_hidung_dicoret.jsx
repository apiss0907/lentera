import React from 'react';
import * as THREE from 'three';

/*
 * Ikon garis MATA dan HIDUNG dicoret TANDA SILANG PUTIH besar.
 * Makna: bakteri tidak terdeteksi indra (tidak terlihat, tidak tercium).
 *
 * Acuan benda nyata: "pedestal sign stand" / tiang papan informasi lobi dengan kotak lampu (lightbox)
 * dua sisi. Ukuran nyata: kotak lampu 115 x 74 x 10 cm, bingkai aluminium snap-frame dengan sudut mitre,
 * tiang krom teleskopik dengan kenop pengunci, alas besi cor bundar Ø 48 cm dengan cincin karet.
 *  - muka kotak lampu: panel akrilik biru tua tercetak kisi, ikon dibuat dari LED neon flex (selang silikon)
 *    yang dijepit klip: mata (kelopak, iris, pupil, bulu mata, alis) & hidung (batang, cuping, lubang, garis bau)
 *  - tanda silang: dua bilah akrilik putih tebal berbevel dengan pinggir merah, dipasang di atas baut standoff
 *  - pelat label bawah, stiker nomor, kode QR fiktif, sekrup sudut, noda & goresan
 *  - kabel daya turun di tiang (klip kabel) ke adaptor di lantai
 *  - bakteri kecil (kapsul hijau tembus pandang, berflagela) melayang di sekitar papan: "ada tapi tak terdeteksi"
 * Arah: muka papan menghadap +X (papan dua sisi). Tinggi total ±1,6 m.
 * Gerak: tanda silang berdenyut, neon berkedip halus, pupil melirik kiri-kanan, garis bau bergelombang,
 * bakteri melayang & berputar dengan flagela mengibas, lampu status berkedip.
 */
export const meta = {
  nama: 'ikon_mata_hidung_dicoret',
  jenis: 'properti',
  keterangan: 'tiang papan lightbox dua sisi: ikon garis mata & hidung (LED neon) dicoret tanda silang putih besar, bakteri kecil melayang di sekitarnya; makna: bakteri tidak terdeteksi indra',
  ukuran: 1.6,
};

/* ---------- util ---------- */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const PI = Math.PI;

const M = ({ c, r = 0.5, m = 0, e, ei = 1, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m * 0.55}emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} />
);

const persegiBulat = (w, h, r) => {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, PI / 2, PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, PI, PI * 1.5, false);
  return s;
};

const kurva = (pts, tutup = false) =>
  new THREE.CatmullRomCurve3(pts.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z)), tutup, 'centripetal');

/* ---------- warna ---------- */
const KROM = ['#E6E8EA', '#C4C8CC', '#9EA3A8', '#D5D9DD'];
const ALU = ['#C9CED4', '#B7BDC4', '#DDE1E5', '#A9AFB6'];
const BODI = ['#2E3238', '#363B42', '#2A2D32', '#3E434A'];
const PANEL = ['#1E3A60', '#21416B', '#1A3356', '#264A77'];
const GRID = ['#34628F', '#2D5683', '#3B6B99'];
const MERAH = ['#E04A3C', '#C93B2F', '#F05A48', '#B53226'];
const PUTIH = ['#FFFFFF', '#F4F6F8', '#E8ECEF', '#DCE1E5'];
const BESI = ['#3A3C40', '#44474B', '#323438', '#4C4F54'];
const BAKTERI = ['#7BD36A', '#5FC25A', '#9BE07A', '#4FAF58', '#86D98C'];

/* ---------- ukuran (meter) ---------- */
const W = 1.15;            // lebar kotak lampu
const H = 0.74;            // tinggi kotak lampu
const D = 0.1;             // tebal kotak lampu
const PC = 1.19;           // tinggi pusat kotak lampu
const ZF = 0.0045;         // permukaan muka panel (relatif terhadap muka bodi)
const ALAS_R = 0.24;

/* ---------- bentuk ---------- */
const BT = 0.006;
const BENTUK_BODI = persegiBulat(W - 0.02, H - 0.02, 0.05);
const OPS_BODI = { depth: D - BT * 2, bevelEnabled: true, bevelThickness: BT, bevelSize: 0.006, bevelSegments: 3, curveSegments: 24 };
const BENTUK_PANEL = persegiBulat(W - 0.075, H - 0.075, 0.03);
const OPS_PANEL = { depth: 0.002, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 1, curveSegments: 24 };
const TEPI = kurva(persegiBulat(W, H, 0.055).getSpacedPoints(200).slice(0, -1).map((p) => [p.x, p.y]), true);
const TEPI_DALAM = kurva(persegiBulat(W - 0.06, H - 0.06, 0.035).getSpacedPoints(200).slice(0, -1).map((p) => [p.x, p.y]), true);

/* tanda silang */
const X_PUSAT = [0, 0.03];
const X_SUDUT = Math.atan2(0.5, 0.84);
const X_L = Math.hypot(0.84, 0.5);
const X_W = 0.052;
const BENTUK_BILAH = persegiBulat(X_L, X_W, X_W * 0.45);
const OPS_BILAH = { depth: 0.01, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 3, curveSegments: 12 };
const BENTUK_PINGGIR = persegiBulat(X_L + 0.022, X_W + 0.022, (X_W + 0.022) * 0.45);
const OPS_PINGGIR = { depth: 0.004, bevelEnabled: false, curveSegments: 12 };

/* alas besi cor (profil putar) */
const PROFIL_ALAS = [
  [0.0, 0.0], [ALAS_R, 0.0], [ALAS_R + 0.006, 0.008], [ALAS_R + 0.002, 0.02], [ALAS_R - 0.02, 0.03],
  [0.17, 0.042], [0.09, 0.055], [0.05, 0.064], [0.042, 0.075], [0.0, 0.075],
].map(([x, y]) => new THREE.Vector2(x, y));

/* ---------- garis ikon ---------- */
/* MATA: kelopak (almond), alis, bulu mata */
const ELIPS = (t) => [0.205 * Math.cos(t), 0.105 * Math.sin(t)];
const MATA = [
  { k: kurva([[-0.215, 0], [-0.13, 0.078], [0, 0.108], [0.13, 0.078], [0.215, 0], [0.13, -0.07], [0, -0.096], [-0.13, -0.07]], true), tutup: true },
  { k: kurva([[-0.19, 0.165], [-0.09, 0.205], [0.02, 0.212], [0.13, 0.192], [0.19, 0.16]]), tutup: false, tipis: true },
  ...[0.95, 1.25, PI / 2, 1.89, 2.19].map((t) => {
    const [x, y] = ELIPS(t);
    const n = new THREE.Vector2(Math.cos(t) * 0.105, Math.sin(t) * 0.205).normalize();
    return { k: kurva([[x + n.x * 0.012, y + n.y * 0.012], [x + n.x * 0.05, y + n.y * 0.05]]), tutup: false, tipis: true };
  }),
];
/* HIDUNG: batang hidung, dasar hidung + cuping, sisi kanan pendek */
const HIDUNG = [
  /* batang hidung kiri & kanan (seperti ikon hidung tampak depan) */
  { k: kurva([[-0.04, 0.2], [-0.036, 0.12], [-0.05, 0.03], [-0.078, -0.045]]), tutup: false },
  { k: kurva([[0.04, 0.2], [0.036, 0.12], [0.05, 0.03], [0.078, -0.045]]), tutup: false, tipis: true },
  /* dasar hidung: cuping kiri - ujung - cuping kanan */
  { k: kurva([[-0.078, -0.045], [-0.112, -0.078], [-0.1, -0.124], [-0.055, -0.12], [-0.025, -0.14], [0.025, -0.14],
    [0.055, -0.12], [0.1, -0.124], [0.112, -0.078], [0.078, -0.045]]), tutup: false },
];
const LUBANG_HIDUNG = [[-0.045, -0.1], [0.045, -0.1]];

/* ---------- LED neon flex ---------- */
const Neon = ({ k, tutup, tipis, lampu, n = 120, warnaInti = '#F6FCFF', glow = '#CDEEFF' }) => {
  const rLuar = tipis ? 0.0075 : 0.0105;
  const rInti = tipis ? 0.0052 : 0.0074;
  const L = k.getLength();
  const nKlip = Math.max(2, Math.floor(L / 0.06));
  const ujung = tutup ? [] : [k.getPointAt(0), k.getPointAt(1)];
  return (
    <group>
      <mesh position={[0, 0, -0.003]}>
        <tubeGeometry args={[k, n, rLuar, 12, tutup]} />
        <M c="#D8DEE4" r={0.55} />
      </mesh>
      <mesh position={[0, 0, 0.0015]}>
        <tubeGeometry args={[k, n, rInti, 12, tutup]} />
        <M c={warnaInti} r={0.2} e={glow} ei={lampu} />
      </mesh>
      {ujung.map((p, i) => (
        <mesh key={'u' + i} position={[p.x, p.y, -0.002]}>
          <sphereGeometry args={[rLuar * 1.08, 14, 10]} />
          <M c="#B9C0C7" r={0.6} />
        </mesh>
      ))}
      {Array.from({ length: nKlip }, (_, j) => {
        const t = (j + 0.5) / nKlip;
        const p = k.getPointAt(t);
        const tg = k.getTangentAt(t);
        const a = Math.atan2(tg.y, tg.x);
        return (
          <group key={'kl' + j} position={[p.x, p.y, -0.006]} rotation={[0, 0, a]}>
            <mesh>
              <boxGeometry args={[0.007, rLuar * 3.2, 0.006]} />
              <M c={j % 2 ? '#9AA3AC' : '#AEB6BE'} r={0.4} m={0.3} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[0, s * rLuar * 1.35, 0.0035]} rotation={[PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.0018, 0.0018, 0.0012, 8]} />
                <M c={KROM[1]} r={0.3} m={0.8} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};

/* neon melingkar (iris) */
const NeonCincin = ({ r, lampu }) => (
  <group>
    <mesh position={[0, 0, -0.003]}>
      <torusGeometry args={[r, 0.0105, 12, 64]} />
      <M c="#D8DEE4" r={0.55} />
    </mesh>
    <mesh position={[0, 0, 0.0015]}>
      <torusGeometry args={[r, 0.0074, 12, 64]} />
      <M c="#F6FCFF" r={0.2} e="#CDEEFF" ei={lampu} />
    </mesh>
    {[0.3, 1.9, 3.5, 5.1].map((a, k) => (
      <mesh key={k} position={[Math.cos(a) * r, Math.sin(a) * r, -0.006]} rotation={[0, 0, a]}>
        <boxGeometry args={[0.034, 0.007, 0.006]} />
        <M c={k % 2 ? '#9AA3AC' : '#AEB6BE'} r={0.4} m={0.3} />
      </mesh>
    ))}
  </group>
);

/* ---------- ikon mata ---------- */
const IkonMata = ({ frame, lampu }) => {
  const lirik = Math.sin(frame / 14) * 0.045;
  return (
    <group>
      {MATA.map((g, k) => <Neon key={k} k={g.k} tutup={g.tutup} tipis={g.tipis} lampu={lampu * (g.tipis ? 0.85 : 1)} />)}
      <group position={[lirik, 0, 0]}>
        <NeonCincin r={0.064} lampu={lampu} />
        {/* pupil: cakram menyala + pantulan */}
        <mesh position={[0, 0, -0.001]} rotation={[PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.006, 32]} />
          <M c="#EAF7FF" r={0.25} e="#BFE6FF" ei={lampu * 0.8} />
        </mesh>
        <mesh position={[0.012, 0.012, 0.004]}>
          <sphereGeometry args={[0.008, 12, 10]} />
          <M c="#1B3354" r={0.4} />
        </mesh>
      </group>
    </group>
  );
};

/* ---------- ikon hidung ---------- */
const IkonHidung = ({ frame, lampu }) => (
  <group>
    {HIDUNG.map((g, k) => <Neon key={k} k={g.k} tutup={g.tutup} tipis={g.tipis} lampu={lampu * (g.tipis ? 0.85 : 1)} />)}
    {LUBANG_HIDUNG.map(([x, y], k) => (
      <mesh key={'lh' + k} position={[x, y, 0]} scale={[1.5, 0.8, 1]}>
        <sphereGeometry args={[0.009, 14, 10]} />
        <M c="#F6FCFF" r={0.25} e="#CDEEFF" ei={lampu * 0.9} />
      </mesh>
    ))}
    {/* garis bau bergelombang di samping hidung */}
    {[0, 1, 2].map((j) => {
      const fase = frame / 8 + j * 1.4;
      const pts = Array.from({ length: 9 }, (_, t) => {
        const y = 0.0 + t * 0.02;
        return [0.14 + j * 0.028 + Math.sin(t * 0.9 + fase) * 0.007, y];
      });
      return <Neon key={'gb' + j} k={kurva(pts)} tutup={false} tipis lampu={lampu * (0.55 + 0.3 * Math.abs(Math.sin(fase / 2)))} n={40} />;
    })}
  </group>
);

/* ---------- tanda silang putih ---------- */
const TandaSilang = ({ frame }) => {
  const denyut = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(frame / 7));
  return (
    <group position={[X_PUSAT[0], X_PUSAT[1], ZF]}>
      {[X_SUDUT, -X_SUDUT].map((a, i) => (
        <group key={'b' + i} rotation={[0, 0, a]}>
          {/* pinggir merah (pelat belakang) */}
          <mesh position={[0, 0, 0.026 + i * 0.0015]}>
            <extrudeGeometry args={[BENTUK_PINGGIR, OPS_PINGGIR]} />
            <M c={MERAH[i]} r={0.45} />
          </mesh>
          {/* bilah akrilik putih */}
          <mesh position={[0, 0, 0.034 + i * 0.002]}>
            <extrudeGeometry args={[BENTUK_BILAH, OPS_BILAH]} />
            <M c={PUTIH[0]} r={0.22} e="#FFFFFF" ei={denyut} />
          </mesh>
          {/* kilap memanjang */}
          <mesh position={[-0.05, X_W * 0.22, 0.0485 + i * 0.002]}>
            <boxGeometry args={[X_L * 0.6, 0.006, 0.001]} />
            <M c="#FFFFFF" r={0.1} e="#FFFFFF" ei={0.6} op={0.8} />
          </mesh>
          {/* standoff di kedua ujung bilah */}
          {[-1, 1].map((s) => (
            <group key={'so' + s} position={[s * (X_L / 2 - 0.06), 0, 0]}>
              <mesh position={[0, 0, 0.013]} rotation={[PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.011, 0.011, 0.026, 20]} />
                <M c={KROM[1]} r={0.2} m={0.9} />
              </mesh>
              <mesh position={[0, 0, 0.0505 + i * 0.002]} rotation={[PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.012, 0.013, 0.004, 24]} />
                <M c={KROM[0]} r={0.15} m={0.95} />
              </mesh>
              <mesh position={[0, 0, 0.053 + i * 0.002]} rotation={[0, 0, PI / 4 + s]}>
                <boxGeometry args={[0.014, 0.002, 0.001]} />
                <M c={KROM[2]} r={0.3} m={0.8} />
              </mesh>
            </group>
          ))}
          {/* goresan halus di akrilik */}
          {[0, 1, 2].map((k) => (
            <mesh key={'gr' + k} position={[(acak(k + i * 9 + 3) - 0.5) * X_L * 0.7, (acak(k + i * 9 + 5) - 0.5) * X_W * 0.6, 0.0485 + i * 0.002]}
              rotation={[0, 0, (acak(k + 7) - 0.5) * 0.8]}>
              <boxGeometry args={[0.02 + acak(k + 1) * 0.02, 0.001, 0.0006]} />
              <M c={PUTIH[3]} r={0.6} />
            </mesh>
          ))}
        </group>
      ))}
      {/* tutup pusat persilangan */}
      <mesh position={[0, 0, 0.013]} rotation={[PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.026, 20]} />
        <M c={KROM[1]} r={0.2} m={0.9} />
      </mesh>
      <mesh position={[0, 0, 0.0515]} rotation={[PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.042, 0.046, 0.006, 40]} />
        <M c={PUTIH[1]} r={0.25} e="#FFFFFF" ei={denyut * 0.8} />
      </mesh>
      <mesh position={[0, 0, 0.0555]}>
        <torusGeometry args={[0.044, 0.003, 8, 40]} />
        <M c={MERAH[1]} r={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.0565]} rotation={[PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.013, 0.014, 0.004, 24]} />
        <M c={KROM[0]} r={0.15} m={0.95} />
      </mesh>
    </group>
  );
};

/* ---------- satu muka panel ---------- */
const MukaPanel = ({ sisi, frame, lampu }) => {
  const bibit = sisi * 101;
  return (
    <group position={[0, 0, D / 2]}>
      {/* panel akrilik cetak */}
      <mesh position={[0, 0, 0.001]}>
        <extrudeGeometry args={[BENTUK_PANEL, OPS_PANEL]} />
        <M c={PANEL[sisi]} r={0.3} m={0.05} />
      </mesh>
      {/* kisi cetak */}
      {Array.from({ length: 21 }, (_, k) => (
        <mesh key={'gv' + k} position={[-0.5 + k * 0.05, 0, ZF + 0.0003]}>
          <boxGeometry args={[k % 5 === 0 ? 0.0025 : 0.0012, H - 0.1, 0.0006]} />
          <M c={GRID[k % 3]} r={0.6} />
        </mesh>
      ))}
      {Array.from({ length: 13 }, (_, k) => (
        <mesh key={'gh' + k} position={[0, -0.3 + k * 0.05, ZF + 0.0003]}>
          <boxGeometry args={[W - 0.1, k % 5 === 0 ? 0.0025 : 0.0012, 0.0006]} />
          <M c={GRID[(k + 1) % 3]} r={0.6} />
        </mesh>
      ))}
      {/* lingkaran latar ikon */}
      {[[-0.265, 0.05, 0.265], [0.25, 0.05, 0.255]].map(([x, y, r], k) => (
        <group key={'lg' + k} position={[x, y, ZF + k * 0.0004]}>
          <mesh position={[0, 0, 0.0006]} rotation={[PI / 2, 0, 0]}>
            <cylinderGeometry args={[r, r, 0.0008, 56]} />
            <M c={k ? '#1C385C' : '#183252'} r={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.001]}>
            <torusGeometry args={[r, 0.0024, 8, 72]} />
            <M c="#4D7FB0" r={0.5} />
          </mesh>
          {/* tanda ukur di lingkaran */}
          {Array.from({ length: 12 }, (_, j) => {
            const a = (j / 12) * PI * 2;
            return (
              <mesh key={j} position={[Math.cos(a) * (r - 0.012), Math.sin(a) * (r - 0.012), 0.0012]} rotation={[0, 0, a]}>
                <boxGeometry args={[0.016, 0.002, 0.0006]} />
                <M c="#5A8CBD" r={0.5} />
              </mesh>
            );
          })}
        </group>
      ))}

      {/* ikon mata & hidung */}
      <group position={[-0.265, 0.03, ZF + 0.012]} scale={[1.15, 1.15, 1]}>
        <IkonMata frame={frame} lampu={lampu} />
      </group>
      <group position={[0.235, 0.05, ZF + 0.012]} scale={[1.2, 1.2, 1]}>
        <IkonHidung frame={frame} lampu={lampu} />
      </group>

      {/* tanda silang putih */}
      <TandaSilang frame={frame} />

      {/* pelat label bawah ("TIDAK TERDETEKSI" — huruf blok fiktif) */}
      <group position={[0, -0.3, ZF + 0.002]}>
        <mesh>
          <boxGeometry args={[0.42, 0.05, 0.004]} />
          <M c="#EDEFF1" r={0.6} />
        </mesh>
        <mesh position={[0, 0.019, 0.0025]}>
          <boxGeometry args={[0.4, 0.006, 0.001]} />
          <M c={MERAH[0]} r={0.6} />
        </mesh>
        {Array.from({ length: 11 }, (_, k) => (
          <mesh key={'h' + k} position={[-0.17 + k * 0.032 + (k > 4 ? 0.012 : 0), -0.004, 0.0025]}>
            <boxGeometry args={[0.022, 0.018 - (k % 3) * 0.002, 0.001]} />
            <M c={k % 3 === 0 ? '#2C3540' : '#3B4652'} r={0.7} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.198, 0, 0.0028]} rotation={[PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.004, 0.004, 0.0015, 12]} />
            <M c={KROM[1]} r={0.3} m={0.85} />
          </mesh>
        ))}
      </group>

      {/* stiker nomor kuning kiri atas */}
      <group position={[-W / 2 + 0.09, H / 2 - 0.06, ZF + 0.002]}>
        <mesh>
          <boxGeometry args={[0.06, 0.03, 0.003]} />
          <M c="#F2C94C" r={0.5} />
        </mesh>
        {[0, 1, 2].map((k) => (
          <mesh key={k} position={[-0.016 + k * 0.016, 0, 0.002]}>
            <boxGeometry args={[0.007, 0.017, 0.001]} />
            <M c="#222" r={0.7} />
          </mesh>
        ))}
      </group>

      {/* kode QR fiktif kanan bawah */}
      <group position={[W / 2 - 0.08, -H / 2 + 0.075, ZF + 0.002]}>
        <mesh>
          <boxGeometry args={[0.07, 0.07, 0.002]} />
          <M c="#F4F4F0" r={0.7} />
        </mesh>
        {Array.from({ length: 49 }, (_, k) => {
          const cx = k % 7, cy = Math.floor(k / 7);
          const sudut = (cx < 2 && cy < 2) || (cx > 4 && cy < 2) || (cx < 2 && cy > 4);
          if (!sudut && acak(k + 77) < 0.5) return null;
          return (
            <mesh key={k} position={[-0.024 + cx * 0.008, 0.024 - cy * 0.008, 0.0015]}>
              <boxGeometry args={[0.0075, 0.0075, 0.001]} />
              <M c="#1C1F24" r={0.8} />
            </mesh>
          );
        })}
      </group>

      {/* sekrup sudut panel */}
      {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy], k) => (
        <group key={'sk' + k} position={[sx * (W / 2 - 0.05), sy * (H / 2 - 0.05), ZF]}>
          <mesh position={[0, 0, 0.002]} rotation={[PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.004, 20]} />
            <M c={KROM[k % 3]} r={0.25} m={0.9} />
          </mesh>
          <mesh position={[0, 0, 0.0042]} rotation={[0, 0, PI / 4 + k]}>
            <boxGeometry args={[0.011, 0.0018, 0.0008]} />
            <M c="#555" r={0.6} />
          </mesh>
        </group>
      ))}

      {/* noda, sidik jari, debu di akrilik */}
      {Array.from({ length: 14 }, (_, k) => {
        const x = (acak(k + bibit) - 0.5) * (W - 0.14);
        const y = (acak(k + bibit + 7) - 0.5) * (H - 0.14);
        return (
          <mesh key={'nd' + k} position={[x, y, ZF + 0.0009]} rotation={[PI / 2, acak(k + 3) * 3, 0]} scale={[0.6 + acak(k + 11) * 1.2, 1, 1]}>
            <cylinderGeometry args={[0.006 + acak(k + 19) * 0.011, 0.006 + acak(k + 19) * 0.011, 0.0004, 12]} />
            <M c={k % 2 ? '#2B4C74' : '#17304F'} r={0.9} op={0.7} />
          </mesh>
        );
      })}

      {/* strip cahaya bocor di tepi dalam bingkai */}
      <mesh position={[0, 0, 0.002]}>
        <tubeGeometry args={[TEPI_DALAM, 240, 0.0035, 6, true]} />
        <M c="#D9F1FF" r={0.3} e="#BEE6FF" ei={lampu * 0.7} />
      </mesh>
    </group>
  );
};

/* ---------- kotak lampu ---------- */
const KotakLampu = ({ frame }) => {
  const lampu = 1.2 + 0.12 * Math.sin(frame * 0.55) - (acak(Math.floor(frame / 3) + 11) > 0.94 ? 0.4 : 0);
  const kedip = Math.sin(frame / 6) > 0.2;
  return (
    <group>
      {/* bodi aluminium */}
      <mesh position={[0, 0, -D / 2 + BT]}>
        <extrudeGeometry args={[BENTUK_BODI, OPS_BODI]} />
        <M c={BODI[0]} r={0.45} m={0.5} />
      </mesh>
      {/* bingkai snap-frame depan & belakang */}
      {[1, -1].map((s) => (
        <mesh key={'bf' + s} position={[0, 0, s * (D / 2 - 0.006)]}>
          <tubeGeometry args={[TEPI, 280, 0.02, 12, true]} />
          <M c={ALU[s > 0 ? 0 : 1]} r={0.3} m={0.8} />
        </mesh>
      ))}
      {/* sudut mitre (sambungan bingkai) */}
      {[1, -1].flatMap((s) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy], k) => (
        <mesh key={'mt' + s + k} position={[sx * (W / 2 - 0.016), sy * (H / 2 - 0.016), s * (D / 2 - 0.006)]}
          rotation={[0, 0, (sx * sy > 0 ? -1 : 1) * PI / 4]}>
          <boxGeometry args={[0.07, 0.0025, 0.042]} />
          <M c={ALU[3]} r={0.5} m={0.6} />
        </mesh>
      )))}
      {/* sabuk samping (pita gelap di tengah tebal bodi) */}
      <mesh>
        <tubeGeometry args={[kurva(persegiBulat(W - 0.006, H - 0.006, 0.05).getSpacedPoints(200).slice(0, -1).map((p) => [p.x, p.y]), true), 280, 0.012, 4, true]} />
        <M c={BODI[2]} r={0.6} m={0.4} />
      </mesh>
      {/* sekrup samping */}
      {[-0.4, -0.13, 0.13, 0.4].flatMap((x, k) => [1, -1].map((sy) => (
        <mesh key={'ss' + k + sy} position={[x, sy * (H / 2 - 0.001), 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.004, 12]} />
          <M c={KROM[2]} r={0.35} m={0.85} />
        </mesh>
      )))}
      {[-0.2, 0.2].flatMap((y, k) => [1, -1].map((sx) => (
        <mesh key={'sx' + k + sx} position={[sx * (W / 2 - 0.001), y, 0]} rotation={[0, 0, PI / 2]}>
          <cylinderGeometry args={[0.006, 0.006, 0.004, 12]} />
          <M c={KROM[2]} r={0.35} m={0.85} />
        </mesh>
      )))}
      {/* celah ventilasi di atas */}
      {Array.from({ length: 10 }, (_, k) => (
        <mesh key={'vt' + k} position={[-0.27 + k * 0.06, H / 2 + 0.0005, 0]}>
          <boxGeometry args={[0.04, 0.003, 0.02]} />
          <M c="#15171A" r={0.8} />
        </mesh>
      ))}
      {/* mata kait di atas (opsi gantung) */}
      {[-0.42, 0.42].map((x, k) => (
        <group key={'mk' + k} position={[x, H / 2, 0]}>
          <mesh position={[0, 0.006, 0]}>
            <cylinderGeometry args={[0.01, 0.012, 0.012, 6]} />
            <M c={KROM[2]} r={0.4} m={0.8} />
          </mesh>
          <mesh position={[0, 0.024, 0]}>
            <torusGeometry args={[0.012, 0.003, 8, 20]} />
            <M c={KROM[1]} r={0.3} m={0.85} />
          </mesh>
        </group>
      ))}
      {/* stiker pabrik fiktif di sisi kanan + lampu status */}
      <group position={[W / 2 + 0.001, -0.12, 0]} rotation={[0, PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[0.05, 0.1, 0.001]} />
          <M c="#F1EDE2" r={0.8} />
        </mesh>
        <mesh position={[0, 0.036, 0.0008]}>
          <boxGeometry args={[0.044, 0.014, 0.001]} />
          <M c={MERAH[3]} r={0.7} />
        </mesh>
        {[0, 1, 2, 3].map((k) => (
          <mesh key={k} position={[0, 0.012 - k * 0.014, 0.0008]}>
            <boxGeometry args={[0.036 - (k % 2) * 0.01, 0.004, 0.001]} />
            <M c="#6A7078" r={0.7} />
          </mesh>
        ))}
      </group>
      <group position={[W / 2 + 0.002, 0.15, 0]} rotation={[0, 0, -PI / 2]}>
        <mesh>
          <cylinderGeometry args={[0.012, 0.012, 0.004, 20]} />
          <M c={KROM[1]} r={0.3} m={0.8} />
        </mesh>
        <mesh position={[0, 0.004, 0]}>
          <sphereGeometry args={[0.007, 12, 10]} />
          <M c={kedip ? '#8CF08C' : '#2E5A2E'} r={0.3} e="#5CFF6A" ei={kedip ? 1.5 : 0.1} />
        </mesh>
      </group>

      {/* muka depan & belakang */}
      <MukaPanel sisi={0} frame={frame} lampu={lampu} />
      <group rotation={[0, PI, 0]}>
        <MukaPanel sisi={1} frame={frame + 9} lampu={lampu} />
      </group>
    </group>
  );
};

/* ---------- tiang & alas ---------- */
const Tiang = ({ frame }) => {
  const bawahPanel = PC - H / 2;
  const kedip = Math.sin(frame / 6) > 0.2;
  return (
    <group>
      {/* alas besi cor */}
      <mesh>
        <latheGeometry args={[PROFIL_ALAS, 56]} />
        <M c={BESI[0]} r={0.55} m={0.55} />
      </mesh>
      {/* cincin karet di bawah alas */}
      <mesh position={[0, 0.004, 0]} rotation={[PI / 2, 0, 0]}>
        <torusGeometry args={[ALAS_R - 0.004, 0.005, 8, 64]} />
        <M c="#141414" r={0.95} />
      </mesh>
      {/* alur bubut konsentris di alas */}
      {[0.08, 0.12, 0.16, 0.2].map((r, k) => (
        <mesh key={'ab' + k} position={[0, 0.06 - (r - 0.08) * 0.24, 0]} rotation={[PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.0018, 6, 64]} />
          <M c={BESI[(k + 1) % 4]} r={0.45} m={0.6} />
        </mesh>
      ))}
      {/* goresan & lecet di alas */}
      {Array.from({ length: 9 }, (_, k) => {
        const a = acak(k + 200) * PI * 2;
        const r = 0.1 + acak(k + 210) * 0.12;
        return (
          <mesh key={'lc' + k} position={[Math.cos(a) * r, 0.068 - (r - 0.06) * 0.24, Math.sin(a) * r]} rotation={[-0.25, a, 0]}>
            <boxGeometry args={[0.002, 0.0015, 0.01 + acak(k + 220) * 0.02]} />
            <M c={k % 3 ? '#6C7076' : '#7A5A40'} r={0.6} m={0.5} />
          </mesh>
        );
      })}
      {/* stiker peringatan di alas */}
      <mesh position={[0.15, 0.047, 0.07]} rotation={[-PI / 2 + 0.24, 0, -0.45]}>
        <boxGeometry args={[0.05, 0.03, 0.001]} />
        <M c="#F2C94C" r={0.6} />
      </mesh>
      {/* baut alas */}
      {[0, 1, 2].map((k) => {
        const a = (k / 3) * PI * 2 + 0.3;
        return (
          <mesh key={'ba' + k} position={[Math.cos(a) * 0.065, 0.06, Math.sin(a) * 0.065]}>
            <cylinderGeometry args={[0.008, 0.008, 0.008, 6]} />
            <M c={KROM[2]} r={0.35} m={0.85} />
          </mesh>
        );
      })}

      {/* tiang bawah (lebih tebal) */}
      <mesh position={[0, 0.075 + 0.24, 0]}>
        <cylinderGeometry args={[0.02, 0.022, 0.48, 32]} />
        <M c={KROM[1]} r={0.15} m={0.95} />
      </mesh>
      {/* kerah pengunci teleskopik + kenop T */}
      <group position={[0, 0.57, 0]}>
        <mesh>
          <cylinderGeometry args={[0.028, 0.028, 0.045, 32]} />
          <M c={BESI[1]} r={0.5} m={0.5} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, s * 0.0235, 0]}>
            <torusGeometry args={[0.027, 0.0025, 8, 32]} />
            <M c={KROM[0]} r={0.2} m={0.9} />
          </mesh>
        ))}
        <mesh position={[0.04, 0, 0]} rotation={[0, 0, PI / 2]}>
          <cylinderGeometry args={[0.006, 0.006, 0.03, 12]} />
          <M c={KROM[2]} r={0.3} m={0.85} />
        </mesh>
        <mesh position={[0.058, 0, 0]}>
          <boxGeometry args={[0.014, 0.05, 0.016]} />
          <M c="#1C1D1F" r={0.7} />
        </mesh>
      </group>
      {/* tiang atas (lebih ramping) */}
      <mesh position={[0, (0.59 + bawahPanel) / 2, 0]}>
        <cylinderGeometry args={[0.016, 0.016, bawahPanel - 0.59 + 0.02, 32]} />
        <M c={KROM[3]} r={0.12} m={0.95} />
      </mesh>
      {/* pantulan memanjang di tiang */}
      <mesh position={[0.012, (0.59 + bawahPanel) / 2, 0.01]}>
        <boxGeometry args={[0.002, bawahPanel - 0.62, 0.002]} />
        <M c="#FFFFFF" r={0.1} m={0.6} />
      </mesh>
      {/* dudukan atas (penjepit kotak lampu) */}
      <group position={[0, bawahPanel - 0.052, 0]}>
        <mesh>
          <cylinderGeometry args={[0.026, 0.03, 0.04, 32]} />
          <M c={BESI[3]} r={0.45} m={0.6} />
        </mesh>
        <mesh position={[0, 0.026, 0]}>
          <boxGeometry args={[0.26, 0.012, 0.14]} />
          <M c={BESI[1]} r={0.5} m={0.55} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            {/* pipi penjepit naik ke sisi kotak */}
            <mesh position={[0, 0.06, s * (D / 2 + 0.017)]}>
              <boxGeometry args={[0.22, 0.06, 0.006]} />
              <M c={BESI[1]} r={0.5} m={0.55} />
            </mesh>
            {[-0.07, 0.07].map((x) => (
              <mesh key={x} position={[x, 0.07, s * (D / 2 + 0.021)]} rotation={[PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.007, 0.007, 0.006, 6]} />
                <M c={KROM[2]} r={0.35} m={0.85} />
              </mesh>
            ))}
          </group>
        ))}
        {/* penguat miring */}
        {[-1, 1].map((s) => (
          <mesh key={'pg' + s} position={[s * 0.07, -0.005, 0]} rotation={[0, 0, s * 0.9]}>
            <boxGeometry args={[0.008, 0.07, 0.05]} />
            <M c={BESI[2]} r={0.5} m={0.55} />
          </mesh>
        ))}
      </group>

      {/* kabel daya: keluar dari bawah kotak, turun sepanjang tiang, ke adaptor di lantai */}
      <mesh>
        <tubeGeometry args={[kurva([[0.09, bawahPanel + 0.005, -0.03], [0.06, bawahPanel - 0.04, -0.03], [0.022, bawahPanel - 0.12, -0.02],
          [0.022, 0.85, -0.018], [0.022, 0.62, -0.018], [0.04, 0.57, -0.02], [0.024, 0.5, -0.02], [0.024, 0.2, -0.02],
          [0.05, 0.1, -0.06], [0.2, 0.06, -0.14], [0.3, 0.006, -0.22], [0.42, 0.006, -0.28]]), 160, 0.0045, 8, false]} />
        <M c="#1E1F22" r={0.6} />
      </mesh>
      {[0.95, 0.75, 0.42, 0.26].map((y, k) => (
        <mesh key={'kk' + k} position={[0.0, y, 0]} rotation={[PI / 2, 0, 0]}>
          <torusGeometry args={[y > 0.6 ? 0.019 : 0.023, 0.0025, 6, 24]} />
          <M c="#2E2F33" r={0.7} />
        </mesh>
      ))}
      {/* adaptor di lantai */}
      <group position={[0.47, 0.018, -0.3]} rotation={[0, 0.5, 0]}>
        <mesh>
          <boxGeometry args={[0.1, 0.036, 0.06]} />
          <M c="#26282B" r={0.6} m={0.2} />
        </mesh>
        {Array.from({ length: 5 }, (_, k) => (
          <mesh key={k} position={[-0.03 + k * 0.015, 0.0185, 0]}>
            <boxGeometry args={[0.006, 0.002, 0.05]} />
            <M c="#35383C" r={0.6} />
          </mesh>
        ))}
        <mesh position={[0.03, 0.019, 0.018]}>
          <sphereGeometry args={[0.004, 10, 8]} />
          <M c="#8CF08C" e="#5CFF6A" ei={kedip ? 1.2 : 0.5} />
        </mesh>
        <mesh position={[-0.02, 0.0185, -0.015]}>
          <boxGeometry args={[0.04, 0.001, 0.02]} />
          <M c="#E8E8E2" r={0.8} />
        </mesh>
        <mesh>
          <tubeGeometry args={[kurva([[0.05, 0, 0], [0.12, -0.012, 0.03], [0.2, -0.014, 0.0], [0.27, -0.014, 0.05]]), 24, 0.0035, 8, false]} />
          <M c="#1E1F22" r={0.6} />
        </mesh>
      </group>
    </group>
  );
};

/* ---------- bakteri melayang (ada, tapi tak terdeteksi indra) ---------- */
const DATA_BAKTERI = Array.from({ length: 9 }, (_, i) => ({
  x: (acak(i + 500) - 0.5) * 1.3,
  y: 0.45 + acak(i + 510) * 1.15,
  z: (i % 2 ? 1 : -1) * (0.2 + acak(i + 520) * 0.2),
  s: 1.1 + acak(i + 530) * 0.6,
  ry: acak(i + 540) * PI * 2,
  w: BAKTERI[i % BAKTERI.length],
  bulat: i % 4 === 3,
}));

const Bakteri = ({ d, i, frame }) => {
  const t = frame / 30;
  const px = d.x + Math.sin(t * 0.7 + i) * 0.05;
  const py = d.y + Math.sin(t * 0.9 + i * 2.1) * 0.04;
  const pz = d.z + Math.cos(t * 0.6 + i * 1.3) * 0.03;
  const putar = t * 0.8 + d.ry;
  const fase = frame / 3 + i;
  const ekor = kurva(Array.from({ length: 8 }, (_, k) => [-0.035 - k * 0.012, Math.sin(fase + k * 0.9) * 0.006 * (k / 7 + 0.3), Math.cos(fase + k * 0.9) * 0.003]));
  return (
    <group position={[px, py, pz]} rotation={[putar * 0.4, putar, putar * 0.3]} scale={d.s}>
      {d.bulat ? (
        <>
          <mesh>
            <sphereGeometry args={[0.024, 24, 18]} />
            <M c={d.w} r={0.35} op={0.6} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.012, 16, 12]} />
            <M c="#2F7A3A" r={0.5} />
          </mesh>
        </>
      ) : (
        <>
          {/* dinding sel tembus pandang */}
          <mesh rotation={[0, 0, PI / 2]}>
            <capsuleGeometry args={[0.016, 0.04, 8, 20]} />
            <M c={d.w} r={0.35} op={0.6} />
          </mesh>
          {/* nukleoid */}
          <mesh rotation={[0, 0, PI / 2]}>
            <capsuleGeometry args={[0.007, 0.028, 6, 12]} />
            <M c="#2F7A3A" r={0.5} />
          </mesh>
          {/* ribosom (titik kecil) */}
          {[0, 1, 2, 3].map((k) => (
            <mesh key={'rb' + k} position={[(acak(k + i * 5) - 0.5) * 0.04, (acak(k + i * 5 + 2) - 0.5) * 0.014, (acak(k + i * 5 + 4) - 0.5) * 0.014]}>
              <sphereGeometry args={[0.0025, 6, 5]} />
              <M c="#C6F0A8" r={0.5} />
            </mesh>
          ))}
          {/* flagela */}
          <mesh>
            <tubeGeometry args={[ekor, 24, 0.0017, 5, false]} />
            <M c="#4E9A4A" r={0.6} />
          </mesh>
        </>
      )}
      {/* pili */}
      {Array.from({ length: 6 }, (_, k) => {
        const a = (k / 6) * PI * 2 + i;
        return (
          <mesh key={'pl' + k} position={[(k - 2.5) * 0.007, Math.cos(a) * 0.02, Math.sin(a) * 0.02]} rotation={[a, 0, 0]}>
            <cylinderGeometry args={[0.0008, 0.0008, 0.012, 4]} />
            <M c="#6FBF5E" r={0.6} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ---------- komponen utama ---------- */
export default function IkonMataHidungDicoret(props) {
  const frame = props.frame || 0;
  return (
    <group rotation={[0, PI / 2, 0]}>
      <Tiang frame={frame} />
      <group position={[0, PC, 0]}>
        <KotakLampu frame={frame} />
      </group>
      {DATA_BAKTERI.map((d, i) => <Bakteri key={'bk' + i} d={d} i={i} frame={frame} />)}
      {props.malam ? (
        <pointLight position={[0, PC, 0.5]} intensity={0.6} distance={2.5} color="#CDEEFF" />
      ) : null}
    </group>
  );
}
