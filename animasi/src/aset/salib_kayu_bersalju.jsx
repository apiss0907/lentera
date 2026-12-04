import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Salib kayu putih bersalju (makam kutub, gaya gravlund Longyearbyen).
 *
 * Acuan nyata:
 *  - salib makam dari dua bilah kayu pinus ±11 x 6,5 cm, tinggi ±1,2 m di atas tanah, sambungan takik
 *    setengah tebal, dikunci paku/baut besi yang berkarat dan meninggalkan lelehan karat
 *  - cat putih yang retak & mengelupas oleh beku-cair, serat kayu abu-abu tampak, sedikit miring
 *  - gundukan makam tertutup salju, batu-batu di tepinya, rumput kering & bunga kapas menyembul
 *  - papan tahun kecil di dua pasak, lentera makam, pita kain yang diikat di persilangan
 *
 * Arah: depan (papan tahun) menghadap +X. Dibangun menghadap +Z lalu diputar +90°.
 * Gerak (dari frame): pita berkibar, api lentera berkerlip, rumput bergoyang, serbuk salju tertiup,
 * kilau es berkelip.
 */
export const meta = {
  nama: 'salib_kayu_bersalju',
  jenis: 'properti',
  keterangan: 'salib makam kayu bercat putih ±1,2 m di gundukan salju, bertopi salju, papan tahun 1918, lentera & pita',
  ukuran: 1.3,
};

/* ================= util ================= */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const antara = (i, a, b) => a + acak(i) * (b - a);
const deret = (n) => Array.from({ length: n }, (_, i) => i);
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const TANPA_GARIS = { garisTipis: 0 };
const KHUSUS = { garisTipis: 0, tetapMaterial: true };

/* ================= warna ================= */
const CAT = ['#dcd8cc', '#d2cfc5', '#e4e0d3', '#c8c7c1', '#d8d1c0'];
const LAPUK = ['#7b7068', '#8d8278', '#665c55', '#9b9084', '#74695c'];
const GELAP = ['#463b34', '#55483e', '#3a312c'];
const SALJU = ['#dde8f6', '#cfddf1', '#e9f1fb', '#bfd0ea', '#d6e3f4'];
const BATU = ['#5b6170', '#6d7280', '#494e5b', '#7c7b7e', '#575460'];
const BESI = ['#2f333a', '#454a53', '#23262c', '#656b74'];
const KARAT = ['#7a432b', '#935b34', '#5e3426', '#a8703f'];
const RUMPUT = ['#8d7a4c', '#a8935c', '#6e5f3c', '#bfa973', '#7c7148'];
const PITA = ['#9d2f38', '#872630', '#b03c43'];

