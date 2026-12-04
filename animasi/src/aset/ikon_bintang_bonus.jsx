import React from 'react';
import * as THREE from 'three';

/*
 * Ikon "bintang BONUS": papan bintang marquee dua muka (±50 cm) berwarna kuning #FFCF5A, berputar pelan di atas
 * dudukan meja putar (turntable display) dan berkilau.
 *
 * Acuan benda nyata:
 *  - papan tanda bintang marquee untuk etalase toko / panggung undian: rangka bintang lima sudut berbahan pelat logam
 *    dicat kuning, tebal ±12 cm, ujung-ujung sedikit membulat, bibir sambungan (seam) di tengah tebal, paku keling
 *    di sepanjang dinding samping, deretan bohlam kecil di tepi tiap muka yang menyala berkejaran.
 *  - muka bintang: panel timbul bersudut (faset) supaya memantulkan cahaya, emblem bintang kecil di lengan atas,
 *    kancing hias di lengan bawah, bekas gores / cat terkelupas tipis.
 *  - pita (banner) merah melengkung melintang dengan huruf timbul "BONUS" putih, ekor pita berlekuk-V dan jahitan tepi.
 *  - dudukan: meja putar bermotor berbentuk silinder hitam (bubut), cincin krom, piringan karet berputar, hub krom,
 *    batang krom, penjepit (clevis) berbaut di lekuk bawah bintang, panel kendali (sakelar, kenop kecepatan, LED),
 *    kisi ventilasi, kaki karet, kabel daya dengan steker (merek fiktif "ORBITA").
 *
 * Arah: muka bintang menghadap +X saat frame 0. Gerak (dari props.frame): bintang + piringan berputar pelan
 * (satu putaran / 10 detik), bohlam tepi berkejaran, kilau menyapu faset, kilatan bintang di ujung-ujung lengan,
 * bintang-bintang kecil berkelip mengitari, LED dudukan berkedip.
 * props.warna (opsional) mengganti warna kuning bintang.
 */
export const meta = {
  nama: 'ikon_bintang_bonus',
  jenis: 'properti',
  keterangan: 'papan bintang lima sudut kuning ±50 cm dengan pita merah bertuliskan BONUS dan bohlam tepi, berputar pelan & berkilau di atas dudukan meja putar',
  ukuran: 0.7,
};

const PI = Math.PI;
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const rentang = (n) => Array.from({ length: n }, (_, i) => i);
const nada = (hex, dl, ds = 0) => '#' + new THREE.Color(hex).offsetHSL(0, ds, dl).getHexString();

/* ================= ukuran (meter) ================= */
const YC = 0.45;      // pusat bintang dari lantai
const R0 = 0.228;     // jari-jari ujung (kontur muka)
const r0 = 0.098;     // jari-jari lekuk
const DZ = 0.036;     // tebal inti
const BT = 0.022;     // tebal bevel
const BS = 0.016;     // lebar bevel
const ZM = DZ / 2 + BT; // posisi muka (0.04)

/* ================= nada warna ================= */
const KUNING0 = '#FFCF5A';
const MERAH = ['#D7263D', '#B81E33', '#E8434F', '#9E1829', '#F07A82'];
const PUTIH = ['#FFFFFF', '#FFF6E0', '#F4EEDC'];
const KROM = ['#E9ECEF', '#C9CED4', '#F7F8F9', '#B0B6BD'];
const HITAM = ['#23262B', '#2C3036', '#1A1C20', '#383C43', '#45494F'];
const KUNINGAN = ['#C98A2A', '#B47A22', '#D9A040'];
const KARET = ['#1F1F1F', '#2A2A2A', '#333333'];

const NAMA_WARNA = { kuning: KUNING0, yellow: KUNING0, emas: '#F2B84B', gold: '#F2B84B', merah: '#E0283E', red: '#E0283E', biru: '#3D7BEA', hijau: '#2BB673', ungu: '#8A4FD8', oranye: '#F7932F' };
const rapikan = (w) => (w ? NAMA_WARNA[String(w).toLowerCase()] || w : null);

/* ================= material & bentuk pembantu ================= */
const M = ({ c, r = 0.6, m = 0, e, ei = 1, op, dw }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={dw ?? (op == null)} />
);
const Kotak = ({ p, s, c, r, m, rot, e, ei, op }) => (
  <mesh position={p} rotation={rot}><boxGeometry args={s} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} /></mesh>
);
const Silinder = ({ p, a, c, r, m, rot, seg = 24, e, ei }) => (
  <mesh position={p} rotation={rot}><cylinderGeometry args={[a[0], a[1], a[2], seg]} /><M c={c} r={r} m={m} e={e} ei={ei} /></mesh>
);
const Bola = ({ p, rad, c, r, m, s, e, ei, op }) => (
  <mesh position={p} scale={s}><sphereGeometry args={[rad, 24, 16]} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} /></mesh>
);

