import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

/*
 * Kaca pembesar raksasa ±62 cm (properti yang dibawa melayang oleh Pijar).
 *
 * Acuan benda nyata (kaca pembesar genggam klasik / kaca peraga kelas, diperbesar):
 *  - lensa kaca cembung dua sisi, dijepit bingkai logam krom dua belah (depan + belakang) yang disatukan sekrup kecil,
 *    tepi luar bingkai bergerigi halus, sambungan belah di puncak, pelat kecil bertanda pembesaran "10X"
 *  - leher (ferrule) kuningan bertingkat dengan cincin kartel (knurl), sekrup pengunci, dan cincin karet
 *  - gagang bubut berlapis enamel/kayu dicat kuning #FFCF5A dengan cincin alur, lilitan pegangan, paku keling,
 *    pelat nama (merek fiktif "LENTERA"), bekas gores pemakaian, tutup ujung kuningan + tali kulit
 *  - label gantung laboratorium bertali: "SAMPEL B-7  -18°C"
 *
 * Isi lensa: pandangan yang diperbesar, bakteri batang bergaris merah (senada ikon_bakteri) yang MEMBEKU di es:
 *  berselimut embun beku, berjuntai es kecil, bersama rantai kokus, retakan es, gelembung terperangkap, kristal salju.
 *
 * Arah: muka lensa menghadap +Z (kamera); isinya juga terbaca dari belakang. Alas (ujung gagang) y = 0.
 * Gerak (dari props.frame): melayang naik-turun & miring pelan (lebih kuat saat bergerak), kilau menyapu kaca,
 *  kristal berputar, bintik es berkelip, serpih salju turun di dalam lensa, bakteri menggigil sesekali,
 *  label & tali berayun, tetes embun jatuh dari ujung es.
 * Catatan gaya: mesh tembus pandang ditandai userData.tetapMaterial supaya tidak dibuat buram oleh gaya gambar.
 */
export const meta = {
  nama: 'kaca_pembesar',
  jenis: 'properti',
  keterangan: 'kaca pembesar besar ±60 cm bergagang kuning #FFCF5A, lensa memperlihatkan bakteri beku yang diperbesar, bisa melayang dibawa Pijar',
  ukuran: 0.62,
};

/* ================= utilitas deterministik ================= */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const rentang = (n) => Array.from({ length: n }, (_, i) => i);
const TAU = Math.PI * 2;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const nada = (hex, dl, dh = 0) => {
  const c = new THREE.Color(hex);
  const h = {};
  c.getHSL(h);
  c.setHSL((h.h + dh + 1) % 1, h.s, Math.min(1, Math.max(0, h.l + dl)));
  return '#' + c.getHexString();
};

/* ================= ukuran (meter) ================= */
const LY = 0.445;        // pusat lensa
const RR = 0.152;        // jari-jari bingkai (garis tengah torus)
const RT = 0.017;        // tebal bingkai
const KACA_A = 0.14;     // jari-jari kaca
const KACA_S = 0.023;    // kecembungan
const KACA_Z = 0.006;    // tebal tepi (setengah)
const KACA_R = (KACA_A * KACA_A + KACA_S * KACA_S) / (2 * KACA_S);
const KACA_T = Math.asin(KACA_A / KACA_R);
/** tinggi permukaan kaca (z) pada jarak r dari pusat */
const zKaca = (r) => KACA_Z + Math.sqrt(Math.max(0, KACA_R * KACA_R - r * r)) - (KACA_R - KACA_S);
const PUSAT_Y = 0.31;    // poros ayunan saat melayang

/* ================= palet ================= */
const KROM = ['#e6ebf0', '#cfd7df', '#f7f9fb', '#a9b4bf', '#dbe2e8'];
const KUNINGAN = ['#c9953a', '#a87825', '#e2b457', '#8a621f', '#f0cd7a'];
const ES = ['#dff4ff', '#bfe6fa', '#f4fcff', '#9fd3f0', '#cdeeff'];
const LATAR_ES = ['#2f6f9e', '#3f86b4', '#58a0c9', '#7dbcdc', '#a6d6ec'];
const KRIM = ['#fbe9df', '#f2e4ee', '#fff4ec', '#e9dfee'];
const TINTA = '#24305e';

/* ================= material ================= */
const M = ({ c, r = 0.55, m = 0, e, ei = 1, ds, flat }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    side={ds ? THREE.DoubleSide : THREE.FrontSide} flatShading={!!flat} />
);
const Krom = ({ i = 0 }) => <M c={KROM[i % KROM.length]} r={0.24} m={0.45} e="#8d98a4" ei={0.3} />;
const Kuningan = ({ i = 0 }) => <M c={KUNINGAN[i % KUNINGAN.length]} r={0.3} m={0.5} e="#6a4a12" ei={0.35} />;
/** mesh tembus pandang: materialnya dipertahankan oleh gaya gambar */
const Bening = ({ c, op, e, ei = 1, r = 0.1, m = 0, ds, add }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent opacity={op} depthWrite={false} side={ds ? THREE.DoubleSide : THREE.FrontSide}
    blending={add ? THREE.AdditiveBlending : THREE.NormalBlending} />
);
const TETAP = { tetapMaterial: true };

/* ================= bentuk bantu ================= */
/** tabung mengikuti titik-titik */
const Pipa = ({ titik, r, seg = 32, rad = 8, tutup = false, children, ...p }) => {
  const kurva = useMemo(
    () => new THREE.CatmullRomCurve3(titik.map((t) => V(t[0], t[1], t[2] || 0)), tutup),
    [JSON.stringify(titik), tutup],
  );
  return (
    <mesh {...p}>
      <tubeGeometry args={[kurva, seg, r, rad, tutup]} />
      {children}
    </mesh>
  );
};

/** cincin pipih bertepi bevel, menghadap +Z */
const Gelang = ({ luar, dalam, tebal, bv = 0.0012, children, ...p }) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.absarc(0, 0, luar - bv, 0, TAU, false);
    const h = new THREE.Path();
    h.absarc(0, 0, dalam + bv, 0, TAU, true);
    s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, { depth: tebal, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelSegments: 2, curveSegments: 64 });
    g.translate(0, 0, -tebal / 2);
    return g;
  }, [luar, dalam, tebal, bv]);
  return <mesh geometry={geo} {...p}>{children}</mesh>;
};

