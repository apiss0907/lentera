import React from 'react';
import * as THREE from 'three';

/*
 * Ikon "tombol FOLLOW": papan nama menyala dua muka (double-sided lightbox) berbentuk pil, digantung di antara dua tiang baja.
 *
 * Acuan benda nyata:
 *  - tanda lightbox akrilik trotoar / toko / panggung acara: rumah (housing) aluminium grafit ±14 cm tebal, list krom di tepi
 *    tiap muka, muka akrilik berwarna dengan garis tepi putih timbul, huruf timbul (channel letter) putih ±20 cm,
 *    ikon hati kuning timbul, deretan titik LED di tepi yang menyala berkejaran. Kedua muka sama sehingga terbaca dari dua arah.
 *  - pinggiran rumah: kisi ventilasi di atas, lubang buangan air di bawah, sekrup keliling di list, kelenjar kabel,
 *    pelat label pabrik (merek fiktif "LUMIKA SIGN"), braket engsel di kedua ujung.
 *  - dudukan: dua tiang pipa baja Ø5 cm, pelat flens berbaut + pelat penguat, kaki kanal panjang dengan kaki karet penyetel,
 *    palang penguat bawah, kotak daya dengan sakelar & lampu indikator, kabel diikat cable-tie, pita peringatan kuning-hitam.
 *
 * Arah: muka utama menghadap +X (depan benda), muka kedua menghadap -X. Hadap "depan" → tulisan menghadap kamera.
 * Gerak (dari props.frame): seluruh papan berdenyut membesar-mengecil (degup "lub-dub"), hati berdegup lebih kuat,
 * cincin denyut putih melebar & memudar, LED tepi berkejaran, hati-hati kecil naik melayang, kilau berkelip,
 * huruf sedikit bergelombang, lampu indikator kotak daya berkedip.
 * props.warna (opsional) mengganti warna muka tombol (bawaan biru).
 */
export const meta = {
  nama: 'ikon_tombol_follow',
  jenis: 'properti',
  keterangan: 'tombol pil biru bergaris putih bertuliskan FOLLOW dengan ikon hati kuning (papan lightbox dua muka di dudukan baja), berdenyut membesar-mengecil',
  ukuran: 1.9,
};

/* ================= ukuran (meter) ================= */
const W = 1.6;          // lebar muka pil
const H = 0.54;         // tinggi muka pil
const YC = 1.22;        // tinggi pusat papan dari lantai
const RW = W + 0.04;    // lebar rumah
const RH = H + 0.04;    // tinggi rumah
const RD = 0.1;         // tebal rumah (tanpa bevel)
const ZM = 0.075;       // jarak muka dari bidang tengah
const XT = 0.94;        // posisi tiang (±x)
const RT = 0.026;       // jari-jari tiang
const YTOP = YC + 0.2;  // puncak tiang

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const rentang = (n) => Array.from({ length: n }, (_, i) => i);
const PI = Math.PI;

/* ================= nada warna ================= */
const BIRU0 = '#1E5FD9';
const KUNING = ['#FFD23F', '#FFC928', '#FFDD66', '#F5B800', '#FFE58A'];
const JINGGA = ['#E08A00', '#C97800', '#F09A10'];
const PUTIH = ['#FFFFFF', '#F4F6F8', '#E9EDF1', '#DDE3E8'];
const RUMAH = ['#59616B', '#646D78', '#4C535C', '#727B86', '#3E444C'];
const KROM = ['#E9ECEF', '#D2D7DC', '#F7F8F9', '#B9BFC5'];
const BAJA = ['#6E7680', '#7B848E', '#626A73', '#8A929C', '#565D66'];
const KARET = ['#1F1F1F', '#2A2A2A', '#333333'];
const KABEL = ['#15171A', '#202328'];

const NAMA_WARNA = { biru: '#1E5FD9', blue: '#1E5FD9', merah: '#E0283E', red: '#E0283E', hijau: '#169A6B', green: '#169A6B', ungu: '#7B3FD1', hitam: '#22262C', pink: '#E8457F', oranye: '#F06A1D' };
const rapikan = (w) => (w ? NAMA_WARNA[String(w).toLowerCase()] || w : null);
const nada = (hex, dl, ds = 0) => '#' + new THREE.Color(hex).offsetHSL(0, ds, dl).getHexString();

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

/* ---------- pil (stadion) ---------- */
const jalurStadion = (P, w, h) => {
  const r = h / 2, a = Math.max(0, (w - h) / 2);
  const s = new P();
  s.moveTo(-a, -r);
  s.lineTo(a, -r);
  s.absarc(a, 0, r, -PI / 2, PI / 2, false);
  s.lineTo(-a, r);
  s.absarc(-a, 0, r, PI / 2, PI * 1.5, false);
  return s;
};
const stadion = (w, h) => jalurStadion(THREE.Shape, w, h);
const cincinStadion = (wo, ho, wi, hi) => { const s = stadion(wo, ho); s.holes.push(jalurStadion(THREE.Path, wi, hi)); return s; };

/* titik di keliling pil berdasarkan panjang busur (u 0..1, mulai kiri-bawah, berlawanan jarum jam) */
const titikStadion = (w, h, u) => {
  const r = h / 2, a = (w - h) / 2;
  const L = 4 * a + 2 * PI * r;
  let d = (((u % 1) + 1) % 1) * L;
  if (d < 2 * a) return [-a + d, -r];
  d -= 2 * a;
  if (d < PI * r) { const t = -PI / 2 + d / r; return [a + r * Math.cos(t), r * Math.sin(t)]; }
  d -= PI * r;
  if (d < 2 * a) return [a - d, r];
  d -= 2 * a;
  const t = PI / 2 + d / r; return [-a + r * Math.cos(t), r * Math.sin(t)];
};
const kurvaStadion = (w, h, z, n = 120) => new THREE.CatmullRomCurve3(
  rentang(n).map((i) => { const [x, y] = titikStadion(w, h, i / n); return new THREE.Vector3(x, y, z); }), true, 'centripetal');