/* ================= geometri bintang ================= */
const titikBintang = (R, r) => rentang(10).map((i) => {
  const a = PI / 2 + (i * PI) / 5;
  const d = i % 2 ? r : R;
  return [d * Math.cos(a), d * Math.sin(a)];
});
const lerp2 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
/* bintang dengan ujung & lekuk sedikit membulat */
const bentukBintang = (R, r, kt = 0.1, kv = 0.12) => {
  const P = titikBintang(R, r);
  const s = new THREE.Shape();
  P.forEach((v, i) => {
    const k = i % 2 ? kv : kt;
    const a = lerp2(v, P[(i + 9) % 10], k);
    const b = lerp2(v, P[(i + 1) % 10], k);
    if (i === 0) s.moveTo(a[0], a[1]); else s.lineTo(a[0], a[1]);
    s.quadraticCurveTo(v[0], v[1], b[0], b[1]);
  });
  s.closePath();
  return s;
};
/* titik di keliling bintang tajam (u 0..1, mulai ujung atas, berlawanan jarum jam) */
const titikKeliling = (R, r, u) => {
  const P = titikBintang(R, r);
  const e = (((u % 1) + 1) % 1) * 10;
  const i = Math.floor(e) % 10;
  return lerp2(P[i], P[(i + 1) % 10], e - Math.floor(e));
};
const segitiga = (a, b, c) => { const s = new THREE.Shape(); s.moveTo(...a); s.lineTo(...b); s.lineTo(...c); s.closePath(); return s; };

const SH_BADAN = bentukBintang(R0, r0);
const SH_PANEL = bentukBintang(R0 * 0.8, r0 * 0.8, 0.1, 0.14);
const SH_EMBLEM = bentukBintang(0.021, 0.0095, 0.12, 0.12);
const SH_MINI = bentukBintang(0.022, 0.009, 0.12, 0.12);

const OP_BADAN = { depth: DZ, bevelEnabled: true, bevelThickness: BT, bevelSize: BS, bevelSegments: 4, curveSegments: 10 };
const OP_BIBIR = { depth: 0.004, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.022, bevelSegments: 1, curveSegments: 10 };
const OP_PANEL = { depth: 0.004, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2, curveSegments: 10 };
const OP_EMBLEM = { depth: 0.003, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.002, bevelSegments: 2, curveSegments: 6 };
const OP_MINI = { depth: 0.004, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.002, bevelSegments: 2, curveSegments: 6 };

/* faset panel: 10 segitiga (pusat - ujung - lekuk) */
const FASET = (() => {
  const P = titikBintang(R0 * 0.8 * 0.97, r0 * 0.8 * 0.97);
  const out = [];
  for (let i = 0; i < 10; i += 2) {
    const kiri = P[(i + 1) % 10];
    const kanan = P[(i + 9) % 10];
    out.push({ s: segitiga([0, 0], P[i], kiri), terang: true, cx: (P[i][0] + kiri[0]) / 3, k: i });
    out.push({ s: segitiga([0, 0], kanan, P[i]), terang: false, cx: (P[i][0] + kanan[0]) / 3, k: i + 1 });
  }
  return out;
})();

/* titik-titik dinding samping (untuk paku keling) */
const DINDING = (() => {
  const n = 70;
  const pts = SH_BADAN.getSpacedPoints(n);
  return rentang(n).map((i) => {
    const p = pts[i], q = pts[(i + 1) % n];
    const dx = q.x - p.x, dy = q.y - p.y;
    const L = Math.hypot(dx, dy) || 1;
    return { x: p.x, y: p.y, nx: dy / L, ny: -dx / L };
  });
})();

/* ================= pita BONUS ================= */
const PITA = { hw: 0.18, yb: -0.012, yt: 0.078, ar: 0.012, z: ZM + 0.02 };
const angkat = (x) => PITA.ar * (1 - (x / PITA.hw) ** 2);
const SH_PITA = (() => {
  const { hw, yb, yt, ar } = PITA;
  const s = new THREE.Shape();
  s.moveTo(-hw, yb);
  s.quadraticCurveTo(0, yb + 2 * ar, hw, yb);
  s.lineTo(hw, yt);
  s.quadraticCurveTo(0, yt + 2 * ar, -hw, yt);
  s.closePath();
  return s;
})();
const SH_EKOR = (() => {
  const { yb, yt } = PITA;
  const t = 0.024, ym = (yb + yt) / 2 - t;
  return [1, -1].map((k) => {
    const s = new THREE.Shape();
    const pts = [[0.14, yb - t], [0.272, yb - t], [0.24, ym], [0.272, yt - t], [0.14, yt - t]].map(([x, y]) => [x * k, y]);
    s.moveTo(...pts[0]); pts.slice(1).forEach((p) => s.lineTo(...p)); s.closePath();
    return s;
  });
})();
const OP_PITA = { depth: 0.005, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0012, bevelSegments: 2, curveSegments: 32 };
const OP_EKOR = { depth: 0.004, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 1, curveSegments: 4 };