/** pelat bersudut tumpul bertepi bevel, menghadap +Z */
const Pelat = ({ w, h, d, r = 0.004, bv = 0.001, children, ...p }) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    const a = w / 2 - bv, b = h / 2 - bv, q = Math.min(r, a * 0.95, b * 0.95);
    s.moveTo(-a + q, -b);
    s.lineTo(a - q, -b); s.quadraticCurveTo(a, -b, a, -b + q);
    s.lineTo(a, b - q); s.quadraticCurveTo(a, b, a - q, b);
    s.lineTo(-a + q, b); s.quadraticCurveTo(-a, b, -a, b - q);
    s.lineTo(-a, -b + q); s.quadraticCurveTo(-a, -b, -a + q, -b);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelSegments: 2, curveSegments: 8 });
    g.translate(0, 0, -d / 2);
    return g;
  }, [w, h, d, r, bv]);
  return <mesh geometry={geo} {...p}>{children}</mesh>;
};

/* ---------- huruf goresan (grid 2 x 4) ---------- */
const HURUF = {
  A: [[0, 0, 0, 3], [0, 3, 1, 4], [1, 4, 2, 3], [2, 3, 2, 0], [0, 2, 2, 2]],
  B: [[0, 0, 0, 4], [0, 4, 1.6, 4], [1.6, 4, 1.6, 2], [0, 2, 2, 2], [2, 2, 2, 0], [2, 0, 0, 0]],
  C: [[2, 4, 0, 4], [0, 4, 0, 0], [0, 0, 2, 0]],
  E: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 1.5, 2], [0, 0, 2, 0]],
  L: [[0, 4, 0, 0], [0, 0, 2, 0]],
  M: [[0, 0, 0, 4], [0, 4, 1, 2], [1, 2, 2, 4], [2, 4, 2, 0]],
  N: [[0, 0, 0, 4], [0, 4, 2, 0], [2, 0, 2, 4]],
  P: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 4, 2, 2], [2, 2, 0, 2]],
  R: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 4, 2, 2], [2, 2, 0, 2], [0.6, 2, 2, 0]],
  S: [[2, 4, 0, 4], [0, 4, 0, 2], [0, 2, 2, 2], [2, 2, 2, 0], [2, 0, 0, 0]],
  T: [[0, 4, 2, 4], [1, 4, 1, 0]],
  X: [[0, 0, 2, 3], [0, 3, 2, 0]],
  0: [[0, 1, 0, 3], [0, 3, 0.6, 4], [0.6, 4, 1.4, 4], [1.4, 4, 2, 3], [2, 3, 2, 1], [2, 1, 1.4, 0], [1.4, 0, 0.6, 0], [0.6, 0, 0, 1]],
  1: [[0, 3, 1, 4], [1, 4, 1, 0], [0, 0, 2, 0]],
  7: [[0, 4, 2, 4], [2, 4, 0.5, 0]],
  8: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 4, 2, 0], [2, 0, 0, 0], [0, 2, 2, 2]],
  '-': [[0.2, 2, 1.8, 2]],
  '°': [[0.4, 4, 1.4, 4], [1.4, 4, 1.4, 3], [1.4, 3, 0.4, 3], [0.4, 3, 0.4, 4]],
};
const Tulisan = ({ teks, tinggi = 0.012, warna = TINTA, tebal, ...p }) => {
  const u = tinggi / 4;
  const t = tebal || tinggi * 0.13;
  const jarak = 3 * u;
  const lebar = teks.length * jarak - u;
  return (
    <group {...p}>
      {teks.split('').flatMap((ch, i) => (HURUF[ch] || []).map(([x1, y1, x2, y2], k) => {
        const ax = -lebar / 2 + i * jarak + x1 * u, ay = -tinggi / 2 + y1 * u;
        const bx = -lebar / 2 + i * jarak + x2 * u, by = -tinggi / 2 + y2 * u;
        return (
          <mesh key={`${i}-${k}`} position={[(ax + bx) / 2, (ay + by) / 2, 0]} rotation={[0, 0, Math.atan2(by - ay, bx - ax)]}>
            <boxGeometry args={[Math.hypot(bx - ax, by - ay) + t, t, 0.0012]} />
            <M c={warna} r={0.7} />
          </mesh>
        );
      }))}
    </group>
  );
};

/** kepala sekrup pipih dengan alur, menghadap +Z */
const Sekrup = ({ r = 0.0045, sudut = 0, i = 0, ...p }) => (
  <group {...p}>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[r * 0.86, r, r * 0.6, 20]} />
      <Kuningan i={i} />
    </mesh>
    <mesh position={[0, 0, r * 0.32]} rotation={[0, 0, sudut]}>
      <boxGeometry args={[r * 1.4, r * 0.24, r * 0.12]} />
      <M c="#4a3512" r={0.6} />
    </mesh>
  </group>
);