/* ---------- hati ---------- */
const bentukHati = (lebar) => {
  const k = lebar / 22;
  const P = (x, y) => [(x - 5) * k, (9.5 - y) * k];
  const s = new THREE.Shape();
  s.moveTo(...P(5, 5));
  s.bezierCurveTo(...P(5, 5), ...P(4, 0), ...P(0, 0));
  s.bezierCurveTo(...P(-6, 0), ...P(-6, 7), ...P(-6, 7));
  s.bezierCurveTo(...P(-6, 11), ...P(-3, 15.4), ...P(5, 19));
  s.bezierCurveTo(...P(12, 15.4), ...P(16, 11), ...P(16, 7));
  s.bezierCurveTo(...P(16, 7), ...P(16, 0), ...P(10, 0));
  s.bezierCurveTo(...P(7, 0), ...P(5, 5), ...P(5, 5));
  return s;
};

/* ---------- huruf timbul F O L W ---------- */
const HT = 0.2;    // tinggi huruf
const TB = 0.044;  // tebal goresan
const poligon = (pts) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach((p) => s.lineTo(p[0], p[1])); s.closePath(); return s; };
const HURUF = {
  F: {
    w: 0.12,
    s: poligon([[0, 0], [TB, 0], [TB, HT * 0.42], [0.105, HT * 0.42], [0.105, HT * 0.42 + TB * 0.9], [TB, HT * 0.42 + TB * 0.9],
      [TB, HT - TB], [0.12, HT - TB], [0.12, HT], [0, HT]]),
  },
  O: {
    w: 0.14,
    s: (() => {
      const s = new THREE.Shape(); s.absellipse(0.07, HT / 2, 0.07, HT / 2, 0, PI * 2, false, 0);
      const h = new THREE.Path(); h.absellipse(0.07, HT / 2, 0.07 - TB * 0.95, HT / 2 - TB * 0.95, 0, PI * 2, true, 0);
      s.holes.push(h); return s;
    })(),
  },
  L: { w: 0.11, s: poligon([[0, 0], [0.11, 0], [0.11, TB], [TB, TB], [TB, HT], [0, HT]]) },
  W: {
    w: 0.17,
    s: poligon([[0, HT], [0.04, HT], [0.052, 0.065], [0.072, 0.15], [0.098, 0.15], [0.118, 0.065], [0.13, HT], [0.17, HT],
      [0.132, 0], [0.1, 0], [0.085, 0.075], [0.07, 0], [0.038, 0]]),
  },
};
const TEKS = 'FOLLOW';
const SELA = 0.022;
const X_TEKS = -0.29;
const susunTeks = (() => {
  let x = X_TEKS; const out = [];
  TEKS.split('').forEach((ch, i) => { out.push({ ch, x, i }); x += HURUF[ch].w + SELA; });
  return out;
})();

/* ================= geometri tetap (dibuat sekali) ================= */
const SH_RUMAH = stadion(RW, RH);
const SH_MUKA = stadion(W, H);
const SH_LIS = cincinStadion(W + 0.07, H + 0.07, W - 0.02, H - 0.02);
const SH_PANEL = stadion(W - 0.13, H - 0.13);
const SH_KILAU = stadion(1.18, 0.1);
const SH_PITA_BAWAH = stadion(1.2, 0.08);
const SH_HATI = bentukHati(0.25);
const SH_HATI_TEPI = bentukHati(0.295);
const SH_HATI_KECIL = bentukHati(0.1);

const OP_RUMAH = { depth: RD, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 5, curveSegments: 48 };
const OP_MUKA = { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 5, curveSegments: 48 };
const OP_LIS = { depth: 0.02, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 3, curveSegments: 48 };
const OP_PANEL = { depth: 0.006, bevelEnabled: false, curveSegments: 48 };
const OP_HURUF = { depth: 0.018, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.0045, bevelSegments: 3, curveSegments: 24 };
const OP_HATI = { depth: 0.03, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.01, bevelSegments: 6, curveSegments: 40 };
const OP_HATI_TEPI = { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 40 };
const OP_HATI_KECIL = { depth: 0.014, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 4, curveSegments: 24 };

const GARIS_PUTIH = kurvaStadion(W - 0.09, H - 0.09, 0.016);
const GARIS_TIPIS = kurvaStadion(W - 0.16, H - 0.16, 0.017);
const ALUR_RUMAH = kurvaStadion(RW + 0.022, RH + 0.022, 0, 120);
const CINCIN_DENYUT = kurvaStadion(RW + 0.05, RH + 0.05, 0);

/* kabel daya: dari kelenjar di bawah rumah (ujung kanan) ke tiang kanan, turun ke kotak daya di kaki */
const KABEL_DAYA = new THREE.CatmullRomCurve3([
  [0.62, YC - RH / 2 - 0.03, 0.0], [0.66, YC - RH / 2 - 0.1, 0.02], [0.78, YC - 0.5, 0.045], [0.9, YC - 0.6, 0.048],
  [0.912, 0.8, 0.034], [0.912, 0.5, 0.034], [0.91, 0.22, 0.04], [0.915, 0.14, 0.08], [0.93, 0.115, 0.12],
].map((p) => new THREE.Vector3(...p)), false, 'centripetal');

