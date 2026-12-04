import React from 'react';
import * as THREE from 'three';

/*
 * Ikon garis LIDAH dan ikon gelombang TEKSTUR berdampingan, masing-masing dengan panah merah kecil turun.
 * Makna: hanya kualitas (rasa & tekstur) yang menurun.
 *
 * Acuan benda nyata: rak papan peraga pameran / sign holder baja (powder coat) dengan dua papan
 * akrilik gantung. Ikon dibuat dari "LED neon flex" (selang silikon putih bercahaya) yang dijepit klip
 * ke papan akrilik biru tua, seperti papan petunjuk di pameran / showroom.
 *  - rangka: tiang pipa kotak 40 mm, kaki memanjang dengan bantalan karet, penyangga miring, karung pemberat
 *  - papan 56 x 68 cm, lis aluminium, baut standoff krom di sudut, digantung dua rantai pendek & kait S
 *  - di bawah ikon: meter level 5 segmen (menyala turun dari 5 ke 2) dan pelat label
 *  - papan judul kecil di atas rangka, kotak sambungan listrik, kabel turun ke adaptor di lantai
 * Arah: muka papan menghadap +X. Tinggi total ±1,6 m (sejajar manusia 1,75 m).
 * Gerak: papan berayun pelan di rantai, panah naik-turun (mendorong ke bawah), LED berkedip halus,
 * meter level turun berulang, lampu status berkedip.
 */
export const meta = {
  nama: 'ikon_lidah_tekstur',
  jenis: 'properti',
  keterangan: 'rak papan peraga baja dengan dua papan gantung: ikon garis lidah & ikon gelombang tekstur (LED neon), masing-masing panah merah kecil turun + meter level menurun; makna: hanya kualitas yang menurun',
  ukuran: 1.6,
};

/* ---------- util ---------- */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const PI = Math.PI;

const M = ({ c, r = 0.5, m = 0, e, ei = 1, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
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

/* batang silinder antara dua titik */
const ARAH_Y = new THREE.Vector3(0, 1, 0);
const Batang = ({ a, b, r = 0.012, c = '#3A3F45', rough = 0.55, met = 0.4, seg = 16 }) => {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(ARAH_Y, d.normalize());
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  return (
    <mesh position={[mid.x, mid.y, mid.z]} quaternion={[q.x, q.y, q.z, q.w]}>
      <cylinderGeometry args={[r, r, L, seg]} />
      <M c={c} r={rough} m={met} />
    </mesh>
  );
};

/* ---------- warna ---------- */
const BAJA = ['#3A3F45', '#43494F', '#30353A', '#4D535A', '#383C40'];
const ALU = ['#C9CED4', '#B7BDC4', '#DDE1E5', '#A9AFB6'];
const KROM = ['#E6E8EA', '#C4C8CC', '#9EA3A8'];
const PAPAN = ['#1F3A5F', '#23426B', '#1B3354', '#284A75'];
const MUKA = '#244870';
const GRID = ['#33618F', '#2E5884', '#3A6A98'];
const MERAH = ['#E04A3C', '#C93B2F', '#F05A48', '#B53226'];
const KARUNG = ['#B89B6A', '#A98C5C', '#C7AB7A', '#9C8052'];
const LEVEL = ['#3FBF6A', '#86CC48', '#E8C340', '#F08A3A', '#E24B3C'];

/* ---------- ukuran (meter) ---------- */
const PW = 0.6;            // lebar papan
const PH = 0.72;           // tinggi papan
const ZF = 0.0205;         // permukaan muka papan
const POSTX = 0.74;        // tiang kiri/kanan
const TOPY = 1.48;         // palang atas
const RANTAI = 0.09;       // panjang rantai
const PANEL_X = [-0.36, 0.36];

/* ---------- bentuk papan ---------- */
const BENTUK_PAPAN = persegiBulat(PW - 0.012, PH - 0.012, 0.045);
const BENTUK_MUKA = persegiBulat(PW - 0.07, PH - 0.07, 0.03);
const OPS_PAPAN = { depth: 0.024, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.006, bevelSegments: 3, curveSegments: 24 };
const OPS_MUKA = { depth: 0.002, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 1, curveSegments: 24 };
const TEPI_PAPAN = kurva(persegiBulat(PW, PH, 0.05).getSpacedPoints(160).slice(0, -1).map((p) => [p.x, p.y]), true);

/* papan judul */
const BENTUK_JUDUL = persegiBulat(0.6, 0.12, 0.025);
const OPS_JUDUL = { depth: 0.012, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 16 };
const TEPI_JUDUL = kurva(persegiBulat(0.606, 0.126, 0.028).getSpacedPoints(100).slice(0, -1).map((p) => [p.x, p.y]), true);

/* panah turun */
const BENTUK_PANAH = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.013, 0.055);
  s.lineTo(0.013, 0.055);
  s.lineTo(0.013, 0.0);
  s.lineTo(0.034, 0.0);
  s.lineTo(0, -0.046);
  s.lineTo(-0.034, 0.0);
  s.lineTo(-0.013, 0.0);
  s.closePath();
  return s;
})();
const OPS_PANAH = { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.0025, bevelSegments: 3, curveSegments: 4 };
const BENTUK_PANAH_KECIL = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.006, 0.02); s.lineTo(0.006, 0.02); s.lineTo(0.006, 0); s.lineTo(0.015, 0);
  s.lineTo(0, -0.02); s.lineTo(-0.015, 0); s.lineTo(-0.006, 0); s.closePath();
  return s;
})();