/* ================= BINGKAI LENSA ================= */
const Bingkai = () => (
  <group position={[0, LY, 0]}>
    {/* badan utama krom */}
    <mesh>
      <torusGeometry args={[RR, RT, 24, 120]} />
      <Krom i={1} />
    </mesh>
    {/* rusuk luar */}
    <mesh>
      <torusGeometry args={[RR + RT * 0.93, 0.0042, 12, 120]} />
      <Krom i={0} />
    </mesh>
    {/* gerigi halus pada tepi luar */}
    {rentang(120).map((i) => {
      const a = (i / 120) * TAU;
      const r = RR + RT + 0.0027;
      return (
        <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r, 0]} rotation={[0, 0, a]}>
          <boxGeometry args={[0.0028, 0.0034, 0.009]} />
          <Krom i={i % 2 ? 3 : 4} />
        </mesh>
      );
    })}
    {[1, -1].map((s) => (
      <group key={s} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
        {/* pelat bezel datar */}
        <Gelang luar={RR + 0.009} dalam={RR - 0.008} tebal={0.003} position={[0, 0, RT - 0.001]}>
          <Krom i={4} />
        </Gelang>
        {/* garis enamel biru tua */}
        <mesh position={[0, 0, RT + 0.0018]}>
          <torusGeometry args={[RR + 0.0005, 0.0017, 8, 120]} />
          <M c={TINTA} r={0.3} m={0.2} />
        </mesh>
        {/* bibir dalam penjepit kaca */}
        <mesh position={[0, 0, 0.012]}>
          <torusGeometry args={[RR - RT + 0.003, 0.0045, 12, 120]} />
          <Krom i={2} />
        </mesh>
        <mesh position={[0, 0, 0.0095]}>
          <torusGeometry args={[RR - RT - 0.0015, 0.0022, 8, 120]} />
          <M c="#2b3138" r={0.85} />
        </mesh>
        {/* sekrup keliling */}
        {rentang(8).map((i) => {
          const a = (i / 8) * TAU + Math.PI / 8;
          return (
            <Sekrup key={i} r={0.0048} i={i} sudut={acak(i + s * 9) * Math.PI}
              position={[Math.cos(a) * (RR + 0.0075), Math.sin(a) * (RR + 0.0075), RT + 0.0015]} />
          );
        })}
        {/* gores & bintik aus pada krom */}
        {rentang(18).map((i) => {
          const a = acak(i * 3 + s * 31) * TAU;
          const r = RR + (acak(i * 5 + 7) - 0.5) * 0.012;
          return (
            <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r, RT + 0.0019]} rotation={[0, 0, a + Math.PI / 2 + (acak(i + 11) - 0.5)]}>
              <boxGeometry args={[0.004 + acak(i + 12) * 0.01, 0.0007, 0.0006]} />
              <M c={i % 3 ? '#79828c' : '#f6f9fb'} r={0.4} m={0.5} />
            </mesh>
          );
        })}
      </group>
    ))}
    {/* sambungan belah di puncak + penjepit */}
    <group position={[0, RR + RT * 0.55, 0]}>
      <mesh>
        <boxGeometry args={[0.0022, RT * 1.35, RT * 1.9]} />
        <M c="#4c555e" r={0.6} m={0.4} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.006, 0.0065, 0]}>
          <boxGeometry args={[0.008, 0.008, 0.026]} />
          <Krom i={2} />
        </mesh>
      ))}
      <mesh position={[0, 0.0065, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0028, 0.0028, 0.026, 14]} />
        <Kuningan i={2} />
      </mesh>
    </group>
    {/* pelat pembesaran 10X (depan & belakang) */}
    {[1, -1].map((s) => (
      <group key={s} position={[0, -RR - 0.001, s * (RT + 0.004)]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
        <Pelat w={0.044} h={0.019} d={0.003} r={0.006}><Kuningan i={4} /></Pelat>
        <Tulisan teks="10X" tinggi={0.0105} position={[0, 0, 0.0031]} tebal={0.0018} />
        {[-1, 1].map((k) => <Sekrup key={k} r={0.0022} position={[k * 0.0175, 0, 0.0028]} sudut={k} />)}
      </group>
    ))}
  </group>
);