/* ================= detak (lub-dub) ================= */
const benjol = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
const detak = (f, fps) => {
  const per = fps * 1.0;                       // satu degup per detik
  const t = (((f % per) + per) % per) / per;
  return { t, d: benjol(t, 0.12, 0.07) + 0.65 * benjol(t, 0.34, 0.07) };
};

/* ================================================================== */
/*                           BAGIAN KEPALA                            */
/* ================================================================== */

/* rumah aluminium grafit + alur + detail pinggiran */
const Rumah = ({ f }) => {
  const yAtas = RH / 2 + 0.012;
  const yBawah = -RH / 2 - 0.012;
  const aLurus = (RW - RH) / 2;
  return (
    <group>
      <mesh position={[0, 0, -RD / 2]}>
        <extrudeGeometry args={[SH_RUMAH, OP_RUMAH]} />
        <M c={RUMAH[0]} r={0.42} m={0.35} />
      </mesh>
      {/* alur sambungan di pinggiran */}
      {[-0.03, 0, 0.03].map((z, k) => (
        <mesh key={k} position={[0, 0, z]}>
          <tubeGeometry args={[ALUR_RUMAH, 200, k === 1 ? 0.0035 : 0.002, 6, true]} />
          <M c={k === 1 ? RUMAH[4] : RUMAH[3]} r={0.6} m={0.3} />
        </mesh>
      ))}

      {/* kisi ventilasi di atas */}
      {[-0.32, 0.32].map((xv, g) => (
        <group key={g} position={[xv, yAtas, 0]}>
          <Kotak p={[0, 0.001, 0]} s={[0.26, 0.004, 0.07]} c={RUMAH[3]} r={0.5} m={0.4} />
          {rentang(9).map((k) => (
            <group key={k} position={[-0.112 + k * 0.028, 0.003, 0]}>
              <Kotak p={[0, 0, 0]} s={[0.012, 0.003, 0.052]} c="#15181c" r={0.9} />
              <Kotak p={[0.008, 0.002, 0]} s={[0.004, 0.004, 0.054]} c={RUMAH[1]} r={0.5} m={0.4} />
            </group>
          ))}
          {[[-0.12, -0.027], [0.12, -0.027], [-0.12, 0.027], [0.12, 0.027]].map(([sx, sz], k) => (
            <Silinder key={k} p={[sx, 0.004, sz]} a={[0.0045, 0.0045, 0.003]} c={KROM[k % 4]} r={0.3} m={0.6} seg={12} />
          ))}
        </group>
      ))}
      {/* pelat label pabrik di atas tengah (merek fiktif) */}
      <group position={[0, yAtas + 0.002, 0]}>
        <Kotak p={[0, 0, 0]} s={[0.2, 0.003, 0.06]} c={KROM[1]} r={0.3} m={0.6} />
        <Kotak p={[-0.075, 0.002, 0]} s={[0.028, 0.002, 0.028]} c={BIRU0} r={0.6} />
        <Kotak p={[-0.075, 0.003, 0]} s={[0.011, 0.002, 0.011]} c={KUNING[0]} r={0.6} />
        {rentang(8).map((k) => (
          <Kotak key={k} p={[-0.045 + k * 0.016, 0.002, -0.01]} s={[0.011, 0.002, 0.014]} c="#2a2d33" />
        ))}
        {rentang(22).map((k) => (
          <Kotak key={k} p={[-0.045 + k * 0.006, 0.002, 0.016]} s={[0.0015 + acak(k + 40) * 0.0025, 0.002, 0.012]} c="#1b1d21" />
        ))}
        {[-0.092, 0.092].map((rx, k) => <Bola key={k} p={[rx, 0.002, 0]} rad={0.004} s={[1, 0.6, 1]} c={KROM[2]} r={0.3} m={0.6} />)}
      </group>

      {/* lubang buangan air & kelenjar kabel di bawah */}
      {[-0.45, -0.15, 0.15].map((xd, k) => (
        <Silinder key={k} p={[xd, yBawah - 0.001, 0]} a={[0.008, 0.008, 0.003]} c="#101215" r={0.9} seg={16} />
      ))}
      <group position={[0.62, yBawah, 0]}>
        <Silinder p={[0, -0.008, 0]} a={[0.018, 0.018, 0.014]} c={RUMAH[2]} r={0.5} m={0.4} seg={6} />
        <Silinder p={[0, -0.022, 0]} a={[0.011, 0.014, 0.016]} c={KARET[1]} r={0.8} seg={20} />
      </group>

      {/* noda debu & goresan halus di pinggiran atas */}
      {rentang(7).map((k) => (
        <Kotak key={k} p={[-aLurus + acak(k + 9) * 2 * aLurus, yAtas + 0.0005, -0.05 + acak(k + 19) * 0.1]}
          s={[0.03 + acak(k) * 0.07, 0.0008, 0.0015]} rot={[0, (acak(k + 2) - 0.5) * 0.5, 0]} c={RUMAH[4]} op={0.7} />
      ))}

      {/* braket engsel di kedua ujung (menyambung ke lengan tiang) */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * (RW / 2 + 0.006), 0, 0]}>
          {[-0.12, 0.12].map((yb, k) => (
            <group key={k} position={[0, yb, 0]}>
              <Kotak p={[sx * -0.008, 0, 0]} s={[0.035, 0.07, 0.07]} c={BAJA[1]} r={0.4} m={0.5} />
              <Silinder p={[sx * 0.008, 0, 0]} a={[0.016, 0.016, 0.074]} rot={[PI / 2, 0, 0]} c={BAJA[3]} r={0.35} m={0.55} seg={20} />
              <Silinder p={[sx * 0.008, 0, 0]} a={[0.006, 0.006, 0.084]} rot={[PI / 2, 0, 0]} c={KROM[0]} r={0.25} m={0.6} seg={12} />
            </group>
          ))}
        </group>
      ))}
    </group>
  );
};

