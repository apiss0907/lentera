import React from 'react';
import * as THREE from 'three';

/*
 * Ikon tanda tanya kuning ±40 cm yang melayang & bergoyang di atas kepala tokoh.
 *
 * Acuan benda nyata: huruf "marquee" / channel letter (huruf papan reklame lampu bohlam ala karnaval & bioskop lama):
 *  - badan pelat logam berbentuk huruf, tebal ±6-7 cm, sisi (return) dicat kuning tua, tepi dibevel
 *  - muka depan & belakang berupa pelat kuning terang (#FFCF5A) yang sedikit lebih kecil → tampak lis gelap di tepi
 *  - deretan bohlam bulat pada soket krom di sepanjang garis tengah huruf, menyala bergantian (chase)
 *  - paku keling & sambungan pelat di sisi, sekrup pelat muka, lubang pembuangan air di bawah, stiker pabrik
 *  - cat terkelupas kecil, noda, goresan
 * Karena ini ikon "berpikir", ditambah kilau bintang kecil & garis goyang kartun di sekelilingnya.
 *
 * Arah: muka huruf menghadap +X (sesuai aturan). Untuk menghadap kamera pakai hadap:'depan'. Kedua muka identik.
 * Alas di y = 0 (titik bawah melayang 1-5 cm di atas 0). Letakkan di atas kepala tokoh dengan y ≈ 1.85.
 * Gerak: naik-turun melayang, miring kiri-kanan, berputar pelan, bohlam berkejaran, bintang berkelip.
 */
export const meta = {
  nama: 'ikon_tanda_tanya',
  jenis: 'properti',
  keterangan: 'tanda tanya kuning #FFCF5A ±40 cm gaya huruf papan bohlam (marquee), melayang & bergoyang, bohlam berkejaran, bintang berkelip',
  ukuran: 0.4,
};

/* ---------- ukuran (meter) ---------- */
const C = [0, 0.28];       // pusat lengkung kait
const RL = 0.115;          // jari-jari luar
const RD = 0.06;           // jari-jari dalam
const RM = (RL + RD) / 2;  // garis tengah
const TB = (RL - RD) / 2;  // setengah tebal goresan
const D = 0.05;            // kedalaman badan (tanpa bevel)
const BT = 0.008;          // bevel tebal
const BS = 0.007;          // bevel lebar
const ZM = D / 2 + BT;     // muka badan
const PT = 0.003;          // tebal pelat muka
const ZP = ZM - 0.001 + PT; // permukaan pelat muka
const TITIK = [0, 0.042];  // pusat titik
const RT = 0.036;          // jari-jari titik
const PIVOT = 0.2;

const rad = (d) => (d * Math.PI) / 180;
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const pol = (r, a) => [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)];

/* ---------- nada warna ---------- */
const KUNING = ['#FFCF5A', '#FFD873', '#F7C64C', '#FFE08E', '#F2BD42'];
const SISI = ['#E39A2C', '#D58C24', '#EAA63A', '#B8761C'];
const KROM = ['#e4e4e4', '#bdbdbd', '#9a9a9a', '#f4f4f4'];

/* ---------- bentuk ---------- */
const A0 = rad(205);
const A1 = rad(-40);

const bentukKait = (() => {
  const s = new THREE.Shape();
  const p0 = pol(RL, A0);
  s.moveTo(p0[0], p0[1]);
  s.absarc(C[0], C[1], RL, A0, A1, true); // luar, lewat atas, searah jarum jam
  const pl = pol(RL, A1);
  const tl = [Math.sin(A1), -Math.cos(A1)];
  s.bezierCurveTo(pl[0] + tl[0] * 0.04, pl[1] + tl[1] * 0.04, 0.028, 0.19, 0.028, 0.15);
  s.lineTo(0.028, 0.105);
  s.lineTo(-0.028, 0.105);
  s.lineTo(-0.028, 0.155);
  const pd = pol(RD, A1);
  const td = [-Math.sin(A1), Math.cos(A1)];
  s.bezierCurveTo(-0.028, 0.195, pd[0] - td[0] * 0.03, pd[1] - td[1] * 0.03, pd[0], pd[1]);
  s.absarc(C[0], C[1], RD, A1, A0, false); // dalam, balik
  const q = pol(RM, A0);
  s.absarc(q[0], q[1], TB, A0 + Math.PI, A0 + Math.PI - Math.PI, true); // ujung membulat
  return s;
})();

const bentukTitik = (() => {
  const s = new THREE.Shape();
  s.absarc(TITIK[0], TITIK[1], RT, 0, Math.PI * 2, false);
  return s;
})();