/* ---------- huruf timbul B O N U S ---------- */
const HT = 0.062;          // tinggi huruf
const TB = HT * 0.19;      // tebal goresan
const hurufB = () => {
  const H = HT, t = TB;
  const bx = 0.4 * H, ax = 0.3 * H, bx2 = 0.42 * H, ax2 = 0.33 * H, ay = 0.25 * H;
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(bx2, 0);
  s.absellipse(bx2, 0.25 * H, ax2, ay, -PI / 2, PI / 2, false, 0);
  s.lineTo(bx, 0.5 * H);
  s.absellipse(bx, 0.75 * H, ax, ay, -PI / 2, PI / 2, false, 0);
  s.lineTo(0, H); s.closePath();
  const h1 = new THREE.Path();
  h1.moveTo(t, 0.5 * H + 0.6 * t); h1.lineTo(bx, 0.5 * H + 0.6 * t);
  h1.absellipse(bx, 0.75 * H, ax - t, ay - 0.6 * t, -PI / 2, PI / 2, false, 0);
  h1.lineTo(t, H - 0.6 * t); h1.closePath();
  const h2 = new THREE.Path();
  h2.moveTo(t, 0.6 * t); h2.lineTo(bx2, 0.6 * t);
  h2.absellipse(bx2, 0.25 * H, ax2 - t, ay - 0.6 * t, -PI / 2, PI / 2, false, 0);
  h2.lineTo(t, 0.5 * H - 0.6 * t); h2.closePath();
  s.holes.push(h1, h2);
  return { w: bx2 + ax2, s: [s] };
};
const hurufO = () => {
  const H = HT, t = TB, rx = 0.41 * H;
  const s = new THREE.Shape(); s.absellipse(rx, H / 2, rx, H / 2, 0, PI * 2, false, 0);
  const h = new THREE.Path(); h.absellipse(rx, H / 2, rx - t, H / 2 - 0.85 * t, 0, PI * 2, true, 0);
  s.holes.push(h);
  return { w: 2 * rx, s: [s] };
};
const hurufN = () => {
  const H = HT, t = TB, w = 0.72 * H;
  const pts = [[0, 0], [t, 0], [t, 0.62 * H], [w - t, 0], [w, 0], [w, H], [w - t, H], [w - t, 0.38 * H], [t, H], [0, H]];
  const s = new THREE.Shape(); s.moveTo(...pts[0]); pts.slice(1).forEach((p) => s.lineTo(...p)); s.closePath();
  return { w, s: [s] };
};
const hurufU = () => {
  const H = HT, t = TB, w = 0.7 * H, r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(0, H); s.lineTo(0, r);
  s.absarc(r, r, r, PI, 2 * PI, false);
  s.lineTo(w, H); s.lineTo(w - t, H); s.lineTo(w - t, r);
  s.absarc(r, r, r - t, 0, PI, true);
  s.lineTo(t, H); s.closePath();
  return { w, s: [s] };
};
const busur = (cx, cy, ax, ay, t, a0, a1) => {
  const s = new THREE.Shape();
  s.moveTo(cx + ax * Math.cos(a0), cy + ay * Math.sin(a0));
  s.absellipse(cx, cy, ax, ay, a0, a1, false, 0);
  s.absellipse(cx, cy, ax - t, ay - t, a1, a0, true, 0);
  s.closePath();
  return s;
};
const hurufS = () => {
  const H = HT, t = TB, ax = 0.36 * H, ry = 0.25 * H + t / 4;
  return {
    w: 2 * ax,
    s: [busur(ax, H - ry, ax, ry, t, 0.35, 1.5 * PI), busur(ax, ry, ax, ry, t, -PI + 0.35, PI / 2)],
  };
};
const HURUF = { B: hurufB(), O: hurufO(), N: hurufN(), U: hurufU(), S: hurufS() };
const OP_HURUF = { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0008, bevelSegments: 2, curveSegments: 20 };
const SELA = 0.008;
const SUSUN = (() => {
  const teks = 'BONUS'.split('');
  const total = teks.reduce((n, ch) => n + HURUF[ch].w, 0) + SELA * (teks.length - 1);
  let x = -total / 2;
  return teks.map((ch, i) => { const o = { ch, x, i }; x += HURUF[ch].w + SELA; return o; });
})();

/* apakah titik (x,y) tertutup pita/ekor (bohlam di situ tidak perlu dibuat) */
const tertutupPita = (x, y) => {
  const ax = Math.abs(x);
  if (ax < PITA.hw + 0.006 && y > PITA.yb - 0.006 && y < PITA.yt + angkat(Math.min(ax, PITA.hw)) + 0.006) return true;
  if (ax >= 0.135 && ax < 0.275 && y > PITA.yb - 0.03 && y < PITA.yt - 0.018) return true;
  return false;
};

