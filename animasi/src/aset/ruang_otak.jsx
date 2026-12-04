import React from 'react';
import * as THREE from 'three';

export const meta = {
  nama: 'ruang_otak',
  jenis: 'latar',
  keterangan: 'ruang abstrak bagian dalam kepala bergaya relief: dinding kubah heksagon navy, jaringan saraf biru timbul yang menyala pelan, otak besar di tengah dengan batang otak & sumsum tulang belakang, jalur saraf bercabang di lantai menuju panel relief siluet lengan dan kaki, akson bermielin, sel neuron, rim light amber',
  ukuran: 32,
  langit: '#0d0f22',      // latar tertutup: langit/kabut ikut gelap
  nuansaTokoh: '#9fb8ff', // cahaya biru dingin pada tokoh 2D
};

/* ============================================================
 * BANTUAN
 * ============================================================ */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const M = ({ c, r = 0.78, m = 0.05, e, ei = 1, op, ds }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} side={ds ? THREE.DoubleSide : THREE.FrontSide} />
);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const kurva = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])));
const ATAS = V(0, 1, 0);
const orientasi = (a, b) => {
  const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length() || 0.001;
  const q = new THREE.Quaternion().setFromUnitVectors(ATAS, d.clone().normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return { pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], rot: [e.x, e.y, e.z], len };
};
// batang/kapsul di antara dua titik
const Batang = ({ a, b, r = 0.1, r2, c, e, ei, op, seg = 16, kapsul, rough }) => {
  const o = orientasi(a, b);
  return (
    <mesh position={o.pos} rotation={o.rot}>
      {kapsul
        ? <capsuleGeometry args={[r, Math.max(0.001, o.len), 6, seg]} />
        : <cylinderGeometry args={[r2 ?? r, r, o.len, seg]} />}
      <M c={c} e={e} ei={ei} op={op} r={rough} />
    </mesh>
  );
};
const Pipa = ({ k, r, c, e, ei, seg = 48, rs = 8, op }) => (
  <mesh><tubeGeometry args={[k, seg, r, rs, false]} /><M c={c} e={e} ei={ei} op={op} r={0.6} /></mesh>
);
const Bola = ({ p, r, c, e, ei, s, op, seg = 20 }) => (
  <mesh position={p} scale={s || 1}><sphereGeometry args={[r, seg, Math.round(seg * 0.75)]} /><M c={c} e={e} ei={ei} op={op} /></mesh>
);
const tbh = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* ---------- warna ---------- */
const BIRU = '#4C8DF0';
const BIRU_T = '#9cc2ff';
const AMBER = '#FFB347';
const NAVY = ['#1C1F3B', '#20244a', '#181b33', '#252a55', '#1a1e40', '#2a2f5e'];
const RELIEF = ['#2c3470', '#323b7d', '#283063', '#37428a', '#2f3874', '#262d63'];
const GYRI = ['#34408a', '#3a4796', '#2f3a7c', '#41509f', '#36428e', '#2b3575'];
const nyala = (f, i, kec = 22) => 0.55 + 0.45 * Math.sin(f / kec + i * 1.7);

/* ---------- ukuran ruang ---------- */
const R = 16;          // jari-jari dinding melengkung
const CZ = -8;         // pusat lengkung dinding (titik terjauh z = -24)
const TINGGI = 11;     // tinggi dinding sebelum kubah
const OTAK = [0, 4.0, -10.5];
const HUB = [1.3, 0, -10.3];
const dindingP = (th, y, rr = R) => [rr * Math.sin(th), y, CZ + rr * Math.cos(th)];
const terlarang = (x, z) => Math.abs(x) < 3.6 && z > -2.9 && z < 2.8; // area tokoh

/* ============================================================
 * DATA GEOMETRI (dibuat sekali, deterministik)
 * ============================================================ */

/* ---- lipatan otak (gyri) di permukaan elipsoid ---- */
const buatGyri = ({ cx, cy, cz, a, b, c, n, seed, ph0, ph1, th0, th1, k = 1, step = 0.15, rMin = 0.1, rVar = 0.05 }) => {
  const out = [];
  for (let g = 0; g < n; g++) {
    const s0 = seed + g * 31;
    let th = th0 + acak(s0) * (th1 - th0);
    let ph = ph0 + acak(s0 + 1) * (ph1 - ph0);
    let h = acak(s0 + 2) * Math.PI * 2;
    const pts = [];
    const langkah = 9 + Math.floor(acak(s0 + 3) * 8);
    for (let s = 0; s < langkah; s++) {
      const st = Math.sin(th);
      pts.push([cx + a * st * Math.cos(ph) * k, cy + b * Math.cos(th) * k, cz + c * st * Math.sin(ph) * k]);
      h += (acak(s0 + 10 + s) - 0.5) * 1.7;
      th = Math.min(th1, Math.max(th0, th + Math.cos(h) * step));
      ph = Math.min(ph1, Math.max(ph0, ph + (Math.sin(h) * step) / Math.max(0.35, st)));
    }
    out.push({ k: kurva(pts), i: s0, r: rMin + acak(s0 + 4) * rVar, x0: pts[0][0], w: GYRI[g % GYRI.length] });
  }
  return out;
};
const GYRI_DEPAN = buatGyri({ cx: 0, cy: 0, cz: 0.8, a: 2.6, b: 1.8, c: 1.75, n: 115, seed: 11, ph0: 0.06, ph1: Math.PI - 0.06, th0: 0.12, th1: 2.45 });
const GYRI_BELAKANG = buatGyri({ cx: 0, cy: 0, cz: -0.8, a: 2.6, b: 1.8, c: 1.75, n: 55, seed: 977, ph0: -Math.PI + 0.06, ph1: -0.06, th0: 0.1, th1: 1.5 });
const GYRI_TEMPORAL = buatGyri({ cx: -0.55, cy: -0.85, cz: 1.0, a: 1.65, b: 0.82, c: 0.8, n: 16, seed: 3301, ph0: 0.25, ph1: Math.PI - 0.25, th0: 0.9, th1: 2.3, step: 0.13, rMin: 0.08, rVar: 0.04 });
// celah memanjang di antara dua belahan
const FISURA = kurva(Array.from({ length: 13 }).map((_, i) => {
  const x = -2.45 + i * (4.9 / 12);
  const y = 1.8 * Math.sqrt(Math.max(0, 1 - (x / 2.6) ** 2 - 0.209)) * 0.97;
  return [x, y, 0];
}));
// sulkus sentral & fisura lateral (Sylvian) di belahan depan
const permukaanDepan = (th, ph, k = 1.02) => {
  const st = Math.sin(th);
  return [2.6 * st * Math.cos(ph) * k, 1.8 * Math.cos(th) * k, 0.8 + 1.75 * st * Math.sin(ph) * k];
};
const SULKUS_SENTRAL = kurva([[0.25, 1.62], [0.45, 1.5], [0.7, 1.62], [0.95, 1.55], [1.2, 1.66], [1.42, 1.6]].map(([th, ph]) => permukaanDepan(th, ph)));
const SYLVIAN = kurva([[1.95, 2.45], [1.82, 2.15], [1.75, 1.85], [1.62, 1.55], [1.5, 1.25], [1.38, 1.02]].map(([th, ph]) => permukaanDepan(th, ph)));
// folia otak kecil (cerebellum)
const FOLIA = Array.from({ length: 13 }).map((_, j) => {
  const th = 0.5 + j * 0.16;
  const pts = Array.from({ length: 16 }).map((__, s) => {
    const ph = -1.0 + s * (3.5 / 15);
    const st = Math.sin(th);
    return [1.9 + 1.05 * st * Math.cos(ph) * 1.01, -1.2 + 0.7 * Math.cos(th) * 1.01, 1.5 * st * Math.sin(ph) * 1.01];
  });
  return { k: kurva(pts), i: j };
});