const OPS_BADAN = { depth: D, bevelEnabled: true, bevelThickness: BT, bevelSize: BS, bevelSegments: 5, curveSegments: 48 };
const OPS_PELAT = { depth: PT, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelSegments: 1, curveSegments: 48 };

/* lis tepi (trim cap) mengikuti garis luar pelat muka */
const kurvaTepi = (bentuk, n) => new THREE.CatmullRomCurve3(
  bentuk.getSpacedPoints(n).slice(0, -1).map((p) => new THREE.Vector3(p.x, p.y, 0)), true, 'centripetal');
const TEPI_KAIT = kurvaTepi(bentukKait, 260);
const TEPI_TITIK = kurvaTepi(bentukTitik, 64);

/* ---------- garis tengah (untuk bohlam) ---------- */
const kurvaBatang = (() => {
  const a = pol(RM, A1);
  const t = [Math.sin(A1), -Math.cos(A1)];
  return new THREE.CubicBezierCurve(
    new THREE.Vector2(a[0], a[1]),
    new THREE.Vector2(a[0] + t[0] * 0.035, a[1] + t[1] * 0.035),
    new THREE.Vector2(0, 0.19),
    new THREE.Vector2(0, 0.15),
  );
})();

const BOHLAM = (() => {
  const arr = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = rad(198 - (i * (198 + 30)) / (n - 1));
    arr.push(pol(RM, a));
  }
  const b = kurvaBatang.getPoint(0.55);
  arr.push([b.x, b.y]);
  arr.push([0, 0.152]);
  arr.push([0, 0.122]);
  arr.push([TITIK[0], TITIK[1]]);
  return arr;
})();

/* sekrup pelat muka: di antara bohlam, sedikit ke tepi */
const SEKRUP = (() => {
  const arr = [];
  for (let i = 0; i < 8; i++) {
    const a = rad(190 - i * 30);
    const r = i % 2 === 0 ? RL - 0.011 : RD + 0.011;
    arr.push(pol(r, a));
  }
  arr.push([0.019, 0.112], [-0.019, 0.163]);
  return arr;
})();

/* noda / cat terkelupas di pelat muka */
const NODA = Array.from({ length: 11 }, (_, i) => {
  const a = rad(200 - acak(i + 3) * 235);
  const r = RM + (acak(i + 40) - 0.5) * 0.04;
  const [x, y] = pol(r, a);
  return { x, y, s: 0.003 + acak(i + 80) * 0.006, c: i % 3 === 0 ? '#9c9387' : i % 3 === 1 ? '#D9A440' : '#E8B54B', sx: 0.6 + acak(i + 9) * 0.9 };
});

/* ---------- material ---------- */
const M = ({ c, r = 0.5, m = 0, e, ei = 1, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m * 0.5} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} />
);

/* ---------- satu bohlam + soket ---------- */
const Bohlam = ({ x, y, nyala, i }) => {
  const bulat = 0.0105 + (i === 12 ? 0.003 : 0);
  return (
    <group position={[x, y, ZP]}>
      {/* cincin soket krom */}
      <mesh position={[0, 0, 0.002]}>
        <torusGeometry args={[bulat + 0.0028, 0.0022, 10, 28]} />
        <M c={KROM[i % 2]} r={0.2} m={0.9} />
      </mesh>
      {/* dudukan soket */}
      <mesh position={[0, 0, 0.003]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[bulat + 0.001, bulat + 0.003, 0.006, 24]} />
        <M c={KROM[0]} r={0.3} m={0.5} />
      </mesh>
      {/* ulir */}
      <mesh position={[0, 0, 0.0065]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[bulat * 0.62, bulat * 0.62, 0.004, 18]} />
        <M c="#b08d57" r={0.35} m={0.8} />
      </mesh>
      {/* kaca bohlam */}
      <mesh position={[0, 0, 0.0085 + bulat * 0.8]}>
        <sphereGeometry args={[bulat, 24, 18]} />
        <M c={nyala > 0.5 ? '#FFF6DA' : '#F4E3B8'} r={0.15} e="#FFB838" ei={0.15 + nyala * 1.6} op={0.95} />
      </mesh>
      {/* filamen */}
      <mesh position={[0, 0, 0.0085 + bulat * 0.8]}>
        <sphereGeometry args={[bulat * 0.32, 12, 10]} />
        <M c="#ffffff" e="#FFE7A0" ei={0.3 + nyala * 2.5} />
      </mesh>
      {/* titik kilau */}
      <mesh position={[-bulat * 0.35, bulat * 0.4, 0.0085 + bulat * 1.55]}>
        <sphereGeometry args={[bulat * 0.18, 10, 8]} />
        <M c="#ffffff" e="#ffffff" ei={0.8} />
      </mesh>
    </group>
  );
};