/* ================= material & primitif ================= */
const M = ({ c, r = 0.85, m = 0, e, ei = 1, op, side, flat }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null} side={side ?? THREE.FrontSide} flatShading={!!flat} />
);
const B = ({ p, s, c, rot, r, m, e, ei, op, ud }) => (
  <mesh position={p} rotation={rot} userData={ud || (op != null ? KHUSUS : undefined)}>
    <boxGeometry args={s} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} />
  </mesh>
);
const S = ({ p, rt, rb, h, c, rot, seg = 16, r, m, e, ei, op, ud, open, side }) => (
  <mesh position={p} rotation={rot} userData={ud || (op != null ? KHUSUS : undefined)}>
    <cylinderGeometry args={[rt, rb ?? rt, h, seg, 1, !!open]} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} side={side} />
  </mesh>
);
const Bola = ({ p, rad, c, scale, rot, seg = 16, r, m, e, ei, op, ud }) => (
  <mesh position={p} scale={scale} rotation={rot} userData={ud || (op != null ? KHUSUS : undefined)}>
    <sphereGeometry args={[rad, seg, Math.max(6, Math.round(seg * 0.7))]} /><M c={c} r={r} m={m} e={e} ei={ei} op={op} />
  </mesh>
);
const Cincin = ({ p, R, t, c, rot, r, m, arc, scale, ud }) => (
  <mesh position={p} rotation={rot} scale={scale} userData={ud}>
    <torusGeometry args={[R, t, 8, 28, arc ?? Math.PI * 2]} /><M c={c} r={r} m={m} />
  </mesh>
);
/* batang antara dua titik */
const Batang = ({ a, b, t = 0.01, t2, c, r, m, e, ud = TANPA_GARIS, seg = 7 }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return (
    <mesh position={va.add(vb).multiplyScalar(0.5)} quaternion={q} userData={ud}>
      <cylinderGeometry args={[t2 ?? t, t, L, seg]} /><M c={c} r={r} m={m} e={e} />
    </mesh>
  );
};
/* pipa melengkung lewat beberapa titik */
const Pipa = ({ titik, t, c, r, m, seg = 24, ud = TANPA_GARIS, tutup = false }) => {
  const g = useMemo(() => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(titik.map((v) => new THREE.Vector3(...v)), tutup), seg, t, 7, tutup), [titik, t, seg, tutup]);
  return <mesh geometry={g} userData={ud}><M c={c} r={r} m={m} /></mesh>;
};
/* bidang tak beraturan (cat terkelupas, noda) menghadap +Z lokal */
const Bercak = ({ p, w, h, i, c, rot = 0, balik = false, n = 11 }) => {
  const g = useMemo(() => {
    const s = new THREE.Shape();
    deret(n).forEach((k) => {
      const a = (k / n) * Math.PI * 2;
      const f = 0.55 + acak(i * 31 + k * 7) * 0.6;
      const x = Math.cos(a) * (w / 2) * f, y = Math.sin(a) * (h / 2) * f;
      if (k) s.lineTo(x, y); else s.moveTo(x, y);
    });
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, [w, h, i, n]);
  return (
    <group position={p} rotation={[0, balik ? Math.PI : 0, 0]}>
      <mesh geometry={g} rotation={[0, 0, rot]} userData={TANPA_GARIS}><M c={c} r={0.95} /></mesh>
    </group>
  );
};
/* garis retak zig-zag di bidang XY */
const Retak = ({ p, panjang, i, c = GELAP[1], mendatar = false, t = 0.0022, balik = false }) => {
  const n = 6;
  const titik = deret(n + 1).map((k) => {
    const u = (k / n - 0.5) * panjang;
    const v = (acak(i + k * 3) - 0.5) * 0.012;
    return mendatar ? [u, v, 0] : [v, u, 0];
  });
  return (
    <group position={p} rotation={[0, balik ? Math.PI : 0, 0]}>
      {deret(n).map((k) => (
        <Batang key={k} a={titik[k]} b={titik[k + 1]} t={t * (1 - Math.abs(k - n / 2) / n)} c={c} seg={4} />
      ))}
    </group>
  );
};

/* ================= gundukan salju ================= */
const RX = 0.56, RZ = 0.48, TINGGI = 0.17;
const tepiGundukan = (a) => 1 + Math.sin(a * 3 + 0.7) * 0.06 + Math.sin(a * 5 + 2.1) * 0.045 + Math.sin(a * 11) * 0.018;
/* tinggi permukaan salju di (x, z) lokal; dipakai juga untuk menaruh benda supaya tidak melayang */
const permukaan = (x, z) => {
  const a = Math.atan2(z / RZ, x / RX);
  const q = Math.hypot(x / RX, z / RZ) / tepiGundukan(a);
  if (q >= 1) return 0.002;
  const dasar = Math.pow(1 - q * q, 1.25) * TINGGI;
  const riak = (Math.sin(x * 23 + z * 9) * 0.006 + Math.sin(z * 31 - x * 13) * 0.0045 + Math.sin(x * 57 + z * 43) * 0.0016) * Math.min(1, (1 - q) * 3);
  return Math.max(0.002, dasar + riak + 0.002);
};
const buatGundukan = () => {
  const NR = 34, NA = 112;
  const pos = [], warna = [], idx = [];
  const w = SALJU.map((c) => new THREE.Color(c));
  for (let j = 0; j <= NR; j++) {
    for (let i = 0; i < NA; i++) {
      const a = (i / NA) * Math.PI * 2, q = j / NR;
      const f = tepiGundukan(a) * q;
      const x = Math.cos(a) * RX * f, z = Math.sin(a) * RZ * f;
      const y = j === NR ? 0 : permukaan(x, z);
      pos.push(x, y, z);
      const t = klem(0.5 + Math.sin(x * 11 + z * 7) * 0.35 + Math.sin(z * 19 - x * 5) * 0.25);
      const c = w[3].clone().lerp(w[0], klem(y / 0.08)).lerp(w[2], t * 0.55);
      warna.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < NR; j++) {
    for (let i = 0; i < NA; i++) {
      const a = j * NA + i, b = j * NA + ((i + 1) % NA), c = a + NA, d = b + NA;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/* topi salju empuk menutupi bidang w x d; y = 0 adalah permukaan kayu di bawahnya */
const TopiSalju = ({ p, w, d, h, i, rot, atap = 0, c = SALJU[2] }) => {
  const g = useMemo(() => {
    const geo = new THREE.PlaneGeometry(w, d, 30, 18);
    geo.rotateX(-Math.PI / 2);
    const v = geo.attributes.position;
    for (let k = 0; k < v.count; k++) {
      let x = v.getX(k), z = v.getZ(k);
      const u = klem(Math.abs(x) / (w / 2)), s = klem(Math.abs(z) / (d / 2));
      const isi = Math.sqrt(Math.max(0, 1 - Math.pow(u, 6))) * Math.sqrt(Math.max(0, 1 - Math.pow(s, 4)));
      const gumpal = 1 + Math.sin(x * 38 + i) * 0.13 + Math.sin(x * 83 + z * 51 + i * 2) * 0.07 + Math.sin(z * 67 + i) * 0.06;
      // tepi sedikit menjuntai tak rata
      const juntai = -0.006 - Math.max(0, Math.sin(x * 71 + z * 29 + i * 3)) * 0.012;
      const y = juntai * (1 - isi) + h * isi * gumpal - atap * Math.abs(x);
      v.setXYZ(k, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }, [w, d, h, i, atap]);
  return <mesh geometry={g} position={p} rotation={rot} userData={TANPA_GARIS}><M c={c} r={0.92} e="#27344c" ei={0.45} side={THREE.DoubleSide} /></mesh>;
};

/* es gantung meruncing ke bawah; p = titik tempel */
const Es = ({ p, h, rad = 0.007 }) => (
  <group position={p}>
    <mesh position={[0, -h / 2, 0]} rotation={[Math.PI, 0, 0]} userData={KHUSUS}>
      <coneGeometry args={[rad, h, 8]} /><M c="#cfe6ff" r={0.08} m={0.15} e="#2b4a70" ei={0.5} op={0.82} />
    </mesh>
    <Bola p={[0, -0.001, 0]} rad={rad * 1.15} scale={[1, 0.55, 1]} c="#e3f0ff" r={0.15} seg={8} ud={TANPA_GARIS} />
  </group>
);

/* ================= bilah salib ================= */
const LT = 0.112;            // lebar bilah
const TB = 0.064;            // tebal bilah
const PUNCAK = 1.19;         // ujung atas tiang
const BAHU = 1.14;           // awal kemiringan puncak
const YL = 0.865;            // pusat lengan
const PL = 0.66;             // panjang lengan
const ZM = TB / 2 + 0.006;   // muka depan lengan (sedikit menonjol dari tiang)

const opsiBilah = (depth) => ({ depth, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 8 });

const bentukTiang = () => {
  const a = LT / 2 - 0.006;
  const s = new THREE.Shape();
  s.moveTo(-a, 0.02); s.lineTo(a, 0.02);
  s.lineTo(a + 0.001, 0.4); s.lineTo(a - 0.0015, 0.43); s.lineTo(a, 0.47);
  s.lineTo(a, BAHU); s.lineTo(0, PUNCAK - 0.006); s.lineTo(-a, BAHU);
  s.lineTo(-a, 0.66); s.lineTo(-a + 0.004, 0.645); s.lineTo(-a, 0.62);
  s.closePath();
  return s;
};
const bentukLengan = () => {
  const L = PL / 2 - 0.006, a = LT / 2 - 0.006;
  const s = new THREE.Shape();
  s.moveTo(-L + 0.012, -a); s.lineTo(-0.2, -a); s.lineTo(-0.185, -a + 0.005); s.lineTo(-0.17, -a);
  s.lineTo(L - 0.01, -a); s.lineTo(L, -a + 0.012); s.lineTo(L, a - 0.02); s.lineTo(L - 0.016, a);
  s.lineTo(0.21, a); s.lineTo(0.2, a - 0.004); s.lineTo(0.188, a);
  s.lineTo(-L + 0.014, a); s.lineTo(-L, a - 0.012); s.lineTo(-L + 0.003, 0.004); s.lineTo(-L, -a + 0.014);
  s.closePath();
  return s;
};

const Paku = ({ p, i, balik = false }) => (
  <group position={p} rotation={[0, balik ? Math.PI : 0, 0]}>
    {/* lelehan karat */}
    <Bercak p={[0.001, -0.026, 0.0004]} w={0.012} h={0.062} i={i + 4} c={KARAT[3]} />
    <Bercak p={[-0.002, -0.014, 0.0009]} w={0.008} h={0.032} i={i + 9} c={KARAT[1]} />
    <Cincin p={[0, 0, 0.002]} R={0.0115} t={0.0026} c={KARAT[2]} r={0.7} m={0.4} ud={TANPA_GARIS} />
    <S p={[0, 0, 0.005]} rt={0.0095} h={0.007} rot={[Math.PI / 2, 0, 0]} seg={6} c={BESI[1]} m={0.75} r={0.45} />
    <Bola p={[0, 0, 0.0095]} rad={0.0038} c={KARAT[i % 4]} m={0.5} r={0.5} seg={8} ud={TANPA_GARIS} />
  </group>
);

const Salib = ({ cat }) => {
  const [tiang, lengan] = useMemo(() => [
    new THREE.ExtrudeGeometry(bentukTiang(), opsiBilah(TB - 0.012)),
    new THREE.ExtrudeGeometry(bentukLengan(), opsiBilah(TB - 0.012)),
  ], []);
  const zt = TB / 2;
  return (
    <group>
      <mesh geometry={tiang} position={[0, 0, -TB / 2 + 0.006]}><M c={cat[0]} r={0.82} /></mesh>
      <mesh geometry={lengan} position={[0, YL, -TB / 2 + 0.012]}><M c={cat[2]} r={0.82} /></mesh>

      {/* garis sambungan takik */}
      {[-1, 1].map((s) => (
        <B key={'sv' + s} p={[s * LT / 2, YL, ZM + 0.0006]} s={[0.0035, LT - 0.008, 0.0015]} c={LAPUK[2]} ud={TANPA_GARIS} />
      ))}
      {[-1, 1].map((s) => (
        <B key={'sh' + s} p={[0, YL + s * (LT / 2 - 0.002), ZM + 0.0006]} s={[LT, 0.002, 0.0012]} c={LAPUK[3]} ud={TANPA_GARIS} />
      ))}

      {/* sapuan cat berbeda nada + serat kayu, muka depan & belakang */}
      {[1, -1].map((sisi) => {
        const zTiang = sisi > 0 ? zt + 0.0004 : -zt - 0.0004;
        const zLengan = sisi > 0 ? ZM + 0.0003 : -zt + 0.0052;
        return (
          <group key={sisi}>
            {deret(20).map((k) => {
              const i = k * 7 + (sisi > 0 ? 0 : 300);
              const y = antara(i, 0.2, 1.08);
              if (Math.abs(y - YL) < 0.11) return null;
              return <B key={'t' + k} p={[antara(i + 1, -0.037, 0.037), y, zTiang]} s={[antara(i + 2, 0.004, 0.013), antara(i + 3, 0.05, 0.12), 0.0006]}
                c={cat[1 + (k % 4)]} ud={TANPA_GARIS} />;
            })}
            {sisi > 0 ? deret(18).map((k) => {
              const i = k * 11 + 50;
              const x = (k % 2 ? 1 : -1) * antara(i, 0.11, 0.25);
              return <B key={'l' + k} p={[x, YL + antara(i + 1, -0.038, 0.038), zLengan + (k % 3) * 0.00015]} s={[antara(i + 2, 0.05, 0.13), antara(i + 3, 0.004, 0.011), 0.0006]}
                c={cat[(k + 3) % 5]} ud={TANPA_GARIS} />;
            }) : null}
            {/* serat kayu tembus cat */}
            {deret(14).map((k) => {
              const i = k * 13 + (sisi > 0 ? 100 : 400);
              const y = antara(i, 0.22, 1.06);
              if (Math.abs(y - YL) < 0.1) return null;
              return <B key={'s' + k} p={[antara(i + 1, -0.042, 0.042), y, zTiang + sisi * 0.0005]} s={[0.0016, antara(i + 2, 0.03, 0.11), 0.0006]}
                rot={[0, 0, (acak(i + 3) - 0.5) * 0.05]} c={LAPUK[3]} ud={TANPA_GARIS} />;
            })}
          </group>
        );
      })}
      {deret(10).map((k) => {
        const x = (k % 2 ? 1 : -1) * antara(k + 140, 0.1, 0.27);
        return <B key={'sl' + k} p={[x, YL + antara(k + 150, -0.04, 0.036), ZM + 0.001]} s={[antara(k + 160, 0.03, 0.09), 0.0015, 0.0006]} c={LAPUK[3]} ud={TANPA_GARIS} />;
      })}

      {/* cat mengelupas: kayu abu-abu di dalam bibir cat yang terangkat */}
      {[
        [-0.026, 0.4, 0.05, 0.12], [0.034, 0.58, 0.034, 0.085], [-0.038, 0.72, 0.026, 0.06],
        [0.02, 0.25, 0.058, 0.075], [0.03, 1.02, 0.036, 0.055], [-0.032, 0.99, 0.022, 0.04],
      ].map(([x, y, w, h], k) => (
        <group key={'k' + k}>
          <Bercak p={[x, y, zt + 0.0014]} w={w * 1.14} h={h * 1.1} i={k + 3} c={cat[3]} />
          <Bercak p={[x, y, zt + 0.0019]} w={w} h={h} i={k + 3} c={LAPUK[k % 5]} />
          <Bercak p={[x + 0.003, y - 0.006, zt + 0.0024]} w={w * 0.42} h={h * 0.5} i={k + 20} c={LAPUK[(k + 2) % 5]} />
          <B p={[x - w * 0.08, y, zt + 0.0029]} s={[0.0015, h * 0.5, 0.0006]} c={GELAP[1]} ud={TANPA_GARIS} />
        </group>
      ))}
      {[[-0.28, 0.01, 0.07, 0.05], [0.22, -0.026, 0.085, 0.036], [0.3, 0.024, 0.04, 0.028], [-0.13, -0.03, 0.055, 0.026]].map(([x, y, w, h], k) => (
        <group key={'kl' + k}>
          <Bercak p={[x, YL + y, ZM + 0.0014]} w={w * 1.14} h={h * 1.12} i={k + 40} c={cat[3]} />
          <Bercak p={[x, YL + y, ZM + 0.0019]} w={w} h={h} i={k + 40} c={LAPUK[(k + 1) % 5]} />
          <B p={[x, YL + y, ZM + 0.0025]} s={[w * 0.55, 0.0014, 0.0006]} c={GELAP[0]} ud={TANPA_GARIS} />
        </group>
      ))}
      {/* belakang juga mengelupas */}
      {[[0.015, 0.5, 0.055, 0.13], [-0.025, 0.74, 0.04, 0.07], [0.024, 1.04, 0.045, 0.06], [-0.012, 0.28, 0.06, 0.09]].map(([x, y, w, h], k) => (
        <group key={'kb' + k}>
          <Bercak p={[x, y, -zt - 0.0016]} w={w} h={h} i={k + 60} c={LAPUK[k % 5]} balik />
          <Bercak p={[x, y + 0.006, -zt - 0.0022]} w={w * 0.4} h={h * 0.55} i={k + 70} c={LAPUK[(k + 2) % 5]} balik />
        </group>
      ))}
      {[[-0.22, 0.008, 0.1, 0.045], [0.25, -0.012, 0.075, 0.055]].map(([x, y, w, h], k) => (
        <Bercak key={'kbl' + k} p={[x, YL + y, -zt + 0.004]} w={w} h={h} i={k + 80} c={LAPUK[(k + 3) % 5]} balik />
      ))}

      {/* retakan */}
      <Retak p={[0.012, 0.49, zt + 0.002]} panjang={0.2} i={5} />
      <Retak p={[-0.018, 1.07, zt + 0.0015]} panjang={0.1} i={15} />
      <Retak p={[-0.25, YL - 0.008, ZM + 0.003]} panjang={0.14} i={25} mendatar />
      <Retak p={[0.28, YL + 0.01, ZM + 0.0015]} panjang={0.09} i={35} mendatar />
      <Retak p={[-0.01, 0.62, -zt - 0.002]} panjang={0.26} i={45} balik />

      {/* mata kayu */}
      {[[0.012, 0.67, zt], [-0.185, YL + 0.016, ZM], [-0.02, 0.33, zt]].map(([x, y, z], k) => (
        <group key={'m' + k} position={[x, y, z + 0.001]}>
          <Bola p={[0, 0, 0]} rad={0.008} scale={[0.75, 1.25, 0.18]} c={GELAP[k]} seg={10} ud={TANPA_GARIS} />
          <Cincin p={[0, 0, 0.0006]} R={0.0105} t={0.0014} scale={[0.8, 1.3, 1]} c={LAPUK[3]} ud={TANPA_GARIS} />
        </group>
      ))}

      {/* sisi samping tiang: serat & noda */}
      {[-1, 1].map((s) => deret(11).map((k) => {
        const i = k * 5 + (s > 0 ? 500 : 560);
        const y = antara(i, 0.2, 1.08);
        if (Math.abs(y - YL) < 0.09) return null;
        return <B key={s + '-' + k} p={[s * (LT / 2 + 0.0003), y, antara(i + 1, -0.022, 0.022)]} s={[0.0006, antara(i + 2, 0.03, 0.1), antara(i + 3, 0.0018, 0.01)]}
          c={k % 3 ? LAPUK[k % 5] : cat[3]} ud={TANPA_GARIS} />;
      }))}

      {/* kayu ujung lengan: lingkaran tahun & retak */}
      {[-1, 1].map((s) => (
        <group key={'u' + s} position={[s * (PL / 2 + 0.0008), YL, 0.006]} rotation={[0, s * Math.PI / 2, 0]}>
          <mesh userData={TANPA_GARIS}><planeGeometry args={[TB - 0.018, LT - 0.032]} /><M c={LAPUK[3]} r={0.95} /></mesh>
          {[0.006, 0.012, 0.018].map((R, k) => <Cincin key={R} p={[0.003, -0.006, 0.0008]} R={R} t={0.0011} c={LAPUK[k % 3 === 1 ? 2 : 0]} ud={TANPA_GARIS} />)}
          <Batang a={[0.003, -0.006, 0.0016]} b={[-0.012, 0.034, 0.0016]} t={0.0016} c={GELAP[2]} />
        </group>
      ))}

      {/* paku/baut depan & belakang */}
      <Paku p={[-0.026, YL + 0.024, ZM]} i={1} />
      <Paku p={[0.027, YL - 0.022, ZM]} i={2} />
      <Paku p={[-0.026, YL + 0.024, -zt]} i={3} balik />
      <Paku p={[0.027, YL - 0.022, -zt]} i={4} balik />
      <Paku p={[0.004, 1.095, zt]} i={5} />

      {/* pelat seng bernomor di belakang */}
      <group position={[0, 0.6, -zt - 0.004]} rotation={[0, Math.PI, 0.03]}>
        <B p={[0, 0, 0]} s={[0.074, 0.048, 0.004]} c="#8b939c" m={0.7} r={0.45} />
        <Teks teks="47" tinggi={0.024} p={[0, 0, 0.004]} c={GELAP[2]} />
        {[-0.029, 0.029].map((x) => <Bola key={x} p={[x, 0, 0.003]} rad={0.0035} c={KARAT[0]} m={0.6} seg={8} ud={TANPA_GARIS} />)}
      </group>

      {/* ===== topi salju ===== */}
      {/* puncak: dua lereng mengikuti ujung lancip */}
      <TopiSalju p={[0, PUNCAK + 0.002, 0]} w={LT + 0.034} d={TB + 0.034} h={0.058} i={3} atap={0.55} />
      <Bola p={[-0.008, PUNCAK + 0.028, 0]} rad={0.034} scale={[1.15, 0.8, 0.95]} c={SALJU[2]} r={0.92} ud={TANPA_GARIS} />
      {[-1, 1].map((s) => {
        const w = PL / 2 - LT / 2 + 0.02;
        return (
          <group key={'sn' + s}>
            <TopiSalju p={[s * (LT / 2 + w / 2 - 0.006), YL + LT / 2 + 0.002, 0.006]} w={w} d={TB + 0.032} h={s < 0 ? 0.056 : 0.044} i={s + 7} />
            <TopiSalju p={[s * (LT / 2 + 0.03), YL + LT / 2 + 0.016, 0.004]} w={0.1} d={TB + 0.012} h={0.046} i={s + 17} c={SALJU[0]} />
          </group>
        );
      })}
      {/* salju tertiup menempel di sisi & sudut persilangan */}
      {deret(46).map((k) => {
        const s = k % 2 ? 1 : -1;
        const diLengan = k < 24;
        const x = diLengan ? s * antara(k + 900, 0.06, 0.31) : antara(k + 910, -0.05, 0.05);
        const y = diLengan ? YL - LT / 2 + antara(k + 920, 0.003, 0.022) : antara(k + 930, 0.19, 0.31);
        const z = diLengan ? ZM : zt;
        return <Bola key={'f' + k} p={[x, y, z]} rad={antara(k + 940, 0.0025, 0.0065)} scale={[1.3, 0.8, 0.35]} c={SALJU[k % 5]} seg={8} ud={TANPA_GARIS} />;
      })}

      {/* es gantung di bawah lengan */}
      {deret(13).map((k) => {
        const s = k % 2 ? 1 : -1;
        const x = s * (0.085 + Math.floor(k / 2) * 0.036 + acak(k + 30) * 0.012);
        return <Es key={'es' + k} p={[x, YL - LT / 2 + 0.001, antara(k + 31, -0.012, 0.03)]} h={antara(k + 32, 0.022, 0.085)} rad={antara(k + 33, 0.0045, 0.0085)} />;
      })}
      {/* bibir salju beku di bawah lengan */}
      {[-1, 1].map((s) => (
        <Pipa key={'bb' + s} titik={[[s * 0.07, YL - 0.054, ZM - 0.008], [s * 0.15, YL - 0.058, ZM - 0.006], [s * 0.23, YL - 0.054, ZM - 0.008], [s * 0.31, YL - 0.056, ZM - 0.007]]}
          t={0.0055} c="#dcebfb" r={0.35} />
      ))}
    </group>
  );
};

/* ================= angka (digambar dari goresan) ================= */
const elips = (cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, n = 22) =>
  deret(n + 1).map((k) => { const a = a0 + (a1 - a0) * (k / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
/* koordinat: lebar -0,3..0,3, tinggi -0,5..0,5 */
const ANGKA = {
  0: [elips(0, 0, 0.27, 0.5)],
  1: [[[-0.2, 0.27], [0.04, 0.5], [0.04, -0.5]], [[-0.2, -0.5], [0.26, -0.5]]],
  2: [[...elips(0, 0.23, 0.26, 0.27, Math.PI * 0.95, -Math.PI * 0.2), [-0.27, -0.5], [0.29, -0.5]]],
  3: [elips(-0.01, 0.25, 0.25, 0.25, Math.PI * 0.85, -Math.PI / 2), elips(-0.01, -0.25, 0.27, 0.25, Math.PI / 2, -Math.PI * 0.85)],
  4: [[[0.12, -0.5], [0.12, 0.5], [-0.29, -0.18], [0.29, -0.18]]],
  5: [[[0.24, 0.5], [-0.2, 0.5], [-0.23, 0.04], ...elips(-0.02, -0.19, 0.28, 0.31, Math.PI * 0.68, -Math.PI * 0.8)]],
  6: [elips(0, -0.2, 0.27, 0.3), [...elips(0.04, 0.08, 0.31, 0.42, Math.PI * 0.28, Math.PI), [-0.27, -0.2]]],
  7: [[[-0.28, 0.5], [0.28, 0.5], [-0.07, -0.5]]],
  8: [elips(0, 0.255, 0.23, 0.245), elips(0, -0.245, 0.27, 0.255)],
  9: [elips(0, 0.2, 0.27, 0.3), [[0.27, 0.2], ...elips(-0.04, -0.08, 0.31, 0.42, 0, -Math.PI * 0.72)]],
};
function Goresan({ titik, t, c }) {
  const g = useMemo(() => {
    const jalur = new THREE.CurvePath();
    for (let k = 0; k < titik.length - 1; k++) {
      jalur.add(new THREE.LineCurve3(new THREE.Vector3(titik[k][0], titik[k][1], 0), new THREE.Vector3(titik[k + 1][0], titik[k + 1][1], 0)));
    }
    return new THREE.TubeGeometry(jalur, Math.max(24, titik.length * 5), t, 8, false);
  }, [titik, t]);
  return (
    <group>
      <mesh geometry={g} scale={[1, 1, 0.4]} userData={TANPA_GARIS}><M c={c} r={0.6} /></mesh>
      {titik.map((v, k) => (k === 0 || k === titik.length - 1 || titik.length < 8 ? (
        <mesh key={k} position={[v[0], v[1], 0]} scale={[1, 1, 0.4]} userData={TANPA_GARIS}>
          <sphereGeometry args={[t, 10, 8]} /><M c={c} r={0.6} />
        </mesh>
      ) : null))}
    </group>
  );
}
function Teks({ teks, tinggi, p, c }) {
  const huruf = String(teks).split('');
  const jarak = tinggi * 0.82;
  return (
    <group position={p}>
      {huruf.map((h, i) => (
        <group key={i} position={[(i - (huruf.length - 1) / 2) * jarak, 0, 0]}>
          {(ANGKA[h] || []).map((garis, k) => (
            <Goresan key={k} titik={garis.map(([x, y]) => [x * tinggi, y * tinggi])} t={tinggi * 0.078} c={c} />
          ))}
        </group>
      ))}
    </group>
  );
}

/* ================= papan tahun di depan salib ================= */
const PapanTahun = ({ teks }) => {
  const W = 0.34, H = 0.17;
  const geo = useMemo(() => {
    const a = W / 2 - 0.006, b = H / 2 - 0.006;
    const s = new THREE.Shape();
    s.moveTo(-a + 0.012, -b); s.lineTo(a - 0.016, -b); s.lineTo(a, -b + 0.014); s.lineTo(a - 0.003, 0); s.lineTo(a, b - 0.012);
    s.lineTo(a - 0.014, b); s.lineTo(0.03, b - 0.002); s.lineTo(-a + 0.01, b); s.lineTo(-a, b - 0.014); s.lineTo(-a + 0.002, -b + 0.01);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3 });
  }, []);
  const muka = 0.0243;
  return (
    <group>
      {/* dua pasak */}
      {[-0.118, 0.118].map((x, k) => (
        <group key={x} position={[x, 0, -0.018]} rotation={[0, 0, (k ? -1 : 1) * 0.025]}>
          <B p={[0, -0.04, 0]} s={[0.032, 0.25, 0.026]} c={LAPUK[k * 2]} />
          <B p={[0.008, -0.08, 0.0136]} s={[0.002, 0.11, 0.001]} c={GELAP[1]} ud={TANPA_GARIS} />
          <B p={[-0.006, -0.05, 0.0136]} s={[0.0018, 0.08, 0.001]} c={LAPUK[3]} ud={TANPA_GARIS} />
        </group>
      ))}
      <group position={[0, 0.13, 0]}>
        <mesh geometry={geo} position={[0, 0, -0.006]}><M c="#c9c1ac" r={0.85} /></mesh>
        {/* lis tepi dari bilah tipis */}
        {[-1, 1].map((s) => <B key={'h' + s} p={[0, s * (H / 2 - 0.016), muka]} s={[W - 0.026, 0.01, 0.007]} c={LAPUK[s > 0 ? 1 : 0]} />)}
        {[-1, 1].map((s) => <B key={'v' + s} p={[s * (W / 2 - 0.016), 0, muka]} s={[0.01, H - 0.042, 0.007]} c={LAPUK[s > 0 ? 4 : 1]} />)}
        {/* serat & noda papan */}
        {deret(20).map((k) => (
          <B key={'s' + k} p={[antara(k + 200, -0.11, 0.11), -0.058 + k * 0.0061, muka - 0.0056 + (k % 3) * 0.0001]}
            s={[antara(k + 210, 0.025, 0.08), 0.0013, 0.0006]} c={['#b3a992', '#d6d0bd', '#a2987f'][k % 3]} ud={TANPA_GARIS} />
        ))}
        <Bercak p={[-0.115, -0.04, muka - 0.0045]} w={0.045} h={0.03} i={91} c={LAPUK[3]} />
        <Bercak p={[0.12, 0.035, muka - 0.0045]} w={0.026} h={0.045} i={92} c="#a79c86" />
        <Retak p={[0.1, -0.046, muka - 0.0035]} panjang={0.085} i={93} mendatar t={0.0016} />
        {/* tahun */}
        <Teks teks={teks} tinggi={0.082} p={[0, -0.002, muka - 0.003]} c="#29252a" />
        {/* paku sudut */}
        {[-1, 1].map((x) => [-1, 1].map((y) => (
          <group key={x + '' + y} position={[x * 0.138, y * 0.052, muka - 0.002]}>
            <Bola p={[0, 0, 0]} rad={0.0065} scale={[1, 1, 0.6]} c={BESI[1]} m={0.75} r={0.4} seg={10} />
            <Bercak p={[0, -0.011, -0.002]} w={0.007} h={0.022} i={x * 3 + y + 11} c={KARAT[1]} />
          </group>
        )))}
        {/* punggung: dua bilah pengikat */}
        {[-0.118, 0.118].map((x) => <B key={'bk' + x} p={[x, 0, -0.016]} s={[0.036, H - 0.025, 0.012]} c={LAPUK[2]} />)}
        <TopiSalju p={[0, H / 2 + 0.001, 0.004]} w={W + 0.012} d={0.058} h={0.03} i={11} />
        {deret(7).map((k) => (
          <Es key={'e' + k} p={[-0.13 + k * 0.043 + acak(k + 5) * 0.008, -H / 2 + 0.001, 0.012]} h={antara(k + 6, 0.012, 0.038)} rad={0.0042} />
        ))}
      </group>
    </group>
  );
};

/* ================= lentera makam ================= */
const Lentera = ({ frame, malam }) => {
  const k = 1 + Math.sin(frame * 0.47) * 0.11 + Math.sin(frame * 1.19 + 1.4) * 0.07;
  const goyang = Math.sin(frame * 0.31) * 0.09;
  return (
    <group>
      <S p={[0, 0.012, 0]} rt={0.06} rb={0.067} h={0.024} c={BESI[2]} m={0.7} r={0.45} seg={6} />
      <S p={[0, 0.029, 0]} rt={0.052} h={0.012} c={BESI[1]} m={0.75} r={0.4} seg={6} />
      {deret(6).map((j) => {
        const a = (j / 6) * Math.PI * 2;
        return <Batang key={j} a={[Math.cos(a) * 0.048, 0.03, Math.sin(a) * 0.048]} b={[Math.cos(a) * 0.048, 0.152, Math.sin(a) * 0.048]} t={0.0042} c={BESI[0]} m={0.7} r={0.4} />;
      })}
      {/* lilin, lelehan, sumbu, api */}
      <S p={[0, 0.062, 0]} rt={0.022} h={0.056} c="#e8ddc0" e="#6b4a1c" ei={0.6} />
      {deret(4).map((j) => <Bola key={j} p={[Math.cos(j * 1.9) * 0.021, 0.077 - j * 0.007, Math.sin(j * 1.9) * 0.021]} rad={0.0055} scale={[1, 1.8, 1]} c="#f0e7cf" seg={8} ud={TANPA_GARIS} />)}
      <S p={[0, 0.094, 0]} rt={0.0014} h={0.01} c={GELAP[2]} ud={TANPA_GARIS} />
      <group position={[0, 0.097, 0]} rotation={[0, 0, goyang]}>
        <Bola p={[0, 0.014 * k, 0]} rad={0.011} scale={[1, 1.9 * k, 1]} c="#ffb338" e="#ff8a14" ei={1.6} ud={KHUSUS} />
        <Bola p={[0, 0.01, 0.004]} rad={0.0065} scale={[1, 1.6, 1]} c="#fff3c4" e="#ffe08a" ei={1.5} ud={KHUSUS} />
      </group>
      {/* kaca */}
      <S p={[0, 0.092, 0]} rt={0.045} h={0.12} seg={6} open c="#ffd08a" e="#c8761e" ei={malam ? 0.9 : 0.35} op={0.2} r={0.1} />
      {/* tutup */}
      <S p={[0, 0.157, 0]} rt={0.056} h={0.012} c={BESI[1]} m={0.75} r={0.4} seg={6} />
      <mesh position={[0, 0.186, 0]}><coneGeometry args={[0.066, 0.048, 6]} /><M c={BESI[0]} m={0.7} r={0.45} /></mesh>
      <S p={[0, 0.213, 0]} rt={0.012} h={0.016} c={BESI[3]} m={0.8} r={0.35} />
      <Cincin p={[0, 0.238, 0]} R={0.02} t={0.0038} c={BESI[3]} m={0.8} r={0.35} />
      <TopiSalju p={[-0.012, 0.187, -0.012]} w={0.07} d={0.06} h={0.026} i={21} rot={[-0.32, 0, 0.36]} />
      <Bola p={[0, 0.1, 0]} rad={0.085 * k} c="#000000" e="#ff9c28" ei={malam ? 1 : 0.6} op={malam ? 0.2 : 0.08} />
      <pointLight position={[0, 0.11, 0.07]} intensity={(malam ? 0.7 : 0.18) * k} distance={1.6} decay={1.7} color="#ffae52" />
    </group>
  );
};

/* ================= pita kain terikat di tiang ================= */
const Pita = ({ frame }) => {
  const y = 0.755;
  const zt = TB / 2;
  return (
    <group>
      {/* lilitan keliling tiang */}
      {[zt + 0.004, -zt - 0.004].map((z, k) => <B key={z} p={[0, y, z]} s={[LT + 0.01, 0.026, 0.005]} c={PITA[k]} r={0.9} />)}
      {[-1, 1].map((s) => <B key={'w' + s} p={[s * (LT / 2 + 0.004), y, 0]} s={[0.005, 0.026, TB + 0.012]} c={PITA[1]} r={0.9} />)}
      <B p={[0, y + 0.007, zt + 0.0072]} s={[LT + 0.006, 0.0022, 0.001]} c={PITA[2]} ud={TANPA_GARIS} />
      {/* simpul & dua gelung */}
      <group position={[0.024, y, zt + 0.012]}>
        {[-1, 1].map((s) => (
          <Cincin key={s} p={[s * 0.026, 0.004 + s * 0.002, 0]} R={0.021} t={0.0075} scale={[1.2, 0.68, 0.6]} rot={[0, 0, s * 0.28]} c={PITA[s > 0 ? 0 : 2]} r={0.9} />
        ))}
        <Bola p={[0, 0, 0.004]} rad={0.014} scale={[1, 1.1, 0.75]} c={PITA[1]} />
      </group>
      {/* ekor pita berkibar */}
      {[0, 1].map((e) => {
        const n = e ? 9 : 11;
        const titik = deret(n + 1).map((k) => {
          const u = k / n;
          return [
            0.024 + (e ? 0.05 : -0.004) * u + Math.sin(frame / 6 - k * 0.62 + e * 2) * 0.022 * u,
            y - 0.008 - k * 0.019 + Math.sin(frame / 8 - k * 0.5 + e) * 0.007 * u,
            zt + 0.016 + e * 0.006 + (0.5 + 0.5 * Math.sin(frame / 7 - k * 0.7 + e)) * 0.04 * u,
          ];
        });
        return (
          <group key={e}>
            {deret(n).map((k) => {
              const a = new THREE.Vector3(...titik[k]), b = new THREE.Vector3(...titik[k + 1]);
              const d = b.clone().sub(a);
              const L = d.length();
              const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
              return (
                <group key={k} position={a.add(b).multiplyScalar(0.5)} quaternion={q}>
                  <group rotation={[0, Math.sin(frame / 7 - k * 0.6 + e) * 0.45, 0]}>
                    <B p={[0, 0, 0]} s={[0.026, L * 1.14, 0.0028]} c={PITA[(e + (k > n - 3 ? 1 : 0)) % 3]} r={0.9} ud={k % 3 ? TANPA_GARIS : undefined} />
                    <B p={[0.008, 0, 0.002]} s={[0.0022, L * 1.1, 0.0008]} c="#d8a7a0" ud={TANPA_GARIS} />
                  </group>
                </group>
              );
            })}
          </group>
        );
      })}
    </group>
  );
};

/* ================= batu, rumput, bunga, ranting ================= */
const Batu = ({ x, z, s, i }) => {
  const y = permukaan(x, z);
  return (
    <group position={[x, y, z]} rotation={[0, acak(i) * 6, 0]}>
      <mesh position={[0, s * 0.38, 0]} rotation={[acak(i + 1) * 0.5, 0, acak(i + 2) * 0.5]} scale={[1.3, 0.75, 1]}>
        <dodecahedronGeometry args={[s, 0]} /><M c={BATU[i % 5]} r={0.95} flat />
      </mesh>
      <Bola p={[-s * 0.05, s * 0.84, 0]} rad={s} scale={[0.9, 0.34, 0.72]} c={SALJU[i % 3]} r={0.92} ud={TANPA_GARIS} />
      {[0, 1, 2].map((k) => (
        <Bola key={k} p={[Math.cos(k * 2.2 + i) * s * 1.05, s * (0.36 + k * 0.1), Math.sin(k * 2.2 + i) * s * 0.8]} rad={s * 0.12} scale={[1, 0.6, 1]}
          c={k ? '#8b8d86' : '#6d7358'} seg={7} ud={TANPA_GARIS} />
      ))}
      {/* salju menimbun kaki batu */}
      <Bola p={[s * 0.5, 0, s * 0.35]} rad={s} scale={[1, 0.36, 0.9]} c={SALJU[4]} r={0.95} ud={TANPA_GARIS} />
    </group>
  );
};

const Rumput = ({ x, z, i, s = 1, frame, kapas }) => {
  const y = permukaan(x, z) - 0.006;
  return (
    <group position={[x, y, z]} scale={s}>
      {deret(15).map((k) => {
        const a = acak(i + k) * Math.PI * 2, r = antara(i + k * 3, 0.012, 0.06);
        const h = antara(i + k * 5, 0.055, 0.15);
        const angin = Math.sin(frame / 9 + i + k * 0.4) * 0.007;
        const tengah = [Math.cos(a) * r * 0.55 + angin * 0.4, h * 0.65, Math.sin(a) * r * 0.55];
        const ujung = [Math.cos(a) * r * 1.35 + angin, h, Math.sin(a) * r * 1.35];
        const c = RUMPUT[(i + k) % 5];
        return (
          <group key={k}>
            <Batang a={[Math.cos(a) * r * 0.15, 0, Math.sin(a) * r * 0.15]} b={tengah} t={0.0032} t2={0.0022} c={c} seg={5} />
            <Batang a={tengah} b={ujung} t={0.0022} t2={0.0006} c={c} seg={5} />
            {kapas && k % 5 === 0 ? (
              <group position={ujung}>
                <Bola p={[0, 0.006, 0]} rad={0.012} scale={[1, 1.15, 1]} c="#e6e2d8" seg={9} ud={TANPA_GARIS} />
                {[0, 1, 2, 3].map((j) => <Bola key={j} p={[Math.cos(j * 1.57) * 0.009, 0.009, Math.sin(j * 1.57) * 0.009]} rad={0.0065} c="#f2efe6" seg={7} ud={TANPA_GARIS} />)}
              </group>
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

/* seikat bunga kering membeku, tergeletak di salju */
const BungaBeku = () => {
  const x0 = 0.15, z0 = 0.27;
  const pangkal = [x0 + 0.13, permukaan(x0 + 0.13, z0 - 0.015) + 0.009, z0 - 0.015];
  return (
    <group>
      {deret(7).map((k) => {
        const x = x0 - 0.04 - acak(k + 3) * 0.055, z = z0 - 0.055 + k * 0.019;
        const ujung = [x, permukaan(x, z) + 0.018 + (k % 3) * 0.006, z];
        const tengah = [(x + pangkal[0]) / 2, permukaan((x + pangkal[0]) / 2, (z + pangkal[2]) / 2) + 0.016, (z + pangkal[2]) / 2];
        return (
          <group key={k}>
            <Pipa titik={[pangkal, tengah, ujung]} t={0.0028} c={['#5d6a45', '#6f6a41', '#4f5c40'][k % 3]} seg={12} />
            {deret(6).map((j) => (
              <Bola key={j} p={[ujung[0] + Math.cos(j * 1.047) * 0.012, ujung[1] + 0.001, ujung[2] + Math.sin(j * 1.047) * 0.012]} rad={0.0085} scale={[1, 0.5, 1]}
                c={['#a8404e', '#d8cfbd', '#7f5a8c', '#b5564a'][k % 4]} seg={8} ud={TANPA_GARIS} />
            ))}
            <Bola p={[ujung[0], ujung[1] + 0.005, ujung[2]]} rad={0.0065} c="#cfa13c" seg={8} ud={TANPA_GARIS} />
            <Bola p={[tengah[0], tengah[1] + 0.004, tengah[2] + 0.008]} rad={0.012} scale={[1.7, 0.25, 0.7]} rot={[0, k, 0]} c="#67744c" seg={8} ud={TANPA_GARIS} />
          </group>
        );
      })}
      {/* tali pengikat */}
      <Cincin p={[x0 + 0.095, permukaan(x0 + 0.095, z0 - 0.012) + 0.014, z0 - 0.012]} R={0.017} t={0.0045} rot={[0, Math.PI / 2, 0]} c="#b49a6a" />
    </group>
  );
};

const Ranting = ({ x, z, i }) => {
  const a = acak(i) * Math.PI * 2;
  const L = antara(i + 1, 0.07, 0.13);
  const x1 = x + Math.cos(a) * L, z1 = z + Math.sin(a) * L;
  const xm = (x + x1) / 2, zm = (z + z1) / 2;
  return (
    <group>
      <Pipa titik={[[x, permukaan(x, z) + 0.002, z], [xm, permukaan(xm, zm) + 0.01, zm], [x1, permukaan(x1, z1) + 0.003, z1]]} t={0.0032} c={GELAP[i % 3]} seg={10} />
      <Batang a={[xm, permukaan(xm, zm) + 0.01, zm]} b={[xm + Math.cos(a + 0.9) * 0.035, permukaan(xm, zm) + 0.028, zm + Math.sin(a + 0.9) * 0.035]} t={0.0022} t2={0.001} c={GELAP[(i + 1) % 3]} />
    </group>
  );
};

/* ================= detail permukaan salju ================= */
const DetailSalju = () => (
  <group>
    {/* gumpalan & bongkah kecil */}
    {deret(110).map((k) => {
      const a = acak(k + 1100) * Math.PI * 2, q = Math.sqrt(acak(k + 1200)) * 0.97;
      const x = Math.cos(a) * RX * q, z = Math.sin(a) * RZ * q;
      const s = antara(k + 1300, 0.005, 0.018);
      return (
        <mesh key={k} position={[x, permukaan(x, z) + s * 0.1, z]} rotation={[acak(k) * 3, acak(k + 1) * 3, 0]} scale={[1.3, 0.55, 1]} userData={TANPA_GARIS}>
          <dodecahedronGeometry args={[s, 1]} /><M c={SALJU[k % 5]} r={0.95} />
        </mesh>
      );
    })}
    {/* kerikil tersembul */}
    {deret(34).map((k) => {
      const a = acak(k + 1400) * Math.PI * 2, q = antara(k + 1500, 0.72, 1.04);
      const x = Math.cos(a) * RX * q, z = Math.sin(a) * RZ * q;
      const s = antara(k + 1600, 0.007, 0.019);
      return (
        <mesh key={'k' + k} position={[x, permukaan(x, z) + s * 0.25, z]} rotation={[acak(k + 2) * 3, acak(k + 3) * 3, 0]} scale={[1.2, 0.65, 1]} userData={TANPA_GARIS}>
          <dodecahedronGeometry args={[s, 0]} /><M c={k % 6 === 0 ? '#8a6f55' : BATU[k % 5]} r={0.95} flat />
        </mesh>
      );
    })}
    {/* tumpukan salju terdorong angin di kaki tiang */}
    {deret(11).map((k) => {
      const a = (k / 11) * Math.PI * 2;
      const x = Math.cos(a) * 0.074, z = -0.12 + Math.sin(a) * 0.052;
      return <Bola key={'t' + k} p={[x, permukaan(x, z) + 0.004, z]} rad={antara(k + 1700, 0.032, 0.05)} scale={[1.15, 0.58, 1]} c={SALJU[[0, 2, 4][k % 3]]} r={0.95} ud={TANPA_GARIS} />;
    })}
  </group>
);

/* serbuk salju tertiup & kilau es */
const Angin = ({ frame }) => (
  <group>
    {deret(34).map((k) => {
      const laju = antara(k + 40, 0.004, 0.009);
      const u = (acak(k + 41) + frame * laju) % 1;
      const x = -0.55 + u * 1.1;
      const z = antara(k + 42, -0.36, 0.36);
      const y = permukaan(x, z) + 0.012 + Math.sin(u * Math.PI) * antara(k + 43, 0.008, 0.07) + Math.sin(frame / 5 + k) * 0.004;
      return <Bola key={k} p={[x, y, z]} rad={antara(k + 44, 0.0022, 0.0045) * Math.sin(u * Math.PI)} c="#ffffff" e="#8fa6c8" seg={6} ud={KHUSUS} />;
    })}
    {deret(22).map((k) => {
      const a = acak(k + 50) * Math.PI * 2, q = Math.sqrt(acak(k + 51)) * 0.9;
      const x = Math.cos(a) * RX * q, z = Math.sin(a) * RZ * q;
      const s = Math.pow(Math.max(0, Math.sin(frame / 6 + k * 2.7)), 6);
      return (
        <mesh key={'g' + k} position={[x, permukaan(x, z) + 0.012, z]} scale={0.3 + s} userData={KHUSUS}>
          <octahedronGeometry args={[0.0055, 0]} /><M c="#ffffff" e="#bfe0ff" ei={0.3 + s} />
        </mesh>
      );
    })}
  </group>
);

/* ================= komponen utama ================= */
export default function SalibKayuBersalju({ warna, malam = false, frame = 0, tahun = '1918' }) {
  const gundukan = useMemo(buatGundukan, []);
  const cat = useMemo(() => {
    if (!warna) return CAT;
    const dasar = new THREE.Color(warna);
    return [0, -0.05, 0.035, -0.1, -0.025].map((d) => '#' + dasar.clone().offsetHSL(0, 0, d).getHexString());
  }, [warna]);
  const f = frame || 0;
  const zSalib = -0.12;
  return (
    <group rotation={[0, Math.PI / 2, 0]}>
      <mesh geometry={gundukan} userData={TANPA_GARIS}><meshStandardMaterial vertexColors roughness={0.94} emissive="#1b2740" emissiveIntensity={0.35} /></mesh>

      {/* salib, sedikit miring karena tanah beku-cair */}
      <group position={[0, 0, zSalib]} rotation={[-0.018, 0, 0.032]}>
        <Salib cat={cat} />
        <Pita frame={f} />
      </group>

      {/* papan tahun di depan */}
      <group position={[-0.02, permukaan(-0.02, 0.17) - 0.004, 0.17]} rotation={[-0.2, 0.04, -0.025]}>
        <PapanTahun teks={tahun} />
      </group>
      {[-0.138, 0.098].map((x, k) => (
        <Bola key={x} p={[x, permukaan(x, 0.175), 0.175]} rad={0.04} scale={[1.2, 0.5, 1]} c={SALJU[k * 2]} r={0.95} ud={TANPA_GARIS} />
      ))}

      <group position={[-0.29, permukaan(-0.29, 0.15) - 0.008, 0.15]} rotation={[0.03, 0.4, 0.04]}>
        <Lentera frame={f} malam={malam} />
      </group>

      <BungaBeku />

      {/* batu pembatas */}
      {[
        [-0.46, 0.06, 0.052], [-0.4, 0.21, 0.04], [-0.27, 0.34, 0.046], [-0.09, 0.41, 0.034], [0.08, 0.42, 0.047], [0.26, 0.35, 0.036],
        [0.41, 0.2, 0.055], [0.48, 0.02, 0.038], [0.42, -0.18, 0.047], [0.27, -0.33, 0.04], [0.07, -0.4, 0.056], [-0.14, -0.39, 0.038],
        [-0.33, -0.29, 0.05], [-0.45, -0.13, 0.034], [0.2, -0.1, 0.028], [-0.21, -0.17, 0.032],
      ].map(([x, z, s], k) => <Batu key={k} x={x} z={z} s={s} i={k + 5} />)}

      {/* rumput kering & bunga kapas */}
      {[
        [-0.36, -0.2, 1.25, 1], [-0.17, -0.27, 1.1, 0], [0.31, -0.2, 1.35, 1], [0.37, 0.06, 0.95, 0], [-0.4, 0.04, 0.9, 1],
        [0.33, 0.26, 0.7, 0], [-0.17, 0.32, 0.65, 0], [0.12, -0.24, 0.9, 1], [0.46, -0.08, 0.7, 0], [-0.09, -0.15, 0.75, 0],
      ].map(([x, z, s, kapas], k) => <Rumput key={k} x={x} z={z} s={s} i={k * 23 + 4} frame={f} kapas={!!kapas} />)}

      {[[-0.34, -0.06], [0.24, 0.1], [0.14, -0.34], [-0.16, 0.25], [0.35, -0.08]].map(([x, z], k) => <Ranting key={k} x={x} z={z} i={k * 9 + 2} />)}

      <DetailSalju />
      <Angin frame={f} />
    </group>
  );
}