/* ================================================================== */
/*                          BADAN BINTANG                             */
/* ================================================================== */
const Badan = ({ warna }) => (
  <group>
    {/* inti pelat logam bintang dengan tepi bevel membulat */}
    <mesh position={[0, 0, -DZ / 2]}>
      <extrudeGeometry args={[SH_BADAN, OP_BADAN]} />
      <M c={nada(warna, -0.06, -0.05)} r={0.42} m={0.25} />
    </mesh>
    {/* bibir sambungan di tengah tebal (seam dua cangkang) */}
    <mesh position={[0, 0, -0.002]}>
      <extrudeGeometry args={[SH_BADAN, OP_BIBIR]} />
      <M c={KUNINGAN[0]} r={0.35} m={0.55} />
    </mesh>
    {/* paku keling di dinding samping, dua baris */}
    {DINDING.map((d, i) => (
      <group key={i}>
        {[-0.011, 0.011].map((z, k) => (
          <Bola key={k} p={[d.x + d.nx * (BS - 0.001), d.y + d.ny * (BS - 0.001), z]} rad={0.0036} s={[1, 1, 1]}
            c={KUNINGAN[(i + k) % 3]} r={0.3} m={0.6} />
        ))}
      </group>
    ))}
  </group>
);

/* penjepit (clevis) + selongsong di lekuk bawah bintang */
const Penjepit = () => (
  <group>
    <Silinder p={[0, -0.145, 0]} a={[0.017, 0.017, 0.04]} c={HITAM[1]} r={0.45} m={0.4} seg={28} />
    <mesh position={[0, -0.126, 0]} rotation={[PI / 2, 0, 0]}><torusGeometry args={[0.017, 0.0025, 8, 28]} /><M c={KROM[1]} r={0.25} m={0.7} /></mesh>
    {/* baut penahan di selongsong */}
    <Silinder p={[0.019, -0.15, 0]} a={[0.004, 0.004, 0.008]} rot={[0, 0, PI / 2]} c={KROM[0]} r={0.3} m={0.7} seg={6} />
    <Kotak p={[0, -0.126, 0]} s={[0.05, 0.008, 2 * ZM + 0.018]} c={HITAM[0]} r={0.45} m={0.45} />
    {[-1, 1].map((sz) => (
      <group key={sz} position={[0, 0, sz * (ZM + 0.003)]}>
        <Kotak p={[0, -0.104, 0]} s={[0.046, 0.052, 0.006]} c={HITAM[sz > 0 ? 3 : 1]} r={0.4} m={0.5} />
        <Kotak p={[0, -0.079, sz * 0.0005]} s={[0.044, 0.003, 0.0062]} c={HITAM[4]} r={0.4} m={0.5} />
        {[-0.013, 0.013].map((bx, k) => (
          <group key={k} position={[bx, -0.094, sz * 0.005]}>
            <Silinder p={[0, 0, 0]} a={[0.0062, 0.0062, 0.004]} rot={[PI / 2, 0, 0]} c={KROM[k + 1]} r={0.3} m={0.7} seg={6} />
            <Silinder p={[0, 0, sz * 0.003]} a={[0.0032, 0.0032, 0.004]} rot={[PI / 2, 0, 0]} c={KROM[2]} r={0.3} m={0.7} seg={12} />
          </group>
        ))}
      </group>
    ))}
  </group>
);