/* ---- sumsum tulang belakang ---- */
const SUMSUM = kurva([[1.15, 1.2, -10.5], [1.2, 0.75, -10.44], [1.26, 0.4, -10.36], [1.3, 0.12, -10.3]]);

/* ---- akar penopang otak (3 serat terpilin per akar) ---- */
const AKAR = (() => {
  const target = [[-1.9, -1.0, 1.0], [-1.7, -1.1, -1.0], [2.3, -1.55, 0.9], [2.3, -1.55, -0.9], [-0.2, -1.6, 1.25]];
  const out = [];
  target.forEach((t, i) => {
    const atasW = [OTAK[0] + t[0], OTAK[1] + t[1], OTAK[2] + t[2]];
    const bawah = [OTAK[0] + t[0] * 1.55, 0.08, OTAK[2] + t[2] * 2.1];
    const tengah = [OTAK[0] + t[0] * 1.5, 0.9, OTAK[2] + t[2] * 2.0];
    const inti = kurva([bawah, tengah, tbh(tengah, atasW, 0.55), atasW]);
    for (let s = 0; s < 3; s++) {
      const pts = Array.from({ length: 22 }).map((_, j) => {
        const u = j / 21;
        const p = inti.getPointAt(u);
        const sudut = u * 9 + s * 2.094 + i;
        const rr = 0.11 * (1 - u * 0.35);
        return [p.x + Math.cos(sudut) * rr, p.y, p.z + Math.sin(sudut) * rr];
      });
      out.push({ k: kurva(pts), i: i * 3 + s });
    }
    out.push({ k: inti, i: 100 + i, inti: true, bawah });
  });
  return out;
})();

/* ---- jalur saraf utama di lantai ---- */
const YL = 0.1;
const BATANG_LANTAI = [
  [[HUB[0], YL, HUB[2]], [-0.8, YL, -9.6], [-3.0, YL, -8.6], [-4.0, YL, -7.6], [-4.6, YL, -7.05]],        // ke lengan
  [[HUB[0], YL, HUB[2]], [3.0, YL, -9.4], [3.9, YL, -7.9], [4.6, YL, -7.05]],                                // ke kaki
  [[-4.9, YL, -6.9], [-6.3, YL, -5.0], [-6.6, YL, -1.6], [-5.9, YL, 1.5]],                               // lengan -> neuron kiri
  [[4.9, YL, -6.9], [6.4, YL, -5.0], [6.7, YL, -1.4], [6.1, YL, 0.7]],                                // kaki -> neuron kanan
  [[HUB[0], YL, HUB[2]], [0.6, YL, -13.2], [-0.8, YL, -16.8], [-0.4, YL, -21.5]],                        // ke dinding belakang
  [[HUB[0], YL, HUB[2]], [3.9, YL, -12.8], [6.6, YL, -15.6], [8.4, YL, -18.4]],
  [[HUB[0], YL, HUB[2]], [-2.6, YL, -12.4], [-6.4, YL, -14.4], [-9.0, YL, -17.0]],
].map((p) => kurva(p));

/* ---- cabang-cabang halus di lantai (rekursif, deterministik) ---- */
const RANTING = (() => {
  const out = [];
  const cabang = (x, z, ang, len, r, depth, seed) => {
    const pts = []; const angs = [];
    let a = ang, cx = x, cz = z;
    const step = 0.42;
    const n = Math.max(3, Math.round(len / step));
    for (let s = 0; s <= n; s++) {
      const luar = Math.abs(cx) > 13 || cz < -21 || cz > 7 || (cz < CZ && cx * cx + (cz - CZ) ** 2 > (R - 1.2) ** 2);
      if (terlarang(cx, cz) || luar) break;
      pts.push([cx, 0.07 + r * 0.3, cz]); angs.push(a);
      a += (acak(seed + s) - 0.5) * 0.55;
      cx += Math.cos(a) * step; cz += Math.sin(a) * step;
    }
    if (pts.length < 3) return;
    out.push({ k: kurva(pts), r, i: seed, ujung: pts[pts.length - 1] });
    if (depth > 0) {
      for (let c = 0; c < 2; c++) {
        const m = Math.min(pts.length - 1, Math.floor(pts.length * (0.3 + acak(seed + c * 3) * 0.5)));
        const arah = angs[m] + (c ? 1 : -1) * (0.45 + acak(seed + c + 7) * 0.5);
        cabang(pts[m][0], pts[m][2], arah, len * 0.62, r * 0.68, depth - 1, seed * 3 + c * 17 + 5);
      }
    }
  };
  BATANG_LANTAI.forEach((k, ti) => {
    [0.25, 0.5, 0.75].forEach((t, j) => {
      const p = k.getPointAt(t);
      const tg = k.getTangentAt(t);
      const ang = Math.atan2(tg.z, tg.x) + (j % 2 ? 1 : -1) * (1.0 + acak(ti * 7 + j) * 0.5);
      cabang(p.x, p.z, ang, 3.2 + acak(ti + j * 5) * 1.6, 0.075, 2, 40 + ti * 13 + j * 5);
    });
  });
  // akar dendrit di sekitar simpul pusat
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2 + 0.3;
    cabang(HUB[0] + Math.cos(ang) * 1.15, HUB[2] + Math.sin(ang) * 1.15, ang, 2.4, 0.06, 1, 900 + i * 11);
  }
  return out;
})();

/* ---- pohon saraf di dinding melengkung ---- */
const SULUR = (() => {
  const garis = []; const simpul = [];
  const tumbuh = (th, y, dTh, panjang, r, depth, seed) => {
    const pts = []; const ths = []; const ys = [];
    let t = th, yy = y;
    for (let s = 0; s <= panjang; s++) {
      pts.push(dindingP(t, yy, R - 0.36)); ths.push(t); ys.push(yy);
      t += dTh + (acak(seed + s) - 0.5) * 0.045;
      yy += 0.42 + acak(seed + s + 40) * 0.18;
      if (yy > 10.6) break;
    }
    if (pts.length < 3) return;
    garis.push({ k: kurva(pts), r, i: seed });
    simpul.push({ p: dindingP(ths[ths.length - 1], ys[ys.length - 1], R - 0.42), i: seed, r: r * 2.2 });
    if (depth > 0) {
      for (let c = 0; c < 2; c++) {
        const m = Math.min(pts.length - 2, 1 + Math.floor((pts.length - 2) * (0.25 + acak(seed + c * 9) * 0.5)));
        simpul.push({ p: dindingP(ths[m], ys[m], R - 0.42), i: seed + c, r: r * 1.6 });
        tumbuh(ths[m], ys[m], dTh + (c ? 1 : -1) * (0.03 + acak(seed + c) * 0.04), Math.floor(panjang * 0.6), r * 0.65, depth - 1, seed * 2 + c * 13 + 3);
      }
    }
  };
  for (let k = 0; k < 13; k++) {
    const th = Math.PI / 2 + 0.22 + k * ((Math.PI - 0.44) / 12);
    tumbuh(th, 0.3, (acak(k) - 0.5) * 0.03, 14 + Math.floor(acak(k + 3) * 8), 0.085, 2, 300 + k * 37);
  }
  return { garis, simpul };
})();

