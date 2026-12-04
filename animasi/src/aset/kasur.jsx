import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Kasur single (dipan kayu jati-cokelat + kasur busa 90x200-an), mengacu dipan rumah Indonesia:
 *  - panjang ±2,0 m (sumbu X, kepala di -X, kaki/depan di +X), lebar ±0,93 m (sumbu Z), permukaan kasur ±45 cm.
 *  - rangka kayu cokelat #8A5A3B: 4 tiang (kepala 0,95 m bertopi bubutan, kaki 0,6 m), rel samping & rel ujung,
 *    sandaran kepala berpapan vertikal + lis atas + medali ukir, papan kaki, kaki tengah, tutup baut ranjang kuningan,
 *    pasak kayu, serat kayu, mata kayu, tepi aus.
 *  - kasur busa berlapis kain quilting krem: jahitan kotak, lekuk tufting, lubang angin, tali pegangan, label "LELAP" fiktif.
 *  - sprei krem #F5EBD8 menjuntai dengan lipatan bergelombang + kelim, kerutan di permukaan, selimut terlipat di kaki,
 *    satu bantal bersarung dengan lis jahitan & lidah sarung.
 *  - di lantai: sepasang sandal jepit & keranjang rotan di kolong.
 *
 * Animasi (deterministik dari frame): seluruh dipan memantul pendek (naik ±10 cm) saat sentakan, lalu 2 pantulan kecil;
 * kasur memampat saat mendarat, bantal tertinggal sedikit lalu jatuh, juntaian sprei bergoyang, debu mengepul di kaki.
 *
 * Props tambahan (opsional):
 *   sentak : detik (angka) atau daftar detik kapan sentakan terjadi. Bawaan: tiap 2,5 dtk mulai 0,4 dtk;
 *            saat bergerak=true: tiap 0,6 dtk.
 *   warna  : warna sprei (bawaan krem #F5EBD8)
 */
export const meta = {
  nama: 'kasur',
  jenis: 'properti',
  keterangan: 'kasur single dipan kayu cokelat 2 x 0,9 m tinggi 45 cm, kasur & sprei krem, satu bantal, selimut terlipat; memantul ±10 cm saat sentakan',
  ukuran: 2.0,
};

/* ---------- utilitas ---------- */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const nada = (hex, dl = 0, ds = 0) => {
  const c = new THREE.Color(hex); const h = {}; c.getHSL(h);
  c.setHSL(h.h, klem(h.s + ds), klem(h.l + dl));
  return '#' + c.getHexString();
};
const pilih = (arr, i) => arr[Math.floor(acak(i) * arr.length) % arr.length];

/* ---------- palet ---------- */
const KAYU = ['#8A5A3B', '#7f5235', '#94623f', '#83553a', '#9a6845', '#7a4e31'];
const KAYU_GELAP = ['#5e3a22', '#68412a', '#553320', '#6f472d'];
const KAYU_TERANG = ['#a87a55', '#b3845c', '#9f7150'];
const KREM = '#F5EBD8';
const KASUR_KAIN = ['#efe4cf', '#e9dcc4', '#f3e9d6', '#e4d6bc'];
const JAHIT = '#d4c3a3';
const KUNINGAN = ['#c9a24a', '#b08a38', '#dcb860'];
const SELIMUT = ['#c9a27a', '#bb926a', '#d4b08a', '#b4885e'];
const GARIS_SELIMUT = ['#9c7a52', '#8a6a45'];
const ROTAN = ['#c49a5c', '#b48848', '#d2aa6c', '#a87c40', '#bf9352'];

/* ---------- material & bentuk dasar ---------- */
const M = ({ c, r = 0.7, m = 0, e, ei = 1, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null || op > 0.6} />
);
const ud = (tipis) => (tipis ? { garisTipis: 0 } : undefined);
const K = ({ p = [0, 0, 0], s, c, r, m, rot, op, tipis }) => (
  <mesh position={p} rotation={rot} userData={ud(tipis)}>
    <boxGeometry args={s} /><M c={c} r={r} m={m} op={op} />
  </mesh>
);
const S = ({ p = [0, 0, 0], r, rb, h, c, seg = 24, rot, rr, m, op, tipis }) => (
  <mesh position={p} rotation={rot} userData={ud(tipis)}>
    <cylinderGeometry args={[r, rb ?? r, h, seg]} /><M c={c} r={rr} m={m} op={op} />
  </mesh>
);
const B = ({ p = [0, 0, 0], r, c, sc, rr, m, op, seg = 20, tipis, rot }) => (
  <mesh position={p} scale={sc} rotation={rot} userData={ud(tipis)}>
    <sphereGeometry args={[r, seg, Math.max(8, Math.round(seg * 0.7))]} /><M c={c} r={rr} m={m} op={op} />
  </mesh>
);
const Kap = ({ p = [0, 0, 0], r, l, c, rot, sc, rr, tipis }) => (
  <mesh position={p} rotation={rot} scale={sc} userData={ud(tipis)}>
    <capsuleGeometry args={[r, l, 6, 14]} /><M c={c} r={rr} />
  </mesh>
);
const To = ({ p = [0, 0, 0], R, t, c, rot, rr, m, seg = 28, tipis }) => (
  <mesh position={p} rotation={rot} userData={ud(tipis)}>
    <torusGeometry args={[R, t, 8, seg]} /><M c={c} r={rr} m={m} />
  </mesh>
);

/* balok bertepi bulat (extrude + bevel), ukuran total w(x) × h(y) × d(z), berpusat */
const bentukBulat = (w, h, r) => {
  const s = new THREE.Shape(); const a = w / 2, b = h / 2; const rr = Math.max(0.0005, Math.min(r, a * 0.9, b * 0.9));
  s.moveTo(-a + rr, -b); s.lineTo(a - rr, -b); s.quadraticCurveTo(a, -b, a, -b + rr);
  s.lineTo(a, b - rr); s.quadraticCurveTo(a, b, a - rr, b); s.lineTo(-a + rr, b);
  s.quadraticCurveTo(-a, b, -a, b - rr); s.lineTo(-a, -b + rr); s.quadraticCurveTo(-a, -b, -a + rr, -b);
  return s;
};
const Balok = ({ p = [0, 0, 0], w, h, d, r = 0.004, bv = 0.004, c, rr = 0.75, m = 0, rot, sc, tipis, seg = 3 }) => {
  const geo = useMemo(() => {
    const dd = Math.max(0.0005, d - 2 * bv);
    const g = new THREE.ExtrudeGeometry(bentukBulat(w - 2 * bv, h - 2 * bv, r), {
      depth: dd, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: seg, curveSegments: 8,
    });
    g.translate(0, 0, -dd / 2);
    return g;
  }, [w, h, d, r, bv, seg]);
  return <mesh geometry={geo} position={p} rotation={rot} scale={sc} userData={ud(tipis)}><M c={c} r={rr} m={m} /></mesh>;
};
/* balok rebah (tebal d menjadi sumbu Y dunia): w = sumbu X, h = sumbu Z */
const Rebah = ({ p, ...rest }) => <group position={p} rotation={[-Math.PI / 2, 0, 0]}><Balok {...rest} /></group>;

/* ---------- huruf 5x7 untuk label tenun ---------- */
const HURUF = {
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
};
const Teks = ({ t, p = [0, 0, 0], d = 0.003, c = '#2a2a2a', tebal = 0.0008 }) => {
  const bagian = useMemo(() => {
    const kar = String(t).toUpperCase().split('');
    const total = kar.length * 6 * d - d;
    const out = [];
    kar.forEach((ch, ci) => {
      const g = HURUF[ch]; if (!g) return;
      const xc = -total / 2 + ci * 6 * d;
      g.forEach((baris, r) => {
        let k = 0;
        while (k < 5) {
          if (baris[k] === '1') { let j = k; while (j < 5 && baris[j] === '1') j++; out.push({ x: xc + ((k + j) / 2) * d, y: (3 - r) * d, w: (j - k) * d, k: `${ci}-${r}-${k}` }); k = j; } else k++;
        }
      });
    });
    return out;
  }, [t, d]);
  return (
    <group position={p}>
      {bagian.map((h) => (
        <mesh key={h.k} position={[h.x, h.y, tebal / 2]} userData={{ garisTipis: 0 }}>
          <boxGeometry args={[h.w - d * 0.1, d * 0.9, tebal]} /><M c={c} r={0.6} />
        </mesh>
      ))}
    </group>
  );
};

/* ==================================================================
 *  KAYU: papan dengan serat, mata kayu, tepi aus
 *  Papan berpusat; serat digambar di muka ±Z lokal. arah 'x' = serat mendatar, 'y' = tegak.
 * ================================================================== */
const Papan = ({ p = [0, 0, 0], w, h, t, seed = 0, arah = 'x', c, dua = true, mata = true, aus = true, rot }) => {
  const warna = c || pilih(KAYU, seed);
  const serat = useMemo(() => {
    const panjang = arah === 'x' ? w : h;
    const lintang = arah === 'x' ? h : w;
    const n = Math.max(2, Math.round(lintang / 0.016));
    const out = [];
    for (let k = 0; k < n; k++) {
      const a = acak(seed * 31 + k * 7.1);
      const pos = -lintang / 2 + (k + 0.5) * (lintang / n) + (acak(seed + k * 3.3) - 0.5) * (lintang / n) * 0.5;
      const L = panjang * (0.3 + a * 0.62);
      const off = (acak(seed * 5 + k * 1.7) - 0.5) * (panjang - L);
      out.push({ pos, L, off, c: pilih(KAYU_GELAP, seed * 11 + k), tb: 0.0012 + acak(seed + k) * 0.0012 });
    }
    return out;
  }, [w, h, seed, arah]);
  const mataKayu = mata && acak(seed * 2.7 + 1) < 0.55;
  const mx = (acak(seed * 3.9) - 0.5) * w * 0.6;
  const my = (acak(seed * 4.3) - 0.5) * h * 0.6;
  const sisi = dua ? [1, -1] : [1];
  return (
    <group position={p} rotation={rot}>
      <Balok w={w} h={h} d={t} r={0.002} bv={Math.min(0.003, t * 0.2)} c={warna} rr={0.78} />
      {sisi.map((sg) => (
        <group key={sg} position={[0, 0, sg * (t / 2 + 0.0004)]}>
          {serat.map((s, i) => (
            <mesh key={i} position={arah === 'x' ? [s.off, s.pos, 0] : [s.pos, s.off, 0]} userData={{ garisTipis: 0 }}>
              <boxGeometry args={arah === 'x' ? [s.L, s.tb, 0.0008] : [s.tb, s.L, 0.0008]} /><M c={s.c} r={0.85} />
            </mesh>
          ))}
          {mataKayu ? (
            <group position={[mx, my, 0]}>
              <B r={0.009} c="#4a2c18" sc={arah === 'x' ? [1.6, 0.8, 0.12] : [0.8, 1.6, 0.12]} tipis />
              <mesh rotation={[0, 0, arah === 'x' ? 0 : Math.PI / 2]} scale={[1.7, 1, 0.2]} userData={{ garisTipis: 0 }}>
                <torusGeometry args={[0.013, 0.0016, 6, 24]} /><M c="#5a3620" r={0.85} />
              </mesh>
            </group>
          ) : null}
        </group>
      ))}
      {aus ? (
        /* tepi atas sedikit aus (lebih terang) */
        <K p={[0, h / 2 - 0.0015, 0]} s={[w * 0.92, 0.002, t * 0.9]} c={pilih(KAYU_TERANG, seed + 9)} tipis />
      ) : null}
    </group>
  );
};

/* tiang ranjang persegi dengan alur cincin, topi & finial bubutan */
const profilFinial = (besar) => {
  const k = besar;
  return [
    [0, 0], [0.03 * k, 0], [0.034 * k, 0.006 * k], [0.026 * k, 0.012 * k], [0.018 * k, 0.018 * k],
    [0.016 * k, 0.026 * k], [0.026 * k, 0.04 * k], [0.032 * k, 0.055 * k], [0.03 * k, 0.07 * k],
    [0.02 * k, 0.082 * k], [0.008 * k, 0.09 * k], [0.006 * k, 0.096 * k], [0.009 * k, 0.1 * k], [0, 0.106 * k],
  ].map(([x, y]) => new THREE.Vector2(x, y));
};
const Finial = ({ p, besar = 1, c }) => {
  const pts = useMemo(() => profilFinial(besar), [besar]);
  return (
    <mesh position={p}>
      <latheGeometry args={[pts, 32]} /><M c={c} r={0.6} />
    </mesh>
  );
};

const Tiang = ({ x, z, tinggi, seed, besarFinial = 1 }) => {
  const c = pilih(KAYU, seed);
  const s = 0.07;
  const pad = 0.008;
  const y0 = pad;
  const h = tinggi - y0 - 0.03;
  const cincin = tinggi > 0.8 ? [0.12, 0.33, 0.58, 0.8] : [0.12, 0.33, 0.48];
  return (
    <group position={[x, 0, z]}>
      {/* bantalan karet kaki */}
      <S p={[0, pad / 2, 0]} r={0.03} h={pad} c="#2b2622" rr={0.95} />
      {/* batang tiang */}
      <Balok p={[0, y0 + h / 2, 0]} w={s} h={h} d={s} r={0.006} bv={0.005} c={c} rr={0.75} />
      {/* serat tegak di 4 muka */}
      {[0, 1, 2, 3].map((f) => (
        <group key={f} rotation={[0, (f * Math.PI) / 2, 0]}>
          {[0, 1, 2].map((k) => {
            const L = h * (0.35 + acak(seed * 7 + f * 3 + k) * 0.55);
            const yo = (acak(seed * 13 + f + k * 5) - 0.5) * (h - L);
            return (
              <mesh key={k} position={[-0.022 + k * 0.022 + (acak(seed + f + k) - 0.5) * 0.008, y0 + h / 2 + yo, s / 2 + 0.0004]} userData={{ garisTipis: 0 }}>
                <boxGeometry args={[0.0016, L, 0.0008]} /><M c={pilih(KAYU_GELAP, seed + f * 4 + k)} r={0.85} />
              </mesh>
            );
          })}
        </group>
      ))}
      {/* alur cincin dekoratif */}
      {cincin.map((yy, i) => (
        <group key={i}>
          <K p={[0, yy, 0]} s={[s + 0.004, 0.006, s + 0.004]} c={pilih(KAYU_GELAP, seed + i * 9)} />
          <K p={[0, yy + 0.008, 0]} s={[s + 0.002, 0.003, s + 0.002]} c={pilih(KAYU_TERANG, seed + i)} tipis />
        </group>
      ))}
      {/* topi tiang bertingkat */}
      <Balok p={[0, tinggi - 0.022, 0]} w={s + 0.016} h={0.016} d={s + 0.016} r={0.004} bv={0.004} c={nada(c, -0.03)} />
      <Balok p={[0, tinggi - 0.008, 0]} w={s + 0.006} h={0.012} d={s + 0.006} r={0.004} bv={0.003} c={nada(c, 0.02)} />
      {/* finial bubutan */}
      <Finial p={[0, tinggi - 0.002, 0]} besar={besarFinial} c={nada(c, 0.03)} />
      {/* sudut aus pada topi */}
      <K p={[0.04, tinggi - 0.014, 0.04]} s={[0.012, 0.004, 0.012]} c={pilih(KAYU_TERANG, seed + 2)} tipis />
    </group>
  );
};

/* tutup baut ranjang kuningan (bidang menghadap +Z lokal) */
const TutupBaut = ({ p, rot, seed = 0 }) => (
  <group position={p} rotation={rot}>
    <S p={[0, 0, 0.002]} r={0.015} h={0.004} rot={[Math.PI / 2, 0, 0]} c={pilih(KUNINGAN, seed)} rr={0.35} m={0.75} seg={28} />
    <S p={[0, 0, 0.0045]} r={0.011} rb={0.013} h={0.002} rot={[Math.PI / 2, 0, 0]} c={pilih(KUNINGAN, seed + 1)} rr={0.3} m={0.8} seg={28} />
    <K p={[0, 0, 0.006]} s={[0.012, 0.0018, 0.0008]} c="#6d5420" m={0.5} tipis />
  </group>
);
/* pasak kayu bulat (lebih terang) */
const Pasak = ({ p, rot, seed = 0 }) => (
  <group position={p} rotation={rot}>
    <S p={[0, 0, 0.0008]} r={0.006} h={0.0016} rot={[Math.PI / 2, 0, 0]} c={pilih(KAYU_TERANG, seed)} seg={16} tipis />
    <To p={[0, 0, 0.0012]} R={0.006} t={0.0008} c="#5a3620" tipis seg={16} />
  </group>
);

/* ==================================================================
 *  RANGKA DIPAN
 * ================================================================== */
const XH = -0.965;   // pusat tiang kepala
const XF = 0.965;    // pusat tiang kaki
const ZP = 0.43;     // pusat tiang (±)
const RAIL_Y0 = 0.13;
const RAIL_Y1 = 0.27;
const RAIL_T = 0.03;

const RelSamping = ({ sisi }) => {
  const z = sisi * (ZP + 0.015);
  const L = XF - XH - 0.07;
  const hRel = RAIL_Y1 - RAIL_Y0;
  return (
    <group position={[0, 0, z]} rotation={[0, sisi > 0 ? 0 : Math.PI, 0]}>
      <Papan p={[0, (RAIL_Y0 + RAIL_Y1) / 2, 0]} w={L} h={hRel} t={RAIL_T} seed={sisi > 0 ? 3 : 17} arah="x" />
      {/* lis manik di atas rel */}
      <Balok p={[0, RAIL_Y1 + 0.005, 0.002]} w={L} h={0.01} d={RAIL_T + 0.008} r={0.004} bv={0.004} c={pilih(KAYU, sisi + 40)} />
      {/* lis bawah */}
      <Balok p={[0, RAIL_Y0 + 0.004, 0.002]} w={L} h={0.008} d={RAIL_T + 0.006} r={0.003} bv={0.003} c={pilih(KAYU_GELAP, sisi + 41)} />
      {/* alur hias memanjang */}
      <K p={[0, RAIL_Y0 + 0.035, RAIL_T / 2 + 0.0006]} s={[L - 0.04, 0.004, 0.0012]} c="#5a3620" tipis />
      <K p={[0, RAIL_Y1 - 0.03, RAIL_T / 2 + 0.0006]} s={[L - 0.04, 0.004, 0.0012]} c="#5a3620" tipis />
      {/* garis sambungan rel-tiang */}
      {[-L / 2 + 0.002, L / 2 - 0.002].map((xx, i) => (
        <K key={i} p={[xx, (RAIL_Y0 + RAIL_Y1) / 2, RAIL_T / 2 + 0.0006]} s={[0.0025, hRel, 0.0012]} c="#3f2616" tipis />
      ))}
      {/* pasak di ujung rel */}
      {[-L / 2 + 0.03, L / 2 - 0.03].map((xx, i) => (
        <group key={i}>
          <Pasak p={[xx, RAIL_Y0 + 0.05, RAIL_T / 2]} seed={i + sisi * 3} />
          <Pasak p={[xx, RAIL_Y1 - 0.05, RAIL_T / 2]} seed={i + sisi * 5 + 1} />
        </group>
      ))}
      {/* goresan & noda kecil */}
      {[0, 1, 2, 3].map((k) => (
        <K key={k} p={[(acak(sisi * 9 + k) - 0.5) * L * 0.8, RAIL_Y0 + 0.05 + acak(sisi * 3 + k) * 0.07, RAIL_T / 2 + 0.0007]}
          s={[0.02 + acak(k + sisi) * 0.04, 0.0012, 0.0008]} rot={[0, 0, (acak(k * 7 + sisi) - 0.5) * 0.4]} c={pilih(KAYU_TERANG, k + sisi)} tipis />
      ))}
    </group>
  );
};

/* rel ujung (kepala/kaki) di bidang tegak lurus X; lokal +Z menghadap ke arah 'hadap' X */
const RelUjung = ({ x, hadap, seed }) => {
  const L = 2 * ZP - 0.07;
  return (
    <group position={[x, 0, 0]} rotation={[0, hadap > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
      <Papan p={[0, (RAIL_Y0 + RAIL_Y1) / 2, 0]} w={L} h={RAIL_Y1 - RAIL_Y0} t={RAIL_T} seed={seed} arah="x" />
      <Balok p={[0, RAIL_Y0 + 0.004, 0.002]} w={L} h={0.008} d={RAIL_T + 0.006} r={0.003} bv={0.003} c={pilih(KAYU_GELAP, seed + 2)} />
      <K p={[0, RAIL_Y0 + 0.035, RAIL_T / 2 + 0.0006]} s={[L - 0.04, 0.004, 0.0012]} c="#5a3620" tipis />
    </group>
  );
};

/* sandaran kepala: rangka + 6 papan tegak + lis atas + medali ukir */
const SandaranKepala = () => {
  const L = 2 * ZP - 0.07;       // 0.79
  const nP = 6;
  const gap = 0.004;
  const wP = (L - gap * (nP - 1)) / nP;
  const yP0 = RAIL_Y1;
  const yP1 = 0.8;
  return (
    <group position={[XH, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      {/* papan tegak (sedikit masuk) */}
      {Array.from({ length: nP }).map((_, i) => (
        <Papan key={i} p={[-L / 2 + wP / 2 + i * (wP + gap), (yP0 + yP1) / 2, -0.002]} w={wP} h={yP1 - yP0} t={0.02}
          seed={60 + i} arah="y" c={KAYU[(i * 2 + 1) % KAYU.length]} aus={false} />
      ))}
      {/* celah gelap antar papan (alur V) */}
      {Array.from({ length: nP - 1 }).map((_, i) => (
        <K key={i} p={[-L / 2 + (i + 1) * (wP + gap) - gap / 2, (yP0 + yP1) / 2, -0.002]} s={[gap, yP1 - yP0, 0.012]} c="#2e1b0f" />
      ))}
      {/* rel bawah sandaran (terlihat di atas kasur) */}
      <Papan p={[0, 0.49, 0]} w={L} h={0.06} t={0.034} seed={71} arah="x" />
      {/* rel atas + lis bertingkat */}
      <Papan p={[0, 0.84, 0]} w={L} h={0.08} t={0.045} seed={72} arah="x" />
      <Balok p={[0, 0.887, 0]} w={L + 0.012} h={0.014} d={0.056} r={0.005} bv={0.005} c={pilih(KAYU, 73)} />
      <Balok p={[0, 0.9, 0]} w={L + 0.004} h={0.012} d={0.064} r={0.006} bv={0.005} c={pilih(KAYU_TERANG, 74)} />
      <K p={[0, 0.803, 0.024]} s={[L, 0.006, 0.006]} c={pilih(KAYU_GELAP, 75)} />
      <K p={[0, 0.803, -0.024]} s={[L, 0.006, 0.006]} c={pilih(KAYU_GELAP, 76)} />
      {/* medali ukir di dua muka rel atas */}
      {[1, -1].map((sg) => (
        <group key={sg} position={[0, 0.84, sg * 0.0235]} rotation={[0, sg > 0 ? 0 : Math.PI, 0]}>
          <mesh scale={[2.2, 1, 0.25]}><sphereGeometry args={[0.025, 28, 16]} /><M c={pilih(KAYU_TERANG, 80)} r={0.6} /></mesh>
          <mesh scale={[2.2, 1, 1]}><torusGeometry args={[0.027, 0.003, 8, 36]} /><M c="#5a3620" r={0.7} /></mesh>
          {/* daun ukir di kiri-kanan medali */}
          {[-1, 1].map((d) => (
            <group key={d}>
              {[0, 1, 2].map((k) => (
                <mesh key={k} position={[d * (0.08 + k * 0.035), (k % 2 ? 0.006 : -0.006), 0.002]} rotation={[0, 0, d * (0.4 - k * 0.3)]} scale={[1, 0.45, 0.2]} userData={{ garisTipis: 0 }}>
                  <sphereGeometry args={[0.018, 16, 10]} /><M c={pilih(KAYU, 81 + k)} r={0.65} />
                </mesh>
              ))}
              <K p={[d * 0.12, 0, 0.001]} s={[0.12, 0.003, 0.002]} c="#5a3620" tipis />
            </group>
          ))}
          <B p={[0, 0, 0.006]} r={0.007} c={pilih(KUNINGAN, 3)} m={0.7} rr={0.35} sc={[1, 1, 0.6]} />
        </group>
      ))}
      {/* pasak di rel atas & bawah */}
      {[-1, 1].map((d) => (
        <group key={d}>
          <Pasak p={[d * (L / 2 - 0.03), 0.84, 0.0225]} seed={d + 90} />
          <Pasak p={[d * (L / 2 - 0.03), 0.49, 0.017]} seed={d + 92} />
        </group>
      ))}
    </group>
  );
};

/* papan kaki: papan mendatar + rel atas + lis */
const PapanKaki = () => {
  const L = 2 * ZP - 0.07;
  const yP0 = RAIL_Y1;
  const yP1 = 0.5;
  const n = 3;
  const hP = (yP1 - yP0) / n;
  return (
    <group position={[XF, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
      {Array.from({ length: n }).map((_, i) => (
        <Papan key={i} p={[0, yP0 + hP * (i + 0.5), -0.002]} w={L} h={hP - 0.004} t={0.02} seed={100 + i} arah="x" aus={false} />
      ))}
      {Array.from({ length: n - 1 }).map((_, i) => (
        <K key={i} p={[0, yP0 + hP * (i + 1), -0.002]} s={[L, 0.004, 0.012]} c="#2e1b0f" />
      ))}
      <Papan p={[0, 0.53, 0]} w={L} h={0.06} t={0.04} seed={105} arah="x" />
      <Balok p={[0, 0.565, 0]} w={L + 0.01} h={0.012} d={0.054} r={0.005} bv={0.005} c={pilih(KAYU_TERANG, 106)} />
      {/* alur hias & pasak */}
      {[1, -1].map((sg) => (
        <group key={sg} position={[0, 0, sg * 0.0205]} rotation={[0, sg > 0 ? 0 : Math.PI, 0]}>
          <K p={[0, 0.53, 0.0006]} s={[L - 0.08, 0.004, 0.0012]} c="#5a3620" tipis />
          {[-1, 1].map((d) => <Pasak key={d} p={[d * (L / 2 - 0.03), 0.53, 0]} seed={d + 110 + sg} />)}
          {/* tanda gores kecil di papan kaki (bekas kaki menendang) */}
          {[0, 1, 2].map((k) => (
            <K key={k} p={[(acak(k * 5 + sg) - 0.5) * 0.4, 0.33 + acak(k + sg * 2) * 0.12, 0.0026]} s={[0.025 + acak(k) * 0.03, 0.0012, 0.0008]}
              rot={[0, 0, (acak(k * 3 + sg) - 0.5) * 0.6]} c={pilih(KAYU_TERANG, k + 7)} tipis />
          ))}
        </group>
      ))}
    </group>
  );
};

const Rangka = () => (
  <group>
    {/* tiang kepala & kaki */}
    <Tiang x={XH} z={ZP} tinggi={0.95} seed={1} besarFinial={1} />
    <Tiang x={XH} z={-ZP} tinggi={0.95} seed={2} besarFinial={1} />
    <Tiang x={XF} z={ZP} tinggi={0.6} seed={3} besarFinial={0.8} />
    <Tiang x={XF} z={-ZP} tinggi={0.6} seed={4} besarFinial={0.8} />
    {/* rel */}
    <RelSamping sisi={1} />
    <RelSamping sisi={-1} />
    <RelUjung x={XH} hadap={1} seed={20} />
    <RelUjung x={XF} hadap={-1} seed={21} />
    <SandaranKepala />
    <PapanKaki />
    {/* tutup baut ranjang: di muka ujung tiang (baut rel samping) & muka samping tiang (baut rel ujung) */}
    {[[XH, -1], [XF, 1]].map(([x, d]) => [1, -1].map((sz) => (
      <group key={`${x}${sz}`}>
        <TutupBaut p={[x + d * 0.035, 0.2, sz * ZP]} rot={[0, d * Math.PI / 2, 0]} seed={sz + d} />
        <TutupBaut p={[x, 0.2, sz * (ZP + 0.035)]} rot={[0, sz > 0 ? 0 : Math.PI, 0]} seed={sz + d + 2} />
      </group>
    )))}
    {/* kaki tengah penyangga (terlihat di kolong) + balok tengah */}
    {[-0.32, 0.32].map((x, i) => (
      <group key={i}>
        <Balok p={[x, 0.07, 0]} w={0.045} h={0.124} d={0.045} r={0.004} bv={0.003} c={pilih(KAYU_GELAP, 130 + i)} />
        <S p={[x, 0.004, 0]} r={0.02} h={0.008} c="#2b2622" rr={0.95} />
      </group>
    ))}
    <Balok p={[0, 0.15, 0]} w={1.86} h={0.04} d={0.05} r={0.004} bv={0.003} c={pilih(KAYU_GELAP, 133)} />
  </group>
);

/* ==================================================================
 *  KASUR (busa berlapis kain quilting)
 * ================================================================== */
const KX = 1.85;   // panjang kasur
const KZ = 0.83;   // lebar kasur
const KY0 = 0.24;  // alas kasur
const KY1 = 0.45;  // atas kasur

const SisiKasur = ({ sisi }) => {
  /* detail di muka ±Z kasur; lokal +Z menghadap keluar */
  const z = KZ / 2;
  const kain = KASUR_KAIN;
  return (
    <group rotation={[0, sisi > 0 ? 0 : Math.PI, 0]}>
      {/* panel kain bergaris sambungan (variasi nada) */}
      {Array.from({ length: 8 }).map((_, i) => (
        <K key={i} p={[-KX / 2 + 0.06 + (i + 0.5) * ((KX - 0.12) / 8), 0.322, z + 0.0006]} s={[(KX - 0.12) / 8 - 0.003, 0.075, 0.001]}
          c={kain[(i + (sisi > 0 ? 0 : 1)) % kain.length]} r={0.95} tipis />
      ))}
      {/* jahitan mendatar */}
      {[0.284, 0.36].map((y, i) => (
        <K key={i} p={[0, y, z + 0.0014]} s={[KX - 0.1, 0.0022, 0.001]} c={JAHIT} tipis />
      ))}
      {/* lekuk tufting (titik jahit quilting) */}
      {Array.from({ length: 30 }).map((_, i) => {
        const x = -KX / 2 + 0.08 + i * ((KX - 0.16) / 29);
        const y = i % 2 ? 0.306 : 0.338;
        return <B key={i} p={[x, y, z + 0.0012]} r={0.0045} c={nada(JAHIT, -0.08)} sc={[1, 1, 0.3]} seg={10} tipis />;
      })}
      {/* jahitan wajik silang di antara titik */}
      {Array.from({ length: 29 }).map((_, i) => {
        const x = -KX / 2 + 0.08 + (i + 0.5) * ((KX - 0.16) / 29);
        return <K key={i} p={[x, 0.322, z + 0.0013]} s={[0.0018, 0.04, 0.0008]} rot={[0, 0, i % 2 ? 0.75 : -0.75]} c={JAHIT} tipis />;
      })}
      {/* lubang angin (grommet logam) */}
      {[-0.55, 0.05, 0.62].map((x, i) => (
        <group key={i} position={[x, 0.322, z + 0.002]}>
          <To R={0.008} t={0.0022} c="#b9bcc0" m={0.7} rr={0.3} seg={20} />
          <S r={0.006} h={0.001} rot={[Math.PI / 2, 0, 0]} c="#3a3631" seg={16} tipis />
        </group>
      ))}
      {/* tali pegangan kain */}
      {[-0.3, 0.33].map((x, i) => (
        <group key={i} position={[x, 0.33, z + 0.004]}>
          <Balok w={0.13} h={0.024} d={0.006} r={0.004} bv={0.002} c={nada(KREM, -0.08, 0.05)} rr={0.9} />
          {[-1, 1].map((d) => <K key={d} p={[d * 0.055, 0, 0.0035]} s={[0.012, 0.02, 0.001]} c={JAHIT} tipis />)}
          <K p={[0, 0, 0.0035]} s={[0.09, 0.0015, 0.0008]} c={nada(JAHIT, -0.05)} tipis />
        </group>
      ))}
      {/* label tenun merek fiktif "LELAP" (hanya satu sisi) */}
      {sisi > 0 ? (
        <group position={[-0.62, 0.318, z + 0.0025]}>
          <K s={[0.13, 0.042, 0.0015]} c="#2d3e5c" r={0.7} />
          <K p={[0, 0, 0.0008]} s={[0.122, 0.034, 0.0006]} c="#34496b" r={0.7} tipis />
          <Teks t="LELAP" p={[0, -0.001, 0.0012]} d={0.0035} c="#f1e6cc" />
          {[-1, 1].map((d) => <K key={d} p={[d * 0.06, 0, 0.0015]} s={[0.002, 0.036, 0.0006]} c="#c9a24a" tipis />)}
        </group>
      ) : null}
      {/* label hukum putih tergantung dari jahitan bawah (dekat kaki) */}
      {sisi > 0 ? (
        <group position={[0.74, 0.29, z + 0.003]} rotation={[0, 0, 0.06]}>
          <K p={[0, -0.025, 0]} s={[0.045, 0.06, 0.0012]} c="#fbfaf6" r={0.9} />
          {[0, 1, 2, 3, 4].map((k) => (
            <K key={k} p={[-0.004 + (acak(k + 3) - 0.5) * 0.004, -0.008 - k * 0.0085, 0.0008]} s={[0.03 * (0.6 + acak(k) * 0.4), 0.0018, 0.0005]} c="#8c8f96" tipis />
          ))}
          <K p={[0, -0.003, 0.0008]} s={[0.04, 0.003, 0.0005]} c="#b23a32" tipis />
        </group>
      ) : null}
    </group>
  );
};

const Kasur = () => (
  <group>
    {/* badan busa */}
    <Rebah p={[0, (KY0 + KY1) / 2, 0]} w={KX} h={KZ} d={KY1 - KY0} r={0.05} bv={0.025} c={KASUR_KAIN[0]} rr={0.95} seg={4} />
    {/* lis piping bawah (di atas rel, sebagian tersembunyi) */}
    <Rebah p={[0, 0.282, 0]} w={KX + 0.006} h={KZ + 0.006} d={0.008} r={0.05} bv={0.003} c={nada(KREM, -0.1, 0.05)} />
    <SisiKasur sisi={1} />
    <SisiKasur sisi={-1} />
  </group>
);

/* ==================================================================
 *  SPREI: lapisan atas + juntaian bergelombang + kelim + kerutan
 * ================================================================== */
const geoJuntai = (len, yAtas, yBawah, yPenuh0, yPenuh1, seed, amp) => {
  const h = yAtas - yBawah;
  const g = new THREE.BoxGeometry(len, h, 0.004, 120, 6, 1);
  const pos = g.attributes.position;
  const yc = (yAtas + yBawah) / 2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const yw = pos.getY(i) + yc;
    const u = klem((yPenuh1 - yw) / (yPenuh1 - yPenuh0));     // 0 atas .. 1 bawah
    const w = Math.sin(x * 21 + seed) * 0.55 + Math.sin(x * 47 + seed * 2.1) * 0.25 + Math.sin(x * 8.5 + seed * 3.7) * 0.45;
    const ww = 0.5 + 0.5 * klem(w / 1.1, -1, 1);
    pos.setZ(i, pos.getZ(i) + amp * ww * Math.pow(u, 1.3));
    pos.setY(i, pos.getY(i) - 0.007 * u * u * (0.5 + 0.5 * Math.sin(x * 29 + seed * 1.3)));
  }
  g.computeVertexNormals();
  return g;
};
const Juntaian = ({ sisi, warna, ayun }) => {
  const len = KX - 0.02;
  const yA = KY1, yB = 0.355, yHem = 0.37;
  const seed = sisi > 0 ? 1.3 : 4.1;
  const badan = useMemo(() => geoJuntai(len, yA, yHem, yB, yA, seed, 0.016), [len, seed]);
  const kelim = useMemo(() => geoJuntai(len, yHem, yB, yB, yA, seed, 0.016), [len, seed]);
  return (
    <group rotation={[0, sisi > 0 ? 0 : Math.PI, 0]}>
      <group position={[0, yA, KZ / 2 + 0.012]} rotation={[ayun, 0, 0]}>
        <mesh geometry={badan} position={[0, (yA + yHem) / 2 - yA, 0]}><M c={warna} r={0.92} /></mesh>
        <mesh geometry={kelim} position={[0, (yHem + yB) / 2 - yA, 0.0014]}><M c={nada(warna, -0.05, 0.04)} r={0.92} /></mesh>
        {/* jahitan kelim */}
        <mesh geometry={kelim} position={[0, (yHem + yB) / 2 - yA + 0.008, 0.0024]} scale={[1, 0.08, 1]} userData={{ garisTipis: 0 }}><M c={nada(warna, -0.14, 0.06)} r={0.9} /></mesh>
      </group>
      {/* gulungan lipatan di tepi atas */}
      <Kap p={[0, KY1 + 0.002, KZ / 2 + 0.006]} r={0.01} l={len - 0.02} rot={[0, 0, Math.PI / 2]} c={nada(warna, -0.02)} rr={0.92} />
    </group>
  );
};

const Kerutan = ({ warna }) => {
  const data = useMemo(() => {
    const out = [];
    for (let i = 0; i < 11; i++) {
      const x = -0.42 + acak(i * 3.1) * 0.82;
      const z = (acak(i * 5.7) - 0.5) * 0.7;
      out.push({ x, z, L: 0.12 + acak(i * 1.9) * 0.18, a: (acak(i * 7.3) - 0.5) * 1.4, r: 0.007 + acak(i) * 0.004, c: i % 3 });
    }
    // kerutan memancar dari sudut bantal
    [-1, 1].forEach((d) => {
      for (let k = 0; k < 3; k++) out.push({ x: -0.5 + k * 0.03, z: d * (0.31 + k * 0.012), L: 0.08 + k * 0.03, a: d * (0.5 + k * 0.25), r: 0.004, c: 1 });
    });
    return out;
  }, []);
  return (
    <group>
      {data.map((d, i) => (
        <group key={i} position={[d.x, KY1 + 0.0125, d.z]} rotation={[0, d.a, 0]}>
          <Kap r={d.r} l={d.L} rot={[0, 0, Math.PI / 2]} sc={[0.35, 1, 1.6]} c={d.c ? nada(warna, 0.012) : nada(warna, -0.015)} rr={0.92} tipis />
          <Kap p={[0, -0.0015, d.r * 1.6]} r={d.r * 0.7} l={d.L * 0.8} rot={[0, 0, Math.PI / 2]} sc={[1, 1, 0.4]} c={nada(warna, -0.025, 0.02)} rr={0.92} tipis />
        </group>
      ))}
    </group>
  );
};

const Sprei = ({ warna, ayun }) => (
  <group>
    {/* lapisan atas */}
    <Rebah p={[0, KY1 + 0.0055, 0]} w={KX + 0.02} h={KZ + 0.02} d={0.012} r={0.05} bv={0.004} c={warna} rr={0.92} />
    {/* pola garis halus tenunan sprei (dobi) */}
    {Array.from({ length: 13 }).map((_, i) => (
      <K key={i} p={[-0.1, KY1 + 0.0118, -0.39 + i * 0.065]} s={[1.3, 0.0005, 0.004]} c={nada(warna, -0.035, 0.03)} tipis />
    ))}
    <Juntaian sisi={1} warna={warna} ayun={ayun} />
    <Juntaian sisi={-1} warna={warna} ayun={ayun} />
    {/* ujung kepala diselipkan ke celah sandaran */}
    <Kap p={[-KX / 2 - 0.002, KY1 - 0.004, 0]} r={0.011} l={KZ - 0.02} rot={[Math.PI / 2, 0, 0]} c={nada(warna, -0.04)} rr={0.92} />
    <Kerutan warna={warna} />
  </group>
);

/* ==================================================================
 *  SELIMUT terlipat di kaki
 * ================================================================== */
const Selimut = () => {
  const x0 = 0.4, x1 = 0.9;
  const w = x1 - x0;
  const xc = (x0 + x1) / 2;
  const zW = KZ + 0.07;
  const t = 0.017;
  const y1 = KY1 + 0.012 + t / 2;
  const lapis = [
    { y: y1, c: SELIMUT[0], dx: 0 },
    { y: y1 + t, c: SELIMUT[2], dx: 0.006 },
    { y: y1 + 2 * t, c: SELIMUT[0], dx: -0.008 },
  ];
  return (
    <group>
      {lapis.map((l, i) => (
        <Rebah key={i} p={[xc + l.dx, l.y, 0]} w={w} h={zW} d={t} r={0.02} bv={0.006} c={l.c} rr={0.97} />
      ))}
      {/* tepi lipatan membulat (bergantian) */}
      <Kap p={[x0 + 0.003, y1 + t / 2, 0]} r={t * 0.95} l={zW - 0.04} rot={[Math.PI / 2, 0, 0]} c={SELIMUT[1]} rr={0.97} />
      <Kap p={[x1 + 0.003, y1 + 1.5 * t, 0]} r={t * 0.95} l={zW - 0.04} rot={[Math.PI / 2, 0, 0]} c={SELIMUT[3]} rr={0.97} />
      {/* dua garis pita khas selimut di lapis atas & di gulungan */}
      {[0.06, 0.085].map((o, i) => (
        <group key={i}>
          <K p={[x0 + o, y1 + 2.5 * t + 0.0006, 0]} s={[0.012, 0.0012, zW - 0.01]} c={GARIS_SELIMUT[i]} r={0.95} tipis />
          <K p={[x1 - o, y1 + 2.5 * t + 0.0006, 0]} s={[0.012, 0.0012, zW - 0.01]} c={GARIS_SELIMUT[i]} r={0.95} tipis />
        </group>
      ))}
      {/* jahitan tepi selimut (putus-putus) */}
      {[1, -1].map((d) => (
        <group key={d}>
          {Array.from({ length: 14 }).map((_, k) => (
            <K key={k} p={[x0 + 0.02 + k * (w - 0.04) / 13, y1 + 2.5 * t + 0.0006, d * (zW / 2 - 0.012)]} s={[0.018, 0.001, 0.0018]} c={nada(SELIMUT[1], -0.12)} tipis />
          ))}
        </group>
      ))}
      {/* tekstur bulu: titik-titik halus */}
      {Array.from({ length: 40 }).map((_, k) => (
        <B key={k} p={[x0 + 0.03 + acak(k * 2.3) * (w - 0.06), y1 + 2.5 * t + 0.0008, (acak(k * 4.1) - 0.5) * (zW - 0.06)]} r={0.004}
          sc={[1, 0.2, 1]} c={pilih(SELIMUT, k + 5)} seg={8} tipis />
      ))}
      {/* label kecil di sudut */}
      <K p={[x1 - 0.03, y1 + 2.5 * t + 0.001, zW / 2 - 0.04]} s={[0.035, 0.0012, 0.022]} c="#8e3b33" tipis />
      <K p={[x1 - 0.03, y1 + 2.5 * t + 0.0018, zW / 2 - 0.04]} s={[0.022, 0.0006, 0.003]} c="#f3e6c9" tipis />
    </group>
  );
};

/* ==================================================================
 *  BANTAL bersarung
 * ================================================================== */
const Bantal = ({ warna }) => {
  const W = 0.36, D = 0.6, T = 0.15;
  const garisJahit = useMemo(() => {
    const a = W / 2 - 0.015, b = D / 2 - 0.015, r = 0.04;
    const s = bentukBulat(a * 2, b * 2, r);
    const pts = s.getSpacedPoints(80).map((v) => new THREE.Vector3(v.x, 0, -v.y));
    return new THREE.CatmullRomCurve3(pts, true);
  }, []);
  return (
    <group>
      {/* badan bantal empuk: balok berbevel besar + gembung tengah */}
      <Rebah p={[0, 0, 0]} w={W} h={D} d={T * 0.55} r={0.07} bv={0.035} c={warna} rr={0.93} seg={6} />
      <B p={[0, 0.006, 0]} r={1} sc={[W * 0.45, T * 0.5, D * 0.46]} c={warna} rr={0.93} seg={32} />
      {/* lis piping sarung di garis tengah */}
      <mesh userData={{ garisTipis: 0 }}>
        <tubeGeometry args={[garisJahit, 160, 0.0045, 8, true]} /><M c={nada(warna, -0.06, 0.04)} r={0.9} />
      </mesh>
      {/* lidah sarung (bukaan) di sisi +Z */}
      <group position={[0, 0.004, D / 2 - 0.05]}>
        <Rebah p={[0, 0.04, 0]} w={W - 0.04} h={0.08} d={0.006} r={0.01} bv={0.002} c={nada(warna, 0.01)} rr={0.93} />
        <K p={[0, 0.0435, 0.035]} s={[W - 0.06, 0.0012, 0.002]} c={nada(warna, -0.1, 0.05)} tipis />
      </group>
      {/* sulaman bunga kecil di sudut */}
      <group position={[0.1, T * 0.5 + 0.004, -0.2]}>
        {[0, 1, 2, 3, 4].map((k) => (
          <B key={k} p={[Math.cos(k * 1.2566) * 0.009, 0, Math.sin(k * 1.2566) * 0.009]} r={0.006} sc={[1, 0.3, 1]} c="#c98a7a" seg={10} tipis />
        ))}
        <B r={0.004} c="#e0b04a" sc={[1, 0.4, 1]} seg={10} tipis />
        <Kap p={[-0.02, 0, 0.012]} r={0.0025} l={0.025} rot={[Math.PI / 2, 0.8, 0]} c="#7a9a6a" tipis />
      </group>
      {/* lekuk bekas kepala & kerut sarung */}
      <B p={[0.02, T * 0.47, 0.02]} r={0.07} sc={[1, 0.08, 1.4]} c={nada(warna, -0.04)} rr={0.95} seg={24} tipis />
      {[0, 1, 2, 3].map((k) => (
        <Kap key={k} p={[-0.12 + k * 0.08, T * 0.38 - (k % 2) * 0.01, (k % 2 ? 1 : -1) * 0.23]} r={0.004} l={0.05}
          rot={[0, (k - 1.5) * 0.5, Math.PI / 2]} sc={[1, 1, 0.5]} c={nada(warna, -0.05)} tipis />
      ))}
    </group>
  );
};

/* ==================================================================
 *  LANTAI: sandal jepit & keranjang rotan di kolong (tidak ikut memantul)
 * ================================================================== */
const SandalJepit = ({ p, rot, kiri }) => {
  const tali = useMemo(() => {
    const s = kiri ? -1 : 1;
    const a = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.07, 0.02, 0), new THREE.Vector3(0.035, 0.035, 0.03 * s), new THREE.Vector3(-0.02, 0.02, 0.043 * s),
    ]);
    const b = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.07, 0.02, 0), new THREE.Vector3(0.035, 0.035, -0.03 * s), new THREE.Vector3(-0.02, 0.02, -0.043 * s),
    ]);
    return [a, b];
  }, [kiri]);
  return (
    <group position={p} rotation={rot}>
      <Rebah p={[0, 0.006, 0]} w={0.25} h={0.095} d={0.012} r={0.045} bv={0.003} c="#2f6f78" rr={0.85} />
      <Rebah p={[0, 0.0135, 0]} w={0.24} h={0.085} d={0.003} r={0.04} bv={0.001} c="#e8dcc0" rr={0.9} />
      {/* bekas jari (lebih gelap) */}
      <B p={[0.07, 0.015, 0]} r={0.022} sc={[1, 0.08, 1.2]} c="#cdbf9e" seg={12} tipis />
      <B p={[-0.07, 0.015, 0]} r={0.028} sc={[1.2, 0.08, 1]} c="#cdbf9e" seg={12} tipis />
      {/* tali & pasak jempol */}
      {tali.map((c, i) => (
        <mesh key={i}><tubeGeometry args={[c, 20, 0.005, 8, false]} /><M c="#e8e2d6" r={0.6} /></mesh>
      ))}
      <S p={[0.07, 0.018, 0]} r={0.005} h={0.012} c="#e8e2d6" seg={12} />
      {[-1, 1].map((d) => <S key={d} p={[-0.02, 0.016, d * 0.043]} r={0.006} h={0.006} c="#d8d0c0" seg={12} />)}
    </group>
  );
};