/* ================= KACA CEMBUNG + KILAU ================= */
const Kaca = ({ frame }) => {
  // kilau menyapu dari kiri-bawah ke kanan-atas tiap ±3 detik
  const p = ((frame + 20) % 90) / 36;
  const sapu = p < 1 ? Math.sin(p * Math.PI) : 0;
  const gx = -0.075 + Math.min(1, p) * 0.15;
  return (
    <group position={[0, LY, 0]}>
      {[1, -1].map((s) => (
        <group key={s} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
          <mesh position={[0, 0, KACA_Z - (KACA_R - KACA_S)]} rotation={[Math.PI / 2, 0, 0]} userData={TETAP} renderOrder={3}>
            <sphereGeometry args={[KACA_R, 64, 16, 0, TAU, 0, KACA_T]} />
            <Bening c="#d6f1ff" op={0.12} r={0.04} m={0.2} />
          </mesh>
          {/* pantulan melengkung tetap (kiri-atas & kanan-bawah) */}
          {[
            { r: 0.112, a: 1.85, l: 0.95, t: 0.0042, op: 0.55 },
            { r: 0.097, a: 2.05, l: 0.5, t: 0.0022, op: 0.45 },
            { r: 0.115, a: 5.15, l: 0.55, t: 0.0024, op: 0.35 },
          ].map((k, i) => (
            <mesh key={i} position={[0, 0, zKaca(k.r) + 0.0015]} rotation={[0, 0, k.a]} userData={TETAP} renderOrder={4}>
              <torusGeometry args={[k.r, k.t, 8, 40, k.l]} />
              <Bening c="#ffffff" op={k.op} e="#ffffff" ei={0.5} />
            </mesh>
          ))}
          <mesh position={[-0.052, 0.087, zKaca(0.101) + 0.002]} scale={[1.5, 0.85, 0.2]} rotation={[0, 0, 0.55]} userData={TETAP} renderOrder={4}>
            <sphereGeometry args={[0.0075, 20, 14]} />
            <Bening c="#ffffff" op={0.75} e="#ffffff" ei={0.7} />
          </mesh>
          {/* kilau menyapu */}
          {sapu > 0.02 && [0, 1].map((k) => (
            <mesh key={k} position={[gx + k * 0.022, -gx * 0.35 - k * 0.008, 0.0325]} rotation={[0, 0, -0.55]} userData={TETAP} renderOrder={5}>
              <planeGeometry args={[k ? 0.005 : 0.014, k ? 0.11 : 0.15]} />
              <Bening c="#ffffff" op={sapu * (k ? 0.22 : 0.16)} e="#ffffff" ei={1} ds add />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/* ================= BAKTERI BEKU ================= */
const Bakteri = ({ seed, L, R, warna }) => {
  const gelap = nada(warna, -0.17);
  const terang = nada(warna, 0.1);
  const nGaris = Math.max(3, Math.round(L / (R * 0.8)));
  const flagela = useMemo(() => [0, 1].map((k) => rentang(10).map((i) => {
    const t = i / 9;
    return [
      -L / 2 - R * 0.85 - t * R * 1.9,
      (k ? -1 : 1) * R * 0.25 + Math.sin(t * 8 + seed + k * 2) * R * 0.28 * t + (k ? -1 : 1) * t * R * 0.5,
      0,
    ];
  })), [L, R, seed]);
  return (
    <group>
      {/* halo embun beku (tembus) */}
      <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.45]} userData={TETAP} renderOrder={1}>
        <capsuleGeometry args={[R * 1.28, L, 8, 24]} />
        <Bening c="#e8f8ff" op={0.28} e="#9fdcff" ei={0.35} />
      </mesh>
      <group scale={[1, 1, 0.7]}>
        {/* tubuh */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[R, L, 10, 28]} />
          <M c={warna} r={0.45} e={warna} ei={0.18} />
        </mesh>
        {/* pita krem + tepinya */}
        {rentang(nGaris).map((k) => {
          const x = -L / 2 + (L * (k + 0.5)) / nGaris;
          return (
            <group key={k} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <mesh>
                <cylinderGeometry args={[R * 1.025, R * 1.025, R * 0.17, 28, 1, true]} />
                <M c={KRIM[(k + seed) % KRIM.length]} r={0.55} ds />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[0, s * R * 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[R * 1.02, R * 0.028, 6, 28]} />
                  <M c={gelap} r={0.6} />
                </mesh>
              ))}
            </group>
          );
        })}
        {/* sambungan dinding sel di kedua kutub */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * L / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[R * 1.01, R * 0.055, 8, 28]} />
            <M c={gelap} r={0.5} />
          </mesh>
        ))}
      </group>
      {/* bintik porin & isi sel di kedua muka */}
      {[1, -1].flatMap((m) => rentang(7).map((i) => (
        <mesh key={`${m}${i}`} position={[(acak(seed * 7 + i) - 0.5) * L * 1.1, (acak(seed * 3 + i * 5) - 0.6) * R, m * R * 0.66]} scale={[1, 1, 0.5]}>
          <sphereGeometry args={[R * (0.07 + acak(seed + i) * 0.08), 10, 8]} />
          <M c={i % 2 ? terang : gelap} r={0.5} />
        </mesh>
      )))}
      {/* pili pendek kaku membeku */}
      {rentang(18).map((i) => {
        const atas = i % 2 ? 1 : -1;
        const x = -L / 2 + (L * Math.floor(i / 2)) / 8;
        const l = R * (0.22 + acak(seed * 13 + i) * 0.25);
        const miring = (acak(seed * 17 + i) - 0.5) * 0.7;
        return (
          <mesh key={i} position={[x - Math.sin(miring) * l * 0.5 * atas, atas * (R + l * 0.45), 0]} rotation={[0, 0, miring]}>
            <cylinderGeometry args={[R * 0.025, R * 0.04, l, 6]} />
            <M c={terang} r={0.6} />
          </mesh>
        );
      })}
      {/* flagela kaku */}
      {flagela.map((t, k) => (
        <Pipa key={k} titik={t} r={R * 0.065} seg={30} rad={6}><M c={gelap} r={0.5} /></Pipa>
      ))}
      {/* salju/embun di punggung sel */}
      {rentang(16).map((i) => {
        const x = -L / 2 + (L * i) / 15 + (acak(seed + i * 2) - 0.5) * R * 0.3;
        const s = R * (0.14 + acak(seed * 5 + i) * 0.18);
        return (
          <mesh key={i} position={[x, R * 0.9 + Math.sin(i * 1.9 + seed) * R * 0.07, (acak(seed + i * 4) - 0.5) * R * 0.7]} scale={[1.25, 0.65, 1]}>
            <icosahedronGeometry args={[s, 0]} />
            <M c={ES[(i + seed) % 3]} r={0.35} e="#7fc4ee" ei={0.28} flat />
          </mesh>
        );
      })}
      {/* juntai es kecil di bawah sel */}
      {rentang(4).map((i) => {
        const h = R * (0.35 + acak(seed * 9 + i) * 0.55);
        return (
          <mesh key={i} position={[-L * 0.42 + i * L * 0.28 + (acak(seed + i * 8) - 0.5) * R * 0.4, -R * 0.93 - h / 2, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[R * 0.13, h, 8]} />
            <M c={ES[(i + 1) % ES.length]} r={0.15} e="#7fc4ee" ei={0.3} />
          </mesh>
        );
      })}
    </group>
  );
};

/** rantai bakteri bulat (kokus) */
const Kokus = ({ titik, r, warna }) => (
  <group>
    {titik.map(([x, y], i) => (
      <group key={i} position={[x, y, 0]}>
        <mesh scale={[1, 1, 0.72]}>
          <sphereGeometry args={[r * (1 - (i % 3) * 0.07), 24, 18]} />
          <M c={nada(warna, (i % 3) * 0.05 - 0.04)} r={0.4} e={warna} ei={0.2} />
        </mesh>
        {[1, -1].map((m) => (
          <group key={m}>
            <mesh position={[r * 0.12, -r * 0.1, m * r * 0.68]} scale={[1, 1, 0.4]}>
              <sphereGeometry args={[r * 0.36, 14, 10]} />
              <M c={nada(warna, -0.17)} r={0.5} />
            </mesh>
            <mesh position={[-r * 0.35, r * 0.38, m * r * 0.6]} scale={[1.3, 0.8, 0.4]}>
              <sphereGeometry args={[r * 0.18, 12, 8]} />
              <M c="#f4fcff" r={0.2} e="#bfe6fa" ei={0.4} />
            </mesh>
          </group>
        ))}
        <mesh userData={TETAP} renderOrder={1} scale={[1, 1, 0.5]}>
          <sphereGeometry args={[r * 1.3, 20, 14]} />
          <Bening c="#e8f8ff" op={0.22} e="#9fdcff" ei={0.3} />
        </mesh>
      </group>
    ))}
  </group>
);

/** kristal salju enam lengan */
const Kristal = ({ r, ...p }) => (
  <group {...p}>
    {rentang(6).map((i) => (
      <group key={i} rotation={[0, 0, (i / 6) * TAU]}>
        <mesh position={[0, r / 2, 0]}>
          <boxGeometry args={[r * 0.1, r, r * 0.09]} />
          <M c="#f4fcff" r={0.2} e="#bfe8ff" ei={0.6} />
        </mesh>
        {[0.48, 0.74].flatMap((t) => [-1, 1].map((s) => (
          <mesh key={`${t}${s}`} position={[s * r * 0.1, r * (t + 0.09), 0]} rotation={[0, 0, -s * 0.85]}>
            <boxGeometry args={[r * 0.07, r * (0.36 - t * 0.2), r * 0.07]} />
            <M c="#dff4ff" r={0.2} e="#bfe8ff" ei={0.5} />
          </mesh>
        )))}
      </group>
    ))}
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[r * 0.18, r * 0.18, r * 0.14, 6]} />
      <M c="#ffffff" r={0.2} e="#bfe8ff" ei={0.6} />
    </mesh>
  </group>
);