/* ---------- satu muka (depan / belakang) ---------- */
const Muka = ({ warna, frame }) => (
  <group>
    {/* pelat muka kait & titik (sedikit lebih kecil dari badan → lis gelap di tepi) */}
    <mesh position={[0, 0, ZM - 0.001]}>
      <extrudeGeometry args={[bentukKait, OPS_PELAT]} />
      <M c={warna} r={0.42} m={0} e={warna} ei={0.45} />
    </mesh>
    <mesh position={[0, 0, ZM - 0.001]}>
      <extrudeGeometry args={[bentukTitik, OPS_PELAT]} />
      <M c={warna} r={0.42} m={0} e={warna} ei={0.45} />
    </mesh>

    {/* lis tepi plastik (trim cap) */}
    <mesh position={[0, 0, ZM + 0.001]}>
      <tubeGeometry args={[TEPI_KAIT, 400, 0.0028, 8, true]} />
      <M c="#C9851F" r={0.35} />
    </mesh>
    <mesh position={[0, 0, ZM + 0.001]}>
      <tubeGeometry args={[TEPI_TITIK, 96, 0.0028, 8, true]} />
      <M c="#C9851F" r={0.35} />
    </mesh>

    {/* pita warna lebih terang di sepanjang garis tengah (pantulan cat enamel) */}
    {Array.from({ length: 22 }, (_, i) => {
      const a = rad(200 - (i * 236) / 21);
      const [x, y] = pol(RM + 0.012, a);
      return (
        <mesh key={'pita' + i} position={[x, y, ZP + 0.0003]} rotation={[0, 0, a + Math.PI / 2]}>
          <boxGeometry args={[0.0125, 0.006, 0.0006]} />
          <M c={KUNING[3 + (i % 2)]} r={0.3} m={0.1} />
        </mesh>
      );
    })}

    {/* bohlam berkejaran */}
    {BOHLAM.map(([x, y], i) => {
      const fase = frame * 0.22 - i * 0.9;
      const nyala = Math.max(0, Math.cos(fase)) ** 2;
      return <Bohlam key={'b' + i} x={x} y={y} i={i} nyala={i === 12 ? 0.6 + 0.4 * Math.abs(Math.sin(frame / 9)) : nyala} />;
    })}

    {/* sekrup pelat muka */}
    {SEKRUP.map(([x, y], i) => (
      <group key={'s' + i} position={[x, y, ZP]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0032, 0.0034, 0.0018, 14]} />
          <M c={KROM[1 + (i % 3)]} r={0.3} m={0.85} />
        </mesh>
        <mesh position={[0, 0, 0.001]} rotation={[0, 0, acak(i) * Math.PI]}>
          <boxGeometry args={[0.0048, 0.0007, 0.0008]} />
          <M c="#5a5a5a" r={0.6} />
        </mesh>
      </group>
    ))}

    {/* sekrup melingkar di titik */}
    {Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      return (
        <mesh key={'st' + i} position={[TITIK[0] + Math.cos(a) * (RT - 0.008), TITIK[1] + Math.sin(a) * (RT - 0.008), ZP + 0.0008]}
          rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0026, 0.0028, 0.0016, 12]} />
          <M c={KROM[i % 3]} r={0.3} m={0.85} />
        </mesh>
      );
    })}

    {/* noda, goresan & cat terkelupas */}
    {NODA.map((n, i) => (
      <mesh key={'n' + i} position={[n.x, n.y, ZP + 0.0004]} rotation={[Math.PI / 2, acak(i + 5) * 3, 0]} scale={[n.sx, 1, 1]}>
        <cylinderGeometry args={[n.s, n.s, 0.0005, 12]} />
        <M c={n.c} r={0.8} m={n.c === '#9c9387' ? 0.6 : 0} />
      </mesh>
    ))}
    {[0, 1, 2].map((i) => {
      const a = rad(150 - i * 55);
      const [x, y] = pol(RL - 0.006, a);
      return (
        <mesh key={'g' + i} position={[x, y, ZP + 0.0004]} rotation={[0, 0, a + Math.PI / 2 + 0.3]}>
          <boxGeometry args={[0.016, 0.0009, 0.0005]} />
          <M c="#c9c2b5" r={0.4} m={0.5} />
        </mesh>
      );
    })}
  </group>
);