/* satu muka: lis krom, akrilik berwarna, garis putih, LED, hati, huruf */
const Muka = ({ warna, f, d, malam, geser = 0 }) => {
  const c0 = warna;
  return (
    <group position={[0, 0, ZM]}>
      {/* lis krom di tepi */}
      <mesh position={[0, 0, -0.03]}>
        <extrudeGeometry args={[SH_LIS, OP_LIS]} />
        <M c={KROM[1]} r={0.22} m={0.6} />
      </mesh>
      {/* sekrup di lis */}
      {rentang(24).map((i) => {
        const [x, y] = titikStadion(W + 0.035, H + 0.035, (i + 0.5) / 24);
        return (
          <group key={i} position={[x, y, -0.004]}>
            <Silinder p={[0, 0, 0]} a={[0.0065, 0.0065, 0.004]} rot={[PI / 2, 0, 0]} c={KROM[(i + 2) % 4]} r={0.25} m={0.6} seg={16} />
            <Kotak p={[0, 0, 0.0022]} s={[0.009, 0.0018, 0.001]} rot={[0, 0, acak(i) * PI]} c="#4a4f56" />
          </group>
        );
      })}

      {/* badan akrilik */}
      <mesh position={[0, 0, -0.04]}>
        <extrudeGeometry args={[SH_MUKA, OP_MUKA]} />
        <M c={c0} r={0.3} m={0.05} e={malam ? c0 : undefined} ei={0.3} />
      </mesh>
      {/* panel dalam sedikit lebih terang */}
      <mesh position={[0, 0, 0.01]}>
        <extrudeGeometry args={[SH_PANEL, OP_PANEL]} />
        <M c={nada(c0, 0.06)} r={0.26} e={malam ? c0 : undefined} ei={0.4} />
      </mesh>
      {/* gradasi: pita bawah lebih gelap */}
      <mesh position={[0, -0.155, 0.0165]}>
        <shapeGeometry args={[SH_PITA_BAWAH, 32]} />
        <M c={nada(c0, -0.1)} r={0.4} op={0.6} />
      </mesh>
      {/* kilau mengilap atas */}
      <mesh position={[0, 0.165, 0.0172]}>
        <shapeGeometry args={[SH_KILAU, 32]} />
        <M c="#ffffff" r={0.1} op={0.22} />
      </mesh>
      {/* garis pantul diagonal bergeser pelan */}
      {rentang(3).map((k) => {
        const x = -0.6 + (((f * 0.012 + geser) % 1.4) + k * 0.05);
        return (
          <mesh key={k} position={[x, 0.17, 0.0178]} rotation={[0, 0, 0.5]}>
            <boxGeometry args={[0.012 - k * 0.003, 0.06, 0.0005]} />
            <M c="#ffffff" op={0.4 - k * 0.1} />
          </mesh>
        );
      })}

      {/* GARIS TEPI PUTIH (ciri utama tombol) */}
      <mesh>
        <tubeGeometry args={[GARIS_PUTIH, 240, 0.016, 12, true]} />
        <M c={PUTIH[0]} r={0.3} e={malam ? '#ffffff' : undefined} ei={0.6} />
      </mesh>
      {/* garis dalam tipis */}
      <mesh>
        <tubeGeometry args={[GARIS_TIPIS, 240, 0.004, 8, true]} />
        <M c={nada(c0, 0.22)} r={0.4} />
      </mesh>

      {/* deretan LED di tepi (menyala berkejaran) */}
      {rentang(48).map((i) => {
        const [x, y] = titikStadion(W - 0.04, H - 0.04, i / 48);
        const fase = ((i - f * 0.45) % 6 + 6) % 6;
        const nyala = fase < 2;
        return (
          <group key={i} position={[x, y, 0.012]}>
            <mesh rotation={[PI / 2, 0, 0]}><cylinderGeometry args={[0.0085, 0.0085, 0.004, 16]} /><M c={KROM[3]} r={0.25} m={0.6} /></mesh>
            <Bola p={[0, 0, 0.004]} rad={0.0065} c={nyala ? '#FFF6D6' : '#BDB59A'} r={0.15}
              e={nyala ? '#FFE9A8' : undefined} ei={malam ? 2.2 : 1.4} />
          </group>
        );
      })}

      <Hati d={d} f={f} malam={malam} />
      <Teks warna={c0} f={f} malam={malam} />
    </group>
  );
};

