import React from 'react';
import * as THREE from 'three';

/*
 * Ikon proporsi: deretan 10 siluet orang (±20 cm) yang melayang sejajar di atas rel display.
 *
 * Acuan benda nyata: papan infografis "isotype" / pictogram akrilik edge-lit yang dipakai di pameran & museum
 * (mis. display statistik "7 dari 10 orang"):
 *  - tiap orang = pelat akrilik tebal ±1,5 cm berbentuk pictogram (pria bercelana / wanita berok), tepi dibevel,
 *    lis krom tipis di keliling muka depan & belakang, matriks LED titik di dada, modul driver kecil di punggung
 *  - kepala bola akrilik terpisah dengan cincin krom & kerah leher
 *  - tiap figur melayang di atas "puck" pemancar (cincin LED + lensa) yang terpasang di rel aluminium
 *  - rel profil aluminium berbevel: kanal indikator 10 segmen di muka, sambungan pelat + paku keling, tutup ujung,
 *    stiker garis bahaya, tombol kontrol, strip LED di bawah, 3 pod pengambang (hover) bercahaya
 *  - penanda ambang 60% (garis putus-putus + label "60%") & layar penghitung tujuh-segmen yang menampilkan persentase
 *
 * Sistem koordinat: dibangun dengan deretan sepanjang X & muka ke +Z, lalu seluruh grup diputar +90° sehingga
 * muka menghadap +X (aturan properti). Pakai hadap:'depan' agar deretan terbaca kiri→kanan menghadap kamera.
 * Gerak: figur menyala satu per satu (amber #FFB547) sampai 7 dari 10 (70%), sisanya krem redup; tiap figur melompat
 * kecil & berkilat saat menyala, semua mengambang naik-turun, halo & percikan di atas figur menyala, angka di layar
 * menghitung naik, segmen rel ikut terisi, pod hover berdenyut.
 */
export const meta = {
  nama: 'ikon_orang',
  jenis: 'properti',
  keterangan: 'deretan 10 pictogram orang akrilik ±20 cm melayang di atas rel display; menyala amber #FFB547 satu per satu sampai 7/10 (70%), sisanya krem redup, ada penanda 60% & layar persen',
  ukuran: 1.6,
};

/* ---------- utilitas ---------- */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const halus = (p) => { const t = klem(p); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), klem(t)).getHexString();

/* ---------- warna ---------- */
const AMBER = ['#FFB547', '#FFBD58', '#F7AA3C', '#FFB94F', '#FAB044'];
const KREM = ['#E9DFC9', '#E3D7BD', '#EFE6D3', '#DCCFB3', '#E6DBC3'];
const GRAFIT = ['#3a3d42', '#33363b', '#44474d', '#2c2e32', '#4a4c50'];
const ALU = ['#b9bcc0', '#a8abb0', '#c6c8cb', '#9da0a5', '#b0b3b7'];
const KROM = ['#dcdcdc', '#c4c4c4', '#ececec', '#b4b4b4'];
const GELAP = '#191b1f';
const SEG_MATI = '#2c2a27';

/* ---------- material ---------- */
const M = ({ c, r = 0.5, m = 0, e, ei = 1, op, ds }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} depthWrite={op == null} side={ds ? THREE.DoubleSide : THREE.FrontSide} />
);

/* ---------- tata letak (meter) ---------- */
const N = 10;
const TARGET = 7;                  // 7 dari 10 = 70% (> 60%)
const JARAK = 0.13;
const X0 = -0.66;
const XI = (i) => X0 + i * JARAK;
const Y_REL = 0.05;                // pusat rel
const H_REL = 0.04;
const D_REL = 0.07;
const L_REL = 1.5;
const Y_PUCK = Y_REL + H_REL / 2 + 0.003;  // atas rel
const Y_KAKI = 0.108;              // dasar figur (melayang di atas puck)
const X_AMBANG = (XI(5) + XI(6)) / 2;
const X_LAYAR = 0.69;

/* ---------- siluet pictogram (separuh kanan, dicerminkan) ---------- */
const buatSiluet = (kanan) => {
  const s = new THREE.Shape();
  s.moveTo(kanan[0].p[0], kanan[0].p[1]);
  for (let k = 1; k < kanan.length; k++) {
    const e = kanan[k];
    if (e.q) s.quadraticCurveTo(e.q[0], e.q[1], e.p[0], e.p[1]); else s.lineTo(e.p[0], e.p[1]);
  }
  for (let k = kanan.length - 1; k >= 1; k--) {
    const e = kanan[k];
    const pv = kanan[k - 1].p;
    if (e.q) s.quadraticCurveTo(-e.q[0], e.q[1], -pv[0], pv[1]); else s.lineTo(-pv[0], pv[1]);
  }
  return s;
};

const BAHU = [
  { q: [0.045, 0.158], p: [0.024, 0.158] },
  { p: [0.009, 0.158] },
  { q: [0.005, 0.158], p: [0, 0.16] },
];

