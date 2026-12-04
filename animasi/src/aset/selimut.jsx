import React from 'react';
import * as THREE from 'three';

/*
 * Selimut quilt kain krem #F5EBD8, ±1,8 m (sumbu X) x 1,4 m (sumbu Z), tebal ±2,5 cm, tergeletak di lantai
 * dengan lipatan lembut (dua punggung lipatan diagonal + gundukan kain menumpuk di satu sisi).
 * Acuan dunia nyata: selimut quilt/bedcover katun — kotak-kotak jahitan 10 cm yang menggembung, titik ikat (tufting)
 * di tiap persilangan jahitan, lis/bis satin di sisi panjang, rumbai (fringe) bersimpul di sisi pendek,
 * dua pita motif cokelat susu dekat ujung, label jahit merek fiktif, bordir bunga kecil di pojok,
 * plus keausan: bulu kain menggumpal (pilling), benang lepas, noda teh samar.
 *
 * Animasi (deterministik dari frame): saat sentakan selimut terlempar ke atas (±1 m), tepi-tepinya tertinggal
 * dan berkibar, lalu jatuh PELAN seperti parasut (kubah, tepi turun dulu), mendarat dengan riak kecil & kepulan debu.
 *
 * Props tambahan (opsional):
 *   sentak : detik (angka) atau daftar detik kapan sentakan terjadi. Bawaan: tiap 3,4 dtk mulai 0,4 dtk;
 *            saat bergerak=true: tiap 2,6 dtk.
 *   warna  : warna dasar kain (bawaan krem #F5EBD8)
 */
export const meta = {
  nama: 'selimut',
  jenis: 'properti',
  keterangan: 'selimut quilt kain krem 1,8 x 1,4 m berlipat lembut, kotak jahitan menggembung, lis satin, rumbai di ujung; terlempar ke atas lalu jatuh pelan saat sentakan',
  ukuran: 1.8,
};

/* ---------- utilitas ---------- */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const halus = (p) => p * p * (3 - 2 * p);
const nada = (hex, dl = 0, ds = 0) => {
  const c = new THREE.Color(hex); const h = {}; c.getHSL(h);
  c.setHSL(h.h, klem(h.s + ds), klem(h.l + dl));
  return '#' + c.getHexString();
};
const gauss = (d, w) => Math.exp(-(d / w) * (d / w));

/* ---------- ukuran & palet ---------- */
const PJ = 1.8, LB = 1.4;           // panjang (X), lebar (Z)
const HU = PJ / 2, HV = LB / 2;
const NU = 12, NV = 9;              // kotak quilt ±15 cm
const DU = PJ / NU, DV = LB / NV;
const KREM = '#F5EBD8';
const PITA = ['#d9c09a', '#d2b78f', '#ddc6a2'];      // pita motif cokelat susu
const PITA_TIPIS = '#c4a57c';
const BIS = ['#ecdcbf', '#e6d5b6', '#f0e2c8'];        // lis satin
const RUMBAI = ['#efe3cb', '#e7d8bc', '#f3e9d6', '#e2d1b2'];
const IKAT = '#cdb894';

/* ---------- material & bentuk ---------- */
const M = ({ c, r = 0.9, m = 0, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null || op > 0.6} />
);
const ud = (tipis) => (tipis ? { garisTipis: 0 } : undefined);

/* ==================================================================
 *  MEDAN BENTUK KAIN
 * ================================================================== */
/* lipatan lembut saat tergeletak (tinggi permukaan tengah kain, m) */
const lipatDiam = (u, v) => {
  let h = 0.018;
  h += 0.085 * gauss(u * 0.55 + v * 0.83 - 0.16, 0.12) * (0.75 + 0.25 * Math.sin(u * 4)); // punggung lipatan diagonal besar
  h += 0.05 * gauss(u * 0.9 - v * 0.42 + 0.47, 0.095);                        // punggung lipatan kedua
  h += 0.04 * gauss(u * 0.2 + v * 0.98 + 0.36, 0.075) * halus(klem((u + 0.7) / 0.9));
  h += 0.12 * gauss(Math.hypot((u - 0.55) * 0.9, v + 0.36), 0.18);          // kain menumpuk
  h += 0.045 * gauss(Math.hypot(u - 0.74, v + 0.1), 0.09);
  h += 0.035 * gauss(Math.hypot(u + 0.58, v - 0.3), 0.13);                   // gelembung kecil
  h += 0.006 * Math.sin(u * 23 + v * 7) * Math.sin(v * 19 - u * 5);           // kerut halus
  return h;
};