/* huruf timbul FOLLOW */
const Teks = ({ warna, f, malam }) => (
  <group position={[0, -HT / 2 - 0.004, 0]}>
    {susunTeks.map(({ ch, x, i }) => {
      const L = HURUF[ch];
      const angguk = Math.sin(f / 9 - i * 0.8) * 0.004;   // huruf sedikit bergelombang
      return (
        <group key={i} position={[x, angguk, 0]}>
          {/* bayangan huruf (warna muka gelap) */}
          <mesh position={[0.007, -0.009, 0.019]}>
            <extrudeGeometry args={[L.s, OP_HURUF]} />
            <M c={nada(warna, -0.2)} r={0.5} />
          </mesh>
          {/* huruf putih */}
          <mesh position={[0, 0, 0.024]}>
            <extrudeGeometry args={[L.s, OP_HURUF]} />
            <M c={PUTIH[i % 2]} r={0.25} e={malam ? '#ffffff' : undefined} ei={0.7} />
          </mesh>
          {/* kilau kecil di pojok kiri atas huruf */}
          <mesh position={[0.014, HT - 0.012, 0.0475]}>
            <boxGeometry args={[0.014, 0.004, 0.001]} />
            <M c="#ffffff" op={0.8} />
          </mesh>
        </group>
      );
    })}
  </group>
);

/* ikon hati kuning (berdegup) */
const Hati = ({ d, f, malam }) => {
  const s = 1 + 0.16 * d;
  const kerlip = 0.5 + 0.5 * Math.sin(f / 4);
  return (
    <group position={[-0.49, 0.0, 0]}>
      {/* bayang lembut di bawah hati */}
      <mesh position={[0.006, -0.012, 0.0168]}>
        <circleGeometry args={[0.165, 40]} />
        <M c="#000000" op={0.12} />
      </mesh>
      <group scale={[s, s, 1 + 0.3 * d]}>
        {/* tepi jingga */}
        <mesh position={[0, -0.003, 0.02]}>
          <extrudeGeometry args={[SH_HATI_TEPI, OP_HATI_TEPI]} />
          <M c={JINGGA[0]} r={0.45} />
        </mesh>
        {/* badan hati kuning gembung */}
        <mesh position={[0, 0, 0.032]}>
          <extrudeGeometry args={[SH_HATI, OP_HATI]} />
          <M c={KUNING[0]} r={0.3} e={KUNING[3]} ei={(malam ? 0.6 : 0.15) + 0.35 * d} />
        </mesh>
        {/* kilau di lekuk kiri */}
        <Bola p={[-0.065, 0.05, 0.08]} rad={0.03} s={[1.2, 0.7, 0.25]} c="#FFFBEA" r={0.1} op={0.85} />
        <Bola p={[-0.03, 0.075, 0.079]} rad={0.008} s={[1, 1, 0.4]} c="#ffffff" r={0.1} />
        {/* gradasi oranye di ujung bawah */}
        <Bola p={[0.0, -0.06, 0.072]} rad={0.04} s={[1, 0.8, 0.25]} c={KUNING[3]} r={0.4} op={0.55} />
      </group>
      {/* kilau bintang kecil */}
      <group position={[0.12, 0.11, 0.07]} rotation={[0, 0, f / 20]} scale={0.6 + 0.6 * kerlip}>
        <Kotak p={[0, 0, 0]} s={[0.05, 0.007, 0.004]} c="#ffffff" e="#ffffff" ei={0.8} />
        <Kotak p={[0, 0, 0]} s={[0.007, 0.05, 0.004]} c="#ffffff" e="#ffffff" ei={0.8} />
      </group>
    </group>
  );
};

/* ================================================================== */
/*                         DUDUKAN (STATIS)                           */
/* ================================================================== */
const Tiang = ({ x, s }) => {
  const hT = YTOP - 0.075;
  const sisi = x > 0 ? 1 : -1;
  return (
    <group position={[x, 0, 0]}>
      {/* pipa tiang */}
      <Silinder p={[0, 0.075 + hT / 2, 0]} a={[RT, RT, hT]} c={BAJA[s]} r={0.35} m={0.5} seg={32} />
      {/* tutup kubah karet */}
      <mesh position={[0, YTOP, 0]}><sphereGeometry args={[RT * 1.1, 24, 12, 0, PI * 2, 0, PI / 2]} /><M c={KARET[0]} r={0.7} /></mesh>
      <Silinder p={[0, YTOP - 0.007, 0]} a={[RT * 1.12, RT * 1.12, 0.016]} c={KARET[1]} r={0.7} />
      {/* bekas aus / noda pada tiang */}
      {rentang(5).map((k) => (
        <Silinder key={k} p={[0, 0.3 + acak(k * 7 + s) * 0.8, 0]} a={[RT + 0.0006, RT + 0.0006, 0.01 + acak(k + 3) * 0.03]}
          c={BAJA[(k + 2) % 5]} r={0.55} m={0.45} seg={32} />
      ))}
      {/* stiker kecil "putih" (QC) di tiang */}
      <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[RT + 0.0008, RT + 0.0008, 0.03, 32, 1, true, -0.6, 1.2]} /><M c="#EDEAE0" r={0.8} /></mesh>
      {/* las melingkar di pangkal */}
      <mesh position={[0, 0.079, 0]} rotation={[PI / 2, 0, 0]}><torusGeometry args={[RT + 0.002, 0.004, 8, 32]} /><M c={BAJA[4]} r={0.8} m={0.4} /></mesh>
      {/* pelat flens + baut */}
      <Kotak p={[0, 0.07, 0]} s={[0.13, 0.012, 0.13]} c={BAJA[2]} r={0.5} m={0.45} />
      {[[-0.048, -0.048], [0.048, -0.048], [-0.048, 0.048], [0.048, 0.048]].map(([bx, bz], k) => (
        <group key={k} position={[bx, 0.08, bz]}>
          <Silinder p={[0, 0, 0]} a={[0.009, 0.009, 0.008]} c={KROM[k % 4]} r={0.3} m={0.6} seg={6} />
          <Silinder p={[0, 0.006, 0]} a={[0.004, 0.004, 0.008]} c={KROM[2]} r={0.3} m={0.6} seg={12} />
        </group>
      ))}
      {/* pelat penguat (gusset) */}
      {[0, PI / 2, PI, PI * 1.5].map((a, k) => (
        <group key={k} rotation={[0, a, 0]}>
          <mesh position={[0, 0.1, RT + 0.016]} rotation={[PI / 4, 0, 0]}><boxGeometry args={[0.006, 0.042, 0.042]} /><M c={BAJA[2]} r={0.5} m={0.45} /></mesh>
        </group>
      ))}
      {/* klem + lengan ke braket papan */}
      {[YC - 0.12, YC + 0.12].map((yk, k) => (
        <group key={k} position={[0, yk, 0]}>
          <Silinder p={[0, 0, 0]} a={[RT + 0.01, RT + 0.01, 0.06]} c={BAJA[3]} r={0.4} m={0.5} seg={28} />
          {[-0.03, 0.03].map((dy, j) => (
            <mesh key={j} position={[0, dy, 0]} rotation={[PI / 2, 0, 0]}><torusGeometry args={[RT + 0.01, 0.0025, 6, 28]} /><M c={BAJA[0]} r={0.4} m={0.5} /></mesh>
          ))}
          {/* baut kupu-kupu ke luar (arah z) */}
          <group position={[0, 0, RT + 0.012]}>
            <Silinder p={[0, 0, 0.01]} a={[0.005, 0.005, 0.03]} rot={[PI / 2, 0, 0]} c={KROM[0]} r={0.3} m={0.6} seg={12} />
            <Kotak p={[0, 0, 0.026]} s={[0.04, 0.009, 0.006]} c={KROM[1]} r={0.3} m={0.6} />
          </group>
          {/* lengan kotak menuju papan (ke arah tengah) */}
          <Kotak p={[-sisi * 0.065, 0, 0]} s={[0.1, 0.032, 0.032]} c={BAJA[1]} r={0.45} m={0.5} />
          <Kotak p={[-sisi * 0.065, 0.0165, 0]} s={[0.096, 0.002, 0.034]} c={BAJA[3]} r={0.45} m={0.5} />
        </group>
      ))}
    </group>
  );
};