const KeranjangRotan = ({ p }) => {
  const w = 0.4, h = 0.1, d = 0.3;
  const pita = 6;
  return (
    <group position={p}>
      {/* dinding anyaman: pita mendatar bergantian nada di 4 sisi */}
      {Array.from({ length: pita }).map((_, i) => {
        const y = 0.01 + (i + 0.5) * ((h - 0.01) / pita);
        const hh = (h - 0.01) / pita - 0.002;
        return (
          <group key={i}>
            <K p={[0, y, d / 2]} s={[w, hh, 0.008]} c={ROTAN[i % ROTAN.length]} r={0.9} />
            <K p={[0, y, -d / 2]} s={[w, hh, 0.008]} c={ROTAN[(i + 2) % ROTAN.length]} r={0.9} />
            <K p={[w / 2, y, 0]} s={[0.008, hh, d]} c={ROTAN[(i + 1) % ROTAN.length]} r={0.9} />
            <K p={[-w / 2, y, 0]} s={[0.008, hh, d]} c={ROTAN[(i + 3) % ROTAN.length]} r={0.9} />
          </group>
        );
      })}
      {/* tiang anyaman tegak di muka depan & samping */}
      {Array.from({ length: 11 }).map((_, i) => (
        <K key={i} p={[-w / 2 + 0.02 + i * ((w - 0.04) / 10), h / 2, d / 2 + 0.005]} s={[0.006, h, 0.004]} c={ROTAN[(i + 3) % ROTAN.length]} r={0.85} tipis />
      ))}
      {Array.from({ length: 8 }).map((_, i) => (
        <K key={i} p={[w / 2 + 0.005, h / 2, -d / 2 + 0.02 + i * ((d - 0.04) / 7)]} s={[0.004, h, 0.006]} c={ROTAN[(i + 1) % ROTAN.length]} r={0.85} tipis />
      ))}
      <K p={[0, 0.004, 0]} s={[w, 0.008, d]} c={ROTAN[3]} />
      {/* bibir keranjang (gulungan) */}
      <Kap p={[0, h + 0.004, d / 2]} r={0.007} l={w} rot={[0, 0, Math.PI / 2]} c={ROTAN[0]} rr={0.8} />
      <Kap p={[0, h + 0.004, -d / 2]} r={0.007} l={w} rot={[0, 0, Math.PI / 2]} c={ROTAN[0]} rr={0.8} />
      <Kap p={[w / 2, h + 0.004, 0]} r={0.007} l={d} rot={[Math.PI / 2, 0, 0]} c={ROTAN[2]} rr={0.8} />
      <Kap p={[-w / 2, h + 0.004, 0]} r={0.007} l={d} rot={[Math.PI / 2, 0, 0]} c={ROTAN[2]} rr={0.8} />
      {/* isi: kain terlipat */}
      <Rebah p={[-0.05, h - 0.004, 0]} w={0.24} h={0.22} d={0.03} r={0.02} bv={0.008} c="#8ea6b8" rr={0.95} />
      <Rebah p={[0.1, h - 0.008, 0.02]} w={0.14} h={0.18} d={0.025} r={0.02} bv={0.007} c="#c9b28e" rr={0.95} />
      <K p={[-0.05, h + 0.0115, 0]} s={[0.2, 0.001, 0.008]} c="#6f879a" tipis />
    </group>
  );
};