const S_PRIA = buatSiluet([
  { p: [0, 0.072] },
  { q: [0.004, 0.072], p: [0.004, 0.066] },
  { p: [0.004, 0.006] },
  { q: [0.004, 0], p: [0.009, 0] },
  { p: [0.019, 0] },
  { q: [0.025, 0], p: [0.025, 0.007] },
  { p: [0.025, 0.128] },
  { q: [0.028, 0.134], p: [0.031, 0.128] },
  { p: [0.031, 0.084] },
  { q: [0.031, 0.077], p: [0.038, 0.077] },
  { q: [0.045, 0.077], p: [0.045, 0.084] },
  { p: [0.045, 0.138] },
  ...BAHU,
]);

const S_WANITA = buatSiluet([
  { p: [0, 0.06] },
  { p: [0.004, 0.06] },
  { p: [0.004, 0.005] },
  { q: [0.004, 0], p: [0.009, 0] },
  { p: [0.011, 0] },
  { q: [0.015, 0], p: [0.015, 0.005] },
  { p: [0.015, 0.06] },
  { p: [0.031, 0.06] },
  { q: [0.035, 0.06], p: [0.033, 0.065] },
  { p: [0.022, 0.116] },
  { q: [0.021, 0.12], p: [0.023, 0.124] },
  { p: [0.024, 0.128] },
  { q: [0.0275, 0.134], p: [0.031, 0.128] },
  { p: [0.031, 0.098] },
  { q: [0.031, 0.091], p: [0.038, 0.091] },
  { q: [0.045, 0.091], p: [0.045, 0.098] },
  { p: [0.045, 0.138] },
  ...BAHU,
]);

const D_AKR = 0.01;
const BT_AKR = 0.0025;
const FZ = D_AKR / 2 + BT_AKR;  // muka depan figur
const OPS_AKR = { depth: D_AKR, bevelEnabled: true, bevelThickness: BT_AKR, bevelSize: 0.0012, bevelSegments: 3, curveSegments: 14 };

const kurvaTepi = (bentuk) => new THREE.CatmullRomCurve3(
  bentuk.getSpacedPoints(220).slice(0, -1).map((p) => new THREE.Vector3(p.x, p.y, 0)), true, 'centripetal');
const TRIM_PRIA = kurvaTepi(S_PRIA);
const TRIM_WANITA = kurvaTepi(S_WANITA);

/* pola pria/wanita deterministik (5:5 tapi tidak berselang-seling teratur) */
const TIPE = [0, 1, 0, 0, 1, 1, 0, 1, 0, 1];

/* ---------- penampang rel ---------- */
const bulatPersegi = (w, h, r) => {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
};
const S_REL = bulatPersegi(D_REL, H_REL, 0.008);
const OPS_REL = { depth: L_REL, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 3, curveSegments: 8 };
const S_LAYAR = bulatPersegi(0.17, 0.12, 0.014);
const OPS_LAYAR = { depth: 0.024, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 3, curveSegments: 10 };
const S_LABEL = bulatPersegi(0.07, 0.034, 0.006);
const OPS_LABEL = { depth: 0.006, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 2, curveSegments: 8 };

/* ---------- tujuh segmen ---------- */
const DIG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
const posSeg = (s, w, h) => ({
  a: [0, h / 2, 'h'], b: [w / 2, h / 4, 'v'], c: [w / 2, -h / 4, 'v'], d: [0, -h / 2, 'h'],
  e: [-w / 2, -h / 4, 'v'], f: [-w / 2, h / 4, 'v'], g: [0, 0, 'h'],
}[s]);

const Digit = ({ d, w, h, t, on, ei = 1.4 }) => (
  <group>
    {'abcdefg'.split('').map((s) => {
      const [x, y, o] = posSeg(s, w, h);
      const nyala = d != null && DIG[d].includes(s);
      return (
        <mesh key={s} position={[x, y, 0]}>
          <boxGeometry args={o === 'h' ? [w * 0.74, t, t * 0.45] : [t, h * 0.4, t * 0.45]} />
          <M c={nyala ? on : SEG_MATI} e={nyala ? on : null} ei={ei} r={0.4} />
        </mesh>
      );
    })}
  </group>
);

const Persen = ({ s, on, ei = 1.4 }) => (
  <group scale={s}>
    <mesh position={[-0.35, 0.3, 0]}><torusGeometry args={[0.15, 0.06, 8, 20]} /><M c={on} e={on} ei={ei} /></mesh>
    <mesh position={[0.35, -0.3, 0]}><torusGeometry args={[0.15, 0.06, 8, 20]} /><M c={on} e={on} ei={ei} /></mesh>
    <mesh rotation={[0, 0, -0.75]}><boxGeometry args={[0.1, 1.15, 0.05]} /><M c={on} e={on} ei={ei} /></mesh>
  </group>
);