const Kaki = ({ x, s }) => (
  <group position={[x, 0, 0]}>
    {/* kanal kaki */}
    <Kotak p={[0, 0.04, 0]} s={[0.07, 0.045, 0.72]} c={BAJA[s + 1]} r={0.45} m={0.5} />
    <Kotak p={[0, 0.0635, 0]} s={[0.072, 0.003, 0.71]} c={BAJA[3]} r={0.4} m={0.5} />
    {/* tutup karet ujung + kaki penyetel */}
    {[-1, 1].map((k) => (
      <group key={k}>
        <Kotak p={[0, 0.04, k * 0.366]} s={[0.074, 0.049, 0.014]} c={KARET[0]} r={0.9} />
        <Silinder p={[0, 0.009, k * 0.3]} a={[0.032, 0.034, 0.012]} c={KARET[1]} r={0.9} seg={24} />
        <Silinder p={[0, 0.0175, k * 0.3]} a={[0.007, 0.007, 0.012]} c={KROM[1]} r={0.3} m={0.6} seg={12} />
        <Silinder p={[0, 0.067, k * 0.3]} a={[0.012, 0.012, 0.006]} c={KROM[0]} r={0.3} m={0.6} seg={6} />
        {/* pita peringatan kuning-hitam di kedua ujung */}
        {rentang(7).map((j) => (
          <Kotak key={j} p={[0, 0.0655, k * (0.235 + j * 0.012)]} s={[0.071, 0.0015, 0.0118]} c={j % 2 ? '#1b1b1b' : '#F2C200'} r={0.7} />
        ))}
      </group>
    ))}
    {/* goresan pada kaki */}
    {rentang(5).map((k) => (
      <Kotak key={k} p={[0.0355 * (k % 2 ? 1 : -1), 0.03 + acak(k + s * 5) * 0.02, -0.28 + acak(k + 11 + s) * 0.56]}
        s={[0.001, 0.003, 0.04 + acak(k) * 0.05]} rot={[0.2 * (acak(k + 4) - 0.5), 0, 0]} c={KROM[3]} r={0.4} m={0.5} />
    ))}
  </group>
);