/* ---------- pandangan yang diperbesar di dalam lensa ---------- */
const IsiLensa = ({ frame }) => {
  // menggigil singkat (beku): getar kecil hanya sesekali
  const gigil = (k) => {
    const f = (frame + k * 23) % 64;
    return f < 12 ? Math.sin(f * 2.6) * 0.05 * (1 - f / 12) : 0;
  };
  return (
    <group position={[0, LY, 0]}>
      {/* media es: gradasi lingkaran dari biru dalam (tepi) ke terang (tengah) */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[RR - 0.012, RR - 0.012, 0.0022, 72]} />
        <M c={LATAR_ES[0]} r={0.35} e={LATAR_ES[0]} ei={0.28} />
      </mesh>
      {[0.122, 0.101, 0.076, 0.048].map((r, i) => (
        <mesh key={r} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[r, r, 0.0026 + i * 0.0003, 64]} />
          <M c={LATAR_ES[i + 1]} r={0.35} e={LATAR_ES[i + 1]} ei={0.28} />
        </mesh>
      ))}

      {[1, -1].map((m) => (
        <group key={m} position={[0, 0, m * 0.0027]}>
          {/* retakan es bercabang */}
          {rentang(5).map((k) => {
            const a = k * 1.27 + (m > 0 ? 0.3 : 1.1);
            const t = rentang(5).map((i) => {
              const r = 0.128 - i * 0.019;
              const b = a + (acak(k * 11 + i + m * 3) - 0.5) * 0.28;
              return [Math.cos(b) * r, Math.sin(b) * r, 0];
            });
            const c = t[2];
            return (
              <group key={k}>
                <Pipa titik={t} r={0.00065} seg={20} rad={5}><M c="#e8f8ff" r={0.3} e="#9fd3f0" ei={0.5} /></Pipa>
                <Pipa titik={[c, [c[0] + Math.cos(a + 1.9) * 0.014, c[1] + Math.sin(a + 1.9) * 0.014, 0], [c[0] + Math.cos(a + 1.5) * 0.027, c[1] + Math.sin(a + 1.5) * 0.027, 0]]}
                  r={0.00045} seg={10} rad={5}><M c="#cdeeff" r={0.3} e="#9fd3f0" ei={0.5} /></Pipa>
              </group>
            );
          })}
          {/* gelembung terperangkap */}
          {rentang(16).map((i) => {
            const a = acak(i * 7 + m * 13) * TAU;
            const r = 0.04 + acak(i * 9 + 3) * 0.075;
            const s = 0.0018 + acak(i * 5 + 1) * 0.0032;
            return (
              <group key={i} position={[Math.cos(a) * r, Math.sin(a) * r, 0.001]}>
                <mesh>
                  <torusGeometry args={[s, s * 0.17, 6, 18]} />
                  <M c="#e8f8ff" r={0.15} e="#bfe6fa" ei={0.45} />
                </mesh>
                <mesh position={[-s * 0.35, s * 0.35, 0]}>
                  <sphereGeometry args={[s * 0.22, 8, 6]} />
                  <M c="#ffffff" r={0.1} e="#ffffff" ei={0.6} />
                </mesh>
              </group>
            );
          })}
          {/* bakteri jauh (kecil, pudar) */}
          {[[-0.092, 0.012, 1.2], [0.036, 0.098, -0.25], [0.094, -0.018, 1.0], [-0.012, -0.105, 0.15], [-0.07, -0.075, -0.7]].map(([x, y, rot], i) => (
            <group key={i} position={[x * m, y, 0]} rotation={[0, 0, rot]}>
              <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.3]}>
                <capsuleGeometry args={[0.0062, 0.014, 6, 14]} />
                <M c={i % 2 ? '#8a7fb4' : '#a9789c'} r={0.5} />
              </mesh>
              {[-0.005, 0.004].map((gx) => (
                <mesh key={gx} position={[gx, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.32]}>
                  <cylinderGeometry args={[0.0064, 0.0064, 0.0018, 14, 1, true]} />
                  <M c="#d9d3ea" r={0.6} ds />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}

      {/* tiga bakteri utama membeku */}
      <group position={[-0.008, 0.006, 0]} rotation={[0, 0, 0.42 + gigil(0)]}>
        <Bakteri seed={3} L={0.074} R={0.027} warna="#E5484D" />
      </group>
      <group position={[0.03, -0.065, 0]} rotation={[0, 0, -0.3 + gigil(1)]}>
        <Bakteri seed={7} L={0.036} R={0.0165} warna="#d2527a" />
      </group>
      <group position={[-0.042, 0.075, 0]} rotation={[0, 0, -0.5 + gigil(2)]}>
        <Bakteri seed={12} L={0.032} R={0.0145} warna="#e8665c" />
      </group>
      {/* rantai kokus */}
      <group rotation={[0, 0, gigil(3) * 0.25]}>
        <Kokus r={0.0115} warna="#8e6fc4" titik={[[0.05, 0.056], [0.069, 0.044], [0.079, 0.024], [0.098, 0.021]]} />
        <Kokus r={0.0095} warna="#4fae9c" titik={[[-0.074, -0.03], [-0.061, -0.042], [-0.078, -0.047]]} />
      </group>

      {/* kristal salju berputar pelan, di kedua muka */}
      {[[-0.087, 0.056, 0.019, 1], [0.082, -0.058, 0.022, -1], [0.012, 0.108, 0.011, 1], [-0.038, -0.08, 0.013, -1]].flatMap(([x, y, r, a], i) => [1, -1].map((m) => (
        <Kristal key={`${i}${m}`} r={r} position={[x, y, m * 0.0085]} rotation={[0, 0, a * frame * 0.012 + i]} />
      )))}

      {/* bunga es tumbuh dari tepi lensa */}
      {rentang(54).map((i) => {
        const a = (i / 54) * TAU + (acak(i + 200) - 0.5) * 0.08;
        const bawah = Math.sin(a) < -0.2 ? 1.5 : 1;
        const h = (0.006 + acak(i * 3 + 201) * 0.014) * bawah;
        const r = 0.134 - h / 2;
        return (
          <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r, 0]} rotation={[0, 0, a + Math.PI / 2 + (acak(i + 202) - 0.5) * 0.7]}>
            <coneGeometry args={[0.0028 + acak(i + 203) * 0.002, h, 5]} />
            <M c={ES[i % ES.length]} r={0.2} e="#7fc4ee" ei={0.3} flat />
          </mesh>
        );
      })}

      {/* bintik es berkelip + serpih salju turun */}
      {[1, -1].map((m) => (
        <group key={m}>
          {rentang(12).map((i) => {
            const a = acak(i * 17 + 300 + m) * TAU;
            const r = 0.03 + acak(i * 19 + 301) * 0.082;
            const k = Math.max(0, Math.sin(frame * 0.17 + i * 2.3));
            return (
              <group key={i} position={[Math.cos(a) * r, Math.sin(a) * r, m * 0.0145]} scale={0.25 + k * k * 0.9}>
                {/* bintang kilau: dua oktahedron pipih bersilang */}
                {[[0.2, 1, 0.2], [1, 0.2, 0.2]].map((sk, n) => (
                  <mesh key={n} scale={sk}>
                    <octahedronGeometry args={[0.0052, 0]} />
                    <M c="#ffffff" r={0.1} e="#ffffff" ei={0.85} />
                  </mesh>
                ))}
              </group>
            );
          })}
          {rentang(14).map((i) => {
            const x = (acak(i * 23 + 400 + m) - 0.5) * 0.17;
            const t = (acak(i * 29 + 401) + frame * (0.0035 + acak(i + 402) * 0.003)) % 1;
            const y = 0.09 - t * 0.18;
            return (
              <mesh key={i} position={[x + Math.sin(frame * 0.05 + i) * 0.006, y, m * 0.012]}>
                <icosahedronGeometry args={[0.0012 + acak(i + 403) * 0.0014, 0]} />
                <M c="#ffffff" r={0.3} e="#e8f8ff" ei={0.6} />
              </mesh>
            );
          })}
        </group>
      ))}

      {/* garis skala ukuran seperti pada gambar mikroskop */}
      {[1, -1].map((m) => (
        <group key={m} position={[m * 0.052, -0.098, m * 0.0125]}>
          <mesh>
            <boxGeometry args={[0.038, 0.0022, 0.001]} />
            <M c="#ffffff" r={0.4} e="#ffffff" ei={0.5} />
          </mesh>
          {rentang(5).map((i) => (
            <mesh key={i} position={[-0.019 + i * 0.0095, 0.0025, 0]}>
              <boxGeometry args={[0.0014, i % 4 ? 0.004 : 0.007, 0.001]} />
              <M c="#ffffff" r={0.4} e="#ffffff" ei={0.5} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/* ================= ES MENEMPEL DI BINGKAI ================= */
const EsBingkai = ({ frame }) => {
  const R = RR + RT + 0.002;
  const juntai = [[3.66, 0.026], [3.82, 0.042], [3.97, 0.02], [4.24, 0.03], [5.2, 0.022], [5.45, 0.046], [5.62, 0.028]];
  // tetes embun jatuh dari dua juntai terpanjang
  return (
    <group position={[0, LY, 0]}>
      {juntai.map(([a, h], i) => (
        <group key={i} position={[Math.cos(a) * R, Math.sin(a) * R, 0]}>
          <mesh scale={[1.3, 0.6, 1.2]}>
            <icosahedronGeometry args={[0.0085, 1]} />
            <M c={ES[2]} r={0.25} e="#7fc4ee" ei={0.25} flat />
          </mesh>
          <mesh position={[0, -h / 2, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.0052, h, 10]} />
            <M c={ES[i % 2 ? 1 : 4]} r={0.08} m={0.15} e="#7fc4ee" ei={0.3} />
          </mesh>
        </group>
      ))}
      {[[3.82, 0.042, 0], [5.45, 0.046, 27]].map(([a, h, geser]) => {
        const t = ((frame + geser) % 54) / 54;
        const s = t < 0.55 ? t / 0.55 : 1 - (t - 0.55) / 0.45;
        const jatuh = t < 0.55 ? 0 : (t - 0.55) / 0.45;
        return (
          <mesh key={a} position={[Math.cos(a) * R, Math.sin(a) * R - h - 0.003 - jatuh * jatuh * 0.07, 0]} scale={[s, s * 1.35, s]}>
            <sphereGeometry args={[0.0042, 14, 10]} />
            <M c="#bfe6fa" r={0.05} m={0.2} e="#5fb0e0" ei={0.35} />
          </mesh>
        );
      })}
      {/* serbuk embun beku di sisi atas bingkai */}
      {rentang(70).map((i) => {
        const a = 0.55 + acak(i + 700) * 1.15 + (i % 3 === 0 ? 1.1 : 0);
        const m = i % 2 ? 1 : -1;
        const r = RR + (acak(i * 3 + 701) - 0.3) * 0.022;
        return (
          <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r, m * (RT + 0.0016)]} scale={[1, 1, 0.45]}>
            <icosahedronGeometry args={[0.0014 + acak(i + 702) * 0.0028, 0]} />
            <M c={ES[i % 3]} r={0.4} e="#7fc4ee" ei={0.2} flat />
          </mesh>
        );
      })}
    </group>
  );
};

const GEMUK = 1.24;      // pengali tebal gagang & leher

/* ================= LEHER KUNINGAN ================= */
const Leher = () => (
  <group>
    {/* dudukan pelana yang memeluk bingkai */}
    <group position={[0, LY, 0]}>
      <mesh rotation={[0, 0, -Math.PI / 2 - 0.2]}>
        <torusGeometry args={[RR + RT * 0.72, 0.0095, 14, 36, 0.4]} />
        <Kuningan i={0} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[Math.sin(s * 0.2) * (RR + RT * 0.72), -Math.cos(0.2) * (RR + RT * 0.72), 0]}>
          <sphereGeometry args={[0.0098, 20, 14]} />
          <Kuningan i={2} />
        </mesh>
      ))}
    </group>
    <group scale={[GEMUK, 1, GEMUK]}>
    {/* batang bertingkat (dibubut) */}
    <mesh position={[0, 0.264, 0]}>
      <cylinderGeometry args={[0.0135, 0.019, 0.026, 36]} />
      <Kuningan i={0} />
    </mesh>
    <mesh position={[0, 0.2745, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.0145, 0.0038, 12, 36]} />
      <Kuningan i={2} />
    </mesh>
    <mesh position={[0, 0.249, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.0195, 0.005, 14, 40]} />
      <Kuningan i={4} />
    </mesh>
    {/* cincin kartel */}
    <mesh position={[0, 0.234, 0]}>
      <cylinderGeometry args={[0.0245, 0.0245, 0.024, 40]} />
      <Kuningan i={1} />
    </mesh>
    {rentang(34).map((i) => {
      const a = (i / 34) * TAU;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.0248, 0.234, Math.sin(a) * 0.0248]} rotation={[0, -a, 0]}>
          <boxGeometry args={[0.0022, 0.0205, 0.0022]} />
          <Kuningan i={i % 2 ? 2 : 3} />
        </mesh>
      );
    })}
    {[0.2475, 0.2205].map((y) => (
      <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.0243, 0.0028, 10, 40]} />
        <Kuningan i={4} />
      </mesh>
    ))}
    {/* cincin karet */}
    <mesh position={[0, 0.2165, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.025, 0.0038, 12, 40]} />
      <M c="#2a2523" r={0.9} />
    </mesh>
    {/* selongsong ke gagang */}
    <mesh position={[0, 0.203, 0]}>
      <cylinderGeometry args={[0.026, 0.0235, 0.022, 40]} />
      <Kuningan i={0} />
    </mesh>
    <mesh position={[0, 0.1925, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.0233, 0.0025, 10, 40]} />
      <Kuningan i={2} />
    </mesh>
    {[1, -1].map((s) => (
      <Sekrup key={s} r={0.005} sudut={0.7 * s} position={[0, 0.204, s * 0.0255]} rotation={[0, s > 0 ? 0 : Math.PI, 0]} />
    ))}
    </group>
  </group>
);