/* lintasan lemparan */
const NAIK = 0.38, TURUN = 1.95, PUNCAK = 1.05;
const MENDARAT = NAIK + TURUN;
const keadaan = (tau, t) => {
  let Y = 0;
  if (tau >= 0 && tau < NAIK) { const p = tau / NAIK; Y = PUNCAK * (1 - Math.pow(1 - p, 2.2)); }
  else if (tau >= NAIK) { const p = klem((tau - NAIK) / TURUN); Y = PUNCAK * (1 - Math.pow(p, 1.35)); }
  const udara = tau < 0 ? 0 : halus(klem(tau / 0.16)) * (1 - halus(klem((tau - MENDARAT + 0.45) / 0.7)));
  const kubah = 0.4 + 0.14 * (1 - halus(klem((tau - NAIK) / 0.45)));         // tepi lebih tertinggal saat naik
  const pf = klem(tau / MENDARAT);
  const geser = tau > 0 ? 0.12 * Math.sin(Math.PI * pf) : 0;
  const putar = tau > 0 ? 0.16 * Math.sin(Math.PI * pf) : 0;
  const rD = tau - MENDARAT + 0.25;
  const riak = rD > 0 ? 0.022 * Math.exp(-rD * 3.2) : 0;
  return { Y, udara, kubah, geser, putar, riak, rD, t, tau };
};

/* posisi titik kain (u: -0.9..0.9, v: -0.7..0.7) dalam ruang benda */
const posisi = (u, v, S) => {
  const sk = 1 - 0.13 * S.udara;                                               // kain mengerut saat menggantung
  const r2 = (u / HU) * (u / HU) * 0.62 + (v / HV) * (v / HV) * 0.7;
  let diam = lipatDiam(u, v);
  if (S.riak > 0) diam += S.riak * Math.max(0, Math.sin(u * 6 - S.rD * 10 + v * 3));
  let y = diam;
  if (S.udara > 0.001 || S.Y > 0.001) {
    const kibar = S.udara * (0.045 * Math.sin(u * 5.5 + S.t * 9.5) * (0.35 + r2)
      + 0.03 * Math.sin(v * 7 - S.t * 7.3 + u * 2) * (0.3 + r2)
      + 0.018 * Math.sin((u + v) * 11 + S.t * 13) * r2
      + 0.09 * Math.sin(Math.atan2(v / HV, u / HU) * 6 + S.t * 8) * r2 * r2          // tepi bergelombang seperti parasut
      + 0.05 * Math.sin(u * 3.5 - v * 2.2 + S.t * 6.5) * (0.2 + r2)                    // gelombang menjalar
      + 0.13 * (u / HU) * Math.sin(S.t * 2.3 + 0.6) + 0.07 * (v / HV) * Math.cos(S.t * 1.7)); // miring tak simetris
    y = Math.max(diam, S.Y + 0.016 - S.kubah * S.udara * r2 + kibar);
  }
  return [u * sk + S.geser, y, v * sk];
};

/* kerangka lokal (posisi, orientasi normal, regangan) di titik kain */
const Y_ATAS = new THREE.Vector3(0, 1, 0);
const rangka = (u, v, S) => {
  const e = 0.02;
  const p = posisi(u, v, S);
  const a1 = posisi(u + e, v, S), a0 = posisi(u - e, v, S);
  const b1 = posisi(u, v + e, S), b0 = posisi(u, v - e, S);
  const tu = new THREE.Vector3(a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]);
  const tv = new THREE.Vector3(b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]);
  const su = tu.length() / (2 * e), sv = tv.length() / (2 * e);
  tu.normalize();
  const n = new THREE.Vector3().crossVectors(tv, tu).normalize();
  const tz = new THREE.Vector3().crossVectors(tu, n);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(tu, n, tz));
  return { p, q: [q.x, q.y, q.z, q.w], su, sv, n };
};