/* segitiga penguat sudut rangka */
const BENTUK_GUSSET = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(0.1, 0); s.lineTo(0, -0.1); s.closePath();
  return s;
})();

/* ---------- garis ikon (koordinat ikon, ±0.16 m) ---------- */
/* ikon LIDAH: mulut terbuka (bibir), garis mulut, lidah menjulur, alur tengah */
const LIDAH = [
  { k: kurva([[-0.15, 0.03], [-0.085, 0.085], [-0.035, 0.078], [0, 0.058], [0.035, 0.078], [0.085, 0.085], [0.15, 0.03],
    [0.08, -0.022], [0, -0.034], [-0.08, -0.022]], true), tutup: true },
  { k: kurva([[-0.118, 0.03], [-0.06, 0.02], [0, 0.016], [0.06, 0.02], [0.118, 0.03]]), tutup: false },
  { k: kurva([[-0.06, -0.022], [-0.066, -0.06], [-0.056, -0.105], [-0.032, -0.137], [0, -0.147], [0.032, -0.137],
    [0.056, -0.105], [0.066, -0.06], [0.06, -0.022]]), tutup: false },
  { k: kurva([[0, -0.045], [0.003, -0.075], [0, -0.105]]), tutup: false },
];
const TITIK_LIDAH = [[-0.032, -0.065], [0.03, -0.078], [-0.022, -0.108], [0.026, -0.115], [0.004, -0.13]];