/* ================= GAGANG KUNING ================= */
const PROFIL = [
  [0.0195, 0.026], [0.0245, 0.032], [0.027, 0.045], [0.0265, 0.062], [0.0245, 0.085], [0.0232, 0.11],
  [0.0238, 0.132], [0.026, 0.152], [0.0268, 0.168], [0.0252, 0.18], [0.022, 0.194],
];
/** jari-jari gagang pada ketinggian y */
const rGagang = (y) => {
  for (let i = 1; i < PROFIL.length; i++) {
    const [r1, y1] = PROFIL[i];
    if (y <= y1) {
      const [r0, y0] = PROFIL[i - 1];
      return r0 + ((r1 - r0) * Math.max(0, y - y0)) / (y1 - y0);
    }
  }
  return PROFIL[PROFIL.length - 1][0];
};

const Gagang = ({ warna }) => {
  const tua = nada(warna, -0.1, -0.012);
  const gelap = nada(warna, -0.22, -0.02);
  const terang = nada(warna, 0.12, 0.008);
  const titik = useMemo(() => PROFIL.map(([r, y]) => new THREE.Vector2(r, y)), []);
  const lilit = useMemo(() => [1, -1].map((arah) => rentang(120).map((i) => {
    const t = i / 119;
    const y = 0.058 + t * 0.052;
    const a = arah * t * TAU * 3.5 + (arah > 0 ? 0 : Math.PI);
    const r = rGagang(y) + 0.0006;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  })), []);
  const cincin = (y, t, c, i) => (
    <mesh key={`${y}-${i}`} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[rGagang(y), t, 10, 48]} />
      <M c={c} r={0.4} />
    </mesh>
  );
  return (
    <group scale={[GEMUK, 1, GEMUK]}>
      <mesh>
        <latheGeometry args={[titik, 56]} />
        <M c={warna} r={0.4} e={warna} ei={0.06} ds />
      </mesh>
      {/* cincin alur hias */}
      {[0.04, 0.0465, 0.118, 0.1245, 0.178, 0.1845].map((y, i) => cincin(y, 0.0016, i % 2 ? gelap : tua, i))}
      {[0.043, 0.1213, 0.1813].map((y, i) => cincin(y, 0.001, terang, i + 10))}
      {/* pita biru tua */}
      {[0.0535, 0.1135].map((y, i) => cincin(y, 0.0022, TINTA, i + 20))}
      {/* lilitan pegangan menyilang */}
      {lilit.map((t, i) => (
        <Pipa key={i} titik={t} r={0.0017} seg={220} rad={8}><M c={i ? nada(warna, -0.2, -0.025) : nada(warna, -0.3, -0.035)} r={0.8} /></Pipa>
      ))}
      {/* serat/gores aus pada cat */}
      {rentang(46).map((i) => {
        const y = 0.034 + acak(i + 800) * 0.15;
        if (y > 0.055 && y < 0.113) return null;
        const a = acak(i * 3 + 801) * TAU;
        const r = rGagang(y) + 0.00015;
        return (
          <mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]} rotation={[0, -a, (acak(i + 802) - 0.5) * 0.35]}>
            <boxGeometry args={[0.0006, 0.004 + acak(i + 803) * 0.01, 0.0008 + acak(i + 804) * 0.0008]} />
            <M c={[tua, terang, gelap, '#fff0c4'][i % 4]} r={0.6} />
          </mesh>
        );
      })}
      {/* pelat nama depan & belakang */}
      {[1, -1].map((s) => (
        <group key={s} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
          {/* pelat dibenamkan ke badan gagang supaya tepinya menempel pada permukaan lengkung */}
          <group position={[0, 0.151, 0.0248]}>
            <Pelat w={0.031} h={0.018} d={0.006} r={0.005}><M c="#fff4e3" r={0.5} /></Pelat>
            <Tulisan teks="LENTERA" tinggi={0.0058} position={[0, 0.0018, 0.0043]} tebal={0.0008} />
            <mesh position={[0, -0.0048, 0.0042]}>
              <boxGeometry args={[0.022, 0.0012, 0.001]} />
              <M c="#E5484D" r={0.6} />
            </mesh>
            {[-1, 1].map((k) => (
              <mesh key={k} position={[k * 0.013, -0.0048, 0.004]}>
                <sphereGeometry args={[0.0017, 12, 8]} />
                <Kuningan i={1} />
              </mesh>
            ))}
          </group>
        </group>
      ))}
      {/* paku keling samping */}
      {[0.133, 0.165].flatMap((y) => [-1, 1].map((s) => (
        <group key={`${y}${s}`} position={[s * rGagang(y), y, 0]}>
          <mesh>
            <sphereGeometry args={[0.0038, 16, 12]} />
            <Kuningan i={2} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.0042, 0.0009, 8, 20]} />
            <Kuningan i={3} />
          </mesh>
        </group>
      )))}

      {/* tutup ujung kuningan */}
      <mesh position={[0, 0.021, 0]}>
        <cylinderGeometry args={[0.0215, 0.0245, 0.012, 40]} />
        <Kuningan i={0} />
      </mesh>
      <mesh position={[0, 0.0275, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.0212, 0.0027, 10, 40]} />
        <Kuningan i={2} />
      </mesh>
      <mesh position={[0, 0.0145, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.022, 0.0038, 12, 40]} />
        <Kuningan i={4} />
      </mesh>
      <mesh position={[0, 0.0125, 0]} scale={[1, 0.58, 1]}>
        <sphereGeometry args={[0.0215, 36, 24]} />
        <Kuningan i={1} />
      </mesh>
    </group>
  );
};