/* benda kecil yang menempel di permukaan kain */
const DiKain = ({ u, v, S, naik = 0, rot = 0, children }) => {
  const f = rangka(u, v, S);
  return (
    <group position={f.p} quaternion={f.q}>
      <group position={[0, naik + gembungDi(u, v), 0]} rotation={[0, rot, 0]}>{children}</group>
    </group>
  );
};

/* silinder dari titik a ke b */
const Ruas = ({ a, b, r, c, rr = 0.85, tipis }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = new THREE.Vector3().subVectors(vb, va);
  const L = d.length();
  if (L < 1e-5) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(Y_ATAS, d.normalize());
  const m = va.clone().add(vb).multiplyScalar(0.5);
  return (
    <mesh position={[m.x, m.y, m.z]} quaternion={[q.x, q.y, q.z, q.w]} userData={ud(tipis)}>
      <cylinderGeometry args={[r, r, L * 1.02, 10]} /><M c={c} r={rr} />
    </mesh>
  );
};

/* ==================================================================
 *  BAGIAN-BAGIAN
 * ================================================================== */
/* warna tiap kotak quilt */
const warnaKotak = (i, j, dasar) => {
  if (i === 1 || i === NU - 2) return nada(PITA[(i + j) % PITA.length], (acak(i * 31 + j) - 0.5) * 0.03);
  const kotakKecil = (i === 2 || i === NU - 3) && j % 2 === 0;               // selang-seling di samping pita
  const b = kotakKecil ? nada(dasar, -0.045, 0.04) : dasar;
  return nada(b, (acak(i * 17 + j * 5) - 0.5) * 0.035, (acak(i * 3 + j * 29) - 0.5) * 0.05);
};

/* gembung kapas quilt: 0 di garis jahitan, maksimum di tengah kotak */
const GEMBUNG = 0.011;
const gembungDi = (u, v) => {
  const a = (u + HU) / DU, b = (v + HV) / DV;
  const fa = a - Math.floor(a), fb = b - Math.floor(b);
  const i = Math.min(NU - 1, Math.floor(a)), j = Math.min(NV - 1, Math.floor(b));
  const g = GEMBUNG * (0.8 + acak(i * 7 + j * 13) * 0.4);
  return g * Math.pow(Math.sin(Math.PI * fa) * Math.sin(Math.PI * fb), 0.6);
};

/*
 * Lembar kain menyambung: bidang bersegmen yang titik-titiknya mengikuti medan posisi() yang sama,
 * jadi lembar-lembar bertetangga berbagi tepi persis (tanpa celah). angkat(u,v) = jarak di sepanjang normal.
 */
const Lembar = ({ u0, u1, v0, v1, nu, nv, S, angkat, c, r = 0.93, tipis }) => {
  const geo = React.useMemo(() => new THREE.PlaneGeometry(1, 1, nu, nv), [nu, nv]);
  React.useEffect(() => () => geo.dispose(), [geo]);
  const pos = geo.attributes.position;
  const e = 0.012;
  for (let iy = 0; iy <= nv; iy++) {
    for (let ix = 0; ix <= nu; ix++) {
      const k = iy * (nu + 1) + ix;
      const u = u0 + (u1 - u0) * (ix / nu);
      const v = v0 + (v1 - v0) * (iy / nv);          // baris bidang turun = +v (normal depan menghadap +Y)
      const p = posisi(u, v, S);
      const h = angkat ? angkat(u, v) : 0;
      if (h !== 0) {
        const a1 = posisi(u + e, v, S), a0 = posisi(u - e, v, S);
        const b1 = posisi(u, v + e, S), b0 = posisi(u, v - e, S);
        const tu = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]];
        const tv = [b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]];
        let nx = tv[1] * tu[2] - tv[2] * tu[1], ny = tv[2] * tu[0] - tv[0] * tu[2], nz = tv[0] * tu[1] - tv[1] * tu[0];
        const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
        pos.setXYZ(k, p[0] + nx * h, Math.max(0.001, p[1] + ny * h), p[2] + nz * h);
      } else pos.setXYZ(k, p[0], p[1], p[2]);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return (
    <mesh geometry={geo} userData={ud(tipis)}>
      <meshStandardMaterial color={c} roughness={r} metalness={0} side={THREE.DoubleSide} />
    </mesh>
  );
};