/* ==================================================================
 *  ANIMASI PANTUL
 * ================================================================== */
const BUSUR = [[0.36, 0.1], [0.2, 0.028], [0.11, 0.007]];   // [durasi dtk, tinggi m]
const LANDAS = (() => { let s = 0; return BUSUR.map(([d, h]) => { s += d; return { t: s, h }; }); })();
const lompat = (tau) => {
  if (tau < 0) return 0;
  let s = tau;
  for (const [d, h] of BUSUR) { if (s < d) { const p = s / d; return 4 * h * p * (1 - p); } s -= d; }
  return 0;
};
const benturan = (tau) => {
  let v = 0;
  LANDAS.forEach(({ t, h }) => { const a = tau - t; if (a > 0) v += (h / 0.1) * Math.exp(-a * 13) * Math.cos(a * 38); });
  return v;
};
const waktuSentak = (t, props, lama) => {
  const s = props.sentak;
  let daftar = [];
  if (s != null) daftar = (Array.isArray(s) ? s : [s]).map(Number).filter((v) => !Number.isNaN(v));
  else if (props.bergerak) { for (let k = 0.2; k < lama + 1; k += 0.6) daftar.push(k); }
  else { for (let k = 0.4; k < lama + 1; k += 2.5) daftar.push(k); }
  let akhir = -99;
  daftar.forEach((v) => { if (v <= t && v > akhir) akhir = v; });
  return akhir;
};