/* ================================================================== */
/*                       SATU MUKA BINTANG                            */
/* ================================================================== */
const Muka = ({ warna, f, fps, malam, geser = 0 }) => {
  const sapu = (((f + geser * 40) / (fps * 2.6)) % 1) * 0.7 - 0.35;   // posisi kilau menyapu (x)
  return (
    <group>
      {/* panel timbul */}
      <mesh position={[0, 0, ZM + 0.005]}>
        <extrudeGeometry args={[SH_PANEL, OP_PANEL]} />
        <M c={nada(warna, 0, 0.08)} r={0.35} m={0.05} e={warna} ei={0.16} />
      </mesh>
      {/* faset: arsir terang / gelap + kilau menyapu */}
      {FASET.map((fa, i) => {
        const b = Math.exp(-(((fa.cx - sapu) / 0.07) ** 2));
        return (
          <group key={i}>
            <mesh position={[0, 0, ZM + 0.0143]}>
              <shapeGeometry args={[fa.s]} />
              <M c={fa.terang ? '#FFF3C4' : '#E39A22'} r={0.3} op={fa.terang ? 0.22 : 0.12} />
            </mesh>
            {b > 0.03 ? (
              <mesh position={[0, 0, ZM + 0.0146]}>
                <shapeGeometry args={[fa.s]} />
                <M c="#FFFFFF" r={0.1} e="#FFF6D0" ei={0.6} op={0.55 * b} />
              </mesh>
            ) : null}
          </group>
        );
      })}
      {/* garis lipat faset (pusat ke ujung & lekuk) */}
      {titikBintang(R0 * 0.775, r0 * 0.775).map(([x, y], i) => {
        const L = Math.hypot(x, y);
        return (
          <mesh key={i} position={[x / 2, y / 2, ZM + 0.0145]} rotation={[0, 0, Math.atan2(y, x)]}>
            <boxGeometry args={[L, i % 2 ? 0.0018 : 0.0026, 0.0006]} />
            <M c={i % 2 ? nada(warna, -0.12) : '#FFF1C0'} r={0.4} op={0.8} />
          </mesh>
        );
      })}

      {/* bohlam marquee di tepi, menyala berkejaran */}
      {rentang(40).map((j) => {
        const [x, y] = titikKeliling(R0 * 0.915, r0 * 0.915, j / 40);
        if (tertutupPita(x, y)) return null;
        if (Math.abs(x) < 0.035 && y < -0.07) return null;
        const fase = (((j - f * 0.35) % 5) + 5) % 5;
        const nyala = fase < 2;
        return (
          <group key={j} position={[x, y, ZM]}>
            <mesh position={[0, 0, 0.003]} rotation={[PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.0075, 0.0082, 0.006, 16]} /><M c={KROM[j % 4]} r={0.25} m={0.7} />
            </mesh>
            <mesh position={[0, 0, 0.0062]} rotation={[PI / 2, 0, 0]}>
              <torusGeometry args={[0.0068, 0.0012, 6, 16]} /><M c={KROM[3]} r={0.3} m={0.7} />
            </mesh>
            <Bola p={[0, 0, 0.0085]} rad={0.0058} s={[1, 1, 1.15]} c={nyala ? '#FFF7D6' : '#D8C79A'} r={0.12}
              e={nyala ? '#FFE08A' : undefined} ei={malam ? 2.4 : 1.3} op={0.95} />
            <Bola p={[-0.0018, 0.0018, 0.0128]} rad={0.0016} c="#FFFFFF" r={0.05} />
          </group>
        );
      })}

      {/* emblem bintang kecil di lengan atas */}
      <group position={[0, 0.118, ZM + 0.0145]}>
        <mesh position={[0.001, -0.0015, -0.001]}>
          <extrudeGeometry args={[SH_EMBLEM, OP_EMBLEM]} /><M c={KUNINGAN[1]} r={0.4} m={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.0015]} scale={0.82}>
          <extrudeGeometry args={[SH_EMBLEM, OP_EMBLEM]} /><M c="#FFE39A" r={0.25} m={0.3} e="#FFD36A" ei={0.15} />
        </mesh>
      </group>
      {/* kancing hias di lengan bawah */}
      {[PI / 2 + (3 * 2 * PI) / 5, PI / 2 + (2 * 2 * PI) / 5].map((a, k) => (
        <group key={k} position={[0.12 * Math.cos(a), 0.12 * Math.sin(a), ZM + 0.0145]}>
          <mesh rotation={[PI / 2, 0, 0]}><cylinderGeometry args={[0.011, 0.012, 0.003, 24]} /><M c={KUNINGAN[2]} r={0.35} m={0.5} /></mesh>
          <Bola p={[0, 0, 0.002]} rad={0.008} s={[1, 1, 0.55]} c="#FFE7A8" r={0.25} m={0.3} />
        </group>
      ))}

      {/* bekas gores & cat aus di pinggir muka */}
      {rentang(16).map((k) => {
        const [x, y] = titikKeliling(R0 * (0.95 + acak(k + 3) * 0.03), r0 * (0.95 + acak(k + 3) * 0.03), acak(k * 3 + 1));
        if (tertutupPita(x, y)) return null;
        return (
          <Kotak key={k} p={[x, y, ZM + 0.0004]} s={[0.006 + acak(k + 7) * 0.014, 0.0012 + acak(k) * 0.0012, 0.0006]}
            rot={[0, 0, acak(k + 11) * PI]} c={k % 4 === 0 ? '#7A5A2E' : nada(warna, -0.15)} op={0.55} />
        );
      })}
      {/* cat terkelupas kecil di ujung bawah kanan */}
      <mesh position={[0.118, -0.152, ZM + 0.0004]}><circleGeometry args={[0.0055, 12]} /><M c="#8A8F96" r={0.4} m={0.6} /></mesh>

      <Pita f={f} malam={malam} />
      <Kilatan f={f + geser * 23} malam={malam} />
    </group>
  );
};