/* 1) kotak-kotak quilt menggembung (tiap kotak satu lembar, nada warna sedikit beda) + garis tenun pita */
const KotakQuilt = ({ S, dasar }) => {
  const out = [];
  for (let i = 0; i < NU; i++) {
    for (let j = 0; j < NV; j++) {
      const u0 = -HU + i * DU, v0 = -HV + j * DV;
      out.push(
        <Lembar key={`${i}-${j}`} u0={u0} u1={u0 + DU} v0={v0} v1={v0 + DV} nu={7} nv={7} S={S}
          angkat={gembungDi} c={warnaKotak(i, j, dasar)} />
      );
      if (i === 1 || i === NU - 2) {
        [0.22, 0.78].forEach((f, s) => {
          const uc = u0 + DU * f;
          out.push(
            <Lembar key={`g${i}-${j}-${s}`} u0={uc - 0.004} u1={uc + 0.004} v0={v0 + 0.012} v1={v0 + DV - 0.012} nu={1} nv={6} S={S}
              angkat={(u, v) => gembungDi(u, v) + 0.0018} c={PITA_TIPIS} tipis />
          );
        });
      }
    }
  }
  return (
    <group>
      {out}
      {/* lapisan bawah (kain pelapis) memberi ketebalan saat terlihat dari bawah/samping */}
      <Lembar u0={-HU} u1={HU} v0={-HV} v1={HV} nu={36} nv={28} S={S} angkat={() => -0.014} c={nada(dasar, -0.06, 0.03)} r={0.97} />
    </group>
  );
};

/* 2) titik ikat jahitan di tiap persilangan */
const TitikIkat = ({ S }) => {
  const out = [];
  for (let i = 1; i < NU; i++) {
    for (let j = 1; j < NV; j++) {
      const u = -HU + i * DU, v = -HV + j * DV;
      const f = rangka(u, v, S);
      out.push(
        <mesh key={`${i}-${j}`} position={[f.p[0] + f.n.x * 0.003, f.p[1] + f.n.y * 0.003, f.p[2] + f.n.z * 0.003]} userData={ud(true)}>
          <sphereGeometry args={[0.0065, 8, 6]} /><M c={nada(IKAT, (acak(i * 41 + j) - 0.5) * 0.06)} />
        </mesh>
      );
    }
  }
  return <group>{out}</group>;
};