/* ---- rusuk kubah ---- */
const RUSUK = Array.from({ length: 9 }).map((_, i) => {
  const th = Math.PI / 2 + 0.15 + i * ((Math.PI - 0.3) / 8);
  const pts = Array.from({ length: 12 }).map((__, j) => {
    const el = (j / 11) * (Math.PI / 2) * 0.97;
    const rr = (R - 0.25) * Math.cos(el);
    return [rr * Math.sin(th), TINGGI + 0.4 * (R - 0.25) * Math.sin(el), CZ + rr * Math.cos(th)];
  });
  return { k: kurva(pts), i };
});

/* ---- akson bermielin pembingkai kiri & kanan ---- */
const buatAkson = (pts, n) => {
  const k = kurva(pts);
  const seg = Array.from({ length: n }).map((_, i) => {
    const t0 = (i + 0.12) / n, t1 = (i + 0.88) / n;
    const a = k.getPointAt(t0), b = k.getPointAt(t1);
    const nd = k.getPointAt(Math.min(1, (i + 1) / n));
    return { a: a.toArray(), b: b.toArray(), nodus: nd.toArray(), i };
  });
  return { k, seg };
};
const AKSON_KIRI = buatAkson([[-7.3, 0.15, 2.2], [-7.9, 1.8, 0.2], [-8.8, 4.2, -3.5], [-9.7, 6.6, -8.5], [-10.5, 8.2, -13.5], [-10.9, 9.0, -18.6]], 24);
const AKSON_KANAN = buatAkson([[7.5, 0.15, 1.2], [8.1, 2.0, -0.8], [8.9, 4.5, -4.6], [9.8, 6.9, -9.6], [10.5, 8.4, -14.2], [10.8, 9.1, -19.0]], 24);

/* ---- ubin heksagon lantai ---- */
const UBIN = (() => {
  const out = [];
  let n = 0;
  for (let zr = 0; zr < 29; zr++) {
    const z = 9 - zr * 1.13;
    for (let xc = -11; xc <= 11; xc++) {
      const x = xc * 1.3 + (zr % 2 ? 0.65 : 0);
      if (z < CZ && x * x + (z - CZ) ** 2 > (R - 0.6) ** 2) continue;
      const i = n++;
      const tengah = terlarang(x, z);
      out.push({ x, z, i, h: tengah ? 0.025 : 0.03 + acak(i) * 0.05, c: NAVY[Math.floor(acak(i + 5) * NAVY.length)], retak: acak(i + 9) > 0.8, titik: !tengah && acak(i + 13) > 0.85 });
    }
  }
  return out;
})();

/* ---- panel heksagon dinding ---- */
const HEKS_DINDING = (() => {
  const out = [];
  let n = 0;
  const lang = 1.12 / R;
  for (let j = 0; j < 10; j++) {
    const y = 0.62 + j * 0.98;
    const geser = j % 2 ? lang / 2 : 0;
    for (let th = Math.PI / 2 + 0.03 + geser; th < 1.5 * Math.PI - 0.03; th += lang) {
      const i = n++;
      const tebal = 0.14 + acak(i) * 0.2;
      out.push({ th, y, i, tebal, c: RELIEF[Math.floor(acak(i + 3) * RELIEF.length)], titik: acak(i + 7) > 0.86, retak: acak(i + 11) > 0.82 });
    }
  }
  return out;
})();

/* ============================================================
 * KOMPONEN
 * ============================================================ */

/* ---------- lantai ---------- */
const Lantai = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -4]}><planeGeometry args={[44, 40]} /><M c="#0f1124" r={0.95} /></mesh>
    {UBIN.map((u) => (
      <group key={u.i} position={[u.x, 0, u.z]}>
        <mesh position={[0, u.h / 2, 0]}><cylinderGeometry args={[0.6, 0.64, u.h, 6]} /><M c={u.c} r={0.9} /></mesh>
        <mesh position={[0, u.h + 0.008, 0]}><cylinderGeometry args={[0.44, 0.52, 0.016, 6]} /><M c={NAVY[(u.i + 3) % NAVY.length]} r={0.85} /></mesh>
        {u.titik ? <mesh position={[0.6, u.h * 0.5, 0]}><sphereGeometry args={[0.045, 8, 6]} /><M c="#6f9be8" e={BIRU} ei={0.8} /></mesh> : null}
        {u.retak ? (
          <mesh position={[(acak(u.i) - 0.5) * 0.4, u.h + 0.003, (acak(u.i + 1) - 0.5) * 0.4]} rotation={[0, acak(u.i + 2) * 3, 0]}>
            <boxGeometry args={[0.5, 0.006, 0.025]} /><M c="#0c0e1e" />
          </mesh>
        ) : null}
      </group>
    ))}
  </group>
);