/* pita merah melengkung + huruf BONUS */
const Pita = ({ f, malam }) => {
  const { hw, yb, yt, z } = PITA;
  const ym = (yb + yt) / 2;
  return (
    <group>
      {/* ekor pita berlekuk-V di belakang */}
      {SH_EKOR.map((s, k) => (
        <mesh key={k} position={[0, 0, ZM + 0.017]}>
          <extrudeGeometry args={[s, OP_EKOR]} /><M c={MERAH[1]} r={0.55} />
        </mesh>
      ))}
      {/* lipatan pita (sambungan ekor ke depan) */}
      {[-1, 1].map((k) => (
        <group key={k}>
          <Kotak p={[k * (hw - 0.004), ym - 0.012, z - 0.002]} s={[0.014, yt - yb - 0.004, 0.006]} rot={[0, k * 0.5, 0]} c={MERAH[3]} r={0.6} />
          {/* garis lipat ekor */}
          <Kotak p={[k * 0.205, ym - 0.024, ZM + 0.0225]} s={[0.0015, yt - yb - 0.01, 0.0006]} c={MERAH[3]} r={0.6} />
        </group>
      ))}
      {/* badan pita depan */}
      <mesh position={[0, 0, z]}>
        <extrudeGeometry args={[SH_PITA, OP_PITA]} /><M c={MERAH[0]} r={0.45} m={0.05} />
      </mesh>
      {/* jahitan tepi atas & bawah */}
      {rentang(23).map((i) => {
        const x = -hw + 0.012 + i * 0.0152;
        const kemiringan = Math.atan(-2 * PITA.ar * x / (hw * hw));
        return (
          <group key={i}>
            <Kotak p={[x, yb + 0.0065 + angkat(x), z + 0.0068]} s={[0.008, 0.0014, 0.0006]} rot={[0, 0, kemiringan]} c={MERAH[4]} r={0.7} />
            <Kotak p={[x, yt - 0.0065 + angkat(x), z + 0.0068]} s={[0.008, 0.0014, 0.0006]} rot={[0, 0, kemiringan]} c={MERAH[4]} r={0.7} />
          </group>
        );
      })}
      {/* kilau tipis di bagian atas pita */}
      {rentang(9).map((i) => {
        const x = -0.14 + i * 0.035;
        return (
          <Kotak key={i} p={[x, yt - 0.016 + angkat(x), z + 0.0067]} s={[0.034, 0.005, 0.0004]}
            rot={[0, 0, Math.atan(-2 * PITA.ar * x / (hw * hw))]} c="#FFFFFF" op={0.13} />
        );
      })}
      {/* huruf timbul BONUS */}
      {SUSUN.map(({ ch, x, i }) => {
        const L = HURUF[ch];
        const xc = x + L.w / 2;
        const rot = Math.atan(-2 * PITA.ar * xc / (hw * hw));
        const angguk = Math.sin(f / 10 - i * 0.9) * 0.0015;
        return (
          <group key={i} position={[xc, ym - HT / 2 + angkat(xc) + angguk, z + 0.007]} rotation={[0, 0, rot]}>
            {/* bayangan huruf */}
            <mesh position={[-L.w / 2 + 0.0022, -0.003, 0]}>
              <extrudeGeometry args={[L.s, OP_HURUF]} /><M c={MERAH[3]} r={0.6} />
            </mesh>
            {/* huruf putih */}
            <mesh position={[-L.w / 2, 0, 0.0022]}>
              <extrudeGeometry args={[L.s, OP_HURUF]} />
              <M c={PUTIH[i % 2]} r={0.28} e={malam ? '#FFFFFF' : undefined} ei={0.6} />
            </mesh>
            {/* kilau kecil di pucuk huruf */}
            <Kotak p={[-L.w / 2 + 0.008, HT - 0.006, 0.0085]} s={[0.008, 0.0022, 0.0005]} c="#FFFFFF" op={0.85} />
          </group>
        );
      })}
    </group>
  );
};

/* kilatan bintang 4 sudut di ujung-ujung lengan */
const Kilatan = ({ f, malam }) => (
  <group>
    {rentang(5).map((k) => {
      const v = Math.max(0, Math.sin(f / 8 + k * 2.3));
      const s = v ** 5;
      if (s < 0.03) return null;
      const a = PI / 2 + (k * 2 * PI) / 5;
      return (
        <group key={k} position={[0.236 * Math.cos(a), 0.236 * Math.sin(a), ZM + 0.012]} scale={s} rotation={[0, 0, f / 25 + k]}>
          <Kotak p={[0, 0, 0]} s={[0.08, 0.005, 0.002]} c="#FFFFFF" e="#FFF6CC" ei={malam ? 2 : 1.2} />
          <Kotak p={[0, 0, 0]} s={[0.005, 0.08, 0.002]} c="#FFFFFF" e="#FFF6CC" ei={malam ? 2 : 1.2} />
          <Kotak p={[0, 0, 0]} s={[0.03, 0.003, 0.002]} rot={[0, 0, PI / 4]} c="#FFFFFF" e="#FFF6CC" ei={1} />
          <Kotak p={[0, 0, 0]} s={[0.03, 0.003, 0.002]} rot={[0, 0, -PI / 4]} c="#FFFFFF" e="#FFF6CC" ei={1} />
          <Bola p={[0, 0, 0]} rad={0.007} c="#FFFFFF" e="#FFFBEA" ei={1.5} />
        </group>
      );
    })}
  </group>
);

/* ================================================================== */
/*                       DUDUKAN MEJA PUTAR                           */
/* ================================================================== */
const PROFIL_ALAS = [
  [0, 0.008], [0.134, 0.008], [0.14, 0.012], [0.141, 0.02], [0.139, 0.024], [0.13, 0.068], [0.127, 0.074], [0.12, 0.078], [0, 0.078],
].map(([x, y]) => new THREE.Vector2(x, y));