/* 3) lis/bis satin di sisi panjang + jahitan tepi di sisi pendek */
const Bis = ({ S }) => {
  const titik = [];
  const LANGKAH = 0.05;
  const nU = Math.round(PJ / LANGKAH), nV = Math.round(LB / LANGKAH);
  // sisi panjang depan (+v) & belakang (-v)
  [HV, -HV].forEach((v, s) => {
    const baris = [];
    for (let k = 0; k <= nU; k++) {
      const p = posisi(-HU + k * LANGKAH, v, S);
      baris.push([p[0], p[1] + 0.002, p[2] + (s === 0 ? 0.004 : -0.004)]);
    }
    titik.push({ baris, r: 0.014, c: BIS, kunci: `p${s}` });
  });
  // sisi pendek: lis tipis (rumbai menempel di sini)
  [HU, -HU].forEach((u, s) => {
    const baris = [];
    for (let k = 0; k <= nV; k++) {
      const p = posisi(u, -HV + k * LANGKAH, S);
      baris.push([p[0] + (s === 0 ? 0.003 : -0.003), p[1] + 0.001, p[2]]);
    }
    titik.push({ baris, r: 0.011, c: PITA, kunci: `u${s}` });
  });
  return (
    <group>
      {titik.map(({ baris, r, c, kunci }) => (
        <group key={kunci}>
          {baris.slice(1).map((b, k) => (
            <Ruas key={k} a={baris[k]} b={b} r={r} c={nada(c[k % c.length], (acak(k + kunci.length * 9) - 0.5) * 0.03)} rr={0.5} />
          ))}
          {baris.map((b, k) => (
            <mesh key={`s${k}`} position={b}>
              <sphereGeometry args={[r, 10, 8]} /><M c={c[0]} r={0.5} />
            </mesh>
          ))}
          {/* jahitan tusuk di sepanjang lis */}
          {baris.slice(1).map((b, k) => {
            const a = baris[k];
            return (
              <mesh key={`j${k}`} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + r * 0.95, (a[2] + b[2]) / 2]} userData={ud(true)}>
                <boxGeometry args={[0.012, 0.002, 0.012]} /><M c="#bba27c" />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
};

/* 4) rumbai bersimpul di dua sisi pendek */
const Rumbai = ({ S }) => {
  const out = [];
  const JARAK = 0.05;
  const n = Math.round(LB / JARAK);
  [1, -1].forEach((arah) => {
    for (let k = 0; k < n; k++) {
      const v = -HV + (k + 0.5) * JARAK;
      const p0 = posisi(arah * HU, v, S);
      const pd = posisi(arah * (HU - 0.03), v, S);
      const luar = new THREE.Vector3(p0[0] - pd[0], p0[1] - pd[1], p0[2] - pd[2]).normalize();
      const idx = k + (arah > 0 ? 0 : 100);
      const kib = S.udara * Math.sin(S.t * 11 + k * 0.9 + arah) * 0.5;
      const titik = [p0];
      let cur = new THREE.Vector3(...p0);
      [0.04, 0.035].forEach((L, s) => {
        const turun = klem(S.udara * (0.75 + s * 0.25));
        const d = new THREE.Vector3(
          luar.x * (1 - turun) + kib * 0.4 * arah,
          luar.y * (1 - turun) - turun + (s === 0 && turun < 0.05 ? 0.15 : 0),
          luar.z * (1 - turun) + kib * 0.5 + (acak(idx * 3 + s) - 0.5) * 0.35,
        ).normalize();
        cur = cur.clone().addScaledVector(d, L * (0.9 + acak(idx + s * 7) * 0.25));
        cur.y = Math.max(cur.y, 0.005);
        titik.push([cur.x, cur.y, cur.z]);
      });
      const c = RUMBAI[Math.floor(acak(idx * 11) * RUMBAI.length)];
      out.push(
        <group key={idx}>
          <Ruas a={titik[0]} b={titik[1]} r={0.0055} c={c} tipis />
          <Ruas a={titik[1]} b={titik[2]} r={0.0045} c={nada(c, 0.01)} tipis />
          {/* simpul */}
          <mesh position={titik[1]} userData={ud(true)}>
            <sphereGeometry args={[0.0085, 10, 8]} /><M c={nada(c, -0.05)} />
          </mesh>
          {/* ujung benang terurai */}
          <mesh position={titik[2]} userData={ud(true)}>
            <sphereGeometry args={[0.0055, 8, 6]} /><M c={nada(c, 0.02)} />
          </mesh>
        </group>
      );
    }
  });
  return <group>{out}</group>;
};

/* 5) label jahit merek fiktif "LELAP·HANGAT" */
const Label = ({ S }) => (
  <DiKain u={-0.675} v={0.622} S={S} naik={0.002} rot={0.08}>
    <mesh userData={ud(true)}><boxGeometry args={[0.085, 0.003, 0.05]} /><M c="#fbf8f1" r={0.6} /></mesh>
    {/* bingkai jahitan label */}
    {[[-0.04, 0, 0.002, 0.048], [0.04, 0, 0.002, 0.048], [0, -0.023, 0.082, 0.002], [0, 0.023, 0.082, 0.002]].map(([x, z, w, d], k) => (
      <mesh key={k} position={[x, 0.002, z]} userData={ud(true)}><boxGeometry args={[w, 0.001, d]} /><M c="#c7b08c" /></mesh>
    ))}
    {/* logo bulan sabit + garis-garis tulisan */}
    <mesh position={[-0.026, 0.002, -0.004]} rotation={[Math.PI / 2, 0, 0.6]} userData={ud(true)}>
      <torusGeometry args={[0.008, 0.0025, 6, 16, Math.PI * 1.3]} /><M c="#8a5a3b" />
    </mesh>
    {[[0.012, -0.008, 0.04], [0.008, 0.002, 0.032], [0.01, 0.012, 0.036]].map(([x, z, w], k) => (
      <mesh key={`g${k}`} position={[x, 0.002, z]} userData={ud(true)}><boxGeometry args={[w, 0.001, 0.0045]} /><M c={k === 0 ? '#8a5a3b' : '#b79a74'} /></mesh>
    ))}
    <mesh position={[-0.026, 0.002, 0.015]} userData={ud(true)}><boxGeometry args={[0.014, 0.001, 0.008]} /><M c="#c0573e" /></mesh>
  </DiKain>
);

/* 6) bordir bunga kecil di pojok */
const Bordir = ({ S }) => (
  <DiKain u={0.675} v={-0.6} S={S} naik={0.002}>
    {[0, 1, 2, 3, 4].map((k) => {
      const a = (k / 5) * Math.PI * 2;
      return (
        <mesh key={k} position={[Math.cos(a) * 0.014, 0, Math.sin(a) * 0.014]} rotation={[0, -a, 0]} scale={[1.6, 0.4, 0.9]} userData={ud(true)}>
          <sphereGeometry args={[0.008, 10, 8]} /><M c={k % 2 ? '#c98f7a' : '#d6a08a'} />
        </mesh>
      );
    })}
    <mesh userData={ud(true)}><sphereGeometry args={[0.006, 10, 8]} /><M c="#d8b25a" /></mesh>
    <mesh position={[-0.012, 0, 0.03]} rotation={[0, 0.5, 0]} userData={ud(true)}><boxGeometry args={[0.004, 0.002, 0.036]} /><M c="#7d8a5a" /></mesh>
    {[[-0.022, 0.034, 0.9], [-0.002, 0.04, -0.7]].map(([x, z, r], k) => (
      <mesh key={`d${k}`} position={[x, 0, z]} rotation={[0, r, 0]} scale={[1.5, 0.35, 0.7]} userData={ud(true)}>
        <sphereGeometry args={[0.007, 10, 8]} /><M c="#8a9a62" />
      </mesh>
    ))}
  </DiKain>
);

/* 7) keausan: noda teh, pilling, benang lepas */
const Keausan = ({ S }) => (
  <group>
    {/* noda teh samar */}
    {[[-0.225, 0.156, 0.026], [-0.2, 0.17, 0.022], [-0.25, 0.14, 0.02], [-0.21, 0.13, 0.018], [-0.175, 0.19, 0.01]].map(([u, v, r], k) => (
      <DiKain key={`n${k}`} u={u} v={v} S={S} naik={0.001 + k * 0.0003}>
        <mesh userData={ud(true)}><cylinderGeometry args={[r, r, 0.0015, 20]} /><M c={k % 2 ? '#e3cda6' : '#e8d5b2'} /></mesh>
      </DiKain>
    ))}
    {/* bulu kain menggumpal */}
    {Array.from({ length: 22 }, (_, k) => {
      const u = -0.8 + acak(k * 13 + 2) * 1.6, v = -0.62 + acak(k * 7 + 5) * 1.24;
      return (
        <DiKain key={k} u={u} v={v} S={S} naik={0.003}>
          <mesh userData={ud(true)}><sphereGeometry args={[0.0045 + acak(k) * 0.003, 8, 6]} /><M c={k % 3 ? '#fbf5ea' : '#e9dcc3'} /></mesh>
        </DiKain>
      );
    })}
    {/* benang lepas di pojok */}
    <DiKain u={0.86} v={0.66} S={S} naik={0.002}>
      <Ruas a={[0, 0, 0]} b={[0.03, 0.002, 0.02]} r={0.0025} c="#e2d2b4" tipis />
      <Ruas a={[0.03, 0.002, 0.02]} b={[0.05, 0.001, 0.008]} r={0.0025} c="#e2d2b4" tipis />
      <Ruas a={[0.05, 0.001, 0.008]} b={[0.066, 0.001, 0.026]} r={0.0022} c="#e2d2b4" tipis />
    </DiKain>
  </group>
);

/* 8) kepulan debu saat mendarat */
const Debu = ({ umur }) => {
  if (umur <= 0 || umur > 0.7) return null;
  const p = umur / 0.7;
  const titik = [];
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    titik.push([Math.cos(a) * (HU + 0.05), Math.sin(a) * (HV + 0.05)]);
  }
  return (
    <group>
      {titik.map(([x, z], i) => [0, 1].map((k) => {
        const a = acak(i * 7 + k) * Math.PI * 2;
        const rr = 0.025 + p * (0.07 + acak(i + k * 3) * 0.04);
        return (
          <mesh key={`${i}-${k}`} position={[x * (1 + p * 0.12) + Math.cos(a) * p * 0.06, 0.02 + p * 0.05 + k * 0.012, z * (1 + p * 0.12) + Math.sin(a) * p * 0.06]} scale={[1, 0.6, 1]}>
            <sphereGeometry args={[rr, 14, 10]} /><M c="#ddd3c2" r={1} op={0.4 * (1 - p)} />
          </mesh>
        );
      }))}
    </group>
  );
};

/* ==================================================================
 *  JADWAL SENTAKAN
 * ================================================================== */
const waktuSentak = (t, props, lama) => {
  const s = props.sentak;
  let daftar = [];
  if (s != null) daftar = (Array.isArray(s) ? s : [s]).map(Number).filter((v) => !Number.isNaN(v));
  else if (props.bergerak) { for (let k = 0.3; k < lama + 3; k += 2.6) daftar.push(k); }
  else { for (let k = 0.4; k < lama + 4; k += 3.4) daftar.push(k); }
  let akhir = -99;
  daftar.forEach((v) => { if (v <= t && v > akhir) akhir = v; });
  return akhir;
};

/* ==================================================================
 *  KOMPONEN UTAMA
 * ================================================================== */
export default function Selimut(props) {
  const frame = props.frame || 0;
  const fps = props.fps || 30;
  const lama = (props.durasi || fps * 6) / fps;
  const t = frame / fps;
  const dasar = props.warna || KREM;

  const t0 = waktuSentak(t, props, lama);
  const tau = t - t0;
  const S = keadaan(tau, t);

  return (
    <group>
      <Debu umur={tau - MENDARAT + 0.35} />
      {/* bayangan samar di lantai saat selimut melayang */}
      {S.Y > 0.05 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[S.geser, 0.002, 0]} scale={[HU * (1.05 - S.Y * 0.15), HV * (1.05 - S.Y * 0.15), 1]}>
          <circleGeometry args={[1, 40]} /><M c="#6f6658" r={1} op={klem(0.28 - S.Y * 0.12, 0.08, 0.28)} />
        </mesh>
      )}
      {/* kain bergerak sebagai satu kesatuan, sedikit berputar saat melayang */}
      <group rotation={[0, S.putar, S.putar * 0.25 * S.udara]}>
        <KotakQuilt S={S} dasar={dasar} />
        <TitikIkat S={S} />
        <Bis S={S} />
        <Rumbai S={S} />
        <Label S={S} />
        <Bordir S={S} />
        <Keausan S={S} />
      </group>
    </group>
  );
}