/* ================= TALI KULIT DI UJUNG GAGANG ================= */
const TaliKulit = ({ ayun }) => (
  <group>
    {/* mata kait */}
    <mesh position={[-0.0315, 0.02, 0]}>
      <torusGeometry args={[0.0062, 0.0018, 10, 24]} />
      <Krom i={0} />
    </mesh>
    <group position={[-0.0355, 0.022, 0]} rotation={[0, 0, ayun * 0.5]}>
      {[0.004, -0.004].map((z, i) => (
        <Pipa key={z} r={0.0024} seg={50} rad={8}
          titik={[[0, 0, 0], [-0.02, 0.003, z], [-0.044, -0.006, z * 1.8], [-0.058, -0.015, z], [-0.064, -0.017, 0]]}>
          <M c={i ? '#7a4a26' : '#8f5a30'} r={0.9} />
        </Pipa>
      ))}
      {/* simpul + manik */}
      <mesh position={[-0.02, 0.003, 0]} rotation={[0, 0, Math.PI / 2 - 0.15]}>
        <cylinderGeometry args={[0.0062, 0.0062, 0.009, 16]} />
        <M c={TINTA} r={0.5} />
      </mesh>
      <mesh position={[-0.064, -0.017, 0]}>
        <sphereGeometry args={[0.0052, 16, 12]} />
        <M c="#6a3f20" r={0.85} />
      </mesh>
    </group>
  </group>
);