/* ---------- badan (pelat sisi / return) ---------- */
const Badan = ({ sisi }) => (
  <group>
    <mesh position={[0, 0, -D / 2]}>
      <extrudeGeometry args={[bentukKait, OPS_BADAN]} />
      <M c={sisi} r={0.5} m={0} />
    </mesh>
    <mesh position={[0, 0, -D / 2]}>
      <extrudeGeometry args={[bentukTitik, OPS_BADAN]} />
      <M c={sisi} r={0.5} m={0} />
    </mesh>

    {/* sambungan pelat sisi luar kait (garis las) */}
    {[175, 120, 70, 15, -30].map((d, i) => {
      const a = rad(d);
      const [x, y] = pol(RL + BS + 0.0004, a);
      return (
        <mesh key={'sj' + i} position={[x, y, 0]} rotation={[0, 0, a]}>
          <boxGeometry args={[0.0016, 0.0035, D + 0.004]} />
          <M c={SISI[3]} r={0.7} m={0.2} />
        </mesh>
      );
    })}

    {/* paku keling di sisi luar kait, dua baris */}
    {Array.from({ length: 13 }, (_, i) => {
      const a = rad(200 - i * 19);
      return [-0.014, 0.014].map((z) => {
        const [x, y] = pol(RL + BS - 0.0006, a);
        return (
          <mesh key={'pk' + i + z} position={[x, y, z]}>
            <sphereGeometry args={[0.0028, 10, 8]} />
            <M c={KROM[(i + (z > 0 ? 1 : 0)) % 3]} r={0.3} m={0.8} />
          </mesh>
        );
      });
    })}

    {/* paku keling di sisi dalam kait */}
    {Array.from({ length: 7 }, (_, i) => {
      const a = rad(190 - i * 36);
      const [x, y] = pol(RD - BS + 0.0006, a);
      return (
        <mesh key={'pd' + i} position={[x, y, 0]}>
          <sphereGeometry args={[0.0024, 10, 8]} />
          <M c={KROM[i % 3]} r={0.3} m={0.8} />
        </mesh>
      );
    })}

    {/* paku keling sisi batang */}
    {[0.118, 0.14].map((y, i) =>
      [-1, 1].map((sx) => (
        <mesh key={'pb' + i + sx} position={[sx * (0.028 + BS - 0.0006), y, 0]}>
          <sphereGeometry args={[0.0026, 10, 8]} />
          <M c={KROM[(i + 1) % 3]} r={0.3} m={0.8} />
        </mesh>
      )))}

    {/* lubang pembuangan air di bawah batang & bawah ujung kait */}
    {[-0.012, 0.012].map((x, i) => (
      <mesh key={'lb' + i} position={[x, 0.105 - BS + 0.0006, 0]}>
        <cylinderGeometry args={[0.0035, 0.0035, 0.002, 14]} />
        <M c="#2b2418" r={0.9} />
      </mesh>
    ))}

    {/* sambungan & paku keling di sisi titik */}
    {Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return (
        <mesh key={'pt' + i} position={[TITIK[0] + Math.cos(a) * (RT + BS - 0.0006), TITIK[1] + Math.sin(a) * (RT + BS - 0.0006), 0]}>
          <sphereGeometry args={[0.0024, 10, 8]} />
          <M c={KROM[i % 3]} r={0.3} m={0.8} />
        </mesh>
      );
    })}
    <mesh position={[TITIK[0], TITIK[1], 0]}>
      <torusGeometry args={[RT + BS - 0.0003, 0.0012, 6, 48]} />
      <M c={SISI[3]} r={0.7} m={0.2} />
    </mesh>

    {/* stiker pabrik fiktif di sisi kanan batang (merek "LENTERA SIGN") */}
    <group position={[0.028 + BS + 0.0006, 0.137, 0]} rotation={[0, Math.PI / 2, 0]}>
      <mesh>
        <boxGeometry args={[0.03, 0.022, 0.0006]} />
        <M c="#f3efe4" r={0.8} />
      </mesh>
      <mesh position={[0, 0.0065, 0.0005]}>
        <boxGeometry args={[0.026, 0.004, 0.0004]} />
        <M c="#b8322a" r={0.7} />
      </mesh>
      {[0, 1, 2].map((k) => (
        <mesh key={k} position={[-0.003 + (k === 2 ? -0.004 : 0), -0.0005 - k * 0.0045, 0.0005]}>
          <boxGeometry args={[0.02 - k * 0.004, 0.0012, 0.0004]} />
          <M c="#3c3a36" r={0.7} />
        </mesh>
      ))}
    </group>
  </group>
);