/* ---------- dinding melengkung + kubah ---------- */
const Dinding = ({ frame }) => (
  <group>
    {/* cangkang dinding */}
    <mesh position={[0, TINGGI / 2, CZ]}>
      <cylinderGeometry args={[R, R, TINGGI, 64, 1, true, Math.PI / 2, Math.PI]} /><M c="#14172e" ds />
    </mesh>
    {/* kubah atas (bagian belakang) */}
    <mesh position={[0, TINGGI, CZ]} scale={[1, 0.4, 1]}>
      <sphereGeometry args={[R, 48, 16, Math.PI, Math.PI, 0, Math.PI / 2]} /><M c="#121428" ds />
    </mesh>
    {/* lis bawah & atas */}
    {[0.12, TINGGI - 0.05].map((y, j) => (
      <mesh key={j} position={[0, y, CZ]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R - 0.35, j ? 0.22 : 0.16, 8, 96, Math.PI]} /><M c={j ? '#2f3874' : '#262d63'} />
      </mesh>
    ))}
    {/* panel heksagon relief */}
    {HEKS_DINDING.map((h) => {
      const p = dindingP(h.th, h.y, R - h.tebal / 2 - 0.02);
      return (
        <group key={h.i} position={p} rotation={[0, h.th + Math.PI, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.52, 0.58, h.tebal, 6]} /><M c={h.c} r={0.85} /></mesh>
          <mesh position={[0, 0, h.tebal / 2 + 0.015]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.38, 0.47, 0.03, 6]} /><M c={RELIEF[(h.i + 2) % RELIEF.length]} r={0.7} /></mesh>
          {h.titik ? (
            <mesh position={[0, 0, h.tebal / 2 + 0.05]}><sphereGeometry args={[0.075, 12, 8]} /><M c={BIRU_T} e={BIRU} ei={0.6 + 1.4 * nyala(frame, h.i, 14)} /></mesh>
          ) : null}
          {h.retak ? (
            <mesh position={[0.12, -0.08, h.tebal / 2 + 0.033]} rotation={[0, 0, acak(h.i) * 3]}><boxGeometry args={[0.36, 0.022, 0.01]} /><M c="#0e1022" /></mesh>
          ) : null}
        </group>
      );
    })}
    {/* pohon saraf timbul di dinding */}
    {SULUR.garis.map((g) => (
      <Pipa key={g.i} k={g.k} r={g.r} c="#2f4a92" e={BIRU} ei={0.12 + 0.3 * nyala(frame, g.i, 26)} seg={40} rs={6} />
    ))}
    {SULUR.simpul.map((s, j) => (
      <Bola key={j} p={s.p} r={s.r} c="#6f9be8" e={BIRU} ei={0.3 + 0.9 * nyala(frame, s.i + j, 16)} seg={12} />
    ))}
    {/* rusuk kubah dengan serat saraf */}
    {RUSUK.map((r) => (
      <group key={r.i}>
        <Pipa k={r.k} r={0.22} c="#262d63" seg={36} rs={8} />
        <Pipa k={r.k} r={0.07} c="#5a86e0" e={BIRU} ei={0.4 + 0.5 * nyala(frame, r.i, 30)} seg={36} rs={6} />
      </group>
    ))}
    {/* lingkaran halo relief di belakang otak */}
    <group position={[0, 5.0, -22.4]}>
      {[5.6, 4.6, 3.7].map((rr, j) => (
        <mesh key={j}><torusGeometry args={[rr, j === 1 ? 0.09 : 0.16, 10, 96]} /><M c={j === 1 ? BIRU_T : '#2f3874'} e={j === 1 ? BIRU : undefined} ei={0.5 + 0.6 * nyala(frame, j, 35)} /></mesh>
      ))}
      {Array.from({ length: 12 }).map((_, k) => {
        const a = (k / 12) * Math.PI * 2;
        return <Batang key={k} a={[Math.cos(a) * 3.7, Math.sin(a) * 3.7, 0]} b={[Math.cos(a) * 5.9, Math.sin(a) * 5.9, -1.0]} r={0.07} c="#2c3470" seg={8} />;
      })}
    </group>
  </group>
);

/* ---------- otak besar ---------- */
const Otak = ({ frame }) => {
  const napas = 1 + 0.01 * Math.sin(frame / 30);
  const gelombang = (x0, i) => 0.08 + 0.32 * Math.max(0, Math.sin(frame / 18 - x0 * 0.9 + acak(i) * 0.8));
  return (
    <group position={OTAK} scale={napas}>
      {/* dua belahan otak besar */}
      {[0.8, -0.8].map((z) => (
        <mesh key={z} position={[0, 0, z]} scale={[2.6, 1.8, 1.75]}><sphereGeometry args={[1, 48, 32]} /><M c="#222a5c" r={0.7} /></mesh>
      ))}
      {/* lobus temporal */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[-0.55, -0.85, s * 1.0]} scale={[1.65, 0.82, 0.8]}><sphereGeometry args={[1, 32, 24]} /><M c="#242c60" r={0.7} /></mesh>
      ))}
      {/* lipatan gyri */}
      {[...GYRI_DEPAN, ...GYRI_BELAKANG, ...GYRI_TEMPORAL].map((g) => (
        <Pipa key={g.i} k={g.k} r={g.r} c={g.w} e={BIRU} ei={gelombang(g.x0, g.i)} seg={40} rs={8} />
      ))}
      {/* celah & sulkus utama */}
      <Pipa k={FISURA} r={0.13} c="#0f1330" seg={40} />
      <Pipa k={SULKUS_SENTRAL} r={0.09} c="#121638" seg={30} />
      <Pipa k={SYLVIAN} r={0.1} c="#121638" seg={30} />
      {/* otak kecil (cerebellum) + folia */}
      <mesh position={[1.9, -1.2, 0]} scale={[1.05, 0.7, 1.5]}><sphereGeometry args={[1, 36, 24]} /><M c="#262f68" r={0.75} /></mesh>
      {FOLIA.map((f) => <Pipa key={f.i} k={f.k} r={0.05} c={GYRI[f.i % GYRI.length]} e={BIRU} ei={0.1 + 0.2 * nyala(frame, f.i, 20)} seg={36} rs={6} />)}
      {/* batang otak: otak tengah, pons, medula */}
      <Batang a={[0.72, -0.9, 0]} b={[1.0, -2.2, 0]} r={0.44} c="#2c3470" kapsul seg={20} />
      <Bola p={[0.72, -1.7, 0.18]} r={0.5} s={[0.9, 1, 1]} c="#303a7a" seg={24} />
      {[-0.2, 0, 0.2].map((dz, j) => <Batang key={j} a={[0.3, -1.55, 0.35 + dz]} b={[1.1, -1.85, 0.38 + dz]} r={0.03} c="#3a4796" seg={6} />)}
      <Batang a={[1.0, -2.2, 0]} b={[1.15, -2.85, 0]} r={0.3} r2={0.27} c="#2c3470" seg={18} />
      {/* saraf kranial menjuntai pendek */}
      {[[-0.2, -1.3, 0.9], [0.2, -1.5, 0.7], [0.5, -1.9, 0.55]].map((p, j) => (
        <Batang key={j} a={[0.65, -1.5 - j * 0.2, 0.35]} b={p} r={0.04} c="#5a86e0" e={BIRU} ei={0.5} seg={6} />
      ))}
      {/* titik sinyal berkedip di permukaan */}
      {Array.from({ length: 22 }).map((_, k) => {
        const th = 0.3 + acak(k + 600) * 1.9, ph = 0.2 + acak(k + 700) * 2.7;
        const p = permukaanDepan(th, ph, 1.06);
        const kd = Math.max(0, Math.sin(frame / 7 + k * 2.3));
        return <Bola key={k} p={p} r={0.05 + kd * 0.04} c="#d6e6ff" e={BIRU} ei={0.5 + kd * 2.5} seg={10} />;
      })}
    </group>
  );
};