/* ================= LABEL SAMPEL BERTALI ================= */
const Label = ({ ayun }) => (
  <group>
    {/* tali melilit leher */}
    {[0.2105, 0.2135].map((y) => (
      <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.0262 * GEMUK, 0.0012, 8, 44]} />
        <M c="#c9b48a" r={0.95} />
      </mesh>
    ))}
    <mesh position={[0.033, 0.212, 0.002]}>
      <sphereGeometry args={[0.0036, 12, 10]} />
      <M c="#b59d70" r={0.95} />
    </mesh>
    <group position={[0.033, 0.212, 0.002]} rotation={[0, 0, ayun]}>
      <Pipa titik={[[0, 0, 0], [0.025, -0.002, 0.012], [0.047, -0.02, 0.012], [0.051, -0.043, 0.008]]} r={0.0009} seg={30} rad={6}>
        <M c="#c9b48a" r={0.95} />
      </Pipa>
      <Pipa titik={[[0, 0, 0], [0.032, -0.01, 0.004], [0.051, -0.043, 0.004]]} r={0.0009} seg={20} rad={6}>
        <M c="#b59d70" r={0.95} />
      </Pipa>
      <group position={[0.053, -0.083, 0.006]} rotation={[0, 0, 0.09]}>
        <Pelat w={0.054} h={0.082} d={0.0022} r={0.008}><M c="#f3e6c4" r={0.92} /></Pelat>
        {[1, -1].map((s) => (
          <group key={s} rotation={[0, s > 0 ? 0 : Math.PI, 0]} position={[0, 0, s * 0.0023]}>
            {/* kepala label merah */}
            <mesh position={[0, 0.019, -0.0003]}>
              <boxGeometry args={[0.048, 0.013, 0.0008]} />
              <M c="#E5484D" r={0.8} />
            </mesh>
            <Tulisan teks="SAMPEL" tinggi={0.0075} warna="#fff4e3" position={[0, 0.019, 0.0006]} tebal={0.001} />
            <Tulisan teks="B-7" tinggi={0.01} position={[0, 0.004, 0]} tebal={0.0013} />
            <Tulisan teks="-18°C" tinggi={0.0095} warna="#1f5fa8" position={[0, -0.012, 0]} tebal={0.0012} />
            {/* garis kode batang */}
            {rentang(17).map((i) => (
              <mesh key={i} position={[-0.019 + i * 0.0024, -0.029, 0]}>
                <boxGeometry args={[0.0006 + acak(i + 900) * 0.001, 0.009, 0.0007]} />
                <M c="#2b2b2b" r={0.8} />
              </mesh>
            ))}
          </group>
        ))}
        {/* mata ayam */}
        <mesh position={[-0.002, 0.033, 0]}>
          <torusGeometry args={[0.0042, 0.0016, 10, 22]} />
          <Kuningan i={2} />
        </mesh>
      </group>
    </group>
  </group>
);

/* ================= UAP DINGIN & KERLIP DI SEKITAR ================= */
const UapDingin = ({ frame }) => (
  <group position={[0, LY, 0]}>
    {rentang(14).map((i) => {
      const t = (acak(i + 950) + frame * 0.009) % 1;
      const sisi = i % 2 ? 1 : -1;
      const x = sisi * (0.07 + acak(i * 3 + 951) * 0.1) + Math.sin(frame * 0.045 + i) * 0.008;
      const y = -0.09 - t * 0.085;
      const s = 0.006 + t * 0.014;
      return (
        <mesh key={i} position={[x, y, (acak(i + 952) - 0.5) * 0.05]} scale={[s * 1.4, s * 0.7, s]} userData={TETAP} renderOrder={6}>
          <sphereGeometry args={[1, 14, 10]} />
          <Bening c="#e8f8ff" op={Math.sin(t * Math.PI) * 0.09} e="#bfe6fa" ei={0.4} />
        </mesh>
      );
    })}
  </group>
);

/* ================= KOMPONEN UTAMA ================= */
export default function KacaPembesar(props) {
  const frame = props.frame || 0;
  const fps = props.fps || 30;
  const t = frame / fps;
  const gerak = !!props.bergerak;
  const warna = props.warna && /^#/.test(props.warna) ? props.warna : '#FFCF5A';
  const akar = useRef();

  // melayang: ujung gagang tidak pernah turun di bawah y = 0
  const angkat = (gerak ? 0.045 : 0.012) * (0.5 - 0.5 * Math.cos(t * 2.4)) + (gerak ? 0.01 : 0);
  const miring = gerak ? -0.1 + Math.sin(t * 2.4 + 0.8) * 0.07 : Math.sin(t * 1.5) * 0.012;
  const ayun = Math.sin(t * 3.1) * (gerak ? 0.2 : 0.06);

  // garis tepi gaya kartun/komik dibuat tipis karena detailnya mungil
  useLayoutEffect(() => {
    if (akar.current) akar.current.traverse((o) => { if (o.isMesh && o.userData.garisTipis == null) o.userData.garisTipis = 0.12; });
  });

  return (
    <group ref={akar}>
      <group position={[0, PUSAT_Y + angkat, 0]} rotation={[0, 0, miring]}>
        <group position={[0, -PUSAT_Y, 0]}>
          {/* 1. lensa: isi diperbesar + kaca */}
          <IsiLensa frame={frame} />
          <Kaca frame={frame} />
          {/* 2. bingkai & es */}
          <Bingkai />
          <EsBingkai frame={frame} />
          {/* 3. leher, gagang, pelengkap */}
          <Leher />
          <Gagang warna={warna} />
          <TaliKulit ayun={ayun} />
          <Label ayun={ayun} />
          {/* 4. uap dingin */}
          <UapDingin frame={frame} />
          {props.malam ? <pointLight position={[0, LY, 0.09]} color="#8fd0ff" intensity={0.12} distance={0.9} /> : null}
        </group>
      </group>
    </group>
  );
}