/* ---------- bintang kilau ---------- */
const Bintang = ({ s, c, e }) => (
  <group scale={s}>
    <mesh><boxGeometry args={[0.04, 0.007, 0.007]} /><M c={c} e={e} ei={0.9} r={0.3} /></mesh>
    <mesh><boxGeometry args={[0.007, 0.04, 0.007]} /><M c={c} e={e} ei={0.9} r={0.3} /></mesh>
    <mesh rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.02, 0.004, 0.004]} /><M c={c} e={e} ei={0.9} r={0.3} /></mesh>
    <mesh rotation={[0, 0, -Math.PI / 4]}><boxGeometry args={[0.02, 0.004, 0.004]} /><M c={c} e={e} ei={0.9} r={0.3} /></mesh>
    <mesh><sphereGeometry args={[0.006, 12, 10]} /><M c="#ffffff" e={e} ei={1.2} /></mesh>
  </group>
);

const BINTANG = [
  { x: -0.17, y: 0.36, z: 0.03, f: 0 },
  { x: 0.17, y: 0.33, z: -0.02, f: 1.7 },
  { x: -0.13, y: 0.12, z: 0.02, f: 3.1 },
  { x: 0.15, y: 0.08, z: 0.03, f: 4.4 },
  { x: 0.02, y: 0.45, z: -0.03, f: 2.3 },
  { x: -0.2, y: 0.24, z: -0.02, f: 5.2 },
];

/* ---------- komponen utama ---------- */
export default function IkonTandaTanya(props) {
  const frame = props.frame || 0;
  const warna = props.warna || KUNING[0];
  const malam = !!props.malam;

  const naik = 0.03 + Math.sin(frame / 14) * 0.02;          // melayang naik-turun (titik bawah tetap > 0)
  const miring = Math.sin(frame / 11) * 0.13;               // goyang kiri-kanan
  const putar = Math.sin(frame / 23) * 0.3;                 // menoleh pelan
  const angguk = Math.sin(frame / 17 + 1) * 0.05;           // sedikit mengangguk
  const sisi = SISI[0];

  return (
    <group position={[0, naik, 0]}>
      <group rotation={[0, Math.PI / 2 + putar, 0]}>
        {/* ===== huruf tanda tanya (berputar di sekitar titik tengah) ===== */}
        <group position={[0, PIVOT, 0]} rotation={[angguk, 0, miring]}>
          <group position={[0, -PIVOT, 0]}>
            <Badan sisi={sisi} />
            {/* muka depan */}
            <Muka warna={warna} frame={frame} />
            {/* muka belakang (cermin) */}
            <group scale={[1, 1, -1]}>
              <Muka warna={warna} frame={frame + 7} />
            </group>
            {malam ? (
              <pointLight position={[0, 0.25, 0.12]} intensity={0.6} distance={1.5} color="#FFD27A" />
            ) : null}
          </group>
        </group>

        {/* ===== garis goyang kartun di kiri & kanan kait ===== */}
        {[-1, 1].map((sx) => (
          <group key={'gg' + sx} position={[sx * 0.2, 0.3 + miring * sx * 0.1, 0]} rotation={[0, 0, sx > 0 ? -0.5 : Math.PI + 0.5]}
            scale={0.8 + Math.abs(Math.sin(frame / 11)) * 0.4}>
            {[0, 1].map((k) => (
              <mesh key={k} position={[k * 0.022, 0, 0]}>
                <torusGeometry args={[0.035 + k * 0.022, 0.0035, 8, 24, Math.PI * 0.55]} />
                <M c={k ? KUNING[2] : KUNING[1]} r={0.5} e="#FFB838" ei={0.25} />
              </mesh>
            ))}
          </group>
        ))}

        {/* ===== bintang berkelip ===== */}
        {BINTANG.map((b, i) => {
          const k = Math.max(0, Math.sin(frame / 8 + b.f));
          const orb = frame / 40 + b.f;
          return (
            <group key={'bt' + i}
              position={[b.x + Math.cos(orb) * 0.01, b.y + Math.sin(orb * 1.3) * 0.012, b.z]}
              rotation={[0, 0, frame / 20 + b.f]}>
              <Bintang s={0.25 + k * 0.85} c={i % 2 ? '#FFF2C4' : '#FFE08E'} e={i % 2 ? '#FFE9A8' : '#FFC94A'} />
            </group>
          );
        })}
      </group>
    </group>
  );
}