/* ---------- puck pemancar di rel ---------- */
const Puck = ({ i, L, nyala, malam }) => {
  const led = mix('#cbbf9f', nyala, L);
  return (
    <group position={[0, Y_PUCK, 0]}>
      {/* rumah puck */}
      <mesh position={[0, 0.005, 0]}>
        <cylinderGeometry args={[0.032, 0.035, 0.01, 40]} />
        <M c={GRAFIT[i % 5]} r={0.45} m={0.3} />
      </mesh>
      {/* bibir atas aluminium */}
      <mesh position={[0, 0.0105, 0]}>
        <cylinderGeometry args={[0.031, 0.032, 0.0015, 40]} />
        <M c={ALU[i % 5]} r={0.3} m={0.5} />
      </mesh>
      {/* cincin LED */}
      <mesh position={[0, 0.0115, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.025, 0.0022, 8, 40]} />
        <M c={led} e={led} ei={(0.15 + L * 1.4) * (malam ? 1.3 : 1)} r={0.3} />
      </mesh>
      {/* lensa pemancar */}
      <mesh position={[0, 0.012, 0]}>
        <cylinderGeometry args={[0.014, 0.015, 0.0025, 32]} />
        <M c={mix('#20242a', nyala, L * 0.5)} e={nyala} ei={L * 0.8} r={0.12} m={0.2} />
      </mesh>
      {/* sekrup */}
      {[0.6, 2.2, 3.8, 5.4].map((a, k) => (
        <mesh key={k} position={[Math.cos(a) * 0.019, 0.0115, Math.sin(a) * 0.019]}>
          <cylinderGeometry args={[0.0018, 0.0018, 0.0012, 10]} />
          <M c={KROM[k % 4]} r={0.3} m={0.6} />
        </mesh>
      ))}
      {/* kaki karet ke rel */}
      <mesh position={[0, -0.0015, 0]}>
        <cylinderGeometry args={[0.026, 0.026, 0.003, 32]} />
        <M c="#151515" r={0.9} />
      </mesh>
    </group>
  );
};

/* ---------- satu figur orang ---------- */
const Orang = ({ i, L, flash, hop, frame, malam, nyala }) => {
  const wanita = TIPE[i] === 1;
  const shp = wanita ? S_WANITA : S_PRIA;
  const trim = wanita ? TRIM_WANITA : TRIM_PRIA;
  const skala = 0.96 + acak(i + 5) * 0.07;
  const krem = KREM[i % KREM.length];
  const amb = nyala || AMBER[i % AMBER.length];
  const badan = mix(krem, amb, L);
  const emis = mix('#3d3322', mix(amb, '#E07F12', 0.45), L);
  const kuat = (0.12 + 0.62 * L + flash * 1.1) * (malam ? 1.35 : 1);
  const bob = 0.005 * Math.sin(frame / 14 + i * 0.9);
  const yKaki = Y_KAKI + bob + hop;
  const goyang = 0.035 * Math.sin(frame / 22 + i * 1.7) * (0.4 + 0.6 * L);
  const kepalaY = 0.16 + 0.0045 + 0.0185;
  const tinggiSorot = yKaki - (Y_PUCK + 0.013);
  const dotY = [0.098, 0.113, 0.128, 0.143];
  const dotX = [-0.013, 0, 0.013];
  return (
    <group position={[XI(i), 0, 0]}>
      <Puck i={i} L={L} nyala={amb} malam={malam} />

      {/* sorot cahaya dari puck ke kaki */}
      <mesh position={[0, Y_PUCK + 0.013 + tinggiSorot / 2, 0]}>
        <cylinderGeometry args={[0.04, 0.022, Math.max(0.002, tinggiSorot), 32, 1, true]} />
        <M c={mix('#efe6d3', amb, L)} e={mix('#efe6d3', amb, L)} ei={0.6 + L} op={0.06 + 0.2 * L + flash * 0.2} ds />
      </mesh>

      <group position={[0, yKaki, 0]} rotation={[0, goyang, goyang * 0.25]} scale={skala}>
        {/* badan akrilik pictogram */}
        <mesh position={[0, 0, -D_AKR / 2]}>
          <extrudeGeometry args={[shp, OPS_AKR]} />
          <M c={badan} e={emis} ei={kuat} r={0.28} />
        </mesh>
        {/* lis krom keliling muka depan & belakang */}
        <mesh position={[0, 0, FZ]}>
          <tubeGeometry args={[trim, 220, 0.0011, 6, true]} />
          <M c={KROM[i % 4]} r={0.25} m={0.55} />
        </mesh>
        <mesh position={[0, 0, -FZ]}>
          <tubeGeometry args={[trim, 220, 0.0011, 6, true]} />
          <M c={KROM[(i + 1) % 4]} r={0.25} m={0.55} />
        </mesh>

        {/* matriks LED titik di dada (gelombang kejar saat menyala) */}
        {dotY.map((y, r) => dotX.map((x, c) => {
          const k = r * 3 + c;
          const gel = 0.5 + 0.5 * Math.sin(frame / 4 - r * 0.9 + c * 0.4 + i);
          const cDot = mix('#d4c7aa', '#FFE3AE', L);
          return (
            <group key={`d${k}`}>
              {[1, -1].map((sz) => (
                <mesh key={sz} position={[x, y, sz * (FZ - 0.0008)]}>
                  <sphereGeometry args={[0.0026, 12, 8]} />
                  <M c={cDot} e={cDot} ei={0.05 + L * (0.9 + gel * 0.9)} r={0.3} />
                </mesh>
              ))}
            </group>
          );
        }))}
        {/* lekuk ukiran garis pinggang/sabuk */}
        <mesh position={[0, wanita ? 0.118 : 0.086, FZ - 0.0003]}>
          <boxGeometry args={[wanita ? 0.04 : 0.046, 0.0016, 0.0008]} />
          <M c={mix('#bfb193', '#C9852A', L)} r={0.5} />
        </mesh>

        {/* modul baterai/driver kecil di punggung pinggul */}
        <group position={[0, 0.083, -FZ - 0.0022]}>
          <mesh>
            <boxGeometry args={[0.03, 0.013, 0.0045]} />
            <M c={['#8d8a84', '#97948d', '#85827c'][i % 3]} r={0.55} m={0.15} />
          </mesh>
          {[-1, 1].map((sx) => (
            <mesh key={`s${sx}`} position={[sx * 0.012, 0, -0.0024]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.0014, 0.0014, 0.001, 10]} />
              <M c={KROM[(i + sx + 4) % 4]} r={0.3} m={0.5} />
            </mesh>
          ))}
          {[-0.0025, 0.0025].map((y, k) => (
            <mesh key={`v${k}`} position={[-0.002, y, -0.0024]}>
              <boxGeometry args={[0.014, 0.0011, 0.0006]} />
              <M c="#3a3a3a" r={0.8} />
            </mesh>
          ))}
          <mesh position={[0.0075, 0, -0.0025]}>
            <sphereGeometry args={[0.0012, 10, 8]} />
            <M c={L > 0.5 ? '#9dff8a' : '#5a5048'} e={L > 0.5 ? '#7dff6a' : null} ei={1.2} />
          </mesh>
        </group>

        {/* kerah leher */}
        <mesh position={[0, 0.1625, 0]}>
          <cylinderGeometry args={[0.0058, 0.0066, 0.0055, 20]} />
          <M c={KROM[(i + 2) % 4]} r={0.3} m={0.5} />
        </mesh>
        {/* kepala bola akrilik */}
        <mesh position={[0, kepalaY, 0]}>
          <sphereGeometry args={[0.0185, 32, 24]} />
          <M c={badan} e={emis} ei={kuat} r={0.25} />
        </mesh>
        {/* cincin krom kepala */}
        <mesh position={[0, kepalaY, 0]}>
          <torusGeometry args={[0.0186, 0.0011, 8, 48]} />
          <M c={KROM[(i + 3) % 4]} r={0.25} m={0.55} />
        </mesh>
        {/* titik pantul kilap di kepala */}
        <mesh position={[-0.006, kepalaY + 0.008, 0.015]}>
          <sphereGeometry args={[0.0028, 10, 8]} />
          <M c="#ffffff" e="#ffffff" ei={0.3 + L * 0.5} op={0.55} />
        </mesh>

        {/* halo di atas kepala yang menyala */}
        {L > 0.02 ? (
          <mesh position={[0, kepalaY + 0.034 + 0.003 * Math.sin(frame / 6 + i), 0]} rotation={[Math.PI / 2, 0, frame / 20]}>
            <torusGeometry args={[0.016 + flash * 0.01, 0.0017, 8, 36]} />
            <M c={amb} e={amb} ei={1.4 + flash} op={klem(L * 0.85)} />
          </mesh>
        ) : null}
      </group>

      {/* percikan naik di atas figur menyala */}
      {L > 0.3 ? [0, 1, 2].map((k) => {
        const f = ((frame * 0.022 + acak(i * 7 + k)) % 1);
        return (
          <mesh key={`p${k}`} position={[(acak(i * 13 + k) - 0.5) * 0.07, yKaki + 0.2 + f * 0.09, (acak(i * 3 + k) - 0.5) * 0.03]}>
            <sphereGeometry args={[0.0028 * (1 - f * 0.5), 10, 8]} />
            <M c="#FFE0A0" e={amb} ei={1.8} op={klem((1 - f) * L)} />
          </mesh>
        );
      }) : null}
    </group>
  );
};