/* karung pasir terpal (pemberat papan jalan), melintang di atas kaki */
const GONI = ['#A89A72', '#9A8C66', '#B5A87F', '#8E8160'];
const KarungPasir = ({ p, rot, s }) => (
  <group position={p} rotation={[0, rot, 0]}>
    {/* badan karung: kapsul yang dipipihkan, sedikit melengkung mengikuti kaki */}
    <mesh position={[0, 0.042, 0]} rotation={[0, 0, PI / 2]} scale={[0.75, 1, 1.3]}>
      <capsuleGeometry args={[0.07, 0.2, 10, 24]} />
      <M c={GONI[s]} r={0.95} />
    </mesh>
    {/* gelambir bawah di kedua sisi karena isi pasir turun */}
    {[-1, 1].map((k) => (
      <mesh key={k} position={[0, 0.03, k * 0.035]} rotation={[0, 0, PI / 2]} scale={[0.55, 0.97, 1.05]}>
        <capsuleGeometry args={[0.07, 0.2, 8, 20]} />
        <M c={GONI[s + 1]} r={0.95} />
      </mesh>
    ))}
    {/* jahitan tengah */}
    <Kotak p={[0, 0.086, 0]} s={[0.3, 0.003, 0.006]} c={GONI[3]} r={0.9} />
    {rentang(12).map((j) => (
      <Kotak key={j} p={[-0.13 + j * 0.024, 0.088, 0]} s={[0.006, 0.002, 0.014]} c="#6F6448" r={0.9} />
    ))}
    {/* ikatan tali di kedua ujung + kuncir */}
    {[-1, 1].map((k) => (
      <group key={k} position={[k * 0.16, 0.042, 0]}>
        <mesh rotation={[0, PI / 2, 0]} scale={[0.62, 1, 1]}><torusGeometry args={[0.03, 0.006, 8, 20]} /><M c="#C9B98A" r={0.9} /></mesh>
        <mesh position={[k * 0.03, 0, 0]} rotation={[0, 0, PI / 2]} scale={[1, 1, 0.6]}>
          <coneGeometry args={[0.028, 0.05, 16]} />
          <M c={GONI[2]} r={0.95} />
        </mesh>
      </group>
    ))}
    {/* label cetak & noda */}
    <Kotak p={[0.04, 0.083, 0.025]} s={[0.05, 0.002, 0.03]} rot={[0.3, 0, 0]} c="#C23B22" r={0.9} />
    <Bola p={[-0.07, 0.07, -0.03]} rad={0.025} s={[1, 0.15, 0.8]} c="#6E6247" r={1} op={0.6} />
  </group>
);

const Dudukan = ({ f, malam }) => {
  const kedip = Math.floor(f / 12) % 2 === 0;
  return (
    <group>
      <Tiang x={-XT} s={0} />
      <Tiang x={XT} s={1} />
      <Kaki x={-XT} s={0} />
      <Kaki x={XT} s={1} />

      {/* palang penguat antar tiang */}
      <Kotak p={[0, 0.34, 0]} s={[2 * XT, 0.04, 0.03]} c={BAJA[0]} r={0.45} m={0.5} />
      <Kotak p={[0, 0.361, 0]} s={[2 * XT - 0.06, 0.003, 0.028]} c={BAJA[3]} r={0.45} m={0.5} />
      {[-XT, XT].map((xp, k) => (
        <group key={k} position={[xp + (k ? -1 : 1) * 0.05, 0.34, 0]}>
          {[-1, 1].map((sz) => (
            <group key={sz}>
              <Kotak p={[0, 0, sz * 0.017]} s={[0.05, 0.06, 0.004]} c={BAJA[2]} r={0.5} m={0.45} />
              <Silinder p={[0, 0, sz * 0.021]} a={[0.007, 0.007, 0.006]} rot={[PI / 2, 0, 0]} c={KROM[k]} r={0.3} m={0.6} seg={6} />
            </group>
          ))}
        </group>
      ))}
      {/* pelat nama kecil di palang (merek fiktif) - dua sisi */}
      {[-1, 1].map((sz) => (
        <group key={sz} position={[0, 0.34, sz * 0.0162]} rotation={[0, sz > 0 ? 0 : PI, 0]}>
          <Kotak p={[0, 0, 0]} s={[0.16, 0.028, 0.002]} c={KROM[2]} r={0.25} m={0.6} />
          {rentang(9).map((k) => (
            <Kotak key={k} p={[-0.06 + k * 0.015, 0, 0.0015]} s={[0.009, 0.012, 0.001]} c="#2a2d33" />
          ))}
        </group>
      ))}

      {/* karung pasir pemberat di ujung belakang kaki kiri & ujung depan kaki kanan */}
      <KarungPasir p={[-XT, 0.066, -0.2]} rot={0.08} s={0} />
      <KarungPasir p={[XT, 0.066, -0.17]} rot={-0.12} s={1} />

      {/* kabel daya dari papan, menyusuri tiang kanan ke kotak daya */}
      <mesh>
        <tubeGeometry args={[KABEL_DAYA, 140, 0.0065, 10, false]} />
        <M c={KABEL[0]} r={0.6} />
      </mesh>
      {/* cable-tie di tiang */}
      {[0.45, 0.7, 0.95].map((yc, k) => (
        <mesh key={k} position={[XT - 0.014, yc, 0.017]} rotation={[PI / 2, 0, 0]}>
          <torusGeometry args={[0.049, 0.0035, 6, 28]} />
          <M c={k === 1 ? '#E8E4D8' : KABEL[1]} r={0.7} />
        </mesh>
      ))}

      {/* kotak daya di kaki kanan */}
      <group position={[XT, 0.065, 0.16]}>
        <Kotak p={[0, 0.032, 0]} s={[0.1, 0.064, 0.085]} c="#4A5059" r={0.55} m={0.3} />
        <Kotak p={[0, 0.0655, 0]} s={[0.096, 0.004, 0.081]} c="#5A616B" r={0.5} m={0.3} />
        {/* sakelar ayun merah */}
        <Kotak p={[-0.051, 0.035, 0.012]} s={[0.004, 0.03, 0.022]} c="#141414" r={0.8} />
        <Kotak p={[-0.054, 0.038, 0.012]} s={[0.004, 0.022, 0.016]} rot={[0.25, 0, 0]} c="#D62828" r={0.5} />
        {/* lampu indikator berkedip */}
        <Bola p={[-0.051, 0.035, -0.022]} rad={0.0055} c={kedip ? '#5CFF7A' : '#1D5B29'} r={0.2}
          e={kedip ? '#3CFF64' : undefined} ei={malam ? 2.5 : 1.5} />
        {/* sekrup tutup */}
        {[[-0.04, -0.033], [0.04, -0.033], [-0.04, 0.033], [0.04, 0.033]].map(([sx, sz], k) => (
          <Silinder key={k} p={[sx, 0.0685, sz]} a={[0.0045, 0.0045, 0.003]} c={KROM[k % 4]} r={0.3} m={0.6} seg={12} />
        ))}
        {/* stiker petir */}
        <Kotak p={[0.051, 0.035, 0]} s={[0.002, 0.028, 0.028]} c="#F5C400" r={0.7} />
        <Kotak p={[0.0525, 0.035, 0]} s={[0.001, 0.018, 0.004]} rot={[0.4, 0, 0]} c="#1b1b1b" />
        {/* kabel listrik keluar ke lantai */}
        <mesh>
          <tubeGeometry args={[new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.0, 0.02, 0.043), new THREE.Vector3(0.0, 0.0, 0.09), new THREE.Vector3(-0.05, -0.058, 0.18),
            new THREE.Vector3(-0.2, -0.058, 0.3), new THREE.Vector3(-0.45, -0.058, 0.36),
          ]), 60, 0.0055, 8, false]} />
          <M c={KABEL[1]} r={0.6} />
        </mesh>
      </group>
    </group>
  );
};