/* ikon TEKSTUR: tiga gelombang + tanda sudut (seperti swatch permukaan) */
const TEKSTUR = [
  ...[0, 1, 2].map((k) => ({
    k: kurva(Array.from({ length: 25 }, (_, t) => {
      const x = -0.13 + (0.26 * t) / 24;
      return [x, 0.065 - k * 0.065 + 0.02 * Math.sin((t / 24) * PI * 4 + k * 0.9)];
    })),
    tutup: false,
  })),
  ...[[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => ({
    k: kurva([[sx * 0.165, sy * 0.085], [sx * 0.165, sy * 0.13], [sx * 0.12, sy * 0.13]]),
    tutup: false,
    tipis: true,
  })),
];
const TITIK_TEKSTUR = [[-0.1, 0.105], [0.0, 0.1], [0.095, 0.108], [-0.06, -0.11], [0.05, -0.105]];

/* ---------- LED neon flex ---------- */
const Neon = ({ k, tutup, tipis, lampu, n = 140 }) => {
  const rLuar = tipis ? 0.0075 : 0.0105;
  const rInti = tipis ? 0.0052 : 0.0074;
  const L = k.getLength();
  const nKlip = Math.max(2, Math.floor(L / 0.055));
  const ujung = tutup ? [] : [k.getPointAt(0), k.getPointAt(1)];
  return (
    <group>
      {/* selang silikon */}
      <mesh position={[0, 0, -0.003]}>
        <tubeGeometry args={[k, n, rLuar, 12, tutup]} />
        <M c="#D8DEE4" r={0.55} />
      </mesh>
      {/* inti cahaya */}
      <mesh position={[0, 0, 0.0015]}>
        <tubeGeometry args={[k, n, rInti, 12, tutup]} />
        <M c="#F6FCFF" r={0.2} e="#CDEEFF" ei={lampu} />
      </mesh>
      {/* tutup ujung silikon */}
      {ujung.map((p, i) => (
        <mesh key={'u' + i} position={[p.x, p.y, -0.002]}>
          <sphereGeometry args={[rLuar * 1.08, 14, 10]} />
          <M c="#B9C0C7" r={0.6} />
        </mesh>
      ))}
      {/* klip pemasangan */}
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

/* ---------- panah merah turun ---------- */
const Panah = ({ frame, i }) => {
  const fase = frame / 9 + i * 1.3;
  const turun = -Math.abs(Math.sin(fase)) * 0.022;
  const nyala = 0.35 + Math.abs(Math.sin(fase)) * 0.55;
  return (
    <group>
      {/* bayangan cetak panah (alur di papan) */}
      <mesh position={[0, -0.022, -0.009]} scale={[1.05, 1.05, 0.2]}>
        <extrudeGeometry args={[BENTUK_PANAH, OPS_PANAH]} />
        <M c="#162B47" r={0.9} />
      </mesh>
      <group position={[0, turun, 0]}>
        <mesh>
          <extrudeGeometry args={[BENTUK_PANAH, OPS_PANAH]} />
          <M c={MERAH[0]} r={0.35} e={MERAH[2]} ei={nyala} />
        </mesh>
        {/* kilap di batang panah */}
        <mesh position={[-0.006, 0.03, 0.0115]}>
          <boxGeometry args={[0.004, 0.04, 0.001]} />
          <M c="#FF9A8C" r={0.3} e="#FF8A7A" ei={0.4} />
        </mesh>
        {/* baut panah */}
        <mesh position={[0, 0.045, 0.012]} rotation={[PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0035, 0.0035, 0.002, 12]} />
          <M c={KROM[0]} r={0.25} m={0.85} />
        </mesh>
      </group>
      {/* garis gerak di atas panah */}
      {[-0.012, 0.012].map((x, k) => (
        <mesh key={k} position={[x, 0.08 + turun * 0.4, 0.004]} scale={[1, 0.5 + Math.abs(Math.sin(fase + k)) * 0.8, 1]}>
          <boxGeometry args={[0.004, 0.022, 0.003]} />
          <M c="#F4D8D4" r={0.4} e={MERAH[2]} ei={0.25} op={0.85} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- meter level (5 segmen, menyala turun) ---------- */
const Meter = ({ frame, i }) => {
  const t = ((frame + i * 23) % 96) / 96;
  const nyala = 5 - Math.min(3, Math.floor(t * 4));
  return (
    <group>
      {/* bingkai meter */}
      <mesh position={[0, 0, -0.001]}>
        <boxGeometry args={[0.34, 0.04, 0.004]} />
        <M c="#14263F" r={0.8} />
      </mesh>
      {Array.from({ length: 5 }, (_, k) => {
        const on = k < nyala;
        const tinggi = 0.012 + k * 0.004;
        return (
          <mesh key={k} position={[-0.132 + k * 0.066, -0.016 + tinggi / 2 + 0.004, 0.003]}>
            <boxGeometry args={[0.054, tinggi, 0.005]} />
            <M c={on ? LEVEL[4 - k] : '#1A2C44'} r={0.4} e={on ? LEVEL[4 - k] : undefined} ei={on ? 0.6 : 0} />
          </mesh>
        );
      })}
      {/* panah kecil di ujung kanan meter */}
      <mesh position={[0.188, 0, 0.002]} scale={[0.8, 0.8, 1]}>
        <extrudeGeometry args={[BENTUK_PANAH_KECIL, { depth: 0.003, bevelEnabled: false }]} />
        <M c={MERAH[1]} r={0.5} e={MERAH[1]} ei={0.3} />
      </mesh>
    </group>
  );
};

/* ---------- satu muka papan (dipakai depan & belakang: papan gantung dua sisi) ---------- */
const MukaPapan = ({ i, sisi, ikon, frame, lampu }) => {
  const garis = ikon === 'lidah' ? LIDAH : TEKSTUR;
  const titik = ikon === 'lidah' ? TITIK_LIDAH : TITIK_TEKSTUR;
  const bibit = i * 31 + sisi * 101;
  return (
    <group>
      {/* muka dalam (sedikit lebih terang) */}
      <mesh position={[0, 0, 0.0165]}>
        <extrudeGeometry args={[BENTUK_MUKA, OPS_MUKA]} />
        <M c={MUKA} r={0.3} m={0.05} />
      </mesh>
      {/* kisi halus di muka (cetak sablon) */}
      {Array.from({ length: 9 }, (_, k) => (
        <mesh key={'gv' + k} position={[-0.2 + k * 0.05, 0, ZF + 0.0003]}>
          <boxGeometry args={[0.0015, PH - 0.1, 0.0006]} />
          <M c={GRID[k % 3]} r={0.6} />
        </mesh>
      ))}
      {Array.from({ length: 11 }, (_, k) => (
        <mesh key={'gh' + k} position={[0, -0.25 + k * 0.05, ZF + 0.0003]}>
          <boxGeometry args={[PW - 0.1, 0.0015, 0.0006]} />
          <M c={GRID[(k + 1) % 3]} r={0.6} />
        </mesh>
      ))}
      {/* bayangan lingkaran latar ikon */}
      <mesh position={[-0.05, 0.095, ZF + 0.0006]} rotation={[PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.0008, 48]} />
        <M c="#1D3A5E" r={0.7} />
      </mesh>
      <mesh position={[-0.05, 0.095, ZF + 0.001]}>
        <torusGeometry args={[0.2,0.0022, 8, 64]} />
        <M c="#4D7FB0" r={0.5} />
      </mesh>

      {/* baut standoff krom di sudut */}
      {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy], k) => (
        <group key={'so' + k} position={[sx * (PW / 2 - 0.045), sy * (PH / 2 - 0.045), ZF]}>
          <mesh position={[0, 0, 0.006]} rotation={[PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.012, 24]} />
            <M c={KROM[k % 2]} r={0.18} m={0.95} />
          </mesh>
          <mesh position={[0, 0, 0.0125]} rotation={[PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.0095, 0.012, 0.002, 24]} />
            <M c={KROM[0]} r={0.12} m={0.95} />
          </mesh>
          <mesh position={[-0.004, 0.004, 0.0137]}>
            <sphereGeometry args={[0.0022, 8, 6]} />
            <M c="#ffffff" r={0.1} e="#ffffff" ei={0.4} />
          </mesh>
        </group>
      ))}

      {/* ===== ikon garis (LED neon flex) ===== */}
      <group position={[-0.05, ikon === 'lidah' ? 0.125 : 0.09, ZF + 0.012]} scale={[1.12, 1.12, 1]}>
        {garis.map((g, k) => (
          <Neon key={'n' + k} k={g.k} tutup={g.tutup} tipis={g.tipis} lampu={lampu * (g.tipis ? 0.8 : 1)} />
        ))}
        {titik.map(([x, y], k) => (
          <mesh key={'t' + k} position={[x, y, 0]}>
            <sphereGeometry args={[0.0075, 14, 10]} />
            <M c="#F6FCFF" r={0.25} e="#CDEEFF" ei={lampu * 0.9} />
          </mesh>
        ))}
      </group>

      {/* ===== panah merah turun ===== */}
      <group position={[0.215, 0.07, ZF + 0.004]}>
        <Panah frame={frame} i={i} />
      </group>

      {/* ===== meter level & pelat label ===== */}
      <group position={[-0.02, -0.2, ZF + 0.002]}>
        <Meter frame={frame} i={i} />
      </group>
      <group position={[-0.02, -0.278, ZF + 0.002]}>
        <mesh>
          <boxGeometry args={[0.36, 0.042, 0.004]} />
          <M c="#EDEFF1" r={0.6} />
        </mesh>
        {/* "huruf" label (merek fiktif) */}
        {Array.from({ length: ikon === 'lidah' ? 4 : 7 }, (_, k) => (
          <mesh key={'h' + k} position={[-0.13 + k * 0.03, 0.004, 0.0025]}>
            <boxGeometry args={[0.02, 0.016, 0.001]} />
            <M c={k % 3 === 0 ? '#2C3540' : '#3B4652'} r={0.7} />
          </mesh>
        ))}
        <mesh position={[0.1, -0.012, 0.0025]}>
          <boxGeometry args={[0.12, 0.005, 0.001]} />
          <M c="#8A939C" r={0.7} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.168, 0, 0.0028]} rotation={[PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.003, 0.003, 0.0015, 10]} />
            <M c={KROM[1]} r={0.3} m={0.85} />
          </mesh>
        ))}
      </group>

      {/* label nomor papan di sudut kiri atas */}
      <group position={[-PW / 2 + 0.085, PH / 2 - 0.05, ZF + 0.002]}>
        <mesh>
          <boxGeometry args={[0.05, 0.028, 0.003]} />
          <M c="#F2C94C" r={0.5} />
        </mesh>
        {Array.from({ length: i + 1 }, (_, k) => (
          <mesh key={k} position={[-0.008 * i + k * 0.016, 0, 0.002]}>
            <boxGeometry args={[0.006, 0.016, 0.001]} />
            <M c="#222" r={0.7} />
          </mesh>
        ))}
      </group>

      {/* noda, sidik jari, goresan di akrilik */}
      {Array.from({ length: 10 }, (_, k) => {
        const x = (acak(k + bibit) - 0.5) * (PW - 0.12);
        const y = (acak(k + bibit + 7) - 0.5) * (PH - 0.12);
        return (
          <mesh key={'nd' + k} position={[x, y, ZF + 0.0009]} rotation={[PI / 2, acak(k + 3) * 3, 0]} scale={[0.6 + acak(k + 11) * 1.2, 1, 1]}>
            <cylinderGeometry args={[0.006 + acak(k + 19) * 0.01, 0.006 + acak(k + 19) * 0.01, 0.0004, 12]} />
            <M c={k % 2 ? '#2B4C74' : '#1A3150'} r={0.9} op={0.7} />
          </mesh>
        );
      })}
      {[0, 1, 2].map((k) => (
        <mesh key={'gr' + k} position={[0.12 - k * 0.07, -0.3 + k * 0.012, ZF + 0.0008]} rotation={[0, 0, 0.3 + k * 0.4]}>
          <boxGeometry args={[0.03, 0.0012, 0.0005]} />
          <M c="#5E87B3" r={0.5} />
        </mesh>
      ))}

    </group>
  );
};

