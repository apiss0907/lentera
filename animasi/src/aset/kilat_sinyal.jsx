import React from 'react';
import * as THREE from 'three';

/*
 * Kilat sinyal: petir zig-zag kuning (#FFCF5A) ±1,6 m yang melesat dari otak (setinggi kepala manusia, y ≈ 1,62 m)
 * turun ke kaki (y = 0), lengkap dengan glow berlapis, cabang, dan percikan kecil di kedua ujung.
 *
 * Acuan dunia nyata:
 *  - sambaran petir / busur listrik: saluran utama zig-zag bertingkat (tiap ruas punya tekukan kecil lagi),
 *    inti putih-panas di tengah, selubung kuning, lalu pendar lebar yang memudar; cabang-cabang menjulur ke bawah-samping
 *    dan mati lebih cepat dari saluran utama; "return stroke" membuat kilat berkedip 2-3 kali sebelum padam.
 *  - percikan las / korsleting di titik tumbukan: bunga api kecil memanjang terlempar parabola lalu jatuh, kilat
 *    cahaya bulat, gelombang kejut cincin di lantai, bekas hangus gosong dengan retakan berpijar, kerikil terlempar.
 *  - di sumber (otak): bola cahaya inti, mahkota sinar runcing, cincin muatan, busur-busur listrik kecil merambat.
 *
 * Waktu: setiap siklus (±1,33 detik) kilat melesat turun dalam ±0,12 detik, berkedip, lalu hilang total setelah ±0,5 detik.
 *        Bentuk zig-zag berganti tiap siklus (deterministik dari nomor siklus). props.sekali = true → hanya satu sambaran.
 * Props: frame, fps, warna (bawaan #FFCF5A), sekali, mulai (detik tunda sebelum sambaran pertama).
 */
export const meta = {
  nama: 'kilat_sinyal',
  jenis: 'properti',
  keterangan: 'petir zig-zag kuning ±1,6 m melesat dari otak ke kaki dengan glow berlapis, cabang, percikan & bekas hangus; hilang setelah ±0,5 detik',
  ukuran: 1.65,
};

/* ================= BANTUAN ================= */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a, b) => Math.min(b, Math.max(a, v));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ATAS = V(0, 1, 0);
const nada = (hex, dl, ds = 0) => '#' + new THREE.Color(hex).offsetHSL(0, ds, dl).getHexString();
const campur = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), klem(t, 0, 1)).getHexString();

const TETAP = { tetapMaterial: true, garisTipis: 0 };
const TIPIS = { garisTipis: 0 };

/* material cahaya (tetap terang di semua gaya) */
const Nyala = ({ c, op = 1, ei = 1.6, tulis = true }) => (
  <meshStandardMaterial color={c} emissive={c} emissiveIntensity={ei * 0.28} roughness={1} metalness={0}
    transparent opacity={klem(op, 0, 1)} depthWrite={tulis} toneMapped={false} />
);
/* material biasa */
const Bahan = ({ c, r = 0.9, m = 0, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} transparent={op != null} opacity={op ?? 1} depthWrite={op == null} />
);

/* silinder dari titik a ke b */
const Batang = ({ a, b, r, r2, seg = 10, ud = TETAP, children }) => {
  const A = V(a[0], a[1], a[2]);
  const B = V(b[0], b[1], b[2]);
  const d = B.clone().sub(A);
  const len = d.length();
  if (len < 1e-4) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(ATAS, d.normalize());
  const mid = A.clone().add(B).multiplyScalar(0.5);
  return (
    <mesh position={mid.toArray()} quaternion={q} userData={ud}>
      <cylinderGeometry args={[r2 ?? r, r, len, seg, 1]} />
      {children}
    </mesh>
  );
};

/* ================= JALUR PETIR ================= */
const ATAS_Y = 1.62;
const BAWAH_Y = 0.03;