/* ---------- rel aluminium ---------- */
const Rel = ({ Ls, nyala, frame, malam, progres }) => {
  const xKiri = -L_REL / 2;
  const zMuka = D_REL / 2 + 0.003;
  const goresan = Array.from({ length: 12 }, (_, k) => ({
    x: xKiri + 0.05 + acak(k + 31) * (L_REL - 0.1),
    y: Y_REL + (acak(k + 57) - 0.5) * 0.028,
    w: 0.015 + acak(k + 83) * 0.04,
    r: (acak(k + 11) - 0.5) * 0.5,
  }));
  return (
    <group>
      {/* badan profil */}
      <group position={[xKiri, Y_REL, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <extrudeGeometry args={[S_REL, OPS_REL]} />
          <M c={ALU[0]} r={0.35} m={0.2} />
        </mesh>
      </group>
      {/* alur memanjang (khas profil aluminium) di muka atas & bawah serta belakang */}
      {[0.014, -0.014].map((dy, k) => (
        <group key={`al${k}`}>
          <mesh position={[0, Y_REL + dy, zMuka + 0.0002]}>
            <boxGeometry args={[L_REL, 0.0022, 0.001]} />
            <M c={ALU[3]} r={0.5} m={0.4} />
          </mesh>
          <mesh position={[0, Y_REL + dy * 0.6, -zMuka - 0.0002]}>
            <boxGeometry args={[L_REL, 0.003, 0.001]} />
            <M c="#80848a" r={0.6} m={0.3} />
          </mesh>
        </group>
      ))}
      {/* strip atas berwarna sedikit beda (tutup) */}
      <mesh position={[0, Y_REL + H_REL / 2 + 0.0035, 0]}>
        <boxGeometry args={[L_REL, 0.0012, D_REL * 0.72]} />
        <M c={ALU[2]} r={0.3} m={0.5} />
      </mesh>

      {/* kanal indikator di muka */}
      <mesh position={[(XI(0) + XI(9)) / 2, Y_REL, zMuka + 0.001]}>
        <boxGeometry args={[XI(9) - XI(0) + 0.13, 0.016, 0.003]} />
        <M c={GELAP} r={0.35} m={0.2} />
      </mesh>
      {Ls.map((L, i) => {
        const c = mix('#4b463c', nyala || AMBER[i % 5], L);
        return (
          <group key={`sg${i}`}>
            <mesh position={[XI(i), Y_REL, zMuka + 0.0028]}>
              <boxGeometry args={[0.112, 0.009, 0.0016]} />
              <M c={c} e={c} ei={L * (1.2 + (malam ? 0.4 : 0))} r={0.3} />
            </mesh>
            {/* tanda tik di tepi atas muka */}
            <mesh position={[XI(i), Y_REL + 0.0145, zMuka + 0.0006]}>
              <boxGeometry args={[0.0018, 0.006, 0.001]} />
              <M c="#5a5d62" r={0.5} />
            </mesh>
            {/* titik nomor (1-10) di bawah segmen: jumlah titik kecil = digit satuan sederhana */}
            <mesh position={[XI(i), Y_REL - 0.0135, zMuka + 0.0005]}>
              <boxGeometry args={[0.02, 0.0035, 0.001]} />
              <M c={i < 6 ? '#8d9096' : '#6f7277'} r={0.6} />
            </mesh>
          </group>
        );
      })}
      {/* penanda ambang 60% di kanal */}
      <mesh position={[X_AMBANG, Y_REL, zMuka + 0.003]}>
        <boxGeometry args={[0.004, 0.026, 0.003]} />
        <M c="#f4f1ea" e="#f4f1ea" ei={0.4} r={0.4} />
      </mesh>
      <mesh position={[X_AMBANG, Y_REL + 0.017, zMuka + 0.003]} rotation={[0, 0, Math.PI]}>
        <coneGeometry args={[0.005, 0.008, 3]} />
        <M c="#f4f1ea" e="#f4f1ea" ei={0.4} />
      </mesh>

      {/* sambungan profil + pelat sambung & paku keling */}
      {[-0.335, 0.315].map((x, k) => (
        <group key={`sb${k}`}>
          <mesh position={[x, Y_REL, 0]}>
            <boxGeometry args={[0.0018, H_REL + 0.007, D_REL + 0.007]} />
            <M c="#5b5f65" r={0.7} />
          </mesh>
          <mesh position={[x, Y_REL, -zMuka - 0.0015]}>
            <boxGeometry args={[0.06, 0.03, 0.003]} />
            <M c={ALU[(k + 1) % 5]} r={0.45} m={0.45} />
          </mesh>
          {[-1, 1].map((sx) => [-1, 1].map((sy) => (
            <mesh key={`r${sx}${sy}`} position={[x + sx * 0.022, Y_REL + sy * 0.009, -zMuka - 0.0035]} rotation={[Math.PI / 2, 0, 0]}>
              <sphereGeometry args={[0.0022, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <M c={KROM[(sx + sy + 4) % 4]} r={0.35} m={0.55} />
            </mesh>
          )))}
        </group>
      ))}

      {/* goresan & aus */}
      {goresan.map((g, k) => (
        <mesh key={`g${k}`} position={[g.x, g.y, k % 2 ? zMuka + 0.0003 : -zMuka - 0.0003]} rotation={[0, 0, g.r]}>
          <boxGeometry args={[g.w, 0.0006, 0.0005]} />
          <M c={k % 3 ? '#dfe1e3' : '#8e9196'} r={0.6} m={0.3} />
        </mesh>
      ))}

      {/* tutup ujung */}
      {[-1, 1].map((s) => (
        <group key={`tu${s}`} position={[s * (L_REL / 2 + 0.012), Y_REL, 0]}>
          <mesh>
            <boxGeometry args={[0.016, H_REL + 0.012, D_REL + 0.012]} />
            <M c={GRAFIT[s > 0 ? 0 : 3]} r={0.55} m={0.25} />
          </mesh>
          <mesh position={[s * 0.0085, 0, 0]}>
            <boxGeometry args={[0.002, H_REL, D_REL]} />
            <M c={GRAFIT[4]} r={0.5} m={0.3} />
          </mesh>
          {[-1, 1].map((sz) => (
            <mesh key={sz} position={[s * 0.0098, 0, sz * 0.024]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.0028, 0.0028, 0.0015, 12]} />
              <M c={KROM[sz > 0 ? 0 : 2]} r={0.3} m={0.6} />
            </mesh>
          ))}
          {/* stiker garis bahaya di muka tutup */}
          <group position={[0, 0, (D_REL + 0.012) / 2 + 0.0006]}>
            <mesh>
              <boxGeometry args={[0.013, 0.034, 0.0008]} />
              <M c="#F2C230" r={0.6} />
            </mesh>
            {[-0.011, 0, 0.011].map((y, k) => (
              <mesh key={k} position={[0, y, 0.0005]} rotation={[0, 0, 0.7]}>
                <boxGeometry args={[0.0035, 0.012, 0.0006]} />
                <M c="#1b1b1b" r={0.7} />
              </mesh>
            ))}
          </group>
        </group>
      ))}

      {/* panel tombol di ujung kanan muka rel */}
      <group position={[X_LAYAR, Y_REL, zMuka + 0.001]}>
        <mesh>
          <boxGeometry args={[0.13, 0.026, 0.002]} />
          <M c={GRAFIT[1]} r={0.5} m={0.2} />
        </mesh>
        {[['#e8e2d4', -0.04], ['#FFB547', -0.015], ['#d9534f', 0.01]].map(([c, x], k) => (
          <group key={k} position={[x, 0, 0.002]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.0062, 0.0062, 0.0025, 20]} />
              <M c={KROM[1]} r={0.3} m={0.5} />
            </mesh>
            <mesh position={[0, 0, 0.0015]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.0046, 0.0048, 0.0025, 20]} />
              <M c={c} e={k === 1 ? c : null} ei={0.4 + 0.3 * Math.sin(frame / 5)} r={0.35} />
            </mesh>
          </group>
        ))}
        {/* sakelar tuas */}
        <mesh position={[0.038, 0, 0.002]}>
          <boxGeometry args={[0.012, 0.016, 0.002]} />
          <M c="#202226" r={0.5} />
        </mesh>
        <mesh position={[0.038, 0.003, 0.006]} rotation={[-0.5, 0, 0]}>
          <cylinderGeometry args={[0.0014, 0.0014, 0.011, 10]} />
          <M c={KROM[0]} r={0.25} m={0.6} />
        </mesh>
        {/* LED daya berkedip */}
        <mesh position={[0.054, 0.007, 0.0015]}>
          <sphereGeometry args={[0.0018, 10, 8]} />
          <M c="#9dff8a" e="#7dff6a" ei={Math.sin(frame / 3) > 0 ? 1.4 : 0.2} />
        </mesh>
      </group>

      {/* strip LED di bawah rel (terang sesuai progres) */}
      <mesh position={[0, Y_REL - H_REL / 2 - 0.0035, 0]}>
        <boxGeometry args={[L_REL - 0.04, 0.0015, 0.012]} />
        <M c={mix('#e9dfc9', nyala || AMBER[0], progres)} e={mix('#e9dfc9', nyala || AMBER[0], progres)} ei={0.3 + progres * 1.2} />
      </mesh>

      {/* pod pengambang (hover) */}
      {[-0.55, 0, 0.55].map((x, k) => {
        const denyut = 0.5 + 0.5 * Math.sin(frame / 7 + k * 2.1);
        return (
          <group key={`pod${k}`} position={[x, Y_REL - H_REL / 2 - 0.004, 0]}>
            <mesh position={[0, -0.007, 0]}>
              <cylinderGeometry args={[0.024, 0.02, 0.014, 32]} />
              <M c={GRAFIT[(k + 1) % 5]} r={0.45} m={0.35} />
            </mesh>
            <mesh position={[0, -0.003, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.0245, 0.0018, 8, 32]} />
              <M c={ALU[k]} r={0.3} m={0.5} />
            </mesh>
            {/* sirip pendingin */}
            {Array.from({ length: 8 }, (_, f) => {
              const a = (f / 8) * Math.PI * 2;
              return (
                <mesh key={f} position={[Math.cos(a) * 0.021, -0.008, Math.sin(a) * 0.021]} rotation={[0, -a, 0]}>
                  <boxGeometry args={[0.004, 0.008, 0.0012]} />
                  <M c={GRAFIT[(f + k) % 5]} r={0.5} m={0.3} />
                </mesh>
              );
            })}
            <mesh position={[0, -0.0143, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.015, 32]} />
              <M c="#FFE6B8" e="#FFD08A" ei={0.8 + denyut * 0.8} />
            </mesh>
            {/* kerucut cahaya pengambang ke bawah */}
            <mesh position={[0, -0.0195, 0]}>
              <cylinderGeometry args={[0.015, 0.026, 0.01, 32, 1, true]} />
              <M c="#FFE0A8" e="#FFD08A" ei={1} op={0.12 + denyut * 0.12} ds />
            </mesh>
          </group>
        );
      })}

      {/* pelat seri di belakang */}
      <mesh position={[-0.58, Y_REL, -zMuka - 0.0008]}>
        <boxGeometry args={[0.05, 0.016, 0.0012]} />
        <M c="#d8d2c2" r={0.6} />
      </mesh>
      {[-0.012, -0.002, 0.008].map((x, k) => (
        <mesh key={`ts${k}`} position={[-0.58 + x, Y_REL + (k === 1 ? 0.003 : 0), -zMuka - 0.0016]}>
          <boxGeometry args={[0.007, 0.0015, 0.0005]} />
          <M c="#5a564d" r={0.7} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- penanda ambang 60% ---------- */
const Ambang = ({ frame }) => {
  const kerlip = 0.35 + 0.15 * Math.sin(frame / 9);
  return (
    <group position={[X_AMBANG, 0, -0.012]}>
      {Array.from({ length: 13 }, (_, k) => (
        <mesh key={k} position={[0, Y_PUCK + 0.012 + k * 0.019, 0]}>
          <boxGeometry args={[0.0028, 0.011, 0.0028]} />
          <M c="#f4f1ea" e="#f4f1ea" ei={kerlip} r={0.4} />
        </mesh>
      ))}
      {/* label 60% */}
      <group position={[0, 0.355, 0]}>
        <mesh position={[0, 0, -0.003]}>
          <extrudeGeometry args={[S_LABEL, OPS_LABEL]} />
          <M c={GRAFIT[0]} r={0.45} m={0.3} />
        </mesh>
        {[1, -1].map((s) => (
          <group key={s} position={[0, 0, s * 0.0055]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
            <group position={[-0.02, 0, 0]}><Digit d={6} w={0.011} h={0.02} t={0.0028} on="#f4f1ea" ei={0.7} /></group>
            <group position={[-0.003, 0, 0]}><Digit d={0} w={0.011} h={0.02} t={0.0028} on="#f4f1ea" ei={0.7} /></group>
            <group position={[0.018, 0, 0]}><Persen s={0.018} on="#f4f1ea" ei={0.7} /></group>
          </group>
        ))}
        {/* panah penunjuk ke bawah */}
        <mesh position={[0, -0.024, 0]} rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.007, 0.01, 3]} />
          <M c={GRAFIT[0]} r={0.45} m={0.3} />
        </mesh>
      </group>
    </group>
  );
};

/* ---------- layar penghitung persen ---------- */
const Layar = ({ jumlah, Ls, nyala, frame }) => {
  const nilai = jumlah * 10;
  const puluhan = nilai >= 10 ? Math.floor(nilai / 10) % 10 : null;
  const ratusan = nilai >= 100 ? 1 : null;
  const satuan = nilai % 10;
  const on = nyala || AMBER[0];
  const Muka = () => (
    <group>
      {/* kaca layar */}
      <mesh>
        <boxGeometry args={[0.15, 0.1, 0.002]} />
        <M c="#14171b" r={0.15} m={0.2} />
      </mesh>
      <group position={[0, 0.012, 0.0015]}>
        {ratusan != null ? <group position={[-0.07, 0, 0]}><Digit d={1} w={0.02} h={0.044} t={0.0045} on={on} /></group> : null}
        <group position={[-0.042, 0, 0]}><Digit d={puluhan} w={0.024} h={0.046} t={0.0048} on={on} /></group>
        <group position={[-0.008, 0, 0]}><Digit d={satuan} w={0.024} h={0.046} t={0.0048} on={on} /></group>
        <group position={[0.035, 0, 0]}><Persen s={0.036} on={on} /></group>
      </group>
      {/* baris mini 10 orang di bawah angka */}
      {Ls.map((L, i) => {
        const c = mix('#4b463c', on, L);
        return (
          <group key={i} position={[-0.054 + i * 0.012, -0.033, 0.0015]}>
            <mesh position={[0, 0.0045, 0]}>
              <sphereGeometry args={[0.0018, 10, 8]} />
              <M c={c} e={c} ei={L * 1.3} />
            </mesh>
            <mesh position={[0, -0.0005, 0]}>
              <boxGeometry args={[0.0042, 0.0055, 0.001]} />
              <M c={c} e={c} ei={L * 1.3} />
            </mesh>
          </group>
        );
      })}
      {/* garis pemisah tipis */}
      <mesh position={[0, -0.022, 0.0012]}>
        <boxGeometry args={[0.13, 0.0008, 0.0006]} />
        <M c="#3b3f45" e="#3b3f45" ei={0.2} />
      </mesh>
      {/* kilap kaca */}
      <mesh position={[0.03, 0.025, 0.0016]} rotation={[0, 0, -0.6]}>
        <boxGeometry args={[0.006, 0.08, 0.0004]} />
        <M c="#ffffff" op={0.08} />
      </mesh>
    </group>
  );
  return (
    <group position={[X_LAYAR, 0, -0.005]}>
      {/* tiang */}
      <mesh position={[0, Y_PUCK + 0.002, 0]}>
        <cylinderGeometry args={[0.02, 0.022, 0.005, 32]} />
        <M c={GRAFIT[2]} r={0.45} m={0.35} />
      </mesh>
      {[0, 1, 2, 3].map((k) => {
        const a = k * Math.PI / 2 + 0.785;
        return (
          <mesh key={k} position={[Math.cos(a) * 0.015, Y_PUCK + 0.005, Math.sin(a) * 0.015]}>
            <cylinderGeometry args={[0.0018, 0.0018, 0.0015, 10]} />
            <M c={KROM[k]} r={0.3} m={0.6} />
          </mesh>
        );
      })}
      <mesh position={[0, (Y_PUCK + 0.135) / 2, 0]}>
        <cylinderGeometry args={[0.0075, 0.0085, 0.135 - Y_PUCK, 24]} />
        <M c={ALU[2]} r={0.3} m={0.5} />
      </mesh>
      <mesh position={[0, 0.128, 0]}>
        <cylinderGeometry args={[0.011, 0.011, 0.012, 24]} />
        <M c={GRAFIT[1]} r={0.45} m={0.3} />
      </mesh>
      {/* kepala layar, sedikit miring ke belakang */}
      <group position={[0, 0.198, 0]} rotation={[-0.1, 0, 0]}>
        <mesh position={[0, 0, -0.012]}>
          <extrudeGeometry args={[S_LAYAR, OPS_LAYAR]} />
          <M c={GRAFIT[0]} r={0.5} m={0.3} />
        </mesh>
        {/* lis bezel */}
        <mesh position={[0, 0, 0.0165]}>
          <boxGeometry args={[0.158, 0.108, 0.001]} />
          <M c={GRAFIT[3]} r={0.4} m={0.4} />
        </mesh>
        <group position={[0, 0, 0.0172]}><Muka /></group>
        <group position={[0, 0, -0.0172]} rotation={[0, Math.PI, 0]}><Muka /></group>
        {/* sekrup sudut */}
        {[-1, 1].map((sx) => [-1, 1].map((sy) => [1, -1].map((sz) => (
          <mesh key={`${sx}${sy}${sz}`} position={[sx * 0.079, sy * 0.053, sz * 0.0168]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.0019, 0.0019, 0.001, 10]} />
            <M c={KROM[(sx + sy + 4) % 4]} r={0.3} m={0.6} />
          </mesh>
        ))))}
        {/* ventilasi atas */}
        {Array.from({ length: 6 }, (_, k) => (
          <mesh key={`vt${k}`} position={[-0.04 + k * 0.016, 0.0645, 0]}>
            <boxGeometry args={[0.01, 0.0012, 0.014]} />
            <M c="#121315" r={0.8} />
          </mesh>
        ))}
        {/* lampu status atas */}
        <mesh position={[0.07, 0.066, 0]}>
          <sphereGeometry args={[0.0028, 12, 8]} />
          <M c={on} e={on} ei={0.6 + 0.6 * Math.abs(Math.sin(frame / 8))} />
        </mesh>
        {/* logo fiktif "PROPORSIA" — tiga balok kecil di dagu bezel */}
        {[-0.012, 0, 0.012].map((x, k) => (
          <mesh key={`lg${k}`} position={[x, -0.0555, 0.0175]}>
            <boxGeometry args={[0.009, 0.0022, 0.0006]} />
            <M c={k === 1 ? on : '#9a9da2'} e={k === 1 ? on : null} ei={0.5} />
          </mesh>
        ))}
      </group>
      {/* kabel dari belakang layar masuk ke rel */}
      <mesh>
        <tubeGeometry args={[KABEL, 40, 0.0028, 8, false]} />
        <M c="#1c1d20" r={0.7} />
      </mesh>
      <mesh position={[0.0, 0.142, -0.03]} rotation={[0.6, 0, 0]}>
        <cylinderGeometry args={[0.0045, 0.004, 0.012, 14]} />
        <M c="#2a2b2e" r={0.7} />
      </mesh>
    </group>
  );
};

const KABEL = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.0, 0.142, -0.03),
  new THREE.Vector3(0.012, 0.12, -0.045),
  new THREE.Vector3(-0.01, 0.095, -0.05),
  new THREE.Vector3(-0.04, Y_PUCK + 0.004, -0.032),
  new THREE.Vector3(-0.06, Y_PUCK - 0.001, -0.025),
]);

/* ---------- komponen utama ---------- */
export default function IkonOrang(props) {
  const frame = props.frame || 0;
  const T = Math.max(30, props.durasi || 90);
  const malam = !!props.malam;
  const nyala = props.warna || null;

  // jadwal menyala satu per satu: figur 0..6 menyala bergantian, 7..9 tetap krem redup
  const t0 = 2;
  const langkah = Math.max(3, (0.6 * T) / TARGET);
  const RAMP = 5;
  const status = Array.from({ length: N }, (_, i) => {
    if (i >= TARGET) return { L: 0, flash: 0, hop: 0 };
    const tm = t0 + i * langkah;
    const p = (frame - tm) / RAMP;
    const L = halus(p);
    const flash = frame >= tm ? Math.exp(-(frame - tm) / 5) : 0;
    const hop = p > 0 && p < 2 ? Math.sin((p / 2) * Math.PI) * 0.022 : 0;
    return { L, flash, hop };
  });
  const Ls = status.map((s) => s.L);
  const jumlah = Ls.filter((L) => L > 0.5).length;
  const progres = Ls.reduce((a, b) => a + b, 0) / N;
  const angkat = 0.004 * Math.sin(frame / 20) + 0.004;

  return (
    <group rotation={[0, Math.PI / 2, 0]}>
      <group position={[0, angkat, 0]}>
        <Rel Ls={Ls} nyala={nyala} frame={frame} malam={malam} progres={progres} />
        {status.map((s, i) => (
          <Orang key={i} i={i} L={s.L} flash={s.flash} hop={s.hop} frame={frame} malam={malam} nyala={nyala} />
        ))}
        <Ambang frame={frame} />
        <Layar jumlah={jumlah} Ls={Ls} nyala={nyala} frame={frame} />
      </group>
    </group>
  );
}