/* ---------- satu papan gantung (dua sisi) ---------- */
const Papan = ({ i, ikon, frame }) => {
  const lampu = 1.25 + 0.12 * Math.sin(frame * 0.6 + i * 2) - (acak(Math.floor(frame / 3) + i * 57) > 0.94 ? 0.45 : 0);
  const warnaPapan = PAPAN[i % PAPAN.length];
  return (
    <group>
      {/* ===== papan akrilik ===== */}
      <mesh position={[0, 0, -0.012]}>
        <extrudeGeometry args={[BENTUK_PAPAN, OPS_PAPAN]} />
        <M c={warnaPapan} r={0.35} m={0.05} />
      </mesh>
      {/* lis aluminium keliling */}
      <mesh>
        <tubeGeometry args={[TEPI_PAPAN, 240, 0.018, 10, true]} />
        <M c={ALU[i % 2]} r={0.32} m={0.75} />
      </mesh>
      {/* sambungan lis */}
      {[[-0.12, -PH / 2], [0.12, PH / 2]].map(([x, y], k) => (
        <mesh key={'sl' + k} position={[x, y, 0]}>
          <boxGeometry args={[0.003, 0.04, 0.04]} />
          <M c={ALU[3]} r={0.6} m={0.5} />
        </mesh>
      ))}
      {/* stiker pabrik fiktif "LENTERA SIGN" di tepi samping */}
      <group position={[PW / 2 + 0.0185, -0.18, 0]} rotation={[0, PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[0.03, 0.07, 0.001]} />
          <M c="#F1EDE2" r={0.8} />
        </mesh>
        <mesh position={[0, 0.026, 0.0008]}>
          <boxGeometry args={[0.026, 0.01, 0.001]} />
          <M c={MERAH[3]} r={0.7} />
        </mesh>
      </group>

      {/* muka depan & belakang (diputar 180°, terbaca benar dari kedua arah) */}
      <MukaPapan i={i} sisi={0} ikon={ikon} frame={frame} lampu={lampu} />
      <group rotation={[0, PI, 0]}>
        <MukaPapan i={i} sisi={1} ikon={ikon} frame={frame + 7} lampu={lampu} />
      </group>

      {/* mata baut penggantung di tepi atas */}
      {[-0.2, 0.2].map((x, k) => (
        <group key={'eb' + k} position={[x, PH / 2, 0]}>
          <mesh position={[0, 0.004, 0]}>
            <cylinderGeometry args={[0.009, 0.011, 0.012, 6]} />
            <M c={KROM[2]} r={0.4} m={0.8} />
          </mesh>
          <mesh position={[0, 0.019, 0]} rotation={[0, PI / 2, 0]}>
            <torusGeometry args={[0.009, 0.0025, 8, 20]} />
            <M c={KROM[1]} r={0.3} m={0.85} />
          </mesh>
        </group>
      ))}

      {/* kotak driver LED ramping di tepi atas */}
      <group position={[0, PH / 2 + 0.03, 0]}>
        <mesh>
          <boxGeometry args={[0.15, 0.03, 0.028]} />
          <M c="#2A2D31" r={0.6} m={0.2} />
        </mesh>
        {Array.from({ length: 7 }, (_, k) => (
          <mesh key={'sir' + k} position={[-0.06 + k * 0.02, 0.0155, 0]}>
            <boxGeometry args={[0.006, 0.002, 0.024]} />
            <M c="#3B3F44" r={0.6} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.065, -0.018, 0]}>
            <boxGeometry args={[0.012, 0.012, 0.03]} />
            <M c={BAJA[2]} r={0.5} m={0.5} />
          </mesh>
        ))}
        <mesh position={[0.045, 0, 0.0145]}>
          <boxGeometry args={[0.03, 0.018, 0.001]} />
          <M c="#E8E8E2" r={0.8} />
        </mesh>
        <mesh position={[-0.05, 0.004, 0.0145]}>
          <sphereGeometry args={[0.003, 8, 6]} />
          <M c="#8CF08C" e="#5CFF6A" ei={0.9} />
        </mesh>
        {/* kabel naik ke palang */}
        <mesh>
          <tubeGeometry args={[kurva([[0, 0.015, 0], [0.01, 0.04, 0.0], [0, RANTAI - 0.01, -0.012], [0, RANTAI + 0.008, -0.022]]), 24, 0.0035, 8, false]} />
          <M c="#1E1F22" r={0.6} />
        </mesh>
      </group>
    </group>
  );
};