const Alas = ({ f, malam }) => {
  const kedip = Math.floor(f / 15) % 2 === 0;
  return (
    <group>
      {/* rumah motor hasil bubut */}
      <mesh><latheGeometry args={[PROFIL_ALAS, 72]} /><M c={HITAM[0]} r={0.48} m={0.25} /></mesh>
      {/* cincin krom bawah & atas */}
      <mesh position={[0, 0.02, 0]} rotation={[PI / 2, 0, 0]}><torusGeometry args={[0.1405, 0.003, 8, 72]} /><M c={KROM[0]} r={0.2} m={0.8} /></mesh>
      <mesh position={[0, 0.0745, 0]} rotation={[PI / 2, 0, 0]}><torusGeometry args={[0.1255, 0.0028, 8, 72]} /><M c={KROM[1]} r={0.2} m={0.8} /></mesh>
      {/* kaki karet */}
      {rentang(4).map((k) => {
        const a = PI / 4 + (k * PI) / 2;
        return <Silinder key={k} p={[0.1 * Math.cos(a), 0.004, 0.1 * Math.sin(a)]} a={[0.017, 0.019, 0.008]} c={KARET[k % 3]} r={0.95} />;
      })}
      {/* kisi ventilasi di sisi belakang */}
      {rentang(20).map((k) => {
        const a = PI * 0.62 + (k / 19) * PI * 0.76;
        return (
          <group key={k} rotation={[0, a, 0]}>
            <Kotak p={[0.1355, 0.046, 0]} s={[0.004, 0.026, 0.008]} rot={[0, 0, 0.2]} c={HITAM[2]} r={0.9} />
          </group>
        );
      })}
      {/* sekrup di bahu atas */}
      {rentang(6).map((k) => {
        const a = (k * PI) / 3 + 0.3;
        return <Silinder key={k} p={[0.115 * Math.cos(a), 0.0785, 0.115 * Math.sin(a)]} a={[0.0045, 0.0045, 0.002]} c={KROM[k % 4]} r={0.3} m={0.7} seg={12} />;
      })}
      {/* panel kendali di depan (+X) */}
      <group rotation={[0, 0, 0]}>
        {/* pelat merek fiktif "ORBITA" */}
        <group position={[0.1352, 0.045, 0]} rotation={[0, 0, 0.2]}>
          <Kotak p={[0, 0, 0]} s={[0.003, 0.02, 0.075]} c={KROM[2]} r={0.25} m={0.7} />
          {rentang(6).map((k) => (
            <Kotak key={k} p={[0.0018, 0.001, -0.026 + k * 0.0105]} s={[0.001, 0.009, 0.0065]} c={HITAM[1]} r={0.6} />
          ))}
          <Kotak p={[0.0018, -0.007, 0]} s={[0.001, 0.0015, 0.06]} c="#E2A72E" r={0.6} />
        </group>
        {/* kenop kecepatan */}
        <group rotation={[0, -0.55, 0]}>
          <group position={[0.136, 0.044, 0]} rotation={[0, 0, 0.2]}>
            <Silinder p={[0.006, 0, 0]} a={[0.011, 0.012, 0.012]} rot={[0, 0, PI / 2]} c={HITAM[3]} r={0.5} seg={20} />
            <Kotak p={[0.0125, 0.004, 0]} s={[0.001, 0.008, 0.002]} c="#F2F2F2" />
            {rentang(5).map((k) => (
              <Kotak key={k} p={[0.0005, 0, 0]} s={[0.001, 0.003, 0.0012]} rot={[(k - 2) * 0.5, 0, 0]} c="#BFC4C9" />
            ))}
          </group>
        </group>
        {/* sakelar ayun + LED */}
        <group rotation={[0, 0.55, 0]}>
          <group position={[0.136, 0.044, 0]} rotation={[0, 0, 0.2]}>
            <Kotak p={[0, 0, 0]} s={[0.004, 0.022, 0.016]} c={HITAM[2]} r={0.8} />
            <Kotak p={[0.003, 0.003, 0]} s={[0.004, 0.014, 0.011]} rot={[0, 0, -0.25]} c="#D62828" r={0.5} />
            <Bola p={[0.002, -0.016, 0]} rad={0.0035} c={kedip ? '#5CFF7A' : '#1D5B29'} r={0.2}
              e={kedip ? '#3CFF64' : undefined} ei={malam ? 2.5 : 1.5} />
          </group>
        </group>
      </group>
      {/* kabel daya keluar di belakang, menjalar di lantai sampai steker */}
      <mesh>
        <tubeGeometry args={[new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.136, 0.018, 0.0), new THREE.Vector3(-0.16, 0.008, 0.005), new THREE.Vector3(-0.22, 0.005, 0.04),
          new THREE.Vector3(-0.34, 0.005, 0.02), new THREE.Vector3(-0.44, 0.005, -0.06), new THREE.Vector3(-0.52, 0.005, -0.08),
        ]), 80, 0.004, 8, false]} />
        <M c={KARET[0]} r={0.6} />
      </mesh>
      <Silinder p={[-0.138, 0.018, 0]} a={[0.007, 0.009, 0.012]} rot={[0, 0, PI / 2]} c={HITAM[3]} r={0.7} seg={16} />
      <group position={[-0.545, 0.011, -0.088]} rotation={[0, 0.25, 0]}>
        <Kotak p={[0, 0, 0]} s={[0.045, 0.022, 0.032]} c="#2B2E33" r={0.7} />
        <Kotak p={[0.004, 0.0115, 0]} s={[0.02, 0.001, 0.02]} c="#3A3E44" r={0.7} />
        {[-0.008, 0.008].map((z, k) => <Silinder key={k} p={[-0.03, 0, z]} a={[0.0025, 0.0025, 0.018]} rot={[0, 0, PI / 2]} c={KROM[1]} r={0.3} m={0.7} seg={10} />)}
      </group>
    </group>
  );
};