/* ---------- sumsum tulang belakang, simpul pusat, akar penopang ---------- */
const PusatSaraf = ({ frame }) => (
  <group>
    <Pipa k={SUMSUM} r={0.26} c="#2c3470" seg={30} rs={12} />
    <Pipa k={SUMSUM} r={0.08} c={BIRU_T} e={BIRU} ei={0.8 + 0.6 * nyala(frame, 3, 10)} seg={30} rs={6} />
    {/* ruas tulang belakang (relief) */}
    {[0.25, 0.5, 0.75].map((t, j) => {
      const p = SUMSUM.getPointAt(t);
      return (
        <group key={j} position={p.toArray()}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.36, 0.09, 8, 24]} /><M c="#37428a" /></mesh>
          {[-1, 1].map((s) => <Batang key={s} a={[0, 0, 0]} b={[s * 0.75, -0.18, 0.15]} r={0.045} c="#5a86e0" e={BIRU} ei={0.6} seg={6} />)}
          <mesh position={[0, 0, -0.42]}><boxGeometry args={[0.16, 0.12, 0.3]} /><M c="#303a7a" /></mesh>
        </group>
      );
    })}
    {/* simpul pusat di lantai (pleksus) */}
    <group position={[HUB[0], 0, HUB[2]]}>
      <mesh position={[0, 0.09, 0]}><cylinderGeometry args={[1.15, 1.25, 0.18, 6]} /><M c="#262d63" /></mesh>
      <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.85, 0.95, 0.06, 6]} /><M c="#2f3874" /></mesh>
      <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.62, 0.05, 8, 36]} /><M c={BIRU_T} e={BIRU} ei={1 + 0.8 * nyala(frame, 1, 9)} /></mesh>
      {Array.from({ length: 6 }).map((_, k) => {
        const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
        return <Bola key={k} p={[Math.cos(a) * 1.0, 0.21, Math.sin(a) * 1.0]} r={0.06} c="#8a96c8" seg={8} />;
      })}
    </group>
    {/* akar serat penopang otak */}
    {AKAR.map((a) => (a.inti ? (
      <group key={a.i}>
        <Pipa k={a.k} r={0.06} c={BIRU_T} e={BIRU} ei={0.4 + 0.8 * nyala(frame, a.i, 15)} seg={30} rs={6} />
        <mesh position={[a.bawah[0], 0.12, a.bawah[2]]}><coneGeometry args={[0.45, 0.3, 10]} /><M c="#262d63" /></mesh>
      </group>
    ) : (
      <Pipa key={a.i} k={a.k} r={0.075} c={RELIEF[a.i % RELIEF.length]} seg={40} rs={6} />
    )))}
  </group>
);

/* ---------- jaringan saraf di lantai + pulsa ---------- */
const SarafLantai = ({ frame }) => (
  <group>
    {BATANG_LANTAI.map((k, ti) => (
      <group key={ti}>
        <Pipa k={k} r={0.17} c="#2c3470" seg={48} rs={8} />
        <Pipa k={k} r={0.07} c="#5f8fe6" e={BIRU} ei={0.45 + 0.4 * nyala(frame, ti, 18)} seg={48} rs={6} />
        {[0, 1, 2].map((p) => {
          const t = (frame / 75 + p / 3 + acak(ti) * 0.3) % 1;
          const pos = k.getPointAt(t).toArray();
          pos[1] += 0.08;
          return (
            <group key={p} position={pos}>
              <Bola p={[0, 0, 0]} r={0.11} c="#e8f1ff" e={BIRU} ei={3} seg={12} />
              <Bola p={[0, 0, 0]} r={0.24} c={BIRU} e={BIRU} ei={1} op={0.28} seg={12} />
            </group>
          );
        })}
      </group>
    ))}
    {RANTING.map((r) => (
      <group key={r.i}>
        <Pipa k={r.k} r={r.r} c="#2f4a92" e={BIRU} ei={0.12 + 0.35 * nyala(frame, r.i, 24)} seg={24} rs={6} />
        <Bola p={r.ujung} r={r.r * 1.6} c="#6f9be8" e={BIRU} ei={0.3 + 0.7 * nyala(frame, r.i, 11)} seg={8} />
      </group>
    ))}
  </group>
);

/* ---------- panel relief (dasar untuk siluet lengan & kaki) ---------- */
const PanelRelief = ({ pos, rotY, seed, frame, children }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    {/* alas */}
    <mesh position={[0, 0.2, 0]}><boxGeometry args={[3.5, 0.4, 1.05]} /><M c="#20244a" /></mesh>
    <mesh position={[0, 0.43, 0]}><boxGeometry args={[3.3, 0.06, 0.9]} /><M c="#2a2f5e" /></mesh>
    {[-1, 1].map((s) => <mesh key={s} position={[s * 1.6, 0.2, 0.53]}><boxGeometry args={[0.18, 0.36, 0.02]} /><M c="#2f3874" /></mesh>)}
    {/* soket saraf di alas */}
    <mesh position={[0, 0.3, 0.53]} rotation={[0, 0, 0]}><torusGeometry args={[0.16, 0.04, 8, 20]} /><M c={BIRU_T} e={BIRU} ei={1 + nyala(frame, seed, 8)} /></mesh>
    {/* lempeng */}
    <mesh position={[0, 2.75, -0.1]}><boxGeometry args={[3.0, 4.6, 0.36]} /><M c="#1b1f3f" /></mesh>
    <mesh position={[0, 2.8, 0.09]}><boxGeometry args={[2.62, 4.2, 0.02]} /><M c="#161a35" /></mesh>
    {/* bingkai berbevel */}
    <mesh position={[0, 5.05, 0]}><boxGeometry args={[3.24, 0.24, 0.46]} /><M c="#2c3470" /></mesh>
    <mesh position={[0, 5.2, 0]}><boxGeometry args={[3.0, 0.08, 0.38]} /><M c="#37428a" /></mesh>
    <mesh position={[0, 0.58, 0]}><boxGeometry args={[3.24, 0.22, 0.46]} /><M c="#2c3470" /></mesh>
    {[-1, 1].map((s) => (
      <group key={s}>
        <mesh position={[s * 1.51, 2.8, 0]}><boxGeometry args={[0.22, 4.7, 0.46]} /><M c="#2c3470" /></mesh>
        <mesh position={[s * 1.51, 2.8, 0.24]}><boxGeometry args={[0.08, 4.4, 0.02]} /><M c="#3a4796" /></mesh>
        {/* paku keling */}
        {[0.9, 1.8, 2.7, 3.6, 4.5].map((y) => <Bola key={y} p={[s * 1.51, y, 0.24]} r={0.04} c="#8a96c8" seg={8} />)}
        {/* sudut heksagon */}
        {[0.58, 5.05].map((y) => (
          <mesh key={y} position={[s * 1.51, y, 0.25]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.17, 0.19, 0.06, 6]} /><M c="#37428a" /></mesh>
        ))}
      </group>
    ))}
    {/* mahkota atas */}
    <mesh position={[0, 5.35, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.32, 0.36, 0.3, 6]} /><M c="#2f3874" /></mesh>
    <Bola p={[0, 5.35, 0.18]} r={0.12} c={BIRU_T} e={BIRU} ei={0.8 + nyala(frame, seed + 2, 12)} seg={12} />
    {/* tekstur heksagon kecil di bidang dalam */}
    {Array.from({ length: 15 }).map((_, j) => Array.from({ length: 8 }).map((__, i) => {
      const x = -1.12 + i * 0.32 + (j % 2 ? 0.16 : 0);
      const y = 0.92 + j * 0.28;
      if (x > 1.2) return null;
      const n = seed + j * 8 + i;
      return (
        <mesh key={j + '-' + i} position={[x, y, 0.11]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.13, 0.145, 0.025 + acak(n) * 0.03, 6]} /><M c={NAVY[Math.floor(acak(n + 1) * NAVY.length)]} />
        </mesh>
      );
    }))}
    {/* label timbul fiktif (garis glif) */}
    <group position={[0, 0.25, 0.54]}>
      {[-0.9, -0.62, -0.4, 0.4, 0.66, 0.92].map((x, j) => <mesh key={j} position={[x, 0, 0]}><boxGeometry args={[0.18 - (j % 2) * 0.06, 0.05, 0.015]} /><M c="#3a4796" /></mesh>)}
    </group>
    {children}
  </group>
);