/* kepulan debu di kaki saat mendarat pertama */
const Debu = ({ umur }) => {
  if (umur <= 0 || umur > 0.55) return null;
  const p = umur / 0.55;
  const titik = [[XH, ZP], [XH, -ZP], [XF, ZP], [XF, -ZP], [-0.32, 0], [0.32, 0]];
  return (
    <group>
      {titik.map(([x, z], i) => [0, 1, 2].map((k) => {
        const a = acak(i * 7 + k) * Math.PI * 2;
        const rr = 0.02 + p * (0.07 + acak(i + k) * 0.04);
        return (
          <mesh key={`${i}-${k}`} position={[x + Math.cos(a) * p * 0.09, 0.015 + p * 0.04 + k * 0.01, z + Math.sin(a) * p * 0.09]} scale={[1, 0.6, 1]}>
            <sphereGeometry args={[rr, 14, 10]} /><M c="#d9cfbd" r={1} op={0.45 * (1 - p)} />
          </mesh>
        );
      }))}
    </group>
  );
};

/* ==================================================================
 *  KOMPONEN UTAMA
 * ================================================================== */
export default function Kasur1(props) {
  const frame = props.frame || 0;
  const fps = props.fps || 30;
  const lama = (props.durasi || fps * 6) / fps;
  const t = frame / fps;
  const sprei = props.warna || KREM;

  const t0 = waktuSentak(t, props, lama);
  const tau = t - t0;
  const naik = lompat(tau);                          // dipan naik (maks 0,10 m)
  const tumbuk = klem(benturan(tau), -1, 1);         // getaran pendaratan
  const mampat = 1 - 0.07 * Math.max(0, tumbuk);     // kasur memampat saat mendarat
  const tertinggal = Math.max(0, lompat(tau - 0.06) - naik); // bantal tertinggal di udara
  const ayun = -0.25 * tumbuk + 0.6 * (lompat(tau - 0.03) - naik); // juntaian sprei berayun
  const miringDipan = 0.012 * Math.sin(tau * 9) * (naik / 0.1);   // sedikit miring saat melayang

  return (
    <group>
      {/* ---------- benda di lantai (tetap) ---------- */}
      <SandalJepit p={[0.15, 0, 0.62]} rot={[0, 0.25, 0]} kiri />
      <SandalJepit p={[0.17, 0, 0.75]} rot={[0, -0.1, 0]} />
      <KeranjangRotan p={[0.52, 0, 0.38]} />
      <Debu umur={tau - LANDAS[0].t} />

      {/* ---------- dipan yang memantul ---------- */}
      <group position={[0, naik, 0]} rotation={[miringDipan, 0, miringDipan * 0.6]}>
        <Rangka />
        {/* kasur + sprei + selimut + bantal; memampat dari alas kasur */}
        <group position={[0, KY0, 0]} scale={[1, mampat, 1]}>
          <group position={[0, -KY0, 0]}>
            <Kasur />
            <Sprei warna={sprei} ayun={ayun} />
            <Selimut />
            <group position={[-0.7, KY1 + 0.0065 + 0.069 + 0.004 + tertinggal * 1.4, 0]} rotation={[tertinggal * 1.2, 0.04, -0.1 - tertinggal * 0.8]}>
              <Bantal warna={nada(sprei, 0.012)} />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