/* piringan berputar + hub + batang (ikut berputar bersama bintang) */
const Piringan = () => (
  <group>
    <Silinder p={[0, 0.083, 0]} a={[0.108, 0.11, 0.01]} c={HITAM[3]} r={0.85} seg={64} />
    {[0.045, 0.065, 0.085, 0.1].map((rr, k) => (
      <mesh key={k} position={[0, 0.0881, 0]} rotation={[PI / 2, 0, 0]}>
        <torusGeometry args={[rr, 0.0012, 4, 64]} /><M c={HITAM[2]} r={0.95} />
      </mesh>
    ))}
    {/* titik penanda & tonjolan karet (memperlihatkan putaran) */}
    <Silinder p={[0.093, 0.0885, 0]} a={[0.005, 0.005, 0.002]} c="#F2F2F2" r={0.6} seg={16} />
    {rentang(8).map((k) => {
      const a = (k * PI) / 4 + 0.2;
      return <Bola key={k} p={[0.075 * Math.cos(a), 0.088, 0.075 * Math.sin(a)]} rad={0.004} s={[1, 0.5, 1]} c={KARET[1]} r={0.9} />;
    })}
    {/* hub krom */}
    <Silinder p={[0, 0.095, 0]} a={[0.024, 0.027, 0.014]} c={KROM[1]} r={0.2} m={0.8} seg={40} />
    <Silinder p={[0, 0.113, 0]} a={[0.015, 0.015, 0.022]} c={KROM[0]} r={0.2} m={0.8} seg={32} />
    <Silinder p={[0.016, 0.114, 0]} a={[0.0035, 0.0035, 0.006]} rot={[0, 0, PI / 2]} c={HITAM[2]} r={0.6} seg={8} />
    {/* batang krom */}
    <Silinder p={[0, 0.2, 0]} a={[0.0085, 0.0085, 0.2]} c={KROM[2]} r={0.15} m={0.85} seg={24} />
    {/* kilau memanjang di batang */}
    <Kotak p={[0.004, 0.2, 0.007]} s={[0.002, 0.18, 0.001]} c="#FFFFFF" op={0.35} />
  </group>
);

/* bintang-bintang kecil berkelip mengitari papan */
const Percikan = ({ f, malam }) => (
  <group>
    {rentang(6).map((i) => {
      const a = (i * PI) / 3 + f * 0.012;
      const rad = 0.33 + 0.02 * Math.sin(i * 2.1);
      const y = YC + 0.16 * Math.sin(i * 1.7 + 0.4) + 0.02 * Math.sin(f / 18 + i);
      const k = 0.5 + 0.5 * Math.sin(f / 6 + i * 2.1);
      const s = 0.4 + 0.8 * k * k;
      return (
        <group key={i} position={[rad * Math.cos(a), y, rad * Math.sin(a)]} rotation={[0, f / 20 + i, Math.sin(f / 15 + i) * 0.4]} scale={s}>
          <mesh position={[0, 0, -0.002]}>
            <extrudeGeometry args={[SH_MINI, OP_MINI]} />
            <M c={i % 2 ? '#FFE08A' : '#FFD45E'} r={0.3} m={0.2} e="#FFC93D" ei={(malam ? 1.2 : 0.4) + 0.6 * k} />
          </mesh>
        </group>
      );
    })}
  </group>
);

/* ================================================================== */
export default function IkonBintangBonus(props) {
  const f = props.frame || 0;
  const fps = props.fps || 30;
  const malam = !!props.malam;
  const warna = rapikan(props.warna) || KUNING0;
  const putar = PI / 2 + (f / fps) * ((2 * PI) / 10);   // satu putaran per 10 detik; muka menghadap +X di frame 0

  return (
    <group>
      {/* ===== dudukan (diam) ===== */}
      <Alas f={f} malam={malam} />

      {/* ===== bagian berputar ===== */}
      <group rotation={[0, putar, 0]}>
        <Piringan />
        <group position={[0, YC, 0]}>
          <Badan warna={warna} />
          <Penjepit />
          {/* muka depan */}
          <Muka warna={warna} f={f} fps={fps} malam={malam} />
          {/* muka belakang (diputar 180° agar tulisan tetap terbaca) */}
          <group rotation={[0, PI, 0]}>
            <Muka warna={warna} f={f + 7} fps={fps} malam={malam} geser={1} />
          </group>
        </group>
      </group>

      {/* ===== kilau di sekitar ===== */}
      <Percikan f={f} malam={malam} />
      {malam ? <pointLight position={[0.5, YC, 0]} intensity={0.9} distance={2.5} color="#FFE3A0" /> : null}
    </group>
  );
}