/* ---- siluet lengan (lengan ditekuk) ---- */
const SARAF_LENGAN = kurva([[0, 0.3, 0.54], [0.0, 0.75, 0.15], [-0.9, 1.4, 0.14], [-1.05, 2.3, 0.14], [-0.95, 3.0, 0.62], [-0.25, 2.9, 0.62], [0.38, 2.72, 0.56], [0.5, 3.4, 0.52], [0.57, 4.35, 0.56]]);
const SARAF_JARI = [[0.38, 4.38], [0.46, 4.5], [0.54, 4.62], [0.62, 4.74]].map(([x, y]) => kurva([[0.57, 4.3, 0.56], [x + 0.05, y - 0.05, 0.6], [x + 0.25, y, 0.58]]));
const SARAF_SIKU = kurva([[0.38, 2.72, 0.56], [0.15, 2.55, 0.5], [-0.15, 2.45, 0.48]]);
const Lengan = ({ frame }) => {
  const c1 = '#3a4796', c2 = '#34408a', c3 = '#41509f';
  return (
    <group>
      {/* bahu & tepi dada */}
      <Batang a={[-1.15, 3.0, 0.15]} b={[-1.15, 1.25, 0.15]} r={0.22} c="#2b3575" kapsul />
      <Bola p={[-0.9, 3.05, 0.2]} r={0.5} s={[1, 1, 0.6]} c={c3} />
      {/* lengan atas + otot bisep/trisep */}
      <Batang a={[-0.85, 3.0, 0.2]} b={[0.35, 2.75, 0.2]} r={0.32} c={c1} kapsul />
      <Bola p={[-0.2, 3.14, 0.24]} r={0.38} s={[1.4, 0.8, 0.6]} c={c3} />
      <Bola p={[-0.3, 2.6, 0.2]} r={0.3} s={[1.4, 0.7, 0.55]} c={c2} />
      {/* siku */}
      <Bola p={[0.4, 2.72, 0.2]} r={0.31} s={[1, 1, 0.75]} c={c2} />
      {/* lengan bawah */}
      <Batang a={[0.4, 2.75, 0.2]} b={[0.56, 4.05, 0.2]} r={0.26} c={c1} kapsul />
      <Bola p={[0.42, 3.25, 0.22]} r={0.3} s={[0.85, 1.5, 0.62]} c={c3} />
      {/* pergelangan & kepalan */}
      <Bola p={[0.56, 4.12, 0.2]} r={0.22} s={[1, 0.8, 0.8]} c={c2} />
      <Bola p={[0.6, 4.48, 0.22]} r={0.3} s={[1.15, 1.05, 0.72]} c={c1} />
      {[4.36, 4.5, 4.64, 4.78].map((y, j) => (
        <Batang key={j} a={[0.42, y, 0.42]} b={[0.82, y + 0.02, 0.4]} r={0.075} c={j % 2 ? c3 : c2} kapsul seg={10} />
      ))}
      <Batang a={[0.35, 4.2, 0.38]} b={[0.62, 4.33, 0.5]} r={0.07} c={c3} kapsul seg={10} />
      {/* kuku kecil */}
      {[4.36, 4.5, 4.64, 4.78].map((y, j) => <mesh key={j} position={[0.9, y + 0.02, 0.43]}><boxGeometry args={[0.05, 0.08, 0.04]} /><M c="#5866b0" /></mesh>)}
      {/* saraf menyala */}
      <Pipa k={SARAF_LENGAN} r={0.055} c={BIRU_T} e={BIRU} ei={1 + 0.8 * nyala(frame, 5, 10)} seg={64} rs={6} />
      {SARAF_JARI.map((k, j) => <Pipa key={j} k={k} r={0.025} c={BIRU_T} e={BIRU} ei={1.2} seg={12} rs={5} />)}
      <Pipa k={SARAF_SIKU} r={0.03} c={BIRU_T} e={BIRU} ei={1} seg={12} rs={5} />
      {[0, 1].map((p) => {
        const t = (frame / 60 + p * 0.5) % 1;
        return <Bola key={p} p={SARAF_LENGAN.getPointAt(t).toArray()} r={0.09} c="#ffffff" e={BIRU} ei={3} seg={10} />;
      })}
    </group>
  );
};

/* ---- siluet kaki (telapak menghadap kanan) ---- */
const SARAF_KAKI = kurva([[0, 0.3, 0.54], [-0.1, 0.75, 0.15], [-0.9, 1.6, 0.14], [-0.95, 3.4, 0.14], [-0.4, 4.25, 0.66], [-0.38, 3.3, 0.62], [-0.05, 2.45, 0.56], [-0.22, 1.7, 0.54], [-0.02, 1.0, 0.48], [0.4, 0.82, 0.38], [0.95, 0.76, 0.35]]);
const SARAF_JEMARI = [0.62, 0.7, 0.78].map((y, j) => kurva([[0.7, 0.78, 0.36], [1.0, y + 0.02, 0.34], [1.15 - j * 0.03, y, 0.3]]));
const Kaki = ({ frame }) => {
  const c1 = '#3a4796', c2 = '#34408a', c3 = '#41509f';
  return (
    <group>
      {/* pinggul / gluteus */}
      <Bola p={[-0.3, 4.3, 0.2]} r={0.52} s={[1.15, 0.9, 0.58]} c={c3} />
      {/* paha + otot */}
      <Batang a={[-0.2, 4.3, 0.2]} b={[0.15, 2.55, 0.2]} r={0.42} c={c1} kapsul />
      <Bola p={[0.15, 3.5, 0.24]} r={0.4} s={[0.9, 1.6, 0.62]} c={c3} />
      <Bola p={[-0.36, 3.5, 0.2]} r={0.33} s={[0.8, 1.5, 0.55]} c={c2} />
      {/* lutut + tempurung */}
      <Bola p={[0.2, 2.45, 0.2]} r={0.36} s={[1, 1, 0.72]} c={c2} />
      <Bola p={[0.5, 2.5, 0.32]} r={0.14} s={[0.8, 1, 0.8]} c="#4b5ab0" />
      {/* tulang kering + betis */}
      <Batang a={[0.15, 2.4, 0.2]} b={[0.0, 1.0, 0.2]} r={0.28} c={c1} kapsul />
      <Bola p={[-0.2, 1.95, 0.22]} r={0.34} s={[0.9, 1.5, 0.6]} c={c3} />
      {/* pergelangan + telapak */}
      <Bola p={[0.0, 0.95, 0.2]} r={0.24} s={[1, 1, 0.75]} c={c2} />
      <Bola p={[-0.22, 0.78, 0.2]} r={0.2} s={[1.1, 0.9, 0.75]} c={c2} />
      <Batang a={[-0.18, 0.8, 0.2]} b={[0.95, 0.74, 0.2]} r={0.17} c={c1} kapsul />
      {[0, 1, 2, 3, 4].map((j) => (
        <Bola key={j} p={[1.12 - j * 0.015, 0.7 + j * 0.035, 0.32 - j * 0.07]} r={0.075 - j * 0.008} c={c3} seg={10} />
      ))}
      {/* saraf skiatik menyala */}
      <Pipa k={SARAF_KAKI} r={0.06} c={BIRU_T} e={BIRU} ei={1 + 0.8 * nyala(frame, 9, 10)} seg={72} rs={6} />
      {SARAF_JEMARI.map((k, j) => <Pipa key={j} k={k} r={0.025} c={BIRU_T} e={BIRU} ei={1.2} seg={12} rs={5} />)}
      {[0, 1].map((p) => {
        const t = (frame / 70 + p * 0.5) % 1;
        return <Bola key={p} p={SARAF_KAKI.getPointAt(t).toArray()} r={0.09} c="#ffffff" e={BIRU} ei={3} seg={10} />;
      })}
    </group>
  );
};