/* ================================================================== */
/*                       EFEK: denyut & hati kecil                    */
/* ================================================================== */
const CincinDenyut = ({ t }) => (
  <group position={[0, YC, 0]}>
    {[0, 0.5].map((o, k) => {
      const p = (t + o) % 1;
      const d = 0.02 + 0.26 * p;
      const kx = (RW + 0.05 + 2 * d) / (RW + 0.05);
      const ky = (RH + 0.05 + 2 * d) / (RH + 0.05);
      return (
        <mesh key={k} scale={[kx, ky, 1]}>
          <tubeGeometry args={[CINCIN_DENYUT, 160, 0.011, 8, true]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.6 * Math.pow(1 - p, 1.6)} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

const HatiKecil = ({ f }) => (
  <group>
    {rentang(6).map((i) => {
      const per = 66;
      const p = (((f + i * 11 + acak(i) * 20) % per) + per) % per / per;
      const x = -0.62 + i * 0.25 + Math.sin(f / 13 + i * 2) * 0.04;
      const y = YC + RH / 2 + 0.06 + p * 0.45;
      const s = (0.7 + acak(i + 5) * 0.5) * Math.min(1, p * 6) * (1 - 0.3 * p);
      const op = Math.min(1, (1 - p) * 2.2);
      return (
        <group key={i} position={[x, y, 0]} rotation={[0, Math.sin(f / 17 + i) * 0.8, Math.sin(f / 9 + i) * 0.35]} scale={s}>
          <mesh position={[0, 0, -0.007]}>
            <extrudeGeometry args={[SH_HATI_KECIL, OP_HATI_KECIL]} />
            <M c={KUNING[i % 5]} r={0.35} e={KUNING[3]} ei={0.2} op={op} />
          </mesh>
          <Bola p={[-0.025, 0.018, 0.016]} rad={0.01} s={[1.2, 0.7, 0.3]} c="#FFFBEA" op={op * 0.9} />
        </group>
      );
    })}
    {/* kilau bintang kecil di sekitar papan */}
    {rentang(5).map((i) => {
      const k = 0.5 + 0.5 * Math.sin(f / 5 + i * 1.9);
      const pos = [[-0.82, YC + 0.36], [0.6, YC + 0.4], [0.3, YC + 0.48], [-0.5, YC + 0.46], [0.0, YC + 0.38]][i];
      return (
        <group key={i} position={[pos[0], pos[1], 0]} scale={0.3 + k * 0.8} rotation={[0, f / 30 + i, PI / 4 * (i % 2)]}>
          <Kotak p={[0, 0, 0]} s={[0.06, 0.008, 0.008]} c="#ffffff" e="#fff6cc" ei={0.9} />
          <Kotak p={[0, 0, 0]} s={[0.008, 0.06, 0.008]} c="#ffffff" e="#fff6cc" ei={0.9} />
        </group>
      );
    })}
  </group>
);

/* ================================================================== */
export default function IkonTombolFollow(props) {
  const f = props.frame || 0;
  const fps = props.fps || 30;
  const malam = !!props.malam;
  const warna = rapikan(props.warna) || BIRU0;
  const { t, d } = detak(f, fps);
  const skala = 1 + 0.05 * d;   // membesar saat degup lalu kembali ke ukuran asli

  return (
    <group rotation={[0, PI / 2, 0]}>
      {/* ===== dudukan baja (diam) ===== */}
      <Dudukan f={f} malam={malam} />

      {/* ===== papan tombol (berdenyut) ===== */}
      <group position={[0, YC, 0]} scale={skala}>
        <Rumah f={f} />
        {/* muka depan (+Z lokal → +X dunia) */}
        <Muka warna={warna} f={f} d={d} malam={malam} />
        {/* muka belakang, diputar 180° supaya tulisan tetap terbaca */}
        <group rotation={[0, PI, 0]}>
          <Muka warna={warna} f={f + 3} d={d} malam={malam} geser={0.7} />
        </group>
        {malam ? <pointLight position={[0, 0, 0.6]} intensity={0.8} distance={2.5} color="#cfe0ff" /> : null}
      </group>

      {/* ===== efek denyut ===== */}
      <CincinDenyut t={t} />
      <HatiKecil f={f} />
    </group>
  );
}