/* jalur utama: titik besar zig-zag + tekukan kecil di tiap ruas (fraktal 2 tingkat) */
function jalurUtama(benih) {
  const N = 9;
  const besar = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const env = Math.pow(Math.sin(Math.PI * t), 0.6);
    const sisi = i % 2 === 0 ? -1 : 1;
    const x = (i === 0 || i === N) ? 0 : sisi * (0.1 + 0.12 * acak(benih + i * 1.7)) * env + (acak(benih + i * 9.1) - 0.5) * 0.05;
    const z = (i === 0 || i === N) ? 0 : (acak(benih + i * 3.3) - 0.5) * 0.16 * env;
    const yj = (i === 0 || i === N) ? 0 : (acak(benih + i * 5.9) - 0.5) * 0.06;
    besar.push([x, ATAS_Y - (ATAS_Y - BAWAH_Y) * t + yj, z]);
  }
  const pts = [besar[0]];
  for (let i = 0; i < N; i++) {
    const a = besar[i], b = besar[i + 1];
    const k1 = 0.35 + acak(benih + i * 2.2) * 0.1;
    const k2 = 0.68 + acak(benih + i * 4.4) * 0.1;
    const geser = (s) => (acak(benih + i * 6.6 + s) - 0.5) * 0.09;
    pts.push([a[0] + (b[0] - a[0]) * k1 + geser(1), a[1] + (b[1] - a[1]) * k1, a[2] + (b[2] - a[2]) * k1 + geser(2)]);
    pts.push([a[0] + (b[0] - a[0]) * k2 + geser(3), a[1] + (b[1] - a[1]) * k2, a[2] + (b[2] - a[2]) * k2 + geser(4)]);
    pts.push(b);
  }
  return pts;
}

/* cabang menjulur ke bawah-samping dari titik p */
function jalurCabang(p, benih, panjang, arah) {
  const pts = [p];
  let cur = p;
  const n = 4;
  for (let j = 0; j < n; j++) {
    const l = panjang * (1 - j * 0.18) / n;
    const dx = arah * (0.5 + acak(benih + j) * 0.6) * l * (j % 2 === 0 ? 1 : 0.35);
    const dz = (acak(benih + j * 2.7) - 0.5) * l * 1.2;
    const dy = -l * (0.7 + acak(benih + j * 3.9) * 0.5);
    cur = [cur[0] + dx, Math.max(BAWAH_Y + 0.05, cur[1] + dy), cur[2] + dz];
    pts.push(cur);
  }
  return pts;
}

/* potong jalur sampai fraksi panjang p (0..1) */
function potong(pts, p) {
  if (p >= 1) return pts;
  const L = [0];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  }
  const target = L[L.length - 1] * klem(p, 0, 1);
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (L[i] <= target) { out.push(pts[i]); continue; }
    const a = pts[i - 1], b = pts[i];
    const k = (target - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]);
    out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]);
    break;
  }
  return out;
}

/* saluran listrik berlapis: inti putih → selubung kuning → pendar → pendar luar */
const Saluran = ({ pts, skala = 1, a, warna, kunci, lapis = 4 }) => {
  if (pts.length < 2 || a <= 0.01) return null;
  const inti = campur(warna, '#ffffff', 0.82);
  const tengah = warna;
  const tepi = campur(warna, '#d9781a', 0.6);
  const pendar = nada(warna, -0.04, 0.05);
  const luar = campur(warna, '#ff9a2e', 0.35);
  const L = [
    { r: 0.008, c: inti, op: 1, ei: 4, tulis: true },
    { r: 0.018, c: tengah, op: 0.88, ei: 1.8, tulis: false },
    { r: 0.023, c: tepi, op: 0.35, ei: 1, tulis: false },
    { r: 0.05, c: pendar, op: 0.16, ei: 1.2, tulis: false },
    { r: 0.1, c: luar, op: 0.06, ei: 1.2, tulis: false },
  ].slice(0, lapis + 1);
  return (
    <group>
      {pts.slice(1).map((b, i) => {
        const pa = pts[i];
        return (
          <group key={`${kunci}s${i}`}>
            {L.map((l, j) => (
              <Batang key={j} a={pa} b={b} r={l.r * skala} seg={j < 2 ? 10 : 14}>
                <Nyala c={l.c} op={l.op * a} ei={l.ei} tulis={l.tulis} />
              </Batang>
            ))}
          </group>
        );
      })}
      {/* sendi bulat di tiap tekukan supaya siku mulus */}
      {pts.map((p, i) => (
        <group key={`${kunci}j${i}`} position={p}>
          <mesh userData={TETAP}><sphereGeometry args={[0.008 * skala, 10, 8]} /><Nyala c={inti} op={a} ei={4} /></mesh>
          <mesh userData={TETAP}><sphereGeometry args={[0.017 * skala, 12, 10]} /><Nyala c={tengah} op={0.75 * a} ei={1.8} tulis={false} /></mesh>
        </group>
      ))}
    </group>
  );
};