/* ---------- rantai ---------- */
const Rantai = ({ panjang }) => {
  const n = Math.round(panjang / 0.0125);
  return (
    <group>
      {Array.from({ length: n }, (_, k) => (
        <mesh key={k} position={[0, -0.006 - k * 0.0125, 0]} rotation={[0, k % 2 ? PI / 2 : 0, 0]} scale={[0.75, 1, 1]}>
          <torusGeometry args={[0.0075, 0.0018, 8, 16]} />
          <M c={KROM[k % 3]} r={0.3} m={0.85} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- baut hex ---------- */
const Baut = ({ p, rot = [PI / 2, 0, 0], c = KROM[2] }) => (
  <group position={p} rotation={rot}>
    <mesh>
      <cylinderGeometry args={[0.009, 0.009, 0.006, 6]} />
      <M c={c} r={0.35} m={0.8} />
    </mesh>
    <mesh position={[0, 0.0045, 0]}>
      <cylinderGeometry args={[0.0045, 0.0045, 0.004, 12]} />
      <M c={KROM[1]} r={0.3} m={0.85} />
    </mesh>
  </group>
);

/* ---------- muka papan judul (dua sisi) ---------- */
const JudulMuka = ({ kedip }) => (
  <group>
    {/* pita merah atas */}
    <mesh position={[0, 0.042, 0.0095]}>
      <boxGeometry args={[0.57, 0.012, 0.001]} />
      <M c={MERAH[1]} r={0.6} />
    </mesh>
    {/* lencana bulat + panah turun kecil */}
    <mesh position={[-0.235, -0.004, 0.0093]} rotation={[PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.032, 0.032, 0.001, 32]} />
      <M c="#FBE3DF" r={0.6} />
    </mesh>
    <mesh position={[-0.235, -0.004, 0.0098]}>
      <torusGeometry args={[0.032, 0.0025, 8, 36]} />
      <M c={MERAH[0]} r={0.5} />
    </mesh>
    <mesh position={[-0.235, -0.002, 0.0095]}>
      <extrudeGeometry args={[BENTUK_PANAH_KECIL, { depth: 0.003, bevelEnabled: false }]} />
      <M c={MERAH[0]} r={0.5} e={MERAH[0]} ei={0.35} />
    </mesh>
    {/* "teks" judul (huruf blok fiktif) */}
    {Array.from({ length: 8 }, (_, k) => (
      <mesh key={'jt' + k} position={[-0.165 + k * 0.034, 0.004, 0.0095]}>
        <boxGeometry args={[0.024, 0.03 - (k % 3) * 0.002, 0.001]} />
        <M c={k % 2 ? '#2A3440' : '#36414D'} r={0.7} />
      </mesh>
    ))}
    {/* sub-judul */}
    {Array.from({ length: 12 }, (_, k) => (
      <mesh key={'sj' + k} position={[-0.165 + k * 0.022, -0.031, 0.0095]}>
        <boxGeometry args={[0.016, 0.007, 0.001]} />
        <M c={k % 4 === 3 ? '#C0C6CC' : '#8D959D'} r={0.7} />
      </mesh>
    ))}
    {/* lampu status berkedip */}
    <mesh position={[0.255, 0, 0.0095]} rotation={[PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.014, 0.014, 0.003, 20]} />
      <M c={KROM[1]} r={0.3} m={0.8} />
    </mesh>
    <mesh position={[0.255, 0, 0.012]}>
      <sphereGeometry args={[0.009, 14, 10]} />
      <M c={kedip ? '#FF6B5A' : '#7A2A22'} r={0.3} e="#FF4A38" ei={kedip ? 1.6 : 0.1} />
    </mesh>
    {/* sekrup sudut */}
    {[[-0.28, 0.038], [0.28, 0.038], [-0.28, -0.038], [0.28, -0.038]].map(([x, y], k) => (
      <mesh key={'sk' + k} position={[x, y, 0.01]} rotation={[PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 0.002, 10]} />
        <M c={KROM[k % 3]} r={0.3} m={0.85} />
      </mesh>
    ))}
    {/* noda debu */}
    {Array.from({ length: 5 }, (_, k) => (
      <mesh key={'dj' + k} position={[(acak(k + 300) - 0.5) * 0.5, (acak(k + 310) - 0.5) * 0.08, 0.0092]} rotation={[PI / 2, 0, 0]}
        scale={[1 + acak(k + 320), 1, 1]}>
        <cylinderGeometry args={[0.006, 0.006, 0.0004, 10]} />
        <M c="#D6D3CB" r={0.95} />
      </mesh>
    ))}
  </group>
);

/* ---------- rangka baja ---------- */
const Rangka = ({ frame }) => {
  const tinggiTiang = TOPY + 0.04 - 0.05;
  const kedip = Math.sin(frame / 6) > 0.2;
  return (
    <group>
      {[-1, 1].map((s) => {
        const x = s * POSTX;
        return (
          <group key={'sisi' + s}>
            {/* kaki memanjang */}
            <mesh position={[x, 0.03, 0]}>
              <boxGeometry args={[0.05, 0.04, 0.6]} />
              <M c={BAJA[0]} r={0.55} m={0.45} />
            </mesh>
            {/* tutup ujung kaki plastik */}
            {[-1, 1].map((sz) => (
              <mesh key={'tk' + sz} position={[x, 0.03, sz * 0.303]}>
                <boxGeometry args={[0.052, 0.042, 0.008]} />
                <M c="#1C1D1F" r={0.85} />
              </mesh>
            ))}
            {/* bantalan karet */}
            {[-1, 1].map((sz) => (
              <mesh key={'bk' + sz} position={[x, 0.005, sz * 0.26]}>
                <cylinderGeometry args={[0.022, 0.025, 0.01, 20]} />
                <M c="#151515" r={0.95} />
              </mesh>
            ))}
            {/* tiang */}
            <mesh position={[x, 0.05 + tinggiTiang / 2, 0]}>
              <boxGeometry args={[0.04, tinggiTiang, 0.04]} />
              <M c={BAJA[1]} r={0.5} m={0.45} />
            </mesh>
            {/* tutup tiang */}
            <mesh position={[x, TOPY + 0.045, 0]}>
              <boxGeometry args={[0.044, 0.012, 0.044]} />
              <M c="#1C1D1F" r={0.85} />
            </mesh>
            {/* pelat dasar las di kaki */}
            <mesh position={[x, 0.054, 0]}>
              <boxGeometry args={[0.07, 0.008, 0.09]} />
              <M c={BAJA[2]} r={0.6} m={0.4} />
            </mesh>
            {/* penyangga miring */}
            {[-1, 1].map((sz) => (
              <Batang key={'pm' + sz} a={[x, 0.36, sz * 0.018]} b={[x, 0.055, sz * 0.23]} r={0.011} c={BAJA[3]} />
            ))}
            {/* baut di sambungan */}
            {[0.36, 0.2, TOPY].map((y, k) => (
              <group key={'bt' + k}>
                <Baut p={[x, y, 0.023]} />
                <Baut p={[x, y, -0.023]} rot={[-PI / 2, 0, 0]} />
              </group>
            ))}
            {/* goresan cat & karat kecil */}
            {Array.from({ length: 6 }, (_, k) => (
              <mesh key={'gs' + k} position={[x + s * 0.0205, 0.3 + acak(k + (s > 0 ? 40 : 0)) * 1.0, (acak(k + 9) - 0.5) * 0.025]}
                rotation={[acak(k + 3) * 2, 0, 0]}>
                <boxGeometry args={[0.001, 0.004 + acak(k + 5) * 0.01, 0.012]} />
                <M c={k % 3 === 0 ? '#8A5A3A' : '#7D848C'} r={0.8} m={0.3} />
              </mesh>
            ))}
            {/* karung pemberat di atas kaki */}
            {[-1, 1].map((sz, k) => (
              <group key={'kr' + sz} position={[x, 0.092, sz * 0.2]} rotation={[0, 0, PI / 2 + (acak(k + (s > 0 ? 5 : 0)) - 0.5) * 0.1]}>
                <mesh scale={[0.85, 1, 1.15]}>
                  <capsuleGeometry args={[0.045, 0.1, 8, 20]} />
                  <M c={KARUNG[(k + (s > 0 ? 2 : 0)) % 4]} r={0.95} />
                </mesh>
                {/* jahitan & pita */}
                <mesh scale={[0.86, 1, 1.16]}>
                  <torusGeometry args={[0.046, 0.003, 6, 24]} />
                  <M c={KARUNG[3]} r={0.9} />
                </mesh>
                {[-1, 1].map((e) => (
                  <mesh key={e} position={[0, e * 0.095, 0]} rotation={[PI / 2, 0, 0]}>
                    <torusGeometry args={[0.012, 0.003, 6, 14]} />
                    <M c="#5A4630" r={0.9} />
                  </mesh>
                ))}
                {/* label stensil */}
                <mesh position={[0.035, 0, 0.0]} rotation={[0, 0, 0]}>
                  <boxGeometry args={[0.012, 0.05, 0.03]} />
                  <M c="#8C2E25" r={0.9} />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}

      {/* palang atas */}
      <mesh position={[0, TOPY, 0]}>
        <boxGeometry args={[POSTX * 2 - 0.04, 0.04, 0.04]} />
        <M c={BAJA[4]} r={0.5} m={0.45} />
      </mesh>
      {/* palang bawah */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[POSTX * 2 - 0.04, 0.03, 0.03]} />
        <M c={BAJA[2]} r={0.55} m={0.45} />
      </mesh>
      {/* penguat sudut (gusset) */}
      {[-1, 1].map((s) =>
        [-1, 1].map((sz) => (
          <mesh key={'gu' + s + sz} position={[s * (POSTX - 0.02), TOPY - 0.02, sz > 0 ? 0.02 : -0.025]} scale={[-s, 1, 1]}>
            <extrudeGeometry args={[BENTUK_GUSSET, { depth: 0.005, bevelEnabled: false }]} />
            <M c={BAJA[3]} r={0.55} m={0.45} />
          </mesh>
        )))}

      {/* kait S di palang atas */}
      {PANEL_X.flatMap((px) => [-0.2, 0.2].map((dx) => (
        <group key={'ks' + px + dx} position={[px + dx, TOPY - 0.02, 0]}>
          <mesh position={[0, 0.02, 0]} rotation={[0, PI / 2, 0]}>
            <torusGeometry args={[0.024, 0.0025, 8, 24, PI * 1.3]} />
            <M c={KROM[0]} r={0.25} m={0.9} />
          </mesh>
        </group>
      )))}

      {/* papan judul di atas palang */}
      <group position={[0, TOPY + 0.105, 0]}>
        {[-0.2, 0.2].map((x, k) => (
          <mesh key={'br' + k} position={[x, -0.06, 0]}>
            <boxGeometry args={[0.03, 0.05, 0.012]} />
            <M c={BAJA[1]} r={0.5} m={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 0, -0.006]}>
          <extrudeGeometry args={[BENTUK_JUDUL, OPS_JUDUL]} />
          <M c="#F3F4F2" r={0.45} />
        </mesh>
        {/* lis tepi papan judul */}
        <mesh>
          <tubeGeometry args={[TEPI_JUDUL, 120, 0.0075, 8, true]} />
          <M c={ALU[1]} r={0.35} m={0.7} />
        </mesh>
        {[0, PI].map((ry) => (
          <group key={'jm' + ry} rotation={[0, ry, 0]}>
            <JudulMuka kedip={ry ? !kedip : kedip} />
          </group>
        ))}
      </group>

      {/* kotak sambungan listrik di belakang palang atas */}
      <group position={[0.6, TOPY, -0.045]}>
        <mesh>
          <boxGeometry args={[0.09, 0.06, 0.05]} />
          <M c="#5A6068" r={0.6} m={0.3} />
        </mesh>
        <mesh position={[0, 0, -0.026]}>
          <boxGeometry args={[0.07, 0.04, 0.002]} />
          <M c="#6A7078" r={0.5} m={0.3} />
        </mesh>
        <mesh position={[0.025, 0.012, -0.028]}>
          <boxGeometry args={[0.014, 0.008, 0.002]} />
          <M c="#F2C94C" r={0.5} />
        </mesh>
      </group>

      {/* kabel utama: kotak sambungan → tiang kanan → lantai → adaptor */}
      <mesh>
        <tubeGeometry args={[kurva([[0.645, TOPY - 0.02, -0.045], [0.72, TOPY - 0.07, -0.03], [0.74, 1.2, -0.026], [0.74, 0.6, -0.026],
          [0.74, 0.25, -0.026], [0.72, 0.09, -0.08], [0.66, 0.008, -0.25], [0.52, 0.008, -0.36], [0.42, 0.008, -0.4]]), 120, 0.0045, 8, false]} />
        <M c="#1E1F22" r={0.6} />
      </mesh>
      {/* klip kabel di tiang */}
      {[1.25, 0.95, 0.65, 0.4].map((y, k) => (
        <mesh key={'kk' + k} position={[0.74, y, -0.026]} rotation={[PI / 2, 0, 0]}>
          <torusGeometry args={[0.007, 0.0022, 6, 14]} />
          <M c="#2E2F33" r={0.7} />
        </mesh>
      ))}
      {/* adaptor di lantai */}
      <group position={[0.38, 0.018, -0.41]} rotation={[0, 0.4, 0]}>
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
        <mesh>
          <tubeGeometry args={[kurva([[-0.05, 0, 0], [-0.12, -0.012, 0.03], [-0.22, -0.014, 0.0], [-0.3, -0.014, 0.05]]), 24, 0.0035, 8, false]} />
          <M c="#1E1F22" r={0.6} />
        </mesh>
      </group>
    </group>
  );
};

/* ---------- komponen utama ---------- */
export default function IkonLidahTekstur(props) {
  const frame = props.frame || 0;
  return (
    <group rotation={[0, PI / 2, 0]}>
      <Rangka frame={frame} />

      {/* dua papan gantung: lidah (kiri) & tekstur (kanan) */}
      {PANEL_X.map((px, i) => {
        const ayunX = Math.sin(frame / 21 + i * 1.7) * 0.03;
        const ayunZ = Math.sin(frame / 29 + i * 2.3) * 0.012;
        return (
          <group key={'p' + i} position={[px, TOPY - 0.02, 0]} rotation={[ayunX, 0, ayunZ]}>
            {[-0.2, 0.2].map((dx) => (
              <group key={'r' + dx} position={[dx, 0, 0]}>
                <Rantai panjang={RANTAI + 0.012} />
              </group>
            ))}
            <group position={[0, -(RANTAI + 0.022 + PH / 2), 0]}>
              <Papan i={i} ikon={i === 0 ? 'lidah' : 'tekstur'} frame={frame} />
            </group>
          </group>
        );
      })}

      {props.malam ? (
        <pointLight position={[0, 1.1, 0.4]} intensity={0.6} distance={2.5} color="#CDEEFF" />
      ) : null}
    </group>
  );
}