/* ---------- sel neuron di depan kiri/kanan ---------- */
const Neuron = ({ pos, rotY = 0, seed, frame }) => {
  const den = Array.from({ length: 7 }).map((_, k) => {
    const a = (k / 7) * Math.PI * 2 + acak(seed + k) * 0.5;
    const naik = 0.15 + acak(seed + k + 20) * 0.75;
    const d = [Math.cos(a) * Math.cos(naik), Math.sin(naik), Math.sin(a) * Math.cos(naik)];
    const L = 0.8 + acak(seed + k + 30) * 0.5;
    const ujung = [d[0] * (0.45 + L), 0.5 + d[1] * (0.45 + L), d[2] * (0.45 + L)];
    const awal = [d[0] * 0.4, 0.5 + d[1] * 0.4, d[2] * 0.4];
    return { awal, ujung, k, d };
  });
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* badan sel */}
      <Bola p={[0, 0.5, 0]} r={0.55} s={[1, 0.88, 1]} c="#2f3a7c" seg={28} />
      {Array.from({ length: 12 }).map((_, k) => (
        <Bola key={k} p={[(acak(seed + k) - 0.5) * 0.8, 0.45 + acak(seed + k + 1) * 0.45, (acak(seed + k + 2) - 0.5) * 0.8]} r={0.09 + acak(seed + k + 3) * 0.06} c={GYRI[k % GYRI.length]} seg={10} />
      ))}
      {/* inti sel menyala (terlihat lewat bukaan) */}
      <Bola p={[0, 0.58, 0.38]} r={0.2} c="#a9c8ff" e={BIRU} ei={0.8 + 1.2 * nyala(frame, seed, 12)} seg={16} />
      <mesh position={[0, 0.58, 0.4]}><torusGeometry args={[0.24, 0.04, 8, 24]} /><M c="#37428a" /></mesh>
      {/* dendrit bercabang + duri */}
      {den.map((d) => {
        const c1 = tbh(d.awal, d.ujung, 1);
        const sub = [0.7, -0.7].map((s) => [c1[0] + (d.d[2] * s) * 0.45, c1[1] + 0.25, c1[2] - (d.d[0] * s) * 0.45]);
        return (
          <group key={d.k}>
            <Batang a={d.awal} b={d.ujung} r={0.13} r2={0.05} c="#2c3470" seg={10} />
            <Pipa k={kurva([d.awal, tbh(d.awal, d.ujung, 0.5), d.ujung])} r={0.028} c={BIRU_T} e={BIRU} ei={0.5 + nyala(frame, seed + d.k, 9)} seg={10} rs={5} />
            {sub.map((p, j) => (
              <group key={j}>
                <Batang a={d.ujung} b={p} r={0.05} r2={0.02} c="#34408a" seg={8} />
                <Bola p={p} r={0.045} c={BIRU_T} e={BIRU} ei={0.8 + nyala(frame, seed + d.k * 2 + j, 7)} seg={8} />
              </group>
            ))}
          </group>
        );
      })}
      {/* bukit akson */}
      <Batang a={[0, 0.3, -0.4]} b={[0, 0.12, -0.95]} r={0.24} r2={0.1} c="#2f3a7c" seg={14} />
    </group>
  );
};

/* ---------- astrosit (sel glia berbentuk bintang) ---------- */
const Astrosit = ({ pos, seed, frame }) => (
  <group position={pos}>
    <Bola p={[0, 0.25, 0]} r={0.28} c="#323b7d" seg={16} />
    {Array.from({ length: 9 }).map((_, k) => {
      const a = (k / 9) * Math.PI * 2 + acak(seed + k);
      const L = 0.7 + acak(seed + k + 4) * 0.6;
      const up = acak(seed + k + 9) * 0.6;
      return (
        <group key={k}>
          <Batang a={[0, 0.25, 0]} b={[Math.cos(a) * L, 0.05 + up, Math.sin(a) * L]} r={0.07} r2={0.02} c="#2c3470" seg={8} />
          <Bola p={[Math.cos(a) * L, 0.05 + up, Math.sin(a) * L]} r={0.035} c={BIRU_T} e={BIRU} ei={0.4 + nyala(frame, seed + k, 13)} seg={6} />
        </group>
      );
    })}
  </group>
);

/* ---------- akson bermielin dengan lompatan sinyal (saltatori) ---------- */
const Akson = ({ data, frame, geser }) => {
  const n = data.seg.length;
  const aktif = (frame / 3 + geser) % n;
  return (
    <group>
      <Pipa k={data.k} r={0.11} c="#5a86e0" e={BIRU} ei={0.5} seg={96} rs={8} />
      {data.seg.map((s) => {
        const jarak = (aktif - s.i + n) % n;
        const kilat = Math.max(0, 1 - jarak / 3);
        return (
          <group key={s.i}>
            <Batang a={s.a} b={s.b} r={0.32} c={RELIEF[s.i % RELIEF.length]} kapsul seg={16} />
            {/* inti sel Schwann */}
            <Bola p={tbh(s.a, s.b, 0.5).map((v, j) => v + (j === 1 ? 0.3 : 0))} r={0.08} c="#41509f" seg={8} />
            {/* nodus Ranvier */}
            {s.i < n - 1 ? <Bola p={s.nodus} r={0.14} c="#cfe0ff" e={BIRU} ei={0.4 + kilat * 3.5} seg={10} /> : null}
          </group>
        );
      })}
      {/* kaki tumpuan di lantai */}
      <mesh position={[data.seg[0].a[0], 0.15, data.seg[0].a[2]]}><coneGeometry args={[0.6, 0.3, 12]} /><M c="#262d63" /></mesh>
    </group>
  );
};