/* ================= SUMBER DI OTAK ================= */
const Sumber = ({ a, s, warna, f, benih }) => {
  if (a <= 0.01) return null;
  const putar = f * 0.35;
  const denyut = 1 + Math.sin(f * 1.7) * 0.12;
  const inti = campur(warna, '#ffffff', 0.85);
  return (
    <group position={[0, ATAS_Y, 0]}>
      {/* bola inti + halo berlapis */}
      <mesh userData={TETAP} scale={denyut}><sphereGeometry args={[0.035, 24, 16]} /><Nyala c={inti} op={a} ei={2.6} /></mesh>
      <mesh userData={TETAP} scale={denyut}><sphereGeometry args={[0.07, 28, 20]} /><Nyala c={warna} op={0.45 * a} ei={1.8} tulis={false} /></mesh>
      <mesh userData={TETAP} scale={denyut * (1 + s * 1.5)}><sphereGeometry args={[0.13, 32, 24]} /><Nyala c={nada(warna, -0.05)} op={0.14 * a} ei={1.2} tulis={false} /></mesh>
      {/* mahkota sinar runcing */}
      <group rotation={[0.3, putar, 0.2]}>
        {Array.from({ length: 12 }, (_, i) => {
          const sud = (i / 12) * Math.PI * 2;
          const panj = 0.07 + acak(benih + i * 4.1 + Math.floor(f / 2)) * 0.09;
          const el = (acak(benih + i * 8.3) - 0.5) * 1.2;
          return (
            <group key={i} rotation={[el, sud, 0]}>
              <mesh position={[0.045 + panj / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]} userData={TETAP}>
                <coneGeometry args={[0.009, panj, 8]} />
                <Nyala c={i % 3 === 0 ? inti : warna} op={0.85 * a} ei={2} />
              </mesh>
            </group>
          );
        })}
      </group>
      {/* cincin muatan berputar */}
      <mesh rotation={[Math.PI / 2 + 0.4, 0, putar]} userData={TETAP} scale={1 + s * 0.8}>
        <torusGeometry args={[0.1, 0.005, 8, 48]} />
        <Nyala c={warna} op={0.7 * a} ei={1.8} />
      </mesh>
      <mesh rotation={[Math.PI / 2 - 0.5, 0.6, -putar * 1.3]} userData={TETAP} scale={1 + s * 1.2}>
        <torusGeometry args={[0.14, 0.003, 8, 48]} />
        <Nyala c={campur(warna, '#ffffff', 0.5)} op={0.45 * a} ei={1.6} />
      </mesh>
      {/* busur kecil merambat di sekitar sumber (berganti tiap 2 frame) */}
      {Array.from({ length: 4 }, (_, k) => {
        const bb = benih + k * 31 + Math.floor(f / 2) * 7;
        const sud0 = acak(bb) * Math.PI * 2;
        const pts = Array.from({ length: 5 }, (_, j) => {
          const sd = sud0 + j * 0.35;
          const rr = 0.06 + j * 0.022 + (acak(bb + j) - 0.5) * 0.03;
          return [Math.cos(sd) * rr, (acak(bb + j * 2.1) - 0.5) * 0.08 + 0.01 * j, Math.sin(sd) * rr];
        });
        return <Saluran key={k} kunci={`b${k}`} pts={pts} skala={0.35} a={a * 0.9} warna={warna} lapis={3} />;
      })}
      {/* percikan kecil terlempar dari otak */}
      {Array.from({ length: 10 }, (_, i) => {
        const sud = acak(benih + i * 2.9) * Math.PI * 2;
        const v = 0.5 + acak(benih + i * 5.3) * 0.7;
        const vy = 0.2 + acak(benih + i * 7.7) * 0.6;
        const x = Math.cos(sud) * v * s, z = Math.sin(sud) * v * s;
        const y = vy * s - 4.9 * s * s;
        const dir = V(Math.cos(sud) * v, vy - 9.8 * s, Math.sin(sud) * v).normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(ATAS, dir);
        return (
          <mesh key={i} position={[x, y, z]} quaternion={q} userData={TETAP}>
            <capsuleGeometry args={[0.005, 0.03 + v * 0.02, 4, 8]} />
            <Nyala c={i % 2 ? inti : warna} op={a * (1 - s * 1.5)} ei={2.2} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ================= TUMBUKAN DI KAKI ================= */
const Tumbukan = ({ s, a, warna, f, benih }) => {
  if (s < 0) return null;
  const inti = campur(warna, '#ffffff', 0.85);
  const jingga = campur(warna, '#ff7a1a', 0.55);
  const kilat = klem(1 - s / 0.18, 0, 1);
  const hangus = klem(1 - (s - 0.25) / 0.15, 0, 1) * klem(s / 0.03, 0, 1);
  const cincinR = 0.08 + s * 2.2;
  return (
    <group>
      {/* bekas hangus berlapis di lantai (gosong tak beraturan) */}
      <group position={[0, 0.002, 0]}>
        {Array.from({ length: 7 }, (_, i) => {
          const sd = (i / 7) * Math.PI * 2 + acak(benih + i) * 0.5;
          const rr = 0.05 + acak(benih + i * 3.1) * 0.06;
          return (
            <mesh key={i} position={[Math.cos(sd) * rr, i * 0.0004, Math.sin(sd) * rr]} userData={TIPIS}>
              <cylinderGeometry args={[0.07 + acak(benih + i * 7.3) * 0.05, 0.08, 0.002, 20]} />
              <Bahan c={['#2a2118', '#3a2c1e', '#1c1712', '#4a3624', '#33281c', '#251d15', '#40301f'][i]} op={0.5 * hangus} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.003, 0]} userData={TIPIS}>
          <cylinderGeometry args={[0.06, 0.06, 0.002, 24]} />
          <Bahan c="#2b2016" op={0.6 * hangus} />
        </mesh>
      </group>
      {/* retakan berpijar menjalar dari titik tumbukan */}
      {Array.from({ length: 9 }, (_, i) => {
        const sd = (i / 9) * Math.PI * 2 + acak(benih + i * 1.9) * 0.4;
        const p1 = 0.05 + acak(benih + i * 2.3) * 0.06;
        const p2 = p1 + 0.05 + acak(benih + i * 4.7) * 0.07;
        const tekuk = sd + (acak(benih + i * 6.1) - 0.5) * 0.8;
        const A = [0, 0.006, 0];
        const B = [Math.cos(sd) * p1, 0.006, Math.sin(sd) * p1];
        const C = [B[0] + Math.cos(tekuk) * (p2 - p1), 0.006, B[2] + Math.sin(tekuk) * (p2 - p1)];
        const op = hangus * (0.6 + 0.4 * acak(f * 3.1 + i));
        return (
          <group key={i}>
            <Batang a={A} b={B} r={0.004} seg={6}><Nyala c={jingga} op={op} ei={2} /></Batang>
            <Batang a={B} b={C} r={0.0028} seg={6}><Nyala c={campur(jingga, '#a3300c', 0.4)} op={op * 0.8} ei={1.6} /></Batang>
          </group>
        );
      })}
      {/* kilat cahaya bulat saat tumbukan */}
      {kilat > 0 ? (
        <group position={[0, 0.04, 0]}>
          <mesh userData={TETAP} scale={0.6 + (1 - kilat) * 0.8}><sphereGeometry args={[0.09, 32, 24]} /><Nyala c={inti} op={0.9 * kilat} ei={2.6} /></mesh>
          <mesh userData={TETAP} scale={0.8 + (1 - kilat) * 1.6}><sphereGeometry args={[0.18, 32, 24]} /><Nyala c={warna} op={0.3 * kilat} ei={1.6} tulis={false} /></mesh>
          <mesh userData={TETAP} scale={[1 + (1 - kilat) * 2, 0.35, 1 + (1 - kilat) * 2]}><sphereGeometry args={[0.3, 32, 16]} /><Nyala c={jingga} op={0.13 * kilat} ei={1.2} tulis={false} /></mesh>
        </group>
      ) : null}
      {/* gelombang kejut cincin di lantai */}
      {s < 0.3 ? (
        <group>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} userData={TETAP}>
            <torusGeometry args={[cincinR, 0.008 * (1 - s * 2), 8, 64]} />
            <Nyala c={warna} op={klem(1 - s / 0.3, 0, 1) * 0.85} ei={2} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} userData={TETAP}>
            <torusGeometry args={[cincinR * 0.7, 0.014 * (1 - s * 2), 8, 64]} />
            <Nyala c={campur(warna, '#ffffff', 0.5)} op={klem(1 - s / 0.22, 0, 1) * 0.5} ei={1.8} tulis={false} />
          </mesh>
        </group>
      ) : null}
      {/* bunga api memanjang terlempar parabola, memantul lalu padam */}
      {Array.from({ length: 22 }, (_, i) => {
        const sud = (i / 22) * Math.PI * 2 + acak(benih + i * 2.1) * 0.5;
        const v = 0.6 + acak(benih + i * 3.7) * 1.4;
        const vy = 0.8 + acak(benih + i * 5.1) * 1.8;
        const umur = 0.22 + acak(benih + i * 8.9) * 0.2;
        if (s > umur) return null;
        let y = 0.02 + vy * s - 4.9 * s * s;
        let vyy = vy - 9.8 * s;
        if (y < 0.01) { y = 0.01 + Math.abs(y) * 0.25; vyy = Math.abs(vyy) * 0.3; }
        const x = Math.cos(sud) * v * s, z = Math.sin(sud) * v * s;
        const dir = V(Math.cos(sud) * v, vyy, Math.sin(sud) * v);
        const kec = dir.length();
        const q = new THREE.Quaternion().setFromUnitVectors(ATAS, dir.normalize());
        const sisa = 1 - s / umur;
        const c = campur(jingga, inti, sisa);
        return (
          <group key={i} position={[x, y, z]} quaternion={q}>
            <mesh userData={TETAP}>
              <capsuleGeometry args={[0.0045, klem(kec * 0.018, 0.01, 0.06), 4, 8]} />
              <Nyala c={c} op={klem(sisa * 1.4, 0, 1) * a} ei={2.4} />
            </mesh>
            <mesh userData={TETAP} position={[0, -kec * 0.02, 0]}>
              <capsuleGeometry args={[0.009, klem(kec * 0.03, 0.02, 0.08), 4, 8]} />
              <Nyala c={jingga} op={0.25 * sisa * a} ei={1.4} tulis={false} />
            </mesh>
          </group>
        );
      })}
      {/* titik bara kecil berkelip */}
      {Array.from({ length: 14 }, (_, i) => {
        const sud = acak(benih + i * 11.3) * Math.PI * 2;
        const rr = 0.04 + acak(benih + i * 13.1) * 0.22;
        const naik = 0.01 + s * (0.1 + acak(benih + i * 2.5) * 0.25);
        const kelip = acak(i * 5.7 + f * 1.3) > 0.35 ? 1 : 0.25;
        return (
          <mesh key={`bara${i}`} position={[Math.cos(sud) * rr, naik, Math.sin(sud) * rr]} userData={TETAP}>
            <sphereGeometry args={[0.006 + acak(benih + i) * 0.006, 8, 6]} />
            <Nyala c={i % 3 ? jingga : inti} op={hangus * kelip} ei={2} />
          </mesh>
        );
      })}
      {/* kerikil kecil terlempar dari lantai */}
      {Array.from({ length: 8 }, (_, i) => {
        const sud = acak(benih + i * 17.7) * Math.PI * 2;
        const v = 0.3 + acak(benih + i * 19.3) * 0.4;
        const vy = 0.6 + acak(benih + i * 23.1) * 0.6;
        const y = Math.max(0.008, 0.01 + vy * s - 4.9 * s * s);
        return (
          <mesh key={`krk${i}`} position={[Math.cos(sud) * v * s, y, Math.sin(sud) * v * s]}
            rotation={[s * 20 + i, s * 14, i]} userData={TIPIS}>
            <boxGeometry args={[0.012, 0.009, 0.01]} />
            <Bahan c={['#5b5146', '#3e3730', '#776b5c', '#4b4239'][i % 4]} op={hangus} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ================= KOMPONEN UTAMA ================= */
export default function KilatSinyal({ frame = 0, fps = 30, warna = '#FFCF5A', sekali = false, mulai = 0 }) {
  const w = warna || '#FFCF5A';
  const periode = Math.max(1, Math.round(1.333 * fps));
  const f0 = frame - Math.round(mulai * fps);
  if (f0 < 0) return <group />;
  const siklus = Math.floor(f0 / periode);
  if (sekali && siklus > 0) return <group />;
  const fl = f0 % periode;          // frame lokal dalam siklus
  const s = fl / fps;               // detik sejak sambaran mulai
  const HIDUP = 0.5;
  if (s > HIDUP) return <group />;

  const benih = 13.7 + siklus * 101.3;
  const TUMBUH = 0.12;
  const p = klem(s / TUMBUH, 0, 1);                       // seberapa jauh kilat melesat turun
  const tumbukS = s - TUMBUH;                              // detik sejak menyentuh kaki
  // padam bertahap + kedip "return stroke" (deterministik dari frame)
  const pudar = s < TUMBUH ? 1 : Math.pow(klem(1 - (s - TUMBUH) / (HIDUP - TUMBUH), 0, 1), 1.2);
  const kedip = s < TUMBUH ? 1 : (fl % 4 === 1 ? 0.45 : 0.85 + 0.15 * acak(frame * 3.7));
  const a = pudar * kedip;

  // jitter kecil per frame: saluran bergetar sedikit selagi hidup
  const utamaPenuh = jalurUtama(benih).map((q, i) => (i === 0 ? q : [
    q[0] + (acak(benih + i * 2.3 + fl * 0.77) - 0.5) * 0.012,
    q[1],
    q[2] + (acak(benih + i * 4.1 + fl * 0.91) - 0.5) * 0.012,
  ]));
  const utama = potong(utamaPenuh, p);
  const ujung = utama[utama.length - 1];

  // saluran kembar samar (petir sering bersaluran ganda)
  const kembar = potong(utamaPenuh.map((q, i) => [q[0] + Math.sin(i * 1.3 + benih) * 0.018, q[1], q[2] + Math.cos(i * 0.9) * 0.018]), p);

  // cabang-cabang
  const idxCabang = [4, 8, 13, 17, 21];
  const cabang = idxCabang.map((ix, k) => {
    const pangkal = utamaPenuh[ix];
    const fraksiPangkal = ix / (utamaPenuh.length - 1);
    const arah = acak(benih + k * 9.9) > 0.5 ? 1 : -1;
    const panjang = 0.18 + acak(benih + k * 3.3) * 0.22;
    const pts = jalurCabang(pangkal, benih + k * 50, panjang, arah);
    const pc = klem((p - fraksiPangkal) / 0.25, 0, 1);
    const umurC = 0.16 + acak(benih + k * 2.2) * 0.1;           // cabang mati lebih cepat
    const ac = a * klem(1 - (s - umurC) / 0.08, 0, 1);
    // ranting kecil di tengah cabang
    const ranting = jalurCabang(pts[2], benih + k * 70, panjang * 0.45, -arah);
    return { k, pts: potong(pts, pc), ranting: potong(ranting, klem((pc - 0.5) / 0.5, 0, 1)), ac };
  });

  return (
    <group>
      {/* ===== sumber di otak ===== */}
      <Sumber a={a} s={s} warna={w} f={frame} benih={benih} />

      {/* ===== saluran utama berlapis ===== */}
      <Saluran kunci="u" pts={utama} skala={1} a={a} warna={w} />
      <Saluran kunci="k" pts={kembar} skala={0.45} a={a * 0.5} warna={w} lapis={3} />

      {/* ===== cabang & ranting ===== */}
      {cabang.map((c) => (
        <group key={c.k}>
          <Saluran kunci={`c${c.k}`} pts={c.pts} skala={0.55} a={c.ac} warna={w} lapis={3} />
          <Saluran kunci={`r${c.k}`} pts={c.ranting} skala={0.32} a={c.ac * 0.8} warna={w} lapis={2} />
        </group>
      ))}

      {/* ===== kepala kilat yang sedang melesat (bola terang di ujung) ===== */}
      {p < 1 ? (
        <group position={ujung}>
          <mesh userData={TETAP}><sphereGeometry args={[0.03, 20, 14]} /><Nyala c={campur(w, '#ffffff', 0.9)} op={1} ei={2.8} /></mesh>
          <mesh userData={TETAP}><sphereGeometry args={[0.075, 24, 16]} /><Nyala c={w} op={0.35} ei={1.6} tulis={false} /></mesh>
          {Array.from({ length: 6 }, (_, i) => {
            const sd = (i / 6) * Math.PI * 2 + frame;
            return (
              <mesh key={i} position={[Math.cos(sd) * 0.05, 0.03 + acak(i + frame) * 0.04, Math.sin(sd) * 0.05]} userData={TETAP}>
                <sphereGeometry args={[0.007, 8, 6]} /><Nyala c={w} op={0.9} ei={2.2} />
              </mesh>
            );
          })}
        </group>
      ) : null}

      {/* ===== partikel ion berkelip di sepanjang saluran ===== */}
      {utama.length > 2 ? Array.from({ length: 26 }, (_, i) => {
        const ix = Math.floor(acak(benih + i * 3.9) * (utama.length - 1));
        const q = utama[ix];
        const off = 0.03 + acak(benih + i * 7.1) * 0.07;
        const sd = acak(benih + i * 5.5) * Math.PI * 2 + fl * 0.4;
        const kelip = acak(i * 2.3 + fl * 1.7) > 0.4 ? 1 : 0.2;
        return (
          <mesh key={`ion${i}`} position={[q[0] + Math.cos(sd) * off, q[1] + (acak(benih + i) - 0.5) * 0.05, q[2] + Math.sin(sd) * off]} userData={TETAP}>
            <sphereGeometry args={[0.004 + acak(benih + i * 1.1) * 0.005, 8, 6]} />
            <Nyala c={i % 4 === 0 ? '#ffffff' : w} op={a * kelip} ei={2.2} />
          </mesh>
        );
      }) : null}

      {/* ===== tumbukan & percikan di kaki ===== */}
      <Tumbukan s={tumbukS} a={a} warna={w} f={frame} benih={benih} />
    </group>
  );
}