/* ---------- tiang lampu sinaps (penerang biru) ---------- */
const LampuSinaps = ({ pos, seed, frame }) => {
  const k = nyala(frame, seed, 11);
  return (
    <group position={pos}>
      <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.35, 0.45, 0.24, 6]} /><M c="#262d63" /></mesh>
      <Batang a={[0, 0.2, 0]} b={[0.1, 1.4, 0.05]} r={0.09} r2={0.06} c="#2c3470" seg={10} />
      <Batang a={[0.1, 1.4, 0.05]} b={[-0.05, 2.3, 0]} r={0.06} r2={0.05} c="#2c3470" seg={10} />
      <Batang a={[0.1, 1.3, 0.05]} b={[0.5, 1.8, 0.1]} r={0.04} r2={0.02} c="#34408a" seg={8} />
      <Bola p={[0.52, 1.82, 0.1]} r={0.07} c={BIRU_T} e={BIRU} ei={1 + k} seg={10} />
      {/* bouton sinaps */}
      <Bola p={[-0.05, 2.5, 0]} r={0.26} c="#bcd5ff" e={BIRU} ei={1.2 + 1.2 * k} seg={20} />
      <Bola p={[-0.05, 2.5, 0]} r={0.42} c={BIRU} e={BIRU} ei={0.6} op={0.18} seg={16} />
      {/* vesikel neurotransmiter */}
      {[0, 1, 2, 3].map((j) => {
        const t = (frame / 50 + j / 4) % 1;
        return <Bola key={j} p={[-0.05 + Math.cos(j * 1.6) * 0.35 * t, 2.5 + t * 0.6, Math.sin(j * 1.6) * 0.35 * t]} r={0.035 * (1 - t * 0.6)} c="#d8e6ff" e={BIRU} ei={1.5} op={1 - t} seg={6} />;
      })}
      <pointLight position={[-0.05, 2.6, 0.3]} intensity={1.6 + k} distance={6} decay={1.6} color={BIRU} />
    </group>
  );
};

/* ---------- partikel melayang ---------- */
const Partikel = ({ frame }) => (
  <group>
    {Array.from({ length: 46 }).map((_, k) => {
      const t = (frame / 300 + acak(k + 40)) % 1;
      const x = (acak(k) - 0.5) * 18;
      const z = -3.5 - acak(k + 9) * 14;
      const y = 0.4 + t * 8;
      return <Bola key={k} p={[x + Math.sin(frame / 40 + k) * 0.2, y, z]} r={0.03 + acak(k + 3) * 0.03} c="#cfe0ff" e={BIRU} ei={1.5 * Math.sin(t * Math.PI)} op={0.9} seg={6} />;
    })}
    {/* kilau amber dari Pijar */}
    {Array.from({ length: 14 }).map((_, k) => {
      const t = (frame / 220 + acak(k + 500)) % 1;
      return <Bola key={'a' + k} p={[-2.5 + (acak(k + 501) - 0.5) * 4, 5 + t * 3, -13.5 + (acak(k + 502) - 0.5) * 3]} r={0.035} c="#ffe1a8" e={AMBER} ei={1.6 * Math.sin(t * Math.PI)} seg={6} />;
    })}
  </group>
);

/* ============================================================
 * LATAR UTAMA
 * ============================================================ */
export default function RuangOtak({ frame = 0 }) {
  return (
    <group>
      {/* ===== lapis belakang: dinding kubah heksagon + pohon saraf ===== */}
      <Lantai />
      <Dinding frame={frame} />

      {/* ===== lapis tengah: otak, batang otak, jaringan saraf ===== */}
      <Otak frame={frame} />
      <PusatSaraf frame={frame} />
      <SarafLantai frame={frame} />

      {/* panel relief lengan (kiri) & kaki (kanan) */}
      <PanelRelief pos={[-4.8, 0, -7.6]} rotY={0.4} seed={10} frame={frame}><Lengan frame={frame} /></PanelRelief>
      <PanelRelief pos={[4.8, 0, -7.6]} rotY={-0.4} seed={90} frame={frame}><Kaki frame={frame} /></PanelRelief>

      {/* ===== lapis depan: neuron, glia, akson pembingkai ===== */}
      <Neuron pos={[-5.5, 0, 2.2]} rotY={0.2} seed={70} frame={frame} />
      <Neuron pos={[5.9, 0, 1.3]} rotY={-0.3} seed={140} frame={frame} />
      <Astrosit pos={[-7.6, 0, -1.6]} seed={210} frame={frame} />
      <Astrosit pos={[7.5, 0, -2.6]} seed={260} frame={frame} />
      <Astrosit pos={[-3.6, 0, -15.5]} seed={310} frame={frame} />
      <Astrosit pos={[4.6, 0, -13.8]} seed={360} frame={frame} />
      <Akson data={AKSON_KIRI} frame={frame} geser={0} />
      <Akson data={AKSON_KANAN} frame={frame} geser={11} />
      <LampuSinaps pos={[-7.0, 0, -8.6]} seed={1} frame={frame} />
      <LampuSinaps pos={[7.0, 0, -8.8]} seed={2} frame={frame} />
      {/* cincin relief di lantai mengelilingi area tokoh (rata lantai, tidak menghalangi) */}
      <group position={[0, 0.075, 0.5]}>
        {[3.9, 4.25].map((rr, j) => (
          <mesh key={j} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[rr, j ? 0.035 : 0.06, 6, 120]} /><M c={j ? '#5f8fe6' : '#2c3470'} e={j ? BIRU : undefined} ei={0.3 + 0.4 * nyala(frame, j, 20)} /></mesh>
        ))}
        {Array.from({ length: 24 }).map((_, k) => {
          const a = (k / 24) * Math.PI * 2;
          const hidup = Math.max(0, Math.sin(frame / 8 - k * 0.5));
          return (
            <mesh key={k} position={[Math.cos(a) * 4.07, 0, Math.sin(a) * 4.07]} rotation={[0, -a, 0]}>
              <cylinderGeometry args={[0.09, 0.11, 0.05, 6]} /><M c="#8fb3f2" e={BIRU} ei={0.3 + hidup * 1.5} />
            </mesh>
          );
        })}
      </group>
      <LampuSinaps pos={[-8.8, 0, -10.5]} seed={3} frame={frame} />
      <LampuSinaps pos={[9.0, 0, -11.0]} seed={4} frame={frame} />

      <Partikel frame={frame} />

      {/* ===== pencahayaan redup: glow biru + rim amber Pijar ===== */}
      <ambientLight intensity={0.22} color="#3a4a9a" />
      <pointLight position={[0, 4.5, -6.6]} intensity={5} distance={14} decay={1.5} color={BIRU} />
      <pointLight position={[1.3, 1.2, -8.8]} intensity={3} distance={8} decay={1.6} color="#6aa2ff" />
      <pointLight position={[0, 7, -20]} intensity={4} distance={14} decay={1.5} color={BIRU} />
      <pointLight position={[-2.6, 7.2, -14.2]} intensity={10} distance={16} decay={1.6} color="#FFB04A" />
      <pointLight position={[4.5, 3.5, 3.5]} intensity={2.6} distance={10} decay={1.6} color={AMBER} />
    </group>
  );
}
